import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import type {
  AdminStats,
  Campaign,
  CampaignStatus,
  Report,
  User,
  Withdrawal,
} from "@/types";

const getUsers = async () => (await api.get<User[]>("/users")).data;
const getCampaigns = async (status?: CampaignStatus) =>
  (await api.get<Campaign[]>("/campaigns/all", { status })).data;

export const useAdminStats = () =>
  useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => (await api.get<AdminStats>("/stats/dashboard")).data,
  });

export const useUsers = () =>
  useQuery({ queryKey: ["admin", "users"], queryFn: getUsers });

/** Every campaign, or only those with one status. */
export const useAllCampaigns = (status?: CampaignStatus) =>
  useQuery({
    queryKey: ["admin", "campaigns", status],
    queryFn: () => getCampaigns(status),
  });

export const usePendingWithdrawals = () =>
  useQuery({
    queryKey: ["admin", "withdrawals"],
    queryFn: async () =>
      (await api.get<Withdrawal[]>("/withdrawals/pending")).data,
  });

/** Open reports first, each with its campaign and creator if they still exist. */
export const useReports = () =>
  useQuery({
    queryKey: ["admin", "reports"],
    queryFn: async () => {
      const [{ data: reports }, campaigns, users] = await Promise.all([
        api.get<Report[]>("/reports"),
        getCampaigns(),
        getUsers(),
      ]);
      return reports
        .map((report) => ({
          report,
          campaign: campaigns.find(({ _id }) => _id === report.campaign_id),
          creator: users.find(
            ({ user_email, role }) =>
              user_email === report.creator_email && role === "creator",
          ),
        }))
        .sort(
          (a, b) =>
            Number(b.report.status === "open") -
            Number(a.report.status === "open"),
        );
    },
  });

interface Action {
  run: () => Promise<unknown>;
  /** Shown when it worked. */
  done: string;
}

interface Question extends Action {
  title: string;
  message: string;
  confirmLabel: string;
}

/**
 * Runs one action at a time, shows the result, then reloads the tables, also
 * after a failure, when their data may be old. `ask` confirms first: spread
 * `dialog` on a ConfirmDialog.
 */
export function useAdminAction() {
  const queryClient = useQueryClient();
  const [question, setQuestion] = useState<Question | null>(null);
  const running = useRef(false); // stops a second click before the buttons are disabled

  const { mutate, isPending } = useMutation({
    mutationFn: (action: Action) => action.run(),
    onSuccess: (_, action) => toast.success(action.done),
    // Long enough to read why the server refused.
    onError: (error) => toast.error(error.message, { duration: 8000 }),
    onSettled: () => {
      running.current = false;
      setQuestion(null); // an open dialog would cover the message
      return queryClient.invalidateQueries();
    },
  });

  function run(action: Action) {
    if (running.current) return;
    running.current = true;
    mutate(action);
  }

  return {
    ask: setQuestion,
    run,
    busy: isPending,
    dialog: {
      open: question !== null,
      title: question?.title ?? "",
      message: question?.message ?? "",
      confirmLabel: question?.confirmLabel ?? "",
      loading: isPending,
      onConfirm: () => question && run(question),
      onClose: () => setQuestion(null),
    },
  };
}
