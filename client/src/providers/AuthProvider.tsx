"use client";

import { useQueryClient } from "@tanstack/react-query";
import { signOut } from "firebase/auth";
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, ApiError, TOKEN_KEY } from "@/lib/api";
import { firebaseAuth } from "@/lib/firebase";
import type { AuthState, User } from "@/types";

export const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  /** Never throws. If the server is unreachable, the token and user are kept. */
  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setUser(null); // logged out in another tab
      return;
    }
    // The person may log in or out while the request runs.
    const isCurrent = () => localStorage.getItem(TOKEN_KEY) === token;
    try {
      const { data } = await api.get<User>("/users/me");
      if (isCurrent()) setUser(data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && isCurrent()) {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      }
    }
  }, []);

  const logout = useCallback(async () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    queryClient.clear(); // the next person must not see cached private data
    await signOut(firebaseAuth());
  }, [queryClient]);

  useEffect(() => {
    async function load() {
      await refreshUser();
      setLoading(false);
    }
    load();
  }, [refreshUser]);

  const value = useMemo(
    () => ({ user, loading, logout, refreshUser }),
    [user, loading, logout, refreshUser],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
