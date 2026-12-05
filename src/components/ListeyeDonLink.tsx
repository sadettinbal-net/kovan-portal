"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SON_LISTE_ANAHTARI } from "@/components/SonListeKaydet";

// Firma detayından listeye dönüş bağlantısı: ziyaretçinin en son baktığı Firmalar sayfasına
// (aynı kategori ve aynı sayfa numarasıyla) döner. Hatırlanan liste yoksa /firmalar açılır.
// yalnizcaKayitliysa: hatırlanan liste yoksa hiç gösterilmez (ör. "← Listeye dön" düğmesi)
export default function ListeyeDonLink({ children, className, yalnizcaKayitliysa = false }: { children: React.ReactNode; className?: string; yalnizcaKayitliysa?: boolean }) {
  const [adres, setAdres] = useState<string | null>(null);
  useEffect(() => {
    try {
      const kayitli = sessionStorage.getItem(SON_LISTE_ANAHTARI);
      if (kayitli && kayitli.startsWith("/firmalar")) setAdres(kayitli);
    } catch {
      // okunamazsa varsayılan adres kalır
    }
  }, []);
  if (yalnizcaKayitliysa && !adres) return null;
  return (
    <Link href={adres || "/firmalar"} className={className}>
      {children}
    </Link>
  );
}
