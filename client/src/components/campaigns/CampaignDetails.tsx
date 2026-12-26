"use client";

import Link from "next/link";
import { useState } from "react";
import { FiArrowLeft, FiFlag } from "react-icons/fi";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/hooks/useAuth";
import { useCampaign } from "@/hooks/useCampaigns";
import { ApiError } from "@/lib/api";
import { FundingProgress, formatDate } from "./CampaignCard";
import { ContributionForm } from "./ContributionForm";
import { ReportModal } from "./ReportModal";

interface CampaignDetailsProps {
  id: string;
  /** The explore page to go back to. */
  basePath: string;
}

/** Shared by the public page and the dashboard page. */
export function CampaignDetails({ id, basePath }: CampaignDetailsProps) {
  const { user } = useAuth();
  const { data: campaign, error, isFetching, refetch } = useCampaign(id);
  const [reporting, setReporting] = useState(false);

  // An invalid ID gets 400, and a campaign that is not public gets 404.
  if (
    error instanceof ApiError &&
    (error.status === 404 || error.status === 400)
  ) {
    return (
      <EmptyState
        title="Campaign not found"
        message="It may have been removed or is not open to the public."
        action={
          <Link href={basePath} className={buttonStyles()}>
            Explore campaigns
          </Link>
        }
      />
    );
  }
  if (error && !campaign) {
    return (
      <EmptyState
        title="We could not load this campaign"
        message={error.message}
        action={
          <Button loading={isFetching} onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  }
  if (!campaign) {
    return (
      <div className="flex justify-center py-16 text-primary">
        <Spinner />
      </div>
    );
  }

  const canReport =
    (user?.role === "supporter" || user?.role === "creator") &&
    user.user_email !== campaign.creator_email;
  const facts = [
    ["Creator", campaign.creator_name],
    ["Contact", campaign.creator_email],
    ["Category", campaign.category],
    [
      "Minimum contribution",
      `${campaign.minimum_contribution.toLocaleString("en-US")} credits`,
    ],
    [campaign.ended ? "Ended" : "Ends", formatDate(campaign.deadline)],
  ];

  return (
    <article>
      <Link
        href={basePath}
        className="mb-5 inline-flex items-center gap-2 rounded text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        <FiArrowLeft aria-hidden />
        All campaigns
      </Link>
      <h1 className="text-3xl font-bold tracking-tight wrap-break-word">
        {campaign.campaign_title}
      </h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          {/* Creators can use any image host, which next/image does not allow. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={campaign.campaign_image_url}
            alt=""
            className="aspect-8/5 w-full rounded-xl bg-slate-200 object-cover"
          />
          <section>
            <h2 className="text-xl font-semibold">Story</h2>
            <p className="mt-2 leading-relaxed wrap-break-word whitespace-pre-line text-slate-700">
              {campaign.campaign_story}
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold">Reward</h2>
            <p className="mt-2 leading-relaxed wrap-break-word whitespace-pre-line text-slate-700">
              {campaign.reward_info}
            </p>
          </section>
        </div>
        <div className="min-w-0 space-y-6">
          <Card className="space-y-5">
            <FundingProgress campaign={campaign} />
            <dl className="space-y-3 border-t border-slate-200 pt-4 text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-slate-600">{label}</dt>
                  <dd className="min-w-0 text-right font-medium wrap-break-word">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card>
            <h2 className="mb-3 text-lg font-semibold">
              Support this campaign
            </h2>
            <ContributionForm campaign={campaign} ended={campaign.ended} />
          </Card>
          {canReport && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setReporting(true)}
            >
              <FiFlag aria-hidden />
              Report campaign
            </Button>
          )}
        </div>
      </div>
      <ReportModal
        campaignId={campaign._id}
        open={reporting}
        onClose={() => setReporting(false)}
      />
    </article>
  );
}
