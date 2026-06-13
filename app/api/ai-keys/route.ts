import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { encryptSecret } from "@/lib/auth/crypto";
import { AIKey } from "@/models/AIKey";

export const runtime = "nodejs";

function normalizeProvider(value: string) {
    return value.trim().toLowerCase();
}

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const keys = await AIKey.find({ userId: session.user.id })
        .select("provider status createdAt")
        .lean();

    return NextResponse.json({
        keys: keys.map((key) => ({
            provider: key.provider,
            status: key.status,
            createdAt: key.createdAt
        }))
    });
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const providerRaw = body?.provider;
    const apiKey = body?.apiKey;

    if (typeof providerRaw !== "string" || typeof apiKey !== "string") {
        return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const provider = normalizeProvider(providerRaw);
    if (!provider) {
        return NextResponse.json({ error: "Missing provider" }, { status: 400 });
    }

    const encrypted = encryptSecret(apiKey.trim());
    if (!encrypted) {
        return NextResponse.json({ error: "Encryption not configured" }, { status: 500 });
    }

    await connectToDatabase();
    const key = await AIKey.findOneAndUpdate(
        { userId: session.user.id, provider },
        {
            userId: session.user.id,
            provider,
            encryptedApiKey: encrypted,
            status: "active",
            createdAt: new Date()
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json({
        provider: key.provider,
        status: key.status
    });
}

export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const providerRaw = body?.provider;

    if (typeof providerRaw !== "string") {
        return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const provider = normalizeProvider(providerRaw);
    if (!provider) {
        return NextResponse.json({ error: "Missing provider" }, { status: 400 });
    }

    await connectToDatabase();
    await AIKey.deleteOne({ userId: session.user.id, provider });

    return NextResponse.json({ provider, status: "deleted" });
}
