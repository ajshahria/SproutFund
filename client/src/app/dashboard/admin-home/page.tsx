import { AdminStats } from "@/components/dashboard/admin/AdminStats";
import { CampaignApprovals } from "@/components/dashboard/admin/CampaignApprovals";
import { WithdrawalRequests } from "@/components/dashboard/admin/WithdrawalRequests";
import { RoleGuard } from "@/guards/RoleGuard";

export default function AdminHomePage() {
  return (
    <RoleGuard roles={["admin"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Admin home</h1>
        <AdminStats />
        <h2 className="mt-10 mb-4 text-lg font-semibold">Campaign approvals</h2>
        <CampaignApprovals />
        <h2 className="mt-10 mb-4 text-lg font-semibold">
          Withdrawal requests
        </h2>
        <WithdrawalRequests />
      </section>
    </RoleGuard>
  );
}
