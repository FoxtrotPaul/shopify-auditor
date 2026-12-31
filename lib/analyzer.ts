import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { ScrapedData } from "./scraper";
import type { PageSpeedResult } from "./pagespeed";

const DEFAULT_MODEL_CHAIN = [
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
];
const PER_MODEL_TIMEOUT_MS = 40000;

function isRetryableGeminiError(error: unknown): boolean {
  const err = error as { status?: number; message?: string };
  const msg = (err?.message || "").toLowerCase();
  if (err?.status === 401 || err?.status === 403 || msg.includes("api_key_invalid") || msg.includes("unauthenticated")) {
    return false;
  }
  return (
    err?.status === 429 ||
    err?.status === 500 ||
    err?.status === 503 ||
    err?.status === 504 ||
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("resource_exhausted") ||
    msg.includes("timed out")
  );
}

function resolveThinkingLevel(value?: string): ThinkingLevel {
  switch (value?.trim().toUpperCase()) {
    case "HIGH":
      return ThinkingLevel.HIGH;
    case "MEDIUM":
      return ThinkingLevel.MEDIUM;
    case "LOW":
    default:
      return ThinkingLevel.LOW;
  }
}

function escapeJsonText(value: string): string {
  return JSON.stringify(value).slice(1, -1);
}

export interface AuditIssue {
  label: string;
  status: "pass" | "warn" | "fail";
  priority: "high" | "medium" | "low";
  detail: string;
  impact: string;
  fix: string;
}

export interface Opportunity {
  title: string;
  priority: "High" | "Medium" | "Low";
  effort: "Low" | "Medium" | "High";
  impact: string;
  tool: string;
}

export interface CategoryAudit {
  score: number;
  issues: AuditIssue[];
}

export interface AuditResult {
  storeName: string;
  storeUrl: string;
  overallScore: number;
  executiveSummary: string;
  storeHealth: CategoryAudit;
  productCatalog: CategoryAudit;
  marketingGaps: CategoryAudit;
  conversionAnalysis: CategoryAudit;
  topOpportunities: Opportunity[];
  prospectingAngle: string;
  pitchPoints: string[];
  competitiveGaps: string;
  performanceScore: number;
  performanceDetails: { fcp: string; lcp: string; cls: string; tbt: string };
  generatedAt: string;
}

export async function analyzeStore(scraped: ScrapedData, speed: PageSpeedResult): Promise<AuditResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: process.env.GEMINI_API_VERSION?.trim() || "v1beta",
    },
  });
  const configuredModel = process.env.GEMINI_MODEL?.trim();
  const modelChain = configuredModel
    ? [configuredModel, ...DEFAULT_MODEL_CHAIN.filter((m) => m !== configuredModel)]
    : DEFAULT_MODEL_CHAIN;
  const thinkingLevel = resolveThinkingLevel(process.env.GEMINI_THINKING_LEVEL);

  const metaDetail = scraped.metaDescription
    ? `Current meta description is ${scraped.metaDescription.length} characters: ${scraped.metaDescription.slice(0, 80)}...`
    : "No meta description found";
  const pageSpeedDetail =
    speed.performanceScore < 0
      ? "Could not retrieve PageSpeed data"
      : `Mobile score: ${speed.performanceScore}/100. LCP: ${speed.lcp}, FCP: ${speed.fcp}, CLS: ${speed.cls}`;
  const pageSpeedFix =
    speed.opportunities.length > 0
      ? `Priority fixes: ${speed.opportunities.join(", ")}. Use Shopify's built-in image compression and remove unused apps.`
      : "Optimize images, remove unused apps, use a performance-focused theme.";
  const navDetail = `Navigation links found: ${scraped.navLinks.slice(0, 6).join(", ") || "minimal navigation detected"}`;
  const socialDetail = scraped.hasSocialLinks
    ? `Social links found: ${scraped.socialLinks.slice(0, 4).join(", ")}`
    : "No social media links found in page footer or header";
  const mobileDetail =
    speed.performanceScore < 0
      ? "Mobile performance data unavailable"
      : `Mobile PageSpeed score: ${speed.performanceScore}/100. Over 70% of Shopify traffic is mobile.`;

  const prompt = `You are a senior Shopify CRO consultant with 10 years experience auditing e-commerce stores. You have been hired to produce a detailed, professional audit report for a prospective client.

REAL SCRAPED DATA for ${scraped.url}:
Store name: ${scraped.storeName}
Page title: "${scraped.title}"
Meta description: "${scraped.metaDescription || "MISSING"}" (${scraped.metaDescription?.length || 0} chars)
Is Shopify: ${scraped.isShopify}
Custom domain: ${scraped.hasCustomDomain}
Navigation links: ${scraped.navLinks.join(", ") || "none detected"}
Privacy policy: ${scraped.hasPrivacyPolicy}
Refund policy: ${scraped.hasRefundPolicy}
About page: ${scraped.hasAboutPage}
Contact page: ${scraped.hasContactPage}
Favicon: ${scraped.hasFavicon}
Blog: ${scraped.hasBlog}
Facebook Pixel: ${scraped.hasFacebookPixel}
Google Analytics: ${scraped.hasGoogleAnalytics}
Email capture (Klaviyo/Mailchimp/Privy): ${scraped.hasEmailCapture}
Live chat: ${scraped.hasLiveChat}
Trust badges: ${scraped.hasTrustBadges}
Social links: ${scraped.hasSocialLinks ? scraped.socialLinks.join(", ") : "none"}
Review app (Judge.me/Yotpo/Loox): ${scraped.hasReviewApp}
Upsell sections: ${scraped.hasUpsellApp}
Google PageSpeed mobile score: ${speed.performanceScore < 0 ? "unavailable" : speed.performanceScore + "/100"}
First Contentful Paint: ${speed.fcp}
Largest Contentful Paint: ${speed.lcp}
Cumulative Layout Shift: ${speed.cls}
Total Blocking Time: ${speed.tbt}
PageSpeed opportunities: ${speed.opportunities.join(", ") || "none flagged"}

Produce a detailed, crisp professional audit (keep each detail/impact/fix concise at 1–2 sentences so the report is punchy and actionable). Return ONLY a JSON object starting with { — no markdown, no backticks, no explanation before or after:

{
  "storeName": ${JSON.stringify(scraped.storeName)},
  "overallScore": <weighted average: storeHealth 25% + productCatalog 25% + marketingGaps 25% + conversionAnalysis 25%>,
  "executiveSummary": "<3-4 sentences. Specific to this store. Mention their strongest area, their biggest gap, and the single most important thing they should fix first. Be direct and professional — like you are briefing a client.>",

  "storeHealth": {
    "score": <0-100>,
    "issues": [
      {
        "label": "Privacy Policy",
        "status": "${scraped.hasPrivacyPolicy ? "pass" : "fail"}",
        "priority": "${scraped.hasPrivacyPolicy ? "low" : "high"}",
        "detail": "<specific finding about their privacy policy>",
        "impact": "<what this means for their business — legal risk, trust, conversions>",
        "fix": "<exact step to fix this — mention specific Shopify menu path or tool>"
      },
      {
        "label": "Refund & Return Policy",
        "status": "${scraped.hasRefundPolicy ? "pass" : "fail"}",
        "priority": "${scraped.hasRefundPolicy ? "low" : "high"}",
        "detail": "<specific finding>",
        "impact": "<business impact — studies show X% of shoppers check return policy before buying>",
        "fix": "<exact fix with Shopify path>"
      },
      {
        "label": "About Page",
        "status": "${scraped.hasAboutPage ? "pass" : "warn"}",
        "priority": "${scraped.hasAboutPage ? "low" : "medium"}",
        "detail": "<specific finding>",
        "impact": "<brand trust impact>",
        "fix": "<specific fix>"
      },
      {
        "label": "Contact Page",
        "status": "${scraped.hasContactPage ? "pass" : "fail"}",
        "priority": "${scraped.hasContactPage ? "low" : "high"}",
        "detail": "<specific finding>",
        "impact": "<customer service and trust impact>",
        "fix": "<specific fix>"
      },
      {
        "label": "Meta Description & SEO",
        "status": "${!scraped.metaDescription ? "fail" : scraped.metaDescription.length < 100 ? "warn" : "pass"}",
        "priority": "${!scraped.metaDescription ? "high" : scraped.metaDescription.length < 100 ? "medium" : "low"}",
        "detail": "${escapeJsonText(metaDetail)}",
        "impact": "<SEO click-through rate impact — meta descriptions directly affect organic traffic>",
        "fix": "<specific fix with character count guidance and example>"
      },
      {
        "label": "Page Speed (Mobile)",
        "status": "${speed.performanceScore < 0 ? "warn" : speed.performanceScore >= 70 ? "pass" : speed.performanceScore >= 50 ? "warn" : "fail"}",
        "priority": "${speed.performanceScore < 0 ? "medium" : speed.performanceScore >= 70 ? "low" : speed.performanceScore >= 50 ? "medium" : "high"}",
        "detail": "${escapeJsonText(pageSpeedDetail)}",
        "impact": "<conversion impact — every 1 second delay reduces conversions by 7%. Mention their specific LCP vs the 2.5s recommended threshold>",
        "fix": "${escapeJsonText(pageSpeedFix)}"
      },
      {
        "label": "Blog / Content Marketing",
        "status": "${scraped.hasBlog ? "pass" : "warn"}",
        "priority": "${scraped.hasBlog ? "low" : "medium"}",
        "detail": "<specific finding about their content strategy>",
        "impact": "<SEO and organic traffic impact — blogs drive 55% more website visitors for e-commerce>",
        "fix": "<specific content strategy recommendation for their niche>"
      },
      {
        "label": "Custom Domain",
        "status": "${scraped.hasCustomDomain ? "pass" : "fail"}",
        "priority": "${scraped.hasCustomDomain ? "low" : "high"}",
        "detail": "<specific finding>",
        "impact": "<brand credibility and trust impact>",
        "fix": "<specific fix>"
      }
    ]
  },

  "productCatalog": {
    "score": <0-100>,
    "issues": [
      {
        "label": "Customer Reviews & Social Proof",
        "status": "${scraped.hasReviewApp ? "pass" : "fail"}",
        "priority": "${scraped.hasReviewApp ? "low" : "high"}",
        "detail": "${scraped.hasReviewApp ? "A review app is detected — good foundation for social proof" : "No review app detected (Judge.me, Yotpo, Loox, Stamped, or Okendo)"}",
        "impact": "<conversion impact — 93% of consumers read reviews before purchasing. Stores with reviews convert 3.5x better>",
        "fix": "<specific app recommendation with pricing — Judge.me is free, Loox is $9.99/month>"
      },
      {
        "label": "Upsell & Cross-sell",
        "status": "${scraped.hasUpsellApp ? "pass" : "warn"}",
        "priority": "${scraped.hasUpsellApp ? "low" : "high"}",
        "detail": "<specific finding about upsell strategy>",
        "impact": "<AOV impact — upsells increase average order value by 10-30%>",
        "fix": "<specific app recommendation — ReConvert, Frequently Bought Together, or native Shopify sections>"
      },
      {
        "label": "Product Page Optimization",
        "status": "warn",
        "priority": "high",
        "detail": "<infer from available data — nav links, store type, signals>",
        "impact": "<conversion impact of optimized product pages>",
        "fix": "<specific recommendations: multiple images, size guides, trust signals on product page>"
      },
      {
        "label": "Navigation & Site Structure",
        "status": "warn",
        "priority": "medium",
        "detail": "${escapeJsonText(navDetail)}. <assess whether this is sufficient for the store type>",
        "impact": "<UX and conversion impact of clear navigation>",
        "fix": "<specific navigation improvements based on what's missing>"
      },
      {
        "label": "Collection & Category Pages",
        "status": "warn",
        "priority": "medium",
        "detail": "<infer from nav links and store signals>",
        "impact": "<browsing and discovery impact>",
        "fix": "<specific recommendations for collection page optimization>"
      }
    ]
  },

  "marketingGaps": {
    "score": <0-100>,
    "issues": [
      {
        "label": "Facebook / Meta Pixel",
        "status": "${scraped.hasFacebookPixel ? "pass" : "fail"}",
        "priority": "${scraped.hasFacebookPixel ? "low" : "high"}",
        "detail": "${scraped.hasFacebookPixel ? "Facebook Pixel is active — retargeting and conversion tracking enabled" : "No Facebook Pixel detected — missing retargeting capability entirely"}",
        "impact": "<revenue impact — retargeting campaigns typically return $4-8 for every $1 spent. Abandoned cart retargeting alone recovers 15-26% of lost sales>",
        "fix": "Install via Shopify Admin > Online Store > Preferences > Facebook Pixel, or through the Meta Business Suite integration. Takes under 10 minutes."
      },
      {
        "label": "Google Analytics / GA4",
        "status": "${scraped.hasGoogleAnalytics ? "pass" : "fail"}",
        "priority": "${scraped.hasGoogleAnalytics ? "low" : "high"}",
        "detail": "${scraped.hasGoogleAnalytics ? "Google Analytics detected — store is tracking visitor data" : "No Google Analytics or GA4 detected — operating blind with no data on where visitors come from or where they drop off"}",
        "impact": "<data-driven decision making impact — without analytics, every marketing decision is a guess>",
        "fix": "Set up GA4 via Shopify Admin > Online Store > Preferences > Google Analytics. Connect Google Search Console simultaneously for full picture."
      },
      {
        "label": "Email Marketing & Capture",
        "status": "${scraped.hasEmailCapture ? "pass" : "fail"}",
        "priority": "${scraped.hasEmailCapture ? "low" : "high"}",
        "detail": "${scraped.hasEmailCapture ? "Email capture detected — building an owned audience" : "No email capture detected (no Klaviyo, Mailchimp, Privy, or Omnisend popup/form found)"}",
        "impact": "<revenue impact — email marketing generates $42 for every $1 spent. A 2% opt-in rate on 1,000 monthly visitors = 20 new subscribers/month = compounding owned audience>",
        "fix": "Install Klaviyo (free up to 500 contacts) or Privy. Set up a popup offering 10-15% discount for email signup. This is the single highest-ROI marketing action for most Shopify stores."
      },
      {
        "label": "Live Chat & Support",
        "status": "${scraped.hasLiveChat ? "pass" : "warn"}",
        "priority": "${scraped.hasLiveChat ? "low" : "medium"}",
        "detail": "${scraped.hasLiveChat ? "Live chat widget detected — customers can get real-time support" : "No live chat detected — customers with questions likely leave instead of buying"}",
        "impact": "<conversion impact — live chat increases conversion rates by 20% and customer satisfaction by 73%>",
        "fix": "Install Tidio (free tier available) or Gorgias ($10/month). Even a simple chat widget with automated responses captures buyers who have pre-purchase questions."
      },
      {
        "label": "Trust Badges & Security Signals",
        "status": "${scraped.hasTrustBadges ? "pass" : "warn"}",
        "priority": "${scraped.hasTrustBadges ? "low" : "medium"}",
        "detail": "${scraped.hasTrustBadges ? "Trust signals detected on the store" : "No trust badges detected — missing security and guarantee signals at checkout"}",
        "impact": "<checkout conversion impact — trust badges reduce cart abandonment by up to 18% especially for first-time visitors>",
        "fix": "Add trust badges near Add to Cart button and at checkout: SSL badge, money-back guarantee, secure payment icons. Free apps like Trust Badges Bear handle this in minutes."
      },
      {
        "label": "Social Media Integration",
        "status": "${scraped.hasSocialLinks ? "pass" : "warn"}",
        "priority": "${scraped.hasSocialLinks ? "low" : "medium"}",
        "detail": "${escapeJsonText(socialDetail)}",
        "impact": "<brand credibility and remarketing impact>",
        "fix": "<specific social strategy recommendation based on store niche>"
      }
    ]
  },

  "conversionAnalysis": {
    "score": <0-100>,
    "issues": [
      {
        "label": "Cart Abandonment Recovery",
        "status": "${scraped.hasEmailCapture && scraped.hasFacebookPixel ? "pass" : "fail"}",
        "priority": "high",
        "detail": "<assess their abandoned cart recovery capability based on pixel + email status>",
        "impact": "<revenue impact — average e-commerce cart abandonment rate is 70%. Recovering even 10% of abandoned carts can increase revenue by 5-15%>",
        "fix": "<specific abandoned cart sequence recommendation — Klaviyo flows + Meta retargeting>"
      },
      {
        "label": "Checkout Friction",
        "status": "warn",
        "priority": "high",
        "detail": "<assess checkout experience based on available signals — trust badges, policy pages, contact info>",
        "impact": "<conversion impact — reducing checkout friction is the fastest way to increase revenue from existing traffic>",
        "fix": "<specific checkout optimization recommendations>"
      },
      {
        "label": "Mobile Experience",
        "status": "${speed.performanceScore < 0 ? "warn" : speed.performanceScore >= 60 ? "pass" : "fail"}",
        "priority": "${speed.performanceScore >= 60 ? "low" : "high"}",
        "detail": "${escapeJsonText(mobileDetail)}",
        "impact": "<mobile conversion impact — mobile converts at 64% lower rate than desktop when the experience is poor>",
        "fix": "<specific mobile optimization steps based on their speed data>"
      },
      {
        "label": "Post-Purchase Experience",
        "status": "warn",
        "priority": "medium",
        "detail": "<assess repeat purchase and retention capability based on available signals>",
        "impact": "<LTV impact — increasing customer retention by 5% increases profits by 25-95%>",
        "fix": "<specific post-purchase flow recommendations — thank you page upsells, email sequences, loyalty programs>"
      },
      {
        "label": "Product Discovery & Search",
        "status": "warn",
        "priority": "medium",
        "detail": "<assess how easy it is to find products based on navigation and catalog signals>",
        "impact": "<conversion impact — 30% of e-commerce visitors use site search and convert at 2x the rate>",
        "fix": "<specific search and discovery recommendations>"
      }
    ]
  },

  "topOpportunities": [
    {
      "title": "<most impactful fix title>",
      "priority": "High",
      "effort": "<Low|Medium|High>",
      "impact": "<specific revenue or conversion impact with numbers>",
      "tool": "<specific tool name and cost>"
    },
    {
      "title": "<second opportunity>",
      "priority": "High",
      "effort": "<Low|Medium|High>",
      "impact": "<specific impact>",
      "tool": "<specific tool>"
    },
    {
      "title": "<third opportunity>",
      "priority": "Medium",
      "effort": "<Low|Medium|High>",
      "impact": "<specific impact>",
      "tool": "<specific tool>"
    },
    {
      "title": "<fourth opportunity>",
      "priority": "Medium",
      "effort": "Medium",
      "impact": "<specific impact>",
      "tool": "<specific tool>"
    }
  ],

  "prospectingAngle": "<2 punchy, specific sentences Paul can use to open a cold outreach to this store owner. Reference their specific gaps. Make it feel like Paul has actually looked at their store — because he has.>",

  "pitchPoints": [
    "<specific pain point #1 to mention in outreach — tied to real gap found>",
    "<specific pain point #2>",
    "<specific pain point #3 — the one most likely to resonate with a store owner>"
  ],

  "competitiveGaps": "<2-3 sentences. What are their top competitors in this space almost certainly doing that this store isn't? Make it specific to their niche/product category.>"
}`;

  let response: { text?: string } | undefined;
  let lastError: unknown;

  for (let i = 0; i < modelChain.length; i++) {
    const modelName = modelChain[i];
    const supportsThinking = modelName !== "gemini-3.5-flash-lite";
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(
        () => reject(new Error(`Gemini (${modelName}) timed out after ${PER_MODEL_TIMEOUT_MS / 1000}s.`)),
        PER_MODEL_TIMEOUT_MS
      );
    });

    try {
      console.info(`Trying Gemini model: ${modelName}`);
      response = await Promise.race([
        ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            maxOutputTokens: 16384,
            ...(supportsThinking ? { thinkingConfig: { thinkingLevel } } : {}),
          },
        }),
        timeoutPromise,
      ]);
      console.info(`Gemini succeeded with model: ${modelName}`);
      lastError = undefined;
      break;
    } catch (err) {
      lastError = err;
      console.warn(`Gemini model ${modelName} failed:`, err instanceof Error ? err.message.slice(0, 160) : err);
      const hasNext = i < modelChain.length - 1;
      if (!hasNext || !isRetryableGeminiError(err)) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800));
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  if (!response) {
    throw lastError instanceof Error ? lastError : new Error("All Gemini models failed.");
  }

  const raw = response.text?.trim();
  if (!raw) throw new Error("Gemini returned an empty response.");

  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) {
    console.error("Gemini non-JSON response:", raw.slice(0, 300));
    throw new Error("Gemini returned an invalid JSON response.");
  }

  let parsed: AuditResult;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1)) as AuditResult;
  } catch (err) {
    console.error("Failed to parse Gemini JSON:", err);
    throw new Error("Gemini returned malformed JSON.");
  }

  const categoryScores = [
    parsed.storeHealth?.score,
    parsed.productCatalog?.score,
    parsed.marketingGaps?.score,
    parsed.conversionAnalysis?.score,
  ];
  if (categoryScores.some((s) => typeof s !== "number" || Number.isNaN(s))) {
    throw new Error("Gemini returned an incomplete audit report.");
  }

  parsed.storeName = parsed.storeName || scraped.storeName;
  parsed.storeUrl = scraped.url;
  parsed.overallScore = Math.round(
    (categoryScores as number[]).reduce((sum, s) => sum + s, 0) / categoryScores.length
  );
  parsed.performanceScore = speed.performanceScore;
  parsed.performanceDetails = { fcp: speed.fcp, lcp: speed.lcp, cls: speed.cls, tbt: speed.tbt };
  parsed.generatedAt = new Date().toISOString();
  return parsed;
}
