import type { NextConfig } from "next";

const config: NextConfig = {
  outputFileTracingIncludes: { "/**/*": ["./data/sessions/demo-*.json"] },
};

export default config;
