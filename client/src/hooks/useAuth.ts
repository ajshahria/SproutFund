import type { AuthState } from "@/types";

// Placeholder: always logged out. T04 connects it to AuthProvider.
const loggedOut: AuthState = {
  user: null,
  loading: false,
  logout: async () => {},
  refreshUser: async () => {},
};

export function useAuth(): AuthState {
  return loggedOut;
}
