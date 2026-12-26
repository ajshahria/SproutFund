"use client";

import { formatDate } from "@/components/campaigns/CampaignCard";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { api } from "@/lib/api";
import type { Withdrawal } from "@/types";
import { useAdminAction, usePendingWithdrawals } from "./useAdmin";

const dollars = (withdrawal: Withdrawal) =>
  withdrawal.withdrawal_amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });

export function WithdrawalRequests() {
  const query = usePendingWithdrawals();
  const { ask, busy, dialog } = useAdminAction();

  return (
    <>
      <QueryResult query={query}>
        {(withdrawals) =>
          withdrawals.length === 0 ? (
            <EmptyState
              title="No withdrawal requests"
              message="Requests from creators appear here."
            />
          ) : (
            <Table
              caption="Withdrawal requests"
              rows={withdrawals}
              rowKey={(withdrawal) => withdrawal._id}
              columns={[
                {
                  header: "Creator",
                  cell: (withdrawal) => (
                    <div className="min-w-32 font-medium">
                      {withdrawal.creator_name}
                    </div>
                  ),
                },
                {
                  header: "Credits",
                  cell: (withdrawal) =>
                    withdrawal.withdrawal_credit.toLocaleString("en-US"),
                },
                { header: "Amount", cell: dollars },
                {
                  header: "Payment system",
                  cell: (withdrawal) => withdrawal.payment_system,
                },
                {
                  header: "Account",
                  cell: (withdrawal) => withdrawal.account_number,
                },
                {
                  header: "Requested",
                  cell: (withdrawal) => (
                    <span className="whitespace-nowrap">
                      {formatDate(withdrawal.withdraw_date)}
                    </span>
                  ),
                },
                {
                  header: "Actions",
                  cell: (withdrawal) => (
                    <Button
                      size="sm"
                      className="whitespace-nowrap"
                      disabled={busy}
                      onClick={() =>
                        ask({
                          title: "Mark as paid?",
                          message: `Confirm that you paid ${dollars(withdrawal)} to ${withdrawal.creator_name} by ${withdrawal.payment_system} (${withdrawal.account_number}). ${withdrawal.withdrawal_credit.toLocaleString("en-US")} credits leave their balance. This cannot be undone.`,
                          confirmLabel: "Payment Success",
                          run: () =>
                            api.patch(`/withdrawals/${withdrawal._id}/approve`),
                          done: `Paid ${dollars(withdrawal)} to ${withdrawal.creator_name}.`,
                        })
                      }
                    >
                      Payment Success
                    </Button>
                  ),
                },
              ]}
            />
          )
        }
      </QueryResult>
      <ConfirmDialog {...dialog} />
    </>
  );
}
