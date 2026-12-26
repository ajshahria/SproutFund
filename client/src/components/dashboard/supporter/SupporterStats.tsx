"use client";

import { FiCheckCircle, FiClock, FiHeart } from "react-icons/fi";
import { QueryResult } from "@/components/dashboard/creator/QueryResult";
import { StatCard } from "@/components/dashboard/StatCard";
import { useSupporterStats } from "./useSupporter";

export function SupporterStats() {
  return (
    <QueryResult query={useSupporterStats()}>
      {(stats) => (
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="Total contributions"
            value={stats.totalContributions}
            icon={FiHeart}
          />
          <StatCard
            label="Pending contributions"
            value={stats.pendingContributions}
            icon={FiClock}
          />
          <StatCard
            label="Approved credits"
            value={stats.totalAmountContributed}
            icon={FiCheckCircle}
          />
        </div>
      )}
    </QueryResult>
  );
}
