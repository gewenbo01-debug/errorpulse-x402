import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build2KbBrowserSnippet, computeFingerprint, normalizeMessageForFingerprint, triageErrorPayload } from "../src/errorEngine.js";
import { routeRequest } from "../src/router.js";
import { buildZipBuffer, parseMatchedStablecoinTransfer, signKitToken, verifyKitToken } from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

async function testEngine() {
  const sdk = build2KbBrowserSnippet({ endpoint: "https://error.psyverse.fun/api/triage", appName: "acme-web" });
  assert.equal(sdk.under2Kb, true, `Expected SDK < 2048 bytes, got ${sdk.byteLength}`);
  assert.ok(sdk.byteLength > 300 && sdk.byteLength < 2048);

  const m1 = normalizeMessageForFingerprint("Failed user 8f92c1ab-4410-4c9a-9f12-001122334455 at 2026-12-11T02:45:10Z");
  const m2 = normalizeMessageForFingerprint("Failed user 11111111-2222-3333-4444-555555555555 at 2026-12-11T09:00:00Z");
  assert.equal(m1, m2, "Dynamic UUIDs and timestamps must normalize identically");

  const fp1 = computeFingerprint({
    errorName: "TypeError",
    normalizedMessage: m1,
    frames: [{ fn: "sync", file: "src/sync.js", isAppFrame: true }],
  });
  const fp2 = computeFingerprint({
    errorName: "TypeError",
    normalizedMessage: m2,
    frames: [{ fn: "sync", file: "src/sync.js", isAppFrame: true }],
  });
  assert.equal(fp1, fp2);
  assert.ok(fp1.startsWith("ep_"));

  const hydration = triageErrorPayload({ preset: "nextjs-hydration" });
  assert.equal(hydration.ruleId, "HYDRATION_MISMATCH");
  assert.equal(hydration.severity, "HIGH");
  assert.ok(hydration.rootFrame.file.includes("PricingCountdown.tsx"));

  const stripe = triageErrorPayload({ preset: "stripe-webhook" });
  assert.equal(stripe.ruleId, "AUTH_WEBHOOK_SIG");
  assert.equal(stripe.error.runtime, "node");
}

function testZipAndTxVerifier() {
  const zip = buildZipBuffer();
  assert.equal(zip.readUInt32LE(0), 0x04034b50, "Valid ZIP local file header");
  const token = signKitToken({ txHash: "0x" + "a".repeat(64), chain: "base", token: "USDC", amountUsd: 29 });
  const claims = verifyKitToken(token);
  assert.equal(claims.sku, "ERRORPULSE-PRO");
  assert.equal(verifyKitToken(token + "tamper"), null);

  const fakeReceipt = {
    status: "0x1",
    transactionHash: "0x" + "b".repeat(64),
    logs: [
      {
        address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x0000000000000000000000001111111111111111111111111111111111111111",
          "0x000000000000000000000000240c74a953fc04fe8cd713c68b53e94d9b449f8c",
        ],
        data: "0x" + (29_000_000n).toString(16).padStart(64, "0"),
      },
    ],
  };
  const matched = parseMatchedStablecoinTransfer({ receipt: fakeReceipt, chainKey: "base" });
  assert.ok(matched && matched.amountUsd === 29);
}

async function testHttpAndMcp() {
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.ok(html.includes("tracker.js"));

    const headHome = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(headHome.status, 200);

    const paid402 = await fetch(`${base}/api/triage-error?preset=nextjs-hydration`);
    assert.equal(paid402.status, 402);
    assert.ok(paid402.headers.get("payment-required"));
    const body402 = await paid402.json();
    assert.equal(body402.accepts[0].amount, "5000");

    const custom = await fetch(`${base}/api/triage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        raw: "TypeError: Failed to fetch\n    at callApi (src/api.ts:12:4)",
      }),
    });
    assert.equal(custom.status, 200);
    const customJson = await custom.json();
    assert.ok(customJson.fingerprint.startsWith("ep_"));

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const mcpJson = await mcpList.json();
    assert.equal(mcpJson.result.tools.length, 4);
    assert.ok(mcpJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));
  } finally {
    server.close();
  }
}

async function testStdioCli() {
  const cliPath = path.join(ROOT_DIR, "bin/cli.mjs");
  const child = spawn(process.execPath, [cliPath, "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
  const reqLine = JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n";

  const out = await new Promise((resolve, reject) => {
    let buf = "";
    const timer = setTimeout(() => reject(new Error("stdio timeout")), 4000);
    child.stdout.on("data", (d) => {
      buf += d.toString("utf8");
      if (buf.includes("\n")) {
        clearTimeout(timer);
        resolve(buf.trim());
      }
    });
    child.stdin.write(reqLine);
  });
  child.kill();
  const parsed = JSON.parse(out);
  assert.equal(parsed.id, 9);
  assert.equal(parsed.result.tools.length, 4);
}

await testEngine();
testZipAndTxVerifier();
await testHttpAndMcp();
await testStdioCli();
console.log("ALL ERRORPULSE X402 TESTS PASSED");
