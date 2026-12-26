import { Suspense } from "react";
import { CampaignExplorer } from "@/components/campaigns/CampaignExplorer";
import { FullPageSpinner } from "@/guards/FullPageSpinner";

export default function CampaignsPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">
        Explore campaigns
      </h1>
      <Suspense fallback={<FullPageSpinner />}>
        <CampaignExplorer basePath="/campaigns" />
      </Suspense>
    </section>
  );
}
