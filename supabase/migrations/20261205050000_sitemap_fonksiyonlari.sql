-- Site haritası (src/lib/sitemapAyarlari.ts, src/app/sitemap.ts)
-- Google bir haritada en fazla 50.000 adres kabul eder. Firmalar numara aralığına göre parçalanır:
--   parça n = id'si [n*45000, (n+1)*45000) aralığındaki onaylı firmalar → her parçada en fazla 45.000 adres.
-- "Satır atlama" (offset) yerine aralık kullanıldığı için her parça birincil anahtardan ~0,15 sn'de gelir.
-- security definer: ziyaretçi erişim kuralları (RLS) 218 bin satırda sorguyu zaman aşımına sokuyordu; fonksiyon
-- yalnızca zaten herkese açık olan onaylı firmaların numarasını ve güncelleme tarihini döndürür.
drop function if exists public.sitemap_firma_sayisi();
drop function if exists public.sitemap_firmalar(integer, integer);

create or replace function public.sitemap_parca_sayisi()
 returns integer language sql stable security definer set search_path to 'public'
as $$ select coalesce(max(id), 0) / 45000 + 1 from public.firmalar; $$;

create or replace function public.sitemap_firmalar(p_parca integer)
 returns json language sql stable security definer set search_path to 'public'
as $$
  select coalesce(json_agg(json_build_array(id, to_char(coalesce(updated_at, created_at), 'YYYY-MM-DD')) order by id), '[]'::json)
  from public.firmalar
  where id >= greatest(p_parca, 0)::bigint * 45000 and id < (greatest(p_parca, 0)::bigint + 1) * 45000
    and onay_durumu = 'onaylandi' and ad !~~* '(Firma%';
$$;
revoke all on function public.sitemap_parca_sayisi() from public;
revoke all on function public.sitemap_firmalar(integer) from public;
grant execute on function public.sitemap_parca_sayisi() to anon, authenticated, service_role;
grant execute on function public.sitemap_firmalar(integer) to anon, authenticated, service_role;
