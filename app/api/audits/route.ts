import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Audit } from "@/models/Audit";

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const audits = await Audit.find({ userId: session.user.id })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();

    return NextResponse.json({ audits });
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body?.url) {
        return NextResponse.json({ error: "Missing url" }, { status: 400 });
    }

    await connectToDatabase();
    const audit = await Audit.create({
        userId: session.user.id,
        url: body.url,
        status: "queued",
        seoScore: null,
        performanceScore: null,
        accessibilityScore: null,
        lighthouseJson: {},
        issues: [],
        suggestions: [],
        summaryScores: {},
        seoReport: {},
        perfReport: {}
    });

    return NextResponse.json({ audit });
}
