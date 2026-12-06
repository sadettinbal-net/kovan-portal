import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";
import FirmaKart from "@/components/FirmaKart";
import VideoReklam from "@/components/VideoReklam";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { cookies } from "next/headers";
import { translations } from "@/lib/translations";
import { siteVeAltSiteAdlari } from "@/lib/sanayiSiteleri";
import type { Lang } from "@/lib/translations";
import KategoriSuzgeci from "@/components/KategoriSuzgeci";
import RightSidebarWrapper from "@/components/RightSidebarWrapper";
import { ONE_CIKMA_EN_AZ_YORUM } from "@/lib/yorumlar";
import { aktifKategoriler, adinKategoriIdleri, saglikUyarisi, KATEGORI_TIPI, type FirmaTipi } from "@/lib/firmaKategorileri";
import AcilUyari from "@/components/AcilUyari";
import SonListeKaydet from "@/components/SonListeKaydet";
import { grupBul, grubunKategorileri } from "@/lib/kategoriGruplari";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    il?: string;
    ilce?: string;
    mahalle?: string;
    sokak?: string;
    site?: string;
    sanayi_sitesi?: string;
    firma_tipi?: string;
    kategori?: string;
    grup?: string;
    ara?: string;
    sayfa?: string;
    limit?: string;
  }>;
}

// Türkçe karakterleri normalize et, noktalama temizle
function norm(s: string): string {
  return s
    .replace(/İ/g, "I").replace(/ı/g, "i")
    .replace(/Ş/g, "S").replace(/ş/g, "s")
    .replace(/Ğ/g, "G").replace(/ğ/g, "g")
    .replace(/Ü/g, "U").replace(/ü/g, "u")
    .replace(/Ö/g, "O").replace(/ö/g, "o")
    .replace(/Ç/g, "C").replace(/ç/g, "c")
    .replace(/[.,!?;:()\-]/g, " ")
    .toLowerCase();
}

function tokenize(s: string): string[] {
  return norm(s).split(/\s+/).filter((t) => t.length > 1);
}

const LIMIT_OPTIONS = [21, 51, 99];
const DEFAULT_LIMIT = 21;

function buildUrl(params: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) q.set(k, v);
  }
  const s = q.toString();
  return `/firmalar${s ? `?${s}` : ""}`;
}

export default async function FirmalarPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const lang = ((await cookies()).get("lang")?.value ?? "tr") as Lang;
  const t = translations[lang];
  const { il, ilce, mahalle, sokak, site, sanayi_sitesi, firma_tipi, kategori, ara } = searchParams;
  // Ana sayfa Kategoriler bölümündeki grup kartı (ör. "Oto Tamir & Bakım"); tek kategori seçiliyse o geçerli
  const grupObj = kategori ? undefined : grupBul(searchParams.grup);
  const grup = grupObj?.slug;
  // Sağ menüden Sanayi Dışı ya da Kurumsal firmalar açıldıysa (sağda ve solda 3'er reklam paneli çıkar)
  const tipSayfasi = !site && (firma_tipi === "sitesiz" || firma_tipi === "kurumsal" || sanayi_sitesi === "yok");
  const mahalleId = parseInt(mahalle || "") || null;
  const sokakId = parseInt(sokak || "") || null;
  const rawLimit = parseInt(searchParams.limit || "") || DEFAULT_LIMIT;
  const limit = LIMIT_OPTIONS.includes(rawLimit) ? rawLimit : DEFAULT_LIMIT;
  const sayfa = Math.max(parseInt(searchParams.sayfa || "") || 1, 1);

  // Türkiye saatine göre (UTC+3) günlük rotasyon — her gece 00:00'da sayfalar bir ileri kayar
  const gunSayisi = Math.floor((Date.now() + 3 * 60 * 60 * 1000) / (1000 * 60 * 60 * 24));

  // Firma listesi iki aşamada çekilir (118 bin+ kayıtta sayfa dakikalarca sürüyordu):
  //  1) Süzgeçlere (ve aramaya) uyan firmaların sıralaması veritabanı fonksiyonlarından (firma_liste / firma_ara_aday),
  //  2) Ekranda gösterilecek sayfanın firmalarının tam bilgisi (en fazla limit + sabitlenenler kadar).
  // Süzgeçler (veritabanı fonksiyonlarına parametre olarak gider)
  const listeParam: Record<string, unknown> = {};

  if (il) listeParam.il = il;
  // Anasayfa aramasındaki konum seçimi
  if (ilce) listeParam.ilce = ilce;
  if (mahalleId) listeParam.mahalle_id = mahalleId;
  if (sokakId) listeParam.sokak_id = sokakId;

  // Konum etiketi için mahalle ve sokak adları
  const [mahalleSonuc, sokakSonuc] = await Promise.all([
    mahalleId
      ? supabase.from("mahalleler_yeni").select("mahalle_adi").eq("mahalle_id", mahalleId).limit(1).maybeSingle()
      : Promise.resolve({ data: null }),
    sokakId
      ? supabase.from("sokaklar").select("sokak_adi").eq("sokak_id", sokakId).limit(1).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const mahalleAdi = (mahalleSonuc.data as { mahalle_adi?: string } | null)?.mahalle_adi;
  const sokakAdi = (sokakSonuc.data as { sokak_adi?: string } | null)?.sokak_adi;
  const konumYazisi = ilce ? [sokakAdi, mahalleAdi, ilce, il].filter(Boolean).join(", ") : "";

  // Kategoriler firma_kategorileri tablosundan (süzgeç listesi ve kategori → kategori_id çevirisi)
  const kategoriListesi = await aktifKategoriler(supabase);

  // Firma tipi filtresi (yeni sistem)
  if (firma_tipi === "siteli") {
    listeParam.firma_tipi = "siteli";
  } else if (firma_tipi === "sitesiz") {
    // Sanayi sitesi dışı firmalar
    listeParam.firma_tipi = "sitesiz";
  } else if (firma_tipi === "kurumsal") {
    // Kurumsal firmalar
    listeParam.firma_tipi = "kurumsal";
  } else if (sanayi_sitesi === "yok") {
    // Eski sistem uyumluluğu
    listeParam.eski_sitesiz = true;
  }

  // Üst site seçildiyse içindeki sitelerin firmaları da gelir
  if (site) {
    const siteAdlari = await siteVeAltSiteAdlari(site);
    listeParam.siteler = siteAdlari;
  }
  // Süzgeç listesinde yalnızca seçili konumda (il, ilçe, mahalle, sokak, site, firma tipi) firması olan kategoriler görünür.
  // Kategori süzgeci eklenmeden önce başlatılır ki diğer kategoriler de seçilebilsin; firma listesiyle aynı anda çalışır.
  const doluKategoriSozu = supabase.rpc("firma_kategori_adetleri", { p: { ...listeParam } });
  // Kategori: ana kategori seçildiyse alt kategorilerindeki firmalar da gelir. Tabloda olmayan bir ad gelirse eski sektör yazısıyla aranır.
  let kategoriIdleri: number[] = [];
  if (kategori) {
    const tip = firma_tipi && firma_tipi in KATEGORI_TIPI ? KATEGORI_TIPI[firma_tipi as FirmaTipi] : undefined;
    kategoriIdleri = adinKategoriIdleri(kategoriListesi, kategori, tip);
    const idler = kategoriIdleri;
    if (idler.length) listeParam.kategori_idler = idler;
    else listeParam.sektor = kategori;
  } else if (grupObj) {
    listeParam.kategori_idler = grubunKategorileri(grupObj, kategoriListesi).map((k) => k.id);
  }
  // Boş kategorileri süzgeçten çıkar (ana kategori, altlarından biri doluysa kalır; seçili kategori hep kalır)
  // Kategori numarası → firma sayısı; ana kategorinin sayısı kendisi + alt kategorileri
  const kategoriSayilari = await doluKategoriSozu.then(({ data, error }) => {
    if (error || !data) return null;
    const m = new Map<number, number>();
    for (const [id, adet] of Object.entries(data as Record<string, number>)) m.set(Number(id), Number(adet));
    return m;
  });
  const kategoriAdedi = (k: { id: number }) =>
    (kategoriSayilari?.get(k.id) ?? 0) +
    kategoriListesi.filter((a) => a.ust_kategori_id === k.id).reduce((t, a) => t + (kategoriSayilari?.get(a.id) ?? 0), 0);
  const suzgecKategorileri = kategoriSayilari
    ? kategoriListesi.filter((k) => kategoriAdedi(k) > 0 || kategoriIdleri.includes(k.id))
    : kategoriListesi;
  const suzgecSayilari: Record<number, number> | undefined = kategoriSayilari
    ? Object.fromEntries(suzgecKategorileri.map((k) => [k.id, kategoriAdedi(k)]))
    : undefined;
  // Sağlık kategorisi listeleniyorsa firma listesinin üstünde 112 uyarısı
  const acilUyari = saglikUyarisi(kategoriListesi, kategoriIdleri);

  // 1. aşama: sıralama için gereken hafif bilgiler (arama varsa aranan alanlar da)
  const TAM_ALANLAR = "id, ad, sahip, sektor, sanayi_sitesi, adres, telefon, hizmetler, ozel_firma, fotograf_url, hedef_sayfa, yorum_sayisi, ortalama_puan, olumlu_yuzde, ozel_baslangic, ozel_bitis, kullanici_email";
  const tumFirmalarArr: import("@/lib/supabase").Firma[] = [];
  const aramaKelimeleri = ara ? tokenize(ara) : [];
  if (!aramaKelimeleri.length) {
    // Arama yoksa (veya aranan kelime çok kısaysa): veritabanı ad sırasındaki id listesini ve sıralamayı etkileyen az sayıdaki firmayı tek seferde döndürür
    const { data } = await supabase.rpc("firma_liste", { p: listeParam });
    const sonuc = (data || { idler: [], ozel: [] }) as { idler: number[]; ozel: [number, string | null, number | null, number | null, number | null][] };
    const ozel = new Map(sonuc.ozel.map(([id, sektor, hedef_sayfa, yorum_sayisi, olumlu_yuzde]) => [id, { sektor, hedef_sayfa, yorum_sayisi, olumlu_yuzde }]));
    for (const id of sonuc.idler) {
      const o = ozel.get(id);
      tumFirmalarArr.push({ id, sektor: o?.sektor ?? null, hedef_sayfa: o?.hedef_sayfa ?? null, yorum_sayisi: o?.yorum_sayisi ?? 0, olumlu_yuzde: o?.olumlu_yuzde ?? null } as unknown as import("@/lib/supabase").Firma);
    }
  } else {
    // Arama varsa: veritabanı süzgeçlere uyan ve aranan kelimelerin hepsini içeren adayları ad sırasıyla döndürür;
    // kesin eşleştirme (hizmetlerde tam kelime vb.) aşağıdaki arama süzgecinde yapılır
    const { data } = await supabase.rpc("firma_ara_aday", { p: listeParam, kelimeler: aramaKelimeleri });
    type Aday = [number, string, string | null, string | null, string | null, string[] | null, number | null, number | null, number | null];
    for (const [id, ad, sahip, sektor, sanayi_sitesi, hizmetler, hedef_sayfa, yorum_sayisi, olumlu_yuzde] of (data || []) as Aday[]) {
      tumFirmalarArr.push({ id, ad, sahip, sektor, sanayi_sitesi, hizmetler: hizmetler || [], hedef_sayfa, yorum_sayisi: yorum_sayisi ?? 0, olumlu_yuzde } as unknown as import("@/lib/supabase").Firma);
    }
  }

  // Puan özetleri (yorum sayısı, ortalama, olumlu oranı) veritabanında hesaplanıp firma kaydında tutuluyor.
  type FirmaWithStats = import("@/lib/supabase").Firma;
  const firmalarWithStats: FirmaWithStats[] = [...tumFirmalarArr];

  // Sıralama: en az ${ONE_CIKMA_EN_AZ_YORUM} yorumu olup %75+ olumlu olanlar öne (olumlu oranına göre azalan), geri kalanlar alfabetik (DB sırası)
  const oneCikar = (f: FirmaWithStats) =>
    (f.yorum_sayisi ?? 0) >= ONE_CIKMA_EN_AZ_YORUM && f.olumlu_yuzde != null && f.olumlu_yuzde >= 75;
  // Sanayi sitesi seçildiyse sitenin yönetimi listede hep en üstte
  const yonetim = (f: FirmaWithStats) => !!site && f.sektor === "SANAYİ SİTESİ YÖNETİMİ";
  firmalarWithStats.sort((a, b) => {
    if (yonetim(a) !== yonetim(b)) return yonetim(a) ? -1 : 1;
    const aOne = oneCikar(a);
    const bOne = oneCikar(b);
    if (aOne && !bOne) return -1;
    if (!aOne && bOne) return 1;
    if (aOne && bOne) return (b.olumlu_yuzde || 0) - (a.olumlu_yuzde || 0);
    return 0; // DB'den alfabetik geldi, stable sort koruyor
  });

  let firmalar: FirmaWithStats[] = firmalarWithStats;

  if (ara) {
    const tokens = tokenize(ara);
    if (tokens.length > 0) {
      // Ad, sektör, site ve sahipte kelime parçası yeter; hizmetlerde (çoğu uzun tanıtım yazısı) tam kelime aranır.
      // Yoksa "Hayat Şifa Hastanesi" araması, hizmetlerinde "hayata", "şifa", "hastanesi" geçen başka bir hastaneyi bulur.
      firmalar = firmalar.filter((f) => {
        const haystack = [norm(f.ad), norm(f.sektor || ""), norm(f.sanayi_sitesi || ""), norm(f.sahip || "")].join(" ");
        const hizmetKelimeleri = new Set((f.hizmetler || []).flatMap(tokenize));
        return tokens.every((t) => haystack.includes(t) || hizmetKelimeleri.has(t));
      });
    }
  }

  // Sayfa sabitleme: hedef_sayfa dolu firmalar ilgili sayfanın başına eklenir; o sayfa yoksa son sayfanın başına.
  // Arama, sanayi sitesi ve kategori süzgeçlerinde sabitleme dikkate alınmaz, firma normal sırasında görünür.
  const sabitlemeGecerli = !ara && !site && !kategori && !grup;
  const hedefSayfa = (f: FirmaWithStats) => (sabitlemeGecerli ? f.hedef_sayfa ?? null : null);
  const sabitFirmalar = firmalar.filter(f => hedefSayfa(f));
  const normalFirmalar = firmalar.filter(f => !hedefSayfa(f));

  const toplamFirma = normalFirmalar.length;
  // Ekranda yazan toplam: sayfaya sabitlenmiş firmalar dahil bütün firmalar (kenar menüdeki sayıyla aynı)
  const gosterilenToplam = firmalar.length;
  const toplamSayfa = Math.max(Math.ceil(toplamFirma / limit), 1);
  const gecerliSayfa = Math.min(sayfa, toplamSayfa);

  // Öne çıkanlar (sıralamada zaten başta) her gün 1. sayfanın başında sabit durur.
  // Günlük rotasyon sadece geri kalanlara uygulanır: her gece yarısı sayfa blokları bir ileri kayar (1→2, 2→3, ..., son→1).
  const oneCikanlar = normalFirmalar.filter(f => yonetim(f) || oneCikar(f));
  const geriKalan = normalFirmalar.filter(f => !yonetim(f) && !oneCikar(f));
  const kalanSayfa = Math.max(Math.ceil(geriKalan.length / limit), 1);
  const kaydirma = ((kalanSayfa - (gunSayisi % kalanSayfa)) % kalanSayfa) * limit;
  const siraliFirmalar = [...oneCikanlar, ...geriKalan.slice(kaydirma), ...geriKalan.slice(0, kaydirma)];
  const gercekBaslangic = (gecerliSayfa - 1) * limit;

  const sayfadakiSabitler = sabitFirmalar.filter(f => Math.min(hedefSayfa(f)!, toplamSayfa) === gecerliSayfa);
  const normalSayfaFirmalar = siraliFirmalar.slice(gercekBaslangic, gercekBaslangic + limit);
  const sayfaFirmaOzetleri = [...sayfadakiSabitler, ...normalSayfaFirmalar];

  // 2. aşama: yalnızca bu sayfada gösterilecek firmaların tam bilgisi (sıra korunur)
  const sayfaIdleri = sayfaFirmaOzetleri.map((f) => f.id);
  const { data: tamKayitlar } = sayfaIdleri.length
    ? await supabase.from("firmalar").select(TAM_ALANLAR).in("id", sayfaIdleri)
    : { data: [] };
  const tamHarita = new Map(((tamKayitlar || []) as unknown as FirmaWithStats[]).map((f) => [f.id, f]));
  const sayfaFirmalar = sayfaIdleri.map((id) => tamHarita.get(id)).filter((f): f is FirmaWithStats => !!f);

  const baslik = site || kategori || grupObj?.ad || (ara ? t.resultsFor(ara) : konumYazisi || il || t.allCompanies);

  // URL oluşturucu — mevcut filtreleri korur
  const url = (extra: Record<string, string | undefined>) =>
    buildUrl({ il, ilce, mahalle, sokak, site, firma_tipi, kategori, grup, ara, limit: String(limit), ...extra });

  // Sayfa numarası listesi (max 7 sayfa göster)
  const sayfaNumaralari = () => {
    const pages: (number | "...")[] = [];
    if (toplamSayfa <= 7) {
      for (let i = 1; i <= toplamSayfa; i++) pages.push(i);
    } else {
      pages.push(1);
      if (gecerliSayfa > 3) pages.push("...");
      for (let i = Math.max(2, gecerliSayfa - 1); i <= Math.min(toplamSayfa - 1, gecerliSayfa + 1); i++) pages.push(i);
      if (gecerliSayfa < toplamSayfa - 2) pages.push("...");
      pages.push(toplamSayfa);
    }
    return pages;
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-6">
      {/* Bu listenin adresini (kategori, sayfa) hatırlar; firma detayından "Firmalar" ile buraya dönülür */}
      <Suspense fallback={null}>
        <SonListeKaydet />
      </Suspense>
      <div className="flex flex-col md:flex-row gap-4">
        <Suspense fallback={<div className="w-64 animate-pulse bg-gray-200 rounded-lg h-96" />}>
          {/* Bir sanayi sitesi seçiliyken sağda ve solda 3'er reklam paneli (Reklam Yönetimi → "Sanayi sitesi sayfası");
              Sanayi Dışı / Kurumsal firmalar listelenirken de 3'er panel (Reklam Yönetimi → "Sanayi dışı / Kurumsal sayfası");
              diğer durumlarda (Firmalar sayfası) yine 3'er panel (Reklam Yönetimi → "Firmalar sayfası") */}
          <Sidebar il={il} {...(site ? { ekReklamSayisi: 3, ekReklamKonumu: "site_sol" as const } : tipSayfasi ? { ekReklamSayisi: 3, ekReklamKonumu: "tip_sol" as const } : { ekReklamSayisi: 3, ekReklamKonumu: "firmalar_sol" as const })} />
        </Suspense>

        <div className="flex-1 min-w-0">
          {/* Breadcrumb */}
          <nav className="text-sm text-gray-500 mb-4">
            <Link href="/" className="hover:text-[#1a3a6b]">{t.breadHome}</Link>
            <span className="mx-2">›</span>
            <span className="text-gray-700">{t.breadCompanies}</span>
            {(site || kategori || grupObj) && (
              <>
                <span className="mx-2">›</span>
                <span className="text-[#1a3a6b] font-medium">{site || kategori || grupObj?.ad}</span>
              </>
            )}
          </nav>

          {/* Header — filtre + sayfa başına seçici */}
          <div className="bg-white border border-[#dde3ec] rounded-lg px-4 py-3 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-bold text-[#1a3a6b] text-lg">{baslik}</h1>
              <p className="text-gray-500 text-xs mt-0.5">
                {t.showing((gecerliSayfa - 1) * limit + 1, Math.min(gecerliSayfa * limit, gosterilenToplam), gosterilenToplam)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <Suspense fallback={null}>
                <KategoriSuzgeci kategoriler={suzgecKategorileri} sayilar={suzgecSayilari} />
              </Suspense>
              <span className="text-gray-500 text-xs">{t.perPage}</span>
              <div className="flex gap-1">
                {LIMIT_OPTIONS.map((l) => (
                  <Link
                    key={l}
                    href={url({ limit: String(l), sayfa: "1" })}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      limit === l
                        ? "bg-[#1a3a6b] text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {l}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Aktif filtreler */}
          {(site || kategori || grupObj || ara || konumYazisi) && (
            <div className="flex flex-wrap gap-2 mb-4">
              {konumYazisi && (
                <span className="bg-purple-100 text-purple-800 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  📍 {konumYazisi}
                  <Link href={url({ il: undefined, ilce: undefined, mahalle: undefined, sokak: undefined, sayfa: "1" })} className="ml-1 hover:text-red-500">✕</Link>
                </span>
              )}
              {site && (
                <span className="bg-blue-100 text-[#1a3a6b] text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  🏭 {site}
                  <Link href="/firmalar" className="ml-1 hover:text-red-500">✕</Link>
                </span>
              )}
              {kategori && (
                <span className="bg-yellow-100 text-yellow-800 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  🏷️ {kategori}
                  <Link href="/firmalar" className="ml-1 hover:text-red-500">✕</Link>
                </span>
              )}
              {grupObj && (
                <span className="bg-yellow-100 text-yellow-800 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  🗂️ {grupObj.ad}
                  <Link href="/firmalar" className="ml-1 hover:text-red-500">✕</Link>
                </span>
              )}
              {ara && (
                <span className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  🔍 {ara}
                  <Link href="/firmalar" className="ml-1 hover:text-red-500">✕</Link>
                </span>
              )}
            </div>
          )}

          {acilUyari && <AcilUyari tur={acilUyari} className="mb-4" />}

          {/* Eczane kategorisinde bugünün nöbetçi eczanelerine geçiş */}
          {kategori && /^eczane/i.test(kategori.trim()) && (
            <Link
              href="/nobetci-eczaneler"
              className="mb-4 flex items-center justify-between gap-3 bg-[#1a3a6b] hover:bg-[#244a85] text-white rounded-lg px-4 py-3 transition-colors"
            >
              <span className="flex items-center gap-2 font-semibold">
                <span aria-hidden="true">🌙</span> Bugünün Nöbetçi Eczaneleri
                <span className="hidden sm:inline font-normal text-sm opacity-80">— 81 il, her gün güncel</span>
              </span>
              <span aria-hidden="true" className="text-lg">→</span>
            </Link>
          )}

          {/* Firma grid */}
          {sayfaFirmalar.length > 0 ? (
            <>
              <div className="grid grid-cols-3 gap-1 phone:gap-2 sm:gap-4">
                {sayfaFirmalar.map((firma) => (
                  <FirmaKart key={firma.id} firma={firma} />
                ))}
              </div>

              {/* Pagination */}
              {toplamSayfa > 1 && (
                <div className="flex items-center justify-center gap-1 mt-8 flex-wrap">
                  {/* Önceki */}
                  {gecerliSayfa > 1 ? (
                    <Link
                      href={url({ sayfa: String(gecerliSayfa - 1) })}
                      className="px-3 py-2 rounded-lg text-sm bg-white border border-[#dde3ec] text-[#1a3a6b] hover:bg-blue-50 transition-colors"
                    >
                      {t.prevPage}
                    </Link>
                  ) : (
                    <span className="px-3 py-2 rounded-lg text-sm bg-gray-50 border border-gray-200 text-gray-300 cursor-not-allowed">
                      {t.prevPage}
                    </span>
                  )}

                  {/* Sayfa numaraları */}
                  {sayfaNumaralari().map((p, i) =>
                    p === "..." ? (
                      <span key={`ellipsis-${i}`} className="px-2 py-2 text-gray-400 text-sm">…</span>
                    ) : (
                      <Link
                        key={p}
                        href={url({ sayfa: String(p) })}
                        className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                          p === gecerliSayfa
                            ? "bg-[#1a3a6b] text-white"
                            : "bg-white border border-[#dde3ec] text-gray-700 hover:bg-blue-50"
                        }`}
                      >
                        {p}
                      </Link>
                    )
                  )}

                  {/* Sonraki */}
                  {gecerliSayfa < toplamSayfa ? (
                    <Link
                      href={url({ sayfa: String(gecerliSayfa + 1) })}
                      className="px-3 py-2 rounded-lg text-sm bg-white border border-[#dde3ec] text-[#1a3a6b] hover:bg-blue-50 transition-colors"
                    >
                      {t.nextPage}
                    </Link>
                  ) : (
                    <span className="px-3 py-2 rounded-lg text-sm bg-gray-50 border border-gray-200 text-gray-300 cursor-not-allowed">
                      {t.nextPage}
                    </span>
                  )}
                </div>
              )}

              {/* Alt bilgi + sayfa başına seçici */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 mt-3">
                <p className="text-xs text-gray-400">
                  {t.pageInfo(gecerliSayfa, toplamSayfa, gosterilenToplam)}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 text-xs">{t.perPage}</span>
                  <div className="flex gap-1">
                    {LIMIT_OPTIONS.map((l) => (
                      <Link
                        key={l}
                        href={url({ limit: String(l), sayfa: "1" })}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                          limit === l
                            ? "bg-[#1a3a6b] text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {l}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <VideoReklam kategori={kategori} />
            </>
          ) : (
            <div className="text-center py-12 bg-white rounded-lg border border-[#dde3ec]">
              <div className="text-4xl mb-3">🔍</div>
              <h2 className="text-gray-600 font-semibold mb-1">{t.noResults}</h2>
              <p className="text-gray-400 text-sm mb-4">
                {t.noResultsDesc}
              </p>
              <Link href="/firmalar" className="text-[#1a3a6b] hover:underline text-sm">
                {t.backToAll}
              </Link>
            </div>
          )}
        </div>

        {/* Sağ menü: ana sayfadaki gibi Sanayi Dışı / Kurumsal kategoriler */}
        <Suspense fallback={<div className="w-72 animate-pulse bg-gray-200 rounded-lg h-96" />}>
          {/* Seçili il / ilçe / mahalle / sokak varsa sağ menüdeki sayılar ve bağlantılar da o bölgeye göre */}
          <RightSidebarWrapper
            il={il || undefined}
            ilce={ilce || undefined}
            mahalle={mahalle || undefined}
            sokak={sokak || undefined}
            {...(site ? { ekReklamSayisi: 3, ekReklamKonumu: "site_sag" as const, kategori: kategori || undefined } : tipSayfasi ? { ekReklamSayisi: 3, ekReklamKonumu: "tip_sag" as const, kategori: kategori || undefined } : { ekReklamSayisi: 3, ekReklamKonumu: "firmalar_sag" as const, kategori: kategori || undefined })}
          />
        </Suspense>
      </div>
    </div>
  );
}
