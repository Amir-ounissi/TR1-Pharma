import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://www.tr1pharma.com/" },
    { url: "https://www.tr1pharma.com/marques" },
  ];
}
