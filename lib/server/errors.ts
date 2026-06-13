import "server-only";

type ErrorDetails = Record<string, unknown> | unknown;

export class AppError extends Error {
    status: number;
    code?: string;
    details?: ErrorDetails;

    constructor(message: string, status = 500, code?: string, details?: ErrorDetails) {
        super(message);
        this.name = "AppError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

export function isAppError(error: unknown): error is AppError {
    return error instanceof AppError;
}
