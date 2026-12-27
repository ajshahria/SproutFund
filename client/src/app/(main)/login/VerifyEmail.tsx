"use client";

import {
  reload,
  sendEmailVerification,
  type User as FirebaseUser,
} from "firebase/auth";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { authErrorMessage } from "@/lib/firebase";

interface VerifyEmailProps {
  firebaseUser: FirebaseUser;
  /** Runs once the email is verified. Its errors are shown here. */
  onVerified: () => Promise<void>;
  onCancel: () => void;
}

/** The step between signing up with an email address and getting an account. */
export function VerifyEmail({
  firebaseUser,
  onVerified,
  onCancel,
}: VerifyEmailProps) {
  const [pending, setPending] = useState<"check" | "send" | null>(null);
  const [error, setError] = useState("");

  async function run(step: "check" | "send", action: () => Promise<void>) {
    setPending(step);
    setError("");
    try {
      await action();
    } catch (error) {
      setError(authErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  const check = () =>
    run("check", async () => {
      await reload(firebaseUser);
      if (!firebaseUser.emailVerified) {
        setError("Your email is not verified yet. Open the link we sent you.");
        return;
      }
      await firebaseUser.getIdToken(true); // the old token still says "not verified"
      await onVerified();
    });

  const sendAgain = () =>
    run("send", async () => {
      await sendEmailVerification(firebaseUser);
      toast.success("Email sent.");
    });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Check your email</h2>
        <p className="mt-1 text-sm wrap-anywhere text-slate-600">
          Open the link we sent to {firebaseUser.email}, then come back here. If
          you cannot find it, look in your spam folder or send it again.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Button
        loading={pending === "check"}
        disabled={pending !== null}
        onClick={check}
        className="w-full"
      >
        I&apos;ve verified my email
      </Button>
      <div className="flex gap-3">
        <Button
          variant="secondary"
          loading={pending === "send"}
          disabled={pending !== null}
          onClick={sendAgain}
          className="flex-1"
        >
          Send again
        </Button>
        <Button
          variant="secondary"
          disabled={pending !== null}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
