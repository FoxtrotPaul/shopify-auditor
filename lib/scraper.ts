import * as cheerio from "cheerio";

export interface ScrapedData {
  url: string;
  storeName: string;
  title: string;
  metaDescription: string;
  hasPrivacyPolicy: boolean;
  hasRefundPolicy: boolean;
  hasAboutPage: boolean;
  hasContactPage: boolean;
  hasCustomDomain: boolean;
  hasFavicon: boolean;
  hasBlog: boolean;
  hasFacebookPixel: boolean;
  hasGoogleAnalytics: boolean;
  hasEmailCapture: boolean;
  hasLiveChat: boolean;
  hasReviewApp: boolean;
  hasUpsellApp: boolean;
  hasTrustBadges: boolean;
  hasSocialLinks: boolean;
  socialLinks: string[];
  navLinks: string[];
  productCount: number;
  hasCart: boolean;
  isShopify: boolean;
}

function assertSafePublicUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid store URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^0\./.test(host)
  ) {
    throw new Error("Private or local URLs are not allowed.");
  }
  return parsed;
}

export function normalizeAndValidateUrl(storeUrl: string): string {
  let url = storeUrl.trim();
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  url = url.replace(/\/$/, "");
  assertSafePublicUrl(url);
  return url;
}

export async function scrapeStore(storeUrl: string): Promise<ScrapedData> {
  const url = normalizeAndValidateUrl(storeUrl);

  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
  };

  const res = await fetch(url, { headers, redirect: "follow", signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`Store returned HTTP ${res.status}. Try the direct myshopify.com URL.`);
  const finalUrl = (res.url || url).replace(/\/$/, "");
  const finalParsed = assertSafePublicUrl(finalUrl);
  const hostname = finalParsed.hostname.toLowerCase();
  const html = await res.text();
  const $ = cheerio.load(html);

  const fullText = html.toLowerCase();
  const allLinks = $("a[href]").map((_, el) => $(el).attr("href") || "").get();
  const linkText = allLinks.join(" ").toLowerCase();

  const socialPlatforms = ["instagram.com", "facebook.com", "twitter.com", "tiktok.com", "pinterest.com", "youtube.com", "linkedin.com"];
  const socialLinks = allLinks.filter(l => socialPlatforms.some(s => l.includes(s)));

  return {
    url: finalUrl,
    storeName: $("title").text().split("|")[0].split("–")[0].split("-")[0].trim() || hostname.replace(/^www\./, ""),
    title: $("title").text().trim(),
    metaDescription: $("meta[name='description']").attr("content") || "",
    hasPrivacyPolicy: linkText.includes("privacy"),
    hasRefundPolicy: linkText.includes("refund") || linkText.includes("return-policy"),
    hasAboutPage: linkText.includes("/about") || linkText.includes("about-us"),
    hasContactPage: linkText.includes("/contact") || linkText.includes("contact-us"),
    hasCustomDomain: hostname !== "myshopify.com" && !hostname.endsWith(".myshopify.com"),
    hasFavicon: $("link[rel*='icon']").length > 0,
    hasBlog: linkText.includes("/blog") || linkText.includes("/journal"),
    hasFacebookPixel: fullText.includes("fbq(") || fullText.includes("facebook.net/en_us/fbevents"),
    hasGoogleAnalytics: fullText.includes("gtag(") || fullText.includes("google-analytics.com") || fullText.includes("googletagmanager.com"),
    hasEmailCapture: fullText.includes("klaviyo") || fullText.includes("mailchimp") || fullText.includes("privy") || fullText.includes("omnisend") || (fullText.includes("subscribe") && fullText.includes("email")),
    hasLiveChat: fullText.includes("tidio") || fullText.includes("gorgias") || fullText.includes("intercom") || fullText.includes("tawk.to") || fullText.includes("zendesk"),
    hasReviewApp: fullText.includes("judge.me") || fullText.includes("yotpo") || fullText.includes("stamped") || fullText.includes("okendo") || fullText.includes("loox"),
    hasUpsellApp: fullText.includes("frequently bought") || fullText.includes("you may also like") || fullText.includes("related products"),
    hasTrustBadges: (fullText.includes("trust") && fullText.includes("badge")) || fullText.includes("money-back") || fullText.includes("secure checkout"),
    hasSocialLinks: socialLinks.length > 0,
    socialLinks: socialLinks.slice(0, 5),
    navLinks: $("nav a, header a").map((_, el) => $(el).text().trim()).get().filter(Boolean).slice(0, 10),
    productCount: $("[class*='product']").length,
    hasCart: fullText.includes("cart") || fullText.includes("basket"),
    isShopify: fullText.includes("cdn.shopify") || fullText.includes("myshopify") || fullText.includes("shopify.theme"),
  };
}
