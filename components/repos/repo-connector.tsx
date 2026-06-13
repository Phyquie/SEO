"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

type RepoItem = {
  id: number;
  name: string;
  full_name: string;
  owner: { login: string };
  html_url: string;
  default_branch: string;
  private: boolean;
  archived: boolean;
};

type ConnectedRepo = {
  _id: string;
  repoName: string;
  repoOwner?: string;
  repoUrl: string;
  branch?: string;
  accessStatus?: string;
  connectedAt?: string;
};

export function RepoConnector() {
  const [availableRepos, setAvailableRepos] = useState<RepoItem[]>([]);
  const [connectedRepos, setConnectedRepos] = useState<ConnectedRepo[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState("");
  const [branch, setBranch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedRepo = useMemo(
    () => availableRepos.find((repo) => String(repo.id) === selectedRepoId),
    [availableRepos, selectedRepoId]
  );

  const loadConnected = useCallback(async () => {
    const response = await fetch("/api/repos", { cache: "no-store" });
    const data = await response.json();
    if (response.ok) {
      setConnectedRepos(data.repos ?? []);
    }
  }, []);

  const loadRepos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/github/repos", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Failed to load repos");
      }
      setAvailableRepos(data.repos ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load repos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRepos();
    void loadConnected();
  }, [loadRepos, loadConnected]);

  useEffect(() => {
    if (selectedRepo?.default_branch) {
      setBranch(selectedRepo.default_branch);
    }
  }, [selectedRepo]);

  const handleConnect = async () => {
    if (!selectedRepo) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoName: selectedRepo.name,
          repoOwner: selectedRepo.owner.login,
          repoUrl: selectedRepo.html_url,
          branch: branch || selectedRepo.default_branch,
          githubRepoId: selectedRepo.id,
          accessStatus: "connected"
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Failed to connect repo");
      }
      await loadConnected();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect repo");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="font-display text-xl">Connect a repo</CardTitle>
            <p className="text-sm text-muted-foreground">
              Select a repository from your GitHub account to keep audits code-aware.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadRepos} disabled={loading}>
            Refresh list
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading repositories...</p>
          ) : null}
          <div className="grid gap-3 md:grid-cols-[2fr,1fr,auto]">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wide text-muted-foreground">
                Repository
              </label>
              <select
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={selectedRepoId}
                onChange={(event) => setSelectedRepoId(event.target.value)}
              >
                <option value="">Select a repo</option>
                {availableRepos.map((repo) => (
                  <option key={repo.id} value={repo.id}>
                    {repo.full_name}
                  </option>
                ))}
              </select>
              {!loading && availableRepos.length === 0 && !error ? (
                <p className="text-xs text-muted-foreground">
                  No repositories found or token missing.
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wide text-muted-foreground">
                Branch
              </label>
              <Input
                placeholder="main"
                value={branch}
                onChange={(event) => setBranch(event.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleConnect} disabled={!selectedRepo || saving}>
                {saving ? "Saving..." : "Connect"}
              </Button>
            </div>
          </div>
          {selectedRepo ? (
            <div className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              {selectedRepo.private ? "Private" : "Public"} repo · Default branch {selectedRepo.default_branch}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Connected repos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          {connectedRepos.length === 0 ? (
            <p>No repos connected yet.</p>
          ) : (
            connectedRepos.map((repo) => (
              <div
                key={repo._id}
                className="flex flex-col gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="text-foreground">
                    {repo.repoOwner ? `${repo.repoOwner}/` : ""}{repo.repoName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Branch: {repo.branch ?? "main"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {repo.accessStatus ?? "connected"}
                  </Badge>
                  <a
                    className="text-xs text-primary hover:underline"
                    href={repo.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View
                  </a>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
