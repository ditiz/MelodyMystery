import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// `next dev` would otherwise write an AGENTS.md at the root
	agentRules: false,
	experimental: { agentUpgrade: false },
	// The page of all playlists, before they were on the home page
	redirects: async () => [
		{ source: "/playlist-presets", destination: "/", permanent: false },
	],
};

export default nextConfig;
