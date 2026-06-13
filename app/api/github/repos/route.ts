import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { decryptSecret } from "@/lib/auth/crypto";
import { User } from "@/models/User";

export const runtime = "nodejs";

export async function GET() {
    const session = await getServerSession(authOptions);
    const githubId = session?.user?.githubId ?? session?.user?.id;
    if (!githubId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const user = await User.findOne({ githubId }).lean();
    if (!user?.githubAccessTokenEncrypted) {
        return NextResponse.json({ error: "GitHub token not available" }, { status: 400 });
    }

    const token = decryptSecret(user.githubAccessTokenEncrypted);
    if (!token) {
        return NextResponse.json({ error: "GitHub token could not be decrypted" }, { status: 500 });
    }

    const response = await fetch(
        "https://api.github.com/user/repos?per_page=100&sort=updated",
        {
            headers: {
                Accept: "application/vnd.github+json",
                Authorization: `Bearer ${token}`,
                "User-Agent": "seo-automation-mvp"
            }
        }
    );

    const data = await response.json();
    if (!response.ok) {
        return NextResponse.json(
            { error: data?.message ?? "Failed to fetch repos" },
            { status: response.status }
        );
    }

    const repos = (Array.isArray(data) ? data : []).map((repo) => ({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        owner: { login: repo.owner?.login },
        html_url: repo.html_url,
        default_branch: repo.default_branch,
        private: repo.private,
        archived: repo.archived
    }));

    return NextResponse.json({ repos });
}
