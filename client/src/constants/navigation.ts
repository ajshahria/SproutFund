import type { IconType } from "react-icons";
import {
  FiClock,
  FiCompass,
  FiCreditCard,
  FiDollarSign,
  FiFlag,
  FiFolder,
  FiHeart,
  FiHome,
  FiPlusCircle,
  FiUsers,
} from "react-icons/fi";
import type { Role } from "@/types";

export interface NavItem {
  label: string;
  href: string;
  icon: IconType;
}

/** Sidebar links by role. The first link is that role's dashboard home. */
export const NAVIGATION: Record<Role, NavItem[]> = {
  supporter: [
    { label: "Home", href: "/dashboard/supporter-home", icon: FiHome },
    { label: "Explore Campaigns", href: "/dashboard/explore", icon: FiCompass },
    {
      label: "My Contributions",
      href: "/dashboard/my-contributions",
      icon: FiHeart,
    },
    {
      label: "Purchase Credit",
      href: "/dashboard/purchase-credit",
      icon: FiCreditCard,
    },
    {
      label: "Payment History",
      href: "/dashboard/payment-history",
      icon: FiClock,
    },
  ],
  creator: [
    { label: "Home", href: "/dashboard/creator-home", icon: FiHome },
    {
      label: "Add New Campaign",
      href: "/dashboard/add-campaign",
      icon: FiPlusCircle,
    },
    { label: "My Campaigns", href: "/dashboard/my-campaigns", icon: FiFolder },
    {
      label: "Withdrawals",
      href: "/dashboard/withdrawals",
      icon: FiDollarSign,
    },
    {
      label: "Payment History",
      href: "/dashboard/payment-history",
      icon: FiClock,
    },
  ],
  admin: [
    { label: "Home", href: "/dashboard/admin-home", icon: FiHome },
    { label: "Manage Users", href: "/dashboard/manage-users", icon: FiUsers },
    {
      label: "Manage Campaigns",
      href: "/dashboard/manage-campaigns",
      icon: FiFolder,
    },
    {
      label: "Withdrawal Requests",
      href: "/dashboard/withdrawal-requests",
      icon: FiDollarSign,
    },
    { label: "Reports", href: "/dashboard/reports", icon: FiFlag },
  ],
};
