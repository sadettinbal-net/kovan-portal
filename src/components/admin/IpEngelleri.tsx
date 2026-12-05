'use client';

import { useEffect, useState } from 'react';

// Yönetim Paneli → 🚫 IP Engelleri
// Kural (src/lib/ipSinirlama.ts): 24 saatte 300 istek → 24 saat engel; ikinci aşım → kalıcı engel.
// Listeler 20'şer kayıt.

type IpKaydi = {
  ip: string;
  sayi: number;
  pencere_baslangic: string;
  ihlal_sayisi: number;
  engel_bitis: string | null;
  kalici: boolean;
  kalici_tarih: string | null;
  son_istek: string;
  son_yol: string | null;
  user_agent: string | null;
};
type BeyazKayit = { ip: string; aciklama: string | null; olusturma: string };
type Liste = 'engelli' | 'yogun' | 'beyaz';

const tarih = (s: string | null) =>
  s ? new Date(s).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'short' }) : '—';

export default function IpEngelleri() {
  const [liste, setListe] = useState<Liste>('engelli');
  const [sayfa, setSayfa] = useState(1);
  const [kayitlar, setKayitlar] = useState<(IpKaydi | BeyazKayit)[]>([]);
  const [toplam, setToplam] = useState(0);
  const [sayfaBoyutu, setSayfaBoyutu] = useState(20);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [mesaj, setMesaj] = useState<{ tip: 'basari' | 'hata'; metin: string } | null>(null);
  const [yeniIp, setYeniIp] = useState('');
  const [yeniAciklama, setYeniAciklama] = useState('');

  // Liste, sayfa veya "yenile" değişince yeniden yüklenir.
  // "Yükleniyor" durumu, listeyi değiştiren tıklamalarda açılır (etki içinde doğrudan durum değiştirmemek için).
  const [yenile, setYenile] = useState(0);
  useEffect(() => {
    let iptal = false;
    fetch(`/api/admin/ip-engelleri?liste=${liste}&sayfa=${sayfa}`, { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Liste alınamadı.');
        return d;
      })
      .then((d) => {
        if (iptal) return;
        setKayitlar(d.kayitlar);
        setToplam(d.toplam);
        setSayfaBoyutu(d.sayfaBoyutu || 20);
      })
      .catch((e) => { if (!iptal) setMesaj({ tip: 'hata', metin: e instanceof Error ? e.message : 'Liste alınamadı.' }); })
      .finally(() => { if (!iptal) setYukleniyor(false); });
    return () => { iptal = true; };
  }, [liste, sayfa, yenile]);

  async function islemYap(islem: 'kaldir' | 'engelle' | 'beyaz_ekle' | 'beyaz_sil', ip: string, aciklama?: string) {
    const sorular: Record<string, string> = {
      kaldir: `${ip} adresinin engeli kaldırılsın mı?`,
      engelle: `${ip} adresi kalıcı olarak engellensin mi?`,
      beyaz_ekle: `${ip} adresi beyaz listeye eklensin mi? (Bu adres hiç engellenmez.)`,
      beyaz_sil: `${ip} adresi beyaz listeden çıkarılsın mı?`,
    };
    if (!confirm(sorular[islem])) return;
    setMesaj(null);
    const r = await fetch('/api/admin/ip-engelleri', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ islem, ip, aciklama }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMesaj({ tip: 'hata', metin: d.error || 'İşlem yapılamadı.' }); return; }
    setMesaj({ tip: 'basari', metin: 'İşlem tamam.' });
    setYeniIp(''); setYeniAciklama('');
    setYukleniyor(true);
    setYenile((n) => n + 1);
  }

  const sayfaSayisi = Math.max(1, Math.ceil(toplam / sayfaBoyutu));
  const sekme = (l: Liste, ad: string) => (
    <button onClick={() => { if (l !== liste || sayfa !== 1) { setYukleniyor(true); setListe(l); setSayfa(1); } }}
      className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${liste === l ? 'bg-[#1a3a6b] text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
      {ad}
    </button>
  );

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 md:p-6">
      <h2 className="text-lg font-bold text-gray-800 mb-1">🚫 IP Engelleri</h2>
      <p className="text-sm text-gray-500 mb-4">
        Bir IP 24 saatte 300&apos;den fazla istek yaparsa 24 saat engellenir; ikinci kez aşarsa kalıcı engellenir.
        Doğrulanmış arama motorları (Google, Bing, Yandex, Apple) ve beyaz listedeki adresler sayılmaz.
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {sekme('engelli', 'Engelli IP\'ler')}
        {sekme('yogun', 'Son 24 saatte en yoğun')}
        {sekme('beyaz', 'Beyaz liste')}
      </div>

      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <input value={yeniIp} onChange={(e) => setYeniIp(e.target.value)} placeholder="IP adresi"
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-44" />
        <input value={yeniAciklama} onChange={(e) => setYeniAciklama(e.target.value)} placeholder="Açıklama (beyaz liste için)"
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm flex-1 min-w-40" />
        <button onClick={() => yeniIp && islemYap('beyaz_ekle', yeniIp.trim(), yeniAciklama)}
          className="px-3 py-1.5 rounded-lg text-sm bg-green-600 text-white hover:bg-green-700">Beyaz listeye ekle</button>
        <button onClick={() => yeniIp && islemYap('engelle', yeniIp.trim())}
          className="px-3 py-1.5 rounded-lg text-sm bg-red-600 text-white hover:bg-red-700">Kalıcı engelle</button>
      </div>

      {mesaj && (
        <div className={`mb-4 px-3 py-2 rounded-lg text-sm ${mesaj.tip === 'basari' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{mesaj.metin}</div>
      )}

      <div className="overflow-x-auto">
        {liste === 'beyaz' ? (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-gray-500 border-b"><th className="py-2 pr-3">IP</th><th className="pr-3">Açıklama</th><th className="pr-3">Eklenme</th><th></th></tr></thead>
            <tbody>
              {(kayitlar as BeyazKayit[]).map((k) => (
                <tr key={k.ip} className="border-b last:border-0">
                  <td className="py-2 pr-3 font-mono">{k.ip}</td>
                  <td className="pr-3">{k.aciklama || '—'}</td>
                  <td className="pr-3 whitespace-nowrap">{tarih(k.olusturma)}</td>
                  <td className="text-right"><button onClick={() => islemYap('beyaz_sil', k.ip)} className="text-red-600 hover:underline">Çıkar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="py-2 pr-3">IP</th><th className="pr-3">Durum</th><th className="pr-3">24 saatteki istek</th>
                <th className="pr-3">Aşım</th><th className="pr-3">Son istek</th><th className="pr-3">Son sayfa</th><th></th>
              </tr>
            </thead>
            <tbody>
              {(kayitlar as IpKaydi[]).map((k) => {
                const geciciEngel = !k.kalici && k.engel_bitis && new Date(k.engel_bitis) > new Date();
                return (
                  <tr key={k.ip} className="border-b last:border-0 align-top">
                    <td className="py-2 pr-3 font-mono" title={k.user_agent || ''}>{k.ip}</td>
                    <td className="pr-3 whitespace-nowrap">
                      {k.kalici ? <span className="text-red-700 font-semibold">Kalıcı engel</span>
                        : geciciEngel ? <span className="text-orange-600 font-semibold">{tarih(k.engel_bitis)}&apos;e kadar</span>
                        : <span className="text-green-700">Serbest</span>}
                    </td>
                    <td className="pr-3">{k.sayi}</td>
                    <td className="pr-3">{k.ihlal_sayisi}</td>
                    <td className="pr-3 whitespace-nowrap">{tarih(k.son_istek)}</td>
                    <td className="pr-3 max-w-56 truncate" title={k.son_yol || ''}>{k.son_yol || '—'}</td>
                    <td className="text-right whitespace-nowrap space-x-3">
                      {(k.kalici || geciciEngel)
                        ? <button onClick={() => islemYap('kaldir', k.ip)} className="text-blue-700 hover:underline">Engeli kaldır</button>
                        : <button onClick={() => islemYap('engelle', k.ip)} className="text-red-600 hover:underline">Engelle</button>}
                      <button onClick={() => islemYap('beyaz_ekle', k.ip)} className="text-green-700 hover:underline">Beyaz liste</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {!yukleniyor && kayitlar.length === 0 && <p className="text-sm text-gray-500 py-6 text-center">Kayıt yok.</p>}
        {yukleniyor && <p className="text-sm text-gray-500 py-6 text-center">Yükleniyor…</p>}
      </div>

      <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
        <span>Toplam {toplam} kayıt</span>
        <div className="flex items-center gap-2">
          <button disabled={sayfa <= 1} onClick={() => { setYukleniyor(true); setSayfa(sayfa - 1); }} className="px-3 py-1 rounded border disabled:opacity-40">‹ Önceki</button>
          <span>{sayfa} / {sayfaSayisi}</span>
          <button disabled={sayfa >= sayfaSayisi} onClick={() => { setYukleniyor(true); setSayfa(sayfa + 1); }} className="px-3 py-1 rounded border disabled:opacity-40">Sonraki ›</button>
        </div>
      </div>
    </div>
  );
}
