import "server-only";

import type { Session } from "next-auth";

import { handleApiError } from "@/lib/server/response";
import { requireAuth } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";

type RouteHandler = (request: Request, context: unknown) => Promise<Response>;

type AuthedHandler = (
    request: Request,
    context: unknown,
    session: Session
) => Promise<Response>;

export function withErrorHandling(handler: RouteHandler): RouteHandler {
    return async (request, context) => {
        try {
            return await handler(request, context);
        } catch (error) {
            return handleApiError(error);
        }
    };
}

export function withAuth(handler: AuthedHandler): RouteHandler {
    return async (request, context) => {
        const session = await requireAuth();
        return handler(request, context, session);
    };
}

type RateLimitConfig = {
    windowMs: number;
    limit: number;
    key: (request: Request) => string;
};

export function withRateLimit(handler: RouteHandler, config: RateLimitConfig): RouteHandler {
    return async (request, context) => {
        const key = config.key(request);
        rateLimit(key, { windowMs: config.windowMs, limit: config.limit });
        return handler(request, context);
    };
}
