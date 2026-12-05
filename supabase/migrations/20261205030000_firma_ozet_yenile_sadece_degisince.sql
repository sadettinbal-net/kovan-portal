-- 2026-12-05: Kopya tablolar artık sadece firmalar tablosunda ekleme/güncelleme/silme olduysa yenilenir.
-- Önceden pg_cron "firma-ozet-yenile" 5 dakikada bir koşulsuz yeniliyordu; her "concurrently" yenileme
-- boş alan bırakıp veritabanını şişiriyordu. Zorla yenilemek için: select firma_ozet_yenile(true);
create table if not exists public.firma_ozet_durum (
  tek boolean primary key default true check (tek),
  son_sayac bigint not null default -1,
  son_yenileme timestamptz
);
alter table public.firma_ozet_durum enable row level security;
revoke all on public.firma_ozet_durum from anon, authenticated;
insert into public.firma_ozet_durum (tek) values (true) on conflict do nothing;

create or replace function public.firma_ozet_yenile(p_zorla boolean default false)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare v_sayac bigint; v_son bigint;
begin
  select coalesce(n_tup_ins + n_tup_upd + n_tup_del, 0) into v_sayac
    from pg_stat_user_tables where relid = 'public.firmalar'::regclass;
  select son_sayac into v_son from public.firma_ozet_durum where tek;
  if not p_zorla and v_son = v_sayac then return; end if;

  delete from public.firma_ozet_onbellek;
  insert into public.firma_ozet_onbellek
  select f.sanayi_sitesi, f.sektor, f.il_adi, count(*)::bigint from public.firmalar f
  where f.onay_durumu = 'onaylandi' and f.ad not ilike '(Firma%' group by 1,2,3;
  refresh materialized view concurrently public.firma_liste_mv;
  refresh materialized view concurrently public.firma_arama_mv;

  update public.firma_ozet_durum set son_sayac = v_sayac, son_yenileme = now() where tek;
end $function$;

drop function if exists public.firma_ozet_yenile();
revoke all on function public.firma_ozet_yenile(boolean) from public, anon, authenticated;
grant execute on function public.firma_ozet_yenile(boolean) to service_role;
