import { NextRequest, NextResponse } from "next/server";
import { normalizeAndValidateUrl, scrapeStore } from "@/lib/scraper";
import { getPageSpeed } from "@/lib/pagespeed";
import { analyzeStore } from "@/lib/analyzer";

export const maxDuration = 180;

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  try {
    const body = await req.json();
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    if (!url) return NextResponse.json({ error: "URL is required" }, { status: 400 });

    let normalizedUrl: string;
    try {
      normalizedUrl = normalizeAndValidateUrl(url);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Invalid store URL";
      return NextResponse.json({ error: `Could not fetch store: ${message}` }, { status: 422 });
    }

    const [scrapeOutcome, speed] = await Promise.all([
      scrapeStore(normalizedUrl)
        .then((data) => ({ ok: true as const, data }))
        .catch((e: unknown) => ({ ok: false as const, error: e })),
      getPageSpeed(normalizedUrl),
    ]);
    console.info(`Audit fetch complete in ${Date.now() - startedAt}ms for ${normalizedUrl}`);

    if (!scrapeOutcome.ok) {
      const message = scrapeOutcome.error instanceof Error ? scrapeOutcome.error.message : "Unable to reach store";
      return NextResponse.json({ error: `Could not fetch store: ${message}` }, { status: 422 });
    }

    const aiStartedAt = Date.now();
    const result = await analyzeStore(scrapeOutcome.data, speed);
    console.info(`Audit Gemini complete in ${Date.now() - aiStartedAt}ms (total ${Date.now() - startedAt}ms)`);

    return NextResponse.json({ success: true, data: result });
  } catch (e: unknown) {
    console.error("Audit error:", e);
    const err = e as { status?: number; code?: string | number; message?: string };
    const rawMsg = typeof err?.message === "string" ? err.message : "";
    if (rawMsg.includes("GEMINI_API_KEY")) {
      return NextResponse.json({ error: "Server is missing Gemini API configuration." }, { status: 500 });
    }
    const statusLabel = err?.status ? ` (HTTP ${err.status})` : "";
    const safeMsg = rawMsg
      .replace(/AIza[0-9A-Za-z_-]+/g, "[REDACTED]")
      .replace(/AQ\.[0-9A-Za-z._-]+/g, "[REDACTED]")
      .slice(0, 220);
    return NextResponse.json(
      { error: safeMsg ? `Audit failed${statusLabel}: ${safeMsg}` : `Audit failed${statusLabel}. Please try again.` },
      { status: 500 }
    );
  }
}
