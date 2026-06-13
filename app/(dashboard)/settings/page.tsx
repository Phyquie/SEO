import { getServerSession } from "next-auth";

import { SectionHeader } from "@/components/blocks/section-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AIKeyManager } from "@/components/settings/ai-key-manager";
import { authOptions } from "@/lib/auth/options";

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);

  return (
    <section className="flex flex-col gap-8">
      <SectionHeader
        badge="Workspace settings"
        title="Preferences"
        description="Tune audit defaults, AI suggestions, and notifications for your team."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div>
              <p className="text-xs uppercase tracking-wide">Name</p>
              <p className="text-foreground">
                {session?.user?.name ?? "Not set"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide">Email</p>
              <p className="text-foreground">
                {session?.user?.email ?? "Not set"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide">GitHub ID</p>
              <p className="text-foreground">
                {session?.user?.githubId ?? "Not connected"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">Defaults</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide">Default audit URL</p>
              <Input placeholder="https://example.com" />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
              <div>
                <p className="text-foreground">Auto-run audit</p>
                <p className="text-xs text-muted-foreground">
                  Start processing immediately after creation.
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
              <div>
                <p className="text-foreground">AI suggestions</p>
                <p className="text-xs text-muted-foreground">
                  Generate improvement ideas after each audit.
                </p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Notifications</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm text-muted-foreground">
          <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
            <div>
              <p className="text-foreground">Weekly summary</p>
              <p className="text-xs text-muted-foreground">
                Receive a weekly recap of audit trends.
              </p>
            </div>
            <Switch />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
            <div>
              <p className="text-foreground">Alert on score drop</p>
              <p className="text-xs text-muted-foreground">
                Get notified when performance falls below 70.
              </p>
            </div>
            <Switch defaultChecked />
          </div>
        </CardContent>
      </Card>

      <AIKeyManager />
    </section>
  );
}
