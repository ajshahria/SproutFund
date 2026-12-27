"use client";

import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { controlStyles } from "@/components/ui/Field";
import { Table } from "@/components/ui/Table";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import type { Role, User } from "@/types";
import { useAdminAction, useUsers } from "./useAdmin";

const ROLES: Role[] = ["supporter", "creator", "admin"];

const removalEffect: Record<Role, string> = {
  supporter: " Their pending contributions will be rejected.",
  creator:
    " Their campaigns will be deleted, supporters refunded and pending withdrawals cancelled.",
  admin: "",
};

function Person({ user }: { user: User }) {
  return (
    <div className="flex min-w-56 items-center gap-3">
      {user.photo_url ? (
        // Users can paste a photo from any host, which next/image does not allow.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.photo_url}
          alt=""
          className="size-9 shrink-0 rounded-full bg-slate-200 object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-light font-semibold text-primary-dark"
        >
          {user.display_name.charAt(0).toUpperCase()}
        </span>
      )}
      <div className="min-w-0">
        <p className="font-medium">{user.display_name}</p>
        <p className="text-slate-600">{user.user_email}</p>
      </div>
    </div>
  );
}

export function ManageUsers() {
  const { user: admin } = useAuth();
  const query = useUsers();
  const { ask, run, busy, dialog } = useAdminAction();
  const isSelf = (user: User) => user._id === admin?._id;

  function changeRole(user: User, role: Role) {
    ask({
      title: "Change role?",
      message:
        role === "admin"
          ? `${user.display_name} will become an admin, with full control of users, campaigns and payments.`
          : `${user.display_name} will change from ${user.role} to ${role}.`,
      confirmLabel: "Change role",
      run: () => api.patch(`/users/${user._id}/role`, { role }),
      done: `${user.display_name} is now ${role === "admin" ? "an" : "a"} ${role}.`,
    });
  }

  function toggleStatus(user: User) {
    const setStatus = (status: User["status"]) => () =>
      api.patch(`/users/${user._id}/status`, { status });
    if (user.status === "suspended") {
      run({
        run: setStatus("active"),
        done: `${user.display_name} is active again.`,
      });
      return;
    }
    ask({
      title: "Suspend user?",
      message: `${user.display_name} will not be able to contribute, buy credits, add or edit campaigns, approve contributions or withdraw. You can reactivate them later.`,
      confirmLabel: "Suspend",
      run: setStatus("suspended"),
      done: `${user.display_name} was suspended.`,
    });
  }

  return (
    <>
      <QueryResult query={query}>
        {(users) =>
          users.length === 0 ? (
            <EmptyState title="There are no users yet" />
          ) : (
            <Table
              caption="Users"
              rows={users}
              rowKey={(user) => user._id}
              columns={[
                { header: "User", cell: (user) => <Person user={user} /> },
                {
                  header: "Role",
                  cell: (user) =>
                    isSelf(user) ? (
                      <span className="capitalize">{user.role}</span>
                    ) : (
                      <select
                        aria-label={`Role of ${user.display_name}`}
                        // Stays on the saved role until the change is confirmed.
                        value={user.role}
                        disabled={busy}
                        onChange={({ target }) =>
                          changeRole(user, target.value as Role)
                        }
                        className={`${controlStyles()} h-9 min-w-32 capitalize`}
                      >
                        {ROLES.map((role) => (
                          <option key={role}>{role}</option>
                        ))}
                      </select>
                    ),
                },
                {
                  header: "Credits",
                  cell: (user) => user.credits.toLocaleString("en-US"),
                },
                {
                  header: "Status",
                  cell: (user) => <Badge status={user.status} />,
                },
                {
                  header: "Actions",
                  cell: (user) =>
                    isSelf(user) ? (
                      <span className="text-slate-600">Your account</span>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy}
                          onClick={() => toggleStatus(user)}
                        >
                          {user.status === "suspended"
                            ? "Reactivate"
                            : "Suspend"}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busy}
                          onClick={() =>
                            ask({
                              title: "Remove user?",
                              message: `${user.display_name} (${user.user_email}) will lose their account for good.${removalEffect[user.role]}`,
                              confirmLabel: "Remove",
                              run: () => api.delete(`/users/${user._id}`),
                              done: `${user.display_name} was removed.`,
                            })
                          }
                        >
                          Remove
                        </Button>
                      </div>
                    ),
                },
              ]}
            />
          )
        }
      </QueryResult>
      <ConfirmDialog {...dialog} />
    </>
  );
}
