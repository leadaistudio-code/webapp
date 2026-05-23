import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // A stray lockfile in the home dir confuses Next's workspace-root detection.
  // Pin the root to this project so file tracing stays correct.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
