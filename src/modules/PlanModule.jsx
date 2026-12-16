import React, { useEffect, useRef, useState } from 'react';
import {
  Plus, Trash2, Pencil, FileDown, FileText, Printer, Save, Upload, Download, FolderKanban, CalendarRange,
} from 'lucide-react';
import {
  Card, Button, Field, Input, Select, Textarea, Modal, Table, Badge, Tabs, EmptyState,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { store } from '../lib/store';
import { uuid } from '../lib/crypto';
import { BELGE_TURLERI, fmtTarih, bugunISO } from '../lib/constants';
import { exportDocx, exportXlsx, printA4, htmlTable } from '../lib/exportUtils';
import { YardimBandi } from '../components/Yardim';

const PLAN_DURUMLARI = ['Planlandı', 'Devam Ediyor', 'Tamamlandı', 'Ertelendi'];
const planRenk = (d) => (d === 'Tamamlandı' ? 'green' : d === 'Devam Ediyor' ? 'blue' : d === 'Ertelendi' ? 'yellow' : 'slate');

function PlanEditor({ open, onClose, mevcut, abdId, onSaved, onToast }) {
  const bos = {
    akademik_yil: '2026-2027', faaliyet: '', sorumlu: '', hedef_tarih: '', durum: 'Planlandı', aciklama: '',
  };
  const [f, setF] = useState(bos);
  useEffect(() => {
    if (open) setF(mevcut ? { ...bos, ...mevcut } : bos);
  }, [open, mevcut]);

  const kaydet = async () => {
    if (!f.faaliyet.trim()) {
      onToast('Faaliyet açıklaması zorunludur.', 'warn');
      return;
    }
    try {
      const veri = { ...f, abd_id: abdId };
      if (mevcut?.id) await store.update('plan_faaliyetler', mevcut.id, veri);
      else await store.insert('plan_faaliyetler', { ...veri, id: uuid() });
      onToast('Faaliyet kaydedildi.');
      onSaved();
      onClose();
    } catch (e) {
      onToast(`Kayıt hatası: ${e.message}`, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={mevcut ? 'Faaliyeti Düzenle' : 'Yeni Plan Faaliyeti'}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Akademik Yıl">
          <Input value={f.akademik_yil} onChange={(e) => setF({ ...f, akademik_yil: e.target.value })} />
        </Field>
        <Field label="Sorumlu ABD / Komisyon">
          <Input value={f.sorumlu} onChange={(e) => setF({ ...f, sorumlu: e.target.value })} />
        </Field>
        <Field label="Hedef Tarih">
          <Input type="date" value={f.hedef_tarih} onChange={(e) => setF({ ...f, hedef_tarih: e.target.value })} />
        </Field>
        <Field label="Tamamlanma Durumu">
          <Select value={f.durum} onChange={(e) => setF({ ...f, durum: e.target.value })}>
            {PLAN_DURUMLARI.map((d) => <option key={d}>{d}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Faaliyet" className="mt-3">
        <Textarea rows={3} value={f.faaliyet} onChange={(e) => setF({ ...f, faaliyet: e.target.value })} />
      </Field>
      <Field label="Açıklama" className="mt-3">
        <Textarea rows={2} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
      </Field>
      <div className="flex justify-end gap-2 mt-5">
        <Button variant="outline" onClick={onClose}>Vazgeç</Button>
        <Button variant="turkuaz" onClick={kaydet}><Save size={16} /> Kaydet</Button>
      </div>
    </Modal>
  );
}

export default function PlanModule({ onToast }) {
  const { abdId, selectedAbd, user } = useApp();
  const [tab, setTab] = useState('plan');
  const [planlar, setPlanlar] = useState([]);
  const [dokumanlar, setDokumanlar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [duzenlenen, setDuzenlenen] = useState(null);
  const [yukleme, setYukleme] = useState(null); // {ders_adi, belge_turu, file}
  const fileRef = useRef(null);

  const yukle = async () => {
    if (!abdId) return;
    setLoading(true);
    try {
      const [p, d] = await Promise.all([
        store.list('plan_faaliyetler', { abdId }),
        store.list('ders_dokumanlari', { abdId }),
      ]);
      setPlanlar(p);
      setDokumanlar(d);
    } catch (e) {
      onToast(`Veri alınamadı: ${e.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    yukle();
  }, [abdId]);

  const planCikti = (tip) => {
    const rows = [
      ['Akademik Yıl', 'Faaliyet', 'Sorumlu', 'Hedef Tarih', 'Durum', 'Açıklama'],
      ...planlar.map((p) => [p.akademik_yil, p.faaliyet, p.sorumlu || '-', p.hedef_tarih || '-', p.durum, p.aciklama || '-']),
    ];
    const belge = `Bölüm Stratejik / Eğitim-Öğretim Planı — ${selectedAbd?.ad || ''}`;
    const imzalar = [
      { rol: 'Anabilim Dalı Başkanı', ad: '', tarih: fmtTarih() },
      { rol: 'Kalite ve Akreditasyon Komisyonu', ad: '', tarih: fmtTarih() },
    ];
    if (tip === 'xlsx') exportXlsx({ abd: selectedAbd?.ad, belgeAdi: belge, sheets: [{ name: 'Plan', rows }], imzalar, filename: belge });
    else if (tip === 'docx') exportDocx({ abd: selectedAbd?.ad, belgeAdi: belge, blocks: [{ type: 'table', rows }], imzalar, filename: belge });
    else printA4({ abd: selectedAbd?.ad, belgeAdi: belge, html: htmlTable(rows), imzalar });
  };

  const dokumanYukle = async () => {
    if (!yukleme?.file || !yukleme?.ders_adi?.trim()) {
      onToast('Ders adı ve dosya seçimi zorunludur.', 'warn');
      return;
    }
    try {
      const ayni = dokumanlar.find(
        (d) => d.dosya_adi === yukleme.file.name && d.ders_adi === yukleme.ders_adi.trim() && d.belge_turu === yukleme.belge_turu
      );
      const versiyon = (ayni?.versiyon || 0) + 1;
      const path = await store.uploadDoc(abdId, yukleme.file, yukleme.file.name);
      await store.insert('ders_dokumanlari', {
        id: uuid(),
        abd_id: abdId,
        ders_adi: yukleme.ders_adi.trim(),
        belge_turu: yukleme.belge_turu,
        dosya_adi: yukleme.file.name,
        storage_path: path,
        versiyon,
        yukleyen: user?.email || '-',
        tarih: fmtTarih(),
      });
      onToast(`Döküman yüklendi (v${versiyon}).`);
      setYukleme(null);
      yukle();
    } catch (e) {
      onToast(`Yükleme hatası: ${e.message}`, 'error');
    }
  };

  const dokumanIndir = async (d) => {
    try {
      const url = await store.getDocUrl(d.storage_path);
      if (!url) throw new Error('Dosya adresi alınamadı.');
      window.open(url, '_blank');
    } catch (e) {
      onToast(`İndirme hatası: ${e.message}`, 'error');
    }
  };

  const dokumanSil = async (d) => {
    if (!window.confirm(`"${d.dosya_adi}" (v${d.versiyon}) silinecek. Onaylıyor musunuz?`)) return;
    try {
      await store.deleteDoc(d.storage_path);
      await store.remove('ders_dokumanlari', d.id);
      onToast('Döküman silindi.');
      yukle();
    } catch (e) {
      onToast(`Silme hatası: ${e.message}`, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-lacivert">Modül 6 · Bölüm Planı ve Ders Dökümanları</h1>
          <p className="text-sm text-slate-500">
            Stratejik / eğitim-öğretim planı takibi ve ABD bazlı izole ders dökümanları form havuzu (Supabase Storage).
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {tab === 'plan' && (
            <>
              <Button variant="outline" onClick={() => planCikti('docx')}><FileText size={16} /> Plan .docx</Button>
              <Button variant="outline" onClick={() => planCikti('xlsx')}><FileDown size={16} /> .xlsx</Button>
              <Button variant="outline" onClick={() => planCikti('pdf')}><Printer size={16} /> A4 PDF</Button>
              <Button variant="turkuaz" onClick={() => { setDuzenlenen(null); setEditorOpen(true); }}>
                <Plus size={16} /> Yeni Faaliyet
              </Button>
            </>
          )}
          {tab === 'dokuman' && (
            <Button variant="turkuaz" onClick={() => setYukleme({ ders_adi: '', belge_turu: BELGE_TURLERI[0], file: null })}>
              <Upload size={16} /> Döküman Yükle
            </Button>
          )}
        </div>
      </div>

      <YardimBandi modul="plan">
        Bu ekranda stratejik plan faaliyetlerini takip edebilir, ders dökümanlarını yükleyebilir ve indirebilirsiniz.
      </YardimBandi>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'plan', label: 'Stratejik / Eğitim-Öğretim Planı', count: planlar.length },
          { id: 'dokuman', label: 'Ders Dökümanları Form Havuzu', count: dokumanlar.length },
        ]}
      />

      {tab === 'plan' && (
        <Card>
          {loading ? (
            <EmptyState text="Yükleniyor…" />
          ) : (
            <Table
              head={['Akademik Yıl', 'Faaliyet', 'Sorumlu', 'Hedef Tarih', 'Durum', 'İşlemler']}
              rows={planlar.map((p) => [
                p.akademik_yil,
                <div key={p.id}>
                  <div className="font-semibold text-lacivert">{p.faaliyet}</div>
                  {p.aciklama && <div className="text-xs text-slate-400">{p.aciklama}</div>}
                </div>,
                p.sorumlu || '-',
                p.hedef_tarih || '-',
                <Badge key={`d${p.id}`} color={planRenk(p.durum)}>{p.durum}</Badge>,
                <div key={`i${p.id}`} className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => { setDuzenlenen(p); setEditorOpen(true); }}><Pencil size={12} /></Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      if (window.confirm('Faaliyet silinsin mi?')) {
                        await store.remove('plan_faaliyetler', p.id);
                        yukle();
                      }
                    }}
                  >
                    <Trash2 size={12} />
                  </Button>
                </div>,
              ])}
              emptyText="Seçili ABD için plan faaliyeti yok."
            />
          )}
        </Card>
      )}

      {tab === 'dokuman' && (
        <Card
          title="Ders Dökümanları Standart Form Merkezi"
          subtitle={`Her ABD'ye ayrı yüklenir; dosyalar Supabase Storage'da "${selectedAbd?.ad || ''}" klasöründe izole tutulur ve versiyonlanır.`}
        >
          {loading ? (
            <EmptyState text="Yükleniyor…" />
          ) : (
            <Table
              head={['Ders', 'Belge Türü', 'Dosya', 'Versiyon', 'Yükleyen', 'Tarih', 'İşlemler']}
              rows={dokumanlar.map((d) => [
                <span key={d.id} className="font-semibold text-lacivert">{d.ders_adi}</span>,
                <Badge key={`t${d.id}`} color="blue">{d.belge_turu}</Badge>,
                d.dosya_adi,
                <Badge key={`v${d.id}`} color="teal">v{d.versiyon}</Badge>,
                d.yukleyen || '-',
                d.tarih || '-',
                <div key={`a${d.id}`} className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => dokumanIndir(d)}><Download size={12} /> İndir</Button>
                  <Button size="sm" variant="ghost" onClick={() => dokumanSil(d)}><Trash2 size={12} /></Button>
                </div>,
              ])}
              emptyText="Bu ABD için yüklenmiş döküman yok. Sağ üstteki 'Döküman Yükle' ile başlayın."
            />
          )}
        </Card>
      )}

      <PlanEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        mevcut={duzenlenen}
        abdId={abdId}
        onSaved={yukle}
        onToast={onToast}
      />

      <Modal open={!!yukleme} onClose={() => setYukleme(null)} title="Ders Dökümanı Yükle (.docx / .xlsx / .pdf)">
        <div className="space-y-3">
          <Field label="Ders Adı *">
            <Input value={yukleme?.ders_adi || ''} onChange={(e) => setYukleme({ ...yukleme, ders_adi: e.target.value })} />
          </Field>
          <Field label="Belge Türü">
            <Select value={yukleme?.belge_turu} onChange={(e) => setYukleme({ ...yukleme, belge_turu: e.target.value })}>
              {BELGE_TURLERI.map((b) => <option key={b}>{b}</option>)}
            </Select>
          </Field>
          <Field label="Dosya *" hint="Aynı adlı dosya yeniden yüklendiğinde versiyon otomatik artar.">
            <input
              ref={fileRef}
              type="file"
              accept=".docx,.xlsx,.pdf,.xls,.doc"
              onChange={(e) => setYukleme({ ...yukleme, file: e.target.files?.[0] })}
              className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-lacivert file:text-white hover:file:bg-lacivertLight"
            />
          </Field>
          {yukleme?.file && (
            <div className="text-xs text-slate-500 bg-slate-50 rounded-lg p-3">
              Seçilen: <b>{yukleme.file.name}</b> ({Math.round(yukleme.file.size / 1024)} KB) →{' '}
              <code className="bg-white px-1 rounded">{selectedAbd?.ad}/…</code>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setYukleme(null)}>Vazgeç</Button>
            <Button variant="turkuaz" onClick={dokumanYukle}><Upload size={16} /> Yükle</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
