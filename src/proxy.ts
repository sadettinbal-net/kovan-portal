import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { dogrulanmisAramaMotoruMu, engelYaniti, ipIstekSay, istemciIp, onbellektekiEngel, sayilmazMi } from '@/lib/ipSinirlama';

export async function proxy(request: NextRequest) {
  const yol = request.nextUrl.pathname;

  // 1) IP sınırlama (24 saatte 300 istek; ayrıntı: src/lib/ipSinirlama.ts)
  const ip = istemciIp(request);
  if (ip) {
    if (!sayilmazMi(request)) {
      const ua = request.headers.get('user-agent');
      if (!(await dogrulanmisAramaMotoruMu(ip, ua))) {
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
