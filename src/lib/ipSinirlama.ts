// IP sınırlama (src/proxy.ts kullanır)
// Kural: bir IP 24 saatte 300 istekten fazlasını yaparsa 24 saat engellenir; aynı IP ikinci kez aşarsa kalıcı engellenir.
// Sayım ve karar veritabanında: public.ip_istek_say (supabase/migrations/20261205040000_ip_sinirlama.sql).
// Yönetim Paneli → Ziyaretçiler → "Engelli IP'ler" bölümünden engel kaldırılır, beyaz listeye eklenir.
import { promises as dns } from 'node:dns';
import type { NextRequest } from 'next/server';

export const GUNLUK_ISTEK_SINIRI = 300;

export type IpDurumu = { durum: 'izin' | 'gecici' | 'kalici'; bitis?: string };

// Ziyaretçinin IP adresi (Vercel ve çoğu barındırma x-forwarded-for'un ilk değerine gerçek adresi yazar)
export function istemciIp(request: NextRequest): string | null {
  const ileri = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
  return ileri || request.headers.get('x-real-ip') || null;
}

// Ne sayılır, ne sayılmaz?
// SAYILIR: sayfa açılışları (adres çubuğu, dış bağlantı, yenileme) ve tarayıcı dışı programların (bot, kazıyıcı, betik) tüm istekleri.
// SAYILMAZ: sitenin kendi sayfasının arka planda yaptığı çağrılar — sayfa önceden yükleme ve site içi geçişler (Next.js),
//   bildirim / reklam / arama önerisi API çağrıları — çünkü bunlar tek sayfa açılışında onlarca olabilir.
//   Tarayıcı bunları "sec-fetch-site: same-origin" ve "sec-fetch-mode" ≠ "navigate" ile gönderir.
//   (Next.js kendi önceden yükleme başlıklarını bu noktaya gelmeden sildiği için bu tarayıcı başlıkları kullanılıyor.)
// Ayrıca: sitenin ziyaret ölçüm çağrıları, yönetim paneli (zaten giriş gerektirir) ve HEAD/OPTIONS sayılmaz.
// Not: başlıkları taklit eden ileri düzey bir kazıyıcı bu sayımdan kaçabilir; yayında ikinci katman olarak
// barındırma tarafının (Vercel Firewall) hız sınırı kuralı da açılmalı.
export function sayilmazMi(request: NextRequest): boolean {
  const yol = request.nextUrl.pathname;
  if (request.method === 'HEAD' || request.method === 'OPTIONS') return true;
  if (yol === '/api/track' || yol === '/api/izle') return true;
  if (yol === '/admin' || yol.startsWith('/admin/') || yol.startsWith('/api/admin/')) return true;
  const h = request.headers;
  const siteIci = h.get('sec-fetch-site') === 'same-origin' && h.get('sec-fetch-mode') !== 'navigate';
  if (siteIci) return true;
  if ((h.get('sec-purpose') || h.get('purpose') || '').includes('prefetch')) return true;
  return false;
}

// Sayılmayan isteklerde de, bu sunucu örneği IP'nin engelli olduğunu biliyorsa engel uygulanır
export function onbellektekiEngel(ip: string): IpDurumu | null {
  const onceki = engelOnbellek.get(ip);
  if (onceki && Date.now() - onceki.zaman < ENGEL_ONBELLEK_SURESI) return onceki.durum;
  return null;
}

// ---- Arama motoru botları: sınırdan muaf ----
// Kendini "Googlebot" diye tanıtan herkes muaf olmasın diye ters DNS ile doğrulanır:
// IP → ad (ör. crawl-66-249-66-1.googlebot.com) → aynı IP'ye geri dönüyor mu?
const ARAMA_MOTORU_UA = /googlebot|google-inspectiontool|googleother|storebot-google|adsbot-google|mediapartners-google|bingbot|bingpreview|adidxbot|msnbot|yandex|applebot/i;
const ARAMA_MOTORU_ALANLARI = ['.googlebot.com', '.google.com', '.googleusercontent.com', '.search.msn.com', '.yandex.ru', '.yandex.net', '.yandex.com', '.applebot.apple.com'];

const botOnbellek = new Map<string, { sonuc: boolean; zaman: number }>();
const BOT_ONBELLEK_SURESI = 6 * 60 * 60 * 1000;

function zamanAsimi<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, red) => setTimeout(() => red(new Error('zaman aşımı')), ms))]);
}

export async function dogrulanmisAramaMotoruMu(ip: string, ua: string | null): Promise<boolean> {
  if (!ua || !ARAMA_MOTORU_UA.test(ua)) return false;
  const onceki = botOnbellek.get(ip);
  if (onceki && Date.now() - onceki.zaman < BOT_ONBELLEK_SURESI) return onceki.sonuc;
  let sonuc = false;
  try {
    const adlar = await zamanAsimi(dns.reverse(ip), 1500);
    for (const ad of adlar) {
      const kucuk = ad.toLowerCase().replace(/\.$/, '');
      if (!ARAMA_MOTORU_ALANLARI.some((alan) => kucuk.endsWith(alan))) continue;
      const adresler = await zamanAsimi(dns.lookup(kucuk, { all: true }), 1500);
      if (adresler.some((a) => a.address === ip)) { sonuc = true; break; }
    }
  } catch {
    sonuc = false;
  }
  botOnbellek.set(ip, { sonuc, zaman: Date.now() });
  if (botOnbellek.size > 5000) botOnbellek.clear();
  return sonuc;
}

// ---- Sayım ----
// Engellenen IP'leri bu sunucu örneğinde kısa süre hatırla (veritabanına tekrar tekrar sormamak için)
const engelOnbellek = new Map<string, { durum: IpDurumu; zaman: number }>();
const ENGEL_ONBELLEK_SURESI = 60 * 1000;

export async function ipIstekSay(ip: string, yol: string, ua: string | null): Promise<IpDurumu> {
  const onceki = engelOnbellek.get(ip);
  if (onceki && Date.now() - onceki.zaman < ENGEL_ONBELLEK_SURESI) return onceki.durum;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anahtar) return { durum: 'izin' };
  try {
    const yanit = await fetch(`${url}/rest/v1/rpc/ip_istek_say`, {
      method: 'POST',
      headers: { apikey: anahtar, Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_ip: ip, p_yol: yol, p_ua: ua, p_sinir: GUNLUK_ISTEK_SINIRI }),
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });
    if (!yanit.ok) return { durum: 'izin' }; // veritabanı sorunu siteyi kapatmasın
    const durum = (await yanit.json()) as IpDurumu;
    if (durum.durum !== 'izin') {
      engelOnbellek.set(ip, { durum, zaman: Date.now() });
      if (engelOnbellek.size > 5000) engelOnbellek.clear();
    }
    return durum;
  } catch {
    return { durum: 'izin' };
  }
}

// ---- Engel yanıtı ----
export function engelYaniti(durum: IpDurumu, apiMi: boolean): Response {
  const kalici = durum.durum === 'kalici';
  const status = kalici ? 403 : 429;
  const bitis = durum.bitis ? new Date(durum.bitis) : null;
  const kalanSn = bitis ? Math.max(60, Math.ceil((bitis.getTime() - Date.now()) / 1000)) : 24 * 60 * 60;
  const ek: Record<string, string> = { 'Cache-Control': 'no-store' };
  if (!kalici) ek['Retry-After'] = String(kalanSn);

  const metin = kalici
    ? 'Bu IP adresinden çok fazla istek geldiği için erişim kalıcı olarak engellendi.'
    : 'Bu IP adresinden 24 saat içinde çok fazla istek geldiği için erişim geçici olarak engellendi.';

  if (apiMi) {
    return Response.json({ error: metin, durum: durum.durum, bitis: durum.bitis ?? null }, { status, headers: ek });
  }
  const saat = bitis
    ? bitis.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'long', timeStyle: 'short' })
    : null;
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Erişim engellendi · Kovan Portal</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#fdf8ee;color:#3a2a10;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:16px}
.k{max-width:480px;background:#fff;border:1px solid #f0dcb0;border-radius:16px;padding:28px;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,.05)}
h1{font-size:20px;margin:8px 0 12px}p{line-height:1.6;margin:8px 0}.s{color:#8a7350;font-size:14px}</style></head>
<body><div class="k"><div style="font-size:40px">🐝</div><h1>Erişim engellendi</h1><p>${metin}</p>
${saat ? `<p><b>Engel kalkış zamanı:</b> ${saat}</p>` : ''}
<p class="s">Bir hata olduğunu düşünüyorsanız bizimle iletişime geçin: info@kovanportal.com</p></div></body></html>`;
  return new Response(html, { status, headers: { ...ek, 'Content-Type': 'text/html; charset=utf-8' } });
}
