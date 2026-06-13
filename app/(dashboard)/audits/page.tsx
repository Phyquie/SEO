import { createAudit } from "@/app/(dashboard)/audits/actions";
import { SectionHeader } from "@/components/blocks/section-header";
import { EmptyState } from "@/components/blocks/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AuditHistoryTable } from "@/components/audits/audit-history-table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Audit } from "@/models/Audit";

export default async function AuditsPage({
  searchParams
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const session = await getServerSession(authOptions);
  const errorMessage =
    typeof resolvedSearchParams?.error === "string" ? resolvedSearchParams.error : null;

  await connectToDatabase();
  const audits = await Audit.find({
    userId: session?.user?.id
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  return (
    <section className="flex flex-col gap-8">
      <SectionHeader
        badge="Website audits"
        title="Run a new audit"
        description="Paste a URL to generate SEO and performance insights."
      />

      {errorMessage ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">
            Audit a website
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createAudit} className="flex flex-col gap-4 md:flex-row">
            <Input
              name="url"
              placeholder="https://example.com"
              type="url"
              required
            />
            <Button type="submit">Create audit</Button>
          </form>
        </CardContent>
      </Card>

      <section className="grid gap-4">
        {audits.length === 0 ? (
          <EmptyState
            title="No audits yet"
            description="Create your first audit to start tracking SEO and performance."
          />
        ) : (
          <AuditHistoryTable
            audits={audits.map((audit) => ({
              id: String(audit._id),
              url: audit.url,
              status: audit.status,
              createdAt: audit.createdAt,
              errorMessage:
                typeof audit.errorMessage === "string" ? audit.errorMessage : null,
              seoScore: typeof audit.seoScore === "number" ? audit.seoScore : null,
              performanceScore:
                typeof audit.performanceScore === "number"
                  ? audit.performanceScore
                  : null
            }))}
          />
        )}
      </section>
    </section>
  );
}
