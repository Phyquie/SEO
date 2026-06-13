import { Schema, models, model, type Model } from "mongoose";

export type AuditStatus = "queued" | "running" | "completed" | "failed";

export interface AuditDocument {
    userId: string;
    url: string;
    status: AuditStatus;
    errorMessage?: string;
    seoScore?: number;
    performanceScore?: number;
    accessibilityScore?: number;
    lighthouseJson?: Record<string, unknown>;
    issues?: Array<Record<string, unknown>>;
    suggestions?: Array<Record<string, unknown>>;
    summaryScores?: Record<string, number>;
    seoReport?: Record<string, unknown>;
    perfReport?: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
    startedAt?: Date;
    finishedAt?: Date;
}

const AuditSchema = new Schema<AuditDocument>(
    {
        userId: { type: String, required: true, index: true },
        url: { type: String, required: true },
        status: { type: String, required: true, default: "queued" },
        errorMessage: { type: String },
        seoScore: { type: Number },
        performanceScore: { type: Number },
        accessibilityScore: { type: Number },
        lighthouseJson: { type: Schema.Types.Mixed },
        issues: { type: [Schema.Types.Mixed], default: [] },
        suggestions: { type: [Schema.Types.Mixed], default: [] },
        summaryScores: { type: Schema.Types.Mixed, default: {} },
        seoReport: { type: Schema.Types.Mixed, default: {} },
        perfReport: { type: Schema.Types.Mixed, default: {} },
        startedAt: { type: Date },
        finishedAt: { type: Date }
    },
    { timestamps: true }
);

AuditSchema.index({ userId: 1, createdAt: -1 });

export const Audit = (models.Audit as Model<AuditDocument>) || model("Audit", AuditSchema);
