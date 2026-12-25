"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { FullPageSpinner } from "@/guards/FullPageSpinner";
import { useAuth } from "@/hooks/useAuth";

/**
 * For login and register: sends logged-in users to their dashboard.
 * Replacing the form also clears the password that was typed into it.
 */
export function GuestRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  return user ? <FullPageSpinner /> : children;
}
