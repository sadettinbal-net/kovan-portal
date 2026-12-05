import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/utils/supabase/server';
import { createClient } from '@supabase/supabase-js';
import { isIP } from 'node:net';

import { ADMIN_EMAILS } from '@/lib/admin';

// Yönetim Paneli → IP Engelleri
// GET  ?liste=engelli|beyaz|yogun&sayfa=1  → 20'şer kayıt
// POST { islem: 'kaldir' | 'engelle' | 'beyaz_ekle' | 'beyaz_sil', ip, aciklama? }

const SAYFA_BOYUTU = 20;

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

async function yetkiliMi() {
  const supabaseUser = await createServerClient();
  const { data: { user } } = await supabaseUser.auth.getUser();
  return !!user && ADMIN_EMAILS.includes(user.email!);
}

const ALANLAR = 'ip, sayi, pencere_baslangic, ihlal_sayisi, engel_bitis, kalici, kalici_tarih, son_istek, son_yol, user_agent';

export async function GET(request: NextRequest) {
  if (!(await yetkiliMi())) return NextResponse.json({ error: 'Yetkisiz.' }, { status: 403 });
  const sp = request.nextUrl.searchParams;
  const liste = sp.get('liste') || 'engelli';
  const sayfa = Math.max(1, parseInt(sp.get('sayfa') || '1', 10) || 1);
  const bas = (sayfa - 1) * SAYFA_BOYUTU;
  const son = bas + SAYFA_BOYUTU - 1;
  const db = adminClient();

  if (liste === 'beyaz') {
    const { data, error, count } = await db.from('ip_beyaz_liste').select('ip, aciklama, olusturma', { count: 'exact' })
      .order('olusturma', { ascending: false }).range(bas, son);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ kayitlar: data || [], toplam: count || 0, sayfaBoyutu: SAYFA_BOYUTU });
  }

  let sorgu = db.from('ip_istekleri').select(ALANLAR, { count: 'exact' });
  if (liste === 'yogun') {
    // Son 24 saatte en çok istek yapan IP'ler (engelli olmayanlar)
    sorgu = sorgu.eq('kalici', false).gte('pencere_baslangic', new Date(Date.now() - 24 * 3600 * 1000).toISOString())
      .order('sayi', { ascending: false });
  } else {
    sorgu = sorgu.or(`kalici.eq.true,engel_bitis.gt.${new Date().toISOString()}`).order('son_istek', { ascending: false });
  }
  const { data, error, count } = await sorgu.range(bas, son);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ kayitlar: data || [], toplam: count || 0, sayfaBoyutu: SAYFA_BOYUTU });
}

export async function POST(request: NextRequest) {
  if (!(await yetkiliMi())) return NextResponse.json({ error: 'Yetkisiz.' }, { status: 403 });
  const b = await request.json().catch(() => ({}));
  const islem = String(b.islem || '');
  const ip = String(b.ip || '').trim();
  if (!isIP(ip)) return NextResponse.json({ error: 'Geçerli bir IP adresi girin.' }, { status: 400 });
  const db = adminClient();

  if (islem === 'kaldir') {
    // Engeli kaldır ve geçmişi sıfırla (bir sonraki aşımda yine önce 24 saatlik engel gelir)
    const { error } = await db.from('ip_istekleri').update({
      kalici: false, kalici_tarih: null, engel_bitis: null, ihlal_sayisi: 0, sayi: 0,
      pencere_baslangic: new Date().toISOString(),
    }).eq('ip', ip);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }
  if (islem === 'engelle') {
    const { error } = await db.from('ip_istekleri').upsert({
      ip, kalici: true, kalici_tarih: new Date().toISOString(), engel_bitis: null, ihlal_sayisi: 2,
      son_istek: new Date().toISOString(), son_yol: '(yönetici tarafından engellendi)',
    }, { onConflict: 'ip' });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await db.from('ip_beyaz_liste').delete().eq('ip', ip);
    return NextResponse.json({ success: true });
  }
  if (islem === 'beyaz_ekle') {
    const aciklama = String(b.aciklama || '').slice(0, 200) || null;
    const { error } = await db.from('ip_beyaz_liste').upsert({ ip, aciklama }, { onConflict: 'ip' });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await db.from('ip_istekleri').update({ kalici: false, kalici_tarih: null, engel_bitis: null, ihlal_sayisi: 0, sayi: 0 }).eq('ip', ip);
    return NextResponse.json({ success: true });
  }
  if (islem === 'beyaz_sil') {
    const { error } = await db.from('ip_beyaz_liste').delete().eq('ip', ip);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }
  return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });
}
