type PromptInput = {
    url: string;
    lighthouseSummary: Record<string, unknown>;
    seoIssues: Array<Record<string, unknown>>;
    performanceIssues: Array<Record<string, unknown>>;
};

export function buildRecommendationPrompt({
    url,
    lighthouseSummary,
    seoIssues,
    performanceIssues
}: PromptInput) {
    return `You are a senior SEO and web performance engineer.
Generate actionable recommendations for the following website audit.

URL: ${url}

Lighthouse summary JSON:
${JSON.stringify(lighthouseSummary, null, 2)}

SEO issues JSON:
${JSON.stringify(seoIssues, null, 2)}

Performance issues JSON:
${JSON.stringify(performanceIssues, null, 2)}

Return ONLY valid JSON with this exact shape:
{
  "recommendations": [
    {
      "issueTitle": "string",
      "severity": "low|medium|high|critical",
      "fixSuggestion": "string",
      "reason": "string",
      "expectedImpact": "string"
    }
  ],
  "prioritizedActions": [
    "string"
  ]
}

Rules:
- Provide 5 to 10 recommendations.
- Keep each recommendation short and concrete.
- Prioritized actions should be a short ordered list of top fixes.
- Do not include markdown or backticks.
- Do not include any keys beyond the JSON schema above.
`;
}
