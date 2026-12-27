"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { GuestRoute } from "@/guards/GuestRoute";
import { useAuth } from "@/hooks/useAuth";
import {
  authErrorMessage,
  firebaseAuth,
  startSession,
  type SignupRole,
} from "@/lib/firebase";
import { uploadImage } from "@/lib/imgbb";
import { registerSchema, type RegisterValues } from "@/lib/validators";
import { RolePicker } from "../login/RolePicker";
import { VerifyEmail } from "../login/VerifyEmail";

function RegisterForm() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  // Signed up with Firebase, but still has to open the link in the email.
  const [newcomer, setNewcomer] = useState<{
    firebaseUser: FirebaseUser;
    role: SignupRole;
  } | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", photoUrl: "" },
  });

  async function onSubmit(values: RegisterValues) {
    // Upload first, so a failed upload does not leave a half-made account.
    let photoURL = values.photoUrl;
    const file = values.photoFile?.[0];
    if (file) {
      try {
        photoURL = await uploadImage(file);
      } catch (error) {
        setError("photoFile", { message: (error as Error).message });
        return;
      }
    }

    try {
      const { user } = await createUserWithEmailAndPassword(
        firebaseAuth(),
        values.email,
        values.password,
      );
      // Saved in Firebase too, so logging in can finish an interrupted sign-up.
      await updateProfile(user, { displayName: values.name, photoURL });
      await sendEmailVerification(user);
      setNewcomer({ firebaseUser: user, role: values.role });
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : "";
      const field = code.includes("email")
        ? "email"
        : code.includes("password")
          ? "password"
          : "root";
      setError(field, { message: authErrorMessage(error) });
    }
  }

  if (newcomer) {
    const { firebaseUser, role } = newcomer;
    return (
      <VerifyEmail
        firebaseUser={firebaseUser}
        onVerified={async () => {
          await startSession(firebaseUser, role);
          await refreshUser();
          router.replace("/dashboard");
        }}
        onCancel={async () => {
          setNewcomer(null);
          await signOut(firebaseAuth());
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <RolePicker error={errors.role?.message} {...register("role")} />
      <Input
        label="Name"
        autoComplete="name"
        error={errors.name?.message}
        {...register("name")}
      />
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <Input
        label="Password (at least 8 characters)"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <Input
        label="Photo (optional)"
        type="file"
        accept="image/*"
        className="py-2"
        error={errors.photoFile?.message}
        {...register("photoFile")}
      />
      <Input
        label="Or a link to a photo"
        type="url"
        placeholder="https://"
        error={errors.photoUrl?.message}
        {...register("photoUrl")}
      />
      {errors.root && (
        <p role="alert" className="text-sm text-red-700">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" loading={isSubmitting} className="w-full">
        Create account
      </Button>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <GuestRoute>
      <section className="mx-auto max-w-lg px-4 py-12">
        <h1 className="text-3xl font-bold tracking-tight">
          Create your account
        </h1>
        <p className="mt-2 mb-6 text-slate-600">
          Already have one, or want to use Google?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </p>
        <Card>
          <RegisterForm />
        </Card>
      </section>
    </GuestRoute>
  );
}
