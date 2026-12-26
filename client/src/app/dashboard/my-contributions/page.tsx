import { ContributionTable } from "@/components/dashboard/supporter/ContributionTable";
import { RoleGuard } from "@/guards/RoleGuard";

export default function MyContributionsPage() {
  return (
    <RoleGuard roles={["supporter"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          My contributions
        </h1>
        <ContributionTable
          caption="My contributions"
          emptyTitle="You have not contributed yet"
        />
      </section>
    </RoleGuard>
  );
}
