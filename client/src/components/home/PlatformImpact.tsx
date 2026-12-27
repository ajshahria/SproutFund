"use client";

import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import type { PublicStats } from "@/types";

export function PlatformImpact() {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["stats", "public"],
    queryFn: async () => (await api.get<PublicStats>("/stats/public")).data,
  });
  const items = [
    { label: "Credits raised", value: data?.creditsRaised },
    { label: "Campaigns", value: data?.campaigns },
    { label: "Supporters", value: data?.supporters },
  ];

  return (
    <section
      aria-labelledby="impact-title"
      className="bg-primary-dark text-white"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="impact-title" className="text-3xl font-bold tracking-tight">
          Platform impact in numbers
        </h2>
        {error && !data ? (
          <div className="mt-8">
            <p className="mb-4 text-primary-light">{error.message}</p>
            <Button
              variant="secondary"
              loading={isFetching}
              onClick={() => refetch()}
            >
              Try again
            </Button>
          </div>
        ) : (
          <dl
            aria-busy={!data}
            className="mt-8 grid gap-8 sm:grid-cols-3"
          >
            {items.map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="mt-1 text-primary-light">{label}</dt>
                <dd className="text-5xl font-bold tracking-tight text-amber-300">
                  {value?.toLocaleString("en-US") ?? "–"}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
