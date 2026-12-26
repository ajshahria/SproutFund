import { CreditPackages } from "@/components/dashboard/supporter/CreditPackages";
import { RoleGuard } from "@/guards/RoleGuard";

export default function PurchaseCreditPage() {
  return (
    <RoleGuard roles={["supporter"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          Purchase credits
        </h1>
        <CreditPackages />
      </section>
    </RoleGuard>
  );
}
