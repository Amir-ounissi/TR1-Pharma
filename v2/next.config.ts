import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  outputFileTracingIncludes: {
    "/documents/*": ["./private-documents/*.pdf"],
    "/vitrine/prive/*/vog-protect/documents/*": ["./private-documents/*.pdf"],
  },
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source:"/commercial/:path*", headers: [...noindex,{key:"Cache-Control",value:"private, no-store"},{key:"Referrer-Policy",value:"no-referrer"}] },
      { source:"/catalogue/:path*", headers: [...noindex,{key:"Cache-Control",value:"private, no-store"},{key:"Referrer-Policy",value:"no-referrer"}] },
      { source:"/vitrine/prive/:path*", headers: [...noindex,{key:"Referrer-Policy",value:"no-referrer"},{key:"Cache-Control",value:"private, no-store"}] },
      { source:"/vitrine/vog-protect/:path*", headers: [...noindex,{key:"Cache-Control",value:"private, no-store"}] },
      { source: "/documents/vog-protect-catalogue-illustre-decembre-2026.pdf", headers: noindex },
      { source: "/documents/vog-protect-bareme-ht-decembre-2026.pdf", headers: noindex },
      { source: "/images/vog-protect/:path*", headers: noindex },
    ];
  },
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
};
export default nextConfig;
