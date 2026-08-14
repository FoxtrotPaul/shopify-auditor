import { NextRequest, NextResponse } from "next/server";
import { scrapeStore } from "@/lib/scraper";
import { getPageSpeed } from "@/lib/pagespeed";
import { analyzeStore } from "@/lib/analyzer";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url) return NextResponse.json({ error: "URL is required" }, { status: 400 });

    let scraped;
    try {
      scraped = await scrapeStore(url);
    } catch (e: any) {
      return NextResponse.json({ error: `Could not fetch store: ${e.message}` }, { status: 422 });
    }

    const speed = await getPageSpeed(scraped.url);
    const result = await analyzeStore(scraped, speed);

    return NextResponse.json({ success: true, data: result });
  } catch (e: any) {
    console.error("Audit error:", e);
    return NextResponse.json({ error: e.message || "Audit failed" }, { status: 500 });
  }
}
