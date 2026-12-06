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

// Kategoriler bölümündeki bir sekmenin kart ızgarası
export default function KategoriKartlari({ kartlar }: { kartlar: (KategoriKarti & { resim: string })[] }) {
  if (kartlar.length === 0) {
    return <p className="text-sm text-gray-500 py-6 text-center">Bu tipte henüz firma yok.</p>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
      {kartlar.map((k) => {
        const ilkUc = k.etiketler.slice(0, 3);
        const kalan = k.etiketler.length - ilkUc.length;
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

              {ilkUc.length > 0 && (
                <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
                  {ilkUc.map((e) => (
                    <Link
                      key={e.anahtar}
                      href={e.url}
                      className="text-xs leading-snug bg-[#f4f6f9] text-gray-700 border border-[#e3e8ef] rounded-md px-2 py-1 hover:bg-[#1a3a6b] hover:text-white hover:border-[#1a3a6b] transition-colors"
                    >
                      {okunurAd(e.ad)} <span className="opacity-60">({sayi(e.firmaSayisi)})</span>
                    </Link>
                  ))}
                  {kalan > 0 && (
                    <Link href={k.url} className="text-xs leading-snug text-[#1a3a6b] font-medium px-2 py-1 hover:underline">
                      +{kalan} kategori
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
