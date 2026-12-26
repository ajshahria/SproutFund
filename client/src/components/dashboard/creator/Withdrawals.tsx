"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import { FiClock, FiDollarSign, FiTrendingUp } from "react-icons/fi";
import { z } from "zod";
import { formatDate } from "@/components/campaigns/CampaignCard";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Table } from "@/components/ui/Table";
import type { PaymentSystem } from "@/types";
import { QueryResult } from "./QueryResult";
import {
  useBalance,
  useMyWithdrawals,
  useRequestWithdrawal,
  useSubmitOnce,
  type NewWithdrawal,
} from "./useCreator";

// The same rules as the server.
const CREDITS_PER_USD = 20;
const MIN_AVAILABLE = 200;
const STEP = 20;
const PAYMENT_SYSTEMS = [
  "Stripe",
  "Bkash",
  "Rocket",
  "Nagad",
] as const satisfies PaymentSystem[];

const dollars = (credits: number) =>
  (credits / CREDITS_PER_USD).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });

function WithdrawalForm({ available }: { available: number }) {
  const request = useRequestWithdrawal();
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewWithdrawal>({
    resolver: zodResolver(
      z.object({
        withdrawal_credit: z
          .int("Enter a whole number of credits.")
          .min(STEP, `Withdraw at least ${STEP} credits.`)
          .multipleOf(STEP, `Use a multiple of ${STEP} credits.`)
          .max(
            available,
            `You have ${available.toLocaleString("en-US")} credits available.`,
          ),
        payment_system: z.enum(PAYMENT_SYSTEMS, "Choose a payment system."),
        account_number: z
          .string()
          .trim()
          .min(1, "Enter your account number.")
          .max(50, "Use 50 characters or fewer."),
      }),
    ),
  });
  const typed = useWatch({ control, name: "withdrawal_credit" });
  const amount = typed > 0 ? typed : 0; // an empty field is NaN
  const insufficient = available < MIN_AVAILABLE || amount > available;

  async function submit(withdrawal: NewWithdrawal) {
    try {
      await request.mutateAsync(withdrawal);
      reset();
      toast.success(
        `You requested ${dollars(withdrawal.withdrawal_credit)}. An admin will review it soon.`,
      );
    } catch {
      // The form shows request.error.
    }
  }
  const submitOnce = useSubmitOnce((event) => handleSubmit(submit)(event));

  return (
    <form onSubmit={submitOnce} noValidate className="space-y-5">
      <p className="text-sm text-slate-600">
        {CREDITS_PER_USD} raised credits are worth $1. You can withdraw once you
        have {MIN_AVAILABLE} credits available, in multiples of {STEP}.
      </p>
      <div className="grid items-start gap-5 sm:grid-cols-2">
        <Input
          label="Credits to withdraw"
          type="number"
          inputMode="numeric"
          min={STEP}
          max={available}
          step={STEP}
          error={errors.withdrawal_credit?.message}
          {...register("withdrawal_credit", { valueAsNumber: true })}
        />
        <Input label="You receive" value={dollars(amount)} readOnly />
        <Select
          label="Payment system"
          defaultValue=""
          error={errors.payment_system?.message}
          {...register("payment_system")}
        >
          <option value="" disabled>
            Choose a payment system
          </option>
          {PAYMENT_SYSTEMS.map((system) => (
            <option key={system}>{system}</option>
          ))}
        </Select>
        <Input
          label="Account number"
          maxLength={50}
          autoComplete="off"
          error={errors.account_number?.message}
          {...register("account_number")}
        />
      </div>
      {request.error && (
        <p role="alert" className="text-sm text-red-700">
          {request.error.message}
        </p>
      )}
      {insufficient ? (
        <p role="status" className="font-semibold text-red-700">
          Insufficient credit
        </p>
      ) : (
        <Button type="submit" loading={isSubmitting}>
          Request withdrawal
        </Button>
      )}
    </form>
  );
}

function RequestsTable() {
  return (
    <QueryResult query={useMyWithdrawals()}>
      {(withdrawals) =>
        withdrawals.length === 0 ? (
          <EmptyState title="You have not requested a withdrawal yet" />
        ) : (
          <Table
            caption="Your withdrawal requests"
            rows={withdrawals}
            rowKey={(withdrawal) => withdrawal._id}
            columns={[
              {
                header: "Date",
                cell: (withdrawal) => (
                  <span className="whitespace-nowrap">
                    {formatDate(withdrawal.withdraw_date)}
                  </span>
                ),
              },
              {
                header: "Credits",
                cell: (withdrawal) =>
                  withdrawal.withdrawal_credit.toLocaleString("en-US"),
              },
              {
                header: "Amount",
                cell: (withdrawal) => dollars(withdrawal.withdrawal_credit),
              },
              {
                header: "Payment system",
                cell: (withdrawal) => withdrawal.payment_system,
              },
              {
                header: "Account",
                cell: (withdrawal) => withdrawal.account_number,
              },
              {
                header: "Status",
                cell: (withdrawal) => <Badge status={withdrawal.status} />,
              },
            ]}
          />
        )
      }
    </QueryResult>
  );
}

export function Withdrawals() {
  return (
    <div className="space-y-8">
      <QueryResult query={useBalance()}>
        {({ raised_credits, reserved_credits, status }) => {
          const available = raised_credits - reserved_credits;
          return (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <StatCard
                  label="Available raised credits"
                  value={available}
                  icon={FiTrendingUp}
                />
                <StatCard
                  label="Worth"
                  value={dollars(available)}
                  icon={FiDollarSign}
                />
                <StatCard
                  label="Credits in pending requests"
                  value={reserved_credits}
                  icon={FiClock}
                />
              </div>
              {status === "suspended" ? (
                <EmptyState
                  title="Your account is suspended"
                  message="You cannot withdraw while it is suspended."
                />
              ) : (
                <Card>
                  <h2 className="mb-2 text-lg font-semibold">
                    Request a withdrawal
                  </h2>
                  <WithdrawalForm available={available} />
                </Card>
              )}
            </>
          );
        }}
      </QueryResult>
      <section>
        <h2 className="mb-4 text-lg font-semibold">Your requests</h2>
        <RequestsTable />
      </section>
    </div>
  );
}
