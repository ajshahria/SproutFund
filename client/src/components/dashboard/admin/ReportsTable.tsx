"use client";

import { formatDate } from "@/components/campaigns/CampaignCard";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { api } from "@/lib/api";
import type { Campaign, Report, User } from "@/types";
import { useAdminAction, useReports } from "./useAdmin";

interface ReportRow {
  report: Report;
  /** Missing once deleted. */
  campaign?: Campaign;
  /** Missing once removed or given another role. */
  creator?: User;
}

const close = (report: Report, status: "resolved" | "dismissed") =>
  api.patch(`/reports/${report._id}`, { status });

/** Acts on the report, then marks it resolved. */
async function actAndResolve(
  report: Report,
  act: () => Promise<unknown>,
  done: string,
) {
  await act();
  try {
    await close(report, "resolved");
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    throw new Error(
      `${done} The report is still open, so use Mark resolved. ${reason}`,
    );
  }
}

export function ReportsTable() {
  const query = useReports();
  const { ask, run, busy, dialog } = useAdminAction();

  function actions({ report, campaign, creator }: ReportRow) {
    if (report.status !== "open") return null;
    const title = `"${report.campaign_title}"`;

    const askThenResolve = (
      question: { title: string; message: string; confirmLabel: string },
      act: () => Promise<unknown>,
      done: string,
    ) =>
      ask({ ...question, done, run: () => actAndResolve(report, act, done) });

    return (
      <div className="flex min-w-74 flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() =>
            run({
              run: () => close(report, "dismissed"),
              done: "Report dismissed.",
            })
          }
        >
          Dismiss
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() =>
            run({
              run: () => close(report, "resolved"),
              done: "Report marked as resolved.",
            })
          }
        >
          Mark resolved
        </Button>
        {campaign?.status === "approved" && (
          <Button
            size="sm"
            variant="danger"
            disabled={busy}
            onClick={() =>
              askThenResolve(
                {
                  title: "Suspend campaign?",
                  message: `${title} will be hidden and take no contributions. Contributions waiting for review can only be rejected. You can restore it in Manage Campaigns.`,
                  confirmLabel: "Suspend",
                },
                () =>
                  api.patch(`/campaigns/${campaign._id}/status`, {
                    status: "suspended",
                  }),
                `Suspended ${title}.`,
              )
            }
          >
            Suspend campaign
          </Button>
        )}
        {campaign && (
          <Button
            size="sm"
            variant="danger"
            disabled={busy}
            onClick={() =>
              askThenResolve(
                {
                  title: "Delete campaign?",
                  message: `${title} will be deleted for good. Supporters get back their approved and pending credits.`,
                  confirmLabel: "Delete",
                },
                () => api.delete(`/campaigns/${campaign._id}`),
                `Deleted ${title}.`,
              )
            }
          >
            Delete campaign
          </Button>
        )}
        {creator?.status === "active" && (
          <Button
            size="sm"
            variant="danger"
            disabled={busy}
            onClick={() =>
              askThenResolve(
                {
                  title: "Suspend creator?",
                  message: `${creator.display_name} will not be able to add or edit campaigns, approve contributions or withdraw. Their campaigns stay visible but take no contributions. You can reactivate them in Manage Users.`,
                  confirmLabel: "Suspend",
                },
                () =>
                  api.patch(`/users/${creator._id}/status`, {
                    status: "suspended",
                  }),
                `Suspended ${creator.display_name}.`,
              )
            }
          >
            Suspend creator
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      <QueryResult query={query}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState
              title="No reports"
              message="Campaigns reported by users appear here."
            />
          ) : (
            <Table<ReportRow>
              caption="Reports"
              rows={rows}
              rowKey={({ report }) => report._id}
              columns={[
                {
                  header: "Campaign",
                  cell: ({ report, campaign, creator }) => (
                    <div className="min-w-32">
                      <p className="font-medium">{report.campaign_title}</p>
                      <p className="text-slate-600">
                        {campaign ? `Now ${campaign.status}` : "Deleted"}
                        {creator?.status === "suspended" &&
                          ", creator suspended"}
                      </p>
                    </div>
                  ),
                },
                {
                  header: "Reporter",
                  cell: ({ report }) => (
                    <div className="min-w-36 wrap-anywhere">
                      <p className="font-medium">{report.reporter_name}</p>
                      <p className="text-slate-600">{report.reporter_email}</p>
                    </div>
                  ),
                },
                {
                  header: "Reason",
                  cell: ({ report }) => (
                    <p className="min-w-36 wrap-anywhere">{report.reason}</p>
                  ),
                },
                {
                  header: "Date",
                  cell: ({ report }) => (
                    <div className="space-y-1 whitespace-nowrap">
                      <p>{formatDate(report.date)}</p>
                      <Badge status={report.status} />
                    </div>
                  ),
                },
                { header: "Actions", cell: actions },
              ]}
            />
          )
        }
      </QueryResult>
      <ConfirmDialog {...dialog} />
    </>
  );
}
