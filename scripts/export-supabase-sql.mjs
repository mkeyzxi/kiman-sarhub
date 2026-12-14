#!/usr/bin/env node
/**
 * Supabase Database Exporter (Schema DDL + Data INSERT INTO) -> SQL File
 *
 * Fitur:
 * 1. Membaca kredensial dari `.env` / `.env.local`:
 *    - Mode PostgreSQL Direct: `DATABASE_URL` (atau `SUPABASE_DB_URL`)
 *    - Mode Supabase REST + OpenAPI: `SUPABASE_URL` (atau `NEXT_PUBLIC_SUPABASE_URL`)
 *      dan `SUPABASE_SERVICE_ROLE_KEY`
 * 2. Otomatis mendeteksi seluruh tabel pada schema `public`, mengurutkannya secara
 *    topologis berdasarkan Foreign Key, membuat perintah `CREATE TABLE`, dan menarik
 *    seluruh baris data menggunakan pagination (tidak terpotong limit 1000 baris).
 * 3. Escaping & konversi tipe data PostgreSQL yang aman:
 *    NULL, boolean, number/bigint, text (tanda kutip, backslash, newline),
 *    JSON/JSONB, PostgreSQL array (`text[]`, `integer[]`, dll.), timestamp/date, bytea.
 *
 * Penggunaan:
 *   node scripts/export-supabase-sql.mjs
 *   node scripts/export-supabase-sql.mjs --out databases-siap-sar.sql --page-size 1000
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const DEFAULT_OUTPUT_FILE = "databases-siap-sar.sql";
const DEFAULT_PAGE_SIZE = 1000;
const DEFAULT_INSERT_BATCH_SIZE = 100;

/**
 * Parse argumen CLI sederhana.
 */
export function parseCliArgs(argv = []) {
  const options = {
    out: DEFAULT_OUTPUT_FILE,
    pageSize: DEFAULT_PAGE_SIZE,
    batchSize: DEFAULT_INSERT_BATCH_SIZE,
    mode: "auto",
    tables: null,
    truncate: false,
    onConflictNothing: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--truncate") {
      options.truncate = true;
    } else if (arg === "--on-conflict-nothing") {
      options.onConflictNothing = true;
    } else if (arg === "--out" || arg === "-o") {
      options.out = argv[++i] || DEFAULT_OUTPUT_FILE;
    } else if (arg.startsWith("--out=")) {
      options.out = arg.slice("--out=".length) || DEFAULT_OUTPUT_FILE;
    } else if (arg === "--page-size") {
      options.pageSize = Math.max(1, Number.parseInt(argv[++i] || "1000", 10) || DEFAULT_PAGE_SIZE);
    } else if (arg.startsWith("--page-size=")) {
      options.pageSize = Math.max(
        1,
        Number.parseInt(arg.slice("--page-size=".length), 10) || DEFAULT_PAGE_SIZE
      );
    } else if (arg === "--batch-size") {
      options.batchSize = Math.max(
        1,
        Number.parseInt(argv[++i] || "100", 10) || DEFAULT_INSERT_BATCH_SIZE
      );
    } else if (arg.startsWith("--batch-size=")) {
      options.batchSize = Math.max(
        1,
        Number.parseInt(arg.slice("--batch-size=".length), 10) || DEFAULT_INSERT_BATCH_SIZE
      );
    } else if (arg === "--mode") {
      options.mode = (argv[++i] || "auto").toLowerCase();
    } else if (arg.startsWith("--mode=")) {
      options.mode = arg.slice("--mode=".length).toLowerCase() || "auto";
    } else if (arg === "--tables") {
      const raw = argv[++i] || "";
      options.tables = raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith("--tables=")) {
      const raw = arg.slice("--tables=".length);
      options.tables = raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  return options;
}

/**
 * Parser `.env` ringan agar kompatibel di berbagai versi Node.js tanpa library tambahan.
 */
export function parseEnvContent(content) {
  const result = {};
  const lines = String(content).split(/\r?\n/);

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const withoutExport = trimmed.startsWith("export ")
      ? trimmed.slice("export ".length).trim()
      : trimmed;

    const eqIndex = withoutExport.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = withoutExport.slice(0, eqIndex).trim();
    let value = withoutExport.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      const quoteChar = value[0];
      value = value.slice(1, -1);
      if (quoteChar === '"') {
        value = value
          .replace(/\\n/g, "\n")
          .replace(/\\r/g, "\r")
          .replace(/\\t/g, "\t")
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, "\\");
      }
    } else {
      const commentIdx = value.indexOf(" #");
      if (commentIdx >= 0) {
        value = value.slice(0, commentIdx).trim();
      }
    }

    result[key] = value;
  }

  return result;
}

/**
 * Muat `.env.local` dan `.env` tanpa menimpa environment variable sistem yang sudah aktif.
 */
export function loadEnvFiles(cwd = process.cwd(), targetEnv = process.env) {
  const loadedFiles = [];
  for (const fileName of [".env.local", ".env"]) {
    const fullPath = path.join(cwd, fileName);
    if (!fs.existsSync(fullPath)) continue;

    const parsed = parseEnvContent(fs.readFileSync(fullPath, "utf8"));
    for (const [key, val] of Object.entries(parsed)) {
      if (targetEnv[key] === undefined) {
        targetEnv[key] = val;
      }
    }
    loadedFiles.push(fullPath);
  }
  return loadedFiles;
}

/**
 * Menentukan kredensial dan mode koneksi aktif.
 */
export function resolveCredentials(env = process.env, requestedMode = "auto") {
  const databaseUrl = env.DATABASE_URL || env.SUPABASE_DB_URL || "";
  const supabaseUrl = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY || "";

  if (requestedMode === "pg") {
    if (!databaseUrl) {
      throw new Error(
        "Mode 'pg' membutuhkan DATABASE_URL (atau SUPABASE_DB_URL) di file .env."
      );
    }
    return { mode: "pg", databaseUrl, supabaseUrl, serviceRoleKey };
  }

  if (requestedMode === "supabase") {
    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error(
        "Mode 'supabase' membutuhkan SUPABASE_URL (atau NEXT_PUBLIC_SUPABASE_URL) dan SUPABASE_SERVICE_ROLE_KEY di file .env."
      );
    }
    return { mode: "supabase", databaseUrl, supabaseUrl, serviceRoleKey };
  }

  if (databaseUrl) {
    return { mode: "pg", databaseUrl, supabaseUrl, serviceRoleKey };
  }

  if (supabaseUrl && serviceRoleKey) {
    return { mode: "supabase", databaseUrl, supabaseUrl, serviceRoleKey };
  }

  throw new Error(
    "Kredensial tidak ditemukan di .env. Isi (SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) atau DATABASE_URL."
  );
}

/**
 * Mengutip identifier PostgreSQL dengan aman.
 */
export function quoteIdent(identifier) {
  return `"${String(identifier).replace(/"/g, '""')}"`;
}

export function qualifyPublic(name) {
  return `public.${quoteIdent(name)}`;
}

/**
 * Meng-escape string agar aman untuk PostgreSQL SQL literal.
 * Jika ada backslash / newline / carriage return / tab, memakai sintaks `E'...'`
 * agar setiap pernyataan INSERT tetap berada di satu baris yang aman untuk diimpor.
 */
export function escapeSqlString(input) {
  const clean = String(input).replace(/\u0000/g, "");
  if (/[\\\n\r\t]/.test(clean)) {
    const escaped = clean
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "''")
      .replace(/\n/g, "\\n")
      .replace(/\r/g, "\\r")
      .replace(/\t/g, "\\t");
    return `E'${escaped}'`;
  }
  return `'${clean.replace(/'/g, "''")}'`;
}

function inferArrayElementType(arr) {
  for (const item of arr) {
    if (item === null || item === undefined) continue;
    if (typeof item === "boolean") return "boolean";
    if (typeof item === "number") return Number.isInteger(item) ? "integer" : "numeric";
    if (typeof item === "object") return "jsonb";
    return "text";
  }
  return "text";
}

/**
 * Mengonversi nilai JS menjadi literal PostgreSQL yang valid & aman untuk tipe target.
 */
export function formatSqlValue(value, pgType = "") {
  if (value === null || value === undefined) {
    return "NULL";
  }

  const normalizedType = String(pgType || "").toLowerCase().trim();

  // 1. JSON / JSONB (bukan jsonb[])
  if (normalizedType === "jsonb" || normalizedType === "json") {
    const jsonString = JSON.stringify(value);
    return `${escapeSqlString(jsonString)}::${normalizedType}`;
  }

  // 2. PostgreSQL native array (mis. text[], integer[], uuid[], jsonb[])
  if (normalizedType.endsWith("[]") || normalizedType === "array") {
    const isGenericArray = normalizedType === "array";
    if (Array.isArray(value)) {
      const elemType = isGenericArray
        ? inferArrayElementType(value)
        : normalizedType.slice(0, -2);
      const fullArrayType = isGenericArray ? `${elemType}[]` : normalizedType;
      if (value.length === 0) {
        return `'{}'::${fullArrayType}`;
      }
      const formattedItems = value.map((item) => formatSqlValue(item, elemType));
      return `ARRAY[${formattedItems.join(", ")}]::${fullArrayType}`;
    }
    if (typeof value === "string") {
      return isGenericArray
        ? escapeSqlString(value)
        : `${escapeSqlString(value)}::${normalizedType}`;
    }
  }

  // 3. BYTEA / Binary buffer
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    const hex = Buffer.from(value).toString("hex");
    return `E'\\\\x${hex}'::bytea`;
  }
  if (normalizedType === "bytea" && typeof value === "string") {
    return `${escapeSqlString(value)}::bytea`;
  }

  // 4. Date object
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "NULL";
    if (normalizedType === "date") {
      return `'${value.toISOString().slice(0, 10)}'::date`;
    }
    return `'${value.toISOString()}'::timestamptz`;
  }

  // 5. Boolean
  if (typeof value === "boolean") {
    return value ? "TRUE" : "FALSE";
  }

  // 6. BigInt
  if (typeof value === "bigint") {
    return value.toString();
  }

  // 7. Number
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      if (Number.isNaN(value)) return "'NaN'::double precision";
      return value > 0 ? "'Infinity'::double precision" : "'-Infinity'::double precision";
    }
    if (
      normalizedType === "text" ||
      normalizedType.startsWith("character") ||
      normalizedType === "varchar"
    ) {
      return escapeSqlString(String(value));
    }
    return String(value);
  }

  // 8. Object/Array fallback tanpa type hint -> jsonb
  if (typeof value === "object") {
    return `${escapeSqlString(JSON.stringify(value))}::jsonb`;
  }

  // 9. String dengan type hint khusus
  const str = String(value);
  if (normalizedType === "boolean") {
    const low = str.trim().toLowerCase();
    if (low === "true" || low === "t" || low === "1") return "TRUE";
    if (low === "false" || low === "f" || low === "0") return "FALSE";
  }

  if (
    normalizedType === "timestamptz" ||
    normalizedType === "timestamp with time zone"
  ) {
    return `${escapeSqlString(str)}::timestamptz`;
  }
  if (
    normalizedType === "timestamp" ||
    normalizedType === "timestamp without time zone"
  ) {
    return `${escapeSqlString(str)}::timestamp`;
  }
  if (normalizedType === "date") {
    return `${escapeSqlString(str)}::date`;
  }
  if (normalizedType === "uuid") {
    return `${escapeSqlString(str)}::uuid`;
  }

  return escapeSqlString(str);
}

/**
 * Mengurutkan tabel berdasarkan ketergantungan Foreign Key (parent lebih dulu sebelum child).
 * Jika ada siklus referensi, sisa tabel diurutkan secara alfabetis.
 */
export function sortTablesByDependencies(tables) {
  const byName = new Map(tables.map((t) => [t.name, t]));
  const inDegree = new Map();
  const dependents = new Map();

  for (const t of tables) {
    inDegree.set(t.name, 0);
    dependents.set(t.name, new Set());
  }

  for (const table of tables) {
    const uniqueParents = new Set();
    for (const fk of table.foreignKeys || []) {
      if (fk.refSchema && fk.refSchema !== "public") continue;
      if (!fk.refTable || fk.refTable === table.name) continue;
      if (!byName.has(fk.refTable)) continue;
      uniqueParents.add(fk.refTable);
    }

    for (const parent of uniqueParents) {
      dependents.get(parent).add(table.name);
      inDegree.set(table.name, (inDegree.get(table.name) || 0) + 1);
    }
  }

  const queue = tables
    .filter((t) => inDegree.get(t.name) === 0)
    .map((t) => t.name)
    .sort((a, b) => a.localeCompare(b));

  const sorted = [];
  const visited = new Set();

  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    sorted.push(byName.get(current));

    const nextNodes = Array.from(dependents.get(current) || []).sort((a, b) =>
      a.localeCompare(b)
    );
    for (const dep of nextNodes) {
      const nextDegree = (inDegree.get(dep) || 0) - 1;
      inDegree.set(dep, nextDegree);
      if (nextDegree === 0) {
        queue.push(dep);
        queue.sort((a, b) => a.localeCompare(b));
      }
    }
  }

  // Sisa tabel bila terdapat siklus FK
  const remaining = tables
    .filter((t) => !visited.has(t.name))
    .sort((a, b) => a.localeCompare(b));

  return [...sorted, ...remaining];
}

/**
 * Memetakan properti OpenAPI PostgREST menjadi tipe kolom PostgreSQL.
 */
export function mapOpenApiPropToPgType(prop = {}, sampleValues = []) {
  const format = String(prop.format || "").toLowerCase().trim();
  const type = String(prop.type || "").toLowerCase().trim();

  if (format === "int8" || format === "bigint") return "bigint";
  if (format === "int4" || format === "integer") return "integer";
  if (format === "int2" || format === "smallint") return "smallint";
  if (format === "float8" || format === "double precision") return "double precision";
  if (format === "float4" || format === "real") return "real";
  if (format === "numeric" || format === "decimal") return "numeric";
  if (format === "boolean" || type === "boolean") return "boolean";
  if (format === "uuid") return "uuid";
  if (format === "date") return "date";
  if (format === "timestamptz" || format === "timestamp with time zone") {
    return "timestamp with time zone";
  }
  if (format === "timestamp" || format === "timestamp without time zone") {
    return "timestamp without time zone";
  }
  if (format === "time" || format === "time without time zone" || format === "time with time zone") {
    return format;
  }
  if (format === "bytea") return "bytea";
  if (format === "jsonb" || format === "json") return format;

  if (format.endsWith("[]")) {
    return format;
  }

  if (type === "array" || format === "array") {
    const itemFmt = String(prop.items?.format || prop.items?.type || "").toLowerCase().trim();
    if (itemFmt && itemFmt !== "string") {
      return `${mapOpenApiPropToPgType({ format: itemFmt, type: itemFmt })}[]`;
    }
    for (const val of sampleValues) {
      if (Array.isArray(val) && val.length > 0) {
        return `${inferArrayElementType(val)}[]`;
      }
    }
    return "text[]";
  }

  if (format.startsWith("character varying") || format === "varchar") return format;
  if (format === "text" || type === "string") {
    // Jika ternyata sampel berisi object/array, fallback ke jsonb
    for (const val of sampleValues) {
      if (val !== null && typeof val === "object" && !(val instanceof Date)) {
        return "jsonb";
      }
    }
    return "text";
  }

  if (type === "integer") return "integer";
  if (type === "number") return "numeric";
  if (type === "object") return "jsonb";

  if (format) return format;
  return "text";
}

/**
 * Mem-parse tag `<pk/>` dan `<fk table='...' column='...'/>` dari description PostgREST OpenAPI.
 */
export function parsePostgrestColumnMeta(description = "") {
  const desc = String(description || "");
  const isPrimaryKey = /<pk\s*\/>/i.test(desc);
  const fkMatches = [];
  const fkRegex = /<fk\s+table=['"]([^'"]+)['"]\s+column=['"]([^'"]+)['"]\s*\/>/gi;
  let match;
  while ((match = fkRegex.exec(desc)) !== null) {
    fkMatches.push({
      refSchema: "public",
      refTable: match[1],
      refColumn: match[2],
    });
  }
  return { isPrimaryKey, fkMatches };
}

/**
 * Mengonversi OpenAPI 2.0 spec dari PostgREST menjadi daftar definisi tabel.
 */
export function parseOpenApiSpecToTables(spec, filterTables = null) {
  const definitions = spec?.definitions || {};
  const paths = spec?.paths || {};
  const filterSet = filterTables ? new Set(filterTables) : null;
  const tables = [];

  for (const [tableName, def] of Object.entries(definitions)) {
    if (filterSet && !filterSet.has(tableName)) continue;

    // Lewati view read-only jika path OpenAPI hanya memiliki method GET (tanpa post/patch/delete)
    const pathItem = paths[`/${tableName}`];
    if (pathItem) {
      const methods = Object.keys(pathItem).map((m) => m.toLowerCase());
      const writable = methods.some((m) => ["post", "patch", "delete", "put"].includes(m));
      if (!writable) continue;
    }

    const requiredSet = new Set(Array.isArray(def.required) ? def.required : []);
    const properties = def.properties || {};
    const columns = [];
    const primaryKeys = [];
    const foreignKeys = [];

    for (const [colName, prop] of Object.entries(properties)) {
      const { isPrimaryKey, fkMatches } = parsePostgrestColumnMeta(prop.description);
      if (isPrimaryKey) primaryKeys.push(colName);

      for (const fk of fkMatches) {
        foreignKeys.push({
          constraintName: `${tableName}_${colName}_fkey`,
          columns: [colName],
          refSchema: fk.refSchema,
          refTable: fk.refTable,
          refColumns: [fk.refColumn],
          definition: `FOREIGN KEY (${quoteIdent(colName)}) REFERENCES ${qualifyPublic(fk.refTable)}(${quoteIdent(fk.refColumn)})`,
        });
      }

      columns.push({
        name: colName,
        rawProp: prop,
        type: mapOpenApiPropToPgType(prop),
        notNull: requiredSet.has(colName) || isPrimaryKey,
        defaultExpr: prop.default !== undefined ? formatOpenApiDefault(prop.default, prop) : null,
        identity: null,
        generatedExpr: null,
      });
    }

    tables.push({
      name: tableName,
      columns,
      primaryKeys,
      uniqueConstraints: [],
      checkConstraints: [],
      foreignKeys,
      indexes: [],
    });
  }

  return tables;
}

function formatOpenApiDefault(defVal, prop) {
  if (defVal === null) return "NULL";
  const str = String(defVal).trim();
  // Ekspresi Postgres / literal cast yang sudah valid dari OpenAPI
  if (
    /^(now\(\)|CURRENT_TIMESTAMP|CURRENT_DATE|gen_random_uuid\(\)|uuid_generate_v4\(\)|nextval\()/i.test(
      str
    ) ||
    /^'(?:[^']|'')*'::[a-z0-9_[\] ]+$/i.test(str)
  ) {
    return str;
  }
  const pgType = mapOpenApiPropToPgType(prop);
  if (typeof defVal === "boolean") return defVal ? "true" : "false";
  if (typeof defVal === "number") return String(defVal);
  if (pgType === "integer" || pgType === "bigint" || pgType === "numeric") {
    if (/^-?\d+(\.\d+)?$/.test(str)) return str;
  }
  return escapeSqlString(str);
}

/**
 * Merender perintah `CREATE TABLE IF NOT EXISTS` beserta constraint non-FK.
 */
export function buildCreateTableSql(table) {
  const lines = [];

  for (const col of table.columns) {
    const parts = [`  ${quoteIdent(col.name)} ${col.type}`];
    if (col.generatedExpr) {
      parts.push(`GENERATED ALWAYS AS (${col.generatedExpr}) STORED`);
    } else if (col.identity === "a") {
      parts.push("GENERATED ALWAYS AS IDENTITY");
    } else if (col.identity === "d") {
      parts.push("GENERATED BY DEFAULT AS IDENTITY");
    } else if (col.defaultExpr !== null && col.defaultExpr !== undefined) {
      parts.push(`DEFAULT ${col.defaultExpr}`);
    }
    if (col.notNull) {
      parts.push("NOT NULL");
    }
    lines.push(parts.join(" "));
  }

  if (table.primaryKeys && table.primaryKeys.length > 0) {
    const pkCols = table.primaryKeys.map(quoteIdent).join(", ");
    lines.push(`  PRIMARY KEY (${pkCols})`);
  }

  for (const uq of table.uniqueConstraints || []) {
    lines.push(`  CONSTRAINT ${quoteIdent(uq.name)} ${uq.definition}`);
  }

  for (const chk of table.checkConstraints || []) {
    lines.push(`  CONSTRAINT ${quoteIdent(chk.name)} ${chk.definition}`);
  }

  return [
    `CREATE TABLE IF NOT EXISTS ${qualifyPublic(table.name)} (`,
    lines.join(",\n"),
    ");",
  ].join("\n");
}

/**
 * Merender pernyataan `INSERT INTO` dalam batch (multi-row VALUES) yang aman.
 */
export function buildInsertStatementsSql(
  table,
  rows,
  { batchSize = DEFAULT_INSERT_BATCH_SIZE, onConflictNothing = false } = {}
) {
  if (!rows || rows.length === 0) return [];

  const colNames = table.columns.map((c) => c.name);
  const colTypeMap = new Map(table.columns.map((c) => [c.name, c.type]));
  const colListSql = colNames.map(quoteIdent).join(", ");
  const statements = [];

  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const valuesSql = chunk.map((row) => {
      const cells = colNames.map((col) => formatSqlValue(row[col], colTypeMap.get(col)));
      return `(${cells.join(", ")})`;
    });

    const conflictClause = onConflictNothing ? " ON CONFLICT DO NOTHING" : "";
    statements.push(
      `INSERT INTO ${qualifyPublic(table.name)} (${colListSql}) VALUES\n  ${valuesSql.join(",\n  ")}${conflictClause};`
    );
  }

  return statements;
}

/**
 * Merender seluruh output SQL siap impor dari hasil inspeksi & data tabel.
 */
export function generateFullSqlDump({
  mode,
  tables,
  rowsByTable,
  enums = [],
  sequences = [],
  options = {},
  exportedAt = new Date().toISOString(),
}) {
  const sortedTables = sortTablesByDependencies(tables);
  const totalRows = sortedTables.reduce(
    (sum, t) => sum + (rowsByTable.get(t.name)?.length || 0),
    0
  );

  const chunks = [];
  chunks.push("-- ============================================================================");
  chunks.push("-- SUPABASE FULL DATABASE EXPORT (DDL + DATA)");
  chunks.push(`-- Generated At : ${exportedAt}`);
  chunks.push(`-- Export Mode  : ${mode === "pg" ? "PostgreSQL Direct (pg_catalog)" : "Supabase REST + OpenAPI"}`);
  chunks.push(`-- Schema       : public`);
  chunks.push(`-- Total Tables : ${sortedTables.length}`);
  chunks.push(`-- Total Rows   : ${totalRows}`);
  if (mode !== "pg") {
    chunks.push("-- Catatan      : Mode Supabase REST mengekspor tabel, kolom, PK, FK, & seluruh data.");
    chunks.push("--                Untuk enum/sequence/index/RLS penuh, set DATABASE_URL di .env.");
  }
  chunks.push("-- ============================================================================");
  chunks.push("");
  chunks.push("BEGIN;");
  chunks.push("SET standard_conforming_strings = on;");
  chunks.push("SET client_encoding = 'UTF8';");
  chunks.push("");

  if (enums.length > 0) {
    chunks.push("-- ----------------------------------------------------------------------------");
    chunks.push("-- 1. CUSTOM ENUM TYPES");
    chunks.push("-- ----------------------------------------------------------------------------");
    for (const en of enums) {
      const labelsSql = en.labels.map(escapeSqlString).join(", ");
      chunks.push("DO $$");
      chunks.push("BEGIN");
      chunks.push(`  CREATE TYPE ${qualifyPublic(en.name)} AS ENUM (${labelsSql});`);
      chunks.push("EXCEPTION WHEN duplicate_object THEN NULL;");
      chunks.push("END $$;");
    }
    chunks.push("");
  }

  if (sequences.length > 0) {
    chunks.push("-- ----------------------------------------------------------------------------");
    chunks.push("-- 2. SEQUENCES");
    chunks.push("-- ----------------------------------------------------------------------------");
    for (const seq of sequences) {
      chunks.push(`CREATE SEQUENCE IF NOT EXISTS ${qualifyPublic(seq.name)};`);
    }
    chunks.push("");
  }

  chunks.push("-- ----------------------------------------------------------------------------");
  chunks.push("-- 3. TABLE DEFINITIONS (CREATE TABLE)");
  chunks.push("-- ----------------------------------------------------------------------------");
  for (const table of sortedTables) {
    chunks.push(`-- Tabel: public.${table.name}`);
    chunks.push(buildCreateTableSql(table));
    chunks.push("");
  }

  if (options.truncate && sortedTables.length > 0) {
    chunks.push("-- ----------------------------------------------------------------------------");
    chunks.push("-- 3B. TRUNCATE EXISTING DATA");
    chunks.push("-- ----------------------------------------------------------------------------");
    const reverseList = [...sortedTables].reverse().map((t) => qualifyPublic(t.name)).join(", ");
    chunks.push(`TRUNCATE TABLE ${reverseList} RESTART IDENTITY CASCADE;`);
    chunks.push("");
  }

  chunks.push("-- ----------------------------------------------------------------------------");
  chunks.push("-- 4. TABLE DATA (INSERT INTO)");
  chunks.push("-- ----------------------------------------------------------------------------");
  for (const table of sortedTables) {
    const rows = rowsByTable.get(table.name) || [];
    chunks.push(`-- Data: public.${table.name} (${rows.length} baris)`);
    if (rows.length > 0) {
      const stmts = buildInsertStatementsSql(table, rows, {
        batchSize: options.batchSize || DEFAULT_INSERT_BATCH_SIZE,
        onConflictNothing: Boolean(options.onConflictNothing),
      });
      for (const stmt of stmts) {
        chunks.push(stmt);
      }
    } else {
      chunks.push(`-- (Tabel ${table.name} kosong)`);
    }
    chunks.push("");
  }

  const allForeignKeys = sortedTables.flatMap((t) =>
    (t.foreignKeys || []).map((fk) => ({ tableName: t.name, ...fk }))
  );
  if (allForeignKeys.length > 0) {
    chunks.push("-- ----------------------------------------------------------------------------");
    chunks.push("-- 5. FOREIGN KEY CONSTRAINTS");
    chunks.push("-- ----------------------------------------------------------------------------");
    for (const fk of allForeignKeys) {
      const cName = fk.constraintName || `${fk.tableName}_${fk.columns.join("_")}_fkey`;
      chunks.push("DO $$");
      chunks.push("BEGIN");
      chunks.push("  IF NOT EXISTS (");
      chunks.push("    SELECT 1 FROM pg_constraint");
      chunks.push(`    WHERE conname = ${escapeSqlString(cName)}`);
      chunks.push(`      AND conrelid = ${escapeSqlString(`public.${quoteIdent(fk.tableName)}`)}::regclass`);
      chunks.push("  ) THEN");
      chunks.push(
        `    ALTER TABLE ${qualifyPublic(fk.tableName)} ADD CONSTRAINT ${quoteIdent(cName)} ${fk.definition};`
      );
      chunks.push("  END IF;");
      chunks.push("END $$;");
    }
    chunks.push("");
  }

  const allIndexes = sortedTables.flatMap((t) => t.indexes || []);
  if (allIndexes.length > 0) {
    chunks.push("-- ----------------------------------------------------------------------------");
    chunks.push("-- 6. INDEXES");
    chunks.push("-- ----------------------------------------------------------------------------");
    for (const idx of allIndexes) {
      const withIfNotExists = idx.definition.replace(
        /^CREATE\s+(UNIQUE\s+)?INDEX\s+/i,
        (_, uq) => `CREATE ${uq || ""}INDEX IF NOT EXISTS `
      );
      chunks.push(`${withIfNotExists};`);
    }
    chunks.push("");
  }

  if (sequences.length > 0) {
    chunks.push("-- ----------------------------------------------------------------------------");
    chunks.push("-- 7. SEQUENCE VALUES");
    chunks.push("-- ----------------------------------------------------------------------------");
    for (const seq of sequences) {
      if (seq.lastValue !== null && seq.lastValue !== undefined) {
        chunks.push(
          `SELECT pg_catalog.setval(${escapeSqlString(`public.${quoteIdent(seq.name)}`)}, ${seq.lastValue}, ${seq.isCalled ? "true" : "false"});`
        );
      }
    }
    chunks.push("");
  }

  chunks.push("COMMIT;");
  chunks.push("");

  return chunks.join("\n");
}

/**
 * Mengekspor seluruh schema & data menggunakan koneksi PostgreSQL langsung (`DATABASE_URL`).
 */
async function exportViaPostgres(databaseUrl, options) {
  let pgModule;
  try {
    pgModule = await import("pg");
  } catch {
    throw new Error(
      "Package 'pg' belum terpasang untuk mode DATABASE_URL. Jalankan `pnpm add -D pg` atau `npm install pg`, atau hapus DATABASE_URL dari .env untuk memakai mode Supabase REST."
    );
  }

  const Client = pgModule.default?.Client || pgModule.Client;
  const client = new Client({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1")
      ? false
      : { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    await client.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");

    // 1. Custom ENUM types di public
    const enumRes = await client.query(`
      SELECT t.typname AS name, e.enumlabel AS label
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
      JOIN pg_enum e ON e.enumtypid = t.oid
      WHERE n.nspname = 'public' AND t.typtype = 'e'
      ORDER BY t.typname, e.enumsortorder
    `);
    const enumMap = new Map();
    for (const row of enumRes.rows) {
      if (!enumMap.has(row.name)) enumMap.set(row.name, []);
      enumMap.get(row.name).push(row.label);
    }
    const enums = Array.from(enumMap.entries()).map(([name, labels]) => ({ name, labels }));

    // 2. Daftar tabel di public (exclude extension-owned tables)
    const tableRes = await client.query(`
      SELECT c.oid, c.relname AS name
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind IN ('r', 'p')
        AND NOT EXISTS (
          SELECT 1 FROM pg_depend d
          WHERE d.objid = c.oid AND d.deptype = 'e'
        )
      ORDER BY c.relname
    `);

    const filterSet = options.tables ? new Set(options.tables) : null;
    const tableRowsMeta = tableRes.rows.filter((r) => !filterSet || filterSet.has(r.name));
    const tables = [];

    for (const tbl of tableRowsMeta) {
      const colRes = await client.query(
        `
        SELECT
          a.attname AS name,
          pg_catalog.format_type(a.atttypid, a.atttypmod) AS type,
          a.attnotnull AS not_null,
          a.attidentity AS identity,
          a.attgenerated AS generated,
          pg_get_expr(ad.adbin, ad.adrelid) AS default_expr
        FROM pg_attribute a
        LEFT JOIN pg_attrdef ad ON ad.adrelid = a.attrelid AND ad.adnum = a.attnum
        WHERE a.attrelid = $1
          AND a.attnum > 0
          AND NOT a.attisdropped
        ORDER BY a.attnum
      `,
        [tbl.oid]
      );

      const conRes = await client.query(
        `
        SELECT
          con.conname AS name,
          con.contype AS contype,
          pg_get_constraintdef(con.oid, true) AS definition,
          ref_cls.relname AS ref_table,
          ref_ns.nspname AS ref_schema,
          ARRAY(
            SELECT a.attname
            FROM unnest(con.conkey) WITH ORDINALITY AS k(attnum, ord)
            JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum
            ORDER BY k.ord
          ) AS cols
        FROM pg_constraint con
        LEFT JOIN pg_class ref_cls ON ref_cls.oid = con.confrelid
        LEFT JOIN pg_namespace ref_ns ON ref_ns.oid = ref_cls.relnamespace
        WHERE con.conrelid = $1
        ORDER BY con.contype, con.conname
      `,
        [tbl.oid]
      );

      const idxRes = await client.query(
        `
        SELECT indexname AS name, indexdef AS definition
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = $1
          AND indexname NOT IN (
            SELECT conname FROM pg_constraint WHERE conrelid = $2
          )
        ORDER BY indexname
      `,
        [tbl.name, tbl.oid]
      );

      let primaryKeys = [];
      const uniqueConstraints = [];
      const checkConstraints = [];
      const foreignKeys = [];

      for (const c of conRes.rows) {
        if (c.contype === "p") {
          primaryKeys = c.cols || [];
        } else if (c.contype === "u") {
          uniqueConstraints.push({ name: c.name, definition: c.definition });
        } else if (c.contype === "c") {
          checkConstraints.push({ name: c.name, definition: c.definition });
        } else if (c.contype === "f") {
          foreignKeys.push({
            constraintName: c.name,
            columns: c.cols || [],
            refSchema: c.ref_schema || "public",
            refTable: c.ref_table,
            definition: c.definition,
          });
        }
      }

      tables.push({
        name: tbl.name,
        columns: colRes.rows.map((col) => ({
          name: col.name,
          type: col.type,
          notNull: col.not_null,
          identity: col.identity || null,
          generatedExpr: col.generated === "s" ? col.default_expr : null,
          defaultExpr: col.generated === "s" ? null : col.default_expr,
        })),
        primaryKeys,
        uniqueConstraints,
        checkConstraints,
        foreignKeys,
        indexes: idxRes.rows,
      });
    }

    // 3. Sequences di public
    const seqRes = await client.query(`
      SELECT sequencename AS name, last_value
      FROM pg_sequences
      WHERE schemaname = 'public'
      ORDER BY sequencename
    `);
    const sequences = seqRes.rows.map((s) => ({
      name: s.name,
      lastValue: s.last_value,
      isCalled: s.last_value !== null,
    }));

    // 4. Tarik semua baris data per tabel dengan pagination deterministik
    const rowsByTable = new Map();
    for (const table of tables) {
      const orderCols =
        table.primaryKeys.length > 0
          ? table.primaryKeys.map(quoteIdent).join(", ")
          : "ctid";
      const collected = [];
      let offset = 0;

      while (true) {
        const res = await client.query(
          `SELECT * FROM ${qualifyPublic(table.name)} ORDER BY ${orderCols} LIMIT $1 OFFSET $2`,
          [options.pageSize, offset]
        );
        if (res.rows.length === 0) break;
        collected.push(...res.rows);
        offset += res.rows.length;
        if (res.rows.length < options.pageSize) break;
      }

      console.log(`   ✓ ${table.name}: ${collected.length} baris`);
      rowsByTable.set(table.name, collected);
    }

    await client.query("COMMIT");
    return { mode: "pg", tables, rowsByTable, enums, sequences };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

/**
 * Menarik semua baris satu tabel dari Supabase REST dengan pagination tanpa batas 1000 row.
 */
export async function fetchAllRowsPaginated(supabase, table, pageSize = DEFAULT_PAGE_SIZE) {
  const orderCols =
    table.primaryKeys && table.primaryKeys.length > 0
      ? table.primaryKeys
      : table.columns.length > 0
        ? [table.columns[0].name]
        : [];

  const collected = [];
  let offset = 0;
  let expectedCount = null;

  while (true) {
    let query = supabase
      .from(table.name)
      .select("*", offset === 0 ? { count: "exact" } : undefined);

    for (const col of orderCols) {
      query = query.order(col, { ascending: true });
    }

    const { data, error, count } = await query.range(offset, offset + pageSize - 1);
    if (error) {
      throw new Error(`Gagal membaca tabel '${table.name}' pada offset ${offset}: ${error.message}`);
    }

    if (offset === 0 && typeof count === "number") {
      expectedCount = count;
    }

    if (!data || data.length === 0) {
      break;
    }

    collected.push(...data);
    offset += data.length;

    if (expectedCount !== null && collected.length >= expectedCount) {
      break;
    }
  }

  return collected;
}

/**
 * Mengekspor seluruh tabel public menggunakan Supabase OpenAPI + REST pagination.
 */
async function exportViaSupabaseRest(supabaseUrl, serviceRoleKey, options) {
  const cleanUrl = supabaseUrl.replace(/\/+$/, "");
  const openApiUrl = `${cleanUrl}/rest/v1/`;

  const response = await fetch(openApiUrl, {
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      Accept: "application/openapi+json, application/json",
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Gagal mengambil schema OpenAPI dari ${openApiUrl} (HTTP ${response.status}): ${body.slice(0, 300)}`
    );
  }

  const openApiSpec = await response.json();
  const tables = parseOpenApiSpecToTables(openApiSpec, options.tables);

  const supabase = createClient(cleanUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const rowsByTable = new Map();
  for (const table of tables) {
    const rows = await fetchAllRowsPaginated(supabase, table, options.pageSize);
    // Sempurnakan tipe kolom array/json dari sample rows yang terambil
    for (const col of table.columns) {
      const sampleValues = rows
        .slice(0, 20)
        .map((r) => r[col.name])
        .filter((v) => v !== null && v !== undefined);
      if (col.rawProp && sampleValues.length > 0) {
        col.type = mapOpenApiPropToPgType(col.rawProp, sampleValues);
      }
    }
    console.log(`   ✓ ${table.name}: ${rows.length} baris`);
    rowsByTable.set(table.name, rows);
  }

  return { mode: "supabase", tables, rowsByTable, enums: [], sequences: [] };
}

function printHelp() {
  console.log(`
Supabase Full SQL Exporter (Schema DDL + INSERT INTO)

Penggunaan:
  node scripts/export-supabase-sql.mjs [opsi]

Opsi:
  --out, -o <file>         Nama file output SQL (default: ${DEFAULT_OUTPUT_FILE})
  --page-size <angka>      Jumlah baris per halaman pagination (default: ${DEFAULT_PAGE_SIZE})
  --batch-size <angka>     Jumlah baris per statement INSERT (default: ${DEFAULT_INSERT_BATCH_SIZE})
  --mode <auto|pg|supabase> Sumber metadata & query (default: auto)
  --tables <t1,t2>         Ekspor tabel tertentu saja (dipisah koma)
  --truncate               Tambahkan TRUNCATE TABLE CASCADE sebelum INSERT
  --on-conflict-nothing    Tambahkan ON CONFLICT DO NOTHING di setiap INSERT
  --help, -h               Tampilkan bantuan ini
`);
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseCliArgs(argv);
  if (options.help) {
    printHelp();
    return;
  }

  loadEnvFiles(process.cwd());
  const creds = resolveCredentials(process.env, options.mode);

  console.log(`🔌 Mode ekspor: ${creds.mode === "pg" ? "PostgreSQL Direct (DATABASE_URL)" : "Supabase REST + OpenAPI"}`);
  console.log(`📄 Target output: ${options.out}`);
  console.log("🔍 Mendeteksi tabel schema 'public' & menarik data (pagination)...");

  const exportData =
    creds.mode === "pg"
      ? await exportViaPostgres(creds.databaseUrl, options)
      : await exportViaSupabaseRest(creds.supabaseUrl, creds.serviceRoleKey, options);

  const sqlOutput = generateFullSqlDump({
    mode: exportData.mode,
    tables: exportData.tables,
    rowsByTable: exportData.rowsByTable,
    enums: exportData.enums,
    sequences: exportData.sequences,
    options,
  });

  const outPath = path.resolve(process.cwd(), options.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, sqlOutput, "utf8");

  const sizeKb = (Buffer.byteLength(sqlOutput, "utf8") / 1024).toFixed(2);
  console.log(`✅ Ekspor selesai! File tersimpan di: ${outPath} (${sizeKb} KB)`);
}

const isDirectExecution =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main().catch((err) => {
    console.error(`❌ Gagal mengekspor database: ${err.message}`);
    process.exit(1);
  });
}
