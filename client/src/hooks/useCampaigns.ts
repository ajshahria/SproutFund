import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CATEGORIES } from "@/constants/categories";
import { useAuth } from "@/hooks/useAuth";
import { useRequestId } from "@/hooks/useRequestId";
import { api, ApiError } from "@/lib/api";
import type { Campaign, Contribution, Report } from "@/types";

export const SORTS = {
  newest: "Newest",
  ending_soon: "Ending soon",
  most_funded: "Most funded",
  goal_low: "Goal: low to high",
  goal_high: "Goal: high to low",
};

/** Reads the filters from the URL and drops values the server would reject. */
export function readFilters(params: URLSearchParams) {
  const oneOf = (key: string, allowed: readonly string[]) =>
    allowed.find((value) => value === params.get(key));
  const wholeNumber = (key: string) => {
    const value = params.get(key) ?? "";
    return /^\d{1,9}$/.test(value) ? Number(value) : undefined;
  };
  const date = params.get("deadlineBefore") ?? "";
  const validDate =
    /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date));

  return {
    search: params.get("search")?.trim().slice(0, 100) || undefined,
    category: oneOf("category", CATEGORIES),
    minGoal: wholeNumber("minGoal"),
    maxGoal: wholeNumber("maxGoal"),
    deadlineBefore: validDate ? date : undefined,
    sort: oneOf("sort", Object.keys(SORTS)),
    page: wholeNumber("page") || undefined,
  };
}

export type CampaignFilterValues = ReturnType<typeof readFilters>;

/** A 4xx answer stays the same, so only other failures are worth repeating. */
const retry = (failures: number, error: Error) =>
  failures < 2 &&
  !(error instanceof ApiError && error.status >= 400 && error.status < 500);

export function useCampaigns(filters: CampaignFilterValues) {
  return useQuery({
    queryKey: ["campaigns", "list", filters],
    queryFn: () => api.get<Campaign[]>("/campaigns", filters),
    placeholderData: keepPreviousData,
    retry,
  });
}

export function useCampaign(id: string) {
  return useQuery({
    queryKey: ["campaigns", "details", id],
    queryFn: async () => {
      const { data } = await api.get<Campaign>(
        `/campaigns/${encodeURIComponent(id)}`,
      );
      return { ...data, ended: new Date(data.deadline) <= new Date() };
    },
    retry,
  });
}

export function useContribute(campaignId: string) {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  const sendOnce = useRequestId();
  return useMutation({
    mutationFn: (contribution_amount: number) =>
      sendOnce({ campaign_id: campaignId, contribution_amount }, (body) =>
        api.post<Contribution>("/contributions", body),
      ),
    // Also after a failure: the credits or the campaign may have changed elsewhere.
    onSettled: () =>
      Promise.all([refreshUser(), queryClient.invalidateQueries()]),
  });
}

export function useReportCampaign(campaignId: string) {
  return useMutation({
    mutationFn: (reason: string) =>
      api.post<Report>("/reports", { campaign_id: campaignId, reason }),
  });
}
