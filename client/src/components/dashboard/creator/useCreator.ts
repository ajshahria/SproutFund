import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, type FormEvent } from "react";
import { useRequestId } from "@/hooks/useRequestId";
import { api } from "@/lib/api";
import type {
  Campaign,
  Contribution,
  CreatorStats,
  User,
  Withdrawal,
} from "@/types";

/** Loads one of the creator's own lists or figures. */
const useCreatorQuery = <T>(path: string) =>
  useQuery({
    queryKey: ["creator", path],
    queryFn: async () => (await api.get<T>(path)).data,
  });

export const useCreatorStats = () =>
  useCreatorQuery<CreatorStats>("/stats/dashboard");
export const useContributionsToReview = () =>
  useCreatorQuery<Contribution[]>("/contributions/review");
export const useMyCampaigns = () =>
  useCreatorQuery<Campaign[]>("/campaigns/mine");
export const useMyWithdrawals = () =>
  useCreatorQuery<Withdrawal[]>("/withdrawals/mine");
/** Read fresh, because raised credits change when others act. */
export const useBalance = () => useCreatorQuery<User>("/users/me");

/** Refreshes everything on screen, also after a failure, when data may be old. */
function useCreatorMutation<Input, Output>(
  mutationFn: (input: Input) => Promise<Output>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries(),
  });
}

export const useReviewContribution = () =>
  useCreatorMutation(
    ({ id, action }: { id: string; action: "approve" | "reject" }) =>
      api.patch<Contribution>(`/contributions/${id}/${action}`),
  );

export type NewCampaign = Pick<
  Campaign,
  | "campaign_title"
  | "campaign_story"
  | "category"
  | "funding_goal"
  | "minimum_contribution"
  | "deadline"
  | "reward_info"
  | "campaign_image_url"
>;

export function useAddCampaign() {
  const sendOnce = useRequestId();
  return useCreatorMutation((campaign: NewCampaign) =>
    sendOnce(campaign, (body) => api.post<Campaign>("/campaigns", body)),
  );
}

export type CampaignText = Pick<
  Campaign,
  "campaign_title" | "campaign_story" | "reward_info"
>;

export const useUpdateCampaign = (id: string) =>
  useCreatorMutation((text: CampaignText) =>
    api.patch<Campaign>(`/campaigns/${id}`, text),
  );

export const useDeleteCampaign = () =>
  useCreatorMutation((id: string) => api.delete(`/campaigns/${id}`));

export type NewWithdrawal = Pick<
  Withdrawal,
  "withdrawal_credit" | "payment_system" | "account_number"
>;

export function useRequestWithdrawal() {
  const sendOnce = useRequestId();
  return useCreatorMutation((withdrawal: NewWithdrawal) =>
    sendOnce(withdrawal, (body) => api.post<Withdrawal>("/withdrawals", body)),
  );
}

/**
 * Ignores a second submit while the first one runs. A loading button is
 * disabled a moment too late to stop a very fast double click.
 */
export function useSubmitOnce(submit: (event: FormEvent) => Promise<void>) {
  const sending = useRef(false);
  return async (event: FormEvent) => {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    await submit(event);
    sending.current = false;
  };
}
