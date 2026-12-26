"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRef, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/hooks/useAuth";
import { useContribute } from "@/hooks/useCampaigns";
import type { Campaign } from "@/types";

const format = (credits: number) => credits.toLocaleString("en-US");

interface FormProps {
  campaign: Campaign;
  credits: number;
}

function AmountForm({ campaign, credits }: FormProps) {
  const minimum = campaign.minimum_contribution;
  const contribute = useContribute(campaign._id);
  const sending = useRef(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{ amount: number }>({
    resolver: zodResolver(
      z.object({
        amount: z
          .int("Enter a whole number of credits.")
          .min(minimum, `The minimum is ${format(minimum)} credits.`)
          .max(credits, `You have ${format(credits)} credits available.`),
      }),
    ),
  });

  async function submit({ amount }: { amount: number }) {
    try {
      await contribute.mutateAsync(amount);
      reset();
      toast.success(
        `You contributed ${format(amount)} credits. The creator will review it soon.`,
        { position: "bottom-center" }, // keeps the new balance in view
      );
    } catch {
      // The form shows contribute.error.
    }
  }

  // The button is disabled a moment too late to stop a very fast second click,
  // which would spend the credits twice.
  async function submitOnce(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    await handleSubmit(submit)(event);
    sending.current = false;
  }

  return (
    <form onSubmit={submitOnce} noValidate className="space-y-4">
      <Input
        label="Credits to contribute"
        type="number"
        inputMode="numeric"
        min={minimum}
        max={credits}
        step={1}
        error={errors.amount?.message}
        {...register("amount", { valueAsNumber: true })}
      />
      <p className="text-sm text-slate-600">
        Minimum {format(minimum)}. You have {format(credits)} credits. They are
        returned if the creator rejects your contribution.
      </p>
      {contribute.error && (
        <p role="alert" className="text-sm text-red-700">
          {contribute.error.message}
        </p>
      )}
      <Button type="submit" loading={isSubmitting} className="w-full">
        Contribute
      </Button>
    </form>
  );
}

interface ContributionFormProps {
  campaign: Campaign;
  ended: boolean;
}

export function ContributionForm({ campaign, ended }: ContributionFormProps) {
  const { user, loading } = useAuth();

  if (ended) {
    return (
      <p className="text-slate-600">
        This campaign has ended and no longer takes contributions.
      </p>
    );
  }
  if (loading) return <Spinner />;
  if (!user) {
    return (
      <div className="space-y-4">
        <p className="text-slate-600">
          Log in as a supporter to contribute. New supporters start with free
          credits.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className={buttonStyles()}>
            Log in
          </Link>
          <Link
            href="/register"
            className={buttonStyles({ variant: "secondary" })}
          >
            Register
          </Link>
        </div>
      </div>
    );
  }
  if (user.role !== "supporter") {
    return (
      <p className="text-slate-600">
        Only supporters can contribute to campaigns.
      </p>
    );
  }
  if (user.credits < campaign.minimum_contribution) {
    return (
      <div className="space-y-4">
        <p className="text-slate-600">
          You have {format(user.credits)} credits, and the minimum is{" "}
          {format(campaign.minimum_contribution)}.
        </p>
        <Link href="/dashboard/purchase-credit" className={buttonStyles()}>
          Purchase credits
        </Link>
      </div>
    );
  }
  return <AmountForm campaign={campaign} credits={user.credits} />;
}
