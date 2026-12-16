import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, FileDown, FileText, Printer, Save, CalendarCheck, CheckCircle2, XCircle } from 'lucide-react';
import {
  Card, Button, Field, Input, Select, Textarea, Modal, Table, Badge, EmptyState,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { store } from '../lib/store';
import { uuid } from '../lib/crypto';
import { fmtTarih, bugunISO } from '../lib/constants';
import { exportDocx, exportXlsx, printA4, htmlTable } from '../lib/exportUtils';
import { YardimBandi } from '../components/Yardim';

function StajEditor({ open, onClose, mevcut, abdId, onSaved, onToast }) {
  const bos = {
    kurum_adi: '', sorumlu_ogretim: '', rehber_uzman: '',
    baslangic: bugunISO(), bitis: '', gruplar: ['A Grubu'], ogrenciler: [], devam: {}, degerlendirme: {},
  };
  const [f, setF] = useState(bos);
  const [yeniOgr, setYeniOgr] = useState({ okul_no: '', ad_soyad: '', grup: 'A Grubu' });
  const [yeniGrup, setYeniGrup] = useState('');

  useEffect(() => {
    if (open) setF(mevcut ? { ...bos, ...mevcut } : bos);
  }, [open, mevcut]);

  const kaydet = async () => {
    if (!f.kurum_adi.trim()) {
      onToast('Kurum/klinik adı zorunludur.', 'warn');
      return;
    }
    try {
      const veri = { ...f, abd_id: abdId };
      if (mevcut?.id) await store.update('staj_programlari', mevcut.id, veri);
      else await store.insert('staj_programlari', { ...veri, id: uuid() });
      onToast('Staj programı kaydedildi.');
      onSaved();
      onClose();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={mevcut ? 'Staj Programını Düzenle' : 'Yeni Staj Programı (ABD Bazlı)'} wide>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Staj Yapılan Kurum / Klinik Adı *">
          <Input value={f.kurum_adi} onChange={(e) => setF({ ...f, kurum_adi: e.target.value })} />
        </Field>
        <Field label="Sorumlu Öğretim Elemanı">
          <Input value={f.sorumlu_ogretim} onChange={(e) => setF({ ...f, sorumlu_ogretim: e.target.value })} />
        </Field>
        <Field label="Klinik Rehber Hemşire / Uzman">
          <Input value={f.rehber_uzman} onChange={(e) => setF({ ...f, rehber_uzman: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Başlangıç"><Input type="date" value={f.baslangic} onChange={(e) => setF({ ...f, baslangic: e.target.value })} /></Field>
          <Field label="Bitiş"><Input type="date" value={f.bitis} onChange={(e) => setF({ ...f, bitis: e.target.value })} /></Field>
        </div>
      </div>

      <div className="mt-5">
        <h4 className="font-bold text-sm text-lacivert mb-2">Öğrenci Grupları</h4>
        <div className="flex gap-2 mb-2">
          <Input placeholder="Grup adı (örn. C Grubu)" value={yeniGrup} onChange={(e) => setYeniGrup(e.target.value)} />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (!yeniGrup.trim()) return;
              setF({ ...f, gruplar: [...f.gruplar, yeniGrup.trim()] });
              setYeniGrup('');
            }}
          >
            <Plus size={14} /> Grup Ekle
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {f.gruplar.map((g, i) => (
            <span key={i} className="inline-flex items-center gap-1 bg-sky-50 text-sky-800 rounded-full px-3 py-1 text-xs font-semibold">
              {g}
              <button onClick={() => setF({ ...f, gruplar: f.gruplar.filter((_, j) => j !== i) })}>×</button>
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <h4 className="font-bold text-sm text-lacivert mb-2">Öğrenci Dağılımı</h4>
        <div className="flex flex-wrap gap-2 mb-2">
          <Input placeholder="Okul No" value={yeniOgr.okul_no} onChange={(e) => setYeniOgr({ ...yeniOgr, okul_no: e.target.value })} />
          <Input placeholder="Ad Soyad" value={yeniOgr.ad_soyad} onChange={(e) => setYeniOgr({ ...yeniOgr, ad_soyad: e.target.value })} />
          <Select value={yeniOgr.grup} onChange={(e) => setYeniOgr({ ...yeniOgr, grup: e.target.value })} className="w-40">
            {f.gruplar.map((g) => <option key={g}>{g}</option>)}
          </Select>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (!yeniOgr.okul_no.trim() || !yeniOgr.ad_soyad.trim()) return;
              setF({ ...f, ogrenciler: [...f.ogrenciler, { ...yeniOgr }] });
              setYeniOgr({ ...yeniOgr, okul_no: '', ad_soyad: '' });
            }}
          >
            <Plus size={14} /> Öğrenci
          </Button>
        </div>
        <div className="space-y-1 max-h-44 overflow-y-auto">
          {f.ogrenciler.map((o, i) => (
            <div key={i} className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-1.5 text-sm">
              <span>{o.okul_no} — {o.ad_soyad} <Badge color="blue">{o.grup}</Badge></span>
              <button className="text-red-500" onClick={() => setF({ ...f, ogrenciler: f.ogrenciler.filter((_, j) => j !== i) })}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-6">
        <Button variant="outline" onClick={onClose}>Vazgeç</Button>
        <Button variant="turkuaz" onClick={kaydet}><Save size={16} /> Kaydet</Button>
      </div>
    </Modal>
  );
}

function DevamPanel({ program, onToast, onSaved }) {
  const [tarihler, setTarihler] = useState(() => {
    const t = program.devam?.__tarihler;
    return Array.isArray(t) && t.length ? t : [bugunISO()];
  });
  const [yeniTarih, setYeniTarih] = useState('');
  const devam = program.devam || {};

  const kaydet = async () => {
    try {
      await store.update('staj_programlari', program.id, { devam: { ...devam, __tarihler: tarihler } });
      onToast('Devam çizelgesi kaydedildi.');
      onSaved();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  const isaretle = (okulNo, t, deger) => {
    devam[`${okulNo}|${t}`] = deger;
    onSaved();
  };

  return (
    <Card
      title="Staj Devam Çizelgesi"
      subtitle="Hücrelere tıklayarak devam durumunu işaretleyin; ardından kaydedin."
      actions={
        <>
          <Input type="date" value={yeniTarih} onChange={(e) => setYeniTarih(e.target.value)} className="w-40" />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (!yeniTarih || tarihler.includes(yeniTarih)) return;
              setTarihler([...tarihler, yeniTarih]);
              setYeniTarih('');
            }}
          >
            <Plus size={14} /> Gün Ekle
          </Button>
          <Button size="sm" variant="turkuaz" onClick={kaydet}><Save size={14} /> Devamı Kaydet</Button>
        </>
      }
    >
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="bg-slate-50">
              <th className="px-2 py-2 text-left">Öğrenci</th>
              {tarihler.map((t) => (
                <th key={t} className="px-2 py-2">
                  {t}
                  <button
                    className="ml-1 text-red-400"
                    onClick={() => setTarihler(tarihler.filter((x) => x !== t))}
                    title="Günü kaldır"
                  >
                    ×
                  </button>
                </th>
              ))}
              <th className="px-2 py-2">Oran</th>
            </tr>
          </thead>
          <tbody>
            {program.ogrenciler.map((o) => {
              const gelme = tarihler.filter((t) => devam[`${o.okul_no}|${t}`] === 'Geldi').length;
              const oran = tarihler.length ? Math.round((gelme / tarihler.length) * 100) : 0;
              return (
                <tr key={o.okul_no} className="border-t border-slate-100">
                  <td className="px-2 py-1.5 whitespace-nowrap">{o.ad_soyad}</td>
                  {tarihler.map((t) => {
                    const v = devam[`${o.okul_no}|${t}`];
                    return (
                      <td key={t} className="px-2 py-1.5 text-center">
                        <button
                          onClick={() => isaretle(o.okul_no, t, v === 'Geldi' ? 'Gelmedi' : 'Geldi')}
                          className={`w-8 h-8 rounded-lg border ${
                            v === 'Geldi'
                              ? 'bg-emerald-100 border-emerald-300 text-emerald-700'
                              : v === 'Gelmedi'
                              ? 'bg-red-100 border-red-300 text-red-600'
                              : 'bg-white border-slate-200 text-slate-300'
                          }`}
                          title={v || 'İşaretle'}
                        >
                          {v === 'Geldi' ? <CheckCircle2 size={15} className="mx-auto" /> : v === 'Gelmedi' ? <XCircle size={15} className="mx-auto" /> : '–'}
                        </button>
                      </td>
                    );
                  })}
                  <td className="px-2 py-1.5 font-bold">%{oran}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function DegerlendirmePanel({ program, onToast, onSaved }) {
  const d = program.degerlendirme || {};
  const ayar = d.__ayar || { uygulamaAgirlik: 60, vakaAgirlik: 40, minDevam: 80 };

  const not = (o) => {
    const u = Number(d[`${o.okul_no}|uygulama`]) || 0;
    const v = Number(d[`${o.okul_no}|vaka`]) || 0;
    const toplam = Math.round((u * ayar.uygulamaAgirlik + v * ayar.vakaAgirlik) / 100);
    return toplam;
  };

  const devamOran = (o) => {
    const t = program.devam?.__tarihler || [];
    if (!t.length) return 100;
    const gelme = t.filter((x) => program.devam?.[`${o.okul_no}|${x}`] === 'Geldi').length;
    return Math.round((gelme / t.length) * 100);
  };

  const kaydet = async () => {
    try {
      await store.update('staj_programlari', program.id, { degerlendirme: { ...d, __ayar: ayar } });
      onToast('Değerlendirme kaydedildi.');
      onSaved();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  const set = (k, v) => {
    d[k] = v;
    onSaved();
  };

  const formCikti = (tip) => {
    const rows = [
      ['Okul No', 'Ad Soyad', 'Uygulama Puanı', 'Vaka Sunumu/Bakım Planı', 'Devam %', 'Başarı Notu', 'Sonuç'],
      ...program.ogrenciler.map((o) => {
        const n = not(o);
        const dev = devamOran(o);
        return [
          o.okul_no,
          o.ad_soyad,
          String(d[`${o.okul_no}|uygulama`] ?? '-'),
          String(d[`${o.okul_no}|vaka`] ?? '-'),
          `%${dev}`,
          String(n),
          dev < ayar.minDevam ? 'Devamsızlıktan Kalır' : n >= 60 ? 'Başarılı' : 'Başarısız',
        ];
      }),
    ];
    const belge = `Klinik/Saha Staj Değerlendirme Formu — ${program.kurum_adi}`;
    const imzalar = [
      { rol: 'Sorumlu Öğretim Elemanı', ad: program.sorumlu_ogretim, tarih: fmtTarih() },
      { rol: 'Klinik Rehber Hemşire / Uzman', ad: program.rehber_uzman, tarih: fmtTarih() },
    ];
    if (tip === 'xlsx') exportXlsx({ abd: program.abd_id, belgeAdi: belge, sheets: [{ name: 'Değerlendirme', rows }], imzalar, filename: belge });
    else if (tip === 'docx') exportDocx({ abd: program.abd_id, belgeAdi: belge, blocks: [{ type: 'table', rows }], imzalar, filename: belge });
    else printA4({ abd: program.abd_id, belgeAdi: belge, html: htmlTable(rows), imzalar });
  };

  return (
    <Card
      title="Klinik / Saha Staj Değerlendirme Formu"
      subtitle={`Başarı notu = Uygulama × %${ayar.uygulamaAgirlik} + Vaka Sunumu/Bakım Planı × %${ayar.vakaAgirlik}; devam %${ayar.minDevam}'nin altında kalanlar başarısız sayılır.`}
      actions={
        <>
          <Button size="sm" variant="outline" onClick={() => formCikti('docx')}><FileText size={14} /> .docx</Button>
          <Button size="sm" variant="outline" onClick={() => formCikti('xlsx')}><FileDown size={14} /> .xlsx</Button>
          <Button size="sm" variant="outline" onClick={() => formCikti('pdf')}><Printer size={14} /> A4 PDF</Button>
          <Button size="sm" variant="turkuaz" onClick={kaydet}><Save size={14} /> Kaydet</Button>
        </>
      }
    >
      <div className="flex flex-wrap gap-3 mb-4 text-sm">
        <Field label="Uygulama Ağırlığı %">
          <Input type="number" className="w-24" value={ayar.uygulamaAgirlik}
            onChange={(e) => { d.__ayar = { ...ayar, uygulamaAgirlik: Number(e.target.value) }; onSaved(); }} />
        </Field>
        <Field label="Vaka Sunumu Ağırlığı %">
          <Input type="number" className="w-24" value={ayar.vakaAgirlik}
            onChange={(e) => { d.__ayar = { ...ayar, vakaAgirlik: Number(e.target.value) }; onSaved(); }} />
        </Field>
        <Field label="Min. Devam %">
          <Input type="number" className="w-24" value={ayar.minDevam}
            onChange={(e) => { d.__ayar = { ...ayar, minDevam: Number(e.target.value) }; onSaved(); }} />
        </Field>
      </div>
      <Table
        head={['Okul No', 'Ad Soyad', 'Uygulama Puanı', 'Vaka Sunumu / Bakım Planı', 'Devam', 'Başarı Notu', 'Sonuç']}
        rows={program.ogrenciler.map((o) => {
          const n = not(o);
          const dev = devamOran(o);
          return [
            o.okul_no,
            o.ad_soyad,
            <Input key={`u${o.okul_no}`} type="number" className="w-20" value={d[`${o.okul_no}|uygulama`] ?? ''}
              onChange={(e) => set(`${o.okul_no}|uygulama`, e.target.value)} />,
            <Input key={`v${o.okul_no}`} type="number" className="w-20" value={d[`${o.okul_no}|vaka`] ?? ''}
              onChange={(e) => set(`${o.okul_no}|vaka`, e.target.value)} />,
            `%${dev}`,
            <b key={`n${o.okul_no}`}>{n}</b>,
            <Badge key={`s${o.okul_no}`} color={dev < ayar.minDevam ? 'red' : n >= 60 ? 'green' : 'yellow'}>
              {dev < ayar.minDevam ? 'Devamsızlıktan Kalır' : n >= 60 ? 'Başarılı' : 'Başarısız'}
            </Badge>,
          ];
        })}
        emptyText="Programda kayıtlı öğrenci yok."
      />
    </Card>
  );
}

export default function StajModule({ onToast }) {
  const { abdId, selectedAbd } = useApp();
  const [programlar, setProgramlar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [duzenlenen, setDuzenlenen] = useState(null);
  const [aktif, setAktif] = useState(null);

  const yukle = async () => {
    if (!abdId) return;
    setLoading(true);
    try {
      const rows = await store.list('staj_programlari', { abdId });
      setProgramlar(rows);
      if (aktif) {
        const guncel = rows.find((r) => r.id === aktif.id);
        setAktif(guncel || null);
      }
    } catch (e) {
      onToast(`Veri alınamadı: ${e.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    yukle();
    setAktif(null);
  }, [abdId]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-lacivert">Modül 5 · Öğrenci Staj Otomasyonu</h1>
          <p className="text-sm text-slate-500">
            ABD bazlı staj programları, devam çizelgeleri ve klinik/saha değerlendirme formları.
          </p>
        </div>
        <Button variant="turkuaz" onClick={() => { setDuzenlenen(null); setEditorOpen(true); }}>
          <Plus size={16} /> Yeni Staj Programı
        </Button>
      </div>

      <YardimBandi modul="staj">
        Bu ekranda staj programı oluşturabilir, öğrenci gruplarını dağıtabilir, devam ve değerlendirme işlemlerini yapabilirsiniz. Program satırındaki "Aç" ile detaya girin.
      </YardimBandi>

      <Card>
        {loading ? (
          <EmptyState text="Yükleniyor…" />
        ) : (
          <Table
            head={['Kurum / Klinik', 'Tarih Aralığı', 'Sorumlu Öğretim Elemanı', 'Rehber Uzman', 'Öğrenci', 'İşlemler']}
            rows={programlar.map((p) => [
              <span key={p.id} className="font-semibold text-lacivert">{p.kurum_adi}</span>,
              `${p.baslangic || '-'} → ${p.bitis || '-'}`,
              p.sorumlu_ogretim || '-',
              p.rehber_uzman || '-',
              `${p.ogrenciler.length} öğrenci · ${p.gruplar.length} grup`,
              <div key={`i${p.id}`} className="flex gap-1">
                <Button size="sm" variant="turkuaz" onClick={() => setAktif(p)}><CalendarCheck size={12} /> Aç</Button>
                <Button size="sm" variant="outline" onClick={() => { setDuzenlenen(p); setEditorOpen(true); }}><Pencil size={12} /></Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    if (window.confirm('Staj programı silinsin mi?')) {
                      await store.remove('staj_programlari', p.id);
                      yukle();
                    }
                  }}
                >
                  <Trash2 size={12} />
                </Button>
              </div>,
            ])}
            emptyText="Seçili ABD için staj programı yok."
          />
        )}
      </Card>

      {aktif && (
        <>
          <DevamPanel program={aktif} onToast={onToast} onSaved={yukle} />
          <DegerlendirmePanel program={aktif} onToast={onToast} onSaved={yukle} />
        </>
      )}

      <StajEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        mevcut={duzenlenen}
        abdId={abdId}
        onSaved={yukle}
        onToast={onToast}
      />
    </div>
  );
}
