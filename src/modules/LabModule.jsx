import React, { useEffect, useState } from 'react';
import {
  Plus, Trash2, Pencil, FileDown, FileText, Printer, Save, RefreshCw, Settings, Send, ClipboardList,
} from 'lucide-react';
import {
  Card, Button, Field, Input, Select, Textarea, Modal, Table, Badge, Tabs, EmptyState,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { store } from '../lib/store';
import { randomId, uuid } from '../lib/crypto';
import {
  UYGULAMA_YERLERI, TALEP_TURLERI, ACILIYETLER, TALEP_DURUMLARI, BECERI_DURUMLARI, fmtTarih, bugunISO,
} from '../lib/constants';
import { exportDocx, exportXlsx, printA4, htmlTable, downloadBlob } from '../lib/exportUtils';
import { YardimBandi } from '../components/Yardim';

const SYNC_KEY = 'firat_lab_sync_url';

const durumRenk = (d) => (d === 'Giderildi' ? 'green' : d === 'Beklemede' ? 'yellow' : d === 'İnceleniyor' ? 'blue' : 'teal');
const aciliyetRenk = (a) => (a === 'Kritik' ? 'red' : a === 'Yüksek' ? 'yellow' : a === 'Orta' ? 'blue' : 'slate');

function TalepEditor({ open, onClose, mevcut, abdId, onSaved, onToast }) {
  const bos = {
    uygulama_yeri: UYGULAMA_YERLERI[0], talep_turu: TALEP_TURLERI[0], aciliyet: ACILIYETLER[1],
    aciklama: '', talep_eden: '', tarih: fmtTarih(), durum: 'Beklemede', islem_aciklamasi: '',
  };
  const [f, setF] = useState(bos);
  useEffect(() => {
    if (open) setF(mevcut ? { ...bos, ...mevcut } : bos);
  }, [open, mevcut]);

  const kaydet = async () => {
    if (!f.aciklama.trim() || !f.talep_eden.trim()) {
      onToast('Açıklama ve talep eden zorunludur.', 'warn');
      return;
    }
    try {
      const veri = { ...f, abd_id: abdId };
      if (mevcut?.talep_id) {
        await store.update('lab_talepleri', mevcut.talep_id, veri);
        onToast('Talep güncellendi.');
      } else {
        await store.insert('lab_talepleri', { ...veri, talep_id: randomId('TLP') });
        onToast('Talep oluşturuldu.');
      }
      onSaved();
      onClose();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={mevcut ? `Talep Düzenle — ${mevcut.talep_id}` : 'Yeni Eksiklik Bildirimi / Talep'}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Uygulama Yeri / Lab Adı">
          <Select value={f.uygulama_yeri} onChange={(e) => setF({ ...f, uygulama_yeri: e.target.value })}>
            {UYGULAMA_YERLERI.map((y) => <option key={y}>{y}</option>)}
          </Select>
        </Field>
        <Field label="Talep Türü">
          <Select value={f.talep_turu} onChange={(e) => setF({ ...f, talep_turu: e.target.value })}>
            {TALEP_TURLERI.map((t) => <option key={t}>{t}</option>)}
          </Select>
        </Field>
        <Field label="Aciliyet">
          <Select value={f.aciliyet} onChange={(e) => setF({ ...f, aciliyet: e.target.value })}>
            {ACILIYETLER.map((a) => <option key={a}>{a}</option>)}
          </Select>
        </Field>
        <Field label="Tarih">
          <Input type="date" value={f.tarih?.includes('.') ? bugunISO() : f.tarih} onChange={(e) => setF({ ...f, tarih: e.target.value })} />
        </Field>
      </div>
      <Field label="Açıklama (Eksiklik / Talep Detayı)" className="mt-3">
        <Textarea rows={4} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
      </Field>
      <Field label="Talep Eden" className="mt-3">
        <Input value={f.talep_eden} onChange={(e) => setF({ ...f, talep_eden: e.target.value })} placeholder="Ad Soyad / Unvan" />
      </Field>
      {mevcut && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            <Field label="Durum">
              <Select value={f.durum} onChange={(e) => setF({ ...f, durum: e.target.value })}>
                {TALEP_DURUMLARI.map((d) => <option key={d}>{d}</option>)}
              </Select>
            </Field>
            <Field label="Güncelleyen">
              <Input value={f.guncelleyen || ''} onChange={(e) => setF({ ...f, guncelleyen: e.target.value })} />
            </Field>
          </div>
          <Field label="Yapılan İşlem Açıklaması" className="mt-3">
            <Textarea rows={3} value={f.islem_aciklamasi || ''} onChange={(e) => setF({ ...f, islem_aciklamasi: e.target.value })} />
          </Field>
        </>
      )}
      <div className="flex justify-end gap-2 mt-5">
        <Button variant="outline" onClick={onClose}>Vazgeç</Button>
        <Button variant="turkuaz" onClick={kaydet}><Save size={16} /> Kaydet</Button>
      </div>
    </Modal>
  );
}

function tutanakBloklari(talepler, abd) {
  return [
    {
      type: 'table',
      rows: [
        ['Talep ID', 'Uygulama Yeri', 'Talep Türü', 'Aciliyet', 'Açıklama', 'Talep Eden', 'Tarih', 'Durum', 'Yapılan İşlem'],
        ...talepler.map((t) => [
          t.talep_id, t.uygulama_yeri, t.talep_turu, t.aciliyet, t.aciklama, t.talep_eden, t.tarih, t.durum, t.islem_aciklamasi || '-',
        ]),
      ],
    },
    { type: 'p', text: `Toplam ${talepler.length} talep incelenmiştir. İşbu tutanak eksiklik giderme sürecinin resmi kaydı olarak düzenlenmiştir.` },
  ];
}

// ---------------- Beceri Değerlendirme ----------------

function BeceriEditor({ open, onClose, mevcut, abdId, onSaved, onToast }) {
  const bos = {
    uygulama_adi: '', uygulama_tarihi: bugunISO(), egitmen: '',
    ogrenciler: [], beceriler: [], kayitlar: {}, devam: {},
  };
  const [f, setF] = useState(bos);
  const [yeniOgr, setYeniOgr] = useState({ okul_no: '', ad_soyad: '' });
  const [yeniBeceri, setYeniBeceri] = useState('');

  useEffect(() => {
    if (open) setF(mevcut ? { ...bos, ...mevcut } : bos);
  }, [open, mevcut]);

  const hucre = (okulNo, bAd) => f.kayitlar[`${okulNo}|${bAd}`] || '';

  const hucreAyarla = (okulNo, bAd, deger) => {
    setF({ ...f, kayitlar: { ...f.kayitlar, [`${okulNo}|${bAd}`]: deger } });
  };

  const kaydet = async () => {
    if (!f.uygulama_adi.trim()) {
      onToast('Uygulama adı zorunludur.', 'warn');
      return;
    }
    try {
      const veri = { ...f, abd_id: abdId };
      if (mevcut?.id) {
        await store.update('lab_beceriler', mevcut.id, veri);
        onToast('Beceri çizelgesi güncellendi.');
      } else {
        await store.insert('lab_beceriler', { ...veri, id: uuid() });
        onToast('Beceri çizelgesi oluşturuldu.');
      }
      onSaved();
      onClose();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={mevcut ? 'Beceri Çizelgesini Düzenle' : 'Yeni Lab Beceri Değerlendirme Çizelgesi'} wide>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Field label="Uygulama Adı *"><Input value={f.uygulama_adi} onChange={(e) => setF({ ...f, uygulama_adi: e.target.value })} placeholder="örn. Enjeksiyon Uygulaması" /></Field>
        <Field label="Uygulama Tarihi"><Input type="date" value={f.uygulama_tarihi} onChange={(e) => setF({ ...f, uygulama_tarihi: e.target.value })} /></Field>
        <Field label="Eğitmen"><Input value={f.egitmen} onChange={(e) => setF({ ...f, egitmen: e.target.value })} /></Field>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
        <div>
          <h4 className="font-bold text-sm text-lacivert mb-2">Öğrenciler</h4>
          <div className="flex gap-2 mb-2">
            <Input placeholder="Okul No" value={yeniOgr.okul_no} onChange={(e) => setYeniOgr({ ...yeniOgr, okul_no: e.target.value })} />
            <Input placeholder="Ad Soyad" value={yeniOgr.ad_soyad} onChange={(e) => setYeniOgr({ ...yeniOgr, ad_soyad: e.target.value })} />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (!yeniOgr.okul_no.trim() || !yeniOgr.ad_soyad.trim()) return;
                setF({ ...f, ogrenciler: [...f.ogrenciler, { ...yeniOgr }] });
                setYeniOgr({ okul_no: '', ad_soyad: '' });
              }}
            >
              <Plus size={14} />
            </Button>
          </div>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {f.ogrenciler.map((o, i) => (
              <div key={i} className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-1.5 text-sm">
                <span>{o.okul_no} — {o.ad_soyad}</span>
                <button className="text-red-500" onClick={() => setF({ ...f, ogrenciler: f.ogrenciler.filter((_, j) => j !== i) })}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h4 className="font-bold text-sm text-lacivert mb-2">Beceri Adımları</h4>
          <div className="flex gap-2 mb-2">
            <Input placeholder="Beceri adı" value={yeniBeceri} onChange={(e) => setYeniBeceri(e.target.value)} />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (!yeniBeceri.trim()) return;
                setF({ ...f, beceriler: [...f.beceriler, yeniBeceri.trim()] });
                setYeniBeceri('');
              }}
            >
              <Plus size={14} />
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {f.beceriler.map((b, i) => (
              <span key={i} className="inline-flex items-center gap-1 bg-teal-50 text-teal-800 rounded-full px-3 py-1 text-xs font-semibold">
                {b}
                <button onClick={() => setF({ ...f, beceriler: f.beceriler.filter((_, j) => j !== i) })}>×</button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {f.ogrenciler.length > 0 && f.beceriler.length > 0 && (
        <div className="mt-6 overflow-x-auto border border-slate-200 rounded-lg">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-2 py-2 text-left">Öğrenci</th>
                {f.beceriler.map((b) => <th key={b} className="px-2 py-2">{b}</th>)}
                <th className="px-2 py-2">Devam</th>
              </tr>
            </thead>
            <tbody>
              {f.ogrenciler.map((o) => (
                <tr key={o.okul_no} className="border-t border-slate-100">
                  <td className="px-2 py-1.5 whitespace-nowrap">{o.ad_soyad}</td>
                  {f.beceriler.map((b) => (
                    <td key={b} className="px-2 py-1.5">
                      <select
                        className="border border-slate-200 rounded px-1.5 py-1"
                        value={hucre(o.okul_no, b)}
                        onChange={(e) => hucreAyarla(o.okul_no, b, e.target.value)}
                      >
                        <option value="">—</option>
                        {BECERI_DURUMLARI.map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </td>
                  ))}
                  <td className="px-2 py-1.5">
                    <select
                      className="border border-slate-200 rounded px-1.5 py-1"
                      value={f.devam?.[o.okul_no] ?? ''}
                      onChange={(e) => setF({ ...f, devam: { ...f.devam, [o.okul_no]: e.target.value } })}
                    >
                      <option value="">—</option>
                      <option value="Geldi">Geldi</option>
                      <option value="Gelmedi">Gelmedi</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-end gap-2 mt-6">
        <Button variant="outline" onClick={onClose}>Vazgeç</Button>
        <Button variant="turkuaz" onClick={kaydet}><Save size={16} /> Kaydet</Button>
      </div>
    </Modal>
  );
}

function beceriCikti(b, tip, abd) {
  const rows = [
    ['Öğrenci No', 'Ad Soyad', ...b.beceriler, 'Devam'],
    ...b.ogrenciler.map((o) => [
      o.okul_no,
      o.ad_soyad,
      ...b.beceriler.map((bk) => b.kayitlar[`${o.okul_no}|${bk}`] || '-'),
      b.devam?.[o.okul_no] || '-',
    ]),
  ];
  const belge = `Lab Beceri Değerlendirme Çizelgesi — ${b.uygulama_adi}`;
  const imzalar = [
    { rol: 'Eğitmen Öğretim Elemanı', ad: b.egitmen, tarih: fmtTarih() },
    { rol: 'Lab Sorumlusu', ad: '', tarih: fmtTarih() },
  ];
  if (tip === 'xlsx') exportXlsx({ abd, belgeAdi: belge, sheets: [{ name: 'Beceri Çizelgesi', rows }], imzalar, filename: belge });
  else if (tip === 'docx') exportDocx({ abd, belgeAdi: belge, blocks: [{ type: 'p', text: `Uygulama Tarihi: ${b.uygulama_tarihi || '-'}` }, { type: 'table', rows }], imzalar, filename: belge });
  else printA4({ abd, belgeAdi: belge, html: `<p>Uygulama Tarihi: ${b.uygulama_tarihi || '-'}</p>${htmlTable(rows)}`, imzalar });
}

// ---------------- Ana Modül ----------------

export default function LabModule({ onToast }) {
  const { abdId, selectedAbd } = useApp();
  const [tab, setTab] = useState('talepler');
  const [talepler, setTalepler] = useState([]);
  const [beceriler, setBeceriler] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [duzenlenen, setDuzenlenen] = useState(null);
  const [beceriOpen, setBeceriOpen] = useState(false);
  const [duzenlenenBeceri, setDuzenlenenBeceri] = useState(null);
  const [syncUrl, setSyncUrl] = useState(localStorage.getItem(SYNC_KEY) || '');
  const [syncBusy, setSyncBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const yukle = async () => {
    if (!abdId) return;
    setLoading(true);
    try {
      const [t, b] = await Promise.all([
        store.list('lab_talepleri', { abdId }),
        store.list('lab_beceriler', { abdId }),
      ]);
      setTalepler(t);
      setBeceriler(b);
    } catch (e) {
      onToast(`Veri alınamadı: ${e.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    yukle();
  }, [abdId]);

  const sil = async (id) => {
    if (!window.confirm('Talep silinecek. Onaylıyor musunuz?')) return;
    await store.remove('lab_talepleri', id);
    onToast('Talep silindi.');
    yukle();
  };

  const tutanak = (tip) => {
    const belge = `Eksiklik Giderme Tutanağı — ${selectedAbd?.ad || ''}`;
    const imzalar = [
      { rol: 'Komisyon Başkanı', ad: '', tarih: fmtTarih() },
      { rol: 'Komisyon Üyesi', ad: '', tarih: fmtTarih() },
      { rol: 'İlgili Birim Sorumlusu', ad: '', tarih: fmtTarih() },
    ];
    const bloklar = tutanakBloklari(talepler, selectedAbd?.ad);
    if (tip === 'xlsx')
      exportXlsx({
        abd: selectedAbd?.ad,
        belgeAdi: belge,
        sheets: [{ name: 'Tutanak', rows: bloklar[0].rows }],
        imzalar,
        filename: belge,
      });
    else if (tip === 'docx') exportDocx({ abd: selectedAbd?.ad, belgeAdi: belge, blocks: bloklar, imzalar, filename: belge });
    else printA4({ abd: selectedAbd?.ad, belgeAdi: belge, html: htmlTable(bloklar[0].rows), imzalar });
  };

  const csvDisa = () => {
    const head = ['TalepID', 'ABD', 'UygulamaYeri', 'TalepTuru', 'Aciliyet', 'Aciklama', 'TalepEden', 'Tarih', 'Durum', 'IslemAciklamasi'];
    const rows = talepler.map((t) => [
      t.talep_id, selectedAbd?.ad || '', t.uygulama_yeri, t.talep_turu, t.aciliyet,
      `"${(t.aciklama || '').replace(/"/g, '""')}"`, t.talep_eden, t.tarih, t.durum,
      `"${(t.islem_aciklamasi || '').replace(/"/g, '""')}"`,
    ]);
    const csv = '\uFEFF' + [head.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `lab_talepleri_${new Date().toISOString().slice(0, 10)}.csv`);
    onToast('CSV indirildi (Google Sheets uyumlu başlıklar).');
  };

  const sheetsGonder = async () => {
    if (!syncUrl.trim()) {
      onToast('Önce Ayarlar sekmesinden Google Apps Script Web App URL\'si tanımlayın.', 'warn');
      setSettingsOpen(true);
      return;
    }
    setSyncBusy(true);
    try {
      const res = await fetch(syncUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json;charset=utf-8' },
        body: JSON.stringify({
          kaynak: 'Firat_SBF_Lab_Talep_Sistemi',
          abd: selectedAbd?.ad,
          talepler,
          zaman: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error(`Sunucu yanıtı: ${res.status}`);
      onToast('Talepler Google Sheets / Apps Script hedefine gönderildi.');
    } catch (e) {
      onToast(`Senkronizasyon başarısız: ${e.message}. Apps Script Web App'inizde "Anyone" erişimine izin verildiğinden ve CORS başlıklarının gönderildiğinden emin olun.`, 'error');
    } finally {
      setSyncBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-lacivert">Modül 2 · Laboratuvar ve Saha Uygulamaları</h1>
          <p className="text-sm text-slate-500">
            Eksiklik giderme ve talep sistemi — komisyon takip panosu, resmi tutanaklar ve beceri değerlendirme çizelgeleri.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => setSettingsOpen(true)}><Settings size={16} /> Senkronizasyon Ayarları</Button>
          <Button variant="outline" onClick={sheetsGonder} disabled={syncBusy}><Send size={16} /> {syncBusy ? 'Gönderiliyor…' : "Sheets'e Gönder"}</Button>
          <Button variant="outline" onClick={csvDisa} disabled={!talepler.length}><FileDown size={16} /> CSV</Button>
          <Button variant="outline" onClick={() => tutanak('docx')} disabled={!talepler.length}><FileText size={16} /> Tutanağı .docx</Button>
          <Button variant="outline" onClick={() => tutanak('xlsx')} disabled={!talepler.length}><FileDown size={16} /> .xlsx</Button>
          <Button variant="outline" onClick={() => tutanak('pdf')} disabled={!talepler.length}><Printer size={16} /> A4 PDF</Button>
          <Button variant="bordo" onClick={() => { setDuzenlenen(null); setEditorOpen(true); }}>
            <Plus size={16} /> Yeni Talep
          </Button>
        </div>
      </div>

      <YardimBandi modul="lab">
        Bu ekranda eksiklik ve talep kaydı oluşturabilir, kurul takip panosundan durum güncelleyebilir, beceri çizelgesi doldurabilir ve resmî tutanakları indirebilirsiniz.
      </YardimBandi>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'talepler', label: 'Eksiklik / Talep Yönetimi', count: talepler.length },
          { id: 'komisyon', label: 'Komisyon / Yönetim Takip Panosu' },
          { id: 'beceri', label: 'Lab Beceri Değerlendirme Çizelgesi', count: beceriler.length },
        ]}
      />

      {(tab === 'talepler' || tab === 'komisyon') && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {TALEP_DURUMLARI.map((d) => {
            const grup = talepler.filter((t) => t.durum === d);
            return (
              <Card key={d} title={d} subtitle={`${grup.length} talep`}>
                <div className="space-y-2">
                  {grup.length === 0 && <p className="text-xs text-slate-400 py-3 text-center">Bu durumda talep yok.</p>}
                  {grup.map((t) => (
                    <div key={t.talep_id} className="border border-slate-200 rounded-xl p-3 hover:border-turkuaz transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-lacivert">{t.talep_id}</span>
                        <Badge color={aciliyetRenk(t.aciliyet)}>{t.aciliyet}</Badge>
                      </div>
                      <div className="text-xs text-slate-600 mt-1.5">{t.talep_turu} · {t.uygulama_yeri}</div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{t.aciklama}</p>
                      <div className="text-[11px] text-slate-400 mt-1.5">{t.talep_eden} · {t.tarih}</div>
                      {t.islem_aciklamasi && (
                        <div className="text-[11px] text-teal-700 mt-1 bg-teal-50 rounded p-1.5">✔ {t.islem_aciklamasi}</div>
                      )}
                      <div className="flex gap-1 mt-2">
                        <Button size="sm" variant="outline" onClick={() => { setDuzenlenen(t); setEditorOpen(true); }}>
                          <Pencil size={12} /> Düzenle
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => sil(t.talep_id)}><Trash2 size={12} /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'beceri' && (
        <Card
          actions={
            <Button variant="turkuaz" onClick={() => { setDuzenlenenBeceri(null); setBeceriOpen(true); }}>
              <Plus size={16} /> Yeni Çizelge
            </Button>
          }
        >
          <Table
            head={['Uygulama', 'Tarih', 'Eğitmen', 'Öğrenci', 'Beceri', 'İşlemler']}
            rows={beceriler.map((b) => [
              b.uygulama_adi,
              b.uygulama_tarihi || '-',
              b.egitmen || '-',
              `${b.ogrenciler.length} öğrenci`,
              `${b.beceriler.length} adım`,
              <div key={b.id} className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => { setDuzenlenenBeceri(b); setBeceriOpen(true); }}><Pencil size={12} /> Düzenle</Button>
                <Button size="sm" variant="outline" onClick={() => beceriCikti(b, 'docx', selectedAbd?.ad)}><FileText size={12} /></Button>
                <Button size="sm" variant="outline" onClick={() => beceriCikti(b, 'xlsx', selectedAbd?.ad)}><FileDown size={12} /></Button>
                <Button size="sm" variant="outline" onClick={() => beceriCikti(b, 'pdf', selectedAbd?.ad)}><Printer size={12} /></Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    if (window.confirm('Çizelge silinsin mi?')) {
                      await store.remove('lab_beceriler', b.id);
                      yukle();
                    }
                  }}
                >
                  <Trash2 size={12} />
                </Button>
              </div>,
            ])}
            emptyText="Seçili ABD için beceri çizelgesi yok."
          />
        </Card>
      )}

      <TalepEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        mevcut={duzenlenen}
        abdId={abdId}
        onSaved={yukle}
        onToast={onToast}
      />
      <BeceriEditor
        open={beceriOpen}
        onClose={() => setBeceriOpen(false)}
        mevcut={duzenlenenBeceri}
        abdId={abdId}
        onSaved={yukle}
        onToast={onToast}
      />

      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Google Sheets / Apps Script Senkronizasyon Ayarları">
        <p className="text-sm text-slate-600 mb-4">
          Lab taleplerini Google Sheets'e aktarmak için, Sheets dosyanıza bağlı bir <b>Apps Script Web App</b> oluşturup
          dağıtım URL'sini buraya girin. "Sheets'e Gönder" düğmesi tüm talepleri JSON olarak
          <code className="bg-slate-100 px-1 rounded mx-1">POST</code> ile bu adrese iletir.
        </p>
        <Field label="Apps Script Web App URL">
          <Input value={syncUrl} onChange={(e) => setSyncUrl(e.target.value)} placeholder="https://script.google.com/macros/s/AKfy…/exec" />
        </Field>
        <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500 mt-3">
          Örnek Apps Script <code>doPost</code> gövdesi:
          <pre className="mt-1 overflow-x-auto">{`function doPost(e) {
  const veri = JSON.parse(e.postData.contents);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName('Talepler') || ss.insertSheet('Talepler');
  sh.clear();
  sh.appendRow(['TalepID','ABD','UygulamaYeri','TalepTuru','Aciliyet','Aciklama','TalepEden','Tarih','Durum']);
  veri.talepler.forEach(t => sh.appendRow([t.talep_id, veri.abd, t.uygulama_yeri,
    t.talep_turu, t.aciliyet, t.aciklama, t.talep_eden, t.tarih, t.durum]));
  return ContentService.createTextOutput(JSON.stringify({ok:true}));
}`}</pre>
        </div>
        <Button
          variant="turkuaz"
          className="mt-4"
          onClick={() => {
            localStorage.setItem(SYNC_KEY, syncUrl.trim());
            onToast('Senkronizasyon ayarı kaydedildi.');
            setSettingsOpen(false);
          }}
        >
          <Save size={16} /> Ayarı Kaydet
        </Button>
      </Modal>
    </div>
  );
}
