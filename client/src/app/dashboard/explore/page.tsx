import { Suspense } from "react";
import { CampaignExplorer } from "@/components/campaigns/CampaignExplorer";
import { FullPageSpinner } from "@/guards/FullPageSpinner";
import { RoleGuard } from "@/guards/RoleGuard";

export default function DashboardExplorePage() {
  return (
    <RoleGuard roles={["supporter"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          Explore campaigns
        </h1>
        <Suspense fallback={<FullPageSpinner />}>
          <CampaignExplorer basePath="/dashboard/explore" />
        </Suspense>
      </section>
    </RoleGuard>
  );
}
