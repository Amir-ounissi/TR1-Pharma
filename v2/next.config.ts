import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/documents/vog-protect-catalogue-illustre-decembre-2026.pdf", headers: noindex },
      { source: "/documents/vog-protect-bareme-ht-decembre-2026.pdf", headers: noindex },
      { source: "/images/vog-protect/:path*", headers: noindex },
    ];
  },
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
};
export default nextConfig;
