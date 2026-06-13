"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { authOptions } from "@/lib/auth/options";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Audit } from "@/models/Audit";
import { runWebsiteAudit } from "@/lib/audit/run-audit";

function normalizeUrl(value: string) {
    try {
        const parsed = new URL(value.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return null;
        }
        return parsed.toString();
    } catch {
        return null;
    }
}

export async function createAudit(formData: FormData) {
    const session = await getServerSession(authOptions);
    const url = formData.get("url");

    if (!session?.user?.id) {
        redirect("/login");
    }

    if (typeof url !== "string") {
        redirect("/audits?error=Please%20enter%20a%20website%20URL.");
    }

    const normalizedUrl = normalizeUrl(url);
    if (!normalizedUrl) {
        redirect("/audits?error=Please%20enter%20a%20valid%20http%20or%20https%20URL.");
    }

    await connectToDatabase();
    const audit = await Audit.create({
        userId: session.user.id,
        url: normalizedUrl,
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

    audit.status = "running";
    audit.startedAt = new Date();
    await audit.save();

    try {
        const result = await runWebsiteAudit(normalizedUrl);
        audit.status = "completed";
        audit.finishedAt = new Date();
        audit.errorMessage = undefined;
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
    } catch (error) {
        const message =
            error instanceof Error && error.message
                ? error.message
                : "Audit failed. Please try again.";
        audit.status = "failed";
        audit.errorMessage = message.slice(0, 200);
        await audit.save();
        revalidatePath("/audits");
        revalidatePath("/dashboard");
        redirect("/audits?error=Audit%20failed.%20Please%20check%20the%20URL%20and%20try%20again.");
    }

    revalidatePath("/audits");
    revalidatePath("/dashboard");
}
