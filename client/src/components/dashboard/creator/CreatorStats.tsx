"use client";

import { FiActivity, FiFolder, FiTrendingUp } from "react-icons/fi";
import { StatCard } from "@/components/dashboard/StatCard";
import { QueryResult } from "./QueryResult";
import { useCreatorStats } from "./useCreator";

export function CreatorStats() {
  return (
    <QueryResult query={useCreatorStats()}>
      {(stats) => (
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="Total campaigns"
            value={stats.totalCampaigns}
            icon={FiFolder}
          />
          <StatCard
            label="Active campaigns"
            value={stats.activeCampaigns}
            icon={FiActivity}
          />
          <StatCard
            label="Total credits raised"
            value={stats.totalRaised}
            icon={FiTrendingUp}
          />
        </div>
      )}
    </QueryResult>
  );
}
