import type { IconType } from "react-icons";
import { Card } from "@/components/ui/Card";

interface StatCardProps {
  label: string;
  /** Numbers get thousands separators. Pass text for money, such as "$1,250". */
  value: number | string;
  icon: IconType;
}

export function StatCard({ label, value, icon: Icon }: StatCardProps) {
  return (
    <Card className="flex items-center gap-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
        <Icon aria-hidden className="size-6" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-slate-600">{label}</p>
        <p className="text-2xl font-bold tracking-tight wrap-break-word">
          {typeof value === "number" ? value.toLocaleString("en-US") : value}
        </p>
      </div>
    </Card>
  );
}
