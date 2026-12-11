/**
 * Streamable HTTP & stdio MCP Server for ErrorPulse x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  PRESET_ERRORS,
  build2KbBrowserSnippet,
  triageErrorPayload,
} from "./errorEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "triage_js_error_free_sample",
    description:
      "Run a free deterministic stack-trace fingerprint and root-cause triage on a built-in JS/Node preset (nextjs-hydration, stripe-webhook, fetch-cors-429, node-unhandled-rejection).",
    annotations: {
      title: "Free Preset JS/Node Error Triage",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        preset: {
          type: "string",
          enum: Object.keys(PRESET_ERRORS),
          description: "Built-in real-world JS/Node error preset",
        },
        appName: { type: "string", maxLength: 80, description: "Optional app name" },
      },
      required: ["preset"],
    },
  },
  {
    name: "fingerprint_js_stack",
    description:
      "Normalize a custom JavaScript/TypeScript/Node.js error message and stack trace, compute a stable ep_* SHA-256 fingerprint, extract the root app frame, and classify common failure patterns.",
    annotations: {
      title: "Fingerprint & Classify Custom JS/Node Stack Trace",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        errorName: { type: "string", maxLength: 80, description: "Error class name (e.g. TypeError)" },
        message: { type: "string", maxLength: 4000, description: "Error message text" },
        stack: { type: "string", maxLength: 20000, description: "Full stack trace lines" },
        release: { type: "string", maxLength: 80, description: "Optional release tag" },
      },
      required: ["message"],
    },
  },
  {
    name: "generate_2kb_error_sdk",
    description:
      "Generate a zero-dependency <2KB minified browser error snippet (window.onerror + unhandledrejection + PII redaction + 60s dedup) with exact UTF-8 byte count.",
    annotations: {
      title: "Generate <2KB Zero-Dep Browser Error SDK",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        endpoint: { type: "string", maxLength: 300, description: "Ingest webhook URL" },
        appName: { type: "string", maxLength: 80, description: "Application slug" },
        release: { type: "string", maxLength: 80, description: "Release version tag" },
        sampleRate: { type: "number", minimum: 0.01, maximum: 1, description: "Sampling rate 0.01..1" },
      },
    },
  },
  {
    name: "triage_js_error_paid",
    description:
      "Full deterministic JS/Node error triage report with SHA-256 audit receipt, patch snippet, Slack alert block, and 2KB collector config ($0.005 Base USDC via x402).",
    annotations: {
      title: "Paid Full JS/Node Error Triage & Receipt (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        preset: { type: "string", maxLength: 60, description: "Preset key or omit when providing message/stack" },
        errorName: { type: "string", maxLength: 80, description: "Error class name" },
        message: { type: "string", maxLength: 4000, description: "Error message" },
        stack: { type: "string", maxLength: 20000, description: "Raw stack trace" },
        release: { type: "string", maxLength: 80, description: "Release tag" },
      },
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "notifications/initialized" || method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === "triage_js_error_free_sample" || toolName === "fingerprint_js_stack") {
      try {
        const result = triageErrorPayload({
          preset: args.preset || "",
          errorName: args.errorName || "",
          message: args.message || "",
          stack: args.stack || "",
          appName: args.appName || "my-web-app",
          release: args.release || "",
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            structuredContent: result,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: err.message }],
          }),
        };
      }
    }

    if (toolName === "generate_2kb_error_sdk") {
      const snippet = build2KbBrowserSnippet({
        endpoint: args.endpoint,
        appName: args.appName,
        release: args.release,
        sampleRate: args.sampleRate,
      });
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(snippet, null, 2) }],
          structuredContent: snippet,
        }),
      };
    }

    if (toolName === "triage_js_error_paid") {
      const resourceUrl = `${baseUrl}/api/triage-error`;
      const description = "Full deterministic JS/Node stack-trace triage, patch hint & SHA-256 receipt ($0.005 Base USDC)";
      let paymentPayload = null;
      try {
        paymentPayload = extractPaymentHeader(headers, params._meta);
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: `Malformed payment payload: ${err.message}` }],
          }),
        };
      }

      if (!paymentPayload) {
        const x402Body = buildPaymentRequiredBody({
          amountAtomic: PRICING.triageErrorAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: JSON.stringify(x402Body, null, 2) }],
            structuredContent: x402Body,
          }),
        };
      }

      const settled = await verifyAndSettleX402({
        paymentPayload,
        amountAtomic: PRICING.triageErrorAtomic,
        resourceUrl,
        description,
        preVerifyFn: () =>
          triageErrorPayload({
            preset: args.preset || (!args.message && !args.stack ? "nextjs-hydration" : ""),
            errorName: args.errorName || "",
            message: args.message || "",
            stack: args.stack || "",
            release: args.release || "",
          }),
      });

      if (!settled.ok) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: settled.reason }],
          }),
        };
      }

      const finalResult = {
        ...settled.preResult,
        x402Settlement: {
          paidUsd: "0.005",
          payer: settled.payer,
          transaction: settled.settlement?.transaction || null,
        },
      };
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(finalResult, null, 2) }],
          structuredContent: finalResult,
        }),
      };
    }

    return { status: 200, body: jsonRpcError(id, -32601, `Unknown tool: ${toolName}`) };
  }

  return { status: 200, body: jsonRpcError(id, -32601, `Method not found: ${method}`) };
}
