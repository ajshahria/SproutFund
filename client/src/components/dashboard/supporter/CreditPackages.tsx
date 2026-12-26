"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useCheckout } from "./useSupporter";

// For display only: the server charges its own price for the ID.
const PACKAGES = [
  { id: "credits_100", credits: 100, usd: 10 },
  { id: "credits_300", credits: 300, usd: 25 },
  { id: "credits_800", credits: 800, usd: 60 },
  { id: "credits_1500", credits: 1500, usd: 110 },
];

export function CreditPackages() {
  const checkout = useCheckout();
  const [chosen, setChosen] = useState<string | null>(null);
  const leaving = useRef(false); // stops a second click before the buttons are disabled

  function release() {
    leaving.current = false;
    setChosen(null);
  }

  // Back from Stripe can restore this page as it was, with the buttons disabled.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) release();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  async function buy(packageId: string) {
    if (leaving.current) return;
    leaving.current = true;
    setChosen(packageId);
    try {
      const { url } = await checkout.mutateAsync(packageId);
      window.location.assign(url); // the buttons stay disabled while leaving
    } catch {
      release(); // checkout.error is shown below
    }
  }

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PACKAGES.map(({ id, credits, usd }) => (
          <li key={id}>
            <Card className="flex h-full flex-col items-center gap-1 text-center">
              <h2 className="text-3xl font-bold tracking-tight text-primary-dark">
                {credits.toLocaleString("en-US")}
              </h2>
              <p className="text-slate-600">credits</p>
              <p className="my-4 text-xl font-semibold">${usd}</p>
              <Button
                aria-label={`Buy ${credits} credits for $${usd}`}
                loading={chosen === id}
                disabled={chosen !== null}
                onClick={() => buy(id)}
                className="mt-auto w-full"
              >
                Buy
              </Button>
            </Card>
          </li>
        ))}
      </ul>
      {checkout.error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {checkout.error.message}
        </p>
      )}
      <p className="mt-6 text-sm text-slate-600">
        You pay by card on Stripe&apos;s secure page, then come back here.
      </p>
    </>
  );
}
