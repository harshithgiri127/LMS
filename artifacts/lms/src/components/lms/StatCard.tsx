import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  color: "red" | "green" | "blue" | "purple" | "amber";
  trend?: string;
  trendUp?: boolean;
  progressPct?: number;
  suffix?: string;
}

const colorMap = {
  red: "bg-[var(--color-sd-red-50)] text-[var(--color-sd-red)]",
  green: "bg-[var(--color-green-50)] text-[var(--color-green)]",
  blue: "bg-[var(--color-blue-50)] text-[var(--color-blue)]",
  purple: "bg-[var(--color-purple-50)] text-[var(--color-purple)]",
  amber: "bg-[var(--color-amber-50)] text-[var(--color-amber)]",
};

export function StatCard({ label, value, icon, color, trend, trendUp, progressPct, suffix }: StatCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow duration-200 border-border bg-card">
      <CardContent className="p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
          <div className={`p-2 rounded-full ${colorMap[color]}`}>
            {icon}
          </div>
        </div>
        
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-3xl font-bold tracking-tight text-foreground">{value}</span>
          {suffix && <span className="text-sm font-medium text-muted-foreground">{suffix}</span>}
        </div>

        {progressPct !== undefined && (
          <Progress value={progressPct} className="h-1.5 mt-2" indicatorClassName={`bg-[var(--color-${color === 'red' ? 'sd-red' : color})]`} />
        )}

        {trend && (
          <div className={`text-xs font-medium mt-1 ${trendUp ? "text-[var(--color-green)]" : "text-muted-foreground"}`}>
            {trend}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
