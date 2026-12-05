"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Firmalar listesinin o an açık olan adresini (kategori, sayfa numarası vb. dahil) tarayıcıda hatırlar.
// Firma detayındaki "Firmalar" / "← Listeye dön" bağlantısı bu adrese döner (ListeyeDonLink),
// böylece ziyaretçi 1. sayfaya değil, kaldığı sayfaya geri gelir.
export const SON_LISTE_ANAHTARI = "sonFirmaListesi";

export default function SonListeKaydet() {
  const yol = usePathname();
  const sorgu = useSearchParams().toString();
  useEffect(() => {
    try {
      sessionStorage.setItem(SON_LISTE_ANAHTARI, sorgu ? `${yol}?${sorgu}` : yol);
    } catch {
      // gizli sekme vb. durumlarda kaydedilemezse bağlantı /firmalar'a gider
    }
  }, [yol, sorgu]);
  return null;
}
