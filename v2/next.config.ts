import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  async redirects() {
    // Only the duplicate marketing homepage moves. Existing catalogue, invitations
    // and sign-in paths continue to use their current host and deployment.
    return ["pro.tr1pharma.com", "catalogue.tr1pharma.com"].map((host) => ({
      source: "/",
      has: [{ type: "host" as const, value: host.replaceAll(".", "\\.") }],
      destination: "https://www.tr1pharma.com/",
      permanent: true,
    }));
  },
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
