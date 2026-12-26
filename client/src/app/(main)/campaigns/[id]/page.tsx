import { Suspense } from "react";
import { CampaignDetails } from "@/components/campaigns/CampaignDetails";
import { FullPageSpinner } from "@/guards/FullPageSpinner";

export default function CampaignDetailsPage({
  params,
}: PageProps<"/campaigns/[id]">) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<FullPageSpinner />}>
        {params.then(({ id }) => (
          <CampaignDetails id={id} basePath="/campaigns" />
        ))}
      </Suspense>
    </section>
  );
}
