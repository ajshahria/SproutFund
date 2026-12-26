import { ManageUsers } from "@/components/dashboard/admin/ManageUsers";
import { RoleGuard } from "@/guards/RoleGuard";

export default function ManageUsersPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          Manage users
        </h1>
        <ManageUsers />
      </section>
    </RoleGuard>
  );
}
