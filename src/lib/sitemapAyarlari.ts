// Site haritası ayarları (src/app/sitemap.ts ve src/app/robots.ts kullanır)
// Google bir site haritasında en fazla 50.000 adres kabul eder; firmalar numara aralığına göre parçalanır:
//   /sitemap/0.xml → sabit sayfalar + id 0–44.999 arası firmalar, /sitemap/1.xml → 45.000–89.999, …
// Veritabanı fonksiyonları: supabase/migrations/20261205050000_sitemap_fonksiyonlari.sql
import { supabase } from '@/lib/supabase';

export async function sitemapSayisi(): Promise<number> {
  const { data, error } = await supabase.rpc('sitemap_parca_sayisi');
  if (error || data == null) return 5; // veritabanına ulaşılamazsa makul bir tahmin (boş parça zararsızdır)
  return Math.max(1, Number(data));
}

export async function sitemapFirmalari(parca: number): Promise<{ id: number; tarih: string | null }[]> {
  const { data, error } = await supabase.rpc('sitemap_firmalar', { p_parca: parca });
  if (error || !Array.isArray(data)) return [];
  return (data as [number, string | null][]).map(([id, tarih]) => ({ id, tarih }));
}
