import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { dogrulanmisYapayZekaAramaBotuMu, egitimBotuMu } from '@/lib/botlar';
import { dogrulanmisAramaMotoruMu, engelYaniti, ipIstekSay, istemciIp, onbellektekiEngel, sayilmazMi } from '@/lib/ipSinirlama';

export async function proxy(request: NextRequest) {
  const yol = request.nextUrl.pathname;
  const ua = request.headers.get('user-agent');

  // 0) Yapay zeka EĞİTİM botları reddedilir (robots.txt'de de yasak; ayrıntı: src/lib/botlar.ts)
  if (egitimBotuMu(ua)) {
    return new Response('Bu sitenin içeriği yapay zeka eğitimi için kullanılamaz. / AI training crawlers are not allowed.', {
      status: 403,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  // 1) IP sınırlama (24 saatte 300 istek; ayrıntı: src/lib/ipSinirlama.ts)
  //    Doğrulanmış arama motorları ve yapay zeka arama botları (ChatGPT, Claude, Perplexity) sayılmaz.
  const ip = istemciIp(request);
  if (ip) {
    if (!sayilmazMi(request)) {
      const muaf = (await dogrulanmisAramaMotoruMu(ip, ua)) || (await dogrulanmisYapayZekaAramaBotuMu(ip, ua));
      if (!muaf) {
        const durum = await ipIstekSay(ip, yol, ua);
        if (durum.durum !== 'izin') return engelYaniti(durum, yol.startsWith('/api/'));
      }
    } else {
      const durum = onbellektekiEngel(ip);
      if (durum && !yol.startsWith('/admin') && !yol.startsWith('/api/admin/')) return engelYaniti(durum, yol.startsWith('/api/'));
    }
  }

  // 2) Yönetim paneli: Supabase oturumunu tazele
  if (yol === '/admin' || yol.startsWith('/admin/')) {
    let supabaseResponse = NextResponse.next({ request });
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      }
    );
    await supabase.auth.getUser();
    return supabaseResponse;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Tüm sayfalar ve API; derlenmiş dosyalar, resim iyileştirme ve uzantılı dosyalar (robots.txt, sitemap.xml, resimler…) hariç
    '/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)',
  ],
};
