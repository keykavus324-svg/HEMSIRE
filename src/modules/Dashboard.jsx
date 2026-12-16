import React, { useEffect, useState } from 'react';
import {
  Layers, FlaskConical, HeartHandshake, GraduationCap, Briefcase, FolderKanban,
  ClipboardCheck, TrendingUp, Activity, ClipboardList, Users, CalendarRange,
  HelpCircle,
} from 'lucide-react';
import { Card, StatCard, Badge, Table, EmptyState, Button } from '../components/ui';
import { useApp } from '../context/AppContext';
import { store } from '../lib/store';
import { TALEP_DURUMLARI } from '../lib/constants';
import { YardimModal } from '../components/Yardim';

const HIZLI_ISLEMLER = [
  { view: 'olcme', ikon: ClipboardList, baslik: 'Sınav Ekle & Analiz Et', aciklama: 'Sınav kaydı, belirtke tablosu, optik okuyucu ile madde analizi' },
  { view: 'lab', ikon: FlaskConical, baslik: 'Eksiklik / Talep Gir', aciklama: 'Lab ve saha eksiklikleri, kurul takibi, tutanak çıktısı' },
  { view: 'danismanlik', ikon: Users, baslik: 'Öğrenci Görüşmesi', aciklama: 'Danışmanlık tutanakları ve dönem sonu raporu' },
  { view: 'pdk', ikon: HeartHandshake, baslik: 'PDK Başvurusu', aciklama: 'Başvuru, randevu, görüşme notu ve yönlendirme işlemleri' },
  { view: 'staj', ikon: Briefcase, baslik: 'Staj Takibi', aciklama: 'Staj programı, devam çizelgesi, klinik değerlendirme' },
  { view: 'plan', ikon: CalendarRange, baslik: 'Plan & Ders Dökümanları', aciklama: 'Stratejik plan takvimi ve ders belgeleri arşivi' },
];

export default function Dashboard({ onToast }) {
  const { abds, setView, setAbdId } = useApp();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [yardimAcik, setYardimAcik] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [sinavlar, analizler, talepler, beceriler, dOgr, dGor, pdkOgr, pdkBas, pdkRnd, pdkNot, pdkYon, staj, plan, dok] =
          await Promise.all([
            store.list('olcme_sinavlar', { orderBy: null }),
            store.list('olcme_analizler', { orderBy: null }),
            store.list('lab_talepleri', { orderBy: null }),
            store.list('lab_beceriler', { orderBy: null }),
            store.list('danismanlik_ogrenciler', { orderBy: null }),
            store.list('danismanlik_gorusmeler', { orderBy: null }),
            store.list('pdk_ogrenciler', { orderBy: null }),
            store.list('pdk_basvurular', { orderBy: null }),
            store.list('pdk_randevular', { orderBy: null }),
            store.list('pdk_gorusme_notlari', { orderBy: null }),
            store.list('pdk_yonlendirmeler', { orderBy: null }),
            store.list('staj_programlari', { orderBy: null }),
            store.list('plan_faaliyetler', { orderBy: null }),
            store.list('ders_dokumanlari', { orderBy: null }),
          ]);
        if (cancelled) return;
        const perAbd = abds.map((a) => {
          const f = (rows) => rows.filter((r) => r.abd_id === a.id);
          const t = f(talepler);
          const p = f(plan);
          return {
            ad: a.ad,
            id: a.id,
            sinav: f(sinavlar).length + f(analizler).length,
            talep: t.length,
            talepAcik: t.filter((x) => x.durum !== 'Giderildi').length,
            danismanlik: f(dGor).length,
            ogrenci: f(dOgr).length,
            staj: f(staj).length,
            plan: p.length,
            planBiten: p.filter((x) => x.durum === 'Tamamlandı').length,
            dokuman: f(dok).length,
          };
        });
        setStats({
          perAbd,
          genel: {
            sinav: sinavlar.length + analizler.length,
            talep: talepler.length,
            talepAcik: talepler.filter((x) => x.durum !== 'Giderildi').length,
            dOgr: dOgr.length,
            dGor: dGor.length,
            pdkOgr: pdkOgr.length,
            pdkBas: pdkBas.length,
            pdkRnd: pdkRnd.length,
            pdkNot: pdkNot.length,
            pdkYon: pdkYon.length,
            staj: staj.length,
            plan: plan.length,
            planBiten: plan.filter((x) => x.durum === 'Tamamlandı').length,
            dok: dok.length,
            beceri: beceriler.length,
          },
          sonTalepler: [...talepler].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 6),
          sonBasvurular: [...pdkBas].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 6),
        });
      } catch (e) {
        onToast?.(`Özet verisi alınamadı: ${e.message}`, 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [abds]);

  if (loading) return <EmptyState icon={Activity} text="Fakülte özeti yükleniyor…" />;
  if (!stats) return <EmptyState text="Veri yok." />;

  const g = stats.genel;
  const durumRenk = (d) => (d === 'Giderildi' ? 'green' : d === 'Beklemede' ? 'yellow' : d === 'İnceleniyor' ? 'blue' : 'teal');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-lacivert">Fakülte Genel Özet Panosu</h1>
          <p className="text-sm text-slate-500">
            Tüm anabilim dallarının akademik kalite süreçlerinin bütünsel görünümü (ABD izolasyonu korunarak toplulaştırılmış).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setYardimAcik(true)}>
            <HelpCircle size={15} /> Nasıl yapılır?
          </Button>
          <Badge color="bordo">2026-2027 Akademik Yılı</Badge>
        </div>
      </div>

      <Card title="Ne Yapmak İstersiniz?" subtitle="İşleminize tıklayın, ilgili ekrana yönlendirilelim — teknik bilgi gerekmez.">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {HIZLI_ISLEMLER.map((h) => {
            const Ikon = h.ikon;
            return (
              <button
                key={h.view}
                onClick={() => setView(h.view)}
                className="group flex items-start gap-3 rounded-xl border border-kirik-200 bg-white p-4 text-left transition hover:border-turkuaz hover:shadow-md"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-turkuaz/10 text-turkuaz group-hover:bg-turkuaz group-hover:text-white">
                  <Ikon size={21} />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-lacivert">{h.baslik}</div>
                  <div className="text-xs leading-relaxed text-kirik-500">{h.aciklama}</div>
                </div>
              </button>
            );
          })}
        </div>
      </Card>
      <YardimModal open={yardimAcik} onClose={() => setYardimAcik(false)} baslangic="baslangic" />

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
        <StatCard icon={ClipboardCheck} label="Ölçme Kaydı (Sınav + Analiz)" value={g.sinav} color="text-lacivert" />
        <StatCard icon={FlaskConical} label="Lab/Saha Talebi" value={g.talep} sub={`${g.talepAcik} açık`} color="text-bordo" />
        <StatCard icon={GraduationCap} label="Danışmanlık Görüşmesi" value={g.dGor} sub={`${g.dOgr} öğrenci`} color="text-turkuaz" />
        <StatCard icon={HeartHandshake} label="PDK Başvurusu" value={g.pdkBas} sub={`${g.pdkRnd} randevu · ${g.pdkNot} not`} color="text-pink-600" />
        <StatCard icon={Briefcase} label="Staj Programı" value={g.staj} color="text-amber-600" />
        <StatCard icon={FolderKanban} label="Ders Dökümanı" value={g.dok} sub={`${g.planBiten}/${g.plan} plan tamam`} color="text-emerald-600" />
      </div>

      <Card title="Anabilim Dalları Bazında Dağılım" subtitle="Bir ABD'ye tıklayarak o ABD'nin panosuna geçebilirsiniz.">
        <Table
          head={['Anabilim Dalı', 'Ölçme', 'Talep (Açık/Toplam)', 'Danışmanlık', 'Staj', 'Plan (Tamam)', 'Döküman', '']}
          rows={stats.perAbd.map((p) => [
            p.ad,
            p.sinav,
            `${p.talepAcik} / ${p.talep}`,
            p.danismanlik,
            p.staj,
            `${p.planBiten} / ${p.plan}`,
            p.dokuman,
            <button
              key={p.id}
              className="text-turkuaz text-xs font-semibold hover:underline"
              onClick={() => {
                setAbdId(p.id);
                setView('olcme');
              }}
            >
              Aç →
            </button>,
          ])}
        />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Son Lab/Saha Talepleri" subtitle="Fakülte genelindeki en güncel eksiklik bildirimleri">
          <Table
            head={['Talep ID', 'Türü', 'Aciliyet', 'Durum']}
            rows={stats.sonTalepler.map((t) => [
              t.talep_id,
              t.talep_turu,
              t.aciliyet,
              <Badge key={t.talep_id} color={durumRenk(t.durum)}>{t.durum}</Badge>,
            ])}
            emptyText="Henüz talep yok."
          />
        </Card>
        <Card title="Son PDK Başvuruları" subtitle="Psikolojik Danışmanlık Komisyonuna gelen başvurular">
          <Table
            head={['Başvuru ID', 'Neden', 'Tercih', 'Durum']}
            rows={stats.sonBasvurular.map((b) => [
              b.basvuru_id,
              b.basvuru_neden,
              b.tercih,
              <Badge key={b.basvuru_id} color="teal">{b.durum}</Badge>,
            ])}
            emptyText="Henüz başvuru yok."
          />
        </Card>
      </div>
    </div>
  );
}
