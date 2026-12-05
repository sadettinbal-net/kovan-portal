-- Reklam alanlarını Yönetim Paneli'nden açıp kapatmak için (Reklamlar sekmesi → "Reklam alanlarını aç / kapat").
-- Her satır bir reklam alanı (reklamlar.konum ile aynı değerler) ya da "tumu" (bütün reklam alanları).
-- Tabloda satırı olmayan alan açık sayılır.
create table if not exists public.reklam_alani_ayarlari (
  konum text primary key,
  acik boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Yalnızca sunucu (service role) okur ve yazar; ziyaretçiler için açık kural yok.
alter table public.reklam_alani_ayarlari enable row level security;
