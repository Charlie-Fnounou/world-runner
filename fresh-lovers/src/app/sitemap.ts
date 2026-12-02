import { PESAJ_LIVE } from "@/data/pesaj";
import type { MetadataRoute } from "next";
import { products } from "@/data/catalog";
import { site } from "@/data/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: site.url, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${site.url}/productos`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...(PESAJ_LIVE ? [{ url: `${site.url}/pesaj`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 }] : []),
    { url: `${site.url}/helado`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    ...products.map((p) => ({
      url: `${site.url}/productos/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

export const dynamic = "force-static";
