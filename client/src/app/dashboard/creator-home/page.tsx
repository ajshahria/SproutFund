import { CreatorStats } from "@/components/dashboard/creator/CreatorStats";
import { ReviewTable } from "@/components/dashboard/creator/ReviewTable";
import { RoleGuard } from "@/guards/RoleGuard";

export default function CreatorHomePage() {
  return (
    <RoleGuard roles={["creator"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Creator home</h1>
        <CreatorStats />
        <h2 className="mt-10 mb-4 text-lg font-semibold">
          Contributions to review
        </h2>
        <ReviewTable />
      </section>
    </RoleGuard>
  );
}
