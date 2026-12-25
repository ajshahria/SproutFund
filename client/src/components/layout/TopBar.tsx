"use client";

import { useAuth } from "@/hooks/useAuth";
import { Logo } from "./Footer";
import { NotificationBell } from "./NotificationBell";
import { SidebarDrawer } from "./Sidebar";

export function TopBar() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-1">
        <SidebarDrawer />
        <Logo />
      </div>
      <div className="flex min-w-0 items-center gap-1 sm:gap-4">
        <p className="text-right text-sm leading-tight font-semibold text-primary-dark">
          {user.credits.toLocaleString("en-US")}{" "}
          <span className="block text-xs font-medium sm:inline sm:text-sm sm:font-semibold">
            credits
          </span>
        </p>
        <NotificationBell />
        <div className="flex min-w-0 items-center gap-2">
          {user.photo_url ? (
            // Users can paste a photo from any host, which next/image does not allow.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.photo_url}
              alt=""
              className="size-9 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-light font-medium text-primary-dark"
            >
              {user.display_name.charAt(0).toUpperCase()}
            </span>
          )}
          {/* On phones the drawer shows these instead. */}
          <div className="hidden min-w-0 text-sm leading-tight sm:block">
            <p className="max-w-40 truncate font-semibold">
              {user.display_name}
            </p>
            <p className="text-slate-600 capitalize">{user.role}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
