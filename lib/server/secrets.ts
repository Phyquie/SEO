import "server-only";

import { decryptSecret, encryptSecret } from "@/lib/auth/crypto";
import { AppError } from "@/lib/server/errors";

export function encryptOrThrow(value: string) {
    const encrypted = encryptSecret(value);
    if (!encrypted) {
        throw new AppError("Encryption not configured", 500, "ENCRYPTION_MISSING");
    }
    return encrypted;
}

export function decryptOrThrow(payload: string) {
    const decrypted = decryptSecret(payload);
    if (!decrypted) {
        throw new AppError("Secret could not be decrypted", 500, "DECRYPT_FAILED");
    }
    return decrypted;
}
