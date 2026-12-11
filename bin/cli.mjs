#!/usr/bin/env node
/**
 * Local stdio MCP server & zero-dependency CLI for ErrorPulse x402.
 */
import fs from "node:fs";
import readline from "node:readline";
import { build2KbBrowserSnippet, triageErrorPayload } from "../src/errorEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

const DEFAULT_BASE_URL = "https://error.psyverse.fun";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let body;
    try {
      body = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n"
      );
      return;
    }
    if (body && typeof body.method === "string" && body.method.startsWith("notifications/") && body.id === undefined) {
      return;
    }
    const out = await handleMcpRequest({ body, headers: {}, baseUrl: DEFAULT_BASE_URL });
    if (body && body.id !== undefined) {
      process.stdout.write(JSON.stringify(out.body) + "\n");
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio") || (args.length === 0 && !process.stdin.isTTY)) {
    runStdioMcp();
    return;
  }

  if (args.includes("--preset")) {
    const preset = args[args.indexOf("--preset") + 1] || "nextjs-hydration";
    console.log(JSON.stringify(triageErrorPayload({ preset }), null, 2));
    return;
  }

  if (args.includes("--triage")) {
    const target = args[args.indexOf("--triage") + 1];
    if (!target) {
      console.error("Usage: errorpulse-x402 --triage <logfile-or-message>");
      process.exit(1);
    }
    const raw = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : target;
    console.log(JSON.stringify(triageErrorPayload({ raw }), null, 2));
    return;
  }

  if (args.includes("--snippet")) {
    const appIdx = args.indexOf("--app");
    const epIdx = args.indexOf("--endpoint");
    const out = build2KbBrowserSnippet({
      appName: appIdx >= 0 ? args[appIdx + 1] : "my-saas-web",
      endpoint: epIdx >= 0 ? args[epIdx + 1] : "https://error.psyverse.fun/api/triage",
    });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  console.log(
    `ErrorPulse x402 CLI (2KB Sentry Alternative & Stack-Trace Triage)\n` +
      `Usage:\n` +
      `  npx -y github:gewenbo01-debug/errorpulse-x402 --stdio\n` +
      `  npx -y github:gewenbo01-debug/errorpulse-x402 --preset nextjs-hydration\n` +
      `  npx -y github:gewenbo01-debug/errorpulse-x402 --triage error.log\n` +
      `  npx -y github:gewenbo01-debug/errorpulse-x402 --snippet --app my-saas\n` +
      `Live Studio: ${DEFAULT_BASE_URL}\n`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
