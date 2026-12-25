// The plant grows one stage with each step.
const steps = [
  {
    title: "Get credits",
    text: "New supporters start with 50 free credits. Buy more whenever you need them, from $10 for 100.",
    plant: <ellipse cx="60" cy="105" rx="11" ry="8" fill="#f59e0b" />,
  },
  {
    title: "Back a campaign",
    text: "Give at least the campaign’s minimum. Your credits are held while the creator reviews it.",
    plant: (
      <>
        <path d="M60 112V82" stroke="#0f766e" strokeWidth="5" />
        <path d="M60 88c0-13-8-20-23-20 0 13 8 20 23 20Z" fill="#0f766e" />
        <path d="M60 84c0-12 8-18 22-18 0 12-8 18-22 18Z" fill="#14b8a6" />
      </>
    ),
  },
  {
    title: "The creator decides",
    text: "Approved credits count towards the goal. Rejected credits go straight back to you.",
    plant: (
      <>
        <path d="M60 112V46" stroke="#0f766e" strokeWidth="6" />
        <path d="M60 92c0-14-10-22-28-22 0 14 10 22 28 22Z" fill="#0f766e" />
        <path d="M60 78c0-14 10-22 28-22 0 14-10 22-28 22Z" fill="#14b8a6" />
        <path d="M60 58c0-14-9-22-25-22 0 14 9 22 25 22Z" fill="#14b8a6" />
        <path d="M60 50c0-13 8-20 23-20 0 13-8 20-23 20Z" fill="#0f766e" />
      </>
    ),
  },
  {
    title: "The project grows",
    text: "Once 200 raised credits are available, the creator can request a withdrawal for an admin to approve.",
    plant: (
      <>
        <path d="M60 112V60" stroke="#92400e" strokeWidth="9" />
        <circle cx="60" cy="36" r="28" fill="#0f766e" />
        <circle cx="36" cy="54" r="20" fill="#0f766e" />
        <circle cx="84" cy="54" r="20" fill="#14b8a6" />
        <g fill="#f59e0b">
          <circle cx="50" cy="32" r="5" />
          <circle cx="72" cy="42" r="5" />
          <circle cx="36" cy="58" r="5" />
          <circle cx="88" cy="60" r="5" />
        </g>
      </>
    ),
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-16 border-y border-slate-200 bg-white"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2
          id="how-it-works-title"
          className="text-3xl font-bold tracking-tight"
        >
          How it works
        </h2>
        <ol className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {steps.map((step, i) => (
            <li key={step.title}>
              {/* The soil runs on across the row on wide screens. */}
              <div className="border-b-4 border-amber-800">
                <svg viewBox="0 0 120 112" aria-hidden className="h-32">
                  {step.plant}
                </svg>
              </div>
              <div className="pt-5 lg:pr-6">
                <h3 className="text-lg font-semibold">
                  {i + 1}. {step.title}
                </h3>
                <p className="mt-2 text-slate-600">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
