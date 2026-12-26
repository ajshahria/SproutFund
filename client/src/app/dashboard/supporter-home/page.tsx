import { ContributionTable } from "@/components/dashboard/supporter/ContributionTable";
import { SupporterStats } from "@/components/dashboard/supporter/SupporterStats";
import { RoleGuard } from "@/guards/RoleGuard";

export default function SupporterHomePage() {
  return (
    <RoleGuard roles={["supporter"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          Supporter home
        </h1>
        <SupporterStats />
        <h2 className="mt-10 mb-4 text-lg font-semibold">
          Approved contributions
        </h2>
        <ContributionTable
          caption="Approved contributions"
          emptyTitle="No approved contributions yet"
          status="approved"
        />
      </section>
    </RoleGuard>
  );
}
