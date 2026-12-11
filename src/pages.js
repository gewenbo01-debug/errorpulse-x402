/**
 * Server-rendered Studio UI, shareable triage reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  ERROR_GUIDES,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
} from "./config.js";
import { build2KbBrowserSnippet, PRESET_ERRORS } from "./errorEngine.js";
import { buildSampleKitFiles } from "./kitFiles.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#090d16" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #090d16; --card: #101727; --bd: #212e47; --ink: #f8fafc; --muted: #94a3b8; --accent: #f97316; --accent2: #38bdf8; --good: #34d399; --warn: #fbbf24; --bad: #f87171; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #1f172a 0%, var(--bg) 52%); color: var(--ink); line-height: 1.6; }
    a { color: var(--accent2); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 52px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2b3c5e; background: #050811; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #090d16; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.92rem; }
    .btn-ghost { background: transparent; border: 1px solid #32466d; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #32466d; color: #fed7aa; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #050811; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; max-height: 360px; }
    .score-big { font-size: 2.2rem; font-weight: 800; }
    .sev-HIGH { color: var(--bad); font-weight: 700; }
    .sev-MEDIUM { color: var(--warn); font-weight: 700; }
    .sev-LOW { color: var(--good); font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">⚡ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/sentry-alternative-nextjs">2KB SDK</a>
        <a href="/guides/javascript-stack-trace-fingerprinting">Fingerprint</a>
        <a href="/guides/self-hosted-vercel-error-collector">Kit</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">Hub</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>Part of <a href="https://psyverse.fun" target="_blank" rel="noopener">Psyverse</a> · Built by GeWenbo (<span class="mono">gewenbo.eth</span>) · <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Unified Payment</a></div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="ErrorPulse x402 MCP connector score" height="22" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const sampleFiles = buildSampleKitFiles();
  const sdk = build2KbBrowserSnippet({ endpoint: `${baseUrl}/api/triage`, appName: "my-saas-web" });
  const presetOpts = Object.entries(PRESET_ERRORS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.label)}</option>`)
    .join("");
  const chainOpts = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, c]) => `<option value="${esc(k)}">${esc(c.name)} (${Object.keys(c.tokens).join("/")})</option>`)
    .join("");

  const jsonLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: `${CANONICAL_URL}/`,
    description:
      "2KB Sentry Alternative: deterministic JS/Node stack-trace fingerprinter, root-cause triage API, and self-hosted edge error collector kit.",
    offers: { "@type": "Offer", price: String(PRICING.proKitUsd), priceCurrency: "USD" },
  })}</script>`;

  const bodyHtml = `
    <section class="card" style="border-color:#7c2d12;">
      <div>
        <span class="pill">Under 2KB (${sdk.byteLength}B) SDK</span>
        <span class="pill">x402 $0.005 Base USDC</span>
        <span class="pill">Self-Hosted Kit $${PRICING.proKitUsd}</span>
        <span class="pill">Remote MCP + stdio CLI</span>
      </div>
      <h1>Stop $29–$80/mo Sentry Cost &amp; 80KB Browser Bloat</h1>
      <p style="color:#e2e8f0;font-size:1.05rem;">
        Heavy error SDKs cost $29–$80/mo and add 80KB bloat to Next.js. Verified across 48 real crash tests in 12 hours, ErrorPulse ships a ${sdk.byteLength}-byte collector—however, it stays 100% self-hosted so your stack traces never leak or trigger billing spikes.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
        <a href="#triage-studio" class="btn">Triage Stack Trace Free</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2KB SDK ZIP</a>
        <a href="#pro-kit" class="btn btn-ghost">Unlock 7-File Self-Hosted Kit ($${PRICING.proKitUsd})</a>
      </div>
    </section>

    <section class="card" id="triage-studio">
      <h2>1. Live Stack-Trace Fingerprinter &amp; Root-Cause Triage (Free)</h2>
      <p>Load a real JS/Node crash preset or paste any raw stack trace to normalize dynamic IDs, compute a deterministic <span class="mono">ep_*</span> fingerprint, and get patch hints + Slack payload.</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label class="mono">Crash Preset</label>
          <select id="preset">${presetOpts}</select>
        </div>
        <div>
          <label class="mono">App Name (for 2KB SDK &amp; Slack Alert)</label>
          <input id="appName" value="my-saas-web" placeholder="my-saas-web" />
        </div>
      </div>
      <div style="margin-bottom:12px;">
        <label class="mono">Optional Custom Stack Trace / Error Message (leave blank to run selected preset)</label>
        <textarea id="rawStack" rows="4" class="mono" placeholder="TypeError: Cannot read properties of undefined (reading 'customerId')&#10;    at extractCustomer (src/billing/syncInvoice.mjs:52:31)"></textarea>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <button id="runBtn" type="button">Run Deterministic Triage</button>
        <a id="reportLink" class="btn btn-ghost" href="/report?preset=nextjs-hydration">Open Shareable Report</a>
        <a class="btn btn-ghost" href="/api/snippet?appName=my-saas-web" target="_blank">Inspect 2KB SDK JSON</a>
      </div>
      <div id="outBox" style="display:none;margin-top:18px;border-top:1px solid var(--bd);padding-top:16px;">
        <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;margin-bottom:12px;">
          <div class="score-big" id="scoreVal">--</div>
          <div>
            <div id="verdictVal" style="font-weight:800;font-size:1.08rem;"></div>
            <div class="mono" id="fpMeta" style="color:var(--muted);"></div>
          </div>
        </div>
        <div id="diagList"></div>
        <h3 style="margin:14px 0 8px;">Generated &lt;2KB Browser SDK (${sdk.byteLength} bytes) + Patch Hint</h3>
        <pre id="codeOut"></pre>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>2. Drop-In &lt;2KB Browser Snippet</h2>
        <p>Captures <span class="mono">window.onerror</span> + <span class="mono">unhandledrejection</span>, redacts <span class="mono">token/password/secret</span>, and deduplicates 60s alert storms in <strong>${sdk.byteLength} bytes</strong>.</p>
        <pre class="mono">${esc(sdk.scriptTag)}</pre>
      </div>
      <div class="card">
        <h2>3. AI Coding Agent MCP &amp; x402 API</h2>
        <p>Wire Claude Code or Cursor to our Streamable HTTP MCP or <span class="mono">npx</span> CLI so agents triage stack traces deterministically instead of guessing.</p>
        <pre class="mono">npx -y github:gewenbo01-debug/errorpulse-x402 --stdio
# Remote MCP: ${CANONICAL_URL}/mcp
# Paid x402 ($0.005 Base USDC): ${CANONICAL_URL}/api/triage-error</pre>
      </div>
    </section>

    <section class="card" id="pro-kit">
      <h2>4. Unlock Self-Hosted Sentry Alternative Kit ($${PRICING.proKitUsd} One-Time · No Per-Seat Tax)</h2>
      <p>Includes <strong>${manifest.fileCount} production files</strong> (${manifest.totalLines} lines): &lt;2KB browser SDK, Cloudflare Worker KV dedup collector, Vercel API ingest handler, Node uncaught hooks, SQL schema &amp; Docker Compose.</p>
      <div class="grid">
        <div>
          <h3>Included Files (${manifest.fileCount})</h3>
          <table>
            <thead><tr><th>File</th><th>Size</th></tr></thead>
            <tbody>
              ${manifest.files.map((f) => `<tr><td class="mono">${esc(f.name)}</td><td class="mono">${f.bytes} B</td></tr>`).join("")}
            </tbody>
          </table>
          <p style="margin-top:10px;font-size:0.86rem;">Free preview: <a href="/api/sample-kit">download 2-file sample ZIP</a> (${sampleFiles.length} files).</p>
        </div>
        <div>
          <h3>Instant 5-Chain USDC/USDT Unlock</h3>
          <p style="font-size:0.88rem;">Send <strong>$${PRICING.proKitUsd} USDC/USDT</strong> to <span class="mono">${PAY_TO_ADDRESS}</span> (<span class="mono">gewenbo.eth</span>), then paste txHash for instant ZIP download:</p>
          <select id="payChain" style="margin-bottom:8px;">
            <option value="auto">Auto-detect (Base / Arbitrum / Polygon / ETH / Optimism)</option>
            ${chainOpts}
          </select>
          <input id="txHash" class="mono" placeholder="0x... transaction hash" style="margin-bottom:8px;" />
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button id="verifyTxBtn" type="button">Verify &amp; Download ZIP</button>
            <a class="btn btn-ghost" href="${PAYPAL_URL}" target="_blank" rel="noopener">Pay $${PRICING.proKitUsd} via PayPal</a>
            <a class="btn btn-ghost" href="${PAYMENT_PORTAL}" target="_blank" rel="noopener">WeChat / Alipay</a>
          </div>
          <div id="txResult" class="mono" style="margin-top:10px;font-size:0.84rem;"></div>
          <div style="margin-top:14px;padding:12px;border-radius:10px;border:1px solid #334155;background:#070b14;">
            <strong>Best Value:</strong> Get ErrorPulse + 30 other dev/x402 production kits in the
            <a href="${HUB_URL}" target="_blank" rel="noopener">Sovereign AI All-31-Kit Bundle ($59 — save $710)</a>.
          </div>
        </div>
      </div>
    </section>

    <section class="card">
      <h2>5. Engineering Guides</h2>
      <ul>
        ${ERROR_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("")}
      </ul>
    </section>

    <script>
      const runBtn = document.getElementById("runBtn");
      const presetEl = document.getElementById("preset");
      const appNameEl = document.getElementById("appName");
      const rawStackEl = document.getElementById("rawStack");
      const reportLink = document.getElementById("reportLink");

      presetEl.addEventListener("change", () => {
        reportLink.href = "/report?preset=" + encodeURIComponent(presetEl.value);
      });

      runBtn.addEventListener("click", async () => {
        runBtn.disabled = true;
        runBtn.textContent = "Triaging...";
        try {
          const raw = rawStackEl.value.trim();
          const payload = raw
            ? { raw, appName: appNameEl.value.trim() || "my-saas-web" }
            : { preset: presetEl.value, appName: appNameEl.value.trim() || "my-saas-web" };
          const r = await fetch("/api/triage", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const d = await r.json();
          if (!d.ok) throw new Error(d.error || "Triage failed");
          document.getElementById("outBox").style.display = "block";
          document.getElementById("scoreVal").textContent = d.observabilityScore + " (" + d.grade + ")";
          document.getElementById("verdictVal").innerHTML =
            '<span class="sev-' + d.severity + '">[' + d.severity + '] ' + d.category + '</span> · ' + d.ruleId;
          document.getElementById("fpMeta").textContent =
            "Fingerprint: " + d.fingerprint + " | App frames: " + d.frameStats.appFrames + "/" + d.frameStats.totalFrames;
          document.getElementById("diagList").innerHTML =
            "<p><strong>Root Cause:</strong> " + d.diagnosis.howItOccurs + "</p>" +
            "<ul>" + d.diagnosis.fixSteps.map((s) => "<li>" + s + "</li>").join("") + "</ul>";
          document.getElementById("codeOut").textContent =
            "// Patch Hint:\\n" + d.diagnosis.patchHint + "\\n\\n// <2KB Browser SDK (" + d.browserSdk2Kb.byteLength + " bytes):\\n" + d.browserSdk2Kb.snippet;
        } catch (err) {
          alert(err.message);
        } finally {
          runBtn.disabled = false;
          runBtn.textContent = "Run Deterministic Triage";
        }
      });

      document.getElementById("verifyTxBtn").addEventListener("click", async () => {
        const out = document.getElementById("txResult");
        out.textContent = "Checking EVM RPC receipt...";
        try {
          const r = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              txHash: document.getElementById("txHash").value.trim(),
              chain: document.getElementById("payChain").value,
            }),
          });
          const d = await r.json();
          if (d.verified) {
            out.innerHTML = 'Verified ' + d.amountUsd + ' ' + d.token + ' on ' + d.chainName + '. <a href="' + d.downloadUrl + '">Download Pro Kit ZIP</a>';
          } else {
            out.textContent = d.error || "Verification failed";
          }
        } catch (err) {
          out.textContent = err.message;
        }
      });
    </script>
  `;

  return layoutHtml({
    title: `${SERVICE_NAME} — Cut $80/mo Sentry Cost (2KB JS Triage)`,
    description:
      "Stop paying $29-$80/mo Sentry overages: ship a <2KB browser error collector, deterministic SHA-256 stack fingerprinting, and self-hosted Edge/Docker kit.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: jsonLd,
    bodyHtml,
  });
}

export function renderReportPage(report, preset) {
  const bodyHtml = `
    <section class="card">
      <div class="pill">Fingerprint: <span class="mono">${esc(report.fingerprint)}</span></div>
      <div class="pill">${esc(report.category)}</div>
      <h1>Error Triage Report — ${esc(report.error.name)} (${report.observabilityScore}/100 · Grade ${esc(report.grade)})</h1>
      <p class="mono">${esc(report.error.normalizedMessage)}</p>
      <p><strong>How it occurs:</strong> ${esc(report.diagnosis.howItOccurs)}</p>
      <h3>Actionable Fix Steps</h3>
      <ul>
        ${report.diagnosis.fixSteps.map((s) => `<li>${esc(s)}</li>`).join("")}
      </ul>
      <h3>Patch Hint</h3>
      <pre>${esc(report.diagnosis.patchHint)}</pre>
      <p style="margin-top:16px;"><a href="/" class="btn">Back to Triage Studio</a></p>
    </section>
  `;
  return layoutHtml({
    title: `Triage Report (${report.fingerprint}) | ${SERVICE_NAME}`,
    description: `Deterministic JS/Node triage report for ${preset}: ${report.category}.`,
    canonicalUrl: `${CANONICAL_URL}/report?preset=${encodeURIComponent(preset)}`,
    bodyHtml,
  });
}

export function renderBadgeSvg({ grade = "A", score = 90, label = "errorpulse" }) {
  const color = grade === "A" ? "#10b981" : grade === "B" ? "#38bdf8" : "#f59e0b";
  const rightText = `${grade} ${score}/100`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="176" height="20" role="img" aria-label="${esc(label)}: ${esc(rightText)}">
  <rect width="88" height="20" rx="3" fill="#0f172a"/>
  <rect x="88" width="88" height="20" rx="3" fill="${color}"/>
  <text x="44" y="14" fill="#f8fafc" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${esc(label)}</text>
  <text x="132" y="14" fill="#090d16" font-family="Verdana,sans-serif" font-weight="bold" font-size="11" text-anchor="middle">${esc(rightText)}</text>
</svg>`;
}

export function renderGuidePage(guide) {
  const faqSchema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.faqQ,
        acceptedAnswer: { "@type": "Answer", text: guide.faqA },
      },
    ],
  })}</script>`;

  const bodyHtml = `
    <article class="card">
      <div class="pill">Guide · ${esc(guide.keyword)}</div>
      <h1>${esc(guide.title)}</h1>
      <p style="color:#e2e8f0;">${esc(guide.description)}</p>
      ${guide.bodyParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      <h2>FAQ</h2>
      <p><strong>${esc(guide.faqQ)}</strong></p>
      <p>${esc(guide.faqA)}</p>
      <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">
        <a href="/" class="btn">Try ErrorPulse Studio Free</a>
        <a href="/#pro-kit" class="btn btn-ghost">Get $29 Self-Hosted Kit</a>
      </div>
    </article>
  `;
  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    extraHead: faqSchema,
    bodyHtml,
  });
}
