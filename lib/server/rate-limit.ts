import "server-only";

import { AppError } from "@/lib/server/errors";

type RateLimitOptions = {
    windowMs: number;
    limit: number;
};

type RateLimitState = {
    count: number;
    resetAt: number;
};

const globalForRateLimit = globalThis as typeof globalThis & {
    rateLimitStore?: Map<string, RateLimitState>;
};

const store = globalForRateLimit.rateLimitStore ?? new Map<string, RateLimitState>();

if (!globalForRateLimit.rateLimitStore) {
    globalForRateLimit.rateLimitStore = store;
}

export function rateLimit(key: string, options: RateLimitOptions) {
    const now = Date.now();
    const existing = store.get(key);

    if (!existing || existing.resetAt <= now) {
        const resetAt = now + options.windowMs;
        store.set(key, { count: 1, resetAt });
        return { remaining: options.limit - 1, resetAt };
    }

    if (existing.count >= options.limit) {
        throw new AppError("Too many requests", 429, "RATE_LIMITED", {
            resetAt: existing.resetAt
        });
    }

    existing.count += 1;
    store.set(key, existing);

    return { remaining: options.limit - existing.count, resetAt: existing.resetAt };
}
