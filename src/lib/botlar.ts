// Botlar: kim girebilir, kim giremez? (robots.txt: src/app/robots.ts · uygulama: src/proxy.ts)
//
// 1) Arama motorları (Google, Bing, Yandex, Apple…)       → izinli; doğrulananlar IP sınırından muaf (src/lib/ipSinirlama.ts)
// 2) Yapay zeka ARAMA / kullanıcı botları                  → izinli; yayımladıkları resmi IP listesiyle doğrulananlar IP sınırından muaf
//    (ChatGPT, Claude, Perplexity'ye soru sorulunca Kovan Portal'ı bulup bağlantı verebilsinler)
// 3) Yapay zeka EĞİTİM botları (siteyi model eğitmek için toplayanlar) → robots.txt'de yasak + sunucu 403 ile reddeder
import { BlockList, isIP } from 'node:net';

// ---- 3) Eğitim botları ----
// Kaynak: şirketlerin kendi bot sayfaları. Google-Extended ve Applebot-Extended ayrı bir tarayıcı değil, sadece robots.txt
// işaretidir (Gemini / Apple Intelligence eğitimi); Google ve Apple aramasını etkilemez.
export const EGITIM_BOTLARI = [
  'GPTBot',              // OpenAI – model eğitimi
  'ClaudeBot',           // Anthropic – model eğitimi
  'anthropic-ai',        // Anthropic – eski eğitim işareti
  'Google-Extended',     // Google – Gemini eğitimi (robots.txt işareti)
  'Applebot-Extended',   // Apple – Apple Intelligence eğitimi (robots.txt işareti)
  'CCBot',               // Common Crawl – birçok yapay zekanın eğitim verisi
  'Bytespider',          // ByteDance (TikTok) – eğitim
  'meta-externalagent',  // Meta – eğitim
  'FacebookBot',         // Meta – dil modeli eğitimi
  'cohere-ai',
  'cohere-training-data-crawler',
  'Diffbot',
  'Omgilibot',
  'omgili',
  'ImagesiftBot',
  'Timpibot',
  'AI2Bot',
  'Ai2Bot-Dolma',
  'PanguBot',
  'Kangaroo Bot',
  'Amazonbot',
];

// robots.txt işareti olanlar gerçek isteklerde görünmez; sunucu tarafında sadece gerçekten gelen botlar reddedilir
const EGITIM_BOTU_UA = new RegExp(
  EGITIM_BOTLARI.filter((b) => !b.endsWith('-Extended')).map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
  'i'
);

export function egitimBotuMu(ua: string | null): boolean {
  return !!ua && EGITIM_BOTU_UA.test(ua);
}

// ---- 2) Yapay zeka arama / kullanıcı botları ----
type YapayZekaBotu = { ad: string; ua: RegExp; ipListesi: string };
export const YAPAY_ZEKA_ARAMA_BOTLARI: YapayZekaBotu[] = [
  { ad: 'OAI-SearchBot', ua: /OAI-SearchBot/i, ipListesi: 'https://openai.com/searchbot.json' },        // ChatGPT arama
  { ad: 'ChatGPT-User', ua: /ChatGPT-User/i, ipListesi: 'https://openai.com/chatgpt-user.json' },       // ChatGPT kullanıcı isteği
  { ad: 'Claude-SearchBot', ua: /Claude-SearchBot/i, ipListesi: 'https://claude.com/crawling/bots.json' }, // Claude arama
  { ad: 'Claude-User', ua: /Claude-User/i, ipListesi: 'https://claude.com/crawling/bots.json' },        // Claude kullanıcı isteği
  { ad: 'PerplexityBot', ua: /PerplexityBot/i, ipListesi: 'https://www.perplexity.ai/perplexitybot.json' },
  { ad: 'Perplexity-User', ua: /Perplexity-User/i, ipListesi: 'https://www.perplexity.ai/perplexity-user.json' },
];

// IP listeleri 12 saat önbellekte tutulur (hepsi aynı biçimde: { prefixes: [{ ipv4Prefix | ipv6Prefix }] })
const listeOnbellek = new Map<string, { liste: BlockList; zaman: number }>();
const LISTE_SURESI = 12 * 60 * 60 * 1000;

async function ipListesi(url: string): Promise<BlockList | null> {
  const onceki = listeOnbellek.get(url);
  if (onceki && Date.now() - onceki.zaman < LISTE_SURESI) return onceki.liste;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(3000), cache: 'no-store' });
    if (!r.ok) return onceki?.liste ?? null;
    const veri = (await r.json()) as { prefixes?: { ipv4Prefix?: string; ipv6Prefix?: string }[] };
    const liste = new BlockList();
    for (const p of veri.prefixes || []) {
      const onek = p.ipv4Prefix || p.ipv6Prefix;
      if (!onek) continue;
      const [adres, uzunluk] = onek.split('/');
      const tur = isIP(adres) === 6 ? 'ipv6' : 'ipv4';
      try { liste.addSubnet(adres, Number(uzunluk), tur); } catch { /* bozuk satır */ }
    }
    listeOnbellek.set(url, { liste, zaman: Date.now() });
    return liste;
  } catch {
    return onceki?.liste ?? null; // liste alınamazsa eski liste (yoksa doğrulanmaz → normal sayılır)
  }
}

export async function dogrulanmisYapayZekaAramaBotuMu(ip: string, ua: string | null): Promise<boolean> {
  if (!ua) return false;
  const bot = YAPAY_ZEKA_ARAMA_BOTLARI.find((b) => b.ua.test(ua));
  if (!bot) return false;
  const liste = await ipListesi(bot.ipListesi);
  const tur = isIP(ip);
  if (!liste || !tur) return false;
  return liste.check(ip, tur === 6 ? 'ipv6' : 'ipv4');
}
