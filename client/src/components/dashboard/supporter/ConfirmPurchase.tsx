"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FiCheckCircle } from "react-icons/fi";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { ApiError } from "@/lib/api";
import { useConfirmPayment } from "./useSupporter";

const backLink = (
  <Link href="/dashboard/purchase-credit" className={buttonStyles()}>
    Back to packages
  </Link>
);

function Confirmation({ sessionId }: { sessionId: string }) {
  const { data, error, isFetching, refetch } = useConfirmPayment(sessionId);

  if (data) {
    return (
      <Card className="py-10 text-center">
        <FiCheckCircle aria-hidden className="mx-auto size-12 text-primary" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          Payment successful
        </h1>
        <p className="mt-2 text-slate-600">
          You now have {data.credits.toLocaleString("en-US")} credits.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/explore" className={buttonStyles()}>
            Explore campaigns
          </Link>
          <Link
            href="/dashboard/payment-history"
            className={buttonStyles({ variant: "secondary" })}
          >
            Payment history
          </Link>
        </div>
      </Card>
    );
  }
  // Too many requests (429) passes with time, so it gets a Try again button below.
  if (
    error instanceof ApiError &&
    error.status >= 400 &&
    error.status < 500 &&
    error.status !== 429
  ) {
    return (
      <EmptyState
        title="We could not confirm this payment"
        message={error.message}
        action={backLink}
      />
    );
  }
  if (error) {
    return (
      <EmptyState
        title="We could not confirm your payment yet"
        message={`${error.message} Trying again will not charge you twice.`}
        action={
          <Button loading={isFetching} onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-primary">
      <Spinner />
      <p className="text-slate-600">Confirming your payment…</p>
    </div>
  );
}

export function ConfirmPurchase() {
  const sessionId = useSearchParams().get("session_id");
  return sessionId ? (
    <Confirmation sessionId={sessionId} />
  ) : (
    <EmptyState title="There is no payment to confirm" action={backLink} />
  );
}
