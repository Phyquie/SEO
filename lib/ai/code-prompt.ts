type CodePromptInput = {
    repoName: string;
    branch: string;
    files: Array<{ path: string; content: string }>;
};

export function buildCodeSuggestionPrompt({ repoName, branch, files }: CodePromptInput) {
    return `You are a senior full-stack engineer reviewing code for SEO and performance fixes.
Analyze the provided repository files and propose safe, read-only improvements.

Repo: ${repoName}
Branch: ${branch}

Files:
${JSON.stringify(files, null, 2)}

Return ONLY valid JSON with this exact shape:
{
  "suggestions": [
    {
      "filePath": "string",
      "issueTitle": "string",
      "severity": "low|medium|high|critical",
      "fixSuggestion": "string",
      "reason": "string",
      "expectedImpact": "string",
      "diffPreview": "string"
    }
  ]
}

Rules:
- Provide 3 to 7 suggestions.
- Use unified diff format for diffPreview.
- If unsure, return fewer suggestions rather than guesses.
- Do not include markdown or backticks.
- Do not include any keys beyond the JSON schema above.
`;
}
