-- 2026-12-05: Kopya tabloları küçültme (canlıya uygulandı)
-- firma_arama_mv: ad / sahip / hizmetler kopyaları kaldırıldı; firma_ara_aday_yeni bunları firmalar'dan id ile okur.
-- Sonuçlar öncesiyle birebir aynı (md5 karşılaştırıldı). "oto" araması ~50 ms → ~130 ms, diğerleri aynı.
drop materialized view if exists public.firma_arama_mv;
create materialized view public.firma_arama_mv as
  select f.id,
         lower(translate(concat_ws(' ', f.ad, f.sektor, f.sanayi_sitesi, f.sahip, array_to_string(f.hizmetler, ' ')),
                         'İIıŞşĞğÜüÖöÇç', 'iiissgguuoocc')) as arama
  from public.firmalar f
  where f.onay_durumu = 'onaylandi' and f.ad !~~* '(Firma%';
create unique index firma_arama_mv_id on public.firma_arama_mv using btree (id);
create index firma_arama_mv_trgm on public.firma_arama_mv using gin (arama gin_trgm_ops);
revoke all on public.firma_arama_mv from anon, authenticated;
grant select on public.firma_arama_mv to anon, authenticated, service_role;

create or replace function public.firma_ara_aday_yeni(p jsonb default '{}'::jsonb, kelimeler text[] default '{}'::text[])
 returns json language plpgsql stable set search_path to 'public'
as $function$
declare sonuc json; kos text := firma_suzgec_kosulu(p); k text;
begin
  foreach k in array coalesce(kelimeler, '{}'::text[]) loop
    kos := kos || format(' and a.arama like %L', '%' || replace(replace(replace(k, '\', '\\'), '%', '\%'), '_', '\_') || '%');
  end loop;
  execute format($q$
    select coalesce(json_agg(json_build_array(m.id, f.ad, f.sahip, m.sektor, m.sanayi_sitesi, f.hizmetler,
                                              m.hedef_sayfa, m.yorum_sayisi, m.olumlu_yuzde) order by m.sira), '[]'::json)
    from firma_arama_mv a join firma_liste_mv m on m.id = a.id join firmalar f on f.id = a.id where %s
  $q$, kos) into sonuc;
  return sonuc;
end $function$;

-- firma_liste_mv: hiç kullanılmayan iki dizin
drop index if exists public.firma_liste_mv_tip;
drop index if exists public.firma_liste_mv_mahalle;

-- Ardından elle: vacuum full public.firma_arama_mv; vacuum full public.firma_liste_mv;
-- (firma_liste_mv eski yenilemelerden 82 MB'a şişmişti → 38 MB)
