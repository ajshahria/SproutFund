"use client";

import { useContext } from "react";
import { AuthContext } from "@/providers/AuthProvider";
import type { AuthState } from "@/types";

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider");
  return auth;
}
