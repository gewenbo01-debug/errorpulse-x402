/**
 * Machine-readable discovery documents for ErrorPulse x402.
 */

import { ERROR_GUIDES, PAY_TO_ADDRESS, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";

export function buildX402Discovery(baseUrl) {
  return {
    version: 2,
    service: SERVICE_ID,
    name: SERVICE_NAME,
    network: "eip155:8453",
    payTo: PAY_TO_ADDRESS,
    resources: [`${baseUrl}/api/triage-error`],
    endpoints: [
      {
        path: "/api/triage-error",
        method: "GET",
        priceUsd: "0.005",
        amountAtomic: PRICING.triageErrorAtomic,
        description:
          "Deterministic JS/Node stack-trace fingerprinting, root-cause diagnosis, code patch hint, Slack alert payload & <2KB browser SDK generator.",
      },
    ],
    freeEndpoints: [
      "/api/health",
      "/api/sample",
      "/api/sample-kit",
      "/api/triage",
      "/api/snippet",
      "/api/kit-manifest",
      "/mcp",
    ],
  };
}

export function buildOpenApiSpec(baseUrl) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "2KB Sentry Alternative & Deterministic JS/Node Stack-Trace Triage API (Fingerprint, Root-Cause Fix Hints, Self-Hosted Collector Kit).",
      "x-guidance":
        "Use FREE GET /api/sample or POST /api/triage or GET /api/snippet for instant fingerprinting & <2KB browser SDK generation. Use PAID GET/POST /api/triage-error ($0.005 Base USDC via x402) for agent-ready full root-cause triage & remediation receipts.",
      contact: {
        name: "GeWenbo (gewenbo.eth)",
        url: "https://psyverse.fun/payment",
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { operationId: "healthCheck", summary: "Service health", security: [], responses: { 200: { description: "OK" } } },
      },
      "/api/sample": {
        get: {
          operationId: "sampleErrorTriage",
          summary: "Free deterministic sample JS/Node error triage report",
          security: [],
          responses: { 200: { description: "Sample error triage report" } },
        },
      },
      "/api/triage": {
        get: {
          operationId: "triagePresetGet",
          summary: "Free deterministic preset stack-trace fingerprinter",
          security: [],
          parameters: [{ name: "preset", in: "query", required: false, schema: { type: "string" } }],
          responses: { 200: { description: "Triage result" } },
        },
        post: {
          operationId: "triageCustomError",
          summary: "Free stack-trace fingerprinter & <2KB SDK builder for custom JS/Node errors",
          security: [],
          responses: { 200: { description: "Triage result" } },
        },
      },
      "/api/snippet": {
        get: {
          operationId: "generate2KbSnippet",
          summary: "Generate a <2KB zero-dependency window.onerror + unhandledrejection browser SDK",
          security: [],
          parameters: [
            { name: "endpoint", in: "query", required: false, schema: { type: "string" } },
            { name: "appName", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: { 200: { description: "Minified <2KB snippet with exact byte count" } },
        },
      },
      "/api/triage-error": {
        get: {
          operationId: "triageErrorPaid",
          summary: "Full deterministic JS/Node stack-trace root-cause triage & patch hint ($0.005 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.005", currency: "USD" },
          },
          parameters: [
            { name: "preset", in: "query", required: false, schema: { type: "string" } },
            { name: "message", in: "query", required: false, schema: { type: "string" } },
            { name: "stack", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            200: { description: "Full root-cause diagnosis, fingerprint, patch hint, Slack payload, and SHA-256 receipt" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/verify-tx": {
        post: {
          operationId: "verifyProKitOrder",
          summary: "Verify 5-chain USDC/USDT txHash ($29+) and issue Self-Hosted Collector Kit ZIP download token",
          security: [],
          responses: { 200: { description: "Kit token issued" } },
        },
      },
    },
  };
}

export function buildMcpDiscovery(baseUrl) {
  return {
    mcpVersion: "2024-11-05",
    name: SERVICE_NAME,
    serverId: SERVICE_ID,
    version: SERVICE_VERSION,
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    openapi: `${baseUrl}/openapi.json`,
    x402: `${baseUrl}/.well-known/x402.json`,
    tools: [
      "triage_js_error_free_sample",
      "fingerprint_js_stack",
      "generate_2kb_error_sdk",
      "triage_js_error_paid",
    ],
  };
}

export function buildLlmsTxt(baseUrl) {
  return `# ${SERVICE_NAME}
> 2KB Sentry Alternative & Deterministic JS/Node Stack-Trace Triage API (Fingerprint, Root-Cause Fix Hints, Self-Hosted Collector Kit, Remote MCP & x402).

## Live URLs
- Studio UI: ${baseUrl}/
- Remote MCP (Streamable HTTP): ${baseUrl}/mcp
- x402 Discovery: ${baseUrl}/.well-known/x402.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- Free Sample Triage: ${baseUrl}/api/sample?preset=nextjs-hydration
- Free <2KB Browser SDK: ${baseUrl}/api/snippet?appName=my-saas
- Paid x402 Triage ($0.005 Base USDC): ${baseUrl}/api/triage-error?preset=nextjs-hydration
- $29 Self-Hosted Collector Pro Kit Manifest: ${baseUrl}/api/kit-manifest
- CLI / stdio MCP: npx -y github:gewenbo01-debug/errorpulse-x402 --stdio
- Payment Portal: https://psyverse.fun/payment

## Guides
${ERROR_GUIDES.map((g) => `- ${g.title}: ${baseUrl}/guides/${g.slug}`).join("\n")}
`;
}

export function buildSitemapXml(baseUrl) {
  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/report?preset=nextjs-hydration`,
    ...ERROR_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}
</urlset>`;
}

export function buildRobotsTxt(baseUrl) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
}
