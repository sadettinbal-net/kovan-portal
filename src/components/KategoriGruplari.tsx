import type { CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import type { KategoriKarti } from "@/lib/kategoriGruplari";

const sayi = (n: number) => n.toLocaleString("tr-TR");

// "TORNACILAR,KAYNAKÇILAR" → "Tornacılar, Kaynakçılar" (sanayi kategori adları veritabanında büyük harfle)
function okunurAd(ad: string) {
  if (ad !== ad.toLocaleUpperCase("tr-TR")) return ad; // zaten düzgün yazılmış (ör. "Eczaneler")
  return ad
    .replace(/\s*,\s*/g, ", ")
    .replace(/(\S)\(/g, "$1 (")
    .toLocaleLowerCase("tr-TR")
    .replace(/(^|[\s(])(\p{L})/gu, (_, once: string, harf: string) => once + harf.toLocaleUpperCase("tr-TR"))
    .replace(/ Ve /g, " ve ");
}

type Etiket = KategoriKarti["etiketler"][number];

const etiketSinifi =
  "flex-shrink-0 whitespace-nowrap text-xs leading-snug bg-[#f4f6f9] text-gray-700 border border-[#e3e8ef] rounded-md px-2 py-1 hover:bg-[#1a3a6b] hover:text-white hover:border-[#1a3a6b] transition-colors";

// Kartın içindeki alt kategoriler: hepsi tek satırda sağdan sola kayar, üstüne gelince durur
function KayanEtiketler({ etiketler }: { etiketler: Etiket[] }) {
  if (etiketler.length === 1) {
    const e = etiketler[0];
    return (
      <div className="relative z-10 mt-3 flex">
        <Link href={e.url} className={etiketSinifi}>
          {okunurAd(e.ad)} <span className="opacity-60">({sayi(e.firmaSayisi)})</span>
        </Link>
      </div>
    );
  }

  // Az etiket varsa şerit kartı doldursun diye liste tekrarlanır
  let tur = etiketler;
  while (tur.length < 6) tur = tur.concat(etiketler);
  // Her kartta aynı hız (~40 px/sn): şerit genişliği yazı uzunluğundan tahmin edilir
  const genislik = tur.reduce((t, e) => t + (okunurAd(e.ad).length + sayi(e.firmaSayisi).length + 3) * 6.5 + 24, 0);
  const sure = `${Math.max(12, Math.round(genislik / 40))}s`;

  const grup = (gizli: boolean) => (
    <div className="flex gap-1.5 pr-1.5" aria-hidden={gizli || undefined}>
      {tur.map((e, i) => (
        <Link key={`${e.anahtar}-${i}`} href={e.url} tabIndex={gizli ? -1 : undefined} className={etiketSinifi}>
          {okunurAd(e.ad)} <span className="opacity-60">({sayi(e.firmaSayisi)})</span>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="kayan-serit relative z-10 mt-3 overflow-hidden">
      <div className="kayan-serit-ic flex w-max" style={{ "--kayan-sure": sure } as CSSProperties}>
        {grup(false)}
        {grup(true)}
      </div>
    </div>
  );
}

// Kategoriler bölümündeki bir sekmenin kart ızgarası
export default function KategoriKartlari({ kartlar }: { kartlar: (KategoriKarti & { resim: string })[] }) {
  if (kartlar.length === 0) {
    return <p className="text-sm text-gray-500 py-6 text-center">Bu tipte henüz firma yok.</p>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
      {kartlar.map((k) => {
        return (
          <div
            key={k.anahtar}
            className="group relative bg-white border border-[#dde3ec] rounded-xl overflow-hidden hover:border-[#1a3a6b] hover:shadow-md transition-all"
          >
            <div className="relative h-28 bg-gradient-to-br from-[#eaf3ff] to-[#d0e6ff] overflow-hidden">
              <Image
                src={k.resim}
                alt={okunurAd(k.ad)}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f2548]/40 to-transparent" />
            </div>

            <div className="relative px-4 pb-4">
              <div className="flex items-end gap-3 -mt-6">
                <span className="flex-shrink-0 w-12 h-12 rounded-lg bg-[#1a3a6b] text-[#e8a020] flex items-center justify-center ring-4 ring-white">
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {k.ikon.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </svg>
                </span>
                <p className="text-xs text-gray-500 pb-0.5">
                  {sayi(k.firmaSayisi)} firma{k.kategoriSayisi > 0 && ` · ${k.kategoriSayisi} kategori`}
                </p>
              </div>

              {/* Kartın tamamı tıklanabilir: başlık linki kartı kaplar */}
              <Link
                href={k.url}
                className="block mt-2 font-bold text-[#1a3a6b] leading-tight group-hover:text-[#2554a0] after:absolute after:inset-0"
              >
                {okunurAd(k.ad)}
              </Link>

              {k.etiketler.length > 0 && <KayanEtiketler etiketler={k.etiketler} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}
