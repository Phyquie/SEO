import { Schema, models, model, type Model } from "mongoose";

export interface AIKeyDocument {
    userId: string;
    provider: string;
    encryptedApiKey: string;
    status: string;
    createdAt: Date;
}

const AIKeySchema = new Schema<AIKeyDocument>(
    {
        userId: { type: String, required: true, index: true },
        provider: { type: String, required: true },
        encryptedApiKey: { type: String, required: true },
        status: { type: String, default: "active" },
        createdAt: { type: Date, default: Date.now }
    },
    { timestamps: false }
);

AIKeySchema.index({ userId: 1, provider: 1 }, { unique: true });

export const AIKey = (models.AIKey as Model<AIKeyDocument>) || model("AIKey", AIKeySchema);
