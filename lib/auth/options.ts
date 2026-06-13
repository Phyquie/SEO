import type { NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";

import { encryptSecret } from "@/lib/auth/crypto";
import { connectToDatabase } from "@/lib/db/mongoose";
import { User } from "@/models/User";

export const authOptions: NextAuthOptions = {
    providers: [
        GitHubProvider({
            clientId: process.env.GITHUB_ID ?? "",
            clientSecret: process.env.GITHUB_SECRET ?? ""
        })
    ],
    session: {
        strategy: "jwt"
    },
    callbacks: {
        async signIn({ user, profile, account }) {
            if (!profile?.id) {
                return false;
            }

            await connectToDatabase();

            const updates: Record<string, unknown> = {
                githubId: profile.id.toString(),
                name: user.name ?? "",
                email: user.email ?? "",
                image: user.image ?? "",
                avatarUrl: user.image ?? ""
            };

            if (account?.access_token) {
                const encrypted = encryptSecret(account.access_token);
                if (encrypted) {
                    updates.githubAccessTokenEncrypted = encrypted;
                }
            }

            await User.findOneAndUpdate(
                { githubId: profile.id.toString() },
                updates,
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );

            return true;
        },
        async jwt({ token, profile }) {
            if (profile?.id) {
                token.githubId = profile.id.toString();
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                const githubId = (token as { githubId?: string }).githubId;
                session.user.id = githubId ?? token.sub ?? "";
                session.user.githubId = (token as { githubId?: string }).githubId;
            }
            return session;
        }
    }
};
