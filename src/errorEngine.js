/**
 * Deterministic JS/Node Stack-Trace Fingerprinter, Root-Cause Triage Engine & <2KB Browser SDK Generator.
 */

import crypto from "node:crypto";

export const PRESET_ERRORS = {
  "nextjs-hydration": {
    label: "Next.js Hydration Mismatch",
    runtime: "browser",
    framework: "nextjs",
    release: "web@2.14.0",
    errorName: "Error",
    message:
      "Hydration failed because the initial UI does not match what was rendered on the server (requestId=8f92c1ab-4410-4c9a-9f12-001122334455).",
    stack: `Error: Hydration failed because the initial UI does not match what was rendered on the server.
    at throwOnHydrationMismatch (webpack-internal:///./node_modules/react-dom/cjs/react-dom.development.js:12507:11)
    at tryToClaimNextHydratableInstance (webpack-internal:///./node_modules/react-dom/cjs/react-dom.development.js:12535:7)
    at PricingCountdown (src/components/PricingCountdown.tsx:28:19)
    at HeroSection (src/app/page.tsx:64:9)`,
  },
  "stripe-webhook": {
    label: "Stripe Webhook Signature & Raw Body Error",
    runtime: "node",
    framework: "express-vercel",
    release: "api@1.9.3",
    errorName: "StripeSignatureVerificationError",
    message:
      "Webhook Error: No signatures found matching the expected signature for payload. Did you pass the raw request body? evt_1Q9x2L2eZvKYlo2C991234",
    stack: `StripeSignatureVerificationError: No signatures found matching the expected signature for payload.
    at Object.verifyHeader (node_modules/stripe/cjs/Webhooks.js:194:15)
    at verifyWebhook (src/routes/billingWebhook.js:18:27)
    at routeRequest (src/router.js:84:12)`,
  },
  "fetch-cors-429": {
    label: "Browser Fetch 429 Rate Limit / CORS Failure",
    runtime: "browser",
    framework: "react-vite",
    release: "app@3.0.1",
    errorName: "TypeError",
    message:
      "Failed to fetch https://api.vendor.example/v1/completions?ts=1765421004 due to 429 Too Many Requests / missing Access-Control-Allow-Origin",
    stack: `TypeError: Failed to fetch
    at callCompletionApi (src/lib/aiClient.ts:41:21)
    at async handleGenerateClick (src/components/PromptBox.tsx:89:5)`,
  },
  "node-unhandled-rejection": {
    label: "Node.js Unhandled Promise Rejection & Null Deref",
    runtime: "node",
    framework: "node20",
    release: "worker@4.2.0",
    errorName: "TypeError",
    message:
      "Cannot read properties of undefined (reading 'customerId') for user 0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C at 2026-12-11T02:45:10Z",
    stack: `TypeError: Cannot read properties of undefined (reading 'customerId')
    at extractCustomer (src/billing/syncInvoice.mjs:52:31)
    at async processQueueItem (src/workers/invoiceQueue.mjs:119:18)
    at async Server.<anonymous> (server.js:24:7)`,
  },
};

const RULES = [
  {
    id: "HYDRATION_MISMATCH",
    match: /hydration|did not match|text content does not match|server-rendered html/i,
    severity: "HIGH",
    category: "SSR / React Hydration",
    howItOccurs:
      "Server HTML output differs from the first client render (commonly Date.now(), Math.random(), localStorage, or window.innerWidth read during render).",
    fixSteps: [
      "Move browser-only reads (Date, localStorage, window) inside useEffect or a mounted state flag.",
      "Wrap non-deterministic timestamps or locale formatting with suppressHydrationWarning only for leaf text nodes.",
      "Verify invalid HTML nesting (e.g. <p> inside <p>, <a> inside <a>) is absent.",
    ],
    patchHint:
      "const [mounted, setMounted] = useState(false); useEffect(() => setMounted(true), []); if (!mounted) return null;",
  },
  {
    id: "AUTH_WEBHOOK_SIG",
    match: /signature|hmac|webhook|stripe-signature|raw body|invalid token|jwt expired/i,
    severity: "HIGH",
    category: "Webhook / Signature Verification",
    howItOccurs:
      "Middleware parsed JSON before HMAC verification, altering whitespace/key order, or a stale webhook secret/JWT key was used.",
    fixSteps: [
      "Read raw Buffer/text bytes before calling JSON.parse on webhook routes.",
      "Confirm process.env.WEBHOOK_SECRET matches the live dashboard environment (test vs prod).",
      "Return HTTP 400 immediately on signature mismatch without side effects.",
    ],
    patchHint:
      "const raw = Buffer.concat(chunks); const event = stripe.webhooks.constructEvent(raw, sig, secret);",
  },
  {
    id: "RATE_LIMIT_429",
    match: /\b429\b|too many requests|rate.?limit|quota exceeded|retry-after/i,
    severity: "HIGH",
    category: "Upstream Rate Limit / Quota",
    howItOccurs:
      "Burst requests exceeded an upstream API RPM/TPM cap without exponential backoff, jitter, or circuit breaking.",
    fixSteps: [
      "Honor the upstream Retry-After header and cap retries at 2-3 attempts with exponential jitter.",
      "Add response caching or request coalescing for duplicate keys.",
      "Install a circuit breaker to fast-fail or switch fallback providers on consecutive 429s.",
    ],
    patchHint:
      "if (res.status === 429) { const wait = Number(res.headers.get('retry-after') || 2) * 1000; await sleep(wait); }",
  },
  {
    id: "CORS_BLOCKED",
    match: /cors|access-control-allow-origin|preflight|blocked by cors/i,
    severity: "HIGH",
    category: "CORS / Browser Security Policy",
    howItOccurs:
      "Browser blocked a cross-origin XHR/fetch because the server omitted Access-Control-Allow-Origin or failed OPTIONS preflight.",
    fixSteps: [
      "Handle HTTP OPTIONS preflight with status 204 and explicit Access-Control-Allow-Headers.",
      "Include Access-Control-Allow-Origin on error responses (4xx/5xx), not just 200 responses.",
      "Proxy third-party secret-key API calls through a same-origin /api/* route.",
    ],
    patchHint:
      "if (req.method === 'OPTIONS') return res.writeHead(204, { 'Access-Control-Allow-Origin': '*' }).end();",
  },
  {
    id: "NULL_DEREF_TYPEERROR",
    match: /cannot read propert|cannot destructure|undefined is not an object|null is not an object|is not a function/i,
    severity: "HIGH",
    category: "Null / Undefined Dereference",
    howItOccurs:
      "Code accessed a nested property or called a method on an unvalidated API/DB payload that returned undefined or null.",
    fixSteps: [
      "Use optional chaining (?.) and nullish coalescing (??) at all external payload boundaries.",
      "Validate API inputs and upstream JSON shapes with schema assertions before dereferencing.",
      "Add a deterministic unit test reproducing the missing nested field.",
    ],
    patchHint:
      "const customerId = payload?.customer?.id ?? null; if (!customerId) return { ok: false, error: 'missing_customer' };",
  },
  {
    id: "UNHANDLED_REJECTION",
    match: /unhandled.?rejection|unhandledpromiserejection|econnreset|etimedout|socket hang up|aborted/i,
    severity: "HIGH",
    category: "Async Rejection / Network Timeout",
    howItOccurs:
      "An async fetch or DB promise rejected without a try/catch handler or AbortSignal timeout, crashing the worker or dropping the request.",
    fixSteps: [
      "Attach AbortSignal.timeout(8000) to every outbound fetch call.",
      "Wrap top-level async workers with try/catch and register process.on('unhandledRejection').",
      "Return structured fallback or HTTP 502 instead of hanging the event loop.",
    ],
    patchHint:
      "const res = await fetch(url, { signal: AbortSignal.timeout(8000) });",
  },
  {
    id: "SYNTAX_JSON_PARSE",
    match: /unexpected token .* in json|json\.parse|is not valid json|unexpected end of json/i,
    severity: "MEDIUM",
    category: "Malformed JSON / HTML Error Body",
    howItOccurs:
      "Client called response.json() on an empty 204/502 response or an upstream HTML error page (e.g. Cloudflare/Vercel 500).",
    fixSteps: [
      "Read response.text() first and inspect response.ok + Content-Type before JSON.parse.",
      "Guard empty request bodies in API route handlers before parsing.",
    ],
    patchHint:
      "const text = await res.text(); const data = text ? JSON.parse(text) : {};",
  },
  {
    id: "MEMORY_OR_RECURSION",
    match: /maximum call stack|out of memory|heap out of memory|allocation failed/i,
    severity: "HIGH",
    category: "Infinite Recursion / Memory Exhaustion",
    howItOccurs:
      "Unbounded recursion, circular JSON serialization, or buffering large binary streams in memory exhausted V8 heap or call stack.",
    fixSteps: [
      "Add a maxDepth / visited Set guard on recursive object walkers.",
      "Stream large payloads or cap request body sizes early.",
    ],
    patchHint: "if (depth > 32) throw new RangeError('Max recursion depth exceeded');",
  },
];

export function normalizeMessageForFingerprint(message) {
  return String(message || "")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<UUID>")
    .replace(/0x[0-9a-f]{6,}/gi, "<HEX>")
    .replace(/\b(?:evt|req|cus|sub|pi|cs)_[A-Za-z0-9]{6,}\b/g, "<ID>")
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/g, "<ISO_TIME>")
    .replace(/https?:\/\/[^\s)]+/g, (u) => u.split("?")[0] + (u.includes("?") ? "?<QS>" : ""))
    .replace(/\b\d{4,}\b/g, "<NUM>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
}

export function parseStackFrames(stackText = "") {
  const lines = String(stackText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const frames = [];
  for (const line of lines) {
    // V8: at fnName (file:line:col) OR at file:line:col
    let m = line.match(/^at\s+(?:async\s+)?([^\s(]+)\s+\((.+):(\d+):(\d+)\)$/);
    if (m) {
      const file = m[2].replace(/^webpack-internal:\/\/\/\.\//, "");
      frames.push({
        fn: m[1],
        file,
        line: Number(m[3]),
        col: Number(m[4]),
        isAppFrame: !/node_modules|node:internal/.test(file),
        raw: line,
      });
      continue;
    }
    m = line.match(/^at\s+(?:async\s+)?(.+):(\d+):(\d+)$/);
    if (m) {
      const file = m[1].replace(/^webpack-internal:\/\/\/\.\//, "");
      frames.push({
        fn: "<anonymous>",
        file,
        line: Number(m[2]),
        col: Number(m[3]),
        isAppFrame: !/node_modules|node:internal/.test(file),
        raw: line,
      });
      continue;
    }
    // Firefox / Safari: fn@https://.../file.js:12:34
    m = line.match(/^([^@]*)@(.+):(\d+):(\d+)$/);
    if (m) {
      const file = m[2];
      frames.push({
        fn: m[1] || "<anonymous>",
        file,
        line: Number(m[3]),
        col: Number(m[4]),
        isAppFrame: !/node_modules/.test(file),
        raw: line,
      });
    }
  }
  return frames;
}

export function computeFingerprint({ errorName, normalizedMessage, frames }) {
  const appFrames = frames.filter((f) => f.isAppFrame).slice(0, 3);
  const keyFrames = (appFrames.length ? appFrames : frames.slice(0, 3))
    .map((f) => `${f.fn}@${f.file}`)
    .join("|");
  const basis = `${errorName || "Error"}::${normalizedMessage}::${keyFrames}`;
  const hash = crypto.createHash("sha256").update(basis).digest("hex").slice(0, 16);
  return `ep_${hash}`;
}

export function build2KbBrowserSnippet({
  endpoint = "https://error.psyverse.fun/api/triage",
  appName = "my-web-app",
  release = "1.0.0",
  sampleRate = 1,
  redactKeys = ["token", "password", "secret"],
} = {}) {
  const cleanEndpoint = String(endpoint || "https://error.psyverse.fun/api/triage").trim();
  const cleanApp = String(appName || "my-web-app").replace(/["'\\]/g, "");
  const cleanRel = String(release || "1.0.0").replace(/["'\\]/g, "");
  const rate = Math.min(1, Math.max(0.01, Number(sampleRate) || 1));
  const redactRe = redactKeys
    .map((k) => String(k).replace(/[^a-zA-Z0-9_-]/g, ""))
    .filter(Boolean)
    .join("|") || "token|password";

  // Strictly < 2048 bytes minified zero-dependency browser collector
  const code = `(()=>{if(window.__epInit)return;window.__epInit=1;var E=${JSON.stringify(
    cleanEndpoint
  )},A=${JSON.stringify(cleanApp)},R=${JSON.stringify(
    cleanRel
  )},S=${rate},seen=new Set(),rx=new RegExp(${JSON.stringify(
    `(${redactRe})=[^&\\s]+`
  )},"gi");function send(n,m,s){if(Math.random()>S)return;m=String(m||"").replace(rx,"$1=[REDACTED]").slice(0,400);var k=n+":"+m.slice(0,80);if(seen.has(k))return;seen.add(k);setTimeout(()=>seen.delete(k),6e4);var b=JSON.stringify({app:A,release:R,errorName:n,message:m,stack:String(s||"").slice(0,1800),url:location.pathname});if(navigator.sendBeacon){navigator.sendBeacon(E,new Blob([b],{type:"application/json"}))}else{fetch(E,{method:"POST",headers:{"content-type":"application/json"},body:b,keepalive:1}).catch(()=>{})}}window.addEventListener("error",e=>{var x=e.error;send(x&&x.name||"Error",x&&x.message||e.message,x&&x.stack||e.filename+":"+e.lineno+":"+e.colno)});window.addEventListener("unhandledrejection",e=>{var r=e.reason,x=r instanceof Error;send(x?r.name:"UnhandledRejection",x?r.message:String(r),x?r.stack:"")})})();`;

  const byteLength = Buffer.byteLength(code, "utf8");
  return {
    code,
    byteLength,
    under2Kb: byteLength < 2048,
    gzipEstimatedBytes: Math.round(byteLength * 0.56),
    scriptTag: `<script>${code}</script>`,
  };
}

export function triageErrorPayload(input = {}) {
  const presetKey = input.preset ? String(input.preset).trim() : "";
  const preset = presetKey && PRESET_ERRORS[presetKey] ? PRESET_ERRORS[presetKey] : null;

  const rawText = String(input.raw || "").trim();
  let errorName = String(input.errorName || preset?.errorName || "").trim();
  let message = String(input.message || preset?.message || "").trim();
  let stack = String(input.stack || preset?.stack || "").trim();

  if (rawText && !message && !stack) {
    const firstLine = rawText.split(/\r?\n/)[0] || rawText;
    const colonIdx = firstLine.indexOf(":");
    if (colonIdx > 0 && colonIdx < 48) {
      errorName = errorName || firstLine.slice(0, colonIdx).trim();
      message = firstLine.slice(colonIdx + 1).trim();
    } else {
      errorName = errorName || "Error";
      message = firstLine;
    }
    stack = rawText;
  }

  if (!message && !stack) {
    throw new Error("Provide error message, stack trace, raw log, or a valid preset.");
  }

  errorName = errorName || "Error";
  const runtime = String(input.runtime || preset?.runtime || (stack.includes("node_modules") && !stack.includes("webpack") ? "node" : "browser"));
  const release = String(input.release || preset?.release || "app@1.0.0");
  const normalizedMessage = normalizeMessageForFingerprint(message || stack.split(/\r?\n/)[0]);
  const frames = parseStackFrames(stack);
  const fingerprint = computeFingerprint({ errorName, normalizedMessage, frames });

  const combined = `${errorName}\n${message}\n${stack}`;
  const matchedRule = RULES.find((r) => r.match.test(combined)) || {
    id: "GENERIC_RUNTIME",
    severity: "MEDIUM",
    category: "Uncaught Runtime Exception",
    howItOccurs:
      "An unhandled runtime exception propagated to the top-level error boundary without local recovery.",
    fixSteps: [
      "Inspect the top non-vendor app frame and validate all inputs entering that function.",
      "Wrap external I/O with explicit error boundaries and structured logging.",
    ],
    patchHint: "// Guard inputs at top app frame before executing side effects.",
  };

  const appFrames = frames.filter((f) => f.isAppFrame);
  const topAppFrame = appFrames[0] || frames[0] || null;

  let observabilityScore = 100;
  const gaps = [];
  if (frames.length === 0) {
    observabilityScore -= 30;
    gaps.push("Missing stack frames — attach Error.stack or enable source maps.");
  }
  if (appFrames.length === 0 && frames.length > 0) {
    observabilityScore -= 15;
    gaps.push("Only vendor/minified frames detected — upload or preserve app frame names.");
  }
  if (!input.release && !preset?.release) {
    observabilityScore -= 10;
    gaps.push("Release tag omitted — include git SHA or semver for regression bisection.");
  }
  if (matchedRule.severity === "HIGH") {
    observabilityScore -= 10;
  }
  observabilityScore = Math.max(25, Math.min(100, observabilityScore));
  const grade =
    observabilityScore >= 90 ? "A" : observabilityScore >= 75 ? "B" : observabilityScore >= 60 ? "C" : "D";

  const snippet = build2KbBrowserSnippet({
    appName: String(input.appName || "my-web-app"),
    release,
  });

  const auditReceipt = crypto
    .createHash("sha256")
    .update(JSON.stringify({ fingerprint, ruleId: matchedRule.id, normalizedMessage, release }))
    .digest("hex");

  return {
    ok: true,
    fingerprint,
    ruleId: matchedRule.id,
    category: matchedRule.category,
    severity: matchedRule.severity,
    verdict: matchedRule.severity === "HIGH" ? "FIX_NOW" : "INVESTIGATE",
    observabilityScore,
    grade,
    error: {
      name: errorName,
      message,
      normalizedMessage,
      runtime,
      release,
    },
    rootFrame: topAppFrame,
    frameStats: {
      totalFrames: frames.length,
      appFrames: appFrames.length,
      vendorFrames: frames.length - appFrames.length,
    },
    frames: frames.slice(0, 10),
    diagnosis: {
      howItOccurs: matchedRule.howItOccurs,
      fixSteps: matchedRule.fixSteps,
      patchHint: matchedRule.patchHint,
      observabilityGaps: gaps,
    },
    slackWebhookPayload: {
      text: `[${matchedRule.severity}] ${errorName} (${fingerprint}) in ${release}`,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*${matchedRule.category}* • \`${fingerprint}\`\n>${normalizedMessage}\n*Root frame:* \`${
              topAppFrame ? `${topAppFrame.fn} (${topAppFrame.file}:${topAppFrame.line})` : "n/a"
            }\``,
          },
        },
      ],
    },
    browserSdk2Kb: {
      byteLength: snippet.byteLength,
      under2Kb: snippet.under2Kb,
      snippet: snippet.code,
    },
    auditReceipt,
    auditedAt: new Date().toISOString(),
  };
}
