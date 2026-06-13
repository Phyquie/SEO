import "server-only";

import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/options";
import { AppError } from "@/lib/server/errors";

export async function requireAuth() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
    }
    return session;
}
