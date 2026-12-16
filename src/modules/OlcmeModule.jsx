import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, Trash2, Pencil, FileDown, Upload, ClipboardCheck, BarChart3, FileText, Printer, Save, X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import {
  Card, Button, Field, Input, Select, Textarea, Modal, Table, Badge, Tabs, EmptyState,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { store } from '../lib/store';
import { uuid } from '../lib/crypto';
import { SINAV_TURLERI, KANIT_LISTESI, fmtTarih } from '../lib/constants';
import { exportDocx, exportXlsx, printA4, htmlTable } from '../lib/exportUtils';
import { YardimBandi } from '../components/Yardim';

// ---------------- Yardımcılar ----------------

async function dosyaOku(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'xlsx' || ext === 'xls') {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }).map((r) => r.map((c) => String(c ?? '')));
  }
  const text = await file.text();
  if (ext === 'csv') {
    const res = Papa.parse(text.trim(), { skipEmptyLines: true });
    return res.data.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : [String(r)]));
  }
  // txt / dat
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((line) => {
      if (line.includes('\t')) return line.split('\t').map((s) => s.trim());
      if (line.includes(';')) return line.split(';').map((s) => s.trim());
      if (line.includes(',')) return line.split(',').map((s) => s.trim());
      return [line.trim()];
    });
}

function pearson(xs, ys) {
  const n = xs.length;
  if (n < 3) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return 0;
  return sxy / Math.sqrt(sxx * syy);
}

function maddeAnaliziHesapla(ogrenciler, cevapAnahtari, puanlar) {
  const N = ogrenciler.length;
  const soruSayisi = cevapAnahtari.length;
  const matris = ogrenciler.map((o) =>
    cevapAnahtari.map((dogru, j) => (String(o.cevaplar[j] || '').trim().toUpperCase() === String(dogru).trim().toUpperCase() ? 1 : 0))
  );
  const toplamlar = matris.map((row) => row.reduce((a, b, j) => a + b * (puanlar[j] || 1), 0));
  const maxPuan = puanlar.reduce((a, b) => a + (b || 1), 0);
  const mean = toplamlar.reduce((a, b) => a + b, 0) / (N || 1);
  const stdToplam = Math.sqrt(toplamlar.reduce((a, b) => a + (b - mean) ** 2, 0) / (N || 1));

  const sorular = [];
  for (let j = 0; j < soruSayisi; j++) {
    const item = matris.map((r) => r[j]);
    const dogruSayisi = item.reduce((a, b) => a + b, 0);
    const pj = dogruSayisi / (N || 1);
    const itemMean = pj * (puanlar[j] || 1);
    const itemStd = Math.sqrt(pj * (1 - pj)) * (puanlar[j] || 1);
    const rjx = pearson(item, toplamlar);
    sorular.push({
      no: j + 1,
      ortalama: itemMean,
      std: itemStd,
      pj,
      rjx,
      yorum:
        (pj < 0.3 ? 'Zor ' : pj > 0.7 ? 'Kolay ' : 'Orta ') +
        (Math.abs(rjx) < 0.2 ? '· Zayıf ayırt edicilik' : Math.abs(rjx) >= 0.4 ? '· Güçlü ayırt edicilik' : '· Kabul edilebilir'),
    });
  }
  return { N, maxPuan, mean, stdToplam, sorular, toplamlar };
}

// ---------------- Belirtke Matrisi Editörü ----------------

function BelirtkeEditor({ pa, setPa, docler, setDocler, konular, setKonular, sorular, setSorular }) {
  const matris = useMemo(() => {
    const m = {};
    docler.forEach((d) => {
      m[d] = sorular.map((s) => (s.doc === d ? Number(s.puan) || 0 : 0));
    });
    return m;
  }, [docler, sorular]);

  const docToplam = (d) => matris[d].reduce((a, b) => a + b, 0);
  const genelToplam = sorular.reduce((a, s) => a + (Number(s.puan) || 0), 0) || 1;
  const konuToplam = (k) => sorular.filter((s) => s.konu === k).reduce((a, s) => a + (Number(s.puan) || 0), 0);

  return (
    <div className="space-y-6">
      {/* PA */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-bold text-lacivert text-sm">Program Amaçları (PA)</h4>
          <Button size="sm" variant="outline" onClick={() => setPa([...pa, `PA${pa.length + 1}: `])}>
            <Plus size={14} /> PA Ekle
          </Button>
        </div>
        <div className="space-y-2">
          {pa.map((p, i) => (
            <div key={i} className="flex gap-2">
              <Input value={p} onChange={(e) => { const c = [...pa]; c[i] = e.target.value; setPa(c); }} />
              <button className="text-red-500 px-2" onClick={() => setPa(pa.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      </div>

      {/* DÖÇ */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-bold text-lacivert text-sm">Ders Öğrenim Çıktıları (DÖÇ)</h4>
          <Button size="sm" variant="outline" onClick={() => setDocler([...docler, `DÖÇ${docler.length + 1}: `])}>
            <Plus size={14} /> DÖÇ Ekle
          </Button>
        </div>
        <div className="space-y-2">
          {docler.map((d, i) => (
            <div key={i} className="flex gap-2">
              <Input value={d} onChange={(e) => { const c = [...docler]; c[i] = e.target.value; setDocler(c); }} />
              <button className="text-red-500 px-2" onClick={() => setDocler(docler.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      </div>

      {/* Konular */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-bold text-lacivert text-sm">Konular ve Ağırlıkları (%)</h4>
          <Button size="sm" variant="outline" onClick={() => setKonular([...konular, { ad: `Konu ${konular.length + 1}`, agirlik: 10 }])}>
            <Plus size={14} /> Konu Ekle
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {konular.map((k, i) => (
            <div key={i} className="flex gap-2 items-center">
              <Input value={k.ad} onChange={(e) => { const c = [...konular]; c[i] = { ...k, ad: e.target.value }; setKonular(c); }} />
              <Input type="number" className="w-20" value={k.agirlik} onChange={(e) => { const c = [...konular]; c[i] = { ...k, agirlik: Number(e.target.value) }; setKonular(c); }} />
              <span className="text-xs text-slate-400">%</span>
              <button className="text-red-500 px-1" onClick={() => setKonular(konular.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      </div>

      {/* Sorular */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-bold text-lacivert text-sm">Sorular (Konu–Puan Eşleştirme) — soru metni zorunlu değildir</h4>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setSorular([
                ...sorular,
                { no: sorular.length + 1, konu: konular[0]?.ad || '', doc: docler[0] || '', puan: 10 },
              ])
            }
          >
            <Plus size={14} /> Soru Ekle
          </Button>
        </div>
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs">
                <th className="px-2 py-2">Soru No</th>
                <th className="px-2 py-2">Konu</th>
                <th className="px-2 py-2">İlgili DÖÇ</th>
                <th className="px-2 py-2">Puan</th>
                <th className="px-2 py-2">PA Eşleme</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {sorular.map((s, i) => (
                <tr key={i} className="border-t border-slate-100">
                  <td className="px-2 py-1.5 font-semibold">{s.no}</td>
                  <td className="px-2 py-1.5">
                    <Select value={s.konu} onChange={(e) => { const c = [...sorular]; c[i] = { ...s, konu: e.target.value }; setSorular(c); }}>
                      <option value="">—</option>
                      {konular.map((k) => <option key={k.ad}>{k.ad}</option>)}
                    </Select>
                  </td>
                  <td className="px-2 py-1.5">
                    <Select value={s.doc} onChange={(e) => { const c = [...sorular]; c[i] = { ...s, doc: e.target.value }; setSorular(c); }}>
                      <option value="">—</option>
                      {docler.map((d) => <option key={d}>{d}</option>)}
                    </Select>
                  </td>
                  <td className="px-2 py-1.5">
                    <Input type="number" className="w-16" value={s.puan} onChange={(e) => { const c = [...sorular]; c[i] = { ...s, puan: Number(e.target.value) }; setSorular(c); }} />
                  </td>
                  <td className="px-2 py-1.5 text-xs text-slate-500">
                    {pa.map((p, pi) => (
                      <label key={pi} className="flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={(s.pa || []).includes(p)}
                          onChange={(e) => {
                            const c = [...sorular];
                            const set = new Set(c[i].pa || []);
                            e.target.checked ? set.add(p) : set.delete(p);
                            c[i] = { ...s, pa: [...set] };
                            setSorular(c);
                          }}
                        />
                        <span className="truncate max-w-[140px]">{p.split(':')[0]}</span>
                      </label>
                    ))}
                  </td>
                  <td className="px-2 py-1.5">
                    <button className="text-red-500" onClick={() => setSorular(sorular.filter((_, j) => j !== i).map((x, j) => ({ ...x, no: j + 1 })))}>
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Belirtke Tablosu (otomatik) */}
      <div>
        <h4 className="font-bold text-lacivert text-sm mb-2">
          Belirtke Tablosu (Eşleştirme Matrisi) — DÖÇ × Soru Puan Dağılımı
        </h4>
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-lacivert text-white text-xs">
                <th className="px-2 py-2 text-left">DÖÇ</th>
                {sorular.map((s) => <th key={s.no} className="px-2 py-2">{s.no}</th>)}
                <th className="px-2 py-2">Toplam</th>
                <th className="px-2 py-2">Kapsam %</th>
              </tr>
            </thead>
            <tbody>
              {docler.map((d) => (
                <tr key={d} className="border-t border-slate-100">
                  <td className="px-2 py-1.5 text-xs font-semibold max-w-[220px]">{d}</td>
                  {sorular.map((s, j) => (
                    <td key={j} className={`px-2 py-1.5 text-center ${matris[d]?.[j] ? 'bg-turkuaz/15 font-bold text-turkuazDark' : 'text-slate-300'}`}>
                      {matris[d]?.[j] || '–'}
                    </td>
                  ))}
                  <td className="px-2 py-1.5 text-center font-bold">{docToplam(d)}</td>
                  <td className="px-2 py-1.5 text-center">{((docToplam(d) / genelToplam) * 100).toFixed(1)}%</td>
                </tr>
              ))}
              <tr className="bg-slate-50 border-t border-slate-200">
                <td className="px-2 py-1.5 text-xs font-bold">Konu Bazlı</td>
                {sorular.map((s, j) => (
                  <td key={j} className="px-2 py-1.5 text-center text-xs text-slate-500">{s.konu || '–'}</td>
                ))}
                <td className="px-2 py-1.5 text-center font-bold">{genelToplam}</td>
                <td className="px-2 py-1.5 text-center text-xs text-slate-500">
                  {konular.map((k) => `${k.ad}: %${((konuToplam(k.ad) / genelToplam) * 100).toFixed(0)}`).join(' · ')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------------- Sınav Düzenleyici ----------------

function SinavEditor({ open, onClose, mevcut, onSaved, onToast }) {
  const { abdId, user } = useApp();
  const bos = {
    ders_adi: '', donem: '2026-2027 Güz', sinav_turu: SINAV_TURLERI[0],
    pa: ['PA1: ', 'PA2: ', 'PA3: '],
    docler: ['DÖÇ1: ', 'DÖÇ2: ', 'DÖÇ3: '],
    konular: [{ ad: 'Konu 1', agirlik: 50 }, { ad: 'Konu 2', agirlik: 50 }],
    sorular: [],
    kanitlar: KANIT_LISTESI.map(() => false),
    imza_sorumlu: '', imza_kontrol: '',
  };
  const [f, setF] = useState(bos);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setF(mevcut ? { ...bos, ...mevcut } : bos);
  }, [open, mevcut]);

  const kaydet = async () => {
    if (!f.ders_adi.trim()) {
      onToast('Ders adı zorunludur.', 'warn');
      return;
    }
    setBusy(true);
    try {
      const veri = { ...f, abd_id: abdId, created_by: user?.email };
      if (mevcut?.id) {
        await store.update('olcme_sinavlar', mevcut.id, veri);
        onToast('Sınav kaydı güncellendi.');
      } else {
        await store.insert('olcme_sinavlar', { ...veri, id: uuid() });
        onToast('Sınav kaydı oluşturuldu.');
      }
      onSaved();
      onClose();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={mevcut ? 'Sınav Kaydını Düzenle' : 'Yeni Ölçme Kaydı (Sınav Öncesi Hazırlık)'} wide>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <Field label="Ders Adı *">
          <Input value={f.ders_adi} onChange={(e) => setF({ ...f, ders_adi: e.target.value })} />
        </Field>
        <Field label="Dönem">
          <Input value={f.donem} onChange={(e) => setF({ ...f, donem: e.target.value })} />
        </Field>
        <Field label="Sınav Türü">
          <Select value={f.sinav_turu} onChange={(e) => setF({ ...f, sinav_turu: e.target.value })}>
            {SINAV_TURLERI.map((s) => <option key={s}>{s}</option>)}
          </Select>
        </Field>
      </div>

      <BelirtkeEditor
        pa={f.pa}
        setPa={(pa) => setF({ ...f, pa })}
        docler={f.docler}
        setDocler={(docler) => setF({ ...f, docler })}
        konular={f.konular}
        setKonular={(konular) => setF({ ...f, konular })}
        sorular={f.sorular}
        setSorular={(sorular) => setF({ ...f, sorular })}
      />

      <div className="mt-6">
        <h4 className="font-bold text-lacivert text-sm mb-2">
          Ölçme Değerlendirme Kanıtları Kontrol Listesi (Evet / Hayır)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {KANIT_LISTESI.map((k, i) => (
            <label key={i} className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={!!f.kanitlar[i]}
                onChange={(e) => {
                  const c = [...f.kanitlar];
                  c[i] = e.target.checked;
                  setF({ ...f, kanitlar: c });
                }}
              />
              <span>{k}</span>
              <Badge color={f.kanitlar[i] ? 'green' : 'slate'}>{f.kanitlar[i] ? 'Evet' : 'Hayır'}</Badge>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
        <Field label="Dersten Sorumlu Öğretim Elemanı (İmza)">
          <Input value={f.imza_sorumlu} onChange={(e) => setF({ ...f, imza_sorumlu: e.target.value })} placeholder="Ad Soyad / Unvan" />
        </Field>
        <Field label="Kontrol Eden Öğretim Elemanı (İmza)">
          <Input value={f.imza_kontrol} onChange={(e) => setF({ ...f, imza_kontrol: e.target.value })} placeholder="Ad Soyad / Unvan" />
        </Field>
      </div>

      <div className="flex justify-end gap-2 mt-6">
        <Button variant="outline" onClick={onClose}>Vazgeç</Button>
        <Button variant="turkuaz" onClick={kaydet} disabled={busy}>
          <Save size={16} /> {busy ? 'Kaydediliyor…' : 'Kaydet'}
        </Button>
      </div>
    </Modal>
  );
}

// ---------------- Çıktı Blokları ----------------

function sinavImzalari(s) {
  return [
    { rol: 'Dersten Sorumlu Öğretim Elemanı', ad: s.imza_sorumlu, tarih: fmtTarih() },
    { rol: 'Kontrol Eden Öğretim Elemanı', ad: s.imza_kontrol, tarih: fmtTarih() },
  ];
}

function sinavCiktiBloklari(s, analizler) {
  const blocks = [
    { type: 'h', text: '1. Sınav Bilgileri' },
    { type: 'table', rows: [['Alan', 'Değer'], ['Ders', s.ders_adi], ['Dönem', s.donem || '-'], ['Sınav Türü', s.sinav_turu], ['Toplam Puan', String(s.sorular.reduce((a, x) => a + (Number(x.puan) || 0), 0))]] },
    { type: 'h', text: '2. Program Amaçları (PA)' },
    ...s.pa.map((p) => ({ type: 'p', text: p })),
    { type: 'h', text: '3. Ders Öğrenim Çıktıları (DÖÇ)' },
    ...s.docler.map((d) => ({ type: 'p', text: d })),
    { type: 'h', text: '4. Belirtke Tablosu (Konu–Puan Eşleştirme)' },
    {
      type: 'table',
      rows: [
        ['Soru', 'Konu', 'DÖÇ', 'Puan', 'PA'],
        ...s.sorular.map((q) => [String(q.no), q.konu || '-', q.doc || '-', String(q.puan), (q.pa || []).map((p) => p.split(':')[0]).join(', ') || '-']),
      ],
    },
    { type: 'h', text: '5. Ölçme Değerlendirme Kanıtları Kontrol Listesi' },
    {
      type: 'table',
      rows: [['Kanıt', 'Durum'], ...KANIT_LISTESI.map((k, i) => [k, s.kanitlar?.[i] ? 'Evet' : 'Hayır'])],
    },
  ];
  const madde = analizler.find((a) => a.analiz_tipi === 'madde');
  if (madde) {
    blocks.push({ type: 'h', text: '6. Soru / Madde Analizi' });
    blocks.push({
      type: 'table',
      rows: [
        ['Soru', 'Ortalama', 'Std Sapma', 'Güçlük (p_j)', 'Ayırt Edicilik (r_jx)', 'Yorum'],
        ...(madde.veri.sorular || []).map((q) => [
          String(q.no), q.ortalama.toFixed(2), q.std.toFixed(2), q.pj.toFixed(3), q.rjx.toFixed(3), q.yorum,
        ]),
      ],
    });
  }
  return blocks;
}

// ---------------- Madde Analizi Görünümü ----------------

function MaddeAnalizi({ sinav, onToast, onSaved }) {
  const [rows, setRows] = useState(null);
  const [hasHeader, setHasHeader] = useState(true);
  const [ogrCol, setOgrCol] = useState(0);
  const [answerMode, setAnswerMode] = useState('tek'); // tek | ayri
  const [ansCol, setAnsCol] = useState(1);
  const [firstQCol, setFirstQCol] = useState(1);
  const [keyText, setKeyText] = useState('');
  const [sonuc, setSonuc] = useState(null);
  const [busy, setBusy] = useState(false);

  const soruSayisi = sinav.sorular.length || 10;
  const puanlar = sinav.sorular.map((s) => Number(s.puan) || 1);

  const yukle = async (file) => {
    if (!file) return;
    try {
      const data = await dosyaOku(file);
      setRows(data);
      setSonuc(null);
      onToast(`Dosya okundu: ${data.length} satır. Sütun eşleştirmesini yapın.`);
    } catch (e) {
      onToast(`Dosya okunamadı: ${e.message}`, 'error');
    }
  };

  const hesapla = async () => {
    if (!rows || rows.length < 2) {
      onToast('En az birkaç öğrenci satırı gerekli.', 'warn');
      return;
    }
    const key = keyText
      .split(/[,\s;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => s.toUpperCase());
    if (!key.length) {
      onToast('Cevap anahtarını girin (örn: ABCDE veya A,B,C,D,E).', 'warn');
      return;
    }
    const ogrenciler = rows
      .slice(hasHeader ? 1 : 0)
      .map((r) => {
        const no = String(r[ogrCol] || '').trim();
        let cevaplar = [];
        if (answerMode === 'tek') {
          const raw = String(r[ansCol] || '').replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9]/g, '');
          cevaplar = raw.split('');
        } else {
          cevaplar = r.slice(firstQCol, firstQCol + key.length).map((c) => String(c || '').trim());
        }
        return { no, cevaplar: cevaplar.slice(0, key.length) };
      })
      .filter((o) => o.no && o.cevaplar.some(Boolean));

    const res = maddeAnaliziHesapla(ogrenciler, key, puanlar.length === key.length ? puanlar : key.map(() => 1));
    setSonuc({ ...res, ogrenciler: ogrenciler.length, anahtar: key.join('') });
  };

  const kaydet = async () => {
    if (!sonuc) return;
    setBusy(true);
    try {
      await store.insert('olcme_analizler', {
        id: uuid(),
        sinav_id: sinav.id,
        abd_id: sinav.abd_id,
        analiz_tipi: 'madde',
        baslik: `${sinav.ders_adi} — Madde Analizi`,
        veri: sonuc,
      });
      onToast('Madde analizi kaydedildi.');
      onSaved();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const cikti = (tip) => {
    const rowsT = [
      ['Soru', 'Ortalama', 'Standart Sapma', 'Güçlük p_j', 'Ayırt Edicilik r_jx', 'Yorum'],
      ...sonuc.sorular.map((q) => [q.no, q.ortalama.toFixed(2), q.std.toFixed(2), q.pj.toFixed(3), q.rjx.toFixed(3), q.yorum]),
      [],
      ['Öğrenci Sayısı', sonuc.N],
      ['Sınav Ortalaması', sonuc.mean.toFixed(2)],
      ['Sınav Standart Sapması', sonuc.stdToplam.toFixed(2)],
      ['En Yüksek Puan', Math.max(...sonuc.toplamlar).toFixed(2)],
      ['En Düşük Puan', Math.min(...sonuc.toplamlar).toFixed(2)],
    ];
    const imzalar = sinavImzalari(sinav);
    const belge = `${sinav.ders_adi} — Soru/Madde Analiz Tablosu`;
    if (tip === 'xlsx') exportXlsx({ abd: sinav.abd_id, belgeAdi: belge, sheets: [{ name: 'Madde Analizi', rows: rowsT }], imzalar, filename: belge });
    else if (tip === 'docx')
      exportDocx({ abd: sinav.abd_id, belgeAdi: belge, blocks: [{ type: 'table', rows: rowsT }], imzalar, filename: belge });
    else printA4({ abd: sinav.abd_id, belgeAdi: belge, html: htmlTable(rowsT), imzalar });
  };

  return (
    <div className="space-y-4">
      <Card
        title="Optik Okuyucu Çıktısı Yükle (.txt / .dat / .csv / .xlsx)"
        subtitle="Esnek sütun eşleştirme ile öğrenci cevaplarını içe aktarın."
        actions={
          <label className="cursor-pointer">
            <input type="file" accept=".txt,.dat,.csv,.xlsx,.xls" className="hidden" onChange={(e) => yukle(e.target.files?.[0])} />
            <span className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-lacivert text-white hover:bg-lacivertLight">
              <Upload size={16} /> Dosya Yükle
            </span>
          </label>
        }
      >
        {rows && (
          <>
            <div className="text-xs text-slate-500 mb-2">
              Önizleme (ilk 3 satır):
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg mb-4">
              <table className="min-w-full text-xs">
                <tbody>
                  {rows.slice(0, 3).map((r, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      {r.map((c, j) => (
                        <td key={j} className="px-2 py-1 whitespace-nowrap">
                          <span className="text-slate-400 mr-1">[{j}]</span>
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
              <Field label="Öğrenci No Sütunu">
                <Select value={ogrCol} onChange={(e) => setOgrCol(Number(e.target.value))}>
                  {(rows[0] || []).map((_, j) => <option key={j} value={j}>Sütun {j}</option>)}
                </Select>
              </Field>
              <Field label="Başlık Satırı">
                <label className="flex items-center gap-2 text-sm py-2">
                  <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} />
                  İlk satır başlık
                </label>
              </Field>
              <Field label="Cevap Düzeni">
                <Select value={answerMode} onChange={(e) => setAnswerMode(e.target.value)}>
                  <option value="tek">Tek sütunda bitişik cevaplar (ABCDE…)</option>
                  <option value="ayri">Her soru ayrı sütunda</option>
                </Select>
              </Field>
              {answerMode === 'tek' ? (
                <Field label="Cevap Sütunu">
                  <Select value={ansCol} onChange={(e) => setAnsCol(Number(e.target.value))}>
                    {(rows[0] || []).map((_, j) => <option key={j} value={j}>Sütun {j}</option>)}
                  </Select>
                </Field>
              ) : (
                <Field label="İlk Soru Sütunu">
                  <Select value={firstQCol} onChange={(e) => setFirstQCol(Number(e.target.value))}>
                    {(rows[0] || []).map((_, j) => <option key={j} value={j}>Sütun {j}</option>)}
                  </Select>
                </Field>
              )}
              <Field label={`Cevap Anahtarı (${soruSayisi} soru)`} hint="ABCDE… veya A,B,C,… ">
                <Input value={keyText} onChange={(e) => setKeyText(e.target.value)} placeholder="ABCDE" />
              </Field>
            </div>
            <Button variant="turkuaz" className="mt-4" onClick={hesapla}>
              <BarChart3 size={16} /> Madde Analizini Hesapla
            </Button>
          </>
        )}
      </Card>

      {sonuc && (
        <Card
          title="Soru / Madde Analiz Tablosu"
          subtitle={`N = ${sonuc.N} öğrenci · Sınav ortalaması: ${sonuc.mean.toFixed(2)} / ${sonuc.maxPuan} · Std: ${sonuc.stdToplam.toFixed(2)}`}
          actions={
            <>
              <Button size="sm" variant="outline" onClick={() => cikti('xlsx')}><FileDown size={14} /> .xlsx</Button>
              <Button size="sm" variant="outline" onClick={() => cikti('docx')}><FileText size={14} /> .docx</Button>
              <Button size="sm" variant="outline" onClick={() => cikti('pdf')}><Printer size={14} /> A4 PDF</Button>
              <Button size="sm" variant="turkuaz" onClick={kaydet} disabled={busy}><Save size={14} /> Kaydet</Button>
            </>
          }
        >
          <Table
            head={['Soru', 'Ortalama', 'Standart Sapma', 'Güçlük (p_j)', 'Ayırt Edicilik (r_jx)', 'Yorum']}
            rows={sonuc.sorular.map((q) => [
              q.no,
              q.ortalama.toFixed(2),
              q.std.toFixed(2),
              <Badge key={q.no} color={q.pj < 0.3 ? 'red' : q.pj > 0.7 ? 'green' : 'blue'}>{q.pj.toFixed(3)}</Badge>,
              <span key={`r${q.no}`} className={Math.abs(q.rjx) < 0.2 ? 'text-red-600 font-semibold' : 'text-emerald-700 font-semibold'}>
                {q.rjx.toFixed(3)}
              </span>,
              q.yorum,
            ])}
          />
        </Card>
      )}
    </div>
  );
}

// ---------------- Anket (Sınav Değerlendirme Formu) ----------------

function AnketAnalizi({ sinav, onToast, onSaved }) {
  const [rows, setRows] = useState(null);
  const [ozet, setOzet] = useState(null);

  const yukle = async (file) => {
    if (!file) return;
    try {
      const data = await dosyaOku(file);
      if (data.length < 2) {
        onToast('Dosyada veri satırı bulunamadı.', 'warn');
        return;
      }
      const head = data[0];
      const body = data.slice(1).filter((r) => r.some((c) => String(c).trim()));
      const cols = head.map((h, j) => {
        const vals = body.map((r) => String(r[j] ?? '').trim()).filter(Boolean);
        const sayisal = vals.map(Number).filter((v) => !isNaN(v));
        const dist = {};
        vals.forEach((v) => (dist[v] = (dist[v] || 0) + 1));
        return {
          baslik: h || `Sütun ${j}`,
          adet: vals.length,
          ortalama: sayisal.length === vals.length && vals.length ? sayisal.reduce((a, b) => a + b, 0) / vals.length : null,
          dist,
        };
      });
      setRows(data);
      setOzet({ cols, katilimci: body.length });
      onToast(`Anket verisi okundu: ${body.length} katılımcı.`);
    } catch (e) {
      onToast(`Dosya okunamadı: ${e.message}`, 'error');
    }
  };

  const kaydet = async () => {
    if (!ozet) return;
    try {
      await store.insert('olcme_analizler', {
        id: uuid(),
        sinav_id: sinav.id,
        abd_id: sinav.abd_id,
        analiz_tipi: 'anket',
        baslik: `${sinav.ders_adi} — Sınav Değerlendirme Formu`,
        veri: ozet,
      });
      onToast('Anket özeti kaydedildi.');
      onSaved();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  const cikti = (tip) => {
    const rowsT = [
      ['Soru / Alan', 'Katılım', 'Ortalama (sayısal ise)', 'Dağılım'],
      ...ozet.cols.map((c) => [
        c.baslik,
        String(c.adet),
        c.ortalama !== null ? c.ortalama.toFixed(2) : '-',
        Object.entries(c.dist).slice(0, 8).map(([k, v]) => `${k}: ${v}`).join(' | '),
      ]),
    ];
    const belge = `${sinav.ders_adi} — Sınav Değerlendirme Formu (Anket Sonuçları)`;
    const imzalar = sinavImzalari(sinav);
    if (tip === 'xlsx') exportXlsx({ abd: sinav.abd_id, belgeAdi: belge, sheets: [{ name: 'Değerlendirme', rows: rowsT }], imzalar, filename: belge });
    else if (tip === 'docx') exportDocx({ abd: sinav.abd_id, belgeAdi: belge, blocks: [{ type: 'table', rows: rowsT }], imzalar, filename: belge });
    else printA4({ abd: sinav.abd_id, belgeAdi: belge, html: htmlTable(rowsT), imzalar });
  };

  return (
    <div className="space-y-4">
      <Card
        title="Google Forms Sınav Değerlendirme Anketi Yükle (.csv / .xlsx)"
        subtitle="Form yanıtlarını CSV/XLSX olarak indirip yükleyin; form otomatik olarak Sınav Değerlendirme Formuna dönüştürülür."
        actions={
          <label className="cursor-pointer">
            <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => yukle(e.target.files?.[0])} />
            <span className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-lacivert text-white hover:bg-lacivertLight">
              <Upload size={16} /> Anket Dosyası Yükle
            </span>
          </label>
        }
      >
        {!ozet && <EmptyState icon={FileText} text="Henüz anket verisi yüklenmedi." />}
        {ozet && (
          <>
            <div className="mb-3">
              <Badge color="teal">{ozet.katilimci} katılımcı</Badge>
            </div>
            <Table
              head={['Soru / Alan', 'Katılım', 'Ortalama', 'Yanıt Dağılımı']}
              rows={ozet.cols.map((c) => [
                c.baslik,
                c.adet,
                c.ortalama !== null ? c.ortalama.toFixed(2) : '–',
                Object.entries(c.dist).slice(0, 6).map(([k, v]) => `${k}: ${v}`).join('  ·  '),
              ])}
            />
            <div className="flex gap-2 mt-4">
              <Button size="sm" variant="outline" onClick={() => cikti('xlsx')}><FileDown size={14} /> .xlsx</Button>
              <Button size="sm" variant="outline" onClick={() => cikti('docx')}><FileText size={14} /> .docx</Button>
              <Button size="sm" variant="outline" onClick={() => cikti('pdf')}><Printer size={14} /> A4 PDF</Button>
              <Button size="sm" variant="turkuaz" onClick={kaydet}><Save size={14} /> Kaydet</Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

// ---------------- Ana Modül ----------------

export default function OlcmeModule({ onToast }) {
  const { abdId, selectedAbd } = useApp();
  const [tab, setTab] = useState('kayitlar');
  const [sinavlar, setSinavlar] = useState([]);
  const [analizler, setAnalizler] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [duzenlenen, setDuzenlenen] = useState(null);
  const [aktifSinav, setAktifSinav] = useState(null);

  const yukle = async () => {
    if (!abdId) return;
    setLoading(true);
    try {
      const [s, a] = await Promise.all([
        store.list('olcme_sinavlar', { abdId }),
        store.list('olcme_analizler', { abdId }),
      ]);
      setSinavlar(s);
      setAnalizler(a);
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
    if (!window.confirm('Bu sınav kaydı ve analizleri silinecek. Onaylıyor musunuz?')) return;
    try {
      await store.remove('olcme_sinavlar', id);
      onToast('Kayıt silindi.');
      yukle();
    } catch (e) {
      onToast(`Silme hatası: ${e.message}`, 'error');
    }
  };

  const topluCikti = () => {
    const belge = `${selectedAbd?.ad || ''} — Ölçme ve Değerlendirme Toplu Döküm`;
    const rowsT = [
      ['Ders', 'Tür', 'Dönem', 'Soru Sayısı', 'Toplam Puan', 'Sorumlu', 'Kanal Kayıtlı Analiz'],
      ...sinavlar.map((s) => [
        s.ders_adi,
        s.sinav_turu,
        s.donem || '-',
        String(s.sorular.length),
        String(s.sorular.reduce((a, x) => a + (Number(x.puan) || 0), 0)),
        s.imza_sorumlu || '-',
        String(analizler.filter((a) => a.sinav_id === s.id).length),
      ]),
    ];
    exportDocx({
      abd: selectedAbd?.ad,
      belgeAdi: belge,
      blocks: [{ type: 'table', rows: rowsT }],
      imzalar: [
        { rol: 'Anabilim Dalı Başkanı', ad: '', tarih: fmtTarih() },
        { rol: 'Ölçme-Değerlendirme Komisyonu', ad: '', tarih: fmtTarih() },
      ],
      filename: belge,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-lacivert">Modül 1 · Ölçme ve Değerlendirme Otomasyonu</h1>
          <p className="text-sm text-slate-500">
            Belirtke tablosu, madde analizi, sınav değerlendirme formu ve kanıt kontrol listesi — resmi imzalı çıktılarla.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={topluCikti} disabled={!sinavlar.length}>
            <FileDown size={16} /> Toplu .docx Çıktı
          </Button>
          <Button
            variant="turkuaz"
            onClick={() => {
              setDuzenlenen(null);
              setEditorOpen(true);
            }}
          >
            <Plus size={16} /> Yeni Ölçme Kaydı
          </Button>
        </div>
      </div>

      <YardimBandi modul="olcme">
        Bu ekranda sınav kaydı oluşturabilir, soruların hangi konuyu ölçtüğünü belirtebilir (belirtke tablosu), optik okuyucu sonucunu yükleyip madde analizi alabilir ve resmî çıktıları indirebilirsiniz.
      </YardimBandi>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'kayitlar', label: 'Sınav Kayıtları & Belirtke', count: sinavlar.length },
          { id: 'madde', label: 'Sınav Sonrası — Madde Analizi' },
          { id: 'anket', label: 'Sınav Değerlendirme Formu (Anket)' },
        ]}
      />

      {tab === 'kayitlar' && (
        <Card>
          {loading ? (
            <EmptyState text="Yükleniyor…" />
          ) : (
            <Table
              head={['Ders', 'Tür', 'Dönem', 'Soru', 'Kanıt', 'Analiz', 'İşlemler']}
              rows={sinavlar.map((s) => [
                <div key={s.id}>
                  <div className="font-semibold text-lacivert">{s.ders_adi}</div>
                  <div className="text-xs text-slate-400">{s.imza_sorumlu || 'Sorumlu atanmadı'}</div>
                </div>,
                <Badge key={`t${s.id}`} color="blue">{s.sinav_turu}</Badge>,
                s.donem || '-',
                `${s.sorular.length} soru · ${s.sorular.reduce((a, x) => a + (Number(x.puan) || 0), 0)} puan`,
                `${(s.kanitlar || []).filter(Boolean).length}/${KANIT_LISTESI.length}`,
                `${analizler.filter((a) => a.sinav_id === s.id).length} kayıt`,
                <div key={`i${s.id}`} className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => { setDuzenlenen(s); setEditorOpen(true); }}>
                    <Pencil size={13} /> Düzenle
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setAktifSinav(s); setTab('madde'); }}>
                    <BarChart3 size={13} /> Analiz
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => sil(s.id)}>
                    <Trash2 size={13} />
                  </Button>
                </div>,
              ])}
              emptyText="Seçili ABD için kayıt yok. Sağ üstteki 'Yeni Ölçme Kaydı' ile başlayın veya örnek fakülte verisi yükleyin."
            />
          )}
        </Card>
      )}

      {tab === 'madde' &&
        (aktifSinav ? (
          <MaddeAnalizi sinav={aktifSinav} onToast={onToast} onSaved={yukle} />
        ) : sinavlar.length ? (
          <Card title="Sınav Seçin">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sinavlar.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setAktifSinav(s)}
                  className="text-left border border-slate-200 rounded-xl p-4 hover:border-turkuaz hover:shadow-card transition-all"
                >
                  <div className="font-bold text-lacivert">{s.ders_adi}</div>
                  <div className="text-xs text-slate-500 mt-1">{s.sinav_turu} · {s.donem || '-'} · {s.sorular.length} soru</div>
                </button>
              ))}
            </div>
          </Card>
        ) : (
          <Card>
            <EmptyState icon={ClipboardCheck} text="Önce bir sınav kaydı oluşturun." />
          </Card>
        ))}

      {tab === 'anket' &&
        (aktifSinav ? (
          <AnketAnalizi sinav={aktifSinav} onToast={onToast} onSaved={yukle} />
        ) : sinavlar.length ? (
          <Card title="Sınav Seçin">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sinavlar.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setAktifSinav(s)}
                  className="text-left border border-slate-200 rounded-xl p-4 hover:border-turkuaz hover:shadow-card transition-all"
                >
                  <div className="font-bold text-lacivert">{s.ders_adi}</div>
                  <div className="text-xs text-slate-500 mt-1">{s.sinav_turu} · {s.donem || '-'}</div>
                </button>
              ))}
            </div>
          </Card>
        ) : (
          <Card>
            <EmptyState icon={ClipboardCheck} text="Önce bir sınav kaydı oluşturun." />
          </Card>
        ))}

      <SinavEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        mevcut={duzenlenen}
        onSaved={yukle}
        onToast={onToast}
      />
    </div>
  );
}
