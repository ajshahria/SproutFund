"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FiBell } from "react-icons/fi";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { useAuth } from "@/hooks/useAuth";
import {
  useMarkNotificationsRead,
  useNotifications,
} from "@/hooks/useNotifications";
import type { Notification } from "@/types";

const formatTime = (time: string) =>
  new Date(time).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

interface NotificationListProps {
  notifications: Notification[];
  isNew: (notification: Notification) => boolean;
  onChoose: () => void;
}

function NotificationList({
  notifications,
  isNew,
  onChoose,
}: NotificationListProps) {
  if (notifications.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-sm text-slate-600">
        You have no notifications yet.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-slate-200">
      {notifications.map((notification) => (
        <li key={notification._id}>
          <Link
            href={notification.actionRoute}
            onClick={onChoose}
            className={`block px-4 py-3 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${
              isNew(notification)
                ? "bg-primary-light/50 font-medium hover:bg-primary-light"
                : "hover:bg-slate-100"
            }`}
          >
            {isNew(notification) && <span className="sr-only">New: </span>}
            <span className="wrap-anywhere">{notification.message}</span>
            <time
              dateTime={notification.time}
              className="mt-1 block text-xs font-normal text-slate-600"
            >
              {formatTime(notification.time)}
            </time>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function NotificationBell() {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const query = useNotifications();
  const markRead = useMarkNotificationsRead();
  const [open, setOpen] = useState(false);
  // Unread when the pop-up opened, so they stay highlighted once marked read.
  const [newIds, setNewIds] = useState<string[]>([]);
  const container = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const unread = query.data?.filter(({ is_read }) => !is_read).length ?? 0;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      bell.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function show() {
    setNewIds([]);
    setOpen(true);
    // Marking read covers everything, so load what arrived since the last check.
    const { data, isSuccess } = await query.refetch();
    if (!isSuccess) return;
    const ids = data.filter(({ is_read }) => !is_read).map(({ _id }) => _id);
    if (ids.length === 0) return;
    setNewIds(ids);
    markRead.mutate();
  }

  function choose() {
    setOpen(false);
    // The page may be open already, and the credits may have changed.
    queryClient.invalidateQueries();
    refreshUser();
  }

  return (
    <div ref={container} className="relative">
      <button
        ref={bell}
        type="button"
        aria-label={
          unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        className="relative block rounded-lg p-2.5 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <FiBell aria-hidden className="size-5" />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-0.5 right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[0.6875rem] leading-none font-semibold text-white"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-4 top-18 flex max-h-[min(32rem,calc(100dvh-6rem))] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96"
        >
          <h2 className="border-b border-slate-200 px-4 py-3 font-semibold">
            Notifications
          </h2>
          <div className="overflow-y-auto overscroll-contain">
            <QueryResult query={query}>
              {(notifications) => (
                <NotificationList
                  notifications={notifications}
                  isNew={({ _id, is_read }) => !is_read || newIds.includes(_id)}
                  onChoose={choose}
                />
              )}
            </QueryResult>
          </div>
        </div>
      )}
    </div>
  );
}
