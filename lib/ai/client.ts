type Provider = "openai" | "gemini" | string;

type AIResponse = {
    recommendations: Array<{
        issueTitle: string;
        severity: string;
        fixSuggestion: string;
        reason: string;
        expectedImpact: string;
    }>;
    prioritizedActions: string[];
};

type CodeSuggestionResponse = {
    suggestions: Array<{
        filePath: string;
        issueTitle: string;
        severity: string;
        fixSuggestion: string;
        reason: string;
        expectedImpact: string;
        diffPreview: string;
    }>;
};

function extractJson(text: string) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) {
        return null;
    }
    const candidate = text.slice(start, end + 1);
    try {
        return JSON.parse(candidate);
    } catch {
        return null;
    }
}

async function callOpenAI(apiKey: string, prompt: string) {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: process.env.AI_PROVIDER_MODEL ?? "gpt-4o-mini",
            messages: [
                { role: "system", content: "You are a helpful assistant." },
                { role: "user", content: prompt }
            ],
            temperature: 0.2
        })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data?.error?.message ?? "OpenAI request failed");
    }

    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
        throw new Error("OpenAI returned no content");
    }

    return content;
}

async function callGemini(apiKey: string, prompt: string) {
    const model = process.env.AI_PROVIDER_MODEL ?? "gemini-1.5-flash";
    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.2
                }
            })
        }
    );

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data?.error?.message ?? "Gemini request failed");
    }

    const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof content !== "string") {
        throw new Error("Gemini returned no content");
    }

    return content;
}

export async function generateRecommendations(
    provider: Provider,
    apiKey: string,
    prompt: string
): Promise<AIResponse> {
    let raw: string;

    if (provider === "gemini") {
        raw = await callGemini(apiKey, prompt);
    } else {
        raw = await callOpenAI(apiKey, prompt);
    }

    const parsed = extractJson(raw);
    if (!parsed) {
        throw new Error("AI response was not valid JSON");
    }

    return parsed as AIResponse;
}

export async function generateCodeSuggestions(
    provider: Provider,
    apiKey: string,
    prompt: string
): Promise<CodeSuggestionResponse> {
    let raw: string;

    if (provider === "gemini") {
        raw = await callGemini(apiKey, prompt);
    } else {
        raw = await callOpenAI(apiKey, prompt);
    }

    const parsed = extractJson(raw);
    if (!parsed) {
        throw new Error("AI response was not valid JSON");
    }

    return parsed as CodeSuggestionResponse;
}
