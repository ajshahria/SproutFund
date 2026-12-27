"use client";

import { Button } from "@/components/ui/Button";

/** Shown when a page crashes. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 mb-6 text-slate-600">
        This page could not be shown. Please try again.
      </p>
      <Button onClick={retry}>Try again</Button>
    </main>
  );
}
