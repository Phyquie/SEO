import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { decryptSecret } from "@/lib/auth/crypto";
import { buildRecommendationPrompt } from "@/lib/ai/prompt";
import { generateRecommendations } from "@/lib/ai/client";
import { AIKey } from "@/models/AIKey";
import { Audit } from "@/models/Audit";

export const runtime = "nodejs";

function normalizeProvider(value: string | undefined) {
    return (value ?? "openai").trim().toLowerCase();
}

function summarizeLighthouse(lighthouseJson: Record<string, unknown> | undefined) {
    if (!lighthouseJson || typeof lighthouseJson !== "object") {
        return {};
    }

    const lhr = lighthouseJson as {
        categories?: Record<string, { score?: number | null }>;
        audits?: Record<string, { score?: number | null; title?: string; displayValue?: string }>;
    };

    const summary: Record<string, unknown> = {
        categories: {
            performance: lhr.categories?.performance?.score,
            seo: lhr.categories?.seo?.score,
            accessibility: lhr.categories?.accessibility?.score
        }
    };

    const audits = lhr.audits ?? {};
    const topAuditKeys = Object.keys(audits).filter((key) => {
        const score = audits[key]?.score;
        return typeof score === "number" && score < 0.9;
    });

    summary.topAudits = topAuditKeys.slice(0, 12).map((key) => ({
        key,
        title: audits[key]?.title,
        score: audits[key]?.score,
        displayValue: audits[key]?.displayValue
    }));

    return summary;
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const auditId = body?.auditId;
    const provider = normalizeProvider(body?.provider);

    if (!auditId) {
        return NextResponse.json({ error: "Missing auditId" }, { status: 400 });
    }

    await connectToDatabase();
    const audit = await Audit.findOne({ _id: auditId, userId: session.user.id });
    if (!audit) {
        return NextResponse.json({ error: "Audit not found" }, { status: 404 });
    }

    const aiKey = await AIKey.findOne({ userId: session.user.id, provider });
    if (!aiKey) {
        return NextResponse.json({ error: "AI key not found" }, { status: 404 });
    }

    const decrypted = decryptSecret(aiKey.encryptedApiKey);
    if (!decrypted) {
        return NextResponse.json({ error: "AI key could not be decrypted" }, { status: 500 });
    }

    const issues = Array.isArray(audit.issues) ? audit.issues : [];
    const seoIssues = issues.filter(
        (issue) => (issue as { category?: string }).category === "seo"
    );
    const performanceIssues = issues.filter(
        (issue) => (issue as { category?: string }).category === "performance"
    );

    const prompt = buildRecommendationPrompt({
        url: audit.url,
        lighthouseSummary: summarizeLighthouse(audit.lighthouseJson as Record<string, unknown>),
        seoIssues,
        performanceIssues
    });

    const recommendations = await generateRecommendations(provider, decrypted, prompt);

    audit.suggestions = recommendations.recommendations.map((item) => ({
        type: item.severity,
        title: item.issueTitle,
        suggestion: item.fixSuggestion,
        reason: item.reason,
        expectedImpact: item.expectedImpact
    }));
    await audit.save();

    return NextResponse.json({
        recommendations,
        provider
    });
}
