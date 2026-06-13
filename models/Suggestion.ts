import { Schema, models, model, type Model } from "mongoose";

export type SuggestionType = "seo" | "perf" | "code";

export interface SuggestionDocument {
    auditId: string;
    type: SuggestionType;
    content: string;
    model?: string;
    createdAt: Date;
}

const SuggestionSchema = new Schema<SuggestionDocument>(
    {
        auditId: { type: String, required: true, index: true },
        type: { type: String, required: true },
        content: { type: String, required: true },
        model: { type: String },
        createdAt: { type: Date, default: Date.now }
    },
    { timestamps: false }
);

export const Suggestion =
    (models.Suggestion as Model<SuggestionDocument>) || model("Suggestion", SuggestionSchema);
