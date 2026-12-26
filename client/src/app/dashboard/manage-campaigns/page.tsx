import { ManageCampaigns } from "@/components/dashboard/admin/ManageCampaigns";
import { RoleGuard } from "@/guards/RoleGuard";

export default function ManageCampaignsPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          Manage campaigns
        </h1>
        <ManageCampaigns />
      </section>
    </RoleGuard>
  );
}
