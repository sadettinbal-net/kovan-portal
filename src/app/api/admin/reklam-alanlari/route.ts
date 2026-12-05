import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/utils/supabase/server';
import { createClient } from '@supabase/supabase-js';

import { ADMIN_EMAILS } from '@/lib/admin';
import { REKLAM_KONUMLARI, TUM_REKLAM_ALANLARI } from '@/lib/reklamAlanlari';

// Yönetim Paneli → Reklamlar → "Reklam alanlarını aç / kapat"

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

// Kapalı alanların listesi
export async function GET() {
  if (!(await yetkiliMi())) return NextResponse.json({ error: 'Yetkisiz.' }, { status: 403 });
  const supabase = adminClient();
  const { data, error } = await supabase.from('reklam_alani_ayarlari').select('konum').eq('acik', false);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ kapali: (data || []).map((r) => r.konum) });
}

// Bir alanı aç / kapat: { konum, acik }
export async function PUT(request: NextRequest) {
  if (!(await yetkiliMi())) return NextResponse.json({ error: 'Yetkisiz.' }, { status: 403 });
  const b = await request.json();
  const konum = String(b.konum || '');
  if (konum !== TUM_REKLAM_ALANLARI && !REKLAM_KONUMLARI.includes(konum)) {
    return NextResponse.json({ error: 'Geçersiz reklam alanı.' }, { status: 400 });
  }
  if (typeof b.acik !== 'boolean') return NextResponse.json({ error: 'acik true/false olmalı.' }, { status: 400 });
  const supabase = adminClient();
  const { error } = await supabase
    .from('reklam_alani_ayarlari')
    .upsert({ konum, acik: b.acik, updated_at: new Date().toISOString() }, { onConflict: 'konum' });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
