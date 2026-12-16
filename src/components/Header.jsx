import React, { useRef, useState } from 'react';
import {
  LayoutDashboard, Database, Download, Upload, LogOut, Plus, Pencil, ChevronDown,
  FileSpreadsheet, FolderKanban, HelpCircle,
} from 'lucide-react';
import Logo from './Logo';
import { Modal, Button, Field, Input, Select, Badge } from './ui';
import { YardimModal } from './Yardim';
import { VaultStatusButton } from './Vault';
import { useApp } from '../context/AppContext';
import { store } from '../lib/store';
import { downloadBlob } from '../lib/exportUtils';
import { ornekVeriYukle } from '../lib/sampleData';

function ABDYonetimModal({ open, onClose, onToast }) {
  const { abds, refreshAbds, abdId } = useApp();
  const [ad, setAd] = useState('');
  const [editId, setEditId] = useState(null);

  const kaydet = async () => {
    const v = ad.trim();
    if (!v) return;
    try {
      if (editId) {
        await store.update('abds', editId, { ad: v });
        onToast('Anabilim dalı güncellendi.');
      } else {
        await store.insert('abds', { ad: v, aktif: true });
        onToast('Yeni anabilim dalı eklendi.');
      }
      setAd('');
      setEditId(null);
      refreshAbds();
    } catch (e) {
      onToast(`Hata: ${e.message}`, 'error');
    }
  };

  const sil = async (id) => {
    if (id === abdId) {
      onToast('Seçili ABD silinemez; önce başka bir ABD seçin.', 'warn');
      return;
    }
    if (!window.confirm('Bu ABD ve tüm verileri silinecek. Onaylıyor musunuz?')) return;
    try {
      await store.remove('abds', id);
      refreshAbds();
      onToast('ABD silindi.');
    } catch (e) {
      onToast(`Hata: ${e.message}`, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Anabilim Dalı (ABD) Yönetimi">
      <div className="flex gap-2 mb-5">
        <Input placeholder="Anabilim dalı adı" value={ad} onChange={(e) => setAd(e.target.value)} />
        <Button variant="turkuaz" onClick={kaydet}>
          <Plus size={16} /> {editId ? 'Güncelle' : 'Ekle'}
        </Button>
        {editId && (
          <Button variant="ghost" onClick={() => { setEditId(null); setAd(''); }}>Vazgeç</Button>
        )}
      </div>
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {abds.map((a) => (
          <div key={a.id} className="flex items-center justify-between px-4 py-2.5">
            <span className="text-sm font-medium text-slate-700">{a.ad}</span>
            <div className="flex items-center gap-1">
              <button
                className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                title="Düzenle"
                onClick={() => { setEditId(a.id); setAd(a.ad); }}
              >
                <Pencil size={15} />
              </button>
              <button
                className="p-1.5 rounded hover:bg-red-50 text-red-500"
                title="Sil"
                onClick={() => sil(a.id)}
              >
                <LogOut size={15} className="rotate-180" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

function IceDisaModal({ open, onClose, onToast }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const disaAktar = async () => {
    setBusy(true);
    try {
      const db = await store.exportAll();
      const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
      downloadBlob(blob, `firma_sbf_portal_yedek_${new Date().toISOString().slice(0, 10)}.json`);
      onToast('JSON yedeği indirildi.');
    } catch (e) {
      onToast(`Dışa aktarma hatası: ${e.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const iceAktar = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const db = JSON.parse(text);
      await store.importAll(db);
      onToast('JSON yedeği içe aktarıldı. Sayfa yenileniyor…');
      setTimeout(() => window.location.reload(), 1200);
    } catch (e) {
      onToast(`İçe aktarma hatası: ${e.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Sheets / JSON İçe-Dışa Aktar">
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-200 p-4">
          <h4 className="font-semibold text-lacivert flex items-center gap-2 mb-1">
            <Download size={16} /> JSON Dışa Aktarma (Tam Yedek)
          </h4>
          <p className="text-sm text-slate-500 mb-3">
            Tüm modüllerdeki kayıtları (ABD'ler, sınavlar, talepler, PDK, staj, plan, doküman listesi) tek bir JSON
            dosyası olarak indirir. Bu dosya Google Sheets'e yüklenebilir veya arşiv olarak saklanabilir.
          </p>
          <Button onClick={disaAktar} disabled={busy} variant="primary">
            <FileSpreadsheet size={16} /> Yedeği İndir (.json)
          </Button>
        </div>
        <div className="rounded-xl border border-slate-200 p-4">
          <h4 className="font-semibold text-lacivert flex items-center gap-2 mb-1">
            <Upload size={16} /> JSON İçe Aktarma
          </h4>
          <p className="text-sm text-slate-500 mb-3">
            Daha önce dışa aktardığınız JSON yedeğini geri yükler. Aynı kimlikli kayıtlar güncellenir, yeni olanlar eklenir.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => iceAktar(e.target.files?.[0])}
          />
          <Button onClick={() => fileRef.current?.click()} disabled={busy} variant="turkuaz">
            <Upload size={16} /> JSON Dosyası Seç
          </Button>
        </div>
        <p className="text-xs text-slate-400">
          Not: PDK modülündeki 6 tablonun her biri ayrıca Google Sheets ile uyumlu başlıklarla CSV olarak da
          dışa/içe aktarılabilir (Modül 4 → Dışa Aktar düğmeleri).
        </p>
      </div>
    </Modal>
  );
}

export default function Header({ onToast }) {
  const { abds, abdId, setAbdId, selectedAbd, setView, logout, user, refreshAbds } = useApp();
  const [abdModal, setAbdModal] = useState(false);
  const [ieModal, setIeModal] = useState(false);
  const [yardimAcik, setYardimAcik] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);

  const ornekYukle = async () => {
    if (!selectedAbd) return;
    if (!window.confirm(`"${selectedAbd.ad}" için örnek fakülte verisi yüklenecek. Devam edilsin mi?`)) return;
    setSampleBusy(true);
    try {
      await ornekVeriYukle(store, selectedAbd.id, user?.email);
      onToast(`"${selectedAbd.ad}" için örnek veri yüklendi.`);
    } catch (e) {
      onToast(`Hata: ${e.message}`, 'error');
    } finally {
      setSampleBusy(false);
    }
  };

  return (
    <>
      <header className="bg-lacivert text-white sticky top-0 z-40 shadow-lg">
        <div className="px-4 sm:px-6 py-3 flex items-center gap-4 flex-wrap">
          <button onClick={() => setView('dashboard')} className="flex items-center gap-3 text-left">
            <Logo size={46} />
            <div>
              <div className="text-[10px] sm:text-xs tracking-[0.2em] text-white/75 font-semibold">
                T.C. FIRAT ÜNİVERSİTESİ
              </div>
              <div className="text-sm sm:text-base font-extrabold leading-tight">
                Sağlık Bilimleri Fakültesi
              </div>
              <div className="text-[11px] text-white/80 leading-tight">
                Akademik Kalite ve Otomasyon Portalı
              </div>
            </div>
          </button>

          <div className="flex-1" />

          {/* ABD Seçici */}
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <select
                value={abdId || ''}
                onChange={(e) => setAbdId(e.target.value)}
                className="appearance-none bg-white/10 border border-white/20 rounded-lg pl-3 pr-8 py-2 text-sm font-semibold text-white max-w-[280px] truncate focus:outline-none focus:ring-2 focus:ring-turkuaz"
              >
                {abds.map((a) => (
                  <option key={a.id} value={a.id} className="text-lacivert">
                    {a.ad}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-white/70" />
            </div>
            <button
              onClick={() => setAbdModal(true)}
              title="ABD Ekle / Düzenle"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15"
            >
              <Plus size={16} />
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setView('dashboard')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 border border-white/15"
            >
              <LayoutDashboard size={14} /> Fakülte Genel Özet Panosu
            </button>
            <button
              onClick={ornekYukle}
              disabled={sampleBusy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 border border-white/15 disabled:opacity-50"
            >
              <Database size={14} /> {sampleBusy ? 'Yükleniyor…' : 'Örnek Fakülte Verisi Yükle'}
            </button>
            <button
              onClick={() => setIeModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 border border-white/15"
            >
              <Download size={14} /> Sheets/JSON İçe-Dışa Aktar
            </button>
            <VaultStatusButton />
            <button
              onClick={() => setYardimAcik(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 border border-white/15"
            >
              <HelpCircle size={14} /> Nasıl Yapılır?
            </button>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-bordo text-white hover:bg-bordoDark border border-white/10"
            >
              <LogOut size={14} /> Güvenli Çıkış
            </button>
            <YardimModal open={yardimAcik} onClose={() => setYardimAcik(false)} baslangic="baslangic" />
          </div>
        </div>

        {/* Modül gezinme çubuğu */}
        <nav className="bg-lacivertLight/60 border-t border-white/10">
          <div className="px-4 sm:px-6 flex gap-1 overflow-x-auto">
            {[
              { id: 'olcme', label: '1 · Ölçme ve Değerlendirme', icon: FileSpreadsheet },
              { id: 'lab', label: '2 · Lab & Saha Talep', icon: FolderKanban },
              { id: 'danismanlik', label: '3 · Akademik Danışmanlık', icon: LayoutDashboard },
              { id: 'pdk', label: '4 · PDK Otomasyonu', icon: LayoutDashboard },
              { id: 'staj', label: '5 · Staj Otomasyonu', icon: LayoutDashboard },
              { id: 'plan', label: '6 · Plan & Ders Dökümanları', icon: FolderKanban },
            ].map((m) => (
              <ModuleNavButton key={m.id} id={m.id} label={m.label} />
            ))}
          </div>
        </nav>
      </header>

      <ABDYonetimModal open={abdModal} onClose={() => setAbdModal(false)} onToast={onToast} />
      <IceDisaModal open={ieModal} onClose={() => setIeModal(false)} onToast={onToast} />
    </>
  );
}

function ModuleNavButton({ id, label }) {
  const { view, setView } = useApp();
  const active = view === id;
  return (
    <button
      onClick={() => setView(id)}
      className={`px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
        active
          ? 'border-turkuaz text-white bg-white/10'
          : 'border-transparent text-white/70 hover:text-white hover:bg-white/5'
      }`}
    >
      {label}
    </button>
  );
}
