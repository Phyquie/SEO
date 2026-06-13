import crypto from "crypto";

const SECRET = process.env.AUTH_ENCRYPTION_SECRET;

function getKey() {
    if (!SECRET) {
        return null;
    }

    return crypto.createHash("sha256").update(SECRET).digest();
}

export function encryptSecret(value: string) {
    const key = getKey();
    if (!key) {
        return null;
    }

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();

    return [
        iv.toString("base64"),
        tag.toString("base64"),
        encrypted.toString("base64")
    ].join(".");
}

export function decryptSecret(payload: string) {
    const key = getKey();
    if (!key) {
        return null;
    }

    const [ivPart, tagPart, dataPart] = payload.split(".");
    if (!ivPart || !tagPart || !dataPart) {
        return null;
    }

    const iv = Buffer.from(ivPart, "base64");
    const tag = Buffer.from(tagPart, "base64");
    const encrypted = Buffer.from(dataPart, "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
}
