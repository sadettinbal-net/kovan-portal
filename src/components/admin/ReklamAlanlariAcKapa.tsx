'use client';

import { useEffect, useState } from 'react';

// Yönetim Paneli → Reklamlar: reklam alanlarını tek tıkla açıp kapatma.
// Kapalı alanda sitede hiçbir şey görünmez: ne bizim reklamımız, ne Google reklamı, ne de "Reklam Ver" yazısı.
// Reklamlar silinmez; alan yeniden açılınca kaldığı yerden görünmeye devam eder.
// Ayarlar reklam_alani_ayarlari tablosunda (supabase/migrations/20261205000000_reklam_alani_ayarlari.sql).

const TUMU = 'tumu';

// Alanlar sayfalara göre gruplanır (adlar Reklam Yönetimi'ndeki KONUM_ADLARI'ndan gelir)
const GRUPLAR: { baslik: string; alanlar: string[] }[] = [
  { baslik: 'Ana sayfa', alanlar: ['anasayfa_ust', 'sidebar', 'anasayfa_sol', 'anasayfa_sag'] },
  { baslik: 'Firmalar sayfası', alanlar: ['firmalar_sol', 'firmalar_sag', 'site_sol', 'site_sag', 'tip_sol', 'tip_sag'] },
  { baslik: 'Detay sayfaları ve Özel Firmalar', alanlar: ['detay_sol', 'detay_sag', 'ozel_sol', 'ozel_sag'] },
  { baslik: 'Sayfa içi ve açılır reklamlar', alanlar: ['video', 'popup'] },
];

function Anahtar({ acik, onClick, pasif }: { acik: boolean; onClick: () => void; pasif?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={acik}
      onClick={onClick}
      disabled={pasif}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${acik ? 'bg-green-500' : 'bg-gray-300'}`}
    >
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${acik ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  );
}

// adlar: alan adları (KONUM_ADLARI); aktifSayilari: her alanda yayında olan (aktif) reklam sayısı
export default function ReklamAlanlariAcKapa({ adlar, aktifSayilari }: { adlar: Record<string, string>; aktifSayilari: Record<string, number> }) {
  const [kapali, setKapali] = useState<Set<string>>(new Set());
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState('');
  const [kayitta, setKayitta] = useState<string | null>(null);
  const [acikPanel, setAcikPanel] = useState(false);

  useEffect(() => {
    fetch('/api/admin/reklam-alanlari', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (d.error) setHata('Ayarlar okunamadı: ' + d.error);
        else setKapali(new Set(d.kapali || []));
      })
      .catch(() => setHata('Ayarlar okunamadı.'))
      .finally(() => setYukleniyor(false));
  }, []);

  async function degistir(konum: string) {
    const simdiAcik = !kapali.has(konum);
    const yeni = new Set(kapali);
    if (simdiAcik) yeni.add(konum); else yeni.delete(konum);
    const eski = kapali;
    setKapali(yeni); // hemen göster, kaydedilemezse geri al
    setKayitta(konum);
    setHata('');
    try {
      const res = await fetch('/api/admin/reklam-alanlari', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ konum, acik: !simdiAcik }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Kaydedilemedi');
      }
    } catch (e) {
      setKapali(eski);
      setHata('Kaydedilemedi: ' + (e instanceof Error ? e.message : ''));
    } finally {
      setKayitta(null);
    }
  }

  const hepsiKapali = kapali.has(TUMU);
  const kapaliSayisi = GRUPLAR.flatMap(g => g.alanlar).filter(k => kapali.has(k)).length;

  return (
    <div className="mb-6 bg-white border border-gray-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setAcikPanel(a => !a)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-gray-50"
      >
        <div>
          <p className="font-semibold text-[#1a3a6b] text-sm">🔌 Reklam alanlarını aç / kapat</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {yukleniyor ? 'Yükleniyor...' : hepsiKapali
              ? 'Şu an sitedeki BÜTÜN reklam alanları kapalı.'
              : kapaliSayisi > 0 ? `${kapaliSayisi} alan kapalı, diğerleri açık.` : 'Bütün reklam alanları açık.'}
          </p>
        </div>
        <span className="text-gray-400 text-sm">{acikPanel ? '▲' : '▼'}</span>
      </button>

      {acikPanel && (
        <div className="border-t border-gray-100 p-4">
          <p className="text-xs text-gray-500 mb-3">
            Kapattığınız alan sitede tamamen gizlenir: o alanda ne sizin reklamınız, ne Google reklamı, ne de &quot;Reklam Ver&quot; yazısı çıkar.
            Reklamlarınız silinmez; alanı yeniden açınca görünmeye devam eder.
          </p>

          {hata && <div className="mb-3 px-3 py-2 rounded-lg text-xs bg-red-50 text-red-700 border border-red-200">{hata}</div>}

          {/* Ana anahtar */}
          <div className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 mb-4 border ${hepsiKapali ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
            <div>
              <p className="text-sm font-semibold text-gray-800">Tüm reklam alanları</p>
              <p className="text-[11px] text-gray-500">Kapatırsanız aşağıdaki ayarlara bakılmaksızın sitede hiç reklam alanı görünmez.</p>
            </div>
            <Anahtar acik={!hepsiKapali} onClick={() => degistir(TUMU)} pasif={yukleniyor || kayitta === TUMU} />
          </div>

          <div className={`grid sm:grid-cols-2 gap-4 ${hepsiKapali ? 'opacity-50' : ''}`}>
            {GRUPLAR.map(g => (
              <div key={g.baslik}>
                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">{g.baslik}</p>
                <div className="space-y-1.5">
                  {g.alanlar.map(k => {
                    const acik = !kapali.has(k);
                    const sayi = aktifSayilari[k] || 0;
                    return (
                      <div key={k} className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 px-3 py-2">
                        <div className="min-w-0">
                          <p className={`text-sm ${acik ? 'text-gray-800' : 'text-gray-400 line-through'}`}>{adlar[k] || k}</p>
                          <p className="text-[11px] text-gray-400">{sayi > 0 ? `${sayi} aktif reklam` : 'Kendi reklamınız yok'}</p>
                        </div>
                        <Anahtar acik={acik} onClick={() => degistir(k)} pasif={yukleniyor || kayitta === k} />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          {hepsiKapali && <p className="text-[11px] text-red-600 mt-3">&quot;Tüm reklam alanları&quot; kapalı olduğu için tek tek ayarlar şu an geçerli değil.</p>}
        </div>
      )}
    </div>
  );
}
