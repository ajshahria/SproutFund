"use client";

import Link from "next/link";
import { formatDate } from "@/components/campaigns/CampaignCard";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { buttonStyles } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { useAuth } from "@/hooks/useAuth";
import { usePayouts, usePurchases } from "./useSupporter";

const dollars = (amount: number) =>
  amount.toLocaleString("en-US", { style: "currency", currency: "USD" });

const date = (value: string) => (
  <span className="whitespace-nowrap">{formatDate(value)}</span>
);

function Purchases() {
  return (
    <QueryResult query={usePurchases()}>
      {(payments) =>
        payments.length === 0 ? (
          <EmptyState
            title="You have not bought any credits yet"
            action={
              <Link
                href="/dashboard/purchase-credit"
                className={buttonStyles()}
              >
                Purchase credits
              </Link>
            }
          />
        ) : (
          <Table
            caption="Credit purchases"
            rows={payments}
            rowKey={(payment) => payment._id}
            columns={[
              { header: "Date", cell: (payment) => date(payment.payment_date) },
              {
                header: "Credits",
                cell: (payment) => payment.credits.toLocaleString("en-US"),
              },
              {
                header: "Amount",
                cell: (payment) => dollars(payment.amount_usd),
              },
            ]}
          />
        )
      }
    </QueryResult>
  );
}

function Payouts() {
  return (
    <QueryResult query={usePayouts()}>
      {(withdrawals) =>
        withdrawals.length === 0 ? (
          <EmptyState
            title="No payments yet"
            message="Withdrawals appear here once an admin approves them."
          />
        ) : (
          <Table
            caption="Withdrawals paid to you"
            rows={withdrawals}
            rowKey={(withdrawal) => withdrawal._id}
            columns={[
              {
                header: "Requested",
                cell: (withdrawal) => date(withdrawal.withdraw_date),
              },
              {
                header: "Credits",
                cell: (withdrawal) =>
                  withdrawal.withdrawal_credit.toLocaleString("en-US"),
              },
              {
                header: "Amount",
                cell: (withdrawal) => dollars(withdrawal.withdrawal_amount),
              },
              {
                header: "Payment system",
                cell: (withdrawal) => withdrawal.payment_system,
              },
              {
                header: "Account",
                cell: (withdrawal) => withdrawal.account_number,
              },
            ]}
          />
        )
      }
    </QueryResult>
  );
}

export function PaymentHistory() {
  const { user } = useAuth();
  return user?.role === "creator" ? <Payouts /> : <Purchases />;
}
