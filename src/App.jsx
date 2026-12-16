import React, { useState, useCallback, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Login from './components/Login';
import Header from './components/Header';
import { VaultSetup, VaultLockOverlay } from './components/Vault';
import { Toast } from './components/ui';
import { HosgeldinModal } from './components/Yardim';
import Dashboard from './modules/Dashboard';
import OlcmeModule from './modules/OlcmeModule';
import LabModule from './modules/LabModule';
import DanismanlikModule from './modules/DanismanlikModule';
import PdkModule from './modules/PdkModule';
import StajModule from './modules/StajModule';
import PlanModule from './modules/PlanModule';

export function Shell() {
  const { user, view, selectedAbd } = useApp();
  const [toast, setToast] = useState(null);
  const [hosgeldin, setHosgeldin] = useState(false);

  const onToast = useCallback((msg, type = 'ok') => setToast({ msg, type }), []);

  useEffect(() => {
    if (user && !localStorage.getItem('firat_hosgeldin')) setHosgeldin(true);
  }, [user]);

  if (!user) return <Login />;

  return (
    <div className="min-h-screen bg-kirik">
      <VaultSetup />
      <VaultLockOverlay />
      <HosgeldinModal
        open={hosgeldin}
        onClose={() => {
          localStorage.setItem('firat_hosgeldin', '1');
          setHosgeldin(false);
        }}
      />
      <Header onToast={onToast} />
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
        {view === 'dashboard' && <Dashboard onToast={onToast} />}
        {view === 'olcme' && <OlcmeModule onToast={onToast} />}
        {view === 'lab' && <LabModule onToast={onToast} />}
        {view === 'danismanlik' && <DanismanlikModule onToast={onToast} />}
        {view === 'pdk' && <PdkModule onToast={onToast} />}
        {view === 'staj' && <StajModule onToast={onToast} />}
        {view === 'plan' && <PlanModule onToast={onToast} />}
      </main>
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1400px] mx-auto px-6 py-5 text-xs text-slate-400 flex items-center justify-between flex-wrap gap-2">
          <span>
            T.C. Fırat Üniversitesi · Sağlık Bilimleri Fakültesi — Akademik Kalite ve Otomasyon Portalı
          </span>
          <span>
            Seçili ABD: <b className="text-slate-600">{selectedAbd?.ad || '-'}</b> · Tüm kayıtlar ABD bazlı izole edilir.
          </span>
        </div>
      </footer>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
