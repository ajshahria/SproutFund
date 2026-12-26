"use client";

import { useState } from "react";
import { formatDate } from "@/components/campaigns/CampaignCard";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Table } from "@/components/ui/Table";
import { api } from "@/lib/api";
import type { Campaign } from "@/types";
import { useAdminAction, useAllCampaigns } from "./useAdmin";

function CampaignPreview({ campaign }: { campaign: Campaign }) {
  const sections = [
    ["Story", campaign.campaign_story],
    ["Reward", campaign.reward_info],
    [
      "Minimum contribution",
      `${campaign.minimum_contribution.toLocaleString("en-US")} credits`,
    ],
    ["Creator", `${campaign.creator_name} (${campaign.creator_email})`],
  ];
  return (
    <div className="space-y-4 text-sm">
      {/* Creators can use any image host, which next/image does not allow. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={campaign.campaign_image_url}
        alt=""
        className="aspect-8/5 w-full rounded-lg bg-slate-200 object-cover"
      />
      <dl className="space-y-4">
        {sections.map(([label, text]) => (
          <div key={label}>
            <dt className="font-semibold">{label}</dt>
            <dd className="mt-1 wrap-break-word whitespace-pre-line text-slate-600">
              {text}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function CampaignApprovals() {
  const query = useAllCampaigns("pending");
  const { ask, run, busy, dialog } = useAdminAction();
  const [viewed, setViewed] = useState<Campaign | null>(null);

  const setStatus =
    (campaign: Campaign, status: "approved" | "rejected") => () =>
      api.patch(`/campaigns/${campaign._id}/status`, { status });

  return (
    <>
      <QueryResult query={query}>
        {(campaigns) =>
          campaigns.length === 0 ? (
            <EmptyState
              title="No campaigns to approve"
              message="New campaigns from creators appear here."
            />
          ) : (
            <Table
              caption="Campaigns to approve"
              rows={campaigns}
              rowKey={(campaign) => campaign._id}
              columns={[
                {
                  header: "Title",
                  cell: (campaign) => (
                    <div className="min-w-48 font-medium">
                      {campaign.campaign_title}
                    </div>
                  ),
                },
                {
                  header: "Creator",
                  cell: (campaign) => campaign.creator_name,
                },
                { header: "Category", cell: (campaign) => campaign.category },
                {
                  header: "Goal",
                  cell: (campaign) =>
                    campaign.funding_goal.toLocaleString("en-US"),
                },
                {
                  header: "Deadline",
                  cell: (campaign) => (
                    <span className="whitespace-nowrap">
                      {formatDate(campaign.deadline)}
                    </span>
                  ),
                },
                {
                  header: "Actions",
                  cell: (campaign) => (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setViewed(campaign)}
                      >
                        View
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          run({
                            run: setStatus(campaign, "approved"),
                            done: `Approved "${campaign.campaign_title}".`,
                          })
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() =>
                          ask({
                            title: "Reject campaign?",
                            message: `"${campaign.campaign_title}" will be rejected and ${campaign.creator_name} will be told. This cannot be undone.`,
                            confirmLabel: "Reject",
                            run: setStatus(campaign, "rejected"),
                            done: `Rejected "${campaign.campaign_title}".`,
                          })
                        }
                      >
                        Reject
                      </Button>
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
        title={viewed?.campaign_title ?? ""}
      >
        {viewed && <CampaignPreview campaign={viewed} />}
      </Modal>
      <ConfirmDialog {...dialog} />
    </>
  );
}
