import { Suspense } from "react";
import { ConfirmPurchase } from "@/components/dashboard/supporter/ConfirmPurchase";
import { FullPageSpinner } from "@/guards/FullPageSpinner";
import { RoleGuard } from "@/guards/RoleGuard";

export default function PurchaseSuccessPage() {
  return (
    <RoleGuard roles={["supporter"]}>
      <section className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Suspense fallback={<FullPageSpinner />}>
          <ConfirmPurchase />
        </Suspense>
      </section>
    </RoleGuard>
  );
}
