import "server-only";

import { connectToDatabase } from "@/lib/db/mongoose";

export async function db() {
    return connectToDatabase();
}
