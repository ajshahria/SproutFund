"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/hooks/useAuth";
import { TOKEN_KEY } from "@/lib/api";
import { FullPageSpinner } from "./FullPageSpinner";

/** Waits until loading ends, then shows the page or sends visitors to login. */
export function PrivateRoute({ children }: { children: ReactNode }) {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  // A token without a user means the server could not be reached, so the
  // person is still logged in. Loading is never false during prerendering.
  const offline = !loading && !user && !!localStorage.getItem(TOKEN_KEY);
  const loggedOut = !loading && !user && !offline;

  useEffect(() => {
    if (loggedOut) router.replace("/login");
  }, [loggedOut, router]);

  async function retry() {
    setRetrying(true);
    await refreshUser();
    setRetrying(false);
  }

  if (user) return children;
  if (offline) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-16">
        <EmptyState
          title="We could not load your account"
          message="You are still logged in. Check your connection and try again."
          action={
            <Button loading={retrying} onClick={retry}>
              Try again
            </Button>
          }
        />
      </div>
    );
  }
  return <FullPageSpinner />;
}
