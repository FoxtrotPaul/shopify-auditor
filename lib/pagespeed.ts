export interface PageSpeedResult {
  performanceScore: number;
  fcp: string;
  lcp: string;
  cls: string;
  tbt: string;
  opportunities: string[];
}

export async function getPageSpeed(url: string): Promise<PageSpeedResult> {
  try {
    const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=mobile&category=PERFORMANCE`;
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(18000) });
    if (!res.ok) throw new Error("PageSpeed API failed");
    const data = await res.json();

    const audits = data.lighthouseResult?.audits;
    const score = Math.round((data.lighthouseResult?.categories?.performance?.score || 0) * 100);
    const fmt = (a?: { displayValue?: string }) => a?.displayValue || "N/A";

    const oppKeys = ["render-blocking-resources","unused-css-rules","unused-javascript","uses-optimized-images","uses-webp-images"];
    const opportunities = oppKeys
      .filter(k => audits?.[k]?.score !== null && (audits?.[k]?.score || 0) < 0.9)
      .map(k => audits[k].title)
      .slice(0, 3);

    return {
      performanceScore: score,
      fcp: fmt(audits?.["first-contentful-paint"]),
      lcp: fmt(audits?.["largest-contentful-paint"]),
      cls: fmt(audits?.["cumulative-layout-shift"]),
      tbt: fmt(audits?.["total-blocking-time"]),
      opportunities,
    };
  } catch {
    return { performanceScore: -1, fcp: "N/A", lcp: "N/A", cls: "N/A", tbt: "N/A", opportunities: [] };
  }
}
