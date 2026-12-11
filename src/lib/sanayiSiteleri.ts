import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";
import { istanbulMu, istanbulYakasi } from "@/lib/istanbul";

// Kovan'ın sanayi siteleri listesi (sanayi_siteleri tablosu) + her sitedeki onaylı firma sayısı.
// Firmaların sanayi_sitesi alanı site adını tutar; tabloda olmayan site adları da (ör. aktarılan firmalar) listeye eklenir.
// Bir site başka bir sitenin içinde olabilir (ust_site_id); üst sitenin toplamına alt sitelerin firmaları da sayılır.

export type SiteOzeti = {
  id: number | null;
  name: string;
  il: string;
  ilce: string;
  ustId: number | null;
  firmCount: number; // sadece bu sitede kayıtlı firmalar
  toplamFirma: number; // alt siteler dahil
};
// adet: bu (site, sektör, il) üçlüsündeki onaylı firma sayısı (veritabanında gruplanmış satır)
export type FirmaOzeti = { sanayi_sitesi: string | null; sektor: string | null; il_adi: string | null; adet: number };

// Listede gösterilecek satır: grup başlığı (ör. Anadolu Yakası) ya da site (alt siteler girintili)
export type SiteSatiri = { tip: "baslik"; ad: string } | { tip: "site"; site: SiteOzeti; girintili: boolean };

// Onaylı firmaların (site, sektör, il) bazında sayıları. Eskiden bütün firmalar (230 bin+) 1000'erli paketlerle
// indirilip burada sayılıyordu; sayfalar 30 sn - 2 dk sürüyordu. Artık veritabanındaki firma_ozetleri()
// fonksiyonu gruplayıp ~3 bin satır döndürüyor. Aynı sayfa içinde birkaç kez istendiği için 60 sn önbellekte tutulur.
// Ayrıca Next'in veri önbelleğinde (unstable_cache) 60 sn saklanır: her sayfa geçişinde ve sunucu yeniden
// başladığında veritabanına tekrar gidilmez.
const firmaOzetleriCek = unstable_cache(
  async (): Promise<FirmaOzeti[]> => {
    const tumData: FirmaOzeti[] = [];
    const CHUNK = 1000;
    let from = 0;
    while (true) {
      const { data, error } = await supabase.rpc("firma_ozetleri").range(from, from + CHUNK - 1);
      if (error) throw error; // hata önbelleğe yazılmasın
      if (!data || data.length === 0) break;
      tumData.push(...(data as FirmaOzeti[]).map((r) => ({ ...r, adet: Number(r.adet) || 0 })));
      if (data.length < CHUNK) break;
      from += CHUNK;
    }
    if (!tumData.length) throw new Error("firma_ozetleri boş döndü");
    return tumData;
  },
  ["firma-ozetleri"],
  { revalidate: 60, tags: ["firma-ozet"] }
);

let ozetOnbellek: { zaman: number; veri: Promise<FirmaOzeti[]> } | null = null;

export function onayliFirmaOzetleri(): Promise<FirmaOzeti[]> {
  if (ozetOnbellek && Date.now() - ozetOnbellek.zaman < 60_000) return ozetOnbellek.veri;
  const veri = firmaOzetleriCek().catch(() => [] as FirmaOzeti[]);
  ozetOnbellek = { zaman: Date.now(), veri };
  veri.then((d) => { if (!d.length) ozetOnbellek = null; }); // hata/boş sonuç önbellekte kalmasın
  return veri;
}

// Sanayi siteleri ve il adları: 60 sn önbellek
const siteVeIlListesi = unstable_cache(
  async () => {
    const [s, i] = await Promise.all([
      supabase.from("sanayi_siteleri").select("id, site_adi, il_adi, ilce_adi, ust_site_id"),
      supabase.from("iller").select("sehir_adi"),
    ]);
    if (s.error || i.error) throw s.error || i.error;
    return { siteler: s.data || [], iller: i.data || [] };
  },
  ["site-ve-il-listesi"],
  { revalidate: 60, tags: ["sanayi-siteleri"] }
);

// "İSTANBUL" → "İstanbul" (iller tablosundaki yazımla)
function ilAdiEslestirici(iller: { sehir_adi: string }[]) {
  const harita = new Map(iller.map((i) => [i.sehir_adi.toLocaleUpperCase("tr-TR"), i.sehir_adi]));
  return (buyuk: string | null) => (buyuk ? harita.get(buyuk.toLocaleUpperCase("tr-TR")) || buyuk : "");
}

function ilceYazimi(buyuk: string | null) {
  if (!buyuk) return "";
  return buyuk
    .toLocaleLowerCase("tr-TR")
    .replace(/(^|\s)(\S)/g, (_, bosluk: string, harf: string) => bosluk + harf.toLocaleUpperCase("tr-TR"));
}

export async function sanayiSiteleriOzeti(firmalar: FirmaOzeti[]) {
  const { siteler, iller } = await siteVeIlListesi().catch(() => ({
    siteler: [] as { id: number; site_adi: string; il_adi: string | null; ilce_adi: string | null; ust_site_id: number | null }[],
    iller: [] as { sehir_adi: string }[],
  }));
  const ilAdi = ilAdiEslestirici(iller || []);

  const firmaSayisi = new Map<string, number>();
  const firmaIli = new Map<string, string>();
  for (const f of firmalar) {
    if (!f.sanayi_sitesi) continue;
    firmaSayisi.set(f.sanayi_sitesi, (firmaSayisi.get(f.sanayi_sitesi) || 0) + f.adet);
    if (f.il_adi && !firmaIli.has(f.sanayi_sitesi)) firmaIli.set(f.sanayi_sitesi, f.il_adi);
  }

  const sonuc: SiteOzeti[] = (siteler || []).map((s) => ({
    id: s.id,
    name: s.site_adi,
    il: ilAdi(s.il_adi),
    ilce: ilceYazimi(s.ilce_adi),
    ustId: s.ust_site_id ?? null,
    firmCount: firmaSayisi.get(s.site_adi) || 0,
    toplamFirma: 0,
  }));

  // Tabloda olmayan ama firmalarda geçen site adları
  const bilinen = new Set(sonuc.map((s) => s.name));
  for (const [name, firmCount] of firmaSayisi) {
    if (!bilinen.has(name)) sonuc.push({ id: null, name, il: firmaIli.get(name) || "", ilce: "", ustId: null, firmCount, toplamFirma: 0 });
  }

  // Toplam = kendi firmaları + alt sitelerin firmaları
  const altToplam = new Map<number, number>();
  for (const s of sonuc) if (s.ustId !== null) altToplam.set(s.ustId, (altToplam.get(s.ustId) || 0) + s.firmCount);
  for (const s of sonuc) s.toplamFirma = s.firmCount + (s.id !== null ? altToplam.get(s.id) || 0 : 0);

  // Siteler alfabetik (Türkçe sıralama)
  return sonuc.sort((a, b) => a.name.localeCompare(b.name, "tr") || a.il.localeCompare(b.il, "tr"));
}

// Üst sitelerin altına alt sitelerini yerleştir ve başlıklarla grupla:
// il seçiliyse (İstanbul) Avrupa / Asya yakası; il seçili değilse her il ayrı başlık, İstanbul iki yakaya bölünür
export function siteSatirlari(siteler: SiteOzeti[], il?: string): SiteSatiri[] {
  const varOlanIdler = new Set(siteler.map((s) => s.id));
  const altlar = new Map<number, SiteOzeti[]>();
  for (const s of siteler) {
    if (s.ustId !== null && varOlanIdler.has(s.ustId)) altlar.set(s.ustId, [...(altlar.get(s.ustId) || []), s]);
  }
  const ustler = siteler.filter((s) => s.ustId === null || !varOlanIdler.has(s.ustId));

  const agac = (liste: SiteOzeti[]): SiteSatiri[] =>
    liste.flatMap((s) => [
      { tip: "site" as const, site: s, girintili: false },
      ...(s.id !== null ? altlar.get(s.id) || [] : []).map((a) => ({ tip: "site" as const, site: a, girintili: true })),
    ]);

  // Yakalar alfabetik: Anadolu, Avrupa; ilçesi bilinmeyenler (Diğer) en sonda
  const YAKA_SIRASI = ["Anadolu Yakası", "Avrupa Yakası", null] as const;

  if (il) {
    if (!istanbulMu(il)) return agac(ustler);
    return YAKA_SIRASI.map((yaka) => ({ yaka, grup: ustler.filter((s) => istanbulYakasi(s.ilce) === yaka) }))
      .filter(({ grup }) => grup.length)
      .flatMap(({ yaka, grup }) => [{ tip: "baslik" as const, ad: yaka || "Diğer" }, ...agac(grup)]);
  }

  // Tüm Türkiye: il başlıkları alfabetik ("Diğer" en sonda), İstanbul iki yakaya ayrılır
  const gruplar = new Map<string, { sira: number; siteler: SiteOzeti[] }>();
  for (const s of ustler) {
    const ilAdi = s.il || "Diğer";
    let ad = ilAdi;
    let sira = 0;
    if (istanbulMu(ilAdi)) {
      const yaka = istanbulYakasi(s.ilce);
      ad = `${ilAdi} – ${yaka || "Diğer"}`;
      sira = YAKA_SIRASI.indexOf(yaka);
    }
    const grup = gruplar.get(ad) || { sira, siteler: [] };
    grup.siteler.push(s);
    gruplar.set(ad, grup);
  }
  const ilOf = (ad: string) => ad.split(" – ")[0];

  return Array.from(gruplar.entries())
    .sort(
      ([a, ga], [b, gb]) =>
        Number(ilOf(a) === "Diğer") - Number(ilOf(b) === "Diğer") ||
        ilOf(a).localeCompare(ilOf(b), "tr") ||
        ga.sira - gb.sira
    )
    .flatMap(([ad, grup]) => [{ tip: "baslik" as const, ad }, ...agac(grup.siteler)]);
}

// Bir site seçildiğinde firmaları: kendisi + alt siteleri
export async function siteVeAltSiteAdlari(siteAdi: string) {
  const { data: site } = await supabase.from("sanayi_siteleri").select("id").eq("site_adi", siteAdi).limit(1).maybeSingle();
  if (!site) return [siteAdi];
  const { data: altlar } = await supabase.from("sanayi_siteleri").select("site_adi").eq("ust_site_id", site.id);
  return [siteAdi, ...(altlar || []).map((a) => a.site_adi)];
}
