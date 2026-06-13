import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { RepoConnection } from "@/models/RepoConnection";
import { User } from "@/models/User";

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const repos = await RepoConnection.find({ userId: session.user.id })
        .sort({ connectedAt: -1 })
        .limit(20)
        .lean();

    return NextResponse.json({ repos });
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body?.repoUrl || !body?.repoName) {
        return NextResponse.json({ error: "Missing repo fields" }, { status: 400 });
    }

    await connectToDatabase();
    const repoFilter = {
        userId: session.user.id,
        ...(body.githubRepoId ? { githubRepoId: String(body.githubRepoId) } : {}),
        ...(body.repoOwner ? { repoOwner: body.repoOwner } : {}),
        repoName: body.repoName
    };

    const repo = await RepoConnection.findOneAndUpdate(
        repoFilter,
        {
            userId: session.user.id,
            repoUrl: body.repoUrl,
            repoName: body.repoName,
            repoOwner: body.repoOwner,
            branch: body.branch,
            githubRepoId: body.githubRepoId ? String(body.githubRepoId) : undefined,
            accessStatus: body.accessStatus ?? "connected",
            connectedAt: new Date()
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const githubId = session.user.githubId ?? session.user.id;
    await User.findOneAndUpdate(
        { githubId },
        { $addToSet: { connectedRepos: repo._id } }
    );

    return NextResponse.json({ repo });
}
