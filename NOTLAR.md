# Proje Notları - Kovan Portal

## 📋 YAPILACAKLAR LİSTESİ (2026-12-05'te kullanıcı belirledi)

> Sıra: 1-11 arası işler yapılır → en son 12 (güvenlik raporu) çıkarılır.
> **Kullanıcı güvenlik raporunu onaylamadan site production'a (yayına) ALINMAYACAK.**

- [x] **1. IP sınırlama (05.12.2026 yapıldı):** 24 saatte 300 istek → 24 saat engel (429 + Türkçe engel sayfası); ikinci aşım → kalıcı engel (403).
  - Kod: `src/lib/ipSinirlama.ts`, `src/proxy.ts` (artık tüm sayfa ve API'lerde çalışıyor; derlenmiş dosyalar ve uzantılı dosyalar — robots.txt, sitemap.xml, resimler — hariç). Veritabanı: `ip_istekleri`, `ip_beyaz_liste`, `ip_istek_say()` (migration `20261205040000`); günlük temizlik cron'u `ip-istekleri-temizle` (03:40).
  - **Sayılan:** sayfa açılışları + tarayıcı dışı programların (bot, betik, kazıyıcı) tüm istekleri. **Sayılmayan:** sitenin kendi arka plan çağrıları (Next.js önceden yükleme / site içi geçiş, bildirim, reklam, arama önerisi; tarayıcının `sec-fetch-site: same-origin` başlığıyla anlaşılır), `/api/track`, `/api/izle`, yönetim paneli. Next.js kendi önceden yükleme başlıklarını proxy'ye gelmeden siliyor; bu yüzden tarayıcı başlıkları kullanıldı.
  - **Muaf:** ters DNS ile doğrulanmış Google / Bing / Yandex / Apple botları (kendini Googlebot diye tanıtan sahteler muaf değil) + beyaz liste.
  - **Yönetim Paneli → 🚫 IP Engelleri:** engelli IP'ler, son 24 saatte en yoğunlar, beyaz liste (20'şer); engel kaldır, kalıcı engelle, beyaz listeye ekle.
  - Veritabanına ulaşılamazsa site kapanmaz (istek geçer). Engelli IP'ler sunucu örneğinde 1 dk hatırlanır.
  - Test: veritabanı fonksiyonu (3 isteklik sınırla: geçici → kalıcı → beyaz liste) ve yerelde çalışan sitede sahte sayaçla 429/403, Türkçe sayfa, JSON yanıt, sayılan/sayılmayan istekler doğrulandı. Bot doğrulaması taklit DNS ile 6/6 geçti (bu ortamda gerçek DNS yok). Yönetim paneli ekranı giriş gerektirdiği için elle denenmeli.
  - 📌 **Yayına alırken:** (a) Vercel fonksiyon bölgesi Frankfurt (fra1) seçilmeli — veritabanı eu-central-1'de, yoksa her sayfaya ~100 ms eklenir; (b) Vercel Firewall'da ikinci katman hız sınırı kuralı açılmalı (başlık taklit eden kazıyıcılar için); (c) ✅ yapay zeka arama botları artık resmi IP listeleriyle doğrulanıp muaf tutuluyor (madde 2-4).
- [x] **2-3-4. Arama motorları + yapay zeka botları (05.12.2026 yapıldı):**
  - **robots.txt** (`src/app/robots.ts`, canlı üretilir): herkese açık sayfalar serbest; `/admin`, `/api/`, `/profil`, `/giris`, `/auth/`, `/test-sync` herkese kapalı.
    - Arama motorları (Googlebot, Bingbot, YandexBot, Applebot, DuckDuckBot) → izinli.
    - Yapay zeka arama/kullanıcı botları (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User) → izinli. ChatGPT/Claude/Perplexity'ye sorulunca site bulunup bağlantı verilebilir.
    - Eğitim botları (GPTBot, ClaudeBot, anthropic-ai, Google-Extended, Applebot-Extended, CCBot, Bytespider, meta-externalagent, FacebookBot, cohere, Diffbot, Omgili, ImagesiftBot, Timpibot, AI2Bot, PanguBot, Kangaroo Bot, Amazonbot) → tamamen yasak. Google-Extended / Applebot-Extended Google ve Apple aramasını ETKİLEMEZ, sadece Gemini / Apple Intelligence eğitimini kapatır.
  - **Sunucu tarafı** (`src/lib/botlar.ts`, `src/proxy.ts`): robots.txt'ye uymayan eğitim botları her sayfada 403 alır. Yapay zeka arama botları şirketlerin yayımladığı resmi IP listeleriyle (openai.com, claude.com, perplexity.ai; 12 saat önbellek) doğrulanırsa 300 istek sınırından muaf; doğrulanamayan (taklit) olanlar normal ziyaretçi gibi sayılır.
  - **Site haritası** (`src/app/sitemap.ts`, `src/lib/sitemapAyarlari.ts`): eskiden 218 bin firma tek dosyadaydı (Google sınırı 50 bin) ve eski `/firmalar/[id]` adresini gösteriyordu. Artık firma numarasına göre 45 binlik parçalar: `/sitemap/0.xml` … `/sitemap/4.xml` (robots.txt hepsini listeler), adresler asıl firma sayfası `/firma/[id]`. Veritabanı: `sitemap_parca_sayisi()`, `sitemap_firmalar(p_parca)` (migration `20261205050000`; her parça ~0,15 sn).
  - **Firma sayfası** `/firma/[id]`: Google'da görünecek başlık ("Firma adı - İlçe / İl | Kovan Portal"), açıklama, canonical ve paylaşım bilgisi eklendi; onaylı olmayan firmalar dizine eklenmez (noindex).
  - Eski `/firmalar/[id]` adresi → `/firma/[id]`'ye kalıcı yönlendirme (`next.config.mjs`; aynı içerik iki adreste olmasın). Eski sayfa dosyası (`src/app/firmalar/[id]/page.tsx`) artık açılmıyor, ileride silinebilir.
  - `public/llms.txt`: yapay zekalar için kısa site tanıtımı.
  - Test: robots.txt çıktısı, site haritası parçaları, 308 yönlendirme, GPTBot/CCBot → 403, robots.txt ve llms.txt botlara açık, firma sayfası başlık/açıklama/canonical yerelde doğrulandı. Veritabanı fonksiyonları ziyaretçi yetkisiyle 3 sn sınırı içinde çalıştı.
  - 📌 **Yayına alınca:** Google Search Console ve Bing Webmaster Tools'a site eklenip site haritaları (`/sitemap/0.xml` … `4.xml`) gönderilmeli (Yandex Webmaster isteğe bağlı). `NEXT_PUBLIC_SITE_URL` Vercel'de gerçek alan adı olmalı (yoksa haritalarda localhost yazar).
- [ ] **5. Yönetim paneli ziyaretçi listesi:** Ziyaretçilerin IP adresi, nereden (şehir) ve hangi ülkeden geldiği gösterilsin. Listeler sayfa başına 20'şer kayıt.
- [ ] **6. Çift kayıtları pasife çek:** Tekrarlanan firmalar/veriler `pasif` yapılsın (silinmesin). ATM'ler tek tek doğrulansın; bulunan gerçek konumlar (adres/koordinat) veritabanına eklensin. Eski `cift-kayitlar.md` listesi de bu kapsamda.
- [ ] **7. Çift uzantılı resimler:** `public/kategori-kartlar` içindeki `atmler.jpg.jpg` gibi kopyalar doğru adlandırılsın / gereksizler temizlensin (kullanılan dosya adları kontrol edilerek).
- [ ] **8. Geçici veritabanı fonksiyonları:** Arama yolu (search_path) ayarı eksik 26 fonksiyondan aktarım için yazılmış geçici olanlar (`tmp_inegol_decode`, `_migros_ad`, `osb_*`, `egitim_aktarim_ekle_gecici`, `hazirlik.*`, `araclar.*` vb.) canlıya alınmadan önce silinsin; kalanlara ayar eklensin.
- [ ] **9. Firma sahibi portalı:** Firma sahiplerinin panelinde neler yapılabildiği raporlansın; kritik güvenlik açıkları kapatılsın.
- [ ] **10. Otomatik e-posta sistemi:** Firma sahibi firma eklediğinde, sildiğinde ve yönetici panelden onayladığında / reddettiğinde otomatik e-posta gitsin.
- [ ] **11. Kovan Portal komple analizi:** Tüm proje (kod + veritabanı + depolar) incelensin.
- [ ] **12. GÜVENLİK ZAAFİYETLERİ RAPORU (EN SON):** Yukarıdakiler bitince çıkarılsın ve kullanıcıya sunulsun. **Kullanıcı onaylamadan production yok.**

### Rapordan gelen ek işler (2026-12-05 analizi)
- ✅ **Açık telefon tablosu** `mob_tel_1103` silindi (05.12.2026, migration `20261205010000`).
- ✅ **Veritabanı boyutu (05.12.2026): 494 MB → 405 MB** (sınır 500 MB, ücretsiz plan; kullanıcı ücretsiz yolu seçti).
  - `firma_arama_mv` sadeleştirildi: ad/sahip/hizmetler kopyaları kaldırıldı, arama bunları `firmalar`'dan okur (sonuçlar birebir aynı; "oto" araması ~50 → ~130 ms). `firma_liste_mv`'den kullanılmayan 2 dizin silindi. Migration `20261205020000`.
  - **Asıl sebep bulundu:** pg_cron `firma-ozet-yenile` kopya tabloları 5 dakikada bir koşulsuz yeniliyordu (her seferinde ~20 sn); her yenileme boş alan bırakıyordu (`firma_liste_mv` 38 MB'lık veriye 82 MB yer kaplıyordu). Artık sadece `firmalar`'da değişiklik olunca yeniliyor (`firma_ozet_durum` tablosu, migration `20261205030000`). Zorla yenileme: `select firma_ozet_yenile(true);`
  - Büyük aktarımlardan sonra kopya tablolar yine şişebilir → gerekirse `vacuum full public.firma_liste_mv; vacuum full public.firma_arama_mv;`
  - Az kullanılan ama gerekli dizinlere dokunulmadı: `firmalar_normalize_ad_trgm_idx` (benzer firma uyarısı), `firmalar_sektor_trgm` / `firmalar_sanayi_sitesi_trgm` (üst menü arama kutusu bunları birlikte kullanıyor).
- ✅ Eski yedek/deneme tabloları silindi (05.12.2026): `yedek_ozel_kaynak_20261025`, `egitim_iletisim_deneme_20261014`, `inegol_mobilya_20261204`, `mebbis_adana`, `belediye_kurs_20261014`, `yedek_sanayi_duzeltme_20261029`, `yedek_hamzabey_kategori_20261204`, `firma_ad_yedek`, `firmalar_yedek`.
- [ ] Kullanılıp kullanılmadığı belirsiz, dokunulmadı: `mahalleler_yeni` (14 MB, kodda geçiyor), `aktarim_gecmisi` (5,4 MB), `osbuk_liste` (bağlı görünümler var), `osb_aktarim_token`, `isletmeler`, `uyeler_eski`, `alt_kategoriler`, `il_alan_kodu`, `kategoriler` (eski), `dukkanlar`.
- [ ] `osb_bos_eslesme` görünümü SECURITY DEFINER (Supabase "hata" seviyesi) → düzeltilmeli veya silinmeli.
- [ ] `firma_liste_mv` / `firma_arama_mv` herkese açık okunabiliyor; `firma_ozetleri()`, `onayli_firma_sayisi()`, `site_firmasi_var()` girişsiz çağrılabiliyor → bilerek mi kontrol edilmeli.
- [ ] Sızdırılmış şifre koruması (Supabase Auth) kapalı → açılmalı.
- [ ] Telefonu olmayan firmalar (%60) ve mahallesi bağlı olmayan firmalar (%65) tamamlanmalı.
- [ ] 92 boş alt kategori (165'ten): doldurulmalı veya sitede gizlenmeli.
- [ ] Market zincirleri eksik (CarrefourSA 0, Migros 1, A101 2, ŞOK 5). CarrefourSA sitesi Cloudflare ile otomatik erişimi engelliyor; liste kullanıcının bilgisayarındaki tarayıcıdan alınmalı.
- [ ] 7 sponsorlu özel firmanın süresi **31.12.2026**'da bitiyor → uzatılacak mı?

---

## 2026-12-05 - Eski Ümraniye projesi kaldırma

- ✅ **Yedek alındı:** eski Supabase projesi `adjjzjojyowyqwkjmane` (umraniyesanayisitesi.com) → `umraniye-yedek-2026-12-05.zip` (MSSQL betiği + 477 fotoğraf / 84 MB + ham JSON). Kullanıcıya gönderildi; yeri: `C:\kovan-portal\outsource`. Satırlar: firmalar 1886, ziyaretler 53709, users 11, auth_users 11, yorumlar 8, firma_ziyaretleri 18, reklamlar 1, site_icerikleri 1. Yedek için açılan geçici şifreli fonksiyon hemen silindi.
- ✅ Kovan'ın eski projeye bağımlılığı yok (hiçbir firma fotoğrafı/reklam/içerik oradan yüklenmiyor; kontrol edildi).
- ✅ Kod temizliği: `next.config.mjs`'ten umraniyesanayisitesi.com ve eski Supabase resim izinleri, `docs/umraniye/`, `scripts/umraniye-aktar.mjs` silindi. `outsource/` .gitignore'a eklendi. (Ümraniye ilçesi/sanayi siteleri Kovan verisidir, onlara dokunulmadı.)
- ✅ Kullanıcı sildi, kontrol edildi: Supabase'de yalnızca "kovan portal" projesi kaldı; Vercel'de `umraniye-sanayi-sitesi` ve `umss` projeleri silindi (kalan tek proje: `sesli-not`).
- [ ] Vercel → Domains listesinde `umraniyesanayisitesi.com` alan adı kaydı hâlâ duruyor (hiçbir projeye bağlı değil). Kullanıcı panelden kaldırabilir. Alan adının kendisi Natro'da kayıtlı.
- Not: Vercel'de Kovan Portal projesi henüz yok; yayın öncesi kurulacak (güvenlik raporu onayından sonra).

## 2026-12-05 - Kovan Portal Durum Raporu (analiz, değişiklik yapılmadı)

- **Firmalar:** 218.009 (26.11'de 147 bin). Onaylı 217.971, pasif 38. Kurumsal 148.123, sanayi dışı 43.506, siteli 26.380. 81 il. Sanayi sitesi 316, kategori 281.
- **İller:** İstanbul 57.121, Ankara 17.167, İzmir 14.178, Antalya 10.241 … en az Bayburt 155, Tunceli 185, Ardahan 210.
- **Ana gruplar:** Sağlık 64 bin (eczane 31 bin), Finans 42 bin (banka + ATM), Market & Gıda 42 bin, Turizm 21 bin, Eğitim 13 bin.
- **Son aktarımlar:** 26.11 ~70 bin firma; 04.12 İnegöl mobilya 660 firma. 05.12 reklam alanları aç/kapa (`reklam_alani_ayarlari`).
- **Eksikler:** telefonsuz 131.256 (%60), mahallesiz 141.489 (%65), adressiz 22.871, ilçesiz 10.542, kart fotoğraflı sadece 46.
- **Çift kayıt:** ad+il+ilçe+kategori+adres+telefon aynı ~6.046 fazla kayıt; çoğu "ZİRAAT BANKASI ATM - ÇANKAYA" gibi ATM'ler (Çankaya'da aynı adla 135).
- **Kullanım:** 1 üye, 1 ilan, 8 yorum, 13 reklam, 55 ziyaretçi oturumu, 205 firma üyeye bağlı (site henüz yayında değil).
- **Veritabanı:** 494 MB / 500 MB (ücretsiz plan). En büyükler: firmalar 185 MB, firma_liste_mv 92 MB, sokaklar 91 MB, firma_arama_mv 74 MB.
- **Güvenlik taraması (Supabase):** `mob_tel_1103` RLS kapalı (HATA), `osb_bos_eslesme` SECURITY DEFINER (HATA), 26 fonksiyonda search_path eksik, 24 tabloda RLS açık/politika yok (bilinçli: sadece sunucu erişiyor), sızdırılmış şifre koruması kapalı.

---

## 2026-10-02 - Reklam Mesajları

- ✅ Reklam Ver sayfasındaki "Mesaj Gönder" → `/iletisim?konu=reklam`; formda "📢 Reklam başvurusu" yazar, mesaj `iletisim_mesajlari.konu = reklam` olarak kaydedilir (migration `20261002100000_iletisim_mesaj_konu.sql`). Mesajlar tablosu açık anahtarla okunamıyor (401).
- ✅ Yönetici paneli "📨 Reklam Mesajları" sekmesi (`/api/admin/mesajlar`): okunmamış rozeti, Reklam / Genel / Tümü süzgeci, okundu işareti, silme.
- ✅ **E-posta:** Resend hesabı açıldı, `RESEND_API_KEY` .env.local'e eklendi (2026-10-02). Deneme ve Reklam Ver formundan gönderilen mesajın e-postası sadettinbal@gmail.com'a teslim edildi (Resend: delivered). Gönderen adres onboarding@resend.dev: bu adresle sadece Resend hesabının sahibine (sadettinbal@gmail.com) gönderilebilir. **Yayında:** aynı anahtar Vercel ortam değişkenlerine de eklenmeli; info@kovanportal.com'dan göndermek için kovanportal.com alan adı Resend'de doğrulanmalı. Not: aynı anahtarla firma/ilan bildirim e-postaları da artık gidiyor.

---

## 2026-10-02 - İlanlar 1. Aşama (güvenlik)

### Yapılanlar
- ✅ Migration `20261002060000_ilanlar_guvenlik.sql` (canlıya uygulandı): `ilanlar` tablosunda anon/authenticated yetkileri kaldırıldı (RLS politikasına dokunulmadı) → ilan verenlerin e-postaları açık anahtarla okunamıyor (401). `ilan-fotograflari` deposuna 5 MB ve sadece JPG/PNG/WEBP sınırı.
- ✅ İlan verme (`/api/ilan-ekle`): Google ile giriş zorunlu; e-posta ve ad oturumdan (formdan gelen yok sayılır); son 24 saatte en fazla 3 ilan. Kurallar `src/lib/ilanKurallari.ts`: kategori 6 türden biri, başlık 5-100, açıklama 10-3000, fiyat ≤50 karakter, telefon Türkiye numarası (0XXXXXXXXXX olarak kaydedilir).
- ✅ Fotoğraflar (`src/lib/resimKontrol.ts`): türü dosyanın ilk baytlarından anlaşılır (JPG/PNG/WEBP), her biri ≤5 MB, ilan başına ≤10; biri bile uymazsa ilan kaydedilmez. Dosya, içeriğinden anlaşılan tür ve uzantıyla kaydedilir.
- ✅ Tarayıcıda küçültme (`src/lib/resimKucult.ts`): ilan ve firma ekleme formlarında fotoğraflar seçilince en uzun kenar 1600 px, JPEG %82; konum (GPS) gibi gizli bilgiler de silinir. Toplam 4 MB'ı geçerse uyarı ve gönderim engeli.
- ✅ Yönetici: ilan silmede önce ilan, sonra fotoğraflar; silme/durum/düzenlemede 0 kayıt hatası; düzenleme sadece izinli alanları kabul eder ve aynı kurallarla kontrol eder. Bekleyen ilan sayısı sunucudan (`/api/bildirimler`).
- ✅ İlan sayfasında WhatsApp firmalardaki ortak kuralla ("9090" hatası gitti), sadece cep numarasında görünür.
- ✅ Bildirim e-postalarında kullanıcı metni kaçışlı (`src/lib/htmlKacis.ts`): ilan ekleme, firma ekleme, firma düzenleme.
- Test: 31 kontrol geçti (girişsiz/sahte e-posta/4. ilan/sahte resim/büyük dosya/11 fotoğraf/yanlış alanlar reddedildi; depo HTML ve >5 MB dosyayı doğrudan yüklemede de reddetti). Tarayıcıdaki küçültme elle denenmeli.

### 📌 İlanlar 2. Aşama
- "İlanlarım" bölümü (düzenle, satıldı olarak işaretle, sil)
- 60 günlük ilan süresi ve yenileme
- Arama motorları için ilan sayfaları (sunucuda oluşan sayfa + site haritasında tek tek ilanlar)

### 📌 Yayın öncesi
- **Fotoğrafları doğrudan depoya yükleme:** Vercel tek gönderimde ~4,5 MB'tan büyüğünü kabul etmiyor. Şimdilik tarayıcıda küçültme + 4 MB uyarısı var; kalıcı çözüm sunucunun verdiği tek kullanımlık izinle doğrudan depoya yükleme (içerik kontrolü korunarak). Firma sahibinin panelindeki ve yöneticinin fotoğraf yükleme ekranları da aynı kapsamda ele alınmalı.
- **KVKK veri sorumlusu (karar 2026-12-07):** Veri sorumlusu kullanıcının kendisi olacak (şirket yok; oğlunun Kanada şirketi seçeneği Türkiye temsilcisi + VERBİS zorunluluğu yüzünden seçilmedi). Yayından önce kullanıcıdan ad soyad + ev adresi alınıp `src/app/kvkk-aydinlatma/page.tsx` içindeki `VERI_SORUMLUSU` ve `VERI_SORUMLUSU_ADRES` doldurulacak (`TR_TEMSILCI` boş kalır), `KVKK_SURUM` güncellenecek. Gerçek kişi + küçük ölçek: VERBİS muaf. Ayrıca avukata yaptırılacak: yurt dışı aktarım (Supabase/Vercel/Google/Resend/Meta) için standart sözleşme + 5 iş günü içinde Kurul bildirimi; oğlunun siteyi Kanada'dan yönetmesi bu kapsama giriyor mu; metnin genel kontrolü.

## 2026-10-02 - Firma fotoğrafları: aynı kural

### Yapılanlar
- ✅ `firma-fotograflari` deposu: 5 MB + sadece JPG/PNG/WEBP (migration `20261002070000_firma_fotograf_deposu_siniri.sql`). Mevcut 23 dosya içerikten kontrol edildi; 22'si uygun.
- ✅ Fotoğraflar içeriğinden kontrol ediliyor (`resimleriKontrolEt` + `resimYukle`): firma ekleme (üye ve yönetici), firma sahibi paneli (`/api/firma-fotograf-guncelle`), yönetici fotoğraf yükleme (`/api/admin/foto-yukle`). Dosya seçme pencereleri sadece JPG/PNG/WEBP; Firma Ekle'deki GIF izni kaldırıldı.
- ✅ Firma sahibi paneli: sıra düzeltildi (kontrol → yükle → firmaya bağla → en son eskiyi sil). **Güvenlik açığı kapatıldı:** önceden gönderilen herhangi bir dosya adresi depodan siliniyordu; artık sadece o firmanın kendi detay fotoğrafları silinebilir.
- ✅ ÖZNUR OTO (5167) kart resmi 6,29 MB (5184×3456) → 0,33 MB (1600×1067) küçültüldü, `kart/5167-1790963114306.jpg` olarak bağlandı, sayfada göründüğü doğrulandı. Eski dosya `firma-5167-1777977527370.jpg` kullanıcı onayıyla silindi (önce hiçbir firma/reklam/bekleyen talepte kullanılmadığı doğrulandı).
- ✅ Reklam görselleri ayrı `reklam-gorselleri` deposunda (migration `20261002080000`): GIF/JPG/PNG/WEBP, 5 MB, herkese açık görüntüleme, yükleme kuralı yok (sadece sunucu, yönetici kontrolüyle). `/api/admin/reklam/foto` içerikten kontrol eder (GIF sadece reklamda).
- ✅ Eski `firma-resimleri` deposundaki "giriş yapan üye kendi klasörüne yükler" kuralı kaldırıldı (migration `20261002090000`); 5 dosyaya dokunulmadı. Artık depo sisteminde hiç yükleme kuralı yok; tüm yüklemeler sunucudan.
- Test: 15 + 9 kontrol geçti (üye eski depoya ve reklam deposuna doğrudan yükleyemiyor; reklam deposu HTML/SVG/5 MB üstünü reddediyor).

### 📌 Yapılacak
- **ZOR OTOMOTİV reklamı (id 13, video):** görseli `firma-fotograflari/reklam/1783870663418-228500.png` depoda yok (Ümraniye'den aktarılmamış). Kullanıcı görseli Reklam Yönetimi'nden yeniden yükleyecek.

---

## 2026-10-02 - Özel Firmalar: iki ayrı etiket

### Yapılanlar
- ✅ **⭐ Müşteri Favorisi** (otomatik): en az 3 görünür yorum ve %90+ olumlu (`src/lib/ozelFirma.ts` → `musteriFavorisiMi`, puan özeti veritabanında). Yeşil etiket.
- ✅ **💎 Özel Firma · Sponsorlu** (ücretli): yönetici Firma Yönetimi'nde başlangıç ve bitiş tarihiyle verir (`firmalar.ozel_baslangic / ozel_bitis`, migration `20261002050000_ozel_firma_sureli.sql`). Başlangıç günü 00:00, bitiş günü 23:59 (Türkiye saati). Süre kontrolü okuma anında (`sponsorluMu`, `aktifSponsorlar`); zamanlanmış iş yok, süre bitince etiket hemen kalkar. Sunucu (`/api/admin/firma-guncelle`) iki tarihi zorunlu tutar, bitiş başlangıçtan sonra olmalı; "Özel firmalığı kaldır" tarihleri siler.
- ✅ Mevcut 7 özel firma (kullanıcı kararı): 2026-10-02'den 2026-12-31 23:59'a kadar.
- ✅ Ana sayfa "Özel Firmalar": sadece süresi devam eden sponsorlular, 6'dan fazlaysa her açılışta karışık 6'sı. Hiç yoksa "💎 Firmanızı burada öne çıkarın → Reklam Ver" kutusu.
- ✅ Özel Firmalar sayfası iki bölüm: 💎 Özel Firmalar (sponsorlu) ve ⭐ Müşteri Favorileri. Konuma Göre Ara'da süresi devam eden sponsorlular başta.
- Firmalar sayfası sıralaması değişmedi (puanla öne çıkanlar + sayfa sabitleme).
- Test: 23 kontrol geçti (süresi dolan / başlamayan / kapatılan firma etiket almıyor, boş durum kutusu, 7 firmanın tarihleri bozulmadı).

### 📌 Sonra bakılacak
- **Sayfa sabitleme (`hedef_sayfa`) de ücretli olursa ona da başlangıç/bitiş süresi eklenecek.** Şimdilik süresiz; 7 özel firmanın 5'i 1. sayfaya da sabitli.

---

## 2026-10-02 - Puanlama Sistemi 2. Aşama

### Yapılanlar
- ✅ Migration `20261002040000_puanlama_asama2.sql` (canlıya uygulandı; DROP/DELETE/"or replace" yok).
- ✅ **Firma yanıtı:** `yorumlar.cevap / cevap_tarihi / cevap_guncelleme_tarihi / cevap_gizli`. Firma sahibi her yoruma tek yanıt yazar, düzenler, boş kaydederek siler (`PUT /api/yorum/cevap`, 2-1000 karakter). Firma sayfasında yorumun altında "Firma yanıtı". Yönetici gizler/gösterir (`/api/admin/yorum-cevap-gizle`); gizli yanıt ziyaretçiye hiç gönderilmez, sahip "gizlendi" notuyla görür; düzenleme/silme gizliliği kaldırmaz.
- ✅ **Şikâyet:** `yorum_sikayetleri` tablosu (RLS açık, politika yok, anon/authenticated yetkisi yok). Giriş yapmış üye ve firma sahibi sebep seçerek şikâyet eder (`POST /api/yorum/sikayet`); aynı kişi aynı yorumu bir kez (unique), kendi yorumunu ve gizli yorumu şikâyet edemez. Yönetici "🚩 Şikâyetler" sekmesinde yorumu gizler (şikâyetler "gizlendi") veya reddeder (yorum kalır, şikâyetler "reddedildi") — `/api/admin/sikayetler`. Yorum silinince şikâyetleri de silinir.
- ✅ **Panel içi bildirim:** `yorum_bildirim_gorulme` (kişi + kapsam başına son bakılan zaman; RLS açık, dışarıya kapalı). Yönetici "🔔 Yeni Yorumlar" sekmesi (rozetli), firma sahibi profil sayfasında "Yeni yorumlar" kutusu + üst menüde rozet (`/api/bildirimler`). Düzenlenen yorumlar "yeni" sayılmaz; ilk açılışta tüm yorumlar yeni görünür.
- Test: 3 geçici kullanıcıyla 34 kontrol geçti; açık anahtarla yeni tablolar okunamıyor/yazılamıyor (401).
- Yönetici tarafı elle denendi; bunun için eklenen "DENEME FİRMASI (silinecek)" (id 5434) ve 3 yorumu, 1 yanıtı, 3 şikâyeti, 1 ziyaret kaydı silindi (doğrulandı: kalan 0; toplam yorum 8, onaylı firma 1898).

### 📌 Yayın sonrası
- Yeni yorum / şikâyet için e-posta bildirimi (firma sahibine ve yöneticiye). RESEND_API_KEY ve gönderen alan adı gerekli.

---

## 2026-10-02 - Puanlama Sistemi 1. Aşama

### Yapılanlar
- ✅ Migration `20261002030000_puanlama_asama1.sql` (canlıya uygulandı, tek işlem; DROP / "or replace" yok).
- ✅ **E-posta gizliliği:** `yorumlar` tablosunda anon/authenticated yetkileri kaldırıldı (RLS politikasına dokunulmadı). Açık anahtarla okuma artık `401 permission denied`. Tüm okuma/yazma sunucuda service role ile.
- ✅ **Puan özeti veritabanında:** `firmalar.yorum_sayisi / ortalama_puan / olumlu_yuzde`; `yorumlar` değişince `yorumlar_puan_ozeti` tetikleyicisi `firma_puan_ozeti_guncelle()` ile yeniden hesaplar (gizli yorumlar sayılmaz). Sayfalar artık tüm yorumları çekmiyor → 1000 satır sınırı yok.
- ✅ `yorumlar.gizli` (yönetici gizler; sitede görünmez, puana katılmaz) ve `yorumlar.guncelleme_tarihi` ("düzenlendi").
- ✅ Üye: `/api/yorum` POST/PATCH/DELETE — kendi değerlendirmesini ekler, düzenler, siler; firma sayfasında "Sizin değerlendirmeniz" kartı (7 dil). Kurallar `src/lib/yorumlar.ts`: sadece onaylı firmaya, sahibi kendine puan veremez, puan 1-5 tam sayı, yorum 10-2000 karakter.
- ✅ Yönetici: sahte isimle yorum ekleme ve yorum düzenleme KALDIRILDI (`/api/admin/yorum-ekle`, `/api/admin/yorum-guncelle`, eski `/api/yorum-ekle` silindi). Sadece Gizle/Göster (`/api/admin/yorum-gizle`) ve Sil; listede e-posta ve "Gizli" etiketi görünür (`/api/admin/yorumlar`).
- ✅ Firmalar sıralamasında öne çıkma: en az 3 yorum + %75 olumlu (`ONE_CIKMA_EN_AZ_YORUM`). Özel Firmalar: en az 3 yorum + %90 olumlu, veritabanı özetinden.
- Test: 2 geçici kullanıcı + test firmalarıyla 41 kontrol + sıralama testi geçti; firma silinince yorumlar tetikleyiciyle hatasız silindi. Test kayıtları temizlendi.

### 📌 Puanlama 2. Aşama (sonraya bırakıldı)
- Yeni yorum bildirimi (firma sahibine ve yöneticiye e-posta)
- Firma sahibinin yorumlara cevap yazabilmesi
- Yorum şikâyet ("bildir") butonu

- ✅ Firmalar sayfası: öne çıkanlar (≥3 yorum, %75+ olumlu) her gün 1. sayfanın başında sabit; günlük sayfa kaydırma (her gece 1→2, 2→3, ..., son→1) sadece geri kalan firmalara uygulanıyor. Yöneticinin `hedef_sayfa` ile sabitlediği firmalar yine kendi sayfalarının en başında (öne çıkanlardan da önce). Test: 1892 firmanın tamamı sayfalarda tam birer kez görünüyor.
- ✅ Sayfa sabitleme düzeltmesi: istenen sayfa listede yoksa sabitli firma son sayfanın başına konuyor (ör. siteli + 99'luk görünüm 19 sayfa → AYDIN AMORTİSÖR 19. sayfanın başında). Arama, sanayi sitesi ve kategori süzgeçlerinde sabitleme dikkate alınmıyor; firma normal sırasında çıkıyor. Önceden 20. sayfaya sabitli AYDIN AMORTİSÖR Kadosan listesinde ve adıyla aramada hiç görünmüyordu.

---

## 2026-10-02 - Firma WhatsApp Alanı

### Yapılanlar
- ✅ `firmalar.whatsapp` sütunu eklendi (canlı veritabanına uygulandı). Migration: `supabase/migrations/20261002010000_firma_whatsapp.sql`.
- ✅ Alan numara (05xx..., 905xx..., +90...) veya WhatsApp Business linki kabul ediyor. Sadece `wa.me`, `api.whatsapp.com`, `whatsapp.com` (ve `www.`) adreslerine izin var; başka site, `javascript:` vb. reddediliyor.
- ✅ Kontrol hem formda hem sunucuda yapılıyor (`src/lib/whatsapp.ts` → `whatsappKontrol`): Firma Ekle (`/api/firma-ekle`), firma sahibi düzenleme (`/api/firma-duzenle`), admin düzenleme (`/api/admin/firma-guncelle`).
- ✅ Firma sayfasındaki buton "WhatsApp ile Yaz" oldu (7 dil, `whatsappBtn`). Numara → `https://wa.me/90...`, link → doğrudan link. Alan boşsa mobil telefonun ilk numarası kullanılıyor.
- ✅ Formlarda alan açıklaması: "WhatsApp numarası veya WhatsApp Business linki". Mobil Telefon'daki "(WhatsApp için)" kaldırıldı.
- ✅ Düzeltilen hata: Boşluklu ("0539 836 82 86") veya virgülle birden fazla yazılmış mobil numaralarda WhatsApp/Ara butonları bozuk adrese gidiyordu; artık ilk numara düzgün alınıyor (`ilkNumara`).

## 2026-10-02 - Firma Silme ve Yayından Kaldırma

### Sorunun tespiti
- Admin silme zaten sunucuda, admin kontrolü + service role ile yapılıyordu (RLS sebebi değildi). Son 24 saatte Supabase'e hiç firma silme isteği ulaşmamıştı; istek sitede takılıyordu, kesin sebep bulunamadı. Yeni sürümde her hata ekranda yazıyor.
- Eski koddaki hatalar: fotoğraflar firmadan ÖNCE siliniyordu (silme başarısızsa fotoğraflar gidiyordu); silinen satır sayısına bakılmıyordu; firma sahibi silmesinde `kullanici_email` boş olan firmayı giriş yapmış herkes silebiliyordu.

### Yapılanlar
- ✅ `onay_durumu`na `'pasif'` eklendi (migration `20261002020000_firma_pasif_durumu.sql`, tek ifade, canlıya uygulandı). RLS'e dokunulmadı: mevcut SELECT politikası herkese sadece `onaylandi` gösterdiği için pasif firma sitede her yerden kendiliğinden kayboluyor.
- ✅ Ortak sunucu kodu `src/lib/firmaSilme.ts`: önce firma silinir, silinen satır 0 ise hata, fotoğraflar ancak sonra silinir. Ad kontrolü `src/lib/firmaAdEslesme.ts` (hem pencere hem sunucu).
- ✅ Onay penceresi `src/components/FirmaSilPenceresi.tsx`: bağlı yorum/fotoğraf/ziyaret sayısını gösterir, firma adı aynen yazılmadan silmez (7 dil).
- ✅ Admin: "⏸ Yayından kaldır" / "↩ Yayına geri al" (`/api/admin/firma-durum`, artık `pasif` kabul ediyor ve 0 satır kontrolü var) + "🗑️ Kalıcı sil" (`/api/admin/firma-sil`).
- ✅ Firma sahibi (`/profil`): "Yayından kaldır", "Tekrar yayına gönder" (pasif → beklemede, yönetici onaylayınca yayına girer), "Kalıcı sil" (`/api/firma-sil-kullanici` GET/DELETE/PATCH). Sahip artık onaylı firmasını da kalıcı silebiliyor.
- Kalıcı silmede: yorumlar/puanlar CASCADE ile silinir; ziyaret kayıtları kalır (`firma_id` NULL); kart + detay fotoğrafları Storage'dan silinir; firma_talepleri/ilanlar/reklamlar etkilenmez.

### 📌 Sonra bakılacak
- **Sahipsiz 3 fotoğraf:** `firma-fotograflari` deposunda hiçbir firmanın `fotograf_url`/`detay_fotograflar` alanında geçmeyen 3 dosya var (toplam 23 dosyadan). Kullanıcı isteğiyle şimdilik dokunulmadı; ileride temizlenebilir.
- `firma-durum` route'unda: yeniden gönderilmiş (`yeniden_gonderildi`) bir firma reddedilirse kayıt siliniyor ama fotoğrafları Storage'da kalıyor (eski davranış, değiştirilmedi).

---

## 2026-10-01 - Bugünkü Çalışmalar

### Yapılanlar
- ✅ Debug klasörü temizliği (`src/app/api/debug-firmalar/` silindi)
- ✅ Kategori yönetimi için yapılan deneme kodları geri alındı
- ✅ Git working tree temizlendi

### Tespit Edilen Sorun
**Admin Paneli - Kategori Düzenleme/Silme Çalışmıyor**
- **Sebep:** Supabase'de `kategoriler` ve `alt_kategoriler` tablolarında RLS açık
- Sadece SELECT politikası var
- Tarayıcıdan anon key ile UPDATE/DELETE sessizce 0 satır etkiliyor
- RLS politikalarına dokunulmayacak

### Sırada Ne Var?

### ✅ Kategoriler Veritabanına Taşındı (aynı gün, sonradan yapıldı)
- Yeni tablo `firma_kategorileri` (ad, tip, ust_kategori_id, sira, aktif). Herkes okur, yazma sadece sunucu (service role).
- 213 kategori: Sanayi Sitesi 61, Sanayi Dışı 13 ana + 42 alt, Kurumsal 12 ana + 85 alt.
- `firmalar.kategori_id` ve `firmalar.firma_tipi` eklendi; 1889 firmanın hepsi bağlandı. `sektor` yazısı duruyor (kategori adıyla eşit tutuluyor).
- 3 hastane → Kurumsal › SAĞLIK › Hastaneler. "ÇAĞ OCAĞI" yazım hatalı 43 firma → "ÇAY OCAĞI" kategorisi.
- Yönetici paneli Kategori Yönetimi yeniden yazıldı (`/api/admin/kategoriler`, yönetici kontrolü). İçinde firma/alt kategori olan kategori silinemez.
- Firma Ekle formu, firmalar sayfası süzgeci ve ana sayfa sağ menü kategorileri tablodan okuyor.
- Migration dosyaları: `supabase/migrations/20261001010000..030000`.

#### (Eski not) Kategorileri Veritabanına Taşıma Planı (yukarıda yapıldı)
Şu an kategoriler kod içinde sabit listeler halinde:
- `SEKTORLER_SITELI` (sanayi sitesi kategorileri)
- `TUM_SANAYI_DISI_ALT_KATEGORILER` (sanayi dışı kategoriler)
- `TUM_KURUMSAL_ALT_KATEGORILER` (kurumsal kategoriler)

**Hedef:** Bu listeleri veritabanına taşımak

**Gerekli Adımlar:**
1. Service role key ile çalışan admin API route'ları oluşturmak
2. İstek yapanın admin olduğunu kontrol etmek (`/api/auth/me` mantığı)
3. Kategori ekleme/düzenleme/silme işlemlerini service role ile yapmak
4. Silme politikası kararı (firmalar "DİĞER"e mi taşınsın, yoksa silme engellensin mi?)
5. Alt kategori politikası kararı (ana kategori silinince ne olsun?)

**NOT:** Bu görev kullanıcı talebi üzerine iptal edildi. İleriki bir tarihte yeniden ele alınabilir.

### 📌 Yayına Girince Yapılacaklar
- **Ana sayfa üst şerit reklamı (AdSense):** Şu an geçici olarak sağ menüdeki AdSense birimi (`7684004731`) kullanılıyor. Site yayına girince AdSense'te yatay şerit için yeni bir görüntülü reklam birimi açılacak; kullanıcı numarasını verecek → `src/components/AnasayfaBanner.tsx` içindeki `ADSENSE_SLOT` değiştirilecek.

---

## Genel Sistem Notları

### Git Senkronizasyonu
- İki bilgisayar arası senkronizasyon: dükkan PC + ev laptop
- Her oturum başında `git pull` zorunlu
- Çakışma durumunda kullanıcıya danışılacak

### Admin Yetkilendirme
- Admin kontrolü: `users` tablosunda `google_id` ile kullanıcı bulunup `role === 'admin'` kontrolü yapılıyor
- Service role key sadece sunucu tarafında kullanılıyor
- Environment variable: `SUPABASE_SERVICE_ROLE_KEY`
