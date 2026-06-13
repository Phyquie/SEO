type RepoTreeEntry = {
    path?: string;
    type?: string;
    size?: number;
};

type RepoTreeResponse = {
    tree?: RepoTreeEntry[];
};

export type RepoFile = {
    path: string;
    size?: number;
};

export type RepoFileContent = {
    path: string;
    content: string;
};

const allowedExtensions = [
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".md",
    ".css",
    ".json"
];

const blockedFolders = ["node_modules", ".next", "dist", "build", "out"];

function isAllowedPath(path: string) {
    if (blockedFolders.some((folder) => path.includes(`/${folder}/`) || path.startsWith(`${folder}/`))) {
        return false;
    }

    return allowedExtensions.some((ext) => path.endsWith(ext));
}

function normalizeContent(text: string, maxChars = 8000) {
    const trimmed = text.replace(/\u0000/g, "");
    if (trimmed.length <= maxChars) {
        return trimmed;
    }
    return `${trimmed.slice(0, maxChars)}\n...truncated`;
}

export async function fetchRepoFiles(
    owner: string,
    repo: string,
    branch: string,
    token: string
): Promise<RepoFile[]> {
    const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
        {
            headers: {
                Accept: "application/vnd.github+json",
                Authorization: `Bearer ${token}`,
                "User-Agent": "seo-automation-mvp"
            }
        }
    );

    const data = (await response.json()) as RepoTreeResponse;
    if (!response.ok) {
        throw new Error((data as { message?: string })?.message ?? "Failed to fetch repo tree");
    }

    const files = (data.tree ?? [])
        .filter((entry) => entry.type === "blob" && entry.path && isAllowedPath(entry.path))
        .map((entry) => ({ path: entry.path as string, size: entry.size }));

    return files;
}

export async function fetchRepoFileContents(
    owner: string,
    repo: string,
    branch: string,
    token: string,
    files: RepoFile[],
    maxFiles = 6
): Promise<RepoFileContent[]> {
    const selected = files.sort((a, b) => (a.size ?? 0) - (b.size ?? 0)).slice(0, maxFiles);

    const contents = await Promise.all(
        selected.map(async (file) => {
            const response = await fetch(
                `https://api.github.com/repos/${owner}/${repo}/contents/${file.path}?ref=${branch}`,
                {
                    headers: {
                        Accept: "application/vnd.github+json",
                        Authorization: `Bearer ${token}`,
                        "User-Agent": "seo-automation-mvp"
                    }
                }
            );

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data?.message ?? "Failed to fetch file content");
            }

            const content = typeof data?.content === "string"
                ? Buffer.from(data.content, "base64").toString("utf8")
                : "";

            return {
                path: file.path,
                content: normalizeContent(content)
            };
        })
    );

    return contents;
}
