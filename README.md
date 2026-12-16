# T.C. Fırat Üniversitesi — Sağlık Bilimleri Fakültesi
## Akademik Kalite, Akreditasyon ve Otomasyon Portalı

Daha önce ayrı Google Apps Script ve Google Sheets dosyalarıyla yürütülen tüm süreçleri tek çatı altında birleştiren,
uçtan uca çalışan akademik kalite ve otomasyon portalı.

**Teknoloji:** React (Vite) · Tailwind CSS · Lucide Icons · `@supabase/supabase-js` · `xlsx` (SheetJS) · `docx` · `papaparse`

---

## Modüller

| # | Modül | İçerik |
|---|-------|--------|
| 1 | **Ölçme ve Değerlendirme Otomasyonu** | PA / DÖÇ tanımları, interaktif **Belirtke Tablosu** (konu–puan eşleştirme), optik okuyucu çıktısı (.txt/.dat/.csv/.xlsx) yükleme + esnek sütun eşleştirme, otomatik **Soru/Madde Analizi** (ortalama, std, güçlük $p_j$, ayırt edicilik $r_{jx}$), Google Forms anket → Sınav Değerlendirme Formu, **Ölçme Değerlendirme Kanıtları Kontrol Listesi**, imzalı toplu `.docx`/`.xlsx`/A4 PDF çıktı |
| 2 | **Lab & Saha Eksiklik Giderme ve Talep Sistemi** | Talep ID · ABD · Uygulama Yeri · Talep Türü · Aciliyet · Açıklama · Talep Eden · Tarih; durum akışı (Beklemede → İnceleniyor → Tedarik/Onarım Aşamasında → Giderildi), komisyon takip panosu, **Eksiklik Giderme Tutanağı**, Lab Beceri Değerlendirme Çizelgesi (Tam Yaptı / Kısmen Yaptı / Yapamadı), Google Sheets/Apps Script senkronizasyon ayarı |
| 3 | **Akademik Danışmanlık** | 1.–4. sınıf sekmeleri, danışman–öğrenci listeleri, **Görüşme Tutanak Formu**, dönem sonu faaliyet raporu |
| 4 | **PDK Otomasyonu** | `Hemşirelik_PDK_Veritabani` Google Sheets'in **6 tablosuyla birebir**: `Ogrenciler`, `KomisyonUyeleri`, `Basvurular (BSV-)`, `Randevular (RND-)`, `GorusmeNotlari (NOT-)` + **AES-256-GCM şifreli GizliNot**, `Yonlendirmeler`; Sheets'ten tek tıkla içe aktarma, CSV dışa aktarma, kimliksiz dönem sonu istatistik raporu |
| 5 | **Öğrenci Staj Otomasyonu** | ABD bazlı staj programları, öğrenci grup dağılımı, **Staj Devam Çizelgesi**, **Klinik/Saha Staj Değerlendirme Formu** (başarı notu hesaplayıcı + resmi çıktı) |
| 6 | **Bölüm Planı & Ders Dökümanları** | Akademik yıl bazlı stratejik plan takibi; her ABD'ye ayrı yüklenen, Supabase Storage'da `abd-dokumanlar` kovasında **izole ve versiyonlanan** ders dökümanları form havuzu (.docx/.xlsx/.pdf) |

## Güvenlik

- **OTP ile rol bazlı giriş:** Yalnızca `@firat.edu.tr` uzantılı adresler — hem arayüzde hem Supabase Auth
  seviyesinde (`auth.users` trigger'ı) doğrulanır; 6 haneli tek kullanımlık kod ile oturum açılır.
- **Öğrenci Kapısı:** Giriş ekranındaki ikinci sekmeden PDK randevu başvurusu / Lab eksiklik bildirimi oluşturulur;
  akademisyen panellerine erişim yoktur (anon `INSERT` politikalarıyla yalnızca iki tabloya yazılabilir).
- **Sıfır-Bilgi AES-256-GCM:** Sınav soruları ve PDK gizli notları, oturum bazlı **Kasa PIN'i** ile tarayıcıda
  (Web Crypto API, PBKDF2-SHA256 · 210.000 tur) şifrelenir. PIN veritabanına asla yazılmaz; 15 dakika
  hareketsizlikte oturum otomatik kilitlenir.
- **ABD İzolasyonu:** Tüm ders dökümanları, formlar, lab kayıtları ve staj dosyaları `abd_id` ile izole edilir;
  üst araç çubuğundaki **Anabilim Dalı Seçici** yalnızca seçili ABD'nin verilerini gösterir.
- **RLS:** Tüm tablolarda Row Level Security etkin; `abd-dokumanlar` Storage kovası yalnızca oturum açmış
  akademisyenlere açıktır.

## Yerel Geliştirme

```bash
npm install
cp .env.example .env   # Supabase anahtarlarını girin
npm run dev            # http://localhost:5173
```

`.env` değişkenleri:

```
VITE_SUPABASE_URL=https://<proje-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

> Supabase yapılandırılmamışsa portal **yerel mod**da (tarayıcı `localStorage`) tam işlevsel çalışır;
> canlıda ise tüm kayıtlar Supabase PostgreSQL + Storage'a yazılır.

## Supabase Kurulumu

`supabase/schema.sql` dosyası tüm şemayı (tablolar, RLS politikaları, `abd-dokumanlar` kovası,
`@firat.edu.tr` domain trigger'ı ve başlangıç ABD kayıtları) içerir. Supabase SQL Editor'da tek seferde
çalıştırılabilir; bu depo için `supabase/migrations` yerine doğrudan proje üzerinde uygulanmıştır.

## Dağıtım (Vercel)

```bash
npm run build          # dist/
```

Vercel üzerinde `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` ortam değişkenlerini tanımlayın;
proje framework olarak **Vite** otomatik algılanır (`vercel.json` hazır).

## Google Sheets / Apps Script Entegrasyonu

- **PDK Modülü:** "Sheets'ten İçe Aktar" düğmesi `Hemşirelik_PDK_Veritabani` dosyasının 6 sekmesini
  başlıklarıyla birlikte okur (dosya paylaşımı "bağlantıya sahip herkes görüntüleyebilir" olmalı);
  CSV/XLSX dosyasından içe/dışa aktarma da desteklenir.
- **Lab Modülü:** Ayarlar sekmesine bir **Apps Script Web App** URL'si girildiğinde "Sheets'e Gönder"
  düğmesi tüm talepleri JSON `POST` ile Google Sheets'e aktarır (örnek `doPost` kodu arayüzde mevcuttur).

---

T.C. Fırat Üniversitesi · Sağlık Bilimleri Fakültesi Dekanlığı
