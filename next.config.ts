import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Uploaded images are served from Firebase Storage (see /api/data/upload).
    remotePatterns: [{ protocol: "https", hostname: "firebasestorage.googleapis.com" }],
  },
};

export default nextConfig;
