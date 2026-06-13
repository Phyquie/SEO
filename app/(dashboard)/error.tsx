"use client";

import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-surface p-6">
      <div>
        <h2 className="font-display text-2xl">Something went wrong</h2>
        <p className="text-sm text-muted-foreground">
          {error.message || "We could not load this section."}
        </p>
      </div>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
