import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Suggestion } from "@/models/Suggestion";

const defaultSuggestions = [
    {
        type: "seo",
        content: "Add a concise meta description under 160 characters."
    },
    {
        type: "seo",
        content: "Ensure a single H1 is present and matches the page topic."
    },
    {
        type: "perf",
        content: "Compress hero images and enable modern formats (WebP/AVIF)."
    }
];

export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const auditId = searchParams.get("auditId");
    if (!auditId) {
        return NextResponse.json({ error: "Missing auditId" }, { status: 400 });
    }

    await connectToDatabase();
    const suggestions = await Suggestion.find({ auditId }).lean();

    return NextResponse.json({ suggestions });
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body?.auditId) {
        return NextResponse.json({ error: "Missing auditId" }, { status: 400 });
    }

    await connectToDatabase();
    const created = await Suggestion.insertMany(
        defaultSuggestions.map((item) => ({
            auditId: body.auditId,
            type: item.type,
            content: item.content,
            model: process.env.AI_PROVIDER_MODEL
        }))
    );

    return NextResponse.json({ suggestions: created });
}
