"use client";

import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { formatDate } from "@/components/campaigns/CampaignCard";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import type { Campaign } from "@/types";
import { QueryResult } from "./QueryResult";
import { UpdateCampaignModal } from "./UpdateCampaignModal";
import { useDeleteCampaign, useMyCampaigns } from "./useCreator";

export function MyCampaigns() {
  const query = useMyCampaigns();
  const remove = useDeleteCampaign();
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [deleting, setDeleting] = useState<Campaign | null>(null);

  function confirmDelete(campaign: Campaign) {
    remove.mutate(campaign._id, {
      onSuccess: () => toast.success("Campaign deleted."),
      // Long enough to read why the credits block it.
      onError: (error) => toast.error(error.message, { duration: 8000 }),
      // An open dialog would cover the message.
      onSettled: () => setDeleting(null),
    });
  }

  return (
    <>
      <QueryResult query={query}>
        {(campaigns) =>
          campaigns.length === 0 ? (
            <EmptyState
              title="You have no campaigns yet"
              action={
                <Link href="/dashboard/add-campaign" className={buttonStyles()}>
                  Add a campaign
                </Link>
              }
            />
          ) : (
            <Table
              caption="My campaigns"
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
                { header: "Category", cell: (campaign) => campaign.category },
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
                        variant="secondary"
                        onClick={() => setEditing(campaign)}
                      >
                        Update
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeleting(campaign)}
                      >
                        Delete
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          )
        }
      </QueryResult>
      <UpdateCampaignModal
        campaign={editing}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete campaign?"
        message={`"${deleting?.campaign_title}" will be deleted for good. Supporters get back their approved and pending credits.`}
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => deleting && confirmDelete(deleting)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
