import type { PublicStats } from "@/types";

export function PlatformImpact({ stats }: { stats: PublicStats }) {
  const items = [
    { label: "Credits raised", value: stats.creditsRaised },
    { label: "Campaigns", value: stats.campaigns },
    { label: "Supporters", value: stats.supporters },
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
        <dl className="mt-8 grid gap-8 sm:grid-cols-3">
          {items.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="mt-1 text-primary-light">{label}</dt>
              <dd className="text-5xl font-bold tracking-tight text-amber-300">
                {value.toLocaleString("en-US")}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
