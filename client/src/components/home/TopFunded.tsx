"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { EmptyState } from "@/components/ui/EmptyState";
import { api } from "@/lib/api";
import type { Campaign } from "@/types";

export function TopFunded() {
  const query = useQuery({
    queryKey: ["campaigns", "top"],
    queryFn: async () => (await api.get<Campaign[]>("/campaigns/top")).data,
  });

  return (
    <section
      aria-labelledby="top-funded-title"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 id="top-funded-title" className="text-3xl font-bold tracking-tight">
          Top funded campaigns
        </h2>
        <Link
          href="/campaigns"
          className="rounded font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          See all campaigns
        </Link>
      </div>
      <QueryResult query={query}>
        {(campaigns) =>
          campaigns.length === 0 ? (
            <EmptyState
              title="No funded campaigns yet"
              message="Campaigns appear here once contributions are approved."
            />
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {campaigns.map((campaign) => (
                <li key={campaign._id}>
                  <Link
                    href={`/campaigns/${campaign._id}`}
                    className="group block h-full overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {/* Creators can use any image host, which next/image does not allow. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={campaign.campaign_image_url}
                      alt=""
                      loading="lazy"
                      className="aspect-8/5 w-full bg-slate-200 object-cover"
                    />
                    <div className="p-5">
                      <h3 className="font-semibold wrap-anywhere group-hover:text-primary">
                        {campaign.campaign_title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600">
                        <span className="text-lg font-bold text-primary-dark">
                          {campaign.amount_raised.toLocaleString("en-US")}
                        </span>{" "}
                        credits raised
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </QueryResult>
    </section>
  );
}
