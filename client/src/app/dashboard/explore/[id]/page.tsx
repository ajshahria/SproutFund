import { Suspense } from "react";
import { CampaignDetails } from "@/components/campaigns/CampaignDetails";
import { FullPageSpinner } from "@/guards/FullPageSpinner";
import { RoleGuard } from "@/guards/RoleGuard";

export default function DashboardCampaignDetailsPage({
  params,
}: PageProps<"/dashboard/explore/[id]">) {
  return (
    <RoleGuard roles={["supporter"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Suspense fallback={<FullPageSpinner />}>
          {params.then(({ id }) => (
            <CampaignDetails id={id} basePath="/dashboard/explore" />
          ))}
        </Suspense>
      </section>
    </RoleGuard>
  );
}
