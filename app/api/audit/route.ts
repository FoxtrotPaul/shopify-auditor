import { NextRequest, NextResponse } from "next/server";
import { scrapeStore } from "@/lib/scraper";
import { getPageSpeed } from "@/lib/pagespeed";
import { analyzeStore } from "@/lib/analyzer";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    if (!url) return NextResponse.json({ error: "URL is required" }, { status: 400 });

    let scraped;
    try {
      scraped = await scrapeStore(url);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Unable to reach store";
      return NextResponse.json({ error: `Could not fetch store: ${message}` }, { status: 422 });
    }

    const speed = await getPageSpeed(scraped.url);
    const result = await analyzeStore(scraped, speed);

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
      .slice(0, 220);
    return NextResponse.json(
      { error: safeMsg ? `Audit failed${statusLabel}: ${safeMsg}` : `Audit failed${statusLabel}. Please try again.` },
      { status: 500 }
    );
  }
}
