-- Sahip/yetkili adı sitede gösterilmesin istenen firmalar (ad yalnızca yönetim panelinde görünür)
alter table public.firmalar add column if not exists sahip_gizli boolean not null default false;
-- 10 Aralık 2026'da eklenen Uğurlu Oto Cam anlaşmalı servis listesi
update public.firmalar set sahip_gizli = true where id between 221745 and 221987 and sektor = 'OTO CAMCILAR';
