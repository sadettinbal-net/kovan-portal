import type { FirmaKategorisi } from "@/lib/firmaKategorileri";

// Ana sayfadaki "Kategoriler" bölümü: sanayi sitesi kategorileri (firma_kategorileri, tip = sanayi_sitesi)
// düz bir liste olduğu için burada 8 ana gruba toplanır. Eşleme kategori numarasıyla yapılır;
// bir gruba yazılmamış (yeni eklenen) sanayi kategorisi otomatik olarak "Sosyal Tesisler & Diğer"e düşer.

export type KategoriGrubu = {
  slug: string;
  ad: string;
  kategoriIdleri: number[];
  // Kart resmi bu kategorinin resminden alınır (yoksa grubun en kalabalık kategorisinden)
  resimKategoriId: number;
  // Lucide tarzı 24x24 ikon path'leri
  ikon: string[];
};

const DIGER_SLUG = "sosyal-tesisler-diger";

export const KATEGORI_GRUPLARI: KategoriGrubu[] = [
  {
    slug: "oto-tamir-bakim",
    ad: "Oto Tamir & Bakım",
    kategoriIdleri: [59, 36, 41, 30, 23, 28, 32, 43, 49, 44, 33, 26, 24, 39, 31, 42, 37, 13, 25, 35, 38, 47, 50, 2, 58, 45, 14, 22, 55, 4, 34],
    resimKategoriId: 41,
    ikon: [
      "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
    ],
  },
  {
    slug: "yedek-parca-aksesuar",
    ad: "Yedek Parça & Aksesuar",
    kategoriIdleri: [46, 19, 20, 51, 6, 8],
    resimKategoriId: 46,
    ikon: [
      "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",
      "m3.3 7 8.7 5 8.7-5",
      "M12 22V12",
    ],
  },
  {
    slug: "alim-satim-ekspertiz",
    ad: "Alım Satım & Ekspertiz",
    kategoriIdleri: [21, 29, 27, 52, 279],
    resimKategoriId: 21,
    ikon: [
      "M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2",
      "M5 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
      "M9 17h6",
      "M15 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    ],
  },
  {
    slug: "imalat-makina",
    ad: "İmalat & Makina",
    kategoriIdleri: [1, 17, 48, 57, 7, 267, 9, 5, 258, 56, 263, 257],
    resimKategoriId: 57,
    ikon: [
      "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z",
      "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
      "M12 2v2", "M12 22v-2", "m17 20.66-1-1.73", "M11 10.27 7 3.34",
      "m20.66 17-1.73-1", "m3.34 7 1.73 1", "M14 12h8", "M2 12h2",
      "m20.66 7-1.73 1", "m3.34 17 1.73-1", "m17 3.34-1 1.73", "m11 13.73-4 6.93",
    ],
  },
  {
    slug: "hirdavat-elektrik",
    ad: "Hırdavat & Elektrik",
    kategoriIdleri: [12, 18, 11],
    resimKategoriId: 12,
    ikon: [
      "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z",
    ],
  },
  {
    slug: DIGER_SLUG,
    ad: "Sosyal Tesisler & Diğer",
    kategoriIdleri: [53, 10],
    resimKategoriId: 53,
    ikon: [
      "M10 2v2", "M14 2v2", "M6 2v2",
      "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1",
    ],
  },
  {
    slug: "endustriyel-uretim",
    ad: "Endüstriyel Üretim",
    kategoriIdleri: [266, 272, 265, 255, 254, 264, 268, 271, 270, 269, 277, 275, 3, 15, 16, 54],
    resimKategoriId: 266,
    ikon: [
      "M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z",
      "M17 18h1", "M12 18h1", "M7 18h1",
    ],
  },
  {
    slug: "hizmet-lojistik-ticaret",
    ad: "Hizmet, Lojistik & Ticaret",
    kategoriIdleri: [256, 276, 261, 259, 260, 274, 262, 278, 253, 273],
    resimKategoriId: 261,
    ikon: [
      "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2",
      "M15 18H9",
      "M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14",
      "M5 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
      "M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    ],
  },
];

export function grupBul(slug: string | undefined) {
  return KATEGORI_GRUPLARI.find((g) => g.slug === slug);
}

/** Grubun sanayi kategorileri (yeni, gruba yazılmamış kategoriler "Diğer" grubuna eklenir). */
export function grubunKategorileri(grup: KategoriGrubu, kategoriler: FirmaKategorisi[]): FirmaKategorisi[] {
  const sanayi = kategoriler.filter((k) => k.tip === "sanayi_sitesi");
  const atanmis = new Set(KATEGORI_GRUPLARI.flatMap((g) => g.kategoriIdleri));
  return sanayi.filter(
    (k) => grup.kategoriIdleri.includes(k.id) || (grup.slug === DIGER_SLUG && !atanmis.has(k.id))
  );
}

export type GrupOzeti = KategoriGrubu & {
  firmaSayisi: number;
  kategoriler: { id: number; ad: string; firmaSayisi: number }[];
};

/** Firma sayısına göre sıralı grup özetleri. sayilar: kategori numarası → onaylı firma sayısı. */
export function grupOzetleri(kategoriler: FirmaKategorisi[], sayilar: Map<number, number>): GrupOzeti[] {
  return KATEGORI_GRUPLARI.map((g) => {
    const liste = grubunKategorileri(g, kategoriler)
      .map((k) => ({ id: k.id, ad: k.ad, firmaSayisi: sayilar.get(k.id) ?? 0 }))
      .filter((k) => k.firmaSayisi > 0)
      .sort((a, b) => b.firmaSayisi - a.firmaSayisi);
    return { ...g, kategoriler: liste, firmaSayisi: liste.reduce((t, k) => t + k.firmaSayisi, 0) };
  })
    .filter((g) => g.firmaSayisi > 0)
    .sort((a, b) => b.firmaSayisi - a.firmaSayisi);
}
