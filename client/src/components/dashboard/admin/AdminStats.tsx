"use client";

import { FiCreditCard, FiDollarSign, FiHeart, FiUsers } from "react-icons/fi";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { StatCard } from "@/components/dashboard/StatCard";
import { useAdminStats } from "./useAdmin";

export function AdminStats() {
  return (
    <QueryResult query={useAdminStats()}>
      {(stats) => (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Supporters"
            value={stats.totalSupporters}
            icon={FiHeart}
          />
          <StatCard
            label="Creators"
            value={stats.totalCreators}
            icon={FiUsers}
          />
          <StatCard
            label="Available credits"
            value={stats.totalAvailableCredits}
            icon={FiCreditCard}
          />
          <StatCard
            label="Payments processed"
            value={`$${stats.totalPaymentsProcessed.toLocaleString("en-US")}`}
            icon={FiDollarSign}
          />
        </div>
      )}
    </QueryResult>
  );
}
