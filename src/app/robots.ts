import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { EGITIM_BOTLARI, YAPAY_ZEKA_ARAMA_BOTLARI } from "@/lib/botlar";
import { sitemapSayisi } from "@/lib/sitemapAyarlari";

// robots.txt — kim neyi tarayabilir (ayrıntı ve sunucu tarafı uygulama: src/lib/botlar.ts, src/proxy.ts)
//  • Arama motorları (Google, Bing, Yandex, Apple, DuckDuckGo…): herkese açık sayfalar serbest
//  • Yapay zeka arama / kullanıcı botları (ChatGPT, Claude, Perplexity): serbest — yapay zekaya sorulunca bulunabilmek için
//  • Yapay zeka eğitim botları (GPTBot, ClaudeBot, Google-Extended, CCBot…): tamamen yasak
//  • Herkese kapalı: yönetim paneli, API, üye sayfaları

export const dynamic = "force-dynamic";

const KAPALI_YOLLAR = ["/admin", "/api/", "/profil", "/giris", "/auth/", "/test-sync"];

export default async function robots(): Promise<MetadataRoute.Robots> {
  const adet = await sitemapSayisi();
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: KAPALI_YOLLAR },
      {
        userAgent: ["Googlebot", "Bingbot", "YandexBot", "Applebot", "DuckDuckBot"],
        allow: "/",
        disallow: KAPALI_YOLLAR,
      },
      {
        userAgent: YAPAY_ZEKA_ARAMA_BOTLARI.map((b) => b.ad),
        allow: "/",
        disallow: KAPALI_YOLLAR,
      },
      { userAgent: EGITIM_BOTLARI, disallow: "/" },
    ],
    sitemap: Array.from({ length: adet }, (_, i) => `${SITE_URL}/sitemap/${i}.xml`),
  };
}
