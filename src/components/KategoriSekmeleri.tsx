"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";

// Ana sayfa Kategoriler bölümü: Sanayi Sitesi / Sanayi Dışı / Kurumsal sekmeleri.
// Kartlar sunucuda hazırlanıp gelir; burada yalnızca hangi sekmenin görüneceği seçilir.
export type KategoriSekmesi = {
  anahtar: string;
  ad: string;
  firmaSayisi: number;
  kategoriSayisi: number;
  hepsiUrl: string;
  icerik: ReactNode;
};

const sayi = (n: number) => n.toLocaleString("tr-TR");

export default function KategoriSekmeleri({ sekmeler }: { sekmeler: KategoriSekmesi[] }) {
  const [secili, setSecili] = useState(sekmeler[0]?.anahtar);
  const aktif = sekmeler.find((s) => s.anahtar === secili) ?? sekmeler[0];
  if (!aktif) return null;

  return (
    <section className="mb-6">
      <div className="flex items-end justify-between mb-3 gap-3">
        <div>
          <h2 className="text-[#1a3a6b] font-bold text-lg">Kategoriler</h2>
          <p className="text-sm text-gray-500">İhtiyacın olan hizmeti kategoriye göre bul.</p>
        </div>
        <Link href={aktif.hepsiUrl} className="text-sm text-[#1a3a6b] hover:underline whitespace-nowrap">
          Tümü ({aktif.kategoriSayisi} kategori)
        </Link>
      </div>

      <div role="tablist" aria-label="Firma tipi" className="flex gap-1 overflow-x-auto border-b border-[#dde3ec] mb-3">
        {sekmeler.map((s) => {
          const seciliMi = s.anahtar === aktif.anahtar;
          return (
            <button
              key={s.anahtar}
              type="button"
              role="tab"
              id={`kategori-sekme-${s.anahtar}`}
              aria-selected={seciliMi}
              aria-controls={`kategori-panel-${s.anahtar}`}
              onClick={() => setSecili(s.anahtar)}
              className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold transition-colors ${
                seciliMi
                  ? "border-[#e8a020] text-[#1a3a6b]"
                  : "border-transparent text-gray-500 hover:text-[#1a3a6b]"
              }`}
            >
              {s.ad}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                  seciliMi ? "bg-[#e8a020] text-white" : "bg-gray-100 text-gray-500"
                }`}
              >
                {sayi(s.firmaSayisi)}
              </span>
            </button>
          );
        })}
      </div>

      {sekmeler.map((s) => (
        <div
          key={s.anahtar}
          role="tabpanel"
          id={`kategori-panel-${s.anahtar}`}
          aria-labelledby={`kategori-sekme-${s.anahtar}`}
          hidden={s.anahtar !== aktif.anahtar}
        >
          {s.icerik}
        </div>
      ))}
    </section>
  );
}
