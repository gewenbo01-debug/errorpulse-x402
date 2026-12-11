/**
 * Production Self-Hosted Error Collector Pro Kit files ($29 ZIP) + Free 2-File Sample Kit.
 */

import { build2KbBrowserSnippet } from "./errorEngine.js";

export function buildSampleKitFiles() {
  const sdk = build2KbBrowserSnippet({
    endpoint: "https://your-collector.example.com/api/ingest",
    appName: "my-saas-web",
    release: "1.0.0",
  });
  return [
    {
      name: "2kb-browser-sdk.min.js",
      content: `${sdk.code}\n`,
    },
    {
      name: "README-SAMPLE.md",
      content: `# ErrorPulse Free Sample SDK (${sdk.byteLength} bytes)\n\nDrop \`2kb-browser-sdk.min.js\` into your HTML \`<head>\` or Next.js root layout.\nFor the full 7-file Self-Hosted Edge/Docker Collector Kit (Cloudflare Worker, Vercel API, Node uncaught hooks, SQLite/Postgres schema & Slack alerting), unlock at https://error.psyverse.fun ($29 USDC/USDT/PayPal or included in the Sovereign AI Bundle).\n`,
    },
  ];
}

export function buildProKitFiles() {
  const sdk = build2KbBrowserSnippet({
    endpoint: "/api/errors",
    appName: "production-app",
    release: "1.0.0",
  });

  return [
    {
      name: "README.md",
      content: `# ErrorPulse Self-Hosted Sentry Alternative Kit v1.0\n\nZero-bloat (<2KB browser SDK) error ingestion, deterministic SHA-256 stack fingerprinting, 60-second alert dedup, and Slack webhook routing.\n\n## Included Files\n1. \`2kb-browser-sdk.min.js\` (${sdk.byteLength} bytes) — Zero-dependency browser window.onerror + unhandledrejection collector.\n2. \`fingerprint.mjs\` — Shared noise-stripping stack-trace normalizer & SHA-256 fingerprint generator.\n3. \`cloudflare-worker-collector.js\` — Edge ingest Worker with KV 60s dedup & Slack webhook alerts ($0/mo free tier).\n4. \`vercel-api-ingest.mjs\` — Drop-in Next.js / Vercel serverless /api/errors handler.\n5. \`node-uncaught-hook.mjs\` — Node.js 20+ uncaughtException & unhandledRejection reporter.\n6. \`schema.sql\` — Postgres / SQLite / D1 error events & issue groups schema.\n7. \`docker-compose.yml\` — Self-hosted single-container Node collector setup.\n`,
    },
    {
      name: "2kb-browser-sdk.min.js",
      content: `${sdk.code}\n`,
    },
    {
      name: "fingerprint.mjs",
      content: `import crypto from "node:crypto";

export function normalizeMessage(msg) {
  return String(msg || "")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<UUID>")
    .replace(/0x[0-9a-f]{6,}/gi, "<HEX>")
    .replace(/\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?Z?/g, "<ISO_TIME>")
    .replace(/\\b\\d{4,}\\b/g, "<NUM>")
    .replace(/\\s+/g, " ")
    .trim();
}

export function computeErrorFingerprint({ errorName = "Error", message = "", stack = "" }) {
  const norm = normalizeMessage(message);
  const topLines = String(stack)
    .split(/\\r?\\n/)
    .map((l) => l.trim())
    .filter((l) => l.startsWith("at ") && !l.includes("node_modules"))
    .slice(0, 3)
    .map((l) => l.replace(/:\\d+:\\d+\\)?$/, ""))
    .join("|");
  return "ep_" + crypto.createHash("sha256").update(\`\${errorName}::\${norm}::\${topLines}\`).digest("hex").slice(0, 16);
}
`,
    },
    {
      name: "cloudflare-worker-collector.js",
      content: `export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type" } });
    }
    if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const payload = await req.json().catch(() => null);
    if (!payload || !payload.message) return Response.json({ error: "Invalid payload" }, { status: 400 });

    const key = \`fp:\${payload.errorName || "Error"}:\${String(payload.message).slice(0, 80)}\`;
    const recent = env.DEDUP_KV ? await env.DEDUP_KV.get(key) : null;
    if (!recent && env.SLACK_WEBHOOK_URL) {
      if (env.DEDUP_KV) await env.DEDUP_KV.put(key, "1", { expirationTtl: 60 });
      await fetch(env.SLACK_WEBHOOK_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: \`[\${payload.app || "app"} \${payload.release || ""}] \${payload.errorName}: \${payload.message}\`
        })
      });
    }
    return Response.json({ ok: true, deduped: Boolean(recent) }, { headers: { "Access-Control-Allow-Origin": "*" } });
  }
};
`,
    },
    {
      name: "vercel-api-ingest.mjs",
      content: `import { computeErrorFingerprint } from "./fingerprint.mjs";

const recentFingerprints = new Map();

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST required" });

  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  const fingerprint = computeErrorFingerprint(body);
  const now = Date.now();
  const prev = recentFingerprints.get(fingerprint) || 0;
  const shouldAlert = now - prev > 60_000;
  if (shouldAlert) {
    recentFingerprints.set(fingerprint, now);
    if (process.env.SLACK_WEBHOOK_URL) {
      await fetch(process.env.SLACK_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: \`[\${fingerprint}] \${body.errorName || "Error"}: \${body.message}\` }),
      }).catch(() => {});
    }
  }
  return res.status(200).json({ ok: true, fingerprint, alerted: shouldAlert });
}
`,
    },
    {
      name: "node-uncaught-hook.mjs",
      content: `export function installNodeErrorHooks({ ingestUrl, app = "node-worker", release = "1.0.0" }) {
  async function report(kind, err) {
    const payload = {
      app,
      release,
      errorName: err?.name || kind,
      message: err?.message || String(err),
      stack: err?.stack || "",
    };
    await fetch(ingestUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    }).catch(() => {});
  }
  process.on("unhandledRejection", (reason) => report("UnhandledRejection", reason));
  process.on("uncaughtException", async (err) => {
    await report("UncaughtException", err);
    process.exitCode = 1;
  });
}
`,
    },
    {
      name: "schema.sql",
      content: `CREATE TABLE IF NOT EXISTS error_groups (
  fingerprint TEXT PRIMARY KEY,
  error_name TEXT NOT NULL,
  normalized_message TEXT NOT NULL,
  severity TEXT DEFAULT 'MEDIUM',
  first_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  event_count INTEGER DEFAULT 1,
  status TEXT DEFAULT 'open'
);

CREATE TABLE IF NOT EXISTS error_events (
  id TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL REFERENCES error_groups(fingerprint),
  app_name TEXT NOT NULL,
  release_tag TEXT,
  route_path TEXT,
  stack_trace TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`,
    },
    {
      name: "docker-compose.yml",
      content: `services:
  errorpulse-collector:
    image: node:20-alpine
    working_dir: /app
    volumes:
      - ./:/app:ro
    command: ["node", "-e", "import('node:http').then(h=>h.createServer(async(q,s)=>{if(q.url==='/health'){s.end('ok');return}const b=[];for await(const c of q)b.push(c);console.log(Buffer.concat(b).toString());s.end('{\"ok\":true}')}).listen(8080))"]
    ports:
      - "8080:8080"
    environment:
      - SLACK_WEBHOOK_URL=\${SLACK_WEBHOOK_URL:-}
    restart: unless-stopped
`,
    },
  ];
}
