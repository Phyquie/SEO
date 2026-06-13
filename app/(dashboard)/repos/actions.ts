"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { RepoConnection } from "@/models/RepoConnection";

export async function connectRepo(formData: FormData) {
    const session = await getServerSession(authOptions);
    const repoUrl = formData.get("repoUrl");
    const repoName = formData.get("repoName");

    if (!session?.user?.id || typeof repoUrl !== "string" || typeof repoName !== "string") {
        return;
    }

    await connectToDatabase();
    await RepoConnection.create({
        userId: session.user.id,
        repoUrl,
        repoName,
        connectedAt: new Date()
    });

    revalidatePath("/repos");
}
