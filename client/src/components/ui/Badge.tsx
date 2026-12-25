import type {
  CampaignStatus,
  ContributionStatus,
  ReportStatus,
  UserStatus,
  WithdrawalStatus,
} from "@/types";

type Status =
  | CampaignStatus
  | ContributionStatus
  | WithdrawalStatus
  | ReportStatus
  | UserStatus;

const amber = "bg-amber-100 text-amber-800";
const green = "bg-green-100 text-green-800";
const red = "bg-red-100 text-red-800";
const grey = "bg-slate-200 text-slate-700";

const colours: Record<Status, string> = {
  pending: amber,
  open: amber,
  approved: green,
  active: green,
  resolved: green,
  rejected: red,
  suspended: grey,
  refunded: grey,
  dismissed: grey,
};

export function Badge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${colours[status]}`}
    >
      {status}
    </span>
  );
}
