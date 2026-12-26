import { MyCampaigns } from "@/components/dashboard/creator/MyCampaigns";
import { RoleGuard } from "@/guards/RoleGuard";

export default function MyCampaignsPage() {
  return (
    <RoleGuard roles={["creator"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">My campaigns</h1>
        <MyCampaigns />
      </section>
    </RoleGuard>
  );
}
