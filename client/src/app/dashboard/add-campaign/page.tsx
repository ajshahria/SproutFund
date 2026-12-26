import { AddCampaignForm } from "@/components/dashboard/creator/AddCampaignForm";
import { RoleGuard } from "@/guards/RoleGuard";

export default function AddCampaignPage() {
  return (
    <RoleGuard roles={["creator"]}>
      <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Add a campaign</h1>
        <AddCampaignForm />
      </section>
    </RoleGuard>
  );
}
