"use client";

import type { ReactNode } from "react";
import { FiLogOut } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { usePopup } from "@/hooks/usePopup";
import type { User } from "@/types";

function Avatar({ user, className }: { user: User; className: string }) {
  return user.photo_url ? (
    // Users can paste a photo from any host, which next/image does not allow.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={user.photo_url}
      alt=""
      className={`${className} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <span
      aria-hidden
      className={`${className} flex shrink-0 items-center justify-center rounded-full bg-primary-light font-medium text-primary-dark`}
    >
      {user.display_name.charAt(0).toUpperCase()}
    </span>
  );
}

interface ProfileMenuProps {
  user: User;
  /** What the button shows next to the photo. */
  children: ReactNode;
}

/** The profile button. It opens the person's account details and Logout. */
export function ProfileMenu({ user, children }: ProfileMenuProps) {
  const { logout } = useAuth();
  const { open, setOpen, container, trigger } = usePopup();
  const details = [
    { label: "Role", value: <span className="capitalize">{user.role}</span> },
    { label: "Credits", value: user.credits.toLocaleString("en-US") },
    {
      label: "Member since",
      value: new Date(user.createdAt).toLocaleDateString("en-US", {
        dateStyle: "medium",
      }),
    },
  ];

  return (
    <div
      ref={container}
      // The phone menu closes on any click inside it, which would close this too.
      onClick={(event) => event.stopPropagation()}
      className="relative min-w-0"
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`Your account, ${user.display_name}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex max-w-full items-center gap-2 rounded-lg p-1 text-left text-sm hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Avatar user={user} className="size-9" />
        {children}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Your account"
          className="fixed inset-x-4 top-18 rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-72"
        >
          <div className="flex items-center gap-3">
            <Avatar user={user} className="size-12 text-lg" />
            <div className="min-w-0">
              <p className="font-semibold wrap-anywhere">{user.display_name}</p>
              <p className="text-sm wrap-anywhere text-slate-600">
                {user.user_email}
              </p>
            </div>
          </div>
          <dl className="my-4 space-y-2 border-y border-slate-200 py-4 text-sm">
            {details.map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <Button variant="secondary" onClick={logout} className="w-full">
            <FiLogOut aria-hidden className="size-4" />
            Logout
          </Button>
        </div>
      )}
    </div>
  );
}
