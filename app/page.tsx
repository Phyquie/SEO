import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const highlights = [
  "SEO snapshots in minutes",
  "Performance signals without heavy tooling",
  "AI-ready suggestion hooks",
  "GitHub repo context optional"
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-16 px-6 py-16">
      <header className="grid gap-6">
        <Badge variant="secondary" className="w-fit">
          MVP auditor for modern teams
        </Badge>
        <div className="grid gap-4">
          <h1 className="font-display text-4xl font-semibold leading-tight md:text-6xl">
            SEO + Performance insights
            <span className="text-primary"> without the bloat</span>.
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Run fast audits, see critical SEO gaps, and keep a clear path to
            AI-driven fixes. Start with a URL, then pull in GitHub context when
            you need deeper code guidance.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/login">Get started</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/dashboard">View dashboard</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/audits">Go to audits</Link>
          </Button>
        </div>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        {highlights.map((item) => (
          <Card key={item} className="shadow-glow">
            <CardHeader>
              <CardTitle className="font-display text-xl">{item}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Focus on the core signals: metadata coverage, content structure,
              render speed, and AI suggestions that respect your stack.
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 rounded-2xl border border-border/70 bg-surface px-6 py-8 shadow-sm">
        <h2 className="font-display text-2xl">Start your first audit</h2>
        <p className="text-muted-foreground">
          Sign in with GitHub, paste a URL, and track results from a single
          dashboard.
        </p>
        <Button asChild className="w-fit">
          <Link href="/login">Connect with GitHub</Link>
        </Button>
      </section>
    </main>
  );
}
