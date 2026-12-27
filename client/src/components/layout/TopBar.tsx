"use client";

import { useAuth } from "@/hooks/useAuth";
import { Logo } from "./Footer";
import { NotificationBell } from "./NotificationBell";
import { ProfileMenu } from "./ProfileMenu";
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
        <ProfileMenu user={user}>
          {/* On phones the drawer shows these instead. */}
          <span className="hidden min-w-0 leading-tight sm:block">
            <span className="block max-w-40 truncate font-semibold">
              {user.display_name}
            </span>
            <span className="block text-slate-600 capitalize">{user.role}</span>
          </span>
        </ProfileMenu>
      </div>
    </header>
  );
}
