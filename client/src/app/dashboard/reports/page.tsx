import { ReportsTable } from "@/components/dashboard/admin/ReportsTable";
import { RoleGuard } from "@/guards/RoleGuard";

export default function ReportsPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          Reports
        </h1>
        <ReportsTable />
      </section>
    </RoleGuard>
  );
}
