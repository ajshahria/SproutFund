"use client";

import { useState } from "react";
import { formatDate } from "@/components/campaigns/CampaignCard";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { Table } from "@/components/ui/Table";
import { api } from "@/lib/api";
import type { CampaignStatus } from "@/types";
import { useAdminAction, useAllCampaigns } from "./useAdmin";

const STATUSES: CampaignStatus[] = [
  "pending",
  "approved",
  "rejected",
  "suspended",
];

export function ManageCampaigns() {
  const [status, setStatus] = useState<CampaignStatus | "">("");
  const query = useAllCampaigns(status || undefined);
  const { ask, run, busy, dialog } = useAdminAction();

  return (
    <>
      <div className="mb-6 max-w-xs">
        <Select
          label="Status"
          value={status}
          onChange={({ target }) =>
            setStatus(target.value as CampaignStatus | "")
          }
          className="capitalize"
        >
          <option value="">All statuses</option>
          {STATUSES.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </Select>
      </div>
      <QueryResult query={query}>
        {(campaigns) =>
          campaigns.length === 0 ? (
            <EmptyState
              title={
                status ? `No ${status} campaigns` : "There are no campaigns yet"
              }
            />
          ) : (
            <Table
              caption="Campaigns"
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
                {
                  header: "Raised",
                  cell: (campaign) => (
                    <span className="whitespace-nowrap">
                      {campaign.amount_raised.toLocaleString("en-US")} of{" "}
                      {campaign.funding_goal.toLocaleString("en-US")}
                    </span>
                  ),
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
                  header: "Status",
                  cell: (campaign) => <Badge status={campaign.status} />,
                },
                {
                  header: "Actions",
                  cell: (campaign) => (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() =>
                          ask({
                            title: "Delete campaign?",
                            message: `"${campaign.campaign_title}" will be deleted for good. Supporters get back their approved and pending credits.`,
                            confirmLabel: "Delete",
                            run: () => api.delete(`/campaigns/${campaign._id}`),
                            done: `Deleted "${campaign.campaign_title}".`,
                          })
                        }
                      >
                        Delete
                      </Button>
                      {campaign.status === "suspended" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            run({
                              run: () =>
                                api.patch(`/campaigns/${campaign._id}/status`, {
                                  status: "approved",
                                }),
                              done: `Restored "${campaign.campaign_title}".`,
                            })
                          }
                        >
                          Restore
                        </Button>
                      )}
                    </div>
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
