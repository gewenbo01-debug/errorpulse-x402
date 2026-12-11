/**
 * Core configuration for ErrorPulse x402.
 */

export const SERVICE_ID = "errorpulse-x402";
export const SERVICE_NAME = "ErrorPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://error.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/errorpulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/errorpulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/errorpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL =
  process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/29";

export const LICENSE_SIGNING_SECRET =
  process.env.ERRORPULSE_LICENSE_SECRET || "errorpulse-x402-collector-secret-2026";

export const PRICING = {
  triageErrorAtomic: "5000", // $0.005 USDC on Base
  proKitUsd: 29,
  proKitAtomic: 29_000_000,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const ERROR_GUIDES = [
  {
    slug: "sentry-alternative-nextjs",
    title: "Lightweight Sentry Alternative for Next.js & Vercel Under 2KB",
    description:
      "Replace 80KB error SDKs and $29+/month event overages with a deterministic <2KB browser snippet and self-hosted collector.",
    keyword: "sentry alternative nextjs",
    faqQ: "Why switch from heavy error SDKs to a 2KB collector in Next.js?",
    faqA: "Heavy browser bundles add 60-90KB of JS parse time and charge per-seat plus event overages. A <2KB window.onerror + unhandledrejection snippet captures real crashes with near-zero Core Web Vitals cost.",
    bodyParagraphs: [
      "Most indie Next.js apps only need crash stack traces, deterministic grouping fingerprints, and Slack alerts—not 80KB of session replay instrumentation and surprise $80 billing spikes.",
      "ErrorPulse x402 generates a zero-dependency <2KB browser snippet and pairs it with an instant stack-trace fingerprinter plus self-hosted Cloudflare Worker / Docker ingest kit.",
    ],
  },
  {
    slug: "2kb-window-onerror-snippet",
    title: "How to Build a <2KB window.onerror & UnhandledRejection Reporter",
    description:
      "Capture uncaught browser exceptions, Promise rejections, and deduplicated fingerprints with navigator.sendBeacon and PII redaction.",
    keyword: "2kb javascript error reporter",
    faqQ: "Does a lightweight window.onerror snippet catch async Promise errors?",
    faqA: "Only if you pair window.addEventListener('error', ...) with window.addEventListener('unhandledrejection', ...) and normalize Error vs non-Error rejection reasons.",
    bodyParagraphs: [
      "Naive try/catch wrappers miss third-party script faults and rejected async fetches. Using both error and unhandledrejection listeners with a 60-second dedup Set stops alert storms cold.",
      "Use our free interactive generator on ErrorPulse x402 to customize your ingest URL, sample rate, and redaction keys while staying strictly under 2,048 bytes.",
    ],
  },
  {
    slug: "javascript-stack-trace-fingerprinting",
    title: "Deterministic JS & Node.js Stack-Trace Fingerprinting Explained",
    description:
      "Normalize dynamic UUIDs, timestamps, and line-number drift so identical production bugs collapse into a single issue ID.",
    keyword: "javascript stack trace fingerprinting",
    faqQ: "Why do identical JS errors split into dozens of duplicate alert threads?",
    faqA: "Error messages often embed request IDs, user emails, timestamps, or query tokens. Stripping volatile literals before hashing the top app stack frames ensures one stable fingerprint.",
    bodyParagraphs: [
      "Without normalization, a single expired token bug creates 400 separate alerts because every user ID changes the message string.",
      "ErrorPulse strips UUIDs, hex hashes, URL query params, and numeric IDs before hashing the normalized message and top non-vendor stack frames into a deterministic ep_* fingerprint.",
    ],
  },
  {
    slug: "self-hosted-vercel-error-collector",
    title: "Self-Hosted Edge Error Collector on Cloudflare Workers & Docker",
    description:
      "Deploy a private JS/Node error ingestion endpoint with 60-second dedup, SQLite/Postgres storage, and Slack alerts for $0/month infra.",
    keyword: "self hosted error tracking vercel",
    faqQ: "Can I self-host JavaScript error ingestion without running ElasticSearch?",
    faqA: "Yes. A single Cloudflare Worker or lightweight Node/SQLite container handles 100k+ monthly error events with deterministic fingerprinting and webhook alerts.",
    bodyParagraphs: [
      "Running full open-source observability stacks often costs 16GB RAM just to watch a 2-person SaaS. A focused edge collector keeps 95% of the value at 1% of the footprint.",
      "Our $29 Self-Hosted Collector Pro Kit ships ready-to-deploy Worker, Vercel API, Node uncaughtException hooks, SQL schema, and Docker Compose templates.",
    ],
  },
  {
    slug: "ai-agent-error-triage-x402",
    title: "Automated CI & Coding-Agent Stack-Trace Triage via MCP & x402",
    description:
      "Let Claude Code, Cursor, or CI bots convert raw stack traces into root-cause verdicts, severity scores, and patch checklists for $0.005.",
    keyword: "ai agent error triage mcp",
    faqQ: "How can AI coding agents triage production JS errors deterministically?",
    faqA: "Connect your agent to https://error.psyverse.fun/mcp or POST stack traces to /api/triage-error ($0.005 Base USDC via x402) for structured root-cause, fingerprint, and fix patches.",
    bodyParagraphs: [
      "Pasting 120-line minified stack traces into chat wastes context tokens and yields inconsistent diagnoses.",
      "ErrorPulse extracts the signal frames, matches 12 deterministic failure patterns (Hydration, CORS, 429, Stripe webhook sig, Null deref), and returns machine-readable remediation steps.",
    ],
  },
];
