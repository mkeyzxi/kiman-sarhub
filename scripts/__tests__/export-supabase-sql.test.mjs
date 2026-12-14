import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  parseCliArgs,
  parseEnvContent,
  loadEnvFiles,
  resolveCredentials,
  escapeSqlString,
  formatSqlValue,
  sortTablesByDependencies,
  parseOpenApiSpecToTables,
  buildCreateTableSql,
  buildInsertStatementsSql,
  generateFullSqlDump,
  fetchAllRowsPaginated,
} from "../export-supabase-sql.mjs";

test("parseEnvContent dan loadEnvFiles memuat kredensial .env dengan aman", () => {
  const parsed = parseEnvContent(`
# Komentar
NEXT_PUBLIC_SUPABASE_URL="https://demo.supabase.co"
SUPABASE_SERVICE_ROLE_KEY='secret-role-key'
DATABASE_URL=postgresql://postgres:pass@localhost:5432/postgres # inline comment
`);
  assert.equal(parsed.NEXT_PUBLIC_SUPABASE_URL, "https://demo.supabase.co");
  assert.equal(parsed.SUPABASE_SERVICE_ROLE_KEY, "secret-role-key");
  assert.equal(parsed.DATABASE_URL, "postgresql://postgres:pass@localhost:5432/postgres");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "env-test-"));
  try {
    fs.writeFileSync(
      path.join(tmpDir, ".env"),
      "SUPABASE_URL=https://from-env.supabase.co\nSUPABASE_SERVICE_ROLE_KEY=key123\n"
    );
    const targetEnv = {};
    loadEnvFiles(tmpDir, targetEnv);
    const creds = resolveCredentials(targetEnv, "auto");
    assert.equal(creds.mode, "supabase");
    assert.equal(creds.supabaseUrl, "https://from-env.supabase.co");
    assert.equal(creds.serviceRoleKey, "key123");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("resolveCredentials memprioritaskan DATABASE_URL pada mode auto dan mendukung fallback NEXT_PUBLIC_SUPABASE_URL", () => {
  const pgCreds = resolveCredentials({
    DATABASE_URL: "postgresql://user:pw@db.supabase.co:5432/postgres",
    NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "srv",
  });
  assert.equal(pgCreds.mode, "pg");

  const supaCreds = resolveCredentials({
    NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "srv",
  });
  assert.equal(supaCreds.mode, "supabase");
  assert.equal(supaCreds.supabaseUrl, "https://abc.supabase.co");
});

test("formatSqlValue meng-escape NULL, boolean, number, text dengan kutip/newline, JSONB, array, timestamp, dan bytea", () => {
  assert.equal(formatSqlValue(null, "text"), "NULL");
  assert.equal(formatSqlValue(undefined, "integer"), "NULL");
  assert.equal(formatSqlValue(true, "boolean"), "TRUE");
  assert.equal(formatSqlValue(false, "boolean"), "FALSE");
  assert.equal(formatSqlValue(42, "integer"), "42");
  assert.equal(formatSqlValue(12.5, "numeric"), "12.5");
  assert.equal(formatSqlValue(123, "text"), "'123'");

  // Teks dengan tanda kutip tunggal dan karakter kontrol
  assert.equal(escapeSqlString("Jum'at Berkah"), "'Jum''at Berkah'");
  assert.equal(
    escapeSqlString("Baris 1\nBaris 2\\C:\\dir\tOK's"),
    "E'Baris 1\\nBaris 2\\\\C:\\\\dir\\tOK''s'"
  );
  assert.equal(escapeSqlString("a\u0000b"), "'ab'");

  // JSON / JSONB termasuk nilai kompleks dengan kutip dan newline
  const jsonOut = formatSqlValue({ note: "O'Reilly\nLine2", tags: ["SAR", 1] }, "jsonb");
  assert.equal(jsonOut, `E'{"note":"O''Reilly\\\\nLine2","tags":["SAR",1]}'::jsonb`);
  assert.equal(formatSqlValue("teks-json", "jsonb"), `'"teks-json"'::jsonb`);

  // PostgreSQL native arrays
  assert.equal(
    formatSqlValue(["Rescue Car", "O'Neill"], "text[]"),
    "ARRAY['Rescue Car', 'O''Neill']::text[]"
  );
  assert.equal(formatSqlValue([], "text[]"), "'{}'::text[]");
  assert.equal(formatSqlValue([1, null, 3], "integer[]"), "ARRAY[1, NULL, 3]::integer[]");

  // Timestamp & Date
  const dt = new Date("2026-12-14T01:02:03.000Z");
  assert.equal(
    formatSqlValue(dt, "timestamp with time zone"),
    "'2026-12-14T01:02:03.000Z'::timestamptz"
  );
  assert.equal(formatSqlValue(dt, "date"), "'2026-12-14'::date");
  assert.equal(
    formatSqlValue("2026-12-14T08:00:00+08:00", "timestamp with time zone"),
    "'2026-12-14T08:00:00+08:00'::timestamptz"
  );

  // Bytea
  assert.equal(formatSqlValue(Buffer.from("hi", "utf8"), "bytea"), "E'\\\\x6869'::bytea");
});

test("parseOpenApiSpecToTables & sortTablesByDependencies mendeteksi tabel, PK, FK, dan mengurutkan parent sebelum child", () => {
  const openApi = {
    paths: {
      "/asets": { get: {}, post: {}, patch: {}, delete: {} },
      "/users": { get: {}, post: {}, patch: {}, delete: {} },
      "/v_ringkasan": { get: {} }, // View read-only harus dilewati
    },
    definitions: {
      asets: {
        required: ["id", "nama"],
        properties: {
          id: { type: "string", format: "text", description: "Note:\nThis is a Primary Key.<pk/>" },
          nama: { type: "string", format: "text" },
          penanggung_jawab: {
            type: "string",
            format: "text",
            description: "Note:\nThis is a Foreign Key to `users.nip`.<fk table='users' column='nip'/>",
          },
          lampiran: { type: "object", format: "jsonb" },
          tags: { type: "array", format: "ARRAY", items: { type: "string", format: "text" } },
          aktif: { type: "boolean", format: "boolean", default: true },
          created_at: { type: "string", format: "timestamp with time zone", default: "now()" },
        },
      },
      users: {
        required: ["nip", "nama"],
        properties: {
          nip: { type: "string", format: "text", description: "<pk/>" },
          nama: { type: "string", format: "text" },
        },
      },
      v_ringkasan: {
        properties: { total: { type: "integer", format: "integer" } },
      },
    },
  };

  const tables = parseOpenApiSpecToTables(openApi);
  assert.equal(tables.length, 2);

  const sorted = sortTablesByDependencies(tables);
  assert.deepEqual(
    sorted.map((t) => t.name),
    ["users", "asets"]
  );

  const createAsetsSql = buildCreateTableSql(sorted[1]);
  assert.match(createAsetsSql, /CREATE TABLE IF NOT EXISTS public\."asets"/);
  assert.match(createAsetsSql, /"lampiran" jsonb/);
  assert.match(createAsetsSql, /"tags" text\[\]/);
  assert.match(createAsetsSql, /"aktif" boolean DEFAULT true/);
  assert.match(createAsetsSql, /PRIMARY KEY \("id"\)/);
});

test("fetchAllRowsPaginated menarik seluruh baris melewati limit tanpa terpotong", async () => {
  const allRows = Array.from({ length: 245 }, (_, idx) => ({
    id: `row-${String(idx + 1).padStart(4, "0")}`,
    nilai: idx + 1,
  }));

  // Simulasikan server dengan max-rows = 70 padahal pageSize diminta = 100
  const mockSupabase = {
    from(tableName) {
      assert.equal(tableName, "asets");
      let wantCount = false;
      return {
        select(_cols, opts) {
          wantCount = opts?.count === "exact";
          return this;
        },
        order() {
          return this;
        },
        async range(from, to) {
          const cappedTo = Math.min(to, from + 69);
          const slice = allRows.slice(from, cappedTo + 1);
          return {
            data: slice,
            error: null,
            count: wantCount ? allRows.length : null,
          };
        },
      };
    },
  };

  const fetched = await fetchAllRowsPaginated(
    mockSupabase,
    { name: "asets", primaryKeys: ["id"], columns: [{ name: "id" }, { name: "nilai" }] },
    100
  );

  assert.equal(fetched.length, 245);
  assert.equal(fetched[0].id, "row-0001");
  assert.equal(fetched[244].id, "row-0245");
});

test("generateFullSqlDump menghasilkan skrip SQL lengkap siap impor", () => {
  const tables = [
    {
      name: "users",
      columns: [
        { name: "nip", type: "text", notNull: true, defaultExpr: null },
        { name: "nama", type: "text", notNull: true, defaultExpr: null },
      ],
      primaryKeys: ["nip"],
      uniqueConstraints: [],
      checkConstraints: [],
      foreignKeys: [],
      indexes: [],
    },
    {
      name: "asets",
      columns: [
        { name: "id", type: "text", notNull: true, defaultExpr: null },
        { name: "penanggung_jawab", type: "text", notNull: false, defaultExpr: null },
        { name: "meta", type: "jsonb", notNull: false, defaultExpr: null },
      ],
      primaryKeys: ["id"],
      uniqueConstraints: [],
      checkConstraints: [],
      foreignKeys: [
        {
          constraintName: "asets_pj_fkey",
          columns: ["penanggung_jawab"],
          refSchema: "public",
          refTable: "users",
          definition: 'FOREIGN KEY ("penanggung_jawab") REFERENCES public."users"("nip")',
        },
      ],
      indexes: [],
    },
  ];

  const rowsByTable = new Map([
    ["users", [{ nip: "19900101", nama: "Budi 'SAR'" }]],
    ["asets", [{ id: "ast-001", penanggung_jawab: "19900101", meta: { kondisi: "Baik" } }]],
  ]);

  const sql = generateFullSqlDump({
    mode: "supabase",
    tables,
    rowsByTable,
    options: { batchSize: 50 },
    exportedAt: "2026-12-14T00:00:00.000Z",
  });

  assert.match(sql, /^-- =+/m);
  assert.match(sql, /BEGIN;/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\."users"/);
  assert.match(sql, /INSERT INTO public\."users" \("nip", "nama"\) VALUES\s+\('19900101', 'Budi ''SAR'''\);/);
  assert.match(sql, /INSERT INTO public\."asets" \("id", "penanggung_jawab", "meta"\) VALUES\s+\('ast-001', '19900101', '\{"kondisi":"Baik"\}'::jsonb\);/);
  assert.match(sql, /ALTER TABLE public\."asets" ADD CONSTRAINT "asets_pj_fkey" FOREIGN KEY/);
  assert.match(sql, /COMMIT;/);

  const insertStmts = buildInsertStatementsSql(tables[0], rowsByTable.get("users"));
  assert.equal(insertStmts.length, 1);

  const cli = parseCliArgs(["--out", "custom.sql", "--page-size=500", "--truncate"]);
  assert.equal(cli.out, "custom.sql");
  assert.equal(cli.pageSize, 500);
  assert.equal(cli.truncate, true);
});
