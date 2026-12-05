import { createClient } from '@supabase/supabase-js';

// Sitedeki bütün reklam alanları (reklamlar tablosundaki "konum" değerleri).
// Yeni bir reklam alanı eklenirse buraya ve supabase/migrations içindeki reklamlar_konum_check kuralına da eklenmeli.
export const REKLAM_KONUMLARI = ['video', 'sidebar', 'popup', 'anasayfa_ust', 'anasayfa_sol', 'anasayfa_sag', 'detay_sol', 'detay_sag', 'site_sol', 'site_sag', 'tip_sol', 'tip_sag', 'firmalar_sol', 'firmalar_sag', 'ozel_sol', 'ozel_sag'];

// Yönetim Paneli → Reklamlar → "Reklam alanlarını aç / kapat" anahtarındaki "Tüm reklam alanları" düğmesi
export const TUM_REKLAM_ALANLARI = 'tumu';

// Kapatılmış reklam alanlarını döndürür (reklam_alani_ayarlari tablosu,
// supabase/migrations/20261205000000_reklam_alani_ayarlari.sql).
// Kapalı alanda ne bizim reklamımız ne Google reklamı ne de "Reklam Ver" yazısı çıkar; alan tamamen gizlenir.
// Tablo okunamazsa (ör. henüz kurulmadı) hiçbir alan kapalı sayılmaz, site eskisi gibi çalışır.
export async function kapaliReklamAlanlari(): Promise<Set<string>> {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    const { data, error } = await supabase.from('reklam_alani_ayarlari').select('konum').eq('acik', false);
    if (error || !data) return new Set();
    return new Set(data.map((r) => r.konum as string));
  } catch {
    return new Set();
  }
}

export function alanKapaliMi(kapalilar: Set<string>, konum: string) {
  return kapalilar.has(TUM_REKLAM_ALANLARI) || kapalilar.has(konum);
}
