"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@/components/campaigns/CampaignCard";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Table } from "@/components/ui/Table";
import type { ContributionStatus } from "@/types";
import { useMyContributions } from "./useSupporter";

interface ContributionTableProps {
  caption: string;
  emptyTitle: string;
  /** Leave out to show every status. */
  status?: ContributionStatus;
}

export function ContributionTable({
  caption,
  emptyTitle,
  status,
}: ContributionTableProps) {
  const [page, setPage] = useState(1);
  const query = useMyContributions(page, status);

  return (
    <QueryResult query={query}>
      {({ data: contributions, meta }) =>
        contributions.length === 0 ? (
          <EmptyState
            title={emptyTitle}
            action={
              <Link href="/dashboard/explore" className={buttonStyles()}>
                Explore campaigns
              </Link>
            }
          />
        ) : (
          <div
            aria-busy={query.isPlaceholderData}
            className={`space-y-6 ${query.isPlaceholderData ? "opacity-60" : ""}`}
          >
            <Table
              caption={caption}
              rows={contributions}
              rowKey={(contribution) => contribution._id}
              columns={[
                {
                  header: "Campaign",
                  cell: (contribution) => (
                    <div className="min-w-48 font-medium">
                      {contribution.campaign_title}
                    </div>
                  ),
                },
                {
                  header: "Creator",
                  cell: (contribution) => contribution.creator_name,
                },
                {
                  header: "Credits",
                  cell: (contribution) =>
                    contribution.contribution_amount.toLocaleString("en-US"),
                },
                {
                  header: "Date",
                  cell: (contribution) => (
                    <span className="whitespace-nowrap">
                      {formatDate(contribution.current_date)}
                    </span>
                  ),
                },
                {
                  header: "Status",
                  cell: (contribution) => (
                    <Badge status={contribution.status} />
                  ),
                },
              ]}
            />
            <Pagination
              page={page}
              totalPages={meta?.totalPages ?? 1}
              onPageChange={setPage}
            />
          </div>
        )
      }
    </QueryResult>
  );
}
