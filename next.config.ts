import type { NextConfig } from "next";

// Baseline hardening for every response. No CSP here: the app loads Google Fonts and Firebase,
// and a wrong policy would break the UI, so that needs its own, tested change.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];


const nextConfig: NextConfig = {
  images: {
    // Uploaded images are served from Firebase Storage (see /api/data/upload).
    remotePatterns: [{ protocol: "https", hostname: "firebasestorage.googleapis.com" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
