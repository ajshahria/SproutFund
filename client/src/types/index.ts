import type { Category } from "@/constants/categories";

// Collections. Dates arrive as ISO strings in JSON.

export type Role = "supporter" | "creator" | "admin";
export type UserStatus = "active" | "suspended";
export type CampaignStatus = "pending" | "approved" | "rejected" | "suspended";
export type ContributionStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "refunded";
export type WithdrawalStatus = "pending" | "approved";
export type ReportStatus = "open" | "resolved" | "dismissed";
export type PaymentSystem = "Stripe" | "Bkash" | "Rocket" | "Nagad";

export interface User {
  _id: string;
  firebase_uid: string;
  display_name: string;
  user_email: string;
  photo_url: string;
  role: Role;
  status: UserStatus;
  credits: number;
  raised_credits: number;
  reserved_credits: number;
  createdAt: string;
  updatedAt: string;
}

export interface SignupGrant {
  _id: string;
  email: string;
  credits: number;
  createdAt: string;
  updatedAt: string;
}

export interface Campaign {
  _id: string;
  campaign_title: string;
  campaign_story: string;
  category: Category;
  funding_goal: number;
  minimum_contribution: number;
  deadline: string;
  reward_info: string;
  campaign_image_url: string;
  creator_name: string;
  creator_email: string;
  amount_raised: number;
  status: CampaignStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Contribution {
  _id: string;
  campaign_id: string;
  campaign_title: string;
  contribution_amount: number;
  supporter_email: string;
  supporter_name: string;
  creator_name: string;
  creator_email: string;
  current_date: string;
  status: ContributionStatus;
}

export interface Payment {
  _id: string;
  user_email: string;
  user_name: string;
  credits: number;
  amount_usd: number;
  stripe_session_id: string;
  payment_date: string;
}

export interface Withdrawal {
  _id: string;
  creator_email: string;
  creator_name: string;
  withdrawal_credit: number;
  withdrawal_amount: number;
  payment_system: PaymentSystem;
  account_number: string;
  withdraw_date: string;
  status: WithdrawalStatus;
}

export interface Notification {
  _id: string;
  message: string;
  toEmail: string;
  actionRoute: string;
  time: string;
  is_read: boolean;
}

export interface Report {
  _id: string;
  campaign_id: string;
  campaign_title: string;
  creator_email: string;
  reporter_name: string;
  reporter_email: string;
  reason: string;
  date: string;
  status: ReportStatus;
}

// Shared contracts

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  data: T;
  meta?: PageMeta;
}

export interface ApiErrorBody {
  message: string;
  code: string;
}

export interface SessionRequest {
  idToken: string;
  role?: Role;
  display_name?: string;
  photo_url?: string;
}

export type SessionResponse =
  | { token: string; user: User; needsRole?: never }
  | { needsRole: true };

export interface CheckoutRequest {
  packageId: string;
}

export interface CheckoutResponse {
  url: string;
}

export interface ConfirmPaymentRequest {
  sessionId: string;
}

export interface ConfirmPaymentResponse {
  credits: number;
}

export interface PublicStats {
  campaigns: number;
  supporters: number;
  creditsRaised: number;
}

export interface SupporterStats {
  totalContributions: number;
  pendingContributions: number;
  totalAmountContributed: number;
}

export interface CreatorStats {
  totalCampaigns: number;
  activeCampaigns: number;
  totalRaised: number;
}

export interface AdminStats {
  totalSupporters: number;
  totalCreators: number;
  totalAvailableCredits: number;
  totalPaymentsProcessed: number;
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  logout(): Promise<void>;
  refreshUser(): Promise<void>;
}
