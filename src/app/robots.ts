import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        "/dashboard",
        "/catalogue",
        "/connexion",
        "/inscription",
        "/login",
        "/signup",
        "/merci",
      ],
    },
    sitemap: "https://www.tr1pharma.com/sitemap.xml",
  };
}
