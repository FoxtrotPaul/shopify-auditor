"use client";
import { useState } from "react";

type Status = "pass" | "warn" | "fail";
type Priority = "high" | "medium" | "low";

interface AuditIssue {
  label: string; status: Status; priority: Priority;
  detail: string; impact: string; fix: string;
}
interface Opportunity {
  title: string; priority: "High"|"Medium"|"Low";
  effort: "Low"|"Medium"|"High"; impact: string; tool: string;
}
interface CategoryAudit { score: number; issues: AuditIssue[]; }
interface AuditResult {
  storeName: string; storeUrl: string; overallScore: number;
  executiveSummary: string;
  storeHealth: CategoryAudit; productCatalog: CategoryAudit;
  marketingGaps: CategoryAudit; conversionAnalysis: CategoryAudit;
  topOpportunities: Opportunity[];
  prospectingAngle: string; pitchPoints: string[]; competitiveGaps: string;
  performanceScore: number;
  performanceDetails: { fcp: string; lcp: string; cls: string; tbt: string };
  generatedAt: string;
}

const CAT = {
  storeHealth:        { label: "Store Health",        icon: "🏪", color: "#3B82F6" },
  productCatalog:     { label: "Product Catalog",     icon: "📦", color: "#8B5CF6" },
  marketingGaps:      { label: "Marketing Gaps",      icon: "📣", color: "#F59E0B" },
  conversionAnalysis: { label: "Conversion Analysis", icon: "💰", color: "#10B981" },
};

const STATUS = {
  pass: { color: "#10B981", bg: "#D1FAE5", icon: "✓", label: "Pass" },
  warn: { color: "#F59E0B", bg: "#FEF3C7", icon: "!", label: "Review" },
  fail: { color: "#EF4444", bg: "#FEE2E2", icon: "✗", label: "Fix" },
};

const PRIORITY = {
  high:   { color: "#EF4444", bg: "#FEE2E2", label: "High Priority" },
  medium: { color: "#F59E0B", bg: "#FEF3C7", label: "Medium" },
  low:    { color: "#10B981", bg: "#D1FAE5", label: "Low" },
};

const EFFORT = {
  Low:    { color: "#10B981", label: "Quick Win" },
  Medium: { color: "#F59E0B", label: "Some Effort" },
  High:   { color: "#EF4444", label: "Big Project" },
};

function ScoreRing({ score, size=80, color="#3B82F6" }: { score:number; size?:number; color?:string }) {
  const r=(size-12)/2, circ=2*Math.PI*r, pct=Math.max(0,score);
  const offset=circ-(pct/100)*circ;
  const grade=score<0?"?":score>=80?"A":score>=65?"B":score>=50?"C":score>=35?"D":"F";
  const gc=score<0?"#64748B":score>=80?"#10B981":score>=65?"#3B82F6":score>=50?"#F59E0B":"#EF4444";
  return (
    <div style={{ position:"relative", width:size, height:size, flexShrink:0 }}>
      <svg width={size} height={size} style={{ transform:"rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1E293B" strokeWidth={6}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"/>
      </svg>
      <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center" }}>
        <span style={{ fontSize:size*0.21,fontWeight:700,color:"#F1F5F9",lineHeight:1 }}>{score<0?"—":score}</span>
        <span style={{ fontSize:size*0.16,fontWeight:700,color:gc,lineHeight:1 }}>{grade}</span>
      </div>
    </div>
  );
}

function IssueRow({ issue }: { issue: AuditIssue }) {
  const [open, setOpen] = useState(false);
  const s = STATUS[issue.status]||STATUS.warn;
  const p = PRIORITY[issue.priority]||PRIORITY.medium;
  return (
    <div style={{ borderBottom:"1px solid #1E293B" }}>
      <div onClick={() => setOpen(!open)} style={{ display:"flex",alignItems:"flex-start",gap:10,padding:"12px 0",cursor:"pointer" }}>
        <span style={{ flexShrink:0,width:22,height:22,borderRadius:4,background:s.bg,color:s.color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,marginTop:1 }}>{s.icon}</span>
        <div style={{ flex:1 }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap" }}>
            <span style={{ color:"#E2E8F0",fontSize:13,fontWeight:600 }}>{issue.label}</span>
            <div style={{ display:"flex",gap:6,flexShrink:0 }}>
              <span style={{ fontSize:10,fontWeight:700,color:p.color,background:p.bg,padding:"2px 7px",borderRadius:3 }}>{p.label.toUpperCase()}</span>
              <span style={{ fontSize:10,fontWeight:700,color:s.color,background:s.bg,padding:"2px 7px",borderRadius:3 }}>{s.label.toUpperCase()}</span>
            </div>
          </div>
          <p style={{ color:"#94A3B8",fontSize:12,margin:"4px 0 0",lineHeight:1.5 }}>{issue.detail}</p>
        </div>
        <span style={{ color:"#334155",fontSize:12,flexShrink:0,marginTop:2 }}>{open?"▲":"▼"}</span>
      </div>
      {open && (
        <div style={{ paddingBottom:14,paddingLeft:32,display:"flex",flexDirection:"column",gap:10 }}>
          <div style={{ background:"#0A0F1C",borderRadius:8,padding:"10px 14px",borderLeft:"3px solid #EF4444" }}>
            <div style={{ color:"#EF4444",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:4 }}>💸 Business Impact</div>
            <p style={{ color:"#CBD5E1",fontSize:12,margin:0,lineHeight:1.6 }}>{issue.impact}</p>
          </div>
          <div style={{ background:"#0A0F1C",borderRadius:8,padding:"10px 14px",borderLeft:"3px solid #10B981" }}>
            <div style={{ color:"#10B981",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:4 }}>🔧 How to Fix</div>
            <p style={{ color:"#CBD5E1",fontSize:12,margin:0,lineHeight:1.6 }}>{issue.fix}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryCard({ catKey, data }: { catKey: keyof typeof CAT; data: CategoryAudit }) {
  const [open, setOpen] = useState(false);
  const cfg = CAT[catKey];
  const fails = data.issues.filter(i=>i.status==="fail").length;
  const warns = data.issues.filter(i=>i.status==="warn").length;
  const highPri = data.issues.filter(i=>i.priority==="high").length;
  return (
    <div style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:12,overflow:"hidden",borderTop:`3px solid ${cfg.color}` }}>
      <div onClick={()=>setOpen(!open)} style={{ padding:"16px 20px",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
        <div style={{ display:"flex",alignItems:"center",gap:12 }}>
          <ScoreRing score={data.score} size={56} color={cfg.color}/>
          <div>
            <div style={{ color:"#94A3B8",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:1 }}>{cfg.icon} {cfg.label}</div>
            <div style={{ display:"flex",gap:8,marginTop:4,flexWrap:"wrap" }}>
              {highPri>0 && <span style={{ fontSize:11,color:"#EF4444",fontWeight:600 }}>{highPri} high priority</span>}
              {fails>0 && <span style={{ fontSize:11,color:"#EF4444",fontWeight:600 }}>{fails} to fix</span>}
              {warns>0 && <span style={{ fontSize:11,color:"#F59E0B",fontWeight:600 }}>{warns} to review</span>}
              {fails===0&&warns===0 && <span style={{ fontSize:11,color:"#10B981",fontWeight:600 }}>All clear</span>}
            </div>
          </div>
        </div>
        <span style={{ color:"#475569",fontSize:14,display:"inline-block",transform:open?"rotate(180deg)":"none",transition:"transform 0.2s" }}>▼</span>
      </div>
      {open && (
        <div style={{ padding:"0 20px 16px" }}>
          {data.issues.map((issue,i)=><IssueRow key={i} issue={issue}/>)}
        </div>
      )}
    </div>
  );
}

function OpportunityCard({ opp, index }: { opp: Opportunity; index: number }) {
  const effortCfg = EFFORT[opp.effort]||EFFORT.Medium;
  const priColor = opp.priority==="High"?"#EF4444":opp.priority==="Medium"?"#F59E0B":"#10B981";
  return (
    <div style={{ background:"#0A0F1C",borderRadius:10,padding:16,border:"1px solid #1E293B",display:"flex",gap:14,alignItems:"flex-start" }}>
      <span style={{ width:28,height:28,borderRadius:"50%",background:"#1E3A5F",color:"#3B82F6",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:800,flexShrink:0 }}>{index+1}</span>
      <div style={{ flex:1 }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,flexWrap:"wrap",marginBottom:6 }}>
          <span style={{ color:"#F1F5F9",fontSize:13,fontWeight:700 }}>{opp.title}</span>
          <div style={{ display:"flex",gap:6,flexShrink:0 }}>
            <span style={{ fontSize:10,fontWeight:700,color:priColor,background:priColor+"22",padding:"2px 7px",borderRadius:3 }}>{opp.priority.toUpperCase()}</span>
            <span style={{ fontSize:10,fontWeight:700,color:effortCfg.color,background:effortCfg.color+"22",padding:"2px 7px",borderRadius:3 }}>{effortCfg.label.toUpperCase()}</span>
          </div>
        </div>
        <p style={{ color:"#94A3B8",fontSize:12,margin:"0 0 6px",lineHeight:1.5 }}>{opp.impact}</p>
        <span style={{ fontSize:11,color:"#475569" }}>🔧 {opp.tool}</span>
      </div>
    </div>
  );
}

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function downloadPDF(result: AuditResult) {
  const date = new Date(result.generatedAt).toLocaleDateString("en-GB");
  const se: Record<string,string> = { pass:"✅", warn:"⚠️", fail:"❌" };
  const pe: Record<string,string> = { high:"🔴 High", medium:"🟡 Medium", low:"🟢 Low" };
  const sc=(s:number)=>s<0?"#64748b":s>=70?"#10b981":s>=50?"#f59e0b":"#ef4444";
  const gr=(s:number)=>s<0?"?":s>=80?"A":s>=65?"B":s>=50?"C":s>=35?"D":"F";

  const ri=(issues:AuditIssue[])=>issues.map(i=>`
    <tr>
      <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:12px;vertical-align:top;">${se[i.status]||"⚠️"} <strong>${escapeHtml(i.label)}</strong><br><span style="color:#64748b;font-size:11px;">${pe[i.priority]||""}</span></td>
      <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#374151;">${escapeHtml(i.detail)}</td>
      <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">${escapeHtml(i.fix)}</td>
    </tr>`).join("");

  const html=`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Audit — ${escapeHtml(result.storeName)}</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,sans-serif;color:#1e293b;padding:36px;font-size:13px}
h1{font-size:22px;font-weight:800;margin-bottom:2px}h2{font-size:14px;font-weight:700;margin:0}
.sub{color:#64748b;font-size:12px;margin-bottom:20px}
.scores{display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap}
.sb{flex:1;min-width:90px;border-radius:10px;padding:12px;text-align:center;background:#f8fafc;border:2px solid #e2e8f0}
.sn{font-size:24px;font-weight:800}.sg{font-size:12px;font-weight:700}.sl{font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin-top:2px}
.summary{background:#f0f9ff;border-left:4px solid #3b82f6;padding:14px;border-radius:0 8px 8px 0;font-size:13px;line-height:1.7;color:#1e3a5f;margin-bottom:20px}
.sec{margin-bottom:20px}.st{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#475569;margin-bottom:8px;padding-bottom:5px;border-bottom:2px solid #e2e8f0}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:10px;text-transform:uppercase;color:#94a3b8;padding:5px 10px;background:#f8fafc}
.opp{display:flex;gap:10px;align-items:flex-start;padding:8px;border-radius:8px;background:#f8fafc;margin-bottom:8px}
.on{width:22px;height:22px;border-radius:50%;background:#dbeafe;color:#3b82f6;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0}
.pitch{background:#f0f4ff;border-left:4px solid #6366f1;padding:14px;border-radius:0 8px 8px 0;font-size:13px;line-height:1.7;color:#3730a3;margin-bottom:12px}
.pill{display:inline-block;font-size:10px;font-weight:700;padding:2px 7px;border-radius:3px;margin-right:4px}
.perf{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}
.pbox{background:#f8fafc;border-radius:8px;padding:10px;text-align:center}
.pval{font-size:15px;font-weight:700}.plbl{font-size:10px;color:#64748b;margin-top:2px}
.footer{margin-top:28px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:10px;color:#94a3b8;display:flex;justify-content:space-between}
.gap{background:#fef9c3;border-left:3px solid #f59e0b;padding:12px;border-radius:0 8px 8px 0;font-size:12px;line-height:1.6;color:#713f12}
@media print{body{padding:20px}}</style></head><body>
<h1>Shopify Store Audit Report</h1>
<div class="sub">Store: ${escapeHtml(result.storeUrl)} &nbsp;·&nbsp; Date: ${escapeHtml(date)} &nbsp;·&nbsp; By Make It Convert</div>
<div class="scores">
<div class="sb" style="border-color:${sc(result.overallScore)}"><div class="sn" style="color:${sc(result.overallScore)}">${result.overallScore}</div><div class="sg" style="color:${sc(result.overallScore)}">${gr(result.overallScore)}</div><div class="sl">Overall</div></div>
<div class="sb" style="border-color:#3b82f6"><div class="sn" style="color:#3b82f6">${result.storeHealth.score}</div><div class="sg" style="color:#3b82f6">${gr(result.storeHealth.score)}</div><div class="sl">🏪 Health</div></div>
<div class="sb" style="border-color:#8b5cf6"><div class="sn" style="color:#8b5cf6">${result.productCatalog.score}</div><div class="sg" style="color:#8b5cf6">${gr(result.productCatalog.score)}</div><div class="sl">📦 Catalog</div></div>
<div class="sb" style="border-color:#f59e0b"><div class="sn" style="color:#f59e0b">${result.marketingGaps.score}</div><div class="sg" style="color:#f59e0b">${gr(result.marketingGaps.score)}</div><div class="sl">📣 Marketing</div></div>
<div class="sb" style="border-color:#10b981"><div class="sn" style="color:#10b981">${result.conversionAnalysis.score}</div><div class="sg" style="color:#10b981">${gr(result.conversionAnalysis.score)}</div><div class="sl">💰 CRO</div></div>
${result.performanceScore>=0?`<div class="sb" style="border-color:${sc(result.performanceScore)}"><div class="sn" style="color:${sc(result.performanceScore)}">${result.performanceScore}</div><div class="sg" style="color:${sc(result.performanceScore)}">${gr(result.performanceScore)}</div><div class="sl">⚡ Speed</div></div>`:""}
</div>
<div class="sec"><div class="st">Executive Summary</div><div class="summary">${escapeHtml(result.executiveSummary)}</div></div>
${result.performanceScore>=0?`<div class="sec"><div class="st">⚡ Page Speed (Mobile)</div><div class="perf"><div class="pbox"><div class="pval">${escapeHtml(result.performanceDetails.fcp)}</div><div class="plbl">First Paint</div></div><div class="pbox"><div class="pval">${escapeHtml(result.performanceDetails.lcp)}</div><div class="plbl">Largest Paint</div></div><div class="pbox"><div class="pval">${escapeHtml(result.performanceDetails.cls)}</div><div class="plbl">Layout Shift</div></div><div class="pbox"><div class="pval">${escapeHtml(result.performanceDetails.tbt)}</div><div class="plbl">Blocking Time</div></div></div></div>`:""}
<div class="sec"><div class="st">🏪 Store Health</div><table><tr><th>Issue</th><th>Finding</th><th>Fix</th></tr>${ri(result.storeHealth.issues)}</table></div>
<div class="sec"><div class="st">📦 Product Catalog</div><table><tr><th>Issue</th><th>Finding</th><th>Fix</th></tr>${ri(result.productCatalog.issues)}</table></div>
<div class="sec"><div class="st">📣 Marketing Gaps</div><table><tr><th>Issue</th><th>Finding</th><th>Fix</th></tr>${ri(result.marketingGaps.issues)}</table></div>
<div class="sec"><div class="st">💰 Conversion Analysis</div><table><tr><th>Issue</th><th>Finding</th><th>Fix</th></tr>${ri(result.conversionAnalysis.issues)}</table></div>
<div class="sec"><div class="st">🎯 Top Opportunities</div>${result.topOpportunities.map((o,i)=>`<div class="opp"><div class="on">${i+1}</div><div><strong>${escapeHtml(o.title)}</strong> <span class="pill" style="background:#fee2e2;color:#ef4444">${escapeHtml(o.priority)}</span><span class="pill" style="background:#e0f2fe;color:#0284c7">${escapeHtml(o.effort)} Effort</span><br><span style="color:#64748b;font-size:12px;">${escapeHtml(o.impact)}</span><br><span style="color:#94a3b8;font-size:11px;">Tool: ${escapeHtml(o.tool)}</span></div></div>`).join("")}</div>
<div class="sec"><div class="st">🏆 Competitive Gaps</div><div class="gap">${escapeHtml(result.competitiveGaps)}</div></div>
<div class="sec"><div class="st">💬 Outreach Angle</div><div class="pitch">${escapeHtml(result.prospectingAngle)}</div>
<ul style="margin:8px 0 0 16px;">${result.pitchPoints?.map(p=>`<li style="font-size:12px;color:#475569;margin-bottom:4px;line-height:1.5">${escapeHtml(p)}</li>`).join("")||""}</ul></div>
<div class="footer"><span>makeitconvertpaul@gmail.com &nbsp;·&nbsp; makeitconvertpaul.netlify.app</span><span>Make It Convert © ${new Date().getFullYear()}</span></div>
</body></html>`;

  const blob=new Blob([html],{type:"text/html"});
  const blobUrl=URL.createObjectURL(blob);
  const win=window.open(blobUrl,"_blank");
  if(win) setTimeout(()=>{win.focus();win.print();},600);
  setTimeout(()=>URL.revokeObjectURL(blobUrl),60000);
}

export default function Home() {
  const [url,setUrl]=useState("");
  const [loading,setLoading]=useState(false);
  const [step,setStep]=useState("");
  const [result,setResult]=useState<AuditResult|null>(null);
  const [error,setError]=useState<string|null>(null);

  const steps=["Fetching store HTML...","Running Google PageSpeed scan...","Gemini AI analyzing in depth...","Building detailed report..."];

  const runAudit=async()=>{
    const trimmed=url.trim();
    if(!trimmed||loading) return;
    setLoading(true); setResult(null); setError(null);
    let si=0; setStep(steps[0]);
    const iv=setInterval(()=>{si=Math.min(si+1,steps.length-1);setStep(steps[si]);},4000);
    try {
      const res=await fetch("/api/audit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:trimmed}),signal:AbortSignal.timeout(150000)});
      const text=await res.text();
      let data: { error?: string; data?: AuditResult } | null = null;
      try { data = JSON.parse(text); } catch { /* non-JSON response such as Vercel 504 */ }
      clearInterval(iv);
      if(!res.ok||data?.error||!data?.data) {
        if (res.status === 504) throw new Error("The audit timed out on the server (HTTP 504). Please try again.");
        throw new Error(data?.error||`Server error (HTTP ${res.status})`);
      }
      setResult(data.data);
    } catch(e: unknown) {
      clearInterval(iv);
      if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
        setError("The audit timed out after 150 seconds. Please try again.");
      } else {
        setError(e instanceof Error ? e.message : "Audit failed");
      }
    }
    finally { setLoading(false); setStep(""); }
  };

  const sc=(s:number)=>s>=70?"#10B981":s>=50?"#F59E0B":"#EF4444";

  return (
    <div style={{ minHeight:"100vh",background:"#020817",color:"#F1F5F9",padding:"36px 16px" }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} *{box-sizing:border-box} input::placeholder{color:#334155}`}</style>
      <div style={{ maxWidth:780,margin:"0 auto" }}>

        {/* Header */}
        <div style={{ textAlign:"center",marginBottom:36 }}>
          <div style={{ display:"inline-flex",alignItems:"center",gap:8,background:"#0F172A",border:"1px solid #1E293B",borderRadius:20,padding:"6px 14px",marginBottom:18 }}>
            <span style={{ width:8,height:8,borderRadius:"50%",background:"#10B981",display:"inline-block" }}/>
            <span style={{ fontSize:12,color:"#64748B",fontWeight:500 }}>Make It Convert — Shopify Auditor · Powered by Gemini</span>
          </div>
          <h1 style={{ fontSize:"clamp(24px,5vw,40px)",fontWeight:800,margin:"0 0 10px",letterSpacing:-1,background:"linear-gradient(135deg,#F1F5F9 0%,#64748B 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent" }}>
            Find what&apos;s broken.<br/>Walk in with the fix.
          </h1>
          <p style={{ color:"#64748B",fontSize:14,margin:0,lineHeight:1.7 }}>
            Real HTML scrape · Google PageSpeed · Gemini AI · Detailed CRO analysis<br/>Full audit with impact scores and exact fixes in under 45 seconds.
          </p>
        </div>

        {/* Input */}
        <div style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:14,padding:"6px 6px 6px 16px",display:"flex",gap:8,alignItems:"center",marginBottom:24 }}>
          <span style={{ color:"#334155",fontSize:14,flexShrink:0 }}>🔗</span>
          <input value={url} onChange={e=>setUrl(e.target.value)} onKeyDown={e=>e.key==="Enter"&&runAudit()}
            placeholder="https://stepssy.com" disabled={loading}
            style={{ flex:1,background:"none",border:"none",outline:"none",color:"#E2E8F0",fontSize:14,padding:"10px 0",minWidth:0 }}/>
          <button onClick={runAudit} disabled={loading||!url.trim()}
            style={{ background:loading||!url.trim()?"#1E293B":"linear-gradient(135deg,#3B82F6,#6366F1)",color:loading||!url.trim()?"#475569":"#fff",border:"none",borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:700,cursor:loading||!url.trim()?"not-allowed":"pointer",flexShrink:0,whiteSpace:"nowrap" }}>
            {loading?"Scanning...":"Run Audit →"}
          </button>
        </div>

        {/* Loading */}
        {loading&&(
          <div style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:12,padding:32,textAlign:"center" }}>
            <div style={{ width:44,height:44,borderRadius:"50%",border:"3px solid #1E293B",borderTopColor:"#3B82F6",margin:"0 auto 16px",animation:"spin 0.8s linear infinite" }}/>
            <p style={{ color:"#64748B",fontSize:13,margin:"0 0 6px" }}>{step}</p>
            <p style={{ color:"#334155",fontSize:11,margin:0 }}>20–90 seconds — real data, detailed analysis</p>
          </div>
        )}

        {/* Error */}
        {error&&(
          <div style={{ background:"#1A0A0A",border:"1px solid #7F1D1D",borderRadius:12,padding:20 }}>
            <p style={{ color:"#FCA5A5",fontSize:14,margin:"0 0 8px",wordBreak:"break-word" }}>⚠️ {error}</p>
            {error.toLowerCase().includes("fetch store") && (
              <p style={{ color:"#64748B",fontSize:12,margin:0 }}>Make sure the URL is a valid public Shopify store — e.g. https://stepssy.com</p>
            )}
          </div>
        )}

        {/* Results */}
        {result&&(
          <div style={{ display:"flex",flexDirection:"column",gap:16 }}>

            {/* Header score */}
            <div style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:14,padding:20,display:"flex",alignItems:"center",gap:16,flexWrap:"wrap" }}>
              <ScoreRing score={result.overallScore} size={90} color={sc(result.overallScore)}/>
              <div style={{ flex:1,minWidth:160 }}>
                <div style={{ color:"#64748B",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:4 }}>Overall Audit Score</div>
                <div style={{ color:"#F1F5F9",fontSize:18,fontWeight:800,marginBottom:8 }}>{result.storeName}</div>
                <div style={{ display:"flex",gap:12,flexWrap:"wrap" }}>
                  {(Object.keys(CAT) as (keyof typeof CAT)[]).map(k=>(
                    <div key={k} style={{ textAlign:"center" }}>
                      <div style={{ color:CAT[k].color,fontSize:16,fontWeight:700 }}>{result[k].score}</div>
                      <div style={{ color:"#475569",fontSize:11 }}>{CAT[k].icon}</div>
                    </div>
                  ))}
                  {result.performanceScore>=0&&(
                    <div style={{ textAlign:"center" }}>
                      <div style={{ color:sc(result.performanceScore),fontSize:16,fontWeight:700 }}>{result.performanceScore}</div>
                      <div style={{ color:"#475569",fontSize:11 }}>⚡</div>
                    </div>
                  )}
                </div>
              </div>
              <button onClick={()=>downloadPDF(result)}
                style={{ background:"linear-gradient(135deg,#10B981,#059669)",color:"#fff",border:"none",borderRadius:10,padding:"10px 14px",fontSize:13,fontWeight:700,cursor:"pointer",flexShrink:0 }}>
                ↓ PDF Report
              </button>
            </div>

            {/* Executive Summary */}
            <div style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:12,padding:20,borderLeft:"4px solid #3B82F6" }}>
              <div style={{ color:"#3B82F6",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:10 }}>📋 Executive Summary</div>
              <p style={{ color:"#CBD5E1",fontSize:14,lineHeight:1.8,margin:0 }}>{result.executiveSummary}</p>
            </div>

            {/* Performance */}
            {result.performanceScore>=0&&(
              <div style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:12,padding:20 }}>
                <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:14 }}>
                  <ScoreRing score={result.performanceScore} size={52} color={sc(result.performanceScore)}/>
                  <div>
                    <div style={{ color:"#94A3B8",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:1 }}>⚡ Page Speed — Mobile (Google Data)</div>
                    <div style={{ color:"#64748B",fontSize:12,marginTop:3 }}>Real measurement from Google PageSpeed Insights</div>
                  </div>
                </div>
                <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(100px,1fr))",gap:10 }}>
                  {[{label:"First Paint",val:result.performanceDetails.fcp},{label:"Largest Paint",val:result.performanceDetails.lcp},{label:"Layout Shift",val:result.performanceDetails.cls},{label:"Blocking Time",val:result.performanceDetails.tbt}].map(m=>(
                    <div key={m.label} style={{ background:"#0A0F1C",borderRadius:8,padding:12,textAlign:"center" }}>
                      <div style={{ color:"#F1F5F9",fontSize:15,fontWeight:700 }}>{m.val}</div>
                      <div style={{ color:"#475569",fontSize:11,marginTop:3 }}>{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Category cards */}
            {(Object.keys(CAT) as (keyof typeof CAT)[]).map(k=>(
              <CategoryCard key={k} catKey={k} data={result[k]}/>
            ))}

            {/* Opportunities */}
            <div style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:12,padding:20 }}>
              <div style={{ color:"#64748B",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:14 }}>🎯 Top Opportunities — Effort vs Impact</div>
              <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
                {result.topOpportunities?.map((opp,i)=><OpportunityCard key={i} opp={opp} index={i}/>)}
              </div>
            </div>

            {/* Competitive gaps */}
            <div style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:12,padding:20,borderLeft:"4px solid #F59E0B" }}>
              <div style={{ color:"#F59E0B",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:10 }}>🏆 Competitive Gap</div>
              <p style={{ color:"#CBD5E1",fontSize:14,lineHeight:1.7,margin:0 }}>{result.competitiveGaps}</p>
            </div>

            {/* Outreach */}
            <div style={{ background:"linear-gradient(135deg,#0F172A,#1A1035)",border:"1px solid #312E81",borderRadius:12,padding:20 }}>
              <div style={{ color:"#818CF8",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:10 }}>💬 Your Outreach Angle</div>
              <p style={{ color:"#C7D2FE",fontSize:14,lineHeight:1.7,margin:"0 0 12px" }}>{result.prospectingAngle}</p>
              {result.pitchPoints?.length>0&&(
                <div style={{ marginBottom:14 }}>
                  <div style={{ color:"#6366F1",fontSize:11,fontWeight:600,marginBottom:8 }}>KEY PAIN POINTS TO MENTION:</div>
                  {result.pitchPoints.map((pt,i)=>(
                    <div key={i} style={{ display:"flex",gap:8,alignItems:"flex-start",marginBottom:6 }}>
                      <span style={{ color:"#6366F1",fontSize:12,flexShrink:0 }}>→</span>
                      <span style={{ color:"#A5B4FC",fontSize:13,lineHeight:1.5 }}>{pt}</span>
                    </div>
                  ))}
                </div>
              )}
              <button onClick={()=>navigator.clipboard?.writeText(result.prospectingAngle)}
                style={{ background:"#1E293B",color:"#818CF8",border:"1px solid #312E81",borderRadius:8,padding:"7px 12px",fontSize:12,fontWeight:600,cursor:"pointer" }}>
                Copy Pitch
              </button>
            </div>

            <button onClick={()=>{setResult(null);setUrl("");setError(null);}}
              style={{ background:"none",border:"1px solid #1E293B",color:"#475569",borderRadius:10,padding:12,fontSize:13,cursor:"pointer",width:"100%" }}>
              Audit another store
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading&&!result&&!error&&(
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12,marginTop:8 }}>
            {[
              {icon:"🔍",title:"Real Scrape",desc:"Reads actual store HTML — not guesses"},
              {icon:"⚡",title:"PageSpeed",desc:"Real mobile performance from Google"},
              {icon:"💰",title:"CRO Analysis",desc:"Conversion gaps with revenue impact"},
              {icon:"📄",title:"PDF Report",desc:"Branded, detailed report to send clients"},
            ].map(c=>(
              <div key={c.title} style={{ background:"#0F172A",border:"1px solid #1E293B",borderRadius:10,padding:16 }}>
                <div style={{ fontSize:22,marginBottom:8 }}>{c.icon}</div>
                <div style={{ color:"#E2E8F0",fontSize:13,fontWeight:600,marginBottom:4 }}>{c.title}</div>
                <div style={{ color:"#475569",fontSize:12,lineHeight:1.5 }}>{c.desc}</div>
              </div>
            ))}
          </div>
        )}

        <div style={{ textAlign:"center",marginTop:32,color:"#1E293B",fontSize:11 }}>
          Make It Convert · makeitconvertpaul@gmail.com · makeitconvertpaul.netlify.app
        </div>
      </div>
    </div>
  );
}
