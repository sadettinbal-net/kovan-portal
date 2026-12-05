import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { sitemapFirmalari, sitemapSayisi } from "@/lib/sitemapAyarlari";

// Site haritaları: /sitemap/0.xml, /sitemap/1.xml, … (her biri en fazla 45.000 adres; robots.txt hepsini listeler)
// Firma adresleri sitenin asıl firma sayfasıdır: /firma/[id]

export const dynamic = "force-dynamic";

export async function generateSitemaps() {
  const adet = await sitemapSayisi();
  return Array.from({ length: adet }, (_, id) => ({ id }));
}

export default async function sitemap(props: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const parca = Number(await props.id) || 0;

  const sabitSayfalar: MetadataRoute.Sitemap =
    parca === 0
      ? [
          { url: SITE_URL, priority: 1.0, changeFrequency: "daily" },
          { url: `${SITE_URL}/firmalar`, priority: 0.9, changeFrequency: "daily" },
          { url: `${SITE_URL}/ilanlar`, priority: 0.8, changeFrequency: "daily" },
          { url: `${SITE_URL}/nobetci-eczaneler`, priority: 0.8, changeFrequency: "daily" },
          { url: `${SITE_URL}/firma-ekle`, priority: 0.6, changeFrequency: "monthly" },
          { url: `${SITE_URL}/iletisim`, priority: 0.5, changeFrequency: "monthly" },
        ]
      : [];

  const firmalar = await sitemapFirmalari(parca);
  const firmaSayfalari: MetadataRoute.Sitemap = firmalar.map((f) => ({
    url: `${SITE_URL}/firma/${f.id}`,
    ...(f.tarih ? { lastModified: f.tarih } : {}),
    priority: 0.7,
    changeFrequency: "weekly" as const,
  }));

  return [...sabitSayfalar, ...firmaSayfalari];
}
