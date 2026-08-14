import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ScrapedData } from "./scraper";
import type { PageSpeedResult } from "./pagespeed";

export interface AuditIssue { label: string; status: "pass" | "warn" | "fail"; detail: string; }
export interface CategoryAudit { score: number; issues: AuditIssue[]; }
export interface AuditResult {
  storeName: string; storeUrl: string; overallScore: number;
  storeHealth: CategoryAudit; productCatalog: CategoryAudit; marketingGaps: CategoryAudit;
  topOpportunities: string[]; prospectingAngle: string;
  performanceScore: number;
  performanceDetails: { fcp: string; lcp: string; cls: string; tbt: string };
  generatedAt: string;
}

export async function analyzeStore(scraped: ScrapedData, speed: PageSpeedResult): Promise<AuditResult> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ model: "gemini-3.6-flash" });
  const prompt = `You are an expert Shopify CRO consultant. Audit this store: ${scraped.url}. Store name: ${scraped.storeName}. Has privacy policy: ${scraped.hasPrivacyPolicy}. Has refund policy: ${scraped.hasRefundPolicy}. Has about page: ${scraped.hasAboutPage}. Has contact page: ${scraped.hasContactPage}. Has custom domain: ${scraped.hasCustomDomain}. Has favicon: ${scraped.hasFavicon}. Has blog: ${scraped.hasBlog}. Meta description: "${scraped.metaDescription || "MISSING"}". Facebook Pixel: ${scraped.hasFacebookPixel}. Google Analytics: ${scraped.hasGoogleAnalytics}. Email capture: ${scraped.hasEmailCapture}. Live chat: ${scraped.hasLiveChat}. Trust badges: ${scraped.hasTrustBadges}. Social links: ${scraped.hasSocialLinks ? scraped.socialLinks.join(", ") : "none"}. Review app: ${scraped.hasReviewApp}. Upsell sections: ${scraped.hasUpsellApp}. PageSpeed mobile score: ${speed.performanceScore}. FCP: ${speed.fcp}. LCP: ${speed.lcp}. CLS: ${speed.cls}. TBT: ${speed.tbt}. Return ONLY a JSON object, no markdown, no backticks, starting with {: {"storeName":"${scraped.storeName}","overallScore":0,"storeHealth":{"score":0,"issues":[{"label":"Privacy Policy","status":"${scraped.hasPrivacyPolicy ? "pass" : "fail"}","detail":"detail here"},{"label":"Refund Policy","status":"${scraped.hasRefundPolicy ? "pass" : "fail"}","detail":"detail here"},{"label":"About Page","status":"${scraped.hasAboutPage ? "pass" : "warn"}","detail":"detail here"},{"label":"Contact Page","status":"${scraped.hasContactPage ? "pass" : "fail"}","detail":"detail here"},{"label":"Custom Domain","status":"${scraped.hasCustomDomain ? "pass" : "fail"}","detail":"detail here"},{"label":"Favicon","status":"${scraped.hasFavicon ? "pass" : "warn"}","detail":"detail here"},{"label":"Meta Description","status":"${!scraped.metaDescription ? "fail" : "warn"}","detail":"detail here"},{"label":"Page Speed","status":"${speed.performanceScore < 0 ? "warn" : speed.performanceScore >= 70 ? "pass" : "fail"}","detail":"Score: ${speed.performanceScore}/100"}]},"productCatalog":{"score":0,"issues":[{"label":"Customer Reviews","status":"${scraped.hasReviewApp ? "pass" : "fail"}","detail":"detail here"},{"label":"Upsell Sections","status":"${scraped.hasUpsellApp ? "pass" : "warn"}","detail":"detail here"},{"label":"Blog Content","status":"${scraped.hasBlog ? "pass" : "warn"}","detail":"detail here"},{"label":"Navigation","status":"warn","detail":"detail here"},{"label":"SEO Setup","status":"warn","detail":"detail here"}]},"marketingGaps":{"score":0,"issues":[{"label":"Facebook Pixel","status":"${scraped.hasFacebookPixel ? "pass" : "fail"}","detail":"detail here"},{"label":"Google Analytics","status":"${scraped.hasGoogleAnalytics ? "pass" : "fail"}","detail":"detail here"},{"label":"Email Capture","status":"${scraped.hasEmailCapture ? "pass" : "fail"}","detail":"detail here"},{"label":"Live Chat","status":"${scraped.hasLiveChat ? "pass" : "warn"}","detail":"detail here"},{"label":"Trust Badges","status":"${scraped.hasTrustBadges ? "pass" : "warn"}","detail":"detail here"},{"label":"Social Media","status":"${scraped.hasSocialLinks ? "pass" : "warn"}","detail":"detail here"}]},"topOpportunities":["opportunity 1","opportunity 2","opportunity 3"],"prospectingAngle":"your pitch here"} — replace all scores and details with real analysis based on the data provided. Overall score = health 30% + catalog 35% + marketing 35%.`;

  const result = await model.generateContent(prompt);
  const raw = result.response.text();
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON returned: " + raw.slice(0, 200));
  const parsed = JSON.parse(raw.slice(start, end + 1)) as AuditResult;
  parsed.storeUrl = scraped.url;
  parsed.performanceScore = speed.performanceScore;
  parsed.performanceDetails = { fcp: speed.fcp, lcp: speed.lcp, cls: speed.cls, tbt: speed.tbt };
  parsed.generatedAt = new Date().toISOString();
  return parsed;
}
