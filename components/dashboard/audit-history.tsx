import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type AuditHistoryItem = {
  id: string;
  url: string;
  status: string;
  createdAt?: Date | string;
  seoScore?: number | null;
  performanceScore?: number | null;
};

const statusClasses: Record<string, string> = {
  completed: "text-emerald-600 dark:text-emerald-400",
  running: "text-amber-600 dark:text-amber-400",
  failed: "text-rose-600 dark:text-rose-400",
  queued: "text-slate-500 dark:text-slate-400"
};

export function AuditHistory({ audits }: { audits: AuditHistoryItem[] }) {
  return (
    <div className="space-y-4">
      <div className="hidden grid-cols-[2fr,1fr,1fr,1fr] gap-4 text-xs uppercase tracking-wide text-muted-foreground md:grid">
        <span>Site</span>
        <span>Scores</span>
        <span>Status</span>
        <span>Date</span>
      </div>
      {audits.map((audit) => (
        <div
          key={audit.id}
          className="grid gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 text-sm text-muted-foreground md:grid-cols-[2fr,1fr,1fr,1fr] md:items-center"
        >
          <div>
            <p className="text-foreground">{audit.url}</p>
            <div className="mt-1 text-xs text-muted-foreground md:hidden">
              {audit.status}
            </div>
          </div>
          <div>
            SEO {typeof audit.seoScore === "number" ? audit.seoScore : "-"} / Perf {typeof audit.performanceScore === "number" ? audit.performanceScore : "-"}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={statusClasses[audit.status] ?? ""}>
              {audit.status}
            </Badge>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span>
              {audit.createdAt ? new Date(audit.createdAt).toLocaleDateString() : "-"}
            </span>
            <Button asChild size="sm" variant="outline" className="md:hidden">
              <Link href={`/audits/${audit.id}`}>View</Link>
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
