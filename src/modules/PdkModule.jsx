import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, Trash2, Pencil, FileDown, FileText, Printer, Save, Upload, RefreshCw, Lock, Unlock, BarChart3, Settings,
} from 'lucide-react';
import {
  Card, Button, Field, Input, Select, Textarea, Modal, Table, Badge, Tabs, EmptyState,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { store } from '../lib/store';
import { randomId, uuid, encryptSecret, decryptSecret, isEncryptedPayload } from '../lib/crypto';
import {
  PDK_NEDENLERI, PDK_YONLENDIRME_BIRIMLERI, fmtTarih, bugunISO,
} from '../lib/constants';
import { exportDocx, exportXlsx, printA4, htmlTable, downloadBlob } from '../lib/exportUtils';
import { YardimBandi } from '../components/Yardim';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

const SHEET_ID = '1y02Qz-A1o-gzTc6S9QWKt1dZ5ankSqQGj9ali5itl0I';
const SHEET_ID_KEY = 'firat_pdk_sheet_id';

// Sheets başlıkları ↔ veritabanı sütunları (Hemşirelik_PDK_Veritabani ile birebir)
const TABLES = {
  ogrenciler: {
    table: 'pdk_ogrenciler',
    label: 'Öğrenciler',
    sheet: 'Ogrenciler',
    headers: [
      ['OkulNo', 'okul_no'], ['AdSoyad', 'ad_soyad'], ['Email', 'email'], ['Telefon', 'telefon'],
      ['Sinif', 'sinif'], ['Sifre', 'sifre'], ['OnamOnay', 'onam_onay'], ['KayıtTarihi', 'kayit_tarihi'],
    ],
    fields: [
      { k: 'okul_no', l: 'Okul No', req: true },
      { k: 'ad_soyad', l: 'Ad Soyad', req: true },
      { k: 'email', l: 'E-posta', type: 'email' },
      { k: 'telefon', l: 'Telefon' },
      { k: 'sinif', l: 'Sınıf', type: 'select', options: ['1. Sınıf', '2. Sınıf', '3. Sınıf', '4. Sınıf'] },
      { k: 'sifre', l: 'Şifre (legacy)' },
      { k: 'onam_onay', l: 'Onam Onayı', type: 'checkbox' },
      { k: 'kayit_tarihi', l: 'Kayıt Tarihi' },
    ],
    defaults: { sinif: '1. Sınıf', onam_onay: true, kayit_tarihi: bugunISO() },
  },
  komisyon: {
    table: 'pdk_komisyon',
    label: 'Komisyon Üyeleri',
    sheet: 'KomisyonUyeleri',
    headers: [['Eposta', 'eposta'], ['Parola', 'parola'], ['AdSoyad', 'ad_soyad'], ['Rol', 'rol']],
    fields: [
      { k: 'eposta', l: 'E-posta', req: true },
      { k: 'ad_soyad', l: 'Ad Soyad', req: true },
      { k: 'rol', l: 'Rol', type: 'select', options: ['Komisyon Üyesi', 'Komisyon Başkanı', 'Danışman'] },
      { k: 'parola', l: 'Parola (legacy — OTP girişine ek)' },
    ],
    defaults: { rol: 'Komisyon Üyesi' },
  },
  basvurular: {
    table: 'pdk_basvurular',
    label: 'Başvurular',
    sheet: 'Basvurular',
    headers: [
      ['BasvuruID', 'basvuru_id'], ['OkulNo', 'okul_no'], ['BasvuruNeden', 'basvuru_neden'], ['Detay', 'detay'],
      ['Tercih', 'tercih'], ['AcilYakin', 'acil_yakin'], ['AcilTel', 'acil_tel'], ['Durum', 'durum'], ['Tarih', 'tarih'],
    ],
    fields: [
      { k: 'basvuru_id', l: 'Başvuru ID (BSV-…)', auto: () => randomId('BSV') },
      { k: 'okul_no', l: 'Okul No', req: true },
      { k: 'basvuru_neden', l: 'Başvuru Nedeni', type: 'select', options: PDK_NEDENLERI },
      { k: 'detay', l: 'Detay', type: 'textarea' },
      { k: 'tercih', l: 'Tercih', type: 'select', options: ['Yüz Yüze', 'Çevrimiçi'] },
      { k: 'acil_yakin', l: 'Acil Durumda Aranacak Yakın' },
      { k: 'acil_tel', l: 'Acil Telefon' },
      { k: 'durum', l: 'Durum', type: 'select', options: ['Yeni Başvuru', 'Randevu Atandı', 'Görüşme Yapıldı', 'Kapatıldı'] },
      { k: 'tarih', l: 'Tarih' },
    ],
    defaults: { basvuru_neden: PDK_NEDENLERI[0], tercih: 'Yüz Yüze', durum: 'Yeni Başvuru', tarih: bugunISO() },
  },
  randevular: {
    table: 'pdk_randevular',
    label: 'Randevular',
    sheet: 'Randevular',
    headers: [
      ['RandevuID', 'randevu_id'], ['BasvuruID', 'basvuru_id'], ['OkulNo', 'okul_no'], ['AtananDanisman', 'atanan_danisman'],
      ['RandevuTarihi', 'randevu_tarihi'], ['RandevuSaati', 'randevu_saati'], ['Yontem', 'yontem'], ['Durum', 'durum'],
    ],
    fields: [
      { k: 'randevu_id', l: 'Randevu ID (RND-…)', auto: () => randomId('RND') },
      { k: 'basvuru_id', l: 'Başvuru ID (BSV-…)', req: true },
      { k: 'okul_no', l: 'Okul No', req: true },
      { k: 'atanan_danisman', l: 'Atanan Danışman' },
      { k: 'randevu_tarihi', l: 'Randevu Tarihi', type: 'date' },
      { k: 'randevu_saati', l: 'Randevu Saati', type: 'time' },
      { k: 'yontem', l: 'Yöntem', type: 'select', options: ['Yüz Yüze (Bölüm Görüşme Odası)', 'Çevrimiçi (Görüntülü)', 'Telefon'] },
      { k: 'durum', l: 'Durum', type: 'select', options: ['Planlandı', 'Tamamlandı', 'İptal Edildi', 'Ertelendi'] },
    ],
    defaults: { yontem: 'Yüz Yüze (Bölüm Görüşme Odası)', durum: 'Planlandı' },
  },
  notlar: {
    table: 'pdk_gorusme_notlari',
    label: 'Görüşme Notları',
    sheet: 'GorusmeNotlari',
    headers: [
      ['KayitID', 'kayit_id'], ['RandevuID', 'randevu_id'], ['OkulNo', 'okul_no'], ['SeansNo', 'seans_no'],
      ['Notlar', 'notlar'], ['KisiselGelisimEylemleri', 'kisisel_gelisim_eylemleri'],
      ['SonrakiSeansTarihi', 'sonraki_seans_tarihi'], ['GizliNot', 'gizli_not'],
    ],
    fields: [
      { k: 'kayit_id', l: 'Kayıt ID (NOT-…)', auto: () => randomId('NOT') },
      { k: 'randevu_id', l: 'Randevu ID (RND-…)', req: true },
      { k: 'okul_no', l: 'Okul No', req: true },
      { k: 'seans_no', l: 'Seans No', type: 'number' },
      { k: 'notlar', l: 'Görüşme Notları', type: 'textarea' },
      { k: 'kisisel_gelisim_eylemleri', l: 'Kişisel Gelişim Eylemleri', type: 'textarea' },
      { k: 'sonraki_seans_tarihi', l: 'Sonraki Seans Tarihi', type: 'date' },
    ],
    defaults: { seans_no: 1 },
  },
  yonlendirmeler: {
    table: 'pdk_yonlendirmeler',
    label: 'Yönlendirmeler',
    sheet: 'Yonlendirmeler',
    headers: [
      ['YonlendirmeID', 'yonlendirme_id'], ['OkulNo', 'okul_no'], ['YonlendirilenBirim', 'yonlendirilen_birim'],
      ['Gerekce', 'gerekce'], ['Tarih', 'tarih'],
    ],
    fields: [
      { k: 'yonlendirme_id', l: 'Yönlendirme ID', auto: () => randomId('YON') },
      { k: 'okul_no', l: 'Okul No', req: true },
      { k: 'yonlendirilen_birim', l: 'Yönlendirilen Birim', type: 'select', options: PDK_YONLENDIRME_BIRIMLERI },
      { k: 'gerekce', l: 'Gerekçe', type: 'textarea' },
      { k: 'tarih', l: 'Tarih' },
    ],
    defaults: { yonlendirilen_birim: PDK_YONLENDIRME_BIRIMLERI[0], tarih: bugunISO() },
  },
};

// ---------------- Genel Kayıt Editörü ----------------

function KayitEditor({ open, onClose, cfg, mevcut, onSaved, onToast }) {
  const { vaultPin } = useApp();
  const [f, setF] = useState({});
  const [gizliMetin, setGizliMetin] = useState('');
  useEffect(() => {
    if (open) {
      const base = {};
      cfg.fields.forEach((fd) => {
        if (fd.auto && !mevcut) base[fd.k] = fd.auto();
        else base[fd.k] = mevcut?.[fd.k] ?? cfg.defaults?.[fd.k] ?? '';
      });
      setF(base);
      setGizliMetin('');
    }
  }, [open, cfg, mevcut]);

  const kaydet = async () => {
    for (const fd of cfg.fields) {
      if (fd.req && !String(f[fd.k] ?? '').trim()) {
        onToast(`${fd.l} zorunludur.`, 'warn');
        return;
      }
    }
    try {
      const veri = { ...f };
      if (cfg.table === 'pdk_gorusme_notlari') {
        veri.seans_no = Number(veri.seans_no) || 1;
        if (gizliMetin.trim()) {
          const pin = vaultPin;
          if (!pin) {
            onToast('Gizli notu şifrelemek için önce kasa PIN\'inizi etkinleştirin (üst araç çubuğu → Kasa).', 'warn');
            return;
          }
          veri.gizli_not = await encryptSecret(pin, gizliMetin.trim());
        }
      }
      if (mevcut) {
        const pk = cfg.fields[0].k;
        await store.update(cfg.table, mevcut[pk], veri);
        onToast('Kayıt güncellendi.');
      } else {
        await store.insert(cfg.table, veri);
        onToast('Kayıt eklendi.');
      }
      onSaved();
      onClose();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`${cfg.label} — ${mevcut ? 'Düzenle' : 'Yeni Kayıt'}`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {cfg.fields.map((fd) => (
          <Field
            key={fd.k}
            label={fd.l + (fd.req ? ' *' : '')}
            className={fd.type === 'textarea' ? 'sm:col-span-2' : ''}
            hint={fd.auto ? 'Otomatik üretilir' : undefined}
          >
            {fd.type === 'textarea' ? (
              <Textarea rows={3} value={f[fd.k] ?? ''} onChange={(e) => setF({ ...f, [fd.k]: e.target.value })} />
            ) : fd.type === 'select' ? (
              <Select value={f[fd.k] ?? ''} onChange={(e) => setF({ ...f, [fd.k]: e.target.value })}>
                <option value="">— Seçiniz —</option>
                {fd.options.map((o) => <option key={o}>{o}</option>)}
              </Select>
            ) : fd.type === 'checkbox' ? (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!f[fd.k]}
                  onChange={(e) => setF({ ...f, [fd.k]: e.target.checked })}
                />
                {f[fd.k] ? 'Evet' : 'Hayır'}
              </label>
            ) : (
              <Input
                type={fd.type || 'text'}
                value={f[fd.k] ?? ''}
                readOnly={!!fd.auto}
                className={fd.auto ? 'bg-slate-50' : ''}
                onChange={(e) => setF({ ...f, [fd.k]: e.target.value })}
              />
            )}
          </Field>
        ))}
      </div>

      {cfg.table === 'pdk_gorusme_notlari' && (
        <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50/60 p-4">
          <h4 className="font-bold text-teal-900 text-sm flex items-center gap-2">
            <Lock size={15} /> Sıfır-Bilgi Gizli Not (AES-256-GCM)
          </h4>
          <p className="text-xs text-teal-800 mt-1 mb-2">
            Bu alana yazdığınız metin kasa PIN'iniz ile tarayıcıda şifrelenir; veritabanına yalnızca şifreli hali
            yazılır. PIN asla kaydedilmez.
          </p>
          <Textarea
            rows={3}
            value={gizliMetin}
            onChange={(e) => setGizliMetin(e.target.value)}
            placeholder={mevcut?.gizli_not ? 'Mevcut şifreli not var — değiştirmek için yazın, boş bırakırsanız korunur.' : 'Gizli görüşme notu…'}
          />
        </div>
      )}

      <div className="flex justify-end gap-2 mt-5">
        <Button variant="outline" onClick={onClose}>Vazgeç</Button>
        <Button variant="turkuaz" onClick={kaydet}><Save size={16} /> Kaydet</Button>
      </div>
    </Modal>
  );
}

// ---------------- Gizli Not Açma ----------------

function GizliNotModal({ kayit, onClose, onToast }) {
  const { vaultPin, setPin } = useApp();
  const [pin, setPinVal] = useState('');
  const [metin, setMetin] = useState(null);
  const [err, setErr] = useState('');

  const ac = async (usePin) => {
    try {
      const t = await decryptSecret(usePin, kayit.gizli_not);
      setMetin(t);
      setErr('');
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    if (kayit && vaultPin && !metin) ac(vaultPin);
  }, [kayit, vaultPin]);

  return (
    <Modal open={!!kayit} onClose={onClose} title="Şifreli Gizli Not">
      {metin !== null ? (
        <div className="bg-slate-50 rounded-xl p-4 whitespace-pre-wrap text-sm">{metin}</div>
      ) : (
        <div>
          <p className="text-sm text-slate-600 mb-3">
            Bu not AES-256-GCM ile şifrelenmiştir. Okumak için kayıt oluşturulurken kullanılan
            <b> kasa PIN'ini</b> girin.
          </p>
          <Field label="Kasa PIN">
            <Input
              type="password"
              inputMode="numeric"
              value={pin}
              maxLength={12}
              onChange={(e) => setPinVal(e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          {err && <p className="text-sm text-red-600 mt-2">{err}</p>}
          <Button
            variant="turkuaz"
            className="mt-4"
            onClick={() => {
              if (pin.length < 4) {
                setErr('PIN girin.');
                return;
              }
              ac(pin);
            }}
          >
            <Unlock size={16} /> Notu Çöz ve Aç
          </Button>
        </div>
      )}
    </Modal>
  );
}

// ---------------- Yardımcılar ----------------

async function dosyaSatirlari(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'xlsx' || ext === 'xls') {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }).map((r) =>
      r.map((c) => String(c ?? ''))
    );
  }
  const text = await file.text();
  const res = Papa.parse(text.trim(), { skipEmptyLines: true });
  return res.data.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : [String(r)]));
}

function csvIndir(cfg, rows, abdAdi) {
  const head = cfg.headers.map(([h]) => h);
  const body = rows.map((r) =>
    cfg.headers
      .map(([, k]) => {
        const v = r[k];
        const s = typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : v ?? '';
        return `"${String(s).replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const csv = '\uFEFF' + [head.join(','), ...body].join('\n');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${cfg.sheet}_${new Date().toISOString().slice(0, 10)}.csv`);
}

// ---------------- Ana Modül ----------------

export default function PdkModule({ onToast }) {
  const [tab, setTab] = useState('basvurular');
  const [veriler, setVeriler] = useState({});
  const [loading, setLoading] = useState(true);
  const [editorCfg, setEditorCfg] = useState(null);
  const [duzenlenen, setDuzenlenen] = useState(null);
  const [gizliKayit, setGizliKayit] = useState(null);
  const [sheetId, setSheetId] = useState(localStorage.getItem(SHEET_ID_KEY) || SHEET_ID);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const fileRefs = React.useRef({});

  const yukle = async () => {
    setLoading(true);
    try {
      const d = {};
      for (const [key, cfg] of Object.entries(TABLES)) {
        d[key] = await store.list(cfg.table, { orderBy: 'created_at' });
      }
      setVeriler(d);
    } catch (e) {
      onToast(`Veri alınamadı: ${e.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    yukle();
  }, []);

  const sil = async (cfg, row) => {
    const pk = cfg.fields[0].k;
    if (!window.confirm(`"${row[pk]}" kaydı silinecek. Onaylıyor musunuz?`)) return;
    await store.remove(cfg.table, row[pk]);
    onToast('Kayıt silindi.');
    yukle();
  };

  // Sheets'ten içe aktarma: gviz CSV uç noktası (CORS engellenirse dosya yüklemeye düşer)
  const sheetsIceAktar = async (key) => {
    const cfg = TABLES[key];
    setImportBusy(true);
    try {
      const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(cfg.sheet)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const parsed = Papa.parse(text.trim(), { skipEmptyLines: true });
      await iceAktarSatirlar(cfg, parsed.data.map((r) => r.map((c) => String(c ?? ''))));
    } catch (e) {
      onToast(`Doğrudan bağlantı kurulamadı (${e.message}). CSV/XLSX dosyası ile içe aktarın.`, 'warn');
      fileRefs.current[key]?.click();
    } finally {
      setImportBusy(false);
    }
  };

  const iceAktarSatirlar = async (cfg, satirlar) => {
    if (satirlar.length < 2) {
      onToast('Dosyada veri satırı bulunamadı.', 'warn');
      return;
    }
    const head = satirlar[0].map((h) => h.trim());
    const map = cfg.headers.map(([h, k]) => ({ h, k, idx: head.indexOf(h) }));
    let adet = 0;
    for (const satir of satirlar.slice(1)) {
      const rec = {};
      let bos = true;
      map.forEach(({ k, idx }) => {
        if (idx >= 0) {
          rec[k] = satir[idx] ?? '';
          if (String(satir[idx] ?? '').trim()) bos = false;
        }
      });
      if (bos) continue;
      if (cfg.table === 'pdk_ogrenciler') rec.onam_onay = ['1', 'true', 'TRUE', 'evet', 'Evet'].includes(String(rec.onam_onay));
      if (!rec[cfg.fields[0].k]) continue;
      const pk = cfg.fields[0].k;
      const mevcut = await store.get(cfg.table, rec[pk]);
      if (mevcut) await store.update(cfg.table, rec[pk], rec);
      else await store.insert(cfg.table, rec);
      adet++;
    }
    onToast(`${adet} kayıt içe aktarıldı (${cfg.label}).`);
    yukle();
  };

  const dosyadanIce = async (key, file) => {
    if (!file) return;
    try {
      const satirlar = await dosyaSatirlari(file);
      await iceAktarSatirlar(TABLES[key], satirlar);
    } catch (e) {
      onToast(`İçe aktarma hatası: ${e.message}`, 'error');
    }
  };

  const istatistikRaporu = (tip) => {
    const b = veriler.basvurular || [];
    const r = veriler.randevular || [];
    const y = veriler.yonlendirmeler || [];
    const o = veriler.ogrenciler || [];
    const say = (arr, k) => {
      const m = {};
      arr.forEach((x) => {
        const v = x[k] || 'Belirtilmemiş';
        m[v] = (m[v] || 0) + 1;
      });
      return m;
    };
    const rows = [
      ['GÖSTERGE', 'DEĞER'],
      ['Toplam Kayıtlı Öğrenci (kimliksiz)', String(o.length)],
      ['Toplam Başvuru', String(b.length)],
      ['Toplam Randevu', String(r.length)],
      ['Toplam Yönlendirme', String(y.length)],
      [],
      ['BAŞVURU NEDENLERİNE GÖRE DAĞILIM (kimliksiz)'],
      ...Object.entries(say(b, 'basvuru_neden')).map(([k, v]) => [k, String(v)]),
      [],
      ['SINIF DAĞILIMI'],
      ...Object.entries(say(o, 'sinif')).map(([k, v]) => [k, String(v)]),
      [],
      ['RANDEVU DURUMLARI'],
      ...Object.entries(say(r, 'durum')).map(([k, v]) => [k, String(v)]),
      [],
      ['YÖNLENDİRİLEN BİRİMLER'],
      ...Object.entries(say(y, 'yonlendirilen_birim')).map(([k, v]) => [k, String(v)]),
    ];
    const belge = 'PDK Komisyonu Dönem Sonu Kimliksiz İstatistik Raporu';
    const imzalar = [
      { rol: 'PDK Komisyon Başkanı', ad: '', tarih: fmtTarih() },
      { rol: 'Komisyon Üyesi', ad: '', tarih: fmtTarih() },
    ];
    if (tip === 'xlsx') exportXlsx({ abd: 'Fakülte Geneli', belgeAdi: belge, sheets: [{ name: 'İstatistik', rows }], imzalar, filename: belge });
    else if (tip === 'docx') exportDocx({ abd: 'Fakülte Geneli', belgeAdi: belge, blocks: [{ type: 'table', rows, headerRow: false }], imzalar, filename: belge });
    else printA4({ abd: 'Fakülte Geneli', belgeAdi: belge, html: htmlTable(rows, false), imzalar });
  };

  const cfg = TABLES[tab] || TABLES.basvurular;
  const rows = veriler[tab] || [];

  const TABS = [
    { id: 'basvurular', label: 'Başvurular', count: (veriler.basvurular || []).length },
    { id: 'randevular', label: 'Randevular', count: (veriler.randevular || []).length },
    { id: 'notlar', label: 'Görüşme Notları', count: (veriler.notlar || []).length },
    { id: 'yonlendirmeler', label: 'Yönlendirmeler', count: (veriler.yonlendirmeler || []).length },
    { id: 'ogrenciler', label: 'Öğrenciler', count: (veriler.ogrenciler || []).length },
    { id: 'komisyon', label: 'Komisyon Üyeleri', count: (veriler.komisyon || []).length },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-lacivert">Modül 4 · Psikolojik Danışmanlık Komisyonu (PDK)</h1>
          <p className="text-sm text-slate-500">
            Hemşirelik_PDK_Veritabani Google Sheets'inin 6 tablosuyla birebir uyumlu; gizli notlar AES-256 ile şifrelenir.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => setSettingsOpen(true)}><Settings size={16} /> Sheets Ayarları</Button>
          <Button variant="outline" onClick={() => istatistikRaporu('docx')}><FileText size={16} /> İstatistik .docx</Button>
          <Button variant="outline" onClick={() => istatistikRaporu('xlsx')}><FileDown size={16} /> .xlsx</Button>
          <Button variant="outline" onClick={() => istatistikRaporu('pdf')}><Printer size={16} /> A4 PDF</Button>
          <Button variant="turkuaz" onClick={() => { setDuzenlenen(null); setEditorCfg(cfg); }}>
            <Plus size={16} /> Yeni Kayıt
          </Button>
        </div>
      </div>

      <YardimBandi modul="pdk">
        Bu ekranda öğrenci başvurularını, randevuları, görüşme notlarını ve yönlendirmeleri yönetebilirsiniz. Gizli notlar Kasa PIN'i ile şifrelenir.
      </YardimBandi>

      <Tabs active={tab} onChange={setTab} tabs={TABS} />

      <Card
        title={cfg.label}
        subtitle={`Google Sheets sekmesi: "${cfg.sheet}" — CSV başlıkları Sheets ile birebir eşleşir.`}
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => sheetsIceAktar(tab)} disabled={importBusy}>
              <RefreshCw size={14} /> {importBusy ? 'Alınıyor…' : "Sheets'ten İçe Aktar"}
            </Button>
            <label className="cursor-pointer">
              <input
                ref={(el) => (fileRefs.current[tab] = el)}
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => dosyadanIce(tab, e.target.files?.[0])}
              />
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-lacivert hover:bg-slate-50">
                <Upload size={13} /> Dosyadan İçe Aktar
              </span>
            </label>
            <Button size="sm" variant="outline" onClick={() => { csvIndir(cfg, rows); onToast('CSV indirildi.'); }}>
              <FileDown size={14} /> CSV Dışa Aktar
            </Button>
          </>
        }
      >
        {loading ? (
          <EmptyState text="Yükleniyor…" />
        ) : (
          <Table
            head={[...cfg.headers.map(([h]) => h), 'İşlemler']}
            rows={rows.map((r) => [
              ...cfg.headers.map(([, k]) => {
                const v = r[k];
                if (k === 'gizli_not') {
                  return v ? (
                    <Badge key={`${r[cfg.fields[0].k]}-g`} color="teal">
                      <Lock size={10} className="inline mr-1" />Şifreli
                    </Badge>
                  ) : (
                    '–'
                  );
                }
                if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır';
                return String(v ?? '') || '–';
              }),
              <div key={`${r[cfg.fields[0].k]}-a`} className="flex gap-1">
                {tab === 'notlar' && r.gizli_not && (
                  <Button size="sm" variant="outline" onClick={() => setGizliKayit(r)}>
                    <Unlock size={12} /> Gizli Not
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => { setDuzenlenen(r); setEditorCfg(cfg); }}>
                  <Pencil size={12} />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => sil(cfg, r)}>
                  <Trash2 size={12} />
                </Button>
              </div>,
            ])}
            emptyText={`${cfg.label} tablosunda kayıt yok.`}
          />
        )}
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card title="Gizlilik ve Güvenlik">
          <p className="text-xs text-slate-500 leading-relaxed">
            Görüşme notlarındaki <b>GizliNot</b> alanı, kasa PIN'iniz ile tarayıcıda <b>AES-256-GCM</b> (PBKDF2-SHA256,
            210.000 tur) kullanılarak şifrelenir. PIN yalnızca oturum belleğinde tutulur; veritabanı yöneticisi dahil
            kimse şifresiz içeriği göremez.
          </p>
        </Card>
        <Card title="Öğrenci Kapısı Entegrasyonu">
          <p className="text-xs text-slate-500 leading-relaxed">
            Giriş ekranındaki <b>Öğrenci Başvuru / Talep Ekranı</b> üzerinden yapılan PDK randevu başvuruları doğrudan
            "Başvurular" tablosuna <b>BSV-</b> numarasıyla düşer. Öğrenciler akademisyen panellerine erişemez.
          </p>
        </Card>
        <Card title="Kimliksiz İstatistik">
          <p className="text-xs text-slate-500 leading-relaxed">
            Dönem sonu raporlarında öğrenci adı/numarası gibi tanımlayıcı bilgiler yer almaz; yalnızca başvuru nedeni,
            sınıf, randevu durumu ve yönlendirme birimi kırılımları paylaşılır.
          </p>
        </Card>
      </div>

      {editorCfg && (
        <KayitEditor
          open={!!editorCfg}
          onClose={() => { setEditorCfg(null); setDuzenlenen(null); }}
          cfg={editorCfg}
          mevcut={duzenlenen}
          onSaved={yukle}
          onToast={onToast}
        />
      )}
      {gizliKayit && (
        <GizliNotModal kayit={gizliKayit} onClose={() => setGizliKayit(null)} onToast={onToast} />
      )}

      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Google Sheets Bağlantı Ayarları">
        <p className="text-sm text-slate-600 mb-3">
          "Sheets'ten İçe Aktar" düğmesi, belirtilen Google Sheets dosyasının ilgili sekmesini doğrudan okur.
          Dosya paylaşım ayarı "Bağlantıya sahip herkes görüntüleyebilir" olmalıdır.
        </p>
        <Field label="Google Sheets Dosya Kimliği">
          <Input value={sheetId} onChange={(e) => setSheetId(e.target.value)} />
        </Field>
        <Button
          variant="turkuaz"
          className="mt-4"
          onClick={() => {
            localStorage.setItem(SHEET_ID_KEY, sheetId.trim());
            onToast('Sheets bağlantısı kaydedildi.');
            setSettingsOpen(false);
          }}
        >
          <Save size={16} /> Kaydet
        </Button>
      </Modal>
    </div>
  );
}
