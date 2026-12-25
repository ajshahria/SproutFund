import { Suspense } from "react";
import { Spinner } from "@/components/ui/Spinner";

export default function DashboardCampaignDetailsPage({ params }: PageProps<"/dashboard/explore/[id]">) {
  return (
    <section className="p-8">
      <h1 className="text-2xl font-bold">Campaign Details</h1>
      <Suspense fallback={<Spinner />}>
        {params.then(({ id }) => (
          <p>Campaign {id}</p>
        ))}
      </Suspense>
    </section>
  );
}
