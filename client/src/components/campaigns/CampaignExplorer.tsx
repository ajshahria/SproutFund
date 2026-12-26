"use client";

import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Spinner } from "@/components/ui/Spinner";
import { readFilters, useCampaigns } from "@/hooks/useCampaigns";
import { CampaignCard } from "./CampaignCard";
import { CampaignFilters } from "./CampaignFilters";

/** Next.js passes history changes on to useSearchParams. */
function setUrl(params: URLSearchParams, replace = false) {
  const url = params.size > 0 ? `?${params}` : window.location.pathname;
  window.history[replace ? "replaceState" : "pushState"](null, "", url);
}

function setFilter(key: string, value: string, typing?: boolean) {
  const params = new URLSearchParams(window.location.search);
  if (value) params.set(key, value);
  else params.delete(key);
  params.delete("page"); // the old page may not exist in the new results
  setUrl(params, typing);
}

const clearFilters = () => setUrl(new URLSearchParams());

export function CampaignExplorer({ basePath }: { basePath: string }) {
  const searchParams = useSearchParams();
  const filters = readFilters(searchParams);
  const { data, error, isPlaceholderData, isFetching, refetch } =
    useCampaigns(filters);
  const resultsRef = useRef<HTMLDivElement>(null);

  function goToPage(page: number) {
    const params = new URLSearchParams(window.location.search);
    params.set("page", String(page));
    setUrl(params);
    resultsRef.current?.scrollIntoView();
  }

  function renderResults() {
    if (error && !data) {
      return (
        <EmptyState
          title="We could not load the campaigns"
          message={error.message}
          action={
            <Button loading={isFetching} onClick={() => refetch()}>
              Try again
            </Button>
          }
        />
      );
    }
    if (!data) {
      return (
        <div className="flex justify-center py-16 text-primary">
          <Spinner />
        </div>
      );
    }
    if (data.data.length === 0) {
      return Object.values(filters).some((value) => value !== undefined) ? (
        <EmptyState
          title="No campaigns match"
          message="Try another search or fewer filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Show all campaigns
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="No open campaigns yet"
          message="Campaigns appear here once an admin approves them."
        />
      );
    }
    return (
      <>
        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {data.data.map((campaign) => (
            <li key={campaign._id} className="min-w-0">
              <CampaignCard campaign={campaign} basePath={basePath} />
            </li>
          ))}
        </ul>
        <div className="mt-8">
          <Pagination
            page={data.meta?.page ?? 1}
            totalPages={data.meta?.totalPages ?? 1}
            onPageChange={goToPage}
          />
        </div>
      </>
    );
  }

  const total = data?.meta?.total;
  return (
    <>
      <CampaignFilters
        filters={filters}
        onChange={setFilter}
        onClear={clearFilters}
      />
      <div ref={resultsRef} className="scroll-mt-20 pt-6">
        <p role="status" className="mb-4 min-h-5 text-sm text-slate-600">
          {!!total &&
            `${total.toLocaleString("en-US")} ${total === 1 ? "campaign" : "campaigns"}`}
        </p>
        <div
          aria-busy={isPlaceholderData}
          className={
            isPlaceholderData ? "opacity-60 transition-opacity" : undefined
          }
        >
          {renderResults()}
        </div>
      </div>
    </>
  );
}
