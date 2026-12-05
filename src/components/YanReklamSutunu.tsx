"use client";

import { useState } from "react";
import ReklamPanelleri, { type YanReklamKonumu } from "@/components/ReklamPanelleri";
import SabitReklamAlani from "@/components/SabitReklamAlani";

// Detay sayfalarındaki sağ / sol reklam sütunu (YanReklamCercevesi kullanır).
// Alan Yönetim Paneli'nden kapatıldıysa sütun tamamen kalkar, sayfa içeriği o tarafa genişler.
export default function YanReklamSutunu({ konum, adet, kategori }: { konum: YanReklamKonumu; adet: number; kategori?: string }) {
  const [kapali, setKapali] = useState(false);
  if (kapali) return null;
  return (
    <div className="hidden lg:block w-56 xl:w-72 shrink-0 pt-12">
      {/* Üstteki sabit menünün altında durur; ekrana sığmazsa reklam resimleri küçültülür */}
      <SabitReklamAlani>
        <ReklamPanelleri konum={konum} adet={adet} kategori={kategori} onKapali={() => setKapali(true)} />
      </SabitReklamAlani>
    </div>
  );
}
