// T.C. Fırat Üniversitesi SBF — Akademik Kalite Portalı Sabitleri

export const KURUM = {
  ust: 'T.C. FIRAT ÜNİVERSİTESİ REKTÖRLÜĞÜ',
  alt: 'Sağlık Bilimleri Fakültesi Dekanlığı',
  portal: 'Sağlık Bilimleri Fakültesi — Akademik Kalite ve Otomasyon Portalı',
};

export const RENK = {
  bordo: '#8B1D24',
  lacivert: '#162A45',
  turkuaz: '#0D9488',
  kirik: '#F8FAFC',
};

export const DEFAULT_ABDS = [
  'Hemşirelik Esasları ABD',
  'İç Hastalıkları Hemşireliği ABD',
  'Cerrahi Hastalıkları Hemşireliği ABD',
  'Doğum ve Kadın Hastalıkları Hemşireliği ABD',
  'Çocuk Sağlığı ve Hastalıkları Hemşireliği ABD',
  'Ruh Sağlığı ve Hastalıkları Hemşireliği ABD',
  'Halk Sağlığı Hemşireliği ABD',
  'Hemşirelikte Yönetim ABD',
];

export const UYGULAMA_YERLERI = [
  'Beceri Laboratuvarı',
  'Simülasyon Labı',
  'Klinik-Saha Uygulama Alanı',
];

export const TALEP_TURLERI = [
  'Sarf Malzeme',
  'Maket-Cihaz Arızası',
  'Fiziki Ortam',
  'Klinik Alan Eksikliği',
];

export const ACILIYETLER = ['Düşük', 'Orta', 'Yüksek', 'Kritik'];

export const TALEP_DURUMLARI = [
  'Beklemede',
  'İnceleniyor',
  'Tedarik/Onarım Aşamasında',
  'Giderildi',
];

export const SINAV_TURLERI = ['Ara Sınav', 'Final', 'Bütünleme', 'Quiz', 'Ödev/Proje'];

export const DANIŞMANLIK_KONULARI = [
  'Ders Kaydı',
  'Akademik Başarı',
  'Devamsızlık',
  'Yatay Geçiş/ÇAP',
  'Kariyer Planlama',
];

export const PDK_NEDENLERI = [
  'Kariyer ve Gelecek Kaygısı',
  'Akademik ve Sınav Kaygısı',
  'Kişisel ve Sosyal Uyum',
  'Ailevi/Duygusal Sorunlar',
  'Klinik/Staj Uyumu',
];

export const PDK_YONLENDIRME_BIRIMLERI = [
  'Üniversite PDR Birimi',
  'Psikiyatri',
];

export const BECERI_DURUMLARI = ['Tam Yaptı', 'Kısmen Yaptı', 'Yapamadı'];

export const BELGE_TURLERI = [
  'Ders İzlencesi (Syllabus)',
  'Ders Değerlendirme Formu',
  'Akreditasyon Standart Formu',
  'Diğer',
];

export const KANIT_LISTESI = [
  'Sınav soruları ve cevap anahtarı arşivlendi',
  'Belirtke tablosu (eşleştirme matrisi) dolduruldu',
  'Soru/Madde analizi (güçlük ve ayırt edicilik) hesaplandı',
  'Sınav değerlendirme formu (öğrenci anketi) sonuçlandırıldı',
  'Değerlendirme ölçütleri önceden ilan edildi',
  'Sınav kâğıtları ve not çizelgesi saklandı',
  'Başarı durumu ve başarı sıralaması incelendi',
  'Sınav sonucu itirazları değerlendirildi ve kayıt altına alındı',
];

export const VAULT_IDLE_MS = 15 * 60 * 1000; // 15 dakika hareketsizlikte kilit

export const fmtTarih = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
};

export const fmtSaat = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const bugunISO = () => new Date().toISOString().slice(0, 10);
