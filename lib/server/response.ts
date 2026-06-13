import "server-only";

import { NextResponse } from "next/server";

import { AppError, isAppError } from "@/lib/server/errors";

type ErrorPayload = {
    message: string;
    code?: string;
    details?: unknown;
};

export function ok<T>(data: T, init?: ResponseInit) {
    return NextResponse.json({ data }, init);
}

export function created<T>(data: T) {
    return NextResponse.json({ data }, { status: 201 });
}

export function failure(error: ErrorPayload, status = 500) {
    return NextResponse.json({ error }, { status });
}

export function handleApiError(err: unknown) {
    if (isAppError(err)) {
        return failure(
            { message: err.message, code: err.code, details: err.details },
            err.status
        );
    }

    if (err instanceof Error) {
        return failure({ message: err.message }, 500);
    }

    return failure({ message: "Unexpected error" }, 500);
}

export function assertEnv(value: string | undefined, name: string) {
    if (!value) {
        throw new AppError(`${name} is not set`, 500, "MISSING_ENV");
    }
    return value;
}
