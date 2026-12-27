"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { FcGoogle } from "react-icons/fc";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { GuestRoute } from "@/guards/GuestRoute";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";
import {
  authErrorMessage,
  firebaseAuth,
  startSession,
  type SignupRole,
} from "@/lib/firebase";
import { loginSchema, type LoginValues } from "@/lib/validators";
import { RolePicker } from "./RolePicker";
import { VerifyEmail } from "./VerifyEmail";

function LoginForm() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  // Signed in with Firebase, but new to SproutFund.
  const [newcomer, setNewcomer] = useState<FirebaseUser | null>(null);
  // Signed up with an email address, but has not opened the link yet.
  const [unverified, setUnverified] = useState<FirebaseUser | null>(null);
  const [role, setRole] = useState<SignupRole>("supporter");
  const [pending, setPending] = useState<"email" | "google" | "role" | null>(
    null,
  );
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function enter(firebaseUser: FirebaseUser, chosenRole?: SignupRole) {
    if (await startSession(firebaseUser, chosenRole)) {
      await refreshUser();
      router.replace("/dashboard");
    } else {
      setUnverified(null);
      setNewcomer(firebaseUser);
    }
  }

  async function run(
    step: "email" | "google" | "role",
    signIn: () => Promise<FirebaseUser>,
    chosenRole?: SignupRole,
  ) {
    setPending(step);
    setError("");
    try {
      await enter(await signIn(), chosenRole);
    } catch (error) {
      if (error instanceof ApiError && error.code === "EMAIL_NOT_VERIFIED") {
        setUnverified(firebaseAuth().currentUser);
      } else {
        setError(authErrorMessage(error));
      }
    } finally {
      setPending(null);
    }
  }

  const loginWithEmail = ({ email, password }: LoginValues) =>
    run("email", async () => {
      const auth = firebaseAuth();
      return (await signInWithEmailAndPassword(auth, email, password)).user;
    });

  const loginWithGoogle = () =>
    run("google", async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      return (await signInWithPopup(firebaseAuth(), provider)).user;
    });

  function finishSignup(event: FormEvent, firebaseUser: FirebaseUser) {
    event.preventDefault();
    run("role", async () => firebaseUser, role);
  }

  async function cancelSignup() {
    setNewcomer(null);
    setUnverified(null);
    setError("");
    await signOut(firebaseAuth());
  }

  const errorMessage = error && (
    <p role="alert" className="text-sm text-red-700">
      {error}
    </p>
  );

  if (unverified) {
    return (
      <VerifyEmail
        firebaseUser={unverified}
        onVerified={() => enter(unverified)}
        onCancel={cancelSignup}
      />
    );
  }

  if (newcomer) {
    return (
      <form
        onSubmit={(event) => finishSignup(event, newcomer)}
        className="space-y-5"
      >
        <div>
          <h2 className="text-lg font-semibold">One last step</h2>
          <p className="mt-1 text-sm text-slate-600">
            {newcomer.email} is new here. Choose a role to create your account.
          </p>
        </div>
        <RolePicker
          name="role"
          selected={role}
          onChange={(event) => setRole(event.target.value as SignupRole)}
        />
        {errorMessage}
        <div className="flex gap-3">
          <Button
            type="submit"
            loading={pending === "role"}
            className="flex-1"
          >
            Create account
          </Button>
          <Button
            variant="secondary"
            disabled={pending !== null}
            onClick={cancelSignup}
          >
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit(loginWithEmail)}
        noValidate
        className="space-y-5"
      >
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
        {errorMessage}
        <Button
          type="submit"
          loading={pending === "email"}
          disabled={pending !== null}
          className="w-full"
        >
          Log in
        </Button>
      </form>
      <p className="text-center text-sm text-slate-600">or</p>
      <Button
        variant="secondary"
        loading={pending === "google"}
        disabled={pending !== null}
        onClick={loginWithGoogle}
        className="w-full"
      >
        <FcGoogle aria-hidden className="size-5" />
        Continue with Google
      </Button>
    </div>
  );
}

export default function LoginPage() {
  return (
    <GuestRoute>
      <section className="mx-auto max-w-md px-4 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Log in</h1>
        <p className="mt-2 mb-6 text-slate-600">
          New to SproutFund?{" "}
          <Link
            href="/register"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
        <Card>
          <LoginForm />
        </Card>
      </section>
    </GuestRoute>
  );
}
