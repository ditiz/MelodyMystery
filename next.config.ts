import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// `next dev` would otherwise write an AGENTS.md at the root
	agentRules: false,
	experimental: { agentUpgrade: false },
};

export default nextConfig;
