import type { FirmaKategorisi, KategoriTipi, FirmaTipi } from "@/lib/firmaKategorileri";
import { FIRMA_TIPI } from "@/lib/firmaKategorileri";
import { supabase } from "@/lib/supabase";

// Kategori numarası → onaylı firma sayısı (firma tipine göre). Sanayi dışı sayımı ~2 sn sürdüğü için
// ana sayfa her açılışta beklemesin diye 5 dk önbellekte tutulur; hata/boş sonuç önbelleğe alınmaz.
const adetOnbellek = new Map<FirmaTipi, { zaman: number; veri: Promise<Map<number, number>> }>();

export function kategoriAdetleri(firmaTipi: FirmaTipi): Promise<Map<number, number>> {
  const kayit = adetOnbellek.get(firmaTipi);
  if (kayit && Date.now() - kayit.zaman < 5 * 60_000) return kayit.veri;
  const veri = Promise.resolve(supabase.rpc("firma_kategori_adetleri", { p: { firma_tipi: firmaTipi } })).then(
    ({ data, error }) =>
      new Map<number, number>(
        error || !data
          ? []
          : Object.entries(data as Record<string, number>).map(([id, adet]) => [Number(id), Number(adet)])
      )
  );
  adetOnbellek.set(firmaTipi, { zaman: Date.now(), veri });
  veri.then((m) => { if (!m.size) adetOnbellek.delete(firmaTipi); }, () => adetOnbellek.delete(firmaTipi));
  return veri;
}

// Ana sayfadaki "Kategoriler" bölümü: üç sekme (Sanayi Sitesi / Sanayi Dışı / Kurumsal).
// - Sanayi sitesi kategorileri (firma_kategorileri, tip = sanayi_sitesi) düz bir liste olduğu için burada
//   9 ana gruba toplanır. Eşleme kategori numarasıyla yapılır; bir gruba yazılmamış (yeni eklenen)
//   sanayi kategorisi otomatik olarak "Diğer Firmalar"a düşer.
// - Sanayi dışı ve kurumsal kategorilerde ana/alt kategori yapısı tabloda zaten var: her ana kategori bir kart.

// Lucide tarzı 24x24 ikon path'leri
const IKONLAR: Record<string, string[]> = {
  anahtar: [
    "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
  ],
  kutu: [
    "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",
    "m3.3 7 8.7 5 8.7-5",
    "M12 22V12",
  ],
  araba: [
    "M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2",
    "M5 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    "M9 17h6",
    "M15 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  ],
  disli: [
    "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z",
    "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
    "M12 2v2", "M12 22v-2", "m17 20.66-1-1.73", "M11 10.27 7 3.34",
    "m20.66 17-1.73-1", "m3.34 7 1.73 1", "M14 12h8", "M2 12h2",
    "m20.66 7-1.73 1", "m3.34 17 1.73-1", "m17 3.34-1 1.73", "m11 13.73-4 6.93",
  ],
  simsek: [
    "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z",
  ],
  fincan: [
    "M10 2v2", "M14 2v2", "M6 2v2",
    "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1",
  ],
  fabrika: [
    "M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z",
    "M17 18h1", "M12 18h1", "M7 18h1",
  ],
  kamyon: [
    "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2",
    "M15 18H9",
    "M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14",
    "M5 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    "M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  ],
  kalp: [
    "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
    "M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27",
  ],
  banka: ["M3 22h18", "M6 18v-7", "M10 18v-7", "M14 18v-7", "M18 18v-7", "M12 2 20 7H4z"],
  sepet: [
    "M7 21a1 1 0 1 0 2 0a1 1 0 1 0-2 0",
    "M17 21a1 1 0 1 0 2 0a1 1 0 1 0-2 0",
    "M2 2h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57L22 7H5.12",
  ],
  yatak: ["M2 4v16", "M2 8h18a2 2 0 0 1 2 2v10", "M2 17h20", "M6 8v9"],
  kep: ["M22 10 12 5 2 10l10 5 10-5z", "M6 12v5c3 3 9 3 12 0v-5"],
  ekran: ["M2 5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z", "M8 21h8", "M12 17v4"],
  koltuk: [
    "M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3",
    "M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5H6V11a2 2 0 0 0-4 0z",
    "M4 18v2", "M20 18v2",
  ],
  bina: [
    "M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z",
    "M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2",
    "M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2",
    "M10 6h4", "M10 10h4", "M10 14h4", "M10 18h4",
  ],
  catal: [
    "M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2",
    "M7 2v20",
    "M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7",
  ],
  dukkan: [
    "M4 10v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V10",
    "M2 7l2-4h16l2 4z",
    "M9 21v-6h6v6",
  ],
};

// Sanayi dışı / kurumsal ana kategori adından ikon (ad içinde geçen kelimeye göre; yoksa dükkan)
const AD_IKONLARI: [RegExp, string][] = [
  [/SAĞLIK|ECZANE/, "kalp"],
  [/FİNANS|BANKA|KAMU/, "banka"],
  [/MARKET/, "sepet"],
  [/TURİZM|KONAKLAMA|OTEL/, "yatak"],
  [/EĞİTİM/, "kep"],
  [/LOJİSTİK|NAKLİYE|ULAŞIM/, "kamyon"],
  [/ENERJİ/, "simsek"],
  [/OTOMOTİV|GALERİ|GALARİ/, "araba"],
  [/TEKNOLOJİ|DİJİTAL|MEDYA/, "ekran"],
  [/MOBİLYA|DEKORASYON/, "koltuk"],
  [/İNŞAAT|EMLAK|GAYRİMENKUL/, "bina"],
  [/YEME|İÇME|GIDA/, "catal"],
  [/TEKNİK/, "anahtar"],
];

type SanayiGrubu = { slug: string; ad: string; kategoriIdleri: number[]; resimKategoriId: number; ikon: string };

const DIGER_SLUG = "diger-firmalar";

export const KATEGORI_GRUPLARI: SanayiGrubu[] = [
  {
    slug: "oto-tamir-bakim",
    ad: "Oto Tamir & Bakım",
    kategoriIdleri: [59, 36, 41, 30, 23, 28, 32, 43, 49, 44, 33, 26, 24, 39, 31, 42, 37, 13, 25, 35, 38, 47, 50, 2, 58, 45, 14, 22, 55, 4, 34, 322],
    resimKategoriId: 41,
    ikon: "anahtar",
  },
  { slug: "yedek-parca-aksesuar", ad: "Yedek Parça & Aksesuar", kategoriIdleri: [46, 19, 20, 51, 6, 8], resimKategoriId: 46, ikon: "kutu" },
  { slug: "alim-satim-ekspertiz", ad: "Alım Satım & Ekspertiz", kategoriIdleri: [21, 29, 27, 52, 279], resimKategoriId: 21, ikon: "araba" },
  {
    slug: "imalat-makina",
    ad: "İmalat & Makina",
    kategoriIdleri: [1, 17, 48, 57, 7, 267, 9, 5, 258, 56, 263, 257, 323],
    resimKategoriId: 57,
    ikon: "disli",
  },
  { slug: "hirdavat-elektrik", ad: "Hırdavat & Elektrik", kategoriIdleri: [12, 18, 11], resimKategoriId: 12, ikon: "simsek" },
  { slug: "sosyal-tesisler", ad: "Sosyal Tesisler", kategoriIdleri: [53], resimKategoriId: 53, ikon: "fincan" },
  // "Diğer Firmalar"dan ayrı kartlara alınanlar
  { slug: "reklamcilik-tanitim", ad: "Reklamcılık & Tanıtım Ürünleri", kategoriIdleri: [318], resimKategoriId: 318, ikon: "ekran" },
  { slug: "traktor", ad: "Traktör Satış & Servis", kategoriIdleri: [324, 325], resimKategoriId: 324, ikon: "araba" },
  // Sanayi sitesinde olup meslek kategorisi belli olmayan firmalar; gruba yazılmamış yeni kategoriler de buraya düşer
  { slug: DIGER_SLUG, ad: "Diğer Firmalar", kategoriIdleri: [10], resimKategoriId: 10, ikon: "dukkan" },
  {
    slug: "endustriyel-uretim",
    ad: "Endüstriyel Üretim",
    kategoriIdleri: [266, 272, 265, 255, 254, 264, 268, 271, 270, 269, 277, 275, 3, 15, 16, 54],
    resimKategoriId: 266,
    ikon: "fabrika",
  },
  {
    slug: "hizmet-lojistik-ticaret",
    ad: "Hizmet, Lojistik & Ticaret",
    kategoriIdleri: [256, 276, 261, 259, 260, 274, 262, 278, 253, 273],
    resimKategoriId: 261,
    ikon: "kamyon",
  },
];

export function grupBul(slug: string | undefined) {
  return KATEGORI_GRUPLARI.find((g) => g.slug === slug);
}

/** Grubun sanayi kategorileri (yeni, gruba yazılmamış kategoriler "Diğer" grubuna eklenir). */
export function grubunKategorileri(grup: SanayiGrubu, kategoriler: FirmaKategorisi[]): FirmaKategorisi[] {
  const sanayi = kategoriler.filter((k) => k.tip === "sanayi_sitesi");
  const atanmis = new Set(KATEGORI_GRUPLARI.flatMap((g) => g.kategoriIdleri));
  return sanayi.filter(
    (k) => grup.kategoriIdleri.includes(k.id) || (grup.slug === DIGER_SLUG && !atanmis.has(k.id))
  );
}

// Ana sayfadaki bir kart
export type KategoriKarti = {
  anahtar: string;
  ad: string;
  url: string;
  ikon: string[];
  firmaSayisi: number;
  kategoriSayisi: number;
  // Alt kategoriler (alfabetik)
  etiketler: { anahtar: string; ad: string; firmaSayisi: number; url: string }[];
  // Kart resmi için sırayla denenecek kategori adları (ilk resmi olan kullanılır)
  resimAdaylari: string[];
};

const listeUrl = (firmaTipi: FirmaTipi, ek: string) => `/firmalar?firma_tipi=${firmaTipi}&${ek}`;
const kategoriUrl = (firmaTipi: FirmaTipi, ad: string) => listeUrl(firmaTipi, `kategori=${encodeURIComponent(ad)}`);

/** Sanayi Sitesi sekmesi: 9 grup. sayilar: kategori numarası → sanayi sitesi firması sayısı. */
export function sanayiKartlari(kategoriler: FirmaKategorisi[], sayilar: Map<number, number>): KategoriKarti[] {
  return KATEGORI_GRUPLARI.map((g): KategoriKarti => {
    const liste = grubunKategorileri(g, kategoriler)
      .map((k) => ({ ...k, adet: sayilar.get(k.id) ?? 0 }))
      .filter((k) => k.adet > 0)
      .sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
    const secili = kategoriler.find((k) => k.id === g.resimKategoriId);
    return {
      anahtar: g.slug,
      ad: g.ad,
      url: listeUrl("siteli", `grup=${g.slug}`),
      ikon: IKONLAR[g.ikon],
      firmaSayisi: liste.reduce((t, k) => t + k.adet, 0),
      kategoriSayisi: liste.length,
      etiketler: liste.map((k) => ({ anahtar: String(k.id), ad: k.ad, firmaSayisi: k.adet, url: kategoriUrl("siteli", k.ad) })),
      resimAdaylari: [...(secili ? [secili.ad] : []), ...liste.map((k) => k.ad)],
    };
  })
    .filter((k) => k.firmaSayisi > 0)
    .sort((a, b) => a.ad.localeCompare(b.ad, "tr")); // kartlar alfabetik
}

/** Sanayi Dışı / Kurumsal sekmeleri: her ana kategori bir kart (sayısına kendisi + alt kategorileri dahil). */
export function anaKategoriKartlari(
  kategoriler: FirmaKategorisi[],
  tip: Exclude<KategoriTipi, "sanayi_sitesi">,
  sayilar: Map<number, number>
): KategoriKarti[] {
  const firmaTipi = FIRMA_TIPI[tip];
  const tiptekiler = kategoriler.filter((k) => k.tip === tip);
  return tiptekiler
    .filter((k) => !k.ust_kategori_id)
    .map((ana): KategoriKarti => {
      const altlar = tiptekiler
        .filter((a) => a.ust_kategori_id === ana.id)
        .map((a) => ({ ...a, adet: sayilar.get(a.id) ?? 0 }))
        .filter((a) => a.adet > 0)
        .sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
      const ikon = AD_IKONLARI.find(([desen]) => desen.test(ana.ad))?.[1] ?? "dukkan";
      return {
        anahtar: String(ana.id),
        ad: ana.ad,
        url: kategoriUrl(firmaTipi, ana.ad),
        ikon: IKONLAR[ikon],
        firmaSayisi: (sayilar.get(ana.id) ?? 0) + altlar.reduce((t, a) => t + a.adet, 0),
        kategoriSayisi: altlar.length,
        etiketler: altlar.map((a) => ({ anahtar: String(a.id), ad: a.ad, firmaSayisi: a.adet, url: kategoriUrl(firmaTipi, a.ad) })),
        resimAdaylari: [ana.ad, ...altlar.map((a) => a.ad)],
      };
    })
    .filter((k) => k.firmaSayisi > 0)
    .sort((a, b) => a.ad.localeCompare(b.ad, "tr")); // kartlar alfabetik
}
