import { FirebaseError, getApps, initializeApp } from "firebase/app";
import { getAuth, type Auth, type User as FirebaseUser } from "firebase/auth";
import type { Role, SessionRequest, SessionResponse } from "@/types";
import { api, ApiError, TOKEN_KEY } from "./api";

export type SignupRole = Exclude<Role, "admin">;

/** Starts Firebase on first use, so nothing runs while pages are prerendered. */
export function firebaseAuth(): Auth {
  const app =
    getApps()[0] ??
    initializeApp({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    });
  return getAuth(app);
}

/**
 * Swaps a Firebase sign-in for our access token and saves it.
 * Returns false when the person is new and still has to choose a role.
 */
export async function startSession(
  firebaseUser: FirebaseUser,
  role?: SignupRole,
): Promise<boolean> {
  const body: SessionRequest = {
    idToken: await firebaseUser.getIdToken(),
    role,
    display_name: firebaseUser.displayName ?? undefined,
    photo_url: firebaseUser.photoURL ?? undefined,
  };
  const { data } = await api.post<SessionResponse>("/auth/session", body);
  if (data.needsRole) return false;
  localStorage.setItem(TOKEN_KEY, data.token);
  return true;
}

const messages: Record<string, string> = {
  "auth/invalid-credential": "Wrong email or password.",
  "auth/user-not-found": "Wrong email or password.",
  "auth/wrong-password": "Wrong email or password.",
  "auth/email-already-in-use":
    "This email already has an account. Log in instead.",
  "auth/weak-password": "Choose a stronger password.",
  "auth/password-does-not-meet-requirements": "Choose a stronger password.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/too-many-requests":
    "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed":
    "Could not connect. Check your internet and try again.",
  "auth/popup-blocked":
    "Your browser blocked the Google window. Allow pop-ups and try again.",
  // Closing the Google window is a choice, not an error.
  "auth/popup-closed-by-user": "",
  "auth/cancelled-popup-request": "",
};

/** A message to show the user. Empty when there is nothing to report. */
export function authErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  const known = error instanceof FirebaseError && messages[error.code];
  return typeof known === "string"
    ? known
    : "Something went wrong. Please try again.";
}
