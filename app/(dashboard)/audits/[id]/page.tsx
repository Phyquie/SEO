import { SectionHeader } from "@/components/blocks/section-header";
import { StatCard } from "@/components/blocks/stat-card";
import { EmptyState } from "@/components/blocks/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Audit } from "@/models/Audit";
import { Suggestion } from "@/models/Suggestion";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";

type ReportStatus = "good" | "warning" | "bad";

const reportStatusClasses: Record<ReportStatus, string> = {
  good: "text-emerald-600 dark:text-emerald-400",
  warning: "text-amber-600 dark:text-amber-400",
  bad: "text-rose-600 dark:text-rose-400"
};

const reportStatusLabels: Record<ReportStatus, string> = {
  good: "Good",
  warning: "Needs improvement",
  bad: "Missing"
};

function lengthStatus(length: number, min: number, max: number): ReportStatus {
  if (length === 0) return "bad";
  if (length >= min && length <= max) return "good";
  return "warning";
}

function fasterIsBetterStatus(value: number, good: number, warning: number): ReportStatus {
  if (value <= good) return "good";
  if (value <= warning) return "warning";
  return "bad";
}

function ReportRow({
  label,
  value,
  status
}: {
  label: string;
  value: string;
  status: ReportStatus;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border/70 bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="text-foreground">{value}</p>
      </div>
      <span className={`text-xs font-medium ${reportStatusClasses[status]}`}>
        {reportStatusLabels[status]}
      </span>
    </div>
  );
}

function ReportIssueList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="text-sm text-emerald-600 dark:text-emerald-400">None detected</p>
      ) : (
        <ul className="mt-1 list-inside list-disc space-y-1 text-sm text-muted-foreground">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

const coreWebVitalLabels: Record<string, string> = {
  lcp: "Largest Contentful Paint",
  cls: "Cumulative Layout Shift",
  inp: "Interaction to Next Paint",
  tbt: "Total Blocking Time",
  fcp: "First Contentful Paint"
};

export default async function AuditDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getServerSession(authOptions);

  await connectToDatabase();
  const audit = await Audit.findOne({
    _id: id,
    userId: session?.user?.id
  }).lean();

  if (!audit) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          Audit not found.
        </CardContent>
      </Card>
    );
  }

  const suggestions = await Suggestion.find({ auditId: audit._id }).lean();
  const seoScore = typeof audit.seoScore === "number" ? `${audit.seoScore}` : "-";
  const perfScore =
    typeof audit.performanceScore === "number" ? `${audit.performanceScore}` : "-";
  const accessibilityScore =
    typeof audit.accessibilityScore === "number" ? `${audit.accessibilityScore}` : "-";
  const issueList = Array.isArray(audit.issues) ? audit.issues : [];
  const coreWebVitals =
    (audit.perfReport as Record<string, unknown> | undefined)?.coreWebVitals ?? {};
  const coreWebVitalsEntries = Object.entries(coreWebVitals as Record<string, unknown>);
  const seoReportData = (audit.seoReport ?? {}) as {
    title?: string | null;
    titleLength?: number;
    metaDescription?: string | null;
    metaDescriptionLength?: number;
    canonical?: string | null;
    h1Count?: number;
    mobileIssues?: string[];
    imageOptimizationIssues?: string[];
  };
  const perfReportData = (audit.perfReport ?? {}) as {
    loadTimeMs?: number;
    pageSizeKb?: number;
    stylesheetCount?: number;
    renderBlockingResources?: string[];
  };
  const recommendations = Array.isArray(audit.suggestions) ? audit.suggestions : [];
  const lighthouseSummary = audit.lighthouseJson as
    | {
        categories?: Record<string, { score?: number | null; title?: string }>;
        audits?: Record<string, { score?: number | null; title?: string; displayValue?: string }>;
      }
    | undefined;
  const categorySummary = lighthouseSummary?.categories ?? {};
  const topAuditIssues = Object.entries(lighthouseSummary?.audits ?? {})
    .filter(([, auditEntry]) => typeof auditEntry?.score === "number" && auditEntry.score < 1)
    .slice(0, 8);

  return (
    <section className="flex flex-col gap-6">
      <SectionHeader
        badge="Audit detail"
        title={audit.url}
        description={`Status: ${audit.status}`}
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="SEO score" value={seoScore} helper="Meta + structure" />
        <StatCard
          label="Performance score"
          value={perfScore}
          helper="TTFB + payload signal"
        />
        <StatCard
          label="Accessibility score"
          value={accessibilityScore}
          helper="Lighthouse category"
        />
        <StatCard
          label="Issues found"
          value={`${issueList.length}`}
          helper="Across key checks"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">Lighthouse summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="grid gap-2 md:grid-cols-2">
              {Object.entries(categorySummary).length === 0 ? (
                <p className="text-sm text-muted-foreground">No Lighthouse data yet.</p>
              ) : (
                Object.entries(categorySummary).map(([key, value]) => (
                  <div
                    key={key}
                    className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2"
                  >
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      {value?.title ?? key}
                    </p>
                    <p className="text-foreground">
                      {typeof value?.score === "number" ? Math.round(value.score * 100) : "-"}
                    </p>
                  </div>
                ))
              )}
            </div>
            {topAuditIssues.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Top Lighthouse issues
                </p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {topAuditIssues.map(([key, value]) => (
                    <li key={key} className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
                      <p className="text-foreground">{value?.title ?? key}</p>
                      {value?.displayValue ? (
                        <p className="text-xs text-muted-foreground">{value.displayValue}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">Core Web Vitals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {coreWebVitalsEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No Core Web Vitals data yet.</p>
            ) : (
              coreWebVitalsEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2"
                >
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">
                    {coreWebVitalLabels[key] ?? key}
                  </span>
                  <span className="text-right text-sm text-foreground">{String(value)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <section className="grid gap-4">
        {issueList.length === 0 ? (
          <EmptyState
            title="No issues detected"
            description="Run the audit again to refresh results."
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl">Issues</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {issueList.map((issue, index) => (
                  <li
                    key={String((issue as { key?: string }).key ?? index)}
                    className="rounded-lg border border-border/70 bg-muted/30 p-3"
                  >
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      {String((issue as { category?: string }).category ?? "issue")}
                    </p>
                    <p className="text-foreground">
                      {String((issue as { title?: string }).title ?? "Issue")}
                    </p>
                    {(issue as { displayValue?: string }).displayValue ? (
                      <p className="text-xs text-muted-foreground">
                        {String((issue as { displayValue?: string }).displayValue)}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </section>

      <section className="grid gap-4">
        {recommendations.length === 0 ? (
          <EmptyState
            title="No recommendations yet"
            description="Generate recommendations to see prioritized fixes."
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl">Recommendations</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {recommendations.map((rec, index) => (
                  <li
                    key={String((rec as { title?: string }).title ?? index)}
                    className="rounded-lg border border-border/70 bg-muted/30 p-3"
                  >
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      {String((rec as { type?: string }).type ?? "recommendation")}
                    </p>
                    <p className="text-foreground">
                      {String((rec as { title?: string }).title ?? "Recommendation")}
                    </p>
                    {(rec as { suggestion?: string }).suggestion ? (
                      <p className="text-xs text-muted-foreground">
                        {String((rec as { suggestion?: string }).suggestion)}
                      </p>
                    ) : null}
                    {(rec as { expectedImpact?: string }).expectedImpact ? (
                      <p className="text-xs text-muted-foreground">
                        Impact: {String((rec as { expectedImpact?: string }).expectedImpact)}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </section>

      <section className="grid gap-4">
        {suggestions.length === 0 ? (
          <EmptyState
            title="No suggestions yet"
            description="Generate suggestions after the audit completes."
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl">AI suggestions</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {suggestions.map((suggestion) => (
                  <li
                    key={String(suggestion._id)}
                    className="rounded-lg border border-border/70 bg-muted/30 p-3"
                  >
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      {String(suggestion.type)}
                    </p>
                    <p className="text-foreground">{suggestion.content}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">SEO report</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ReportRow
              label="Title tag"
              value={
                seoReportData.title
                  ? `"${seoReportData.title}" — ${seoReportData.titleLength ?? 0} characters`
                  : "No <title> tag found"
              }
              status={lengthStatus(seoReportData.titleLength ?? 0, 10, 60)}
            />
            <ReportRow
              label="Meta description"
              value={
                seoReportData.metaDescription
                  ? `"${seoReportData.metaDescription}" — ${seoReportData.metaDescriptionLength ?? 0} characters`
                  : "No meta description found"
              }
              status={lengthStatus(seoReportData.metaDescriptionLength ?? 0, 50, 160)}
            />
            <ReportRow
              label="Canonical link"
              value={seoReportData.canonical ?? "Not set"}
              status={seoReportData.canonical ? "good" : "warning"}
            />
            <ReportRow
              label="Headings"
              value={`${seoReportData.h1Count ?? 0} <h1> tag(s) found`}
              status={seoReportData.h1Count === 1 ? "good" : "warning"}
            />
            <ReportIssueList
              title="Mobile-friendliness issues"
              items={seoReportData.mobileIssues ?? []}
            />
            <ReportIssueList
              title="Image optimization issues"
              items={seoReportData.imageOptimizationIssues ?? []}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">
              Performance report
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ReportRow
              label="Server response time"
              value={`${perfReportData.loadTimeMs ?? 0} ms`}
              status={fasterIsBetterStatus(perfReportData.loadTimeMs ?? 0, 800, 1800)}
            />
            <ReportRow
              label="Page weight"
              value={`${perfReportData.pageSizeKb ?? 0} KB`}
              status={fasterIsBetterStatus(perfReportData.pageSizeKb ?? 0, 500, 1000)}
            />
            <ReportRow
              label="Stylesheets"
              value={`${perfReportData.stylesheetCount ?? 0} stylesheet(s) loaded`}
              status={(perfReportData.stylesheetCount ?? 0) <= 5 ? "good" : "warning"}
            />
            <ReportIssueList
              title="Render-blocking resources"
              items={perfReportData.renderBlockingResources ?? []}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Raw report</CardTitle>
        </CardHeader>
        <CardContent>
          <details className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <summary className="cursor-pointer text-sm text-foreground">
              View Lighthouse JSON
            </summary>
            <pre className="mt-3 whitespace-pre-wrap">
              {JSON.stringify(audit.lighthouseJson ?? {}, null, 2)}
            </pre>
          </details>
        </CardContent>
      </Card>
    </section>
  );
}
