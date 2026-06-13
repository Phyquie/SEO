"use client";

import { useEffect, useMemo, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DiffPreview } from "@/components/ai/diff-preview";

type ConnectedRepo = {
  _id: string;
  repoName: string;
  repoOwner?: string;
  repoUrl: string;
  branch?: string;
};

type Suggestion = {
  filePath: string;
  issueTitle: string;
  severity: string;
  fixSuggestion: string;
  reason: string;
  expectedImpact: string;
  diffPreview: string;
};

export function AICodeSuggestions() {
  const [repos, setRepos] = useState<ConnectedRepo[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState("");
  const [provider, setProvider] = useState("openai");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedRepo = useMemo(
    () => repos.find((repo) => repo._id === selectedRepoId),
    [repos, selectedRepoId]
  );

  useEffect(() => {
    const loadRepos = async () => {
      const response = await fetch("/api/repos", { cache: "no-store" });
      const data = await response.json();
      if (response.ok) {
        setRepos(data.repos ?? []);
      }
    };
    void loadRepos();
  }, []);

  const handleGenerate = async () => {
    if (!selectedRepo) {
      return;
    }

    setLoading(true);
    setError(null);
    setSuggestions([]);
    try {
      const response = await fetch("/api/ai/code-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoId: selectedRepo._id, provider })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Failed to generate suggestions");
      }
      setSuggestions(data.suggestions ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate suggestions");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setError("Copy failed. Please copy manually.");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">AI code suggestions</CardTitle>
        <p className="text-sm text-muted-foreground">
          Select a repo and generate fix suggestions. Nothing is committed automatically.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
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
              {repos.map((repo) => (
                <option key={repo._id} value={repo._id}>
                  {repo.repoOwner ? `${repo.repoOwner}/` : ""}{repo.repoName}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-wide text-muted-foreground">
              Provider
            </label>
            <select
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
            >
              <option value="openai">OpenAI</option>
              <option value="gemini">Gemini</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button onClick={handleGenerate} disabled={!selectedRepo || loading}>
              {loading ? "Analyzing..." : "Generate"}
            </Button>
          </div>
        </div>

        {selectedRepo ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">{selectedRepo.repoOwner ?? "owner"}</Badge>
            <Badge variant="outline">{selectedRepo.branch ?? "main"}</Badge>
            <span>{selectedRepo.repoUrl}</span>
          </div>
        ) : null}

        {suggestions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Generate suggestions to see AI output.
          </p>
        ) : (
          <div className="space-y-4">
            {suggestions.map((suggestion, index) => (
              <div
                key={`${suggestion.filePath}-${index}`}
                className="rounded-xl border border-border/70 bg-muted/20 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {suggestion.issueTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {suggestion.filePath}
                    </p>
                  </div>
                  <Badge variant="outline">{suggestion.severity}</Badge>
                </div>

                <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <p><span className="text-foreground">Suggestion:</span> {suggestion.fixSuggestion}</p>
                  <p><span className="text-foreground">Reason:</span> {suggestion.reason}</p>
                  <p><span className="text-foreground">Impact:</span> {suggestion.expectedImpact}</p>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">Diff preview</p>
                  <Button size="sm" variant="outline" onClick={() => handleCopy(suggestion.diffPreview)}>
                    Copy diff
                  </Button>
                </div>
                <DiffPreview diff={suggestion.diffPreview} className="mt-2" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
