import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.*.*", "10.101.*.*"],
  /** Serves deployed audio as static files while local play can use downloaded files. */
  async rewrites() {
    return process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "development"
      ? [{ source: "/api/audio/:fileName", destination: "/audio/quiz/:fileName" }]
      : [];
  },
};

export default nextConfig;
