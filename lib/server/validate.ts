import "server-only";

import type { ZodSchema } from "zod";

import { AppError } from "@/lib/server/errors";

type ValidationError = {
    fieldErrors: Record<string, string[]>;
    formErrors: string[];
};

export function validate<T>(schema: ZodSchema<T>, data: unknown): T {
    const result = schema.safeParse(data);
    if (!result.success) {
        const flattened = result.error.flatten();
        const details: ValidationError = {
            fieldErrors: flattened.fieldErrors,
            formErrors: flattened.formErrors
        };
        throw new AppError("Invalid request", 400, "VALIDATION_ERROR", details);
    }

    return result.data;
}
