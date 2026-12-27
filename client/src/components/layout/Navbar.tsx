"use client";

import Link from "next/link";
import { useState } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import { Button, buttonStyles } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { Logo, REPO_URL } from "./Footer";
import { ProfileMenu } from "./ProfileMenu";

const linkClass =
  "rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary";

function NavItems() {
  const { user, loading, logout } = useAuth();

  return (
    <>
      {!loading && !user && (
        <>
          <Link href="/campaigns" className={linkClass}>
            Explore Campaigns
          </Link>
          <Link href="/login" className={linkClass}>
            Login
          </Link>
          <Link href="/register" className={linkClass}>
            Register
          </Link>
        </>
      )}
      {user && (
        <>
          <Link href="/dashboard" className={linkClass}>
            Dashboard
          </Link>
          <span className="px-3 py-2 text-sm font-semibold text-primary-dark">
            {user.credits.toLocaleString("en-US")} credits
          </span>
          {/* As wide as the pop-up, so it opens right under the profile. */}
          <div className="max-w-full max-lg:w-80">
            <ProfileMenu user={user}>
              <span className="max-w-36 truncate font-medium">
                {user.display_name}
              </span>
            </ProfileMenu>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="justify-start"
          >
            Logout
          </Button>
        </>
      )}
      <a
        href={REPO_URL}
        target="_blank"
        rel="noreferrer"
        className={`${buttonStyles({ size: "sm" })} lg:ml-2`}
      >
        Join as Developer
      </a>
    </>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 border-b border-slate-200 bg-white"
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
    >
      <nav aria-label="Main" className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">
          <Logo />
          <div className="hidden items-center gap-1 lg:flex">
            <NavItems />
          </div>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
            className="-mr-2 rounded-lg p-2.5 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
          >
            {open ? (
              <FiX aria-hidden className="size-6" />
            ) : (
              <FiMenu aria-hidden className="size-6" />
            )}
          </button>
        </div>
        {/* Any choice in the menu also closes it. */}
        <div
          id="mobile-menu"
          hidden={!open}
          onClick={() => setOpen(false)}
          className="border-t border-slate-200 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            <NavItems />
          </div>
        </div>
      </nav>
    </header>
  );
}
