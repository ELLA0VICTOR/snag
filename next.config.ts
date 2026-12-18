import type { NextConfig } from "next";

const config: NextConfig = {
  output: process.env.SNAG_STANDALONE === "1" ? "standalone" : undefined,
  outputFileTracingIncludes: { "/**/*": ["./data/sessions/demo-*.json"] },
};

export default config;
