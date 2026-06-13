import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type AuditHistoryRow = {
  id: string;
  url: string;
  status: string;
  createdAt?: Date | string;
  errorMessage?: string | null;
  seoScore?: number | null;
  performanceScore?: number | null;
};

const statusClasses: Record<string, string> = {
  completed: "text-emerald-600 dark:text-emerald-400",
  running: "text-amber-600 dark:text-amber-400",
  failed: "text-rose-600 dark:text-rose-400",
  queued: "text-slate-500 dark:text-slate-400"
};

export function AuditHistoryTable({ audits }: { audits: AuditHistoryRow[] }) {
  return (
    <div className="space-y-4">
      <div className="hidden grid-cols-[2fr,1fr,1fr,1fr,1fr] gap-4 text-xs uppercase tracking-wide text-muted-foreground md:grid">
        <span>Date</span>
        <span>URL</span>
        <span>SEO</span>
        <span>Performance</span>
        <span>Status</span>
      </div>
      {audits.map((audit) => (
        <div
          key={audit.id}
          className="grid gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 text-sm text-muted-foreground md:grid-cols-[2fr,1fr,1fr,1fr,1fr] md:items-center"
        >
          <div>
            <p className="text-foreground">
              {audit.createdAt ? new Date(audit.createdAt).toLocaleDateString() : "-"}
            </p>
            <div className="mt-1 text-xs text-muted-foreground md:hidden">
              {audit.status}
            </div>
          </div>
          <div className="truncate text-foreground" title={audit.url}>
            {audit.url}
          </div>
          <div>{typeof audit.seoScore === "number" ? audit.seoScore : "-"}</div>
          <div>{typeof audit.performanceScore === "number" ? audit.performanceScore : "-"}</div>
          <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between md:gap-2">
            <div className="space-y-1">
              <Badge variant="outline" className={statusClasses[audit.status] ?? ""}>
                {audit.status}
              </Badge>
              {audit.status === "failed" && audit.errorMessage ? (
                <p className="text-xs text-rose-600">
                  {audit.errorMessage}
                </p>
              ) : null}
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href={`/audits/${audit.id}`}>View</Link>
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
