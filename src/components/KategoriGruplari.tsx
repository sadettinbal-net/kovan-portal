import Link from "next/link";
import Image from "next/image";
import type { GrupOzeti } from "@/lib/kategoriGruplari";

const sayi = (n: number) => n.toLocaleString("tr-TR");

// "TORNACILAR,KAYNAKÇILAR" → "Tornacılar, Kaynakçılar" (kategori adları veritabanında büyük harfle)
function okunurAd(ad: string) {
  return ad
    .replace(/\s*,\s*/g, ", ")
    .replace(/(\S)\(/g, "$1 (")
    .toLocaleLowerCase("tr-TR")
    .replace(/(^|[\s(])(\p{L})/gu, (_, once: string, harf: string) => once + harf.toLocaleUpperCase("tr-TR"))
    .replace(/ (Ve|Ile) /g, (m) => m.toLocaleLowerCase("tr-TR"));
}

export default function KategoriGruplari({ gruplar }: { gruplar: (GrupOzeti & { resim: string })[] }) {
  if (gruplar.length === 0) return null;
  const toplamKategori = gruplar.reduce((t, g) => t + g.kategoriler.length, 0);

  return (
    <section className="mb-6">
      <div className="flex items-end justify-between mb-3 gap-3">
        <div>
          <h2 className="text-[#1a3a6b] font-bold text-lg">Kategoriler</h2>
          <p className="text-sm text-gray-500">İhtiyacın olan hizmeti kategoriye göre bul.</p>
        </div>
        <Link href="/firmalar?firma_tipi=siteli" className="text-sm text-[#1a3a6b] hover:underline whitespace-nowrap">
          Tüm kategoriler ({toplamKategori})
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
        {gruplar.map((g) => {
          const grupUrl = `/firmalar?firma_tipi=siteli&grup=${g.slug}`;
          const ilkUc = g.kategoriler.slice(0, 3);
          const kalan = g.kategoriler.length - ilkUc.length;
          return (
            <div
              key={g.slug}
              className="group relative bg-white border border-[#dde3ec] rounded-xl overflow-hidden hover:border-[#1a3a6b] hover:shadow-md transition-all"
            >
              <div className="relative h-28 bg-gradient-to-br from-[#eaf3ff] to-[#d0e6ff] overflow-hidden">
                <Image
                  src={g.resim}
                  alt={g.ad}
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
                      {g.ikon.map((d, i) => (
                        <path key={i} d={d} />
                      ))}
                    </svg>
                  </span>
                  <p className="text-xs text-gray-500 pb-0.5">
                    {sayi(g.firmaSayisi)} firma · {g.kategoriler.length} kategori
                  </p>
                </div>

                {/* Kartın tamamı tıklanabilir: başlık linki kartı kaplar */}
                <Link
                  href={grupUrl}
                  className="block mt-2 font-bold text-[#1a3a6b] leading-tight group-hover:text-[#2554a0] after:absolute after:inset-0"
                >
                  {g.ad}
                </Link>

                <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
                  {ilkUc.map((k) => (
                    <Link
                      key={k.id}
                      href={`/firmalar?firma_tipi=siteli&kategori=${encodeURIComponent(k.ad)}`}
                      className="text-xs leading-snug bg-[#f4f6f9] text-gray-700 border border-[#e3e8ef] rounded-md px-2 py-1 hover:bg-[#1a3a6b] hover:text-white hover:border-[#1a3a6b] transition-colors"
                    >
                      {okunurAd(k.ad)} <span className="opacity-60">({sayi(k.firmaSayisi)})</span>
                    </Link>
                  ))}
                  {kalan > 0 && (
                    <Link
                      href={grupUrl}
                      className="text-xs leading-snug text-[#1a3a6b] font-medium px-2 py-1 hover:underline"
                    >
                      +{kalan} kategori
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
