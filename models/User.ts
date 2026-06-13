import { Schema, models, model, type Model, type Types } from "mongoose";

export interface UserDocument {
    name?: string;
    email?: string;
    image?: string;
    avatarUrl?: string;
    githubId: string;
    githubAccessTokenEncrypted?: string;
    githubAccessTokenRef?: string;
    connectedRepos?: Types.ObjectId[];
    createdAt: Date;
}

const UserSchema = new Schema<UserDocument>(
    {
        name: { type: String, trim: true },
        email: { type: String, trim: true, lowercase: true },
        image: { type: String },
        avatarUrl: { type: String },
        githubId: { type: String, required: true, unique: true, index: true },
        githubAccessTokenEncrypted: { type: String },
        githubAccessTokenRef: { type: String },
        connectedRepos: [{ type: Schema.Types.ObjectId, ref: "RepoConnection" }],
        createdAt: { type: Date, default: Date.now }
    },
    { timestamps: false }
);

UserSchema.index({ email: 1 }, { unique: true, sparse: true });

export const User = (models.User as Model<UserDocument>) || model("User", UserSchema);
