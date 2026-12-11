# ErrorPulse x402 ⚡

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-errorpulse-x402-a414c8f9/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-errorpulse-x402-a414c8f9)

> **2KB Sentry Alternative & Deterministic JS/Node Stack-Trace Triage API** — Fingerprint crashes, strip dynamic IDs, generate a `<2KB` zero-dependency browser SDK, and self-host your collector on Cloudflare Workers or Docker.

- **Live Studio:** [https://error.psyverse.fun](https://error.psyverse.fun)
- **Remote MCP (Streamable HTTP):** `https://error.psyverse.fun/mcp`
- **Paid x402 Endpoint (`$0.005` Base USDC):** `GET/POST https://error.psyverse.fun/api/triage-error`
- **All-31-Kit Bundle (`$59`):** [https://sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **Payment Portal:** [https://psyverse.fun/payment](https://psyverse.fun/payment)

## Quick Start (`npx` & Local `stdio` MCP)

```bash
# Run deterministic preset triage
npx -y github:gewenbo01-debug/errorpulse-x402 --preset nextjs-hydration

# Generate <2KB browser SDK snippet
npx -y github:gewenbo01-debug/errorpulse-x402 --snippet --app my-saas

# Connect to Claude Desktop / Cursor via local stdio MCP
npx -y github:gewenbo01-debug/errorpulse-x402 --stdio
```

## Endpoints

| Endpoint | Price | Purpose |
| :--- | :--- | :--- |
| `GET /api/sample` | Free | Deterministic Next.js hydration crash triage sample |
| `GET/POST /api/triage` | Free | Normalize custom JS/Node stack traces & compute `ep_*` fingerprint |
| `GET /api/snippet` | Free | Generate zero-dep `<2KB` `window.onerror` + `unhandledrejection` SDK |
| `GET /api/sample-kit` | Free | 2-file sample ZIP download |
| `GET/POST /api/triage-error` | `$0.005` USDC (Base) | Full root-cause triage, patch hint & SHA-256 audit receipt (x402 v1+v2) |
| `POST /api/verify-tx` | `$29` USDC/USDT | 5-chain EVM verification unlocking 7-file Self-Hosted Collector Pro Kit ZIP |
| `POST /mcp` | Free + x402 | Streamable HTTP MCP server with 4 read-only annotated tools |
