"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { UserPlus, Search, Users, ShieldCheck, UserX, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ResponsiveTable } from "@/components/shared/responsive-table";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { SortControl } from "@/components/ui/sort-control";
import { useDebounce } from "@/hooks/use-debounce";
import { usePagination } from "@/hooks/use-pagination";
import { roleLabels, roleDescriptions } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { AdminPenggunaPageSkeleton } from "@/components/shared/skeletons/admin-pengguna";
import { useQueryScope } from "@/components/shared/query-provider";
import { queryKeys } from "@/lib/query-client";
import type { UserProfile } from "@/types/supabase";

function StatCard({ label, value, icon: Icon, iconBg, iconColor, subText }: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  subText?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-lg", iconBg)}>
          <Icon className={cn("size-6", iconColor)} />
        </div>
        <div>
          <p className="text-lg font-bold text-slate-800">{value}</p>
          <p className="text-sm text-slate-500">{label}</p>
          {subText && <p className="text-xs text-slate-400">{subText}</p>}
        </div>
      </div>
    </Card>
  );
}

function initials(nama: string): string {
  return nama
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function PenggunaPage() {
  const scope = useQueryScope();
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("Semua");
  const [sortBy, setSortBy] = useState("nama");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Debounce search
  const debouncedSearch = useDebounce(searchQuery, 300);

  const usersQuery = useQuery<UserProfile[], Error>({
    queryKey: queryKeys.adminUsers(scope),
    queryFn: async () => {
      const res = await fetch("/api/pengguna");
      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json.error || "Gagal memuat data pengguna");
      }
      return (json.data as UserProfile[]) || [];
    },
  });

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const loading = usersQuery.isPending;
  const error = usersQuery.error?.message ?? null;
  const fetchUsers = () => void usersQuery.refetch();

  const filteredUsers = useMemo(() => {
    const sorted = [...users].sort((a, b) => {
      if (sortBy === "nama") {
        const aVal = a.nama.toLowerCase();
        const bVal = b.nama.toLowerCase();
        return sortDir === "desc" ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
      }
      // Fallback: sort by role
      const aVal = a.role.toLowerCase();
      const bVal = b.role.toLowerCase();
      return sortDir === "desc" ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
    });
    return sorted.filter((user) => {
      const q = debouncedSearch.toLowerCase();
      const matchSearch =
        user.nama.toLowerCase().includes(q) ||
        (user.email || "").toLowerCase().includes(q) ||
        (user.nip || "").toLowerCase().includes(q);
      const matchRole = roleFilter === "Semua" || user.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, debouncedSearch, roleFilter, sortBy, sortDir]);

  // Pagination - panggil sebelum early return
  const pagination = usePagination(filteredUsers.length, 20);
  const paginatedUsers = filteredUsers.slice(
    pagination.startIndex,
    pagination.endIndex
  );

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.aktif).length;
  const inactiveUsers = totalUsers - activeUsers;
  const adminCount = users.filter((u) => u.role === "ADMIN_IT").length;

  const stats = [
    {
      label: "Total Pengguna",
      value: totalUsers,
      subText: `${activeUsers} aktif`,
      icon: Users,
      iconBg: "bg-primary-light dark:bg-orange-500/15",
      iconColor: "text-primary dark:text-orange-400",
    },
    {
      label: "Admin IT",
      value: adminCount,
      subText: roleDescriptions.ADMIN_IT,
      icon: ShieldCheck,
      iconBg: "bg-blue-50 dark:bg-blue-500/15",
      iconColor: "text-blue-700 dark:text-blue-400",
    },
    {
      label: "Akun Nonaktif",
      value: inactiveUsers,
      subText: inactiveUsers > 0 ? "Perlu ditinjau" : "Semua akun aktif",
      icon: UserX,
      iconBg:
        inactiveUsers > 0
          ? "bg-rose-50 dark:bg-rose-500/15"
          : "bg-emerald-50 dark:bg-emerald-500/15",
      iconColor:
        inactiveUsers > 0
          ? "text-rose-700 dark:text-rose-400"
          : "text-emerald-700 dark:text-emerald-400",
    },
  ];

  // Early return setelah semua hooks
  if (loading) {
    return <AdminPenggunaPageSkeleton />;
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-red-600">{error}</p>
        <Button onClick={fetchUsers} variant="outline">Coba Lagi</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Kelola Pengguna</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tambah, ubah, dan nonaktifkan akun pengguna sistem
          </p>
        </div>
        <Link href="/admin/pengguna/tambah">
          <Button className="gap-2">
            <UserPlus className="h-4 w-4" />
            Tambah Pengguna
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* Search + Filter - flat layout, no card wrapper */}
      <div className="sm:px-2 sm:space-y-3 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              aria-label="Cari pengguna berdasarkan nama, email, atau NIP"
              placeholder="Cari nama, email, atau NIP..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select
            aria-label="Filter role pengguna"
            className="sm:w-56"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="Semua">Semua Role</option>
            <option value="ADMIN_IT">Admin IT</option>
            <option value="PENGELOLA_BMN">Pengelola BMN</option>
            <option value="KAKANSAR">Kepala Kantor</option>
            <option value="OPERATOR_LAPANGAN">Operator Lapangan</option>
            <option value="AKUNTOR">Akun Kantor</option>
          </Select>
          <SortControl
            options={[
              { value: "nama", label: "Nama" },
              { value: "role", label: "Role" },
            ]}
            sortBy={sortBy}
            sortDir={sortDir}
            dirLabels={["Descending", "Ascending"]}
            onChange={({ sortBy: s, sortDir: d }) => {
              setSortBy(s);
              setSortDir(d);
            }}
          />
        </div>
      </div>

      {/* Tabel Pengguna - flat layout, no card wrapper */}
      <div className="sm:px-2 sm:pt-4 sm:pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <span className="font-medium text-slate-800">Daftar Pengguna Sistem</span>
          </div>
          <span className="text-xs text-slate-500">
            Menampilkan {filteredUsers.length} dari {totalUsers} pengguna
          </span>
        </div>
        <ResponsiveTable
          data={paginatedUsers}
          getKey={(row) => row.id}
          cardTitle={(row) => row.nama}
          cardSubtitle={(row) => row.nip || row.email}
          cardBadge={(row) => (
            <Badge variant={row.aktif ? "success" : "danger"} className="text-xs">
              {row.aktif ? "Aktif" : "Nonaktif"}
            </Badge>
          )}
          cardPreviewCount={2}
          detailLabel="Lihat detail pengguna"
          emptyMessage="Tidak ada pengguna yang ditemukan"
          fields={[
            {
              key: "nama",
              header: "Nama",
              render: (row) => (
                <Link
                  href={`/admin/pengguna/${row.id}`}
                  className="group flex items-center gap-3"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light">
                    <span className="text-xs font-bold text-primary">
                      {initials(row.nama)}
                    </span>
                  </span>
                  <span className="font-medium text-slate-800 group-hover:text-primary">
                    {row.nama}
                  </span>
                </Link>
              ),
              hideOnCard: true,
            },
            {
              key: "nip",
              header: "NIP",
              render: (row) => (
                <span className="font-mono text-xs text-slate-600">
                  {row.nip || "-"}
                </span>
              ),
              cellClassName: "font-mono text-xs text-slate-600",
            },
            {
              key: "email",
              header: "Email / Kontak",
              render: (row) => (
                <span className="break-all text-slate-600">
                  {row.email || "-"}
                </span>
              ),
              cellClassName: "break-all text-slate-600",
            },
            {
              key: "role",
              header: "Role",
              render: (row) => (
                <Badge variant="outline" className="text-xs">
                  {roleLabels[row.role] || row.role}
                </Badge>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (row) => (
                <Badge
                  variant={row.aktif ? "success" : "danger"}
                  className="text-xs"
                >
                  {row.aktif ? "Aktif" : "Nonaktif"}
                </Badge>
              ),
              hideOnCard: true,
            },
            {
              key: "aksi",
              header: "Aksi",
              render: (row) => (
                <div className="flex items-center justify-end gap-1">
                  <Link
                    href={`/admin/pengguna/${row.id}`}
                    aria-label={`Lihat detail pengguna ${row.nama}`}
                    title={`Lihat detail akun ${row.nama}`}
                  >
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              ),
              headClassName: "text-right",
              hideBelowLg: true,
            },
          ]}
        />

        {/* Pagination Controls */}
        {filteredUsers.length > 0 && (
          <div className="mt-4">
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              pageSize={pagination.pageSize}
              startItem={pagination.startItem}
              endItem={pagination.endItem}
              hasPrevious={pagination.hasPrevious}
              hasNext={pagination.hasNext}
              onPageChange={pagination.goToPage}
              onPageSizeChange={pagination.setPageSize}
              pageSizeOptions={[10, 20, 50, 100]}
            />
          </div>
        )}
      </div>
    </div>
  );
}