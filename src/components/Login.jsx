import React, { useState } from 'react';
import { GraduationCap, Mail, KeyRound, UserRound, FlaskConical, HeartHandshake, ShieldCheck, ArrowRight } from 'lucide-react';
import Logo from './Logo';
import { Card, Button, Field, Input, Select, Textarea, Badge } from './ui';
import { useApp } from '../context/AppContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { KURUM, PDK_NEDENLERI, UYGULAMA_YERLERI, TALEP_TURLERI, ACILIYETLER, fmtTarih } from '../lib/constants';
import { randomId } from '../lib/crypto';

const isFiratMail = (m) => /^[^\s@]+@firat\.edu\.tr$/i.test((m || '').trim());

function AkademisyenGiris() {
  const { setUser } = useApp();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('email'); // email | link
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const sendCode = async () => {
    setMsg(null);
    if (!isFiratMail(email)) {
      setMsg({ type: 'error', text: 'Yalnızca @firat.edu.tr uzantılı kurumsal e-posta adresleri kabul edilir.' });
      return;
    }
    setBusy(true);
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: true, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setMsg({
          type: 'ok',
          text: `Giriş linki ${email.trim()} adresine gönderildi. E-postanızdaki "Log In" (Giriş Yap) LİNKİNE tıkladığınızda oturumunuz otomatik açılacaktır.`,
        });
        setStep('link');
      } else {
        setMsg({ type: 'warn', text: 'Supabase yapılandırılmamış — yerel demo modunda herhangi bir değerle giriş yapabilirsiniz.' });
        setStep('link');
      }
    } catch (e) {
      setMsg({ type: 'error', text: `E-posta gönderilemedi: ${e.message}` });
    } finally {
      setBusy(false);
    }
  };

  // E-postadaki GİRİŞ LİNKİNİ ya da doğrulama kodunu kabul eder
  const verify = async () => {
    setMsg(null);
    const v = code.trim();
    if (!v) {
      setMsg({ type: 'error', text: 'E-postadaki giriş linkini veya doğrulama kodunu girin.' });
      return;
    }

    // 1) Yapıştırılan şey bir URL ise: linke git → GoTrue doğrular ve siteye token'larla döner
    const urlMatch = v.match(/https?:\/\/[^\s]+/);
    if (urlMatch) {
      setBusy(true);
      setMsg({ type: 'ok', text: 'Giriş linki doğrulanıyor…' });
      window.location.assign(urlMatch[0]);
      return;
    }

    // 2) Uzun token (linkteki token= değeri) ise: token_hash ile doğrula
    if (/^[0-9a-fA-F]{32,}$/.test(v)) {
      setBusy(true);
      try {
        const { data, error } = await supabase.auth.verifyOtp({ token_hash: v, type: 'magiclink' });
        if (error) throw error;
        if (data?.user) setUser({ email: data.user.email || email.trim() });
      } catch (e) {
        setMsg({ type: 'error', text: `Doğrulama başarısız: ${e.message}. En garantili yol: e-postadaki bağlantıya tıklamak.` });
      } finally {
        setBusy(false);
      }
      return;
    }

    // 3) Kısa sayısal/kod ise: standart OTP doğrulaması
    if (/^[0-9A-Za-z]{6,10}$/.test(v)) {
      setBusy(true);
      try {
        const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: v, type: 'email' });
        if (error) throw error;
        if (data?.user) setUser({ email: data.user.email || email.trim() });
      } catch (e) {
        setMsg({ type: 'error', text: `Kod doğrulanamadı: ${e.message}. E-postadaki GİRİŞ LİNKİNE tıklamayı deneyin.` });
      } finally {
        setBusy(false);
      }
      return;
    }

    setMsg({ type: 'error', text: 'Tanımsız giriş değeri. E-postadaki bağlantıya tıklayın veya linkin tamamını buraya yapıştırın.' });
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3 text-lacivert">
        <ShieldCheck size={20} className="text-turkuaz" />
        <p className="text-sm text-slate-600">
          Güvenli giriş: kurumsal e-posta adresinize gönderilen <b>giriş bağlantısına (link) tıklayarak</b> oturum açın.
        </p>
      </div>

      <div className="mb-4 rounded-xl border border-turkuaz/30 bg-turkuaz/5 p-3 text-sm text-lacivert">
        <div className="font-semibold mb-1.5">Üç Adımda Giriş</div>
        <ol className="space-y-1 text-xs leading-relaxed">
          <li><b>1.</b> E-posta adresinizi yazın ve <b>"Giriş Linki Gönder"</b> düğmesine basın.</li>
          <li><b>2.</b> E-postanıza gelen mesajı açın (gelmediyse <b>Gereksiz / Spam</b> klasörüne bakın).</li>
          <li><b>3.</b> Mesajdaki <b>"Log In / Giriş Yap"</b> bağlantısına tıklayın — portal otomatik açılacak.</li>
        </ol>
      </div>

      {msg && (
        <div
          className={`mb-4 rounded-lg px-4 py-2.5 text-sm ${
            msg.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : msg.type === 'warn'
              ? 'bg-amber-50 text-amber-800 border border-amber-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="space-y-4">
        <Field label="Kurumsal E-posta (@firat.edu.tr)">
          <div className="relative">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              type="email"
              placeholder="ad.soyad@firat.edu.tr"
              value={email}
              disabled={step === 'link'}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-9"
            />
          </div>
        </Field>

        {step === 'link' && (
          <>
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
              <div className="flex items-start gap-2">
                <Mail size={18} className="text-turkuaz mt-0.5 shrink-0" />
                <div className="text-sm text-teal-900">
                  <b>E-postanızı kontrol edin.</b> Mesajdaki <b>"Log In" / "Giriş Yap" bağlantısına tıklayın</b> —
                  oturumunuz otomatik olarak açılacaktır. (Gelen kutusunda yoksa <b>gereksiz/spam</b> klasörüne bakın.)
                </div>
              </div>
              <div className="flex gap-2 mt-3 flex-wrap">
                <a
                  href="https://mail.google.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-teal-300 text-teal-800 hover:bg-teal-100"
                >
                  <Mail size={13} /> E-postamı Aç (Gmail)
                </a>
                <a
                  href="https://outlook.office.com/mail"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-teal-300 text-teal-800 hover:bg-teal-100"
                >
                  <Mail size={13} /> E-postamı Aç (Outlook / Kurumsal)
                </a>
              </div>
            </div>

            <Field
              label="Alternatif: Giriş linkini buraya yapıştırın"
              hint="Linke tıklamak yerine e-postadaki bağlantının tamamını kopyalayıp buraya yapıştırıp 'Giriş Yap'a basabilirsiniz. E-posta şablonunda kod da görünüyorsa doğrudan kodu girmeniz yeterlidir."
            >
              <div className="relative">
                <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  value={code}
                  placeholder="https://… / veya doğrulama kodu"
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && verify()}
                  className="pl-9"
                />
              </div>
            </Field>

            <div className="flex gap-2">
              <Button onClick={verify} disabled={busy} size="lg" variant="turkuaz" className="flex-1">
                <ShieldCheck size={18} /> {busy ? 'Doğrulanıyor…' : 'Giriş Yap'}
              </Button>
              <Button onClick={() => { setStep('email'); setCode(''); setMsg(null); }} variant="outline" size="lg">
                Farklı E-posta
              </Button>
            </div>
          </>
        )}

        {step === 'email' && (
          <Button onClick={sendCode} disabled={busy} size="lg" className="w-full">
            <ArrowRight size={18} /> {busy ? 'Gönderiliyor…' : 'Giriş Linki Gönder'}
          </Button>
        )}

        <p className="text-xs text-slate-400">
          Supabase veritabanı ve Auth seviyesinde <code className="bg-slate-100 px-1 rounded">@firat.edu.tr</code> domain kısıtı
          aktiftir; farklı uzantılı adreslerle hesap oluşturulamaz.
        </p>
      </div>
    </div>
  );
}

function PdkBasvuruFormu({ onDone }) {
  const { abds, store } = useApp();
  const [f, setF] = useState({
    okul_no: '', ad_soyad: '', email: '', telefon: '', sinif: '1. Sınıf',
    basvuru_neden: PDK_NEDENLERI[0], detay: '', tercih: 'Yüz Yüze',
    acil_yakin: '', acil_tel: '', onam: false,
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async () => {
    if (!f.okul_no.trim() || !f.ad_soyad.trim()) {
      alert('Okul numarası ve ad soyad zorunludur.');
      return;
    }
    if (!f.onam) {
      alert('Devam etmek için aydınlatılmış onam metnini onaylamanız gerekmektedir.');
      return;
    }
    setBusy(true);
    try {
      const kayit = {
        basvuru_id: randomId('BSV'),
        okul_no: f.okul_no.trim(),
        basvuru_neden: f.basvuru_neden,
        detay: f.detay,
        tercih: f.tercih,
        acil_yakin: f.acil_yakin,
        acil_tel: f.acil_tel,
        durum: 'Yeni Başvuru',
        tarih: fmtTarih(),
      };
      await store.insert('pdk_basvurular', kayit);
      onDone(`PDK başvurunuz alındı. Başvuru Numaranız: ${kayit.basvuru_id} — Komisyon en kısa sürede sizinle iletişime geçecektir.`);
    } catch (e) {
      alert(`Başvuru kaydedilemedi: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Okul Numarası *"><Input value={f.okul_no} onChange={set('okul_no')} placeholder="250585001" /></Field>
        <Field label="Ad Soyad *"><Input value={f.ad_soyad} onChange={set('ad_soyad')} placeholder="Ad Soyad" /></Field>
        <Field label="E-posta"><Input type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Telefon"><Input value={f.telefon} onChange={set('telefon')} placeholder="05xxxxxxxxx" /></Field>
        <Field label="Sınıf">
          <Select value={f.sinif} onChange={set('sinif')}>
            {['1. Sınıf', '2. Sınıf', '3. Sınıf', '4. Sınıf'].map((s) => <option key={s}>{s}</option>)}
          </Select>
        </Field>
        <Field label="Tercih">
          <Select value={f.tercih} onChange={set('tercih')}>
            <option>Yüz Yüze</option>
            <option>Çevrimiçi</option>
          </Select>
        </Field>
      </div>
      <Field label="Başvuru Nedeni">
        <Select value={f.basvuru_neden} onChange={set('basvuru_neden')}>
          {PDK_NEDENLERI.map((n) => <option key={n}>{n}</option>)}
        </Select>
      </Field>
      <Field label="Detay (isteğe bağlı)">
        <Textarea rows={3} value={f.detay} onChange={set('detay')} placeholder="Konuyla ilgili paylaşmak istediğiniz notlar…" />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Acil Durumda Aranacak Yakın"><Input value={f.acil_yakin} onChange={set('acil_yakin')} /></Field>
        <Field label="Acil Durum Telefonu"><Input value={f.acil_tel} onChange={set('acil_tel')} /></Field>
      </div>
      <label className="flex items-start gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg p-3">
        <input type="checkbox" checked={f.onam} onChange={set('onam')} className="mt-0.5" />
        <span>
          <b>Aydınlatılmış Onam:</b> Başvuru bilgilerimin Psikolojik Danışmanlık Komisyonu tarafından gizlilik esasına uygun
          olarak değerlendirilmesini, görüşmelerin yalnızca yetkili komisyon üyeleri tarafından görülmesini kabul ediyorum.
        </span>
      </label>
      <Button onClick={submit} disabled={busy} variant="turkuaz" size="lg" className="w-full">
        <HeartHandshake size={18} /> {busy ? 'Gönderiliyor…' : 'PDK Randevu Başvurusu Gönder'}
      </Button>
    </div>
  );
}

function LabTalepFormu({ onDone }) {
  const { abds, store } = useApp();
  const [f, setF] = useState({
    abd_id: '', uygulama_yeri: UYGULAMA_YERLERI[0], talep_turu: TALEP_TURLERI[0],
    aciliyet: ACILIYETLER[1], aciklama: '', talep_eden: '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    if (!f.abd_id || !f.aciklama.trim() || !f.talep_eden.trim()) {
      alert('Anabilim dalı, açıklama ve talep eden bilgileri zorunludur.');
      return;
    }
    setBusy(true);
    try {
      const kayit = {
        talep_id: randomId('TLP'),
        abd_id: f.abd_id,
        uygulama_yeri: f.uygulama_yeri,
        talep_turu: f.talep_turu,
        aciliyet: f.aciliyet,
        aciklama: f.aciklama.trim(),
        talep_eden: f.talep_eden.trim(),
        tarih: fmtTarih(),
        durum: 'Beklemede',
        islem_aciklamasi: '',
      };
      await store.insert('lab_talepleri', kayit);
      onDone(`Eksiklik bildiriminiz kaydedildi. Talep Numaranız: ${kayit.talep_id} — Komisyon takip panosundan durumu izleyebilirsiniz.`);
    } catch (e) {
      alert(`Bildirim kaydedilemedi: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Anabilim Dalı (ABD) *">
          <Select value={f.abd_id} onChange={set('abd_id')}>
            <option value="">— Seçiniz —</option>
            {abds.map((a) => <option key={a.id} value={a.id}>{a.ad}</option>)}
          </Select>
        </Field>
        <Field label="Uygulama Yeri / Lab Adı">
          <Select value={f.uygulama_yeri} onChange={set('uygulama_yeri')}>
            {UYGULAMA_YERLERI.map((y) => <option key={y}>{y}</option>)}
          </Select>
        </Field>
        <Field label="Talep Türü">
          <Select value={f.talep_turu} onChange={set('talep_turu')}>
            {TALEP_TURLERI.map((t) => <option key={t}>{t}</option>)}
          </Select>
        </Field>
        <Field label="Aciliyet">
          <Select value={f.aciliyet} onChange={set('aciliyet')}>
            {ACILIYETLER.map((a) => <option key={a}>{a}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Açıklama (Eksiklik/Talep Detayı) *">
        <Textarea rows={4} value={f.aciklama} onChange={set('aciklama')} placeholder="Eksikliğin veya talebin ayrıntılı açıklaması…" />
      </Field>
      <Field label="Talep Eden *">
        <Input value={f.talep_eden} onChange={set('talep_eden')} placeholder="Ad Soyad / Unvan" />
      </Field>
      <Button onClick={submit} disabled={busy} variant="bordo" size="lg" className="w-full">
        <FlaskConical size={18} /> {busy ? 'Gönderiliyor…' : 'Eksiklik Bildirimi / Talep Oluştur'}
      </Button>
    </div>
  );
}

function OgrenciKapisi() {
  const [tab, setTab] = useState('pdk');
  const [done, setDone] = useState(null);
  if (done) {
    return (
      <div className="text-center py-6">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <ShieldCheck size={32} />
        </div>
        <h3 className="text-lg font-bold text-lacivert mb-2">İşleminiz Tamamlandı</h3>
        <p className="text-sm text-slate-600 max-w-md mx-auto">{done}</p>
        <Button className="mt-6" variant="outline" onClick={() => setDone(null)}>
          Yeni İşlem Yap
        </Button>
      </div>
    );
  }
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Badge color="teal">Öğrenci Kapısı</Badge>
        <p className="text-sm text-slate-600">
          Bu ekran yalnızca <b>PDK randevu başvurusu</b> ve <b>Lab/Saha eksiklik bildirimi</b> işlemlerini kapsar;
          akademisyen panellerine erişim yoktur.
        </p>
      </div>
      <div className="flex gap-2 mb-5">
        <Button variant={tab === 'pdk' ? 'turkuaz' : 'outline'} onClick={() => setTab('pdk')}>
          <HeartHandshake size={16} /> Psikolojik Danışmanlık (PDK) Başvurusu
        </Button>
        <Button variant={tab === 'lab' ? 'bordo' : 'outline'} onClick={() => setTab('lab')}>
          <FlaskConical size={16} /> Lab / Saha Eksiklik Bildirimi
        </Button>
      </div>
      {tab === 'pdk' ? <PdkBasvuruFormu onDone={setDone} /> : <LabTalepFormu onDone={setDone} />}
    </div>
  );
}

export default function Login() {
  const [tab, setTab] = useState('akademisyen');
  return (
    <div className="min-h-screen bg-kirik flex flex-col">
      <div className="bg-lacivert text-white">
        <div className="max-w-6xl mx-auto px-6 py-6 flex items-center gap-4">
          <Logo size={62} />
          <div>
            <div className="text-xs tracking-widest text-white/80 font-semibold">T.C. FIRAT ÜNİVERSİTESİ</div>
            <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">Sağlık Bilimleri Fakültesi</h1>
            <div className="text-sm text-white/85">{KURUM.portal}</div>
          </div>
        </div>
        <div className="h-1.5 bg-gradient-to-r from-bordo via-turkuaz to-bordo" />
      </div>

      <div className="flex-1 max-w-3xl w-full mx-auto px-6 py-8">
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setTab('akademisyen')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold border-2 transition-colors ${
              tab === 'akademisyen'
                ? 'border-lacivert bg-white text-lacivert shadow-card'
                : 'border-slate-200 bg-transparent text-slate-500 hover:border-slate-300'
            }`}
          >
            <GraduationCap size={18} /> Akademisyen / Komisyon Girişi
          </button>
          <button
            onClick={() => setTab('ogrenci')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold border-2 transition-colors ${
              tab === 'ogrenci'
                ? 'border-turkuaz bg-white text-turkuaz shadow-card'
                : 'border-slate-200 bg-transparent text-slate-500 hover:border-slate-300'
            }`}
          >
            <UserRound size={18} /> Öğrenci Başvuru / Talep Ekranı
          </button>
        </div>

        <Card>
          {tab === 'akademisyen' ? <AkademisyenGiris /> : <OgrenciKapisi />}
        </Card>

        <p className="text-center text-xs text-slate-400 mt-6">
          {KURUM.ust} · {KURUM.alt} — Bu portal yalnızca kurum içi akademik süreçler için geliştirilmiştir.
        </p>
      </div>
    </div>
  );
}
