import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Audit } from "@/models/Audit";
import { runWebsiteAudit } from "@/lib/audit/run-audit";

export const runtime = "nodejs";

export async function POST(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const audit = await Audit.findOne({
        _id: id,
        userId: session.user.id
    });

    if (!audit) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    audit.status = "running";
    audit.startedAt = new Date();
    await audit.save();

    try {
        const result = await runWebsiteAudit(audit.url);
        audit.status = "completed";
        audit.finishedAt = new Date();
        audit.seoScore = result.seoScore;
        audit.performanceScore = result.performanceScore;
        audit.accessibilityScore = result.accessibilityScore;
        audit.lighthouseJson = result.lighthouseJson;
        audit.issues = result.issues;
        audit.suggestions = result.suggestions;
        audit.summaryScores = result.summaryScores;
        audit.seoReport = result.seoReport;
        audit.perfReport = result.perfReport;
        await audit.save();

        return NextResponse.json({ audit });
    } catch (error) {
        audit.status = "failed";
        await audit.save();
        return NextResponse.json({ error: "Audit failed" }, { status: 500 });
    }
}
