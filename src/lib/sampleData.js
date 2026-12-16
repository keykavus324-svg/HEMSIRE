// "Örnek Fakülte Verisi Yükle" — seçili ABD için gerçekçi örnek kayıtlar üretir.
import { uuid, randomId } from './crypto';
import {
  TALEP_TURLERI,
  ACILIYETLER,
  TALEP_DURUMLARI,
  PDK_NEDENLERI,
  DANIŞMANLIK_KONULARI,
  fmtTarih,
  bugunISO,
} from './constants';

const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];

const OGRENCI_ADLARI = [
  'Elif Nur Yılmaz', 'Merve Kaya', 'Zeynep Şahin', 'Ahmet Demir', 'Fatma Çelik',
  'Mustafa Aydın', 'Hatice Öztürk', 'Emre Arslan', 'Ayşe Doğan', 'Ali Koç',
  'Selin Yıldız', 'Burak Tekin', 'Derya Polat', 'Onur Aslan', 'Gizem Korkmaz',
  'Kerem Güneş', 'Nursel Aksoy', 'Barış Erdem', 'Ceren Uysal', 'Hakan Bulut',
];

const DERSLER = [
  'Hemşirelik Esasları I', 'İç Hastalıkları Hemşireliği I', 'Cerrahi Hastalıkları Hemşireliği I',
  'Doğum ve Kadın Hastalıkları Hemşireliği', 'Çocuk Sağlığı ve Hastalıkları Hemşireliği',
  'Ruh Sağlığı ve Hastalıkları Hemşireliği', 'Halk Sağlığı Hemşireliği', 'Hemşirelikte Yönetim',
];

export function ornekOlcme(abdId, email) {
  const ders = rnd(DERSLER);
  return {
    id: uuid(),
    abd_id: abdId,
    ders_adi: ders,
    donem: '2026-2027 Güz',
    sinav_turu: 'Ara Sınav',
    pa: ['PA1: Alan bilgisini uygular', 'PA2: Kanıta dayalı karar verir', 'PA3: Etik kurallara uyar'],
    docler: ['DÖÇ1: Temel kavramları açıklar', 'DÖÇ2: Hasta bakımını planlar', 'DÖÇ3: Ekip çalışması yapar'],
    konular: [
      { ad: 'Temel Kavramlar', agirlik: 30 },
      { ad: 'Bakım Planlama', agirlik: 40 },
      { ad: 'Uygulama', agirlik: 30 },
    ],
    sorular: Array.from({ length: 10 }, (_, i) => ({
      no: i + 1,
      konu: ['Temel Kavramlar', 'Bakım Planlama', 'Uygulama'][i % 3],
      doc: `DÖÇ${(i % 3) + 1}`,
      puan: 10,
    })),
    belirtke: {},
    kanitlar: [true, true, false, true, false, true, false, false],
    imza_sorumlu: 'Doç. Dr. Örnek Öğretim Elemanı',
    imza_kontrol: 'Dr. Öğr. Üyesi Kontrol Eden',
    created_by: email || 'ornek@firat.edu.tr',
    created_at: new Date().toISOString(),
  };
}

export function ornekLab(abdId) {
  return {
    talep_id: randomId('TLP'),
    abd_id: abdId,
    uygulama_yeri: rnd(['Beceri Laboratuvarı', 'Simülasyon Labı', 'Klinik-Saha Uygulama Alanı']),
    talep_turu: rnd(TALEP_TURLERI),
    aciliyet: rnd(ACILIYETLER),
    aciklama: 'Örnek eksiklik bildirimi: uygulama alanında sarf malzeme ve cihaz eksikliği tespit edildi.',
    talep_eden: 'Örnek Öğretim Elemanı',
    tarih: fmtTarih(),
    durum: rnd(TALEP_DURUMLARI),
    islem_aciklamasi: '',
    created_at: new Date().toISOString(),
  };
}

export function ornekDanismanlik(abdId) {
  const sinif = 1 + Math.floor(Math.random() * 4);
  return {
    id: uuid(),
    abd_id: abdId,
    sinif,
    okul_no: String(20 + Math.floor(Math.random() * 9)) + String(Math.floor(1000000 + Math.random() * 8999999)),
    ad_soyad: rnd(OGRENCI_ADLARI),
    email: 'ornek.ogrenci@ogr.firat.edu.tr',
    danisman: 'Doç. Dr. Örnek Danışman',
    created_at: new Date().toISOString(),
  };
}

export function ornekGorusme(ogrenciId, abdId) {
  return {
    id: uuid(),
    ogrenci_id: ogrenciId,
    abd_id: abdId,
    tarih: fmtTarih(),
    konu: rnd(DANIŞMANLIK_KONULARI),
    kararlar: 'Ders programı ve akademik başarı değerlendirildi; takip görüşmesi planlandı.',
    imza_danisman: 'Doç. Dr. Örnek Danışman',
    imza_ogrenci: '',
    created_at: new Date().toISOString(),
  };
}

export function ornekPdkBasvuru() {
  return {
    basvuru_id: randomId('BSV'),
    okul_no: String(Math.floor(100000000 + Math.random() * 899999999)),
    basvuru_neden: rnd(PDK_NEDENLERI),
    detay: 'Örnek başvuru kaydı: sınav kaygısı ve kariyer planlama konusunda destek talebi.',
    tercih: rnd(['Yüz Yüze', 'Çevrimiçi']),
    acil_yakin: 'Örnek Yakın',
    acil_tel: '05000000000',
    durum: 'Yeni Başvuru',
    tarih: bugunISO(),
    created_at: new Date().toISOString(),
  };
}

export function ornekPlan(abdId) {
  return {
    id: uuid(),
    abd_id: abdId,
    akademik_yil: '2026-2027',
    faaliyet: 'Örnek faaliyet: Program değerlendirme toplantısı ve akreditasyon öz-değerlendirme çalışması.',
    sorumlu: 'Kalite Komisyonu',
    hedef_tarih: '2027-01-15',
    durum: rnd(['Planlandı', 'Devam Ediyor', 'Tamamlandı']),
    aciklama: '',
    created_at: new Date().toISOString(),
  };
}

export function ornekStaj(abdId) {
  return {
    id: uuid(),
    abd_id: abdId,
    kurum_adi: 'Fırat Üniversitesi Hastanesi',
    sorumlu_ogretim: 'Doç. Dr. Örnek Öğretim Elemanı',
    rehber_uzman: 'Uzm. Hemşire Örnek Rehber',
    baslangic: bugunISO(),
    bitis: '2027-01-30',
    gruplar: ['A Grubu', 'B Grubu'],
    ogrenciler: OGRENCI_ADLARI.slice(0, 8).map((ad, i) => ({
      okul_no: `2605850${10 + i}`,
      ad_soyad: ad,
      grup: i < 4 ? 'A Grubu' : 'B Grubu',
    })),
    devam: {},
    degerlendirme: {},
    created_at: new Date().toISOString(),
  };
}

/** Seçili ABD için tüm modüllere örnek veri yükler. */
export async function ornekVeriYukle(store, abdId, email) {
  for (let i = 0; i < 2; i++) {
    const sinav = ornekOlcme(abdId, email);
    await store.insert('olcme_sinavlar', sinav);
  }
  for (let i = 0; i < 3; i++) await store.insert('lab_talepleri', ornekLab(abdId));
  const ogrler = [];
  for (let i = 0; i < 6; i++) {
    const o = ornekDanismanlik(abdId);
    ogrler.push(o);
    await store.insert('danismanlik_ogrenciler', o);
    await store.insert('danismanlik_gorusmeler', ornekGorusme(o.id, abdId));
  }
  await store.insert('staj_programlari', ornekStaj(abdId));
  for (let i = 0; i < 3; i++) await store.insert('plan_faaliyetler', ornekPlan(abdId));
}
