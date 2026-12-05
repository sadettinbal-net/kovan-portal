"use client";

import { useEffect, useRef } from "react";
import { useOzelReklam, reklamTikla } from "@/lib/useOzelReklam";
import { useCerezOnay } from "@/lib/cerezOnay";
import ReklamGorseli from "@/components/ReklamGorseli";

// ─── ADSENSE BİLGİLERİ (içerik içi / in-article) ───────────────────────────
const ADSENSE_CLIENT = "ca-pub-8884760724680185"; // ← Yayıncı ID'niz
const ADSENSE_SLOT   = "8100037780";              // ← Reklam birimi slot ID'si
// ─────────────────────────────────────────────────────────────────────────────

declare global {
  interface Window { adsbygoogle: unknown[] }
}

export default function VideoReklam({
  konum = "video",
  kategori,
}: {
  konum?: "video" | "popup";
  kategori?: string;
} = {}) {
  // Yöneticinin tanımladığı özel reklam (varsa Google yerine bu gösterilir)
  const { reklam, yuklendi, kapali } = useOzelReklam(konum, kategori);
  const pushed = useRef(false);
  const insRef = useRef<HTMLModElement>(null);
  // Google reklamı yalnızca reklam çerezlerine onay verildiyse gösterilir (KVKK)
  const cerezOnay = useCerezOnay();

  useEffect(() => {
    // Sadece özel reklam YOKKEN, veri yüklendiğinde ve çerez onayı varsa Google reklamını tetikle
    if (!yuklendi || kapali || reklam || cerezOnay !== "kabul") return;
    if (pushed.current) return;
    // Bu reklam alanı zaten doldurulmuşsa tekrar isteme (aksi halde AdSense
    // "All 'ins' elements ... already have ads" hatası verir; ör. geliştirme modunda çift çalışan effect)
    const ins = insRef.current;
    if (!ins || ins.getAttribute("data-adsbygoogle-status") || ins.childElementCount > 0) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense scripti henüz yüklenmedi veya alan doldurulamadı
    }
  }, [yuklendi, kapali, reklam, cerezOnay]);

  // Veri gelene kadar boş (yanıp sönmeyi önler)
  if (!yuklendi) return null;
  // Yönetim Paneli'nden kapatılan alan tamamen gizlenir
  if (kapali) return null;

  // ─── Yöneticinin özel reklamı ───────────────────────────────────────────
  if (reklam) {
    const gorsel = <ReklamGorseli reklam={reklam} className="rounded-lg overflow-hidden" />;
    return (
      <div className="my-6 icerik-reklami">
        <p className="text-[10px] text-gray-400 text-center mb-1 tracking-wide uppercase">Reklam</p>
        {reklam.link_url ? (
          <a
            href={reklam.link_url}
            target="_blank"
            rel="noopener sponsored"
            onClick={() => reklamTikla(reklam.id)}
          >
            {gorsel}
          </a>
        ) : (
          gorsel
        )}
      </div>
    );
  }

  // ─── Google AdSense (içerik içi) ────────────────────────────────────────
  const isPlaceholder =
    ADSENSE_CLIENT.includes("XXXX") || ADSENSE_SLOT.includes("XXXX");

  if (isPlaceholder) {
    return (
      <div className="my-6 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50 flex flex-col items-center justify-center py-8 gap-2">
        <span className="text-2xl">🎬</span>
        <p className="text-blue-700 font-semibold text-sm">Video Reklam Alanı</p>
        <p className="text-blue-500 text-xs text-center px-4">
          Google AdSense hesabı onaylandıktan sonra burada video reklam görünecek
        </p>
      </div>
    );
  }

  if (cerezOnay !== "kabul") return null;

  return (
    <div className="my-6 icerik-reklami">
      <p className="text-[10px] text-gray-400 text-center mb-1 tracking-wide uppercase">Reklam</p>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block", textAlign: "center" }}
        data-ad-layout="in-article"
        data-ad-format="fluid"
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={ADSENSE_SLOT}
      />
    </div>
  );
}
