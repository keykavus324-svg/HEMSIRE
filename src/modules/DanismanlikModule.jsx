import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Pencil, FileDown, FileText, Printer, Save, MessageSquarePlus, Users } from 'lucide-react';
import {
  Card, Button, Field, Input, Select, Textarea, Modal, Table, Badge, EmptyState, StatCard,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { store } from '../lib/store';
import { uuid } from '../lib/crypto';
import { DANIŞMANLIK_KONULARI, fmtTarih } from '../lib/constants';
import { exportDocx, exportXlsx, printA4, htmlTable } from '../lib/exportUtils';
import { YardimBandi } from '../components/Yardim';

const SINIFLAR = [1, 2, 3, 4];

function OgrenciEditor({ open, onClose, mevcut, abdId, sinif, onSaved, onToast }) {
  const bos = { sinif, okul_no: '', ad_soyad: '', email: '', danisman: '' };
  const [f, setF] = useState(bos);
  useEffect(() => {
    if (open) setF(mevcut ? { ...bos, ...mevcut } : bos);
  }, [open, mevcut, sinif]);

  const kaydet = async () => {
    if (!f.okul_no.trim() || !f.ad_soyad.trim()) {
      onToast('Okul no ve ad soyad zorunludur.', 'warn');
      return;
    }
    try {
      const veri = { ...f, sinif: Number(f.sinif) || sinif, abd_id: abdId };
      if (mevcut?.id) await store.update('danismanlik_ogrenciler', mevcut.id, veri);
      else await store.insert('danismanlik_ogrenciler', { ...veri, id: uuid() });
      onToast('Öğrenci kaydedildi.');
      onSaved();
      onClose();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={mevcut ? 'Öğrenciyi Düzenle' : `${sinif}. Sınıf — Yeni Öğrenci`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Okul Numarası *"><Input value={f.okul_no} onChange={(e) => setF({ ...f, okul_no: e.target.value })} /></Field>
        <Field label="Ad Soyad *"><Input value={f.ad_soyad} onChange={(e) => setF({ ...f, ad_soyad: e.target.value })} /></Field>
        <Field label="E-posta"><Input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Danışman Öğretim Elemanı">
          <Input value={f.danisman} onChange={(e) => setF({ ...f, danisman: e.target.value })} placeholder="Ad Soyad / Unvan" />
        </Field>
        <Field label="Sınıf">
          <Select value={f.sinif} onChange={(e) => setF({ ...f, sinif: e.target.value })}>
            {SINIFLAR.map((s) => <option key={s} value={s}>{s}. Sınıf</option>)}
          </Select>
        </Field>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <Button variant="outline" onClick={onClose}>Vazgeç</Button>
        <Button variant="turkuaz" onClick={kaydet}><Save size={16} /> Kaydet</Button>
      </div>
    </Modal>
  );
}

function GorusmeEditor({ open, onClose, ogrenci, onSaved, onToast }) {
  const bos = { tarih: fmtTarih(), konu: DANIŞMANLIK_KONULARI[0], kararlar: '', imza_danisman: '', imza_ogrenci: '' };
  const [f, setF] = useState(bos);
  useEffect(() => {
    if (open) setF(bos);
  }, [open]);

  const kaydet = async () => {
    try {
      await store.insert('danismanlik_gorusmeler', {
        ...f,
        id: uuid(),
        ogrenci_id: ogrenci.id,
        abd_id: ogrenci.abd_id,
      });
      onToast('Görüşme tutanağı kaydedildi.');
      onSaved();
      onClose();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Akademik Danışmanlık Görüşme Tutanak Formu — ${ogrenci?.ad_soyad || ''}`}>
      <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-600 mb-4">
        <b>Öğrenci:</b> {ogrenci?.ad_soyad} ({ogrenci?.okul_no}) · <b>Sınıf:</b> {ogrenci?.sinif}. Sınıf ·{' '}
        <b>Danışman:</b> {ogrenci?.danisman || '-'}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Görüşme Tarihi"><Input type="date" value={f.tarih} onChange={(e) => setF({ ...f, tarih: e.target.value })} /></Field>
        <Field label="Görüşme Konusu">
          <Select value={f.konu} onChange={(e) => setF({ ...f, konu: e.target.value })}>
            {DANIŞMANLIK_KONULARI.map((k) => <option key={k}>{k}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Alınan Kararlar / Görüşme Özeti" className="mt-3">
        <Textarea rows={5} value={f.kararlar} onChange={(e) => setF({ ...f, kararlar: e.target.value })} />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
        <Field label="Danışman Öğretim Elemanı (Ad Soyad / Unvan)">
          <Input value={f.imza_danisman} onChange={(e) => setF({ ...f, imza_danisman: e.target.value })} />
        </Field>
        <Field label="Öğrenci (Ad Soyad)">
          <Input value={f.imza_ogrenci} onChange={(e) => setF({ ...f, imza_ogrenci: e.target.value })} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <Button variant="outline" onClick={onClose}>Vazgeç</Button>
        <Button variant="turkuaz" onClick={kaydet}><Save size={16} /> Tutanak Kaydet</Button>
      </div>
    </Modal>
  );
}

function gorusmeCikti(g, ogrenci, tip, abd) {
  const rows = [
    ['Alan', 'Değer'],
    ['Görüşme Tarihi', g.tarih],
    ['Öğrenci', `${ogrenci.ad_soyad} (${ogrenci.okul_no})`],
    ['Sınıf', `${ogrenci.sinif}. Sınıf`],
    ['Danışman', ogrenci.danisman || '-'],
    ['Görüşme Konusu', g.konu],
    ['Alınan Kararlar', g.kararlar || '-'],
  ];
  const belge = `Akademik Danışmanlık Görüşme Tutanağı — ${ogrenci.ad_soyad}`;
  const imzalar = [
    { rol: 'Danışman Öğretim Elemanı', ad: g.imza_danisman || ogrenci.danisman, tarih: g.tarih },
    { rol: 'Öğrenci', ad: g.imza_ogrenci || ogrenci.ad_soyad, tarih: g.tarih },
  ];
  if (tip === 'xlsx') exportXlsx({ abd, belgeAdi: belge, sheets: [{ name: 'Tutanak', rows }], imzalar, filename: belge });
  else if (tip === 'docx') exportDocx({ abd, belgeAdi: belge, blocks: [{ type: 'table', rows }], imzalar, filename: belge });
  else printA4({ abd, belgeAdi: belge, html: htmlTable(rows), imzalar });
}

export default function DanismanlikModule({ onToast }) {
  const { abdId, selectedAbd } = useApp();
  const [sinif, setSinif] = useState(1);
  const [ogrenciler, setOgrenciler] = useState([]);
  const [gorusmeler, setGorusmeler] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ogrEditor, setOgrEditor] = useState(false);
  const [duzenlenen, setDuzenlenen] = useState(null);
  const [gorusmeOgr, setGorusmeOgr] = useState(null);
  const [detayOgr, setDetayOgr] = useState(null);

  const yukle = async () => {
    if (!abdId) return;
    setLoading(true);
    try {
      const [o, g] = await Promise.all([
        store.list('danismanlik_ogrenciler', { abdId, orderBy: 'ad_soyad', ascending: true }),
        store.list('danismanlik_gorusmeler', { abdId }),
      ]);
      setOgrenciler(o);
      setGorusmeler(g);
    } catch (e) {
      onToast(`Veri alınamadı: ${e.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    yukle();
  }, [abdId]);

  const sinifOgr = useMemo(() => ogrenciler.filter((o) => Number(o.sinif) === sinif), [ogrenciler, sinif]);

  const donemRaporu = (tip) => {
    const satirlar = SINIFLAR.flatMap((s) => {
      const gr = ogrenciler.filter((o) => Number(o.sinif) === s);
      return gr.map((o) => {
        const gors = gorusmeler.filter((g) => g.ogrenci_id === o.id);
        return [
          `${s}. Sınıf`,
          o.okul_no,
          o.ad_soyad,
          o.danisman || '-',
          String(gors.length),
          gors.map((g) => `${g.tarih} — ${g.konu}`).join('; ') || '-',
        ];
      });
    });
    const rows = [['Sınıf', 'Okul No', 'Ad Soyad', 'Danışman', 'Görüşme Sayısı', 'Görüşmeler'], ...satirlar];
    const belge = `Akademik Danışmanlık Dönem Sonu Faaliyet Raporu — ${selectedAbd?.ad || ''}`;
    const imzalar = [
      { rol: 'Anabilim Dalı Başkanı', ad: '', tarih: fmtTarih() },
      { rol: 'Danışmanlık Koordinatörü', ad: '', tarih: fmtTarih() },
    ];
    if (tip === 'xlsx') exportXlsx({ abd: selectedAbd?.ad, belgeAdi: belge, sheets: [{ name: 'Faaliyet Raporu', rows }], imzalar, filename: belge });
    else if (tip === 'docx') exportDocx({ abd: selectedAbd?.ad, belgeAdi: belge, blocks: [{ type: 'table', rows }], imzalar, filename: belge });
    else printA4({ abd: selectedAbd?.ad, belgeAdi: belge, html: htmlTable(rows), imzalar });
  };

  const ogrSil = async (id) => {
    if (!window.confirm('Öğrenci ve tüm görüşme kayıtları silinecek. Onaylıyor musunuz?')) return;
    await store.remove('danismanlik_ogrenciler', id);
    onToast('Öğrenci silindi.');
    yukle();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-lacivert">Modül 3 · Akademik Danışmanlık Otomasyonu</h1>
          <p className="text-sm text-slate-500">
            1.–4. sınıf danışman öğrenci listeleri, görüşme tutanak formları ve dönem sonu faaliyet raporu.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => donemRaporu('docx')}><FileText size={16} /> Dönem Raporu .docx</Button>
          <Button variant="outline" onClick={() => donemRaporu('xlsx')}><FileDown size={16} /> .xlsx</Button>
          <Button variant="outline" onClick={() => donemRaporu('pdf')}><Printer size={16} /> A4 PDF</Button>
          <Button variant="turkuaz" onClick={() => { setDuzenlenen(null); setOgrEditor(true); }}>
            <Plus size={16} /> Yeni Öğrenci
          </Button>
        </div>
      </div>

      <YardimBandi modul="danismanlik">
        Bu ekranda danışman öğrenci listenizi oluşturabilir, görüşme tutanakları tutabilir ve dönem sonu raporunu indirebilirsiniz. Sınıf sekmesinden ilgili sınıfı seçin.
      </YardimBandi>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {SINIFLAR.map((s) => (
          <button
            key={s}
            onClick={() => setSinif(s)}
            className={`rounded-xl p-4 border-2 text-left transition-all ${
              sinif === s ? 'border-turkuaz bg-white shadow-card' : 'border-slate-200 bg-white/60 hover:border-slate-300'
            }`}
          >
            <div className="text-2xl font-extrabold text-lacivert">{s}. Sınıf</div>
            <div className="text-xs text-slate-500 mt-1">
              {ogrenciler.filter((o) => Number(o.sinif) === s).length} öğrenci ·{' '}
              {gorusmeler.filter((g) => ogrenciler.some((o) => o.id === g.ogrenci_id && Number(o.sinif) === s)).length} görüşme
            </div>
          </button>
        ))}
      </div>

      <Card title={`${sinif}. Sınıf Öğrenci Listesi`} subtitle="Bir öğrenci satırındaki 'Görüşme' düğmesiyle tutanak formu açılır.">
        {loading ? (
          <EmptyState text="Yükleniyor…" />
        ) : (
          <Table
            head={['Okul No', 'Ad Soyad', 'E-posta', 'Danışman', 'Görüşme', 'İşlemler']}
            rows={sinifOgr.map((o) => [
              o.okul_no,
              <span key={o.id} className="font-semibold text-lacivert">{o.ad_soyad}</span>,
              o.email || '-',
              o.danisman || '-',
              <Badge key={`g${o.id}`} color="teal">{gorusmeler.filter((g) => g.ogrenci_id === o.id).length} kayıt</Badge>,
              <div key={`i${o.id}`} className="flex gap-1 flex-wrap">
                <Button size="sm" variant="turkuaz" onClick={() => setGorusmeOgr(o)}>
                  <MessageSquarePlus size={12} /> Görüşme
                </Button>
                <Button size="sm" variant="outline" onClick={() => setDetayOgr(o)}><Users size={12} /> Detay</Button>
                <Button size="sm" variant="outline" onClick={() => { setDuzenlenen(o); setOgrEditor(true); }}><Pencil size={12} /></Button>
                <Button size="sm" variant="ghost" onClick={() => ogrSil(o.id)}><Trash2 size={12} /></Button>
              </div>,
            ])}
            emptyText={`${sinif}. sınıfta kayıtlı öğrenci yok.`}
          />
        )}
      </Card>

      {/* Öğrenci detay: görüşme geçmişi */}
      <Modal open={!!detayOgr} onClose={() => setDetayOgr(null)} title={`Görüşme Geçmişi — ${detayOgr?.ad_soyad || ''}`} wide>
        <Table
          head={['Tarih', 'Konu', 'Kararlar', 'İmzalar', 'Çıktı']}
          rows={gorusmeler
            .filter((g) => g.ogrenci_id === detayOgr?.id)
            .map((g) => [
              g.tarih,
              <Badge key={g.id} color="blue">{g.konu}</Badge>,
              <span key={`k${g.id}`} className="text-xs">{(g.kararlar || '').slice(0, 120)}</span>,
              <span key={`i${g.id}`} className="text-xs text-slate-500">
                {g.imza_danisman || '-'} / {g.imza_ogrenci || '-'}
              </span>,
              <div key={`c${g.id}`} className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => gorusmeCikti(g, detayOgr, 'docx', selectedAbd?.ad)}><FileText size={12} /></Button>
                <Button size="sm" variant="outline" onClick={() => gorusmeCikti(g, detayOgr, 'xlsx', selectedAbd?.ad)}><FileDown size={12} /></Button>
                <Button size="sm" variant="outline" onClick={() => gorusmeCikti(g, detayOgr, 'pdf', selectedAbd?.ad)}><Printer size={12} /></Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    if (window.confirm('Tutanak silinsin mi?')) {
                      await store.remove('danismanlik_gorusmeler', g.id);
                      yukle();
                      setDetayOgr({ ...detayOgr });
                    }
                  }}
                >
                  <Trash2 size={12} />
                </Button>
              </div>,
            ])}
          emptyText="Bu öğrenci için görüşme kaydı yok."
        />
      </Modal>

      <OgrenciEditor
        open={ogrEditor}
        onClose={() => setOgrEditor(false)}
        mevcut={duzenlenen}
        abdId={abdId}
        sinif={sinif}
        onSaved={yukle}
        onToast={onToast}
      />
      {gorusmeOgr && (
        <GorusmeEditor
          open={!!gorusmeOgr}
          onClose={() => setGorusmeOgr(null)}
          ogrenci={gorusmeOgr}
          onSaved={yukle}
          onToast={onToast}
        />
      )}
    </div>
  );
}
