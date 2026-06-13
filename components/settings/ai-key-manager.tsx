"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const defaultProviders = [
  { id: "openai", label: "OpenAI" },
  { id: "gemini", label: "Gemini" }
];

type StoredKey = {
  provider: string;
  status: string;
  createdAt?: string;
};

export function AIKeyManager() {
  const [keys, setKeys] = useState<StoredKey[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [customProvider, setCustomProvider] = useState("");
  const [customKey, setCustomKey] = useState("");
  const [inputs, setInputs] = useState<Record<string, string>>({
    openai: "",
    gemini: ""
  });
  const [error, setError] = useState<string | null>(null);

  const providerStatus = useMemo(() => {
    return keys.reduce<Record<string, StoredKey>>((acc, key) => {
      acc[key.provider] = key;
      return acc;
    }, {});
  }, [keys]);

  const loadKeys = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai-keys", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Failed to load keys");
      }
      setKeys(data.keys ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load keys");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadKeys();
  }, [loadKeys]);

  const handleSave = async (provider: string, apiKey: string) => {
    if (!apiKey.trim()) {
      return;
    }

    setSaving(provider);
    setError(null);
    try {
      const response = await fetch("/api/ai-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Failed to save key");
      }
      setInputs((prev) => ({ ...prev, [provider]: "" }));
      setCustomKey("");
      setCustomProvider("");
      await loadKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save key");
    } finally {
      setSaving(null);
    }
  };

  const handleDelete = async (provider: string) => {
    setSaving(provider);
    setError(null);
    try {
      const response = await fetch("/api/ai-keys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Failed to delete key");
      }
      await loadKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete key");
    } finally {
      setSaving(null);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2">
        <CardTitle className="font-display text-xl">AI API keys</CardTitle>
        <p className="text-sm text-muted-foreground">
          Keys are encrypted before storage. Once saved, they are never shown again.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {error ? (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <div className="space-y-4">
          {defaultProviders.map((provider) => {
            const status = providerStatus[provider.id];
            return (
              <div
                key={provider.id}
                className="flex flex-col gap-3 rounded-lg border border-border/70 bg-muted/30 px-4 py-3 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {provider.label}
                    </p>
                    <Badge variant="outline">
                      {status ? "Connected" : "Not connected"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {status?.createdAt
                      ? `Saved ${new Date(status.createdAt).toLocaleDateString()}`
                      : "No key stored"}
                  </p>
                </div>

                <div className="flex flex-1 flex-col gap-2 md:flex-row md:items-center md:justify-end">
                  <Input
                    type="password"
                    placeholder="Enter API key"
                    value={inputs[provider.id] ?? ""}
                    onChange={(event) =>
                      setInputs((prev) => ({
                        ...prev,
                        [provider.id]: event.target.value
                      }))
                    }
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleSave(provider.id, inputs[provider.id] ?? "")}
                      disabled={saving === provider.id || !inputs[provider.id]}
                    >
                      {status ? "Update" : "Save"}
                    </Button>
                    {status ? (
                      <Button
                        variant="outline"
                        onClick={() => handleDelete(provider.id)}
                        disabled={saving === provider.id}
                      >
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-foreground">Other provider</p>
          <div className="grid gap-2 md:grid-cols-[1fr,2fr,auto]">
            <Input
              placeholder="Provider name"
              value={customProvider}
              onChange={(event) => setCustomProvider(event.target.value)}
            />
            <Input
              type="password"
              placeholder="Enter API key"
              value={customKey}
              onChange={(event) => setCustomKey(event.target.value)}
            />
            <Button
              onClick={() => handleSave(customProvider, customKey)}
              disabled={!customProvider || !customKey || !!saving}
            >
              Save key
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-border/70 bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
          {loading ? "Refreshing key status..." : "Keys are stored encrypted at rest."}
        </div>
      </CardContent>
    </Card>
  );
}
