import { PaymentHistory } from "@/components/dashboard/supporter/PaymentHistory";
import { RoleGuard } from "@/guards/RoleGuard";

export default function PaymentHistoryPage() {
  return (
    <RoleGuard roles={["supporter", "creator"]}>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">
          Payment history
        </h1>
        <PaymentHistory />
      </section>
    </RoleGuard>
  );
}
