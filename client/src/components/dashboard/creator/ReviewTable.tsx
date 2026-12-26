"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { formatDate } from "@/components/campaigns/CampaignCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Table } from "@/components/ui/Table";
import type { Contribution } from "@/types";
import { QueryResult } from "./QueryResult";
import { useContributionsToReview, useReviewContribution } from "./useCreator";

const credits = (contribution: Contribution) =>
  contribution.contribution_amount.toLocaleString("en-US");

function ContributionFacts({ contribution }: { contribution: Contribution }) {
  const facts = [
    ["Campaign", contribution.campaign_title],
    ["Supporter", contribution.supporter_name],
    ["Email", contribution.supporter_email],
    ["Amount", `${credits(contribution)} credits`],
    ["Date", formatDate(contribution.current_date)],
  ];
  return (
    <dl className="space-y-3 text-sm">
      {facts.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6">
          <dt className="text-slate-600">{label}</dt>
          <dd className="min-w-0 text-right font-medium wrap-break-word">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ReviewTable() {
  const query = useContributionsToReview();
  const review = useReviewContribution();
  const [viewed, setViewed] = useState<Contribution | null>(null);

  function act(contribution: Contribution, action: "approve" | "reject") {
    const amount = `${credits(contribution)} credits from ${contribution.supporter_name}`;
    review.mutate(
      { id: contribution._id, action },
      {
        onSuccess: () =>
          toast.success(
            action === "approve"
              ? `Approved ${amount}.`
              : `Rejected ${amount}. They were refunded.`,
          ),
        onError: (error) => toast.error(error.message),
      },
    );
  }

  const actionButton = (
    contribution: Contribution,
    action: "approve" | "reject",
  ) => (
    <Button
      size="sm"
      variant={action === "approve" ? "primary" : "danger"}
      disabled={review.isPending}
      loading={
        review.isPending &&
        review.variables.id === contribution._id &&
        review.variables.action === action
      }
      onClick={() => act(contribution, action)}
    >
      {action === "approve" ? "Approve" : "Reject"}
    </Button>
  );

  return (
    <>
      <QueryResult query={query}>
        {(contributions) =>
          contributions.length === 0 ? (
            <EmptyState
              title="Nothing to review"
              message="New contributions to your campaigns appear here."
            />
          ) : (
            <Table
              caption="Contributions to review"
              rows={contributions}
              rowKey={(contribution) => contribution._id}
              columns={[
                {
                  header: "Supporter",
                  cell: (contribution) => contribution.supporter_name,
                },
                {
                  header: "Campaign",
                  cell: (contribution) => (
                    <div className="min-w-40">{contribution.campaign_title}</div>
                  ),
                },
                { header: "Credits", cell: credits },
                {
                  header: "Date",
                  cell: (contribution) => (
                    <span className="whitespace-nowrap">
                      {formatDate(contribution.current_date)}
                    </span>
                  ),
                },
                {
                  header: "Actions",
                  cell: (contribution) => (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setViewed(contribution)}
                      >
                        View
                      </Button>
                      {actionButton(contribution, "approve")}
                      {actionButton(contribution, "reject")}
                    </div>
                  ),
                },
              ]}
            />
          )
        }
      </QueryResult>
      <Modal
        open={viewed !== null}
        onClose={() => setViewed(null)}
        title="Contribution"
      >
        {viewed && <ContributionFacts contribution={viewed} />}
      </Modal>
    </>
  );
}
