import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MiniChart } from "@/components/dashboard/mini-chart";
import { ProgressBar } from "@/components/dashboard/progress-bar";

type MetricCardProps = {
  label: string;
  value: string;
  helper?: string;
  trend?: number[];
  progress?: number;
  footer?: ReactNode;
};

export function MetricCard({
  label,
  value,
  helper,
  trend,
  progress,
  footer
}: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
          <div className="mt-2 text-3xl font-semibold text-foreground">{value}</div>
        </div>
        {trend && trend.length > 0 ? (
          <MiniChart
            values={trend}
            className="h-10 w-24 text-primary/80"
          />
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3">
        {typeof progress === "number" ? (
          <ProgressBar value={progress} label={helper} />
        ) : helper ? (
          <p className="text-xs text-muted-foreground">{helper}</p>
        ) : null}
        {footer ? <div>{footer}</div> : null}
      </CardContent>
    </Card>
  );
}
