import { FiBell } from "react-icons/fi";

// Placeholder: T16 adds the pop-up and the unread count.
export function NotificationBell() {
  return (
    <button
      type="button"
      disabled
      aria-label="Notifications"
      className="rounded-lg p-2.5 text-slate-600"
    >
      <FiBell aria-hidden className="size-5" />
    </button>
  );
}
