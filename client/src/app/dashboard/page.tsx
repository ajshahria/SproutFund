"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { NAVIGATION } from "@/constants/navigation";
import { FullPageSpinner } from "@/guards/FullPageSpinner";
import { useAuth } from "@/hooks/useAuth";

/** Sends each role to its own dashboard home. */
export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace(NAVIGATION[user.role][0].href);
  }, [user, router]);

  return <FullPageSpinner />;
}
