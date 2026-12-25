"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { FiLogOut, FiMenu, FiX } from "react-icons/fi";
import { NAVIGATION } from "@/constants/navigation";
import { useAuth } from "@/hooks/useAuth";

const itemClass =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary";

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  return (
    <nav
      aria-label="Dashboard"
      className="flex flex-1 flex-col justify-between gap-6 overflow-y-auto p-4"
    >
      <ul className="space-y-1">
        {NAVIGATION[user.role].map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`${itemClass} ${
                  active
                    ? "bg-primary-light text-primary-dark"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon aria-hidden className="size-5 shrink-0" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={logout}
        className={`${itemClass} text-slate-700 hover:bg-slate-100`}
      >
        <FiLogOut aria-hidden className="size-5 shrink-0" />
        Logout
      </button>
    </nav>
  );
}

/** The fixed column on wide screens. */
export function Sidebar() {
  return (
    <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 border-r border-slate-200 bg-white lg:flex">
      <SidebarNav />
    </aside>
  );
}

/** The menu button and drawer on small screens. */
export function SidebarDrawer() {
  const { user } = useAuth();
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
        className="-ml-2 rounded-lg p-2 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
      >
        <FiMenu aria-hidden className="size-6" />
      </button>
      <dialog
        ref={ref}
        aria-label="Dashboard menu"
        // The dialog itself is only hit when the press lands on the backdrop.
        onMouseDown={(event) => {
          if (event.target !== event.currentTarget) return;
          // Otherwise the press takes focus away from the menu button.
          event.preventDefault();
          close();
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] flex-col overscroll-contain bg-white text-slate-800 shadow-xl backdrop:bg-slate-900/50 open:flex"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="min-w-0">
            <p className="truncate font-semibold">{user?.display_name}</p>
            <p className="text-sm text-slate-600 capitalize">{user?.role}</p>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <FiX aria-hidden className="size-5" />
          </button>
        </div>
        <SidebarNav onNavigate={close} />
      </dialog>
    </>
  );
}
