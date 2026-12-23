import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Without it Next.js may pick a lock file in a parent folder as the root
  turbopack: { root: import.meta.dirname },
  // Both of these make Next.js write a second AGENTS.md in this folder. The
  // project has one, at the root
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
