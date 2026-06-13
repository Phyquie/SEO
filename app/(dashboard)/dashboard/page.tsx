import Link from "next/link";
import { getServerSession } from "next-auth";

import { SectionHeader } from "@/components/blocks/section-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MetricCard } from "@/components/dashboard/metric-card";
import { AuditHistory } from "@/components/dashboard/audit-history";
import { StatusCard } from "@/components/dashboard/status-card";
import { ProgressBar } from "@/components/dashboard/progress-bar";
import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Audit } from "@/models/Audit";
import { RepoConnection } from "@/models/RepoConnection";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  await connectToDatabase();
  const userId = session?.user?.id;
  const totalAudits = userId ? await Audit.countDocuments({ userId }) : 0;
  const recentAudits = userId
    ? await Audit.find({ userId }).sort({ createdAt: -1 }).limit(8).lean()
    : [];
  const latestAudit = recentAudits[0];
  const repoCount = userId ? await RepoConnection.countDocuments({ userId }) : 0;
  const recentRepos = userId
    ? await RepoConnection.find({ userId }).sort({ connectedAt: -1 }).limit(3).lean()
    : [];

  const scoredAudits = recentAudits.filter(
    (audit) => typeof audit.seoScore === "number" || typeof audit.performanceScore === "number"
  );
  const avgSeo = scoredAudits.length
    ? Math.round(
        scoredAudits.reduce((sum, audit) => sum + (audit.seoScore ?? 0), 0) /
          scoredAudits.length
      )
    : 0;
  const avgPerf = scoredAudits.length
    ? Math.round(
        scoredAudits.reduce((sum, audit) => sum + (audit.performanceScore ?? 0), 0) /
          scoredAudits.length
      )
    : 0;

  const latestScores: number[] = [];
  if (typeof latestAudit?.seoScore === "number") {
    latestScores.push(latestAudit.seoScore);
  }
  if (typeof latestAudit?.performanceScore === "number") {
    latestScores.push(latestAudit.performanceScore);
  }
  if (typeof latestAudit?.accessibilityScore === "number") {
    latestScores.push(latestAudit.accessibilityScore);
  }
  const latestScoreValue = latestScores.length
    ? Math.round(latestScores.reduce((sum, score) => sum + score, 0) / latestScores.length)
    : null;

  const seoTrend = recentAudits
    .slice()
    .reverse()
    .map((audit) => audit.seoScore ?? 0);
  const perfTrend = recentAudits
    .slice()
    .reverse()
    .map((audit) => audit.performanceScore ?? 0);
  const combinedTrend = recentAudits
    .slice()
    .reverse()
    .map((audit) =>
      Math.round(((audit.seoScore ?? 0) + (audit.performanceScore ?? 0)) / 2)
    );

  const hasScores = scoredAudits.length > 0;
  const latestSeoScore =
    typeof latestAudit?.seoScore === "number"
      ? latestAudit.seoScore
      : hasScores
        ? avgSeo
        : null;
  const latestPerfScore =
    typeof latestAudit?.performanceScore === "number"
      ? latestAudit.performanceScore
      : hasScores
        ? avgPerf
        : null;

  const auditsWithSuggestions = recentAudits.filter(
    (audit) => Array.isArray(audit.suggestions) && audit.suggestions.length > 0
  );
  const suggestionCount = auditsWithSuggestions.reduce(
    (sum, audit) => sum + (audit.suggestions?.length ?? 0),
    0
  );
  const suggestionRate = recentAudits.length
    ? Math.round((auditsWithSuggestions.length / recentAudits.length) * 100)
    : 0;
  return (
    <section className="flex flex-col gap-8">
      <SectionHeader
        badge="Your workspace"
        title="Dashboard overview"
        description="Track recent audits, connect repos, and share the most important fixes."
        action={
          <Button asChild size="sm">
            <Link href="/audits">Run new audit</Link>
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total audits"
          value={`${totalAudits}`}
          helper="Total completed runs"
        />
        <MetricCard
          label="Latest audit score"
          value={latestScoreValue ? `${latestScoreValue}` : "-"}
          helper={latestAudit ? "Average of latest scores" : "No audit yet"}
          trend={combinedTrend}
        />
        <MetricCard
          label="SEO score"
          value={typeof latestSeoScore === "number" ? `${latestSeoScore}` : "-"}
          helper="Latest SEO score"
          progress={typeof latestSeoScore === "number" ? latestSeoScore : undefined}
          trend={seoTrend}
        />
        <MetricCard
          label="Performance score"
          value={typeof latestPerfScore === "number" ? `${latestPerfScore}` : "-"}
          helper="Latest performance score"
          progress={typeof latestPerfScore === "number" ? latestPerfScore : undefined}
          trend={perfTrend}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
        <Card>
          <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <CardTitle className="font-display text-xl">Recent audit history</CardTitle>
            <Button asChild size="sm" variant="outline">
              <Link href="/audits">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentAudits.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Run your first audit to populate this feed.
              </p>
            ) : (
              <AuditHistory
                audits={recentAudits.map((audit) => ({
                  id: String(audit._id),
                  url: audit.url,
                  status: audit.status,
                  createdAt: audit.createdAt,
                  seoScore: typeof audit.seoScore === "number" ? audit.seoScore : null,
                  performanceScore:
                    typeof audit.performanceScore === "number"
                      ? audit.performanceScore
                      : null
                }))}
              />
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <StatusCard
            title="GitHub repos"
            description="Track connected repositories for code-aware suggestions."
          >
            <div className="flex items-center justify-between">
              <span>Connected repos</span>
              <span className="text-foreground">{repoCount}</span>
            </div>
            {recentRepos.length === 0 ? (
              <p>No repos connected yet.</p>
            ) : (
              <div className="space-y-2">
                {recentRepos.map((repo) => (
                  <div
                    key={String(repo._id)}
                    className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-3 py-2"
                  >
                    <div>
                      <p className="text-foreground">{repo.repoName}</p>
                      <p className="text-xs text-muted-foreground">
                        {repo.repoOwner ? `${repo.repoOwner}/` : ""}
                        {repo.branch ?? "main"}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {repo.accessStatus ?? "connected"}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href="/repos">Manage repos</Link>
            </Button>
          </StatusCard>

          <StatusCard
            title="AI suggestions"
            description="See how many audits have suggestions ready."
          >
            <div className="flex items-center justify-between">
              <span>Suggestions generated</span>
              <span className="text-foreground">{suggestionCount}</span>
            </div>
            <ProgressBar value={suggestionRate} label="Coverage" />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{auditsWithSuggestions.length} of {recentAudits.length} recent audits</span>
              <span>{suggestionRate}%</span>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href="/audits">Review suggestions</Link>
            </Button>
          </StatusCard>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 md:flex-row">
          <Button asChild variant="outline">
            <Link href="/audits">Create a website audit</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/repos">Connect a GitHub repo</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/settings">Tune settings</Link>
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
