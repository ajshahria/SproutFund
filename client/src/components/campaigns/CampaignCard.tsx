import Link from "next/link";
import type { Campaign } from "@/types";

export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { dateStyle: "medium" });

export function FundingProgress({ campaign }: { campaign: Campaign }) {
  const { amount_raised, funding_goal } = campaign;
  const percent = Math.floor((amount_raised / funding_goal) * 100);
  return (
    <div>
      <div
        role="progressbar"
        aria-label="Funding progress"
        aria-valuenow={Math.min(percent, 100)}
        className="h-2 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm text-slate-600">
        <span>
          <span className="font-bold text-primary-dark">
            {amount_raised.toLocaleString("en-US")}
          </span>{" "}
          of {funding_goal.toLocaleString("en-US")} credits
        </span>
        <span>{percent}%</span>
      </p>
    </div>
  );
}

interface CampaignCardProps {
  campaign: Campaign;
  /** The explore page the card is on, so details open in the same layout. */
  basePath: string;
}

export function CampaignCard({ campaign, basePath }: CampaignCardProps) {
  return (
    <Link
      href={`${basePath}/${campaign._id}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {/* Creators can use any image host, which next/image does not allow. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={campaign.campaign_image_url}
        alt=""
        loading="lazy"
        className="aspect-8/5 w-full bg-slate-200 object-cover"
      />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm font-medium text-primary">{campaign.category}</p>
        <h2 className="mt-1 font-semibold wrap-break-word group-hover:text-primary">
          {campaign.campaign_title}
        </h2>
        <p className="mt-1 mb-4 text-sm wrap-break-word text-slate-600">
          by {campaign.creator_name}
        </p>
        <div className="mt-auto">
          <FundingProgress campaign={campaign} />
          <p className="mt-3 flex flex-wrap justify-between gap-x-3 border-t border-slate-200 pt-3 text-sm text-slate-600">
            <span>
              From {campaign.minimum_contribution.toLocaleString("en-US")}{" "}
              credits
            </span>
            <span>Ends {formatDate(campaign.deadline)}</span>
          </p>
        </div>
      </div>
    </Link>
  );
}
