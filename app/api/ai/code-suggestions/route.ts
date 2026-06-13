import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { decryptSecret } from "@/lib/auth/crypto";
import { buildCodeSuggestionPrompt } from "@/lib/ai/code-prompt";
import { generateCodeSuggestions } from "@/lib/ai/client";
import { fetchRepoFiles, fetchRepoFileContents } from "@/lib/github/repo-files";
import { AIKey } from "@/models/AIKey";
import { RepoConnection } from "@/models/RepoConnection";
import { User } from "@/models/User";

export const runtime = "nodejs";

function normalizeProvider(value: string | undefined) {
    return (value ?? "openai").trim().toLowerCase();
}

function parseRepoOwner(repo: { repoOwner?: string; repoName: string; repoUrl: string }) {
    if (repo.repoOwner) {
        return repo.repoOwner;
    }

    const urlMatch = repo.repoUrl.match(/github.com\/(.+?)\//);
    if (urlMatch?.[1]) {
        return urlMatch[1];
    }

    const nameParts = repo.repoName.split("/");
    return nameParts.length > 1 ? nameParts[0] : "";
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const repoId = body?.repoId;
    const provider = normalizeProvider(body?.provider);

    if (!repoId) {
        return NextResponse.json({ error: "Missing repoId" }, { status: 400 });
    }

    await connectToDatabase();
    const repo = await RepoConnection.findOne({ _id: repoId, userId: session.user.id }).lean();
    if (!repo) {
        return NextResponse.json({ error: "Repo not found" }, { status: 404 });
    }

    const githubId = session.user.githubId ?? session.user.id;
    const user = await User.findOne({ githubId }).lean();
    if (!user?.githubAccessTokenEncrypted) {
        return NextResponse.json({ error: "GitHub token missing" }, { status: 400 });
    }

    const token = decryptSecret(user.githubAccessTokenEncrypted);
    if (!token) {
        return NextResponse.json({ error: "GitHub token could not be decrypted" }, { status: 500 });
    }

    const aiKey = await AIKey.findOne({ userId: session.user.id, provider });
    if (!aiKey) {
        return NextResponse.json({ error: "AI key not found" }, { status: 404 });
    }

    const aiToken = decryptSecret(aiKey.encryptedApiKey);
    if (!aiToken) {
        return NextResponse.json({ error: "AI key could not be decrypted" }, { status: 500 });
    }

    const owner = parseRepoOwner({
        repoOwner: repo.repoOwner,
        repoName: repo.repoName,
        repoUrl: repo.repoUrl
    });
    const name = repo.repoName.includes("/") ? repo.repoName.split("/").pop() ?? repo.repoName : repo.repoName;
    const branch = repo.branch ?? "main";

    const repoFiles = await fetchRepoFiles(owner, name, branch, token);
    const fileContents = await fetchRepoFileContents(owner, name, branch, token, repoFiles, 6);

    const prompt = buildCodeSuggestionPrompt({
        repoName: repo.repoName,
        branch,
        files: fileContents
    });

    const response = await generateCodeSuggestions(provider, aiToken, prompt);

    return NextResponse.json({ suggestions: response.suggestions });
}
