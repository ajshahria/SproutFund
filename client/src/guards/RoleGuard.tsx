"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import type { Role } from "@/types";
import { FullPageSpinner } from "./FullPageSpinner";

interface RoleGuardProps {
  roles: Role[];
  children: ReactNode;
}

/** Use inside PrivateRoute. Sends other roles to their own dashboard. */
export function RoleGuard({ roles, children }: RoleGuardProps) {
  const { user } = useAuth();
  const router = useRouter();
  const denied = !!user && !roles.includes(user.role);

  useEffect(() => {
    if (denied) router.replace("/dashboard");
  }, [denied, router]);

  return user && !denied ? children : <FullPageSpinner />;
}
