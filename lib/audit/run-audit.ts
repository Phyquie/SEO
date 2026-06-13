import "server-only";

export type AuditIssue = {
    key: string;
    category: string;
    title: string;
    description?: string;
    score?: number | null;
    displayValue?: string;
};

export type AuditResult = {
    seoScore: number;
    performanceScore: number;
    accessibilityScore?: number;
    lighthouseJson: Record<string, unknown>;
    issues: AuditIssue[];
    suggestions: Array<Record<string, unknown>>;
    summaryScores: Record<string, number>;
    seoReport: Record<string, unknown>;
    perfReport: Record<string, unknown>;
};

type Check = {
    key: string;
    category: string;
    title: string;
    description: string;
    pass: boolean;
    displayValue?: string;
};

function extractTag(html: string, regex: RegExp) {
    const match = html.match(regex);
    return match ? match[1].trim() : null;
}

function countMatches(html: string, regex: RegExp) {
    return (html.match(regex) ?? []).length;
}

function scoreChecks(checks: Check[]) {
    if (checks.length === 0) {
        return 100;
    }
    const passed = checks.filter((check) => check.pass).length;
    return Math.round((passed / checks.length) * 100);
}

function buildChecks(html: string, loadTimeMs: number, byteSize: number) {
    const title = extractTag(html, /<title[^>]*>([^<]*)<\/title>/i);
    const metaDescription = extractTag(
        html,
        /<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i
    );
    const viewport = extractTag(
        html,
        /<meta[^>]+name=["']viewport["'][^>]*content=["']([^"']*)["']/i
    );
    const canonical = extractTag(
        html,
        /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i
    );
    const htmlLang = extractTag(html, /<html[^>]+lang=["']([^"']+)["']/i);
    const robotsMeta = extractTag(
        html,
        /<meta[^>]+name=["']robots["'][^>]*content=["']([^"']*)["']/i
    );

    const h1Count = countMatches(html, /<h1[\s>]/gi);
    const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
    const imagesMissingAlt = imgTags.filter((tag) => !/\salt\s*=\s*["'][^"']*["']/i.test(tag));
    const scriptTags = html.match(/<script\b[^>]*>/gi) ?? [];
    const renderBlockingScripts = scriptTags.filter(
        (tag) =>
            /\ssrc\s*=/i.test(tag) &&
            !/\b(async|defer)\b/i.test(tag) &&
            !/type\s*=\s*["']module["']/i.test(tag)
    );
    const stylesheetCount = countMatches(html, /<link[^>]+rel=["']stylesheet["']/gi);

    const titleLength = title?.length ?? 0;
    const descriptionLength = metaDescription?.length ?? 0;

    const seoChecks: Check[] = [
        {
            key: "document-title",
            category: "seo",
            title: "Document has a title",
            description: "Titles help search engines and users understand the page's content.",
            pass: titleLength > 0,
            displayValue: title ? `"${title}" (${titleLength} characters)` : "Missing <title> tag"
        },
        {
            key: "title-length",
            category: "seo",
            title: "Title length is within the recommended range (10-60 characters)",
            description:
                "Titles that are too short or too long are often truncated or under-optimized in search results.",
            pass: titleLength >= 10 && titleLength <= 60,
            displayValue: `${titleLength} characters`
        },
        {
            key: "meta-description",
            category: "seo",
            title: "Document has a meta description",
            description: "Meta descriptions summarize page content for search results.",
            pass: descriptionLength > 0,
            displayValue: metaDescription
                ? `"${metaDescription}" (${descriptionLength} characters)`
                : "Missing meta description"
        },
        {
            key: "description-length",
            category: "seo",
            title: "Meta description length is within the recommended range (50-160 characters)",
            description:
                "Descriptions outside this range are often truncated or under-informative in search results.",
            pass: descriptionLength >= 50 && descriptionLength <= 160,
            displayValue: `${descriptionLength} characters`
        },
        {
            key: "heading-structure",
            category: "seo",
            title: "Document has exactly one <h1>",
            description:
                "A single, descriptive H1 helps users and search engines understand the page's primary topic.",
            pass: h1Count === 1,
            displayValue: `${h1Count} <h1> tag(s) found`
        },
        {
            key: "canonical",
            category: "seo",
            title: "Document has a canonical link",
            description: "Canonical tags help prevent duplicate-content issues.",
            pass: Boolean(canonical),
            displayValue: canonical ?? "Missing rel=canonical link"
        },
        {
            key: "is-crawlable",
            category: "seo",
            title: "Page isn't blocked from indexing",
            description: "A robots meta tag set to noindex prevents the page from appearing in search results.",
            pass: !robotsMeta || !/noindex/i.test(robotsMeta),
            displayValue: robotsMeta ? `robots: ${robotsMeta}` : "No robots meta tag"
        }
    ];

    const mobileChecks: Check[] = [
        {
            key: "viewport",
            category: "mobile",
            title: "Has a viewport meta tag for mobile",
            description: "A viewport meta tag is required for pages to render correctly on mobile devices.",
            pass: Boolean(viewport),
            displayValue: viewport ?? 'Missing <meta name="viewport">'
        }
    ];

    const imageChecks: Check[] = [
        {
            key: "image-alt",
            category: "images",
            title: "Images have alt attributes",
            description: "Alt text helps screen readers and search engines understand images.",
            pass: imgTags.length === 0 || imagesMissingAlt.length === 0,
            displayValue:
                imgTags.length === 0
                    ? "No <img> tags found"
                    : `${imagesMissingAlt.length} of ${imgTags.length} image(s) missing alt text`
        }
    ];

    const performanceChecks: Check[] = [
        {
            key: "server-response-time",
            category: "performance",
            title: "Page responded quickly",
            description: "Faster server response times improve perceived performance and Core Web Vitals.",
            pass: loadTimeMs <= 1500,
            displayValue: `${loadTimeMs} ms`
        },
        {
            key: "total-byte-weight",
            category: "performance",
            title: "Page weight is reasonable",
            description: "Smaller HTML payloads load and render faster, especially on mobile networks.",
            pass: byteSize <= 1_000_000,
            displayValue: `${(byteSize / 1024).toFixed(1)} KB`
        },
        {
            key: "render-blocking-resources",
            category: "performance",
            title: "Minimal render-blocking scripts",
            description: "Scripts loaded without async/defer block the browser from rendering the page.",
            pass: renderBlockingScripts.length <= 2,
            displayValue: `${renderBlockingScripts.length} render-blocking script(s)`
        },
        {
            key: "stylesheet-count",
            category: "performance",
            title: "Reasonable number of stylesheets",
            description: "Each stylesheet adds a network request that can delay rendering.",
            pass: stylesheetCount <= 5,
            displayValue: `${stylesheetCount} stylesheet(s)`
        }
    ];

    const accessibilityChecks: Check[] = [
        {
            key: "html-has-lang",
            category: "accessibility",
            title: "<html> element has a lang attribute",
            description: "The lang attribute helps assistive technologies announce content correctly.",
            pass: Boolean(htmlLang),
            displayValue: htmlLang ? `lang="${htmlLang}"` : "Missing lang attribute"
        },
        {
            key: "image-alt-a11y",
            category: "accessibility",
            title: "Images are accessible to screen readers",
            description: "Images without alt text are inaccessible to screen reader users.",
            pass: imgTags.length === 0 || imagesMissingAlt.length === 0,
            displayValue:
                imgTags.length === 0
                    ? "No <img> tags found"
                    : `${imagesMissingAlt.length} of ${imgTags.length} image(s) missing alt text`
        },
        {
            key: "viewport-allows-zoom",
            category: "accessibility",
            title: "Viewport allows zooming",
            description: "Disabling zoom (user-scalable=no / maximum-scale=1) harms low-vision users.",
            pass: !viewport || !/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/i.test(viewport),
            displayValue: viewport ?? "No viewport meta tag"
        }
    ];

    return {
        seoChecks,
        mobileChecks,
        imageChecks,
        performanceChecks,
        accessibilityChecks,
        meta: {
            title,
            metaDescription,
            canonical,
            h1Count,
            loadTimeMs,
            byteSize,
            stylesheetCount
        }
    };
}

export async function runWebsiteAudit(targetUrl: string): Promise<AuditResult> {
    const startedAt = Date.now();
    const response = await fetch(targetUrl, {
        redirect: "follow",
        headers: {
            "User-Agent": "Mozilla/5.0 (compatible; SEO-AutomationBot/1.0)"
        }
    });
    const loadTimeMs = Date.now() - startedAt;

    if (!response.ok) {
        throw new Error(`Failed to fetch the page: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    const byteSize = new TextEncoder().encode(html).length;

    const { seoChecks, mobileChecks, imageChecks, performanceChecks, accessibilityChecks, meta } =
        buildChecks(html, loadTimeMs, byteSize);

    const seoScore = scoreChecks([...seoChecks, ...mobileChecks, ...imageChecks]);
    const performanceScore = scoreChecks(performanceChecks);
    const accessibilityScore = scoreChecks(accessibilityChecks);

    const allChecks = [
        ...seoChecks,
        ...mobileChecks,
        ...imageChecks,
        ...performanceChecks,
        ...accessibilityChecks
    ];

    const issues: AuditIssue[] = allChecks
        .filter((check) => !check.pass)
        .map((check) => ({
            key: check.key,
            category: check.category,
            title: check.title,
            description: check.description,
            score: 0,
            displayValue: check.displayValue
        }));

    const suggestions = issues.slice(0, 8).map((issue) => ({
        type: issue.category,
        title: issue.title,
        key: issue.key,
        description: issue.description
    }));

    const seoReport = {
        title: meta.title,
        titleLength: meta.title?.length ?? 0,
        metaDescription: meta.metaDescription,
        metaDescriptionLength: meta.metaDescription?.length ?? 0,
        canonical: meta.canonical,
        h1Count: meta.h1Count,
        missingTitle: !meta.title,
        missingMetaDescription: !meta.metaDescription,
        mobileIssues: mobileChecks.filter((check) => !check.pass).map((check) => check.title),
        imageOptimizationIssues: imageChecks.filter((check) => !check.pass).map((check) => check.title)
    };

    const perfReport = {
        loadTimeMs: meta.loadTimeMs,
        pageSizeKb: Math.round(meta.byteSize / 1024),
        stylesheetCount: meta.stylesheetCount,
        renderBlockingResources: performanceChecks
            .filter((check) => check.key === "render-blocking-resources" && !check.pass)
            .map((check) => check.displayValue),
        coreWebVitals: {
            lcp: `~${loadTimeMs} ms (estimated from page load time)`,
            fcp: `~${loadTimeMs} ms (estimated from page load time)`,
            cls: "Not measurable without a browser-based audit",
            inp: "Not measurable without a browser-based audit",
            tbt: "Not measurable without a browser-based audit"
        }
    };

    const lighthouseJson = {
        categories: {
            seo: { title: "SEO", score: seoScore / 100 },
            performance: { title: "Performance", score: performanceScore / 100 },
            accessibility: { title: "Accessibility", score: accessibilityScore / 100 }
        },
        audits: Object.fromEntries(
            allChecks.map((check) => [
                check.key,
                {
                    title: check.title,
                    description: check.description,
                    score: check.pass ? 1 : 0,
                    displayValue: check.displayValue
                }
            ])
        ),
        finalUrl: response.url || targetUrl,
        requestedUrl: targetUrl,
        fetchTime: new Date().toISOString(),
        _source: "lightweight-html-audit"
    };

    return {
        seoScore,
        performanceScore,
        accessibilityScore,
        lighthouseJson,
        issues,
        suggestions,
        summaryScores: {
            seo: seoScore,
            performance: performanceScore,
            accessibility: accessibilityScore
        },
        seoReport,
        perfReport
    };
}
