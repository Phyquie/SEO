import { Schema, models, model, type Model } from "mongoose";

export interface FixSuggestionDocument {
    userId: string;
    auditId: string;
    repoConnectionId?: string;
    filePath: string;
    issue: string;
    suggestion: string;
    diffPreview?: string;
    status: string;
    createdAt: Date;
}

const FixSuggestionSchema = new Schema<FixSuggestionDocument>(
    {
        userId: { type: String, required: true, index: true },
        auditId: { type: String, required: true, index: true },
        repoConnectionId: { type: String, index: true },
        filePath: { type: String, required: true },
        issue: { type: String, required: true },
        suggestion: { type: String, required: true },
        diffPreview: { type: String },
        status: { type: String, default: "proposed" },
        createdAt: { type: Date, default: Date.now }
    },
    { timestamps: false }
);

FixSuggestionSchema.index({ userId: 1, auditId: 1 });

export const FixSuggestion =
    (models.FixSuggestion as Model<FixSuggestionDocument>) ||
    model("FixSuggestion", FixSuggestionSchema);
