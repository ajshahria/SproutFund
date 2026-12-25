"use client";

import type { ReactNode } from "react";
import type { Role } from "@/types";

interface RoleGuardProps {
  roles: Role[];
  children: ReactNode;
}

// Placeholder: lets every role through. T04 adds the role check.
export function RoleGuard({ children }: RoleGuardProps) {
  return children;
}
