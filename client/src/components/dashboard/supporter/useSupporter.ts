import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { api, ApiError } from "@/lib/api";
import type {
  CheckoutRequest,
  CheckoutResponse,
  ConfirmPaymentRequest,
  ConfirmPaymentResponse,
  Contribution,
  ContributionStatus,
  Payment,
  SupporterStats,
  Withdrawal,
} from "@/types";

export const useSupporterStats = () =>
  useQuery({
    queryKey: ["supporter", "stats"],
    queryFn: async () =>
      (await api.get<SupporterStats>("/stats/dashboard")).data,
  });

/** One page of 10, newest first. */
export const useMyContributions = (page: number, status?: ContributionStatus) =>
  useQuery({
    queryKey: ["supporter", "contributions", status, page],
    queryFn: () =>
      api.get<Contribution[]>("/contributions/mine", {
        status,
        page,
        limit: 10,
      }),
    placeholderData: keepPreviousData,
  });

export const usePurchases = () =>
  useQuery({
    queryKey: ["supporter", "purchases"],
    queryFn: async () => (await api.get<Payment[]>("/payments/mine")).data,
  });

export const usePayouts = () =>
  useQuery({
    queryKey: ["creator", "payouts"],
    queryFn: async () =>
      (await api.get<Withdrawal[]>("/withdrawals/mine", { status: "approved" }))
        .data,
  });

/** Creates the Stripe page. The server decides the price. */
export const useCheckout = () =>
  useMutation({
    mutationFn: async (packageId: string) => {
      const body: CheckoutRequest = { packageId };
      return (await api.post<CheckoutResponse>("/payments/checkout", body)).data;
    },
  });

/**
 * Adds the credits of a paid Stripe session. A query rather than a mutation,
 * because the server adds them only once however often this runs.
 */
export function useConfirmPayment(sessionId: string) {
  const { refreshUser } = useAuth();
  return useQuery({
    queryKey: ["supporter", "confirm", sessionId],
    queryFn: async () => {
      const body: ConfirmPaymentRequest = { sessionId };
      const { data } = await api.post<ConfirmPaymentResponse>(
        "/payments/confirm",
        body,
      );
      await refreshUser(); // the top bar shows the credits
      return data;
    },
    staleTime: Infinity,
    // A 4xx answer stays the same.
    retry: (failures, error) =>
      failures < 2 &&
      !(error instanceof ApiError && error.status >= 400 && error.status < 500),
  });
}
