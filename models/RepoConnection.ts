import { Schema, models, model, type Model } from "mongoose";

export interface RepoConnectionDocument {
    userId: string;
    repoName: string;
    repoOwner?: string;
    repoUrl: string;
    branch?: string;
    githubRepoId?: string;
    accessStatus?: string;
    connectedAt: Date;
}

const RepoConnectionSchema = new Schema<RepoConnectionDocument>(
    {
        userId: { type: String, required: true, index: true },
        repoName: { type: String, required: true },
        repoOwner: { type: String },
        repoUrl: { type: String, required: true },
        branch: { type: String },
        githubRepoId: { type: String },
        accessStatus: { type: String, default: "connected" },
        connectedAt: { type: Date, default: Date.now }
    },
    { timestamps: false }
);

RepoConnectionSchema.index(
    { userId: 1, repoOwner: 1, repoName: 1 },
    { unique: true, sparse: true }
);

export const RepoConnection =
    (models.RepoConnection as Model<RepoConnectionDocument>) ||
    model("RepoConnection", RepoConnectionSchema);
