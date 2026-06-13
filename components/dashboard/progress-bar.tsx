import { cn } from "@/lib/utils";

type ProgressBarProps = {
  value: number;
  max?: number;
  label?: string;
  className?: string;
  indicatorClassName?: string;
};

export function ProgressBar({
  value,
  max = 100,
  label,
  className,
  indicatorClassName
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cn("space-y-2", className)}>
      {label ? (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{label}</span>
          <span>{percent}%</span>
        </div>
      ) : null}
      <div className="h-2 w-full rounded-full bg-muted/60">
        <div
          className={cn(
            "h-2 rounded-full bg-primary transition-all",
            indicatorClassName
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
