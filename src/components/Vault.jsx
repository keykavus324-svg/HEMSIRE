import React, { useState } from 'react';
import { Lock, Unlock, KeyRound, ShieldCheck } from 'lucide-react';
import { Modal, Button, Field, Input, Card } from './ui';
import { useApp } from '../context/AppContext';

/** Oturum başlarken Kasa Şifresi (PIN) belirleme — PIN yalnızca RAM'de tutulur. */
export function VaultSetup() {
  const { setPin, vaultPin } = useApp();
  const [pin, setPinVal] = useState('');
  const [pin2, setPin2] = useState('');
  const [err, setErr] = useState('');
  if (vaultPin) return null;

  const save = () => {
    if (pin.length < 4) {
      setErr('PIN en az 4 haneli olmalıdır.');
      return;
    }
    if (pin !== pin2) {
      setErr('PIN değerleri eşleşmiyor.');
      return;
    }
    setPin(pin);
  };

  return (
    <Modal open title="Kasa Şifresi (PIN) Belirleyin" onClose={() => {}}>
      <div className="flex items-start gap-3 bg-teal-50 border border-teal-200 rounded-xl p-4 mb-5">
        <ShieldCheck className="text-turkuaz shrink-0 mt-0.5" size={22} />
        <p className="text-sm text-teal-900">
          <b>Sıfır-Bilgi Güvenlik:</b> Sınav soruları ve PDK gizli görüşme notları bu PIN ile tarayıcınızda
          <b> AES-256-GCM</b> ile şifrelenir. PIN veritabanına <b>asla yazılmaz</b>, yalnızca oturumunuzun belleğinde
          tutulur; 15 dakika hareketsizlikte otomatik kilitlenir. Unutulan PIN ile şifreli kayıtlar kimse tarafından
          okunamaz.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Kasa PIN (en az 4 hane)">
          <Input
            type="password"
            inputMode="numeric"
            value={pin}
            maxLength={12}
            onChange={(e) => { setPinVal(e.target.value.replace(/\D/g, '')); setErr(''); }}
            placeholder="••••"
          />
        </Field>
        <Field label="PIN Tekrar">
          <Input
            type="password"
            inputMode="numeric"
            value={pin2}
            maxLength={12}
            onChange={(e) => { setPin2(e.target.value.replace(/\D/g, '')); setErr(''); }}
            placeholder="••••"
          />
        </Field>
      </div>
      {err && <p className="text-sm text-red-600 mt-3">{err}</p>}
      <Button onClick={save} size="lg" variant="turkuaz" className="w-full mt-5">
        <KeyRound size={18} /> Kasayı Etkinleştir
      </Button>
    </Modal>
  );
}

/** Oturum kilitliyken gösterilen ekran — PIN ile tekrar aç. */
export function VaultLockOverlay() {
  const { locked, unlock, vaultPin, logout } = useApp();
  const [pin, setPinVal] = useState('');
  const [err, setErr] = useState('');
  if (!locked) return null;

  const open = () => {
    if (pin === vaultPin) {
      unlock(pin);
    } else {
      setErr('PIN hatalı. Tekrar deneyin.');
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-lacivert/95 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-bordo/10 text-bordo flex items-center justify-center mx-auto mb-4">
          <Lock size={30} />
        </div>
        <h2 className="text-xl font-extrabold text-lacivert">Oturum Kilitlendi</h2>
        <p className="text-sm text-slate-500 mt-2 mb-6">
          15 dakikalık hareketsizlik nedeniyle kasa güvenlik amacıyla kilitlendi. Devam etmek için kasa PIN'inizi girin.
        </p>
        <Field label="Kasa PIN">
          <Input
            type="password"
            inputMode="numeric"
            value={pin}
            maxLength={12}
            onChange={(e) => { setPinVal(e.target.value.replace(/\D/g, '')); setErr(''); }}
            onKeyDown={(e) => e.key === 'Enter' && open()}
            placeholder="••••"
            className="text-center tracking-[0.4em]"
          />
        </Field>
        {err && <p className="text-sm text-red-600 mt-3">{err}</p>}
        <Button onClick={open} size="lg" variant="turkuaz" className="w-full mt-5">
          <Unlock size={18} /> Kilidi Aç
        </Button>
        <Button onClick={logout} variant="ghost" className="w-full mt-2">
          Güvenli Çıkış Yap
        </Button>
      </div>
    </div>
  );
}

/** Üst araç çubuğundaki kasa durumu düğmesi. */
export function VaultStatusButton() {
  const { vaultPin, lockNow, setPin } = useApp();
  const [open, setOpen] = useState(false);
  const [pin, setPinVal] = useState('');
  const [err, setErr] = useState('');

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Kasa (Şifreleme) Durumu"
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 border border-white/15"
      >
        {vaultPin ? <Unlock size={14} className="text-emerald-300" /> : <Lock size={14} className="text-amber-300" />}
        Kasa {vaultPin ? 'Açık' : 'Kapalı'}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Kasa (Sıfır-Bilgi Şifreleme) Yönetimi">
        <div className="space-y-4">
          <div className={`rounded-xl p-4 text-sm border ${vaultPin ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            {vaultPin
              ? 'Kasa açık — şifreleme anahtarı bellekte tutuluyor. Gizli notları okuyabilir ve yeni şifreli kayıtlar oluşturabilirsiniz.'
              : 'Kasa kapalı. Şifreli (gizli) notları görmek için PIN belirleyin.'}
          </div>
          {!vaultPin && (
            <>
              <Field label="Yeni Kasa PIN Belirle (en az 4 hane)">
                <Input type="password" inputMode="numeric" value={pin} maxLength={12}
                  onChange={(e) => { setPinVal(e.target.value.replace(/\D/g, '')); setErr(''); }} />
              </Field>
              {err && <p className="text-sm text-red-600">{err}</p>}
              <Button variant="turkuaz" onClick={() => {
                if (pin.length < 4) { setErr('PIN en az 4 haneli olmalıdır.'); return; }
                setPin(pin); setOpen(false); setPinVal('');
              }}>
                <KeyRound size={16} /> Kasayı Aç
              </Button>
            </>
          )}
          {vaultPin && (
            <Button variant="bordo" onClick={() => { lockNow(); setOpen(false); }}>
              <Lock size={16} /> Kasayı Hemen Kilitle
            </Button>
          )}
          <p className="text-xs text-slate-400">
            Not: PIN yalnızca bu oturumun belleğinde tutulur; sayfayı yenilediğinizde kasayı yeniden açmanız gerekir.
            Şifreli kayıtlar doğru PIN ile her oturumda açılabilir.
          </p>
        </div>
      </Modal>
    </>
  );
}
