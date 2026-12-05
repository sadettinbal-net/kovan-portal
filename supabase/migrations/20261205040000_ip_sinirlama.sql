-- 2026-12-05: IP sınırlama (canlıya uygulandı). Kod: src/lib/ipSinirlama.ts + src/proxy.ts
-- 24 saatte 300 istek. Aşan IP 24 saat engellenir; ikinci aşımda kalıcı engel. Sadece sunucu (service role) erişir.
create table if not exists public.ip_istekleri (
  ip text primary key,
  pencere_baslangic timestamptz not null default now(),
  sayi integer not null default 0,
  ihlal_sayisi integer not null default 0,
  engel_bitis timestamptz,
  kalici boolean not null default false,
  kalici_tarih timestamptz,
  son_istek timestamptz not null default now(),
  son_yol text,
  user_agent text,
  olusturma timestamptz not null default now()
);
create index if not exists ip_istekleri_engelli on public.ip_istekleri (son_istek desc) where kalici or engel_bitis is not null;

create table if not exists public.ip_beyaz_liste (
  ip text primary key,
  aciklama text,
  olusturma timestamptz not null default now()
);

alter table public.ip_istekleri enable row level security;
alter table public.ip_beyaz_liste enable row level security;
revoke all on public.ip_istekleri from anon, authenticated;
revoke all on public.ip_beyaz_liste from anon, authenticated;

create or replace function public.ip_istek_say(p_ip text, p_yol text default null, p_ua text default null, p_sinir integer default 300)
 returns json language plpgsql security definer set search_path to 'public'
as $function$
declare r public.ip_istekleri;
begin
  if p_ip is null or p_ip = '' then return json_build_object('durum','izin'); end if;
  if exists (select 1 from public.ip_beyaz_liste where ip = p_ip) then return json_build_object('durum','izin'); end if;

  insert into public.ip_istekleri as t (ip, sayi, son_yol, user_agent)
  values (p_ip, 1, left(p_yol, 300), left(p_ua, 300))
  on conflict (ip) do update set
    sayi = case
             when t.kalici or (t.engel_bitis is not null and t.engel_bitis > now()) then t.sayi
             when t.pencere_baslangic < now() - interval '24 hours' then 1
             else t.sayi + 1 end,
    pencere_baslangic = case
             when not t.kalici and (t.engel_bitis is null or t.engel_bitis <= now())
                  and t.pencere_baslangic < now() - interval '24 hours' then now()
             else t.pencere_baslangic end,
    son_istek = now(),
    son_yol = left(p_yol, 300),
    user_agent = coalesce(left(p_ua, 300), t.user_agent)
  returning * into r;

  if r.kalici then return json_build_object('durum','kalici'); end if;
  if r.engel_bitis is not null and r.engel_bitis > now() then
    return json_build_object('durum','gecici','bitis',r.engel_bitis);
  end if;

  if r.sayi > p_sinir then
    if r.ihlal_sayisi + 1 >= 2 then
      update public.ip_istekleri set ihlal_sayisi = ihlal_sayisi + 1, kalici = true, kalici_tarih = now(),
             engel_bitis = null, sayi = 0, pencere_baslangic = now() where ip = p_ip;
      return json_build_object('durum','kalici');
    else
      update public.ip_istekleri set ihlal_sayisi = ihlal_sayisi + 1, engel_bitis = now() + interval '24 hours',
             sayi = 0, pencere_baslangic = now() where ip = p_ip returning * into r;
      return json_build_object('durum','gecici','bitis',r.engel_bitis);
    end if;
  end if;
  return json_build_object('durum','izin');
end $function$;
revoke all on function public.ip_istek_say(text,text,text,integer) from public, anon, authenticated;
grant execute on function public.ip_istek_say(text,text,text,integer) to service_role;

-- Eski kayıtları temizle: hiç ihlali olmayan ve 3 gündür istek yapmayan IP'ler (ihlal geçmişi olanlar kalır)
create or replace function public.ip_istekleri_temizle()
 returns void language sql security definer set search_path to 'public'
as $$ delete from public.ip_istekleri where ihlal_sayisi = 0 and son_istek < now() - interval '3 days'; $$;
revoke all on function public.ip_istekleri_temizle() from public, anon, authenticated;
select cron.schedule('ip-istekleri-temizle', '40 3 * * *', 'select public.ip_istekleri_temizle()');
