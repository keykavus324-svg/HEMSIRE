-- ============================================================
-- T.C. Fırat Üniversitesi Sağlık Bilimleri Fakültesi
-- Akademik Kalite, Akreditasyon ve Otomasyon Portalı
-- Supabase Şeması (supabase.com > SQL Editor veya CLI ile uygulanır)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) Anabilim Dalları (ABD) — tüm modüller abd_id ile izole edilir
CREATE TABLE public.abds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ad text NOT NULL UNIQUE,
  aktif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2) MODÜL 1: Ölçme ve Değerlendirme Otomasyonu
CREATE TABLE public.olcme_sinavlar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  ders_adi text NOT NULL,
  donem text,
  sinav_turu text NOT NULL,               -- Ara Sınav / Final / Bütünleme / Quiz / Ödev-Proje
  pa jsonb NOT NULL DEFAULT '[]',          -- Program Amaçları
  docler jsonb NOT NULL DEFAULT '[]',      -- Ders Öğrenim Çıktıları
  konular jsonb NOT NULL DEFAULT '[]',     -- Konu ağırlıkları
  sorular jsonb NOT NULL DEFAULT '[]',     -- Soru listesi + konu/DÖÇ eşleştirme
  belirtke jsonb NOT NULL DEFAULT '{}',    -- Belirtke (Eşleştirme) matrisi
  kanitlar jsonb NOT NULL DEFAULT '[]',    -- Ölçme Değerlendirme Kanıtları Kontrol Listesi
  imza_sorumlu text,
  imza_kontrol text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.olcme_analizler (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sinav_id uuid NOT NULL REFERENCES public.olcme_sinavlar(id) ON DELETE CASCADE,
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  analiz_tipi text NOT NULL,               -- 'madde' | 'anket'
  baslik text,
  veri jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3) MODÜL 2: Laboratuvar ve Saha Uygulamaları Eksiklik Giderme ve Talep Sistemi
-- (Firat_SBF_Lab_Talep_Sistemi / Lab ve Saha Uygulamaları Apps Script projeleriyle birebir)
CREATE TABLE public.lab_talepleri (
  talep_id text PRIMARY KEY,              -- Talep ID (TLP-xxxxxx)
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  uygulama_yeri text NOT NULL,            -- Beceri Laboratuvarı / Simülasyon Labı / Klinik-Saha Uygulama Alanı
  talep_turu text NOT NULL,               -- Sarf Malzeme / Maket-Cihaz Arızası / Fiziki Ortam / Klinik Alan Eksikliği
  aciliyet text NOT NULL,                 -- Düşük / Orta / Yüksek / Kritik
  aciklama text NOT NULL,
  talep_eden text NOT NULL,
  tarih text NOT NULL,
  durum text NOT NULL DEFAULT 'Beklemede', -- Beklemede → İnceleniyor → Tedarik/Onarım Aşamasında → Giderildi
  islem_aciklamasi text DEFAULT '',
  guncelleyen text,
  guncelleme_tarihi text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.lab_beceriler (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  uygulama_adi text NOT NULL,
  uygulama_tarihi text,
  egitmen text,
  ogrenciler jsonb NOT NULL DEFAULT '[]',  -- [{okulNo, adSoyad}]
  beceriler jsonb NOT NULL DEFAULT '[]',   -- [{ad, puan}]
  kayitlar jsonb NOT NULL DEFAULT '{}',    -- { "okulNo|beceriAdi": "Tam Yaptı" | "Kısmen Yaptı" | "Yapamadı" }
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4) MODÜL 3: Akademik Danışmanlık Otomasyonu (1.-4. Sınıf)
CREATE TABLE public.danismanlik_ogrenciler (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  sinif int NOT NULL CHECK (sinif BETWEEN 1 AND 4),
  okul_no text NOT NULL,
  ad_soyad text NOT NULL,
  email text,
  danisman text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.danismanlik_gorusmeler (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ogrenci_id uuid NOT NULL REFERENCES public.danismanlik_ogrenciler(id) ON DELETE CASCADE,
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  tarih text NOT NULL,
  konu text NOT NULL,                      -- Ders Kaydı / Akademik Başarı / Devamsızlık / Yatay Geçiş-ÇAP / Kariyer Planlama
  kararlar text,
  imza_danisman text,
  imza_ogrenci text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5) MODÜL 4: Psikolojik Danışmanlık Komisyonu (PDK)
-- (Hemşirelik_PDK_Veritabani Google Sheets'in 6 tablosuyla BİREBİR)
CREATE TABLE public.pdk_ogrenciler (
  okul_no text PRIMARY KEY,
  ad_soyad text NOT NULL,
  email text,
  telefon text,
  sinif text,
  sifre text,
  onam_onay boolean DEFAULT false,
  kayit_tarihi text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pdk_komisyon (
  eposta text PRIMARY KEY,
  parola text,
  ad_soyad text NOT NULL,
  rol text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pdk_basvurular (
  basvuru_id text PRIMARY KEY,            -- BSV-xxxxxx
  okul_no text NOT NULL,
  basvuru_neden text NOT NULL,            -- Kariyer ve Gelecek Kaygısı / Akademik ve Sınav Kaygısı / ...
  detay text,
  tercih text,                            -- Yüz Yüze / Çevrimiçi
  acil_yakin text,
  acil_tel text,
  durum text NOT NULL DEFAULT 'Yeni Başvuru',
  tarih text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pdk_randevular (
  randevu_id text PRIMARY KEY,            -- RND-xxxxxx
  basvuru_id text NOT NULL,
  okul_no text NOT NULL,
  atanan_danisman text,
  randevu_tarihi text,
  randevu_saati text,
  yontem text,
  durum text NOT NULL DEFAULT 'Planlandı',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pdk_gorusme_notlari (
  kayit_id text PRIMARY KEY,              -- NOT-xxxxxx
  randevu_id text NOT NULL,
  okul_no text NOT NULL,
  seans_no int NOT NULL DEFAULT 1,
  notlar text,
  kisisel_gelisim_eylemleri text,
  sonraki_seans_tarihi text,
  gizli_not text,                         -- SIFIR-BİLGİ: AES-256-GCM şifreli (PIN veritabanına ASLA yazılmaz)
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pdk_yonlendirmeler (
  yonlendirme_id text PRIMARY KEY,
  okul_no text NOT NULL,
  yonlendirilen_birim text NOT NULL,      -- Üniversite PDR Birimi / Psikiyatri
  gerekce text,
  tarih text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6) MODÜL 5: Öğrenci Staj Otomasyonu (ABD Bazlı)
CREATE TABLE public.staj_programlari (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  kurum_adi text NOT NULL,
  sorumlu_ogretim text,
  rehber_uzman text,
  baslangic text,
  bitis text,
  gruplar jsonb NOT NULL DEFAULT '[]',
  ogrenciler jsonb NOT NULL DEFAULT '[]',
  devam jsonb NOT NULL DEFAULT '{}',      -- { "okulNo|tarih": true/false }
  degerlendirme jsonb NOT NULL DEFAULT '{}', -- { uygulamaPuani, vakaPuani, devamDurumu, ... }
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7) MODÜL 6: Bölüm Planı ve Ders Dökümanları (ABD Bazlı)
CREATE TABLE public.plan_faaliyetler (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  akademik_yil text NOT NULL,
  faaliyet text NOT NULL,
  sorumlu text,
  hedef_tarih text,
  durum text NOT NULL DEFAULT 'Planlandı',
  aciklama text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ders_dokumanlari (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  abd_id uuid NOT NULL REFERENCES public.abds(id) ON DELETE CASCADE,
  ders_adi text NOT NULL,
  belge_turu text NOT NULL,
  dosya_adi text NOT NULL,
  storage_path text NOT NULL,             -- abd-dokumanlar kovasında: {abd_id}/{dosya_adi}
  versiyon int NOT NULL DEFAULT 1,
  yukleyen text,
  tarih text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ ROW LEVEL SECURITY ============
ALTER TABLE public.abds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.olcme_sinavlar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.olcme_analizler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_talepleri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_beceriler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.danismanlik_ogrenciler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.danismanlik_gorusmeler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdk_ogrenciler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdk_komisyon ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdk_basvurular ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdk_randevular ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdk_gorusme_notlari ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdk_yonlendirmeler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staj_programlari ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_faaliyetler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ders_dokumanlari ENABLE ROW LEVEL SECURITY;

-- Oturum açmış akademisyenler (@firat.edu.tr, OTP ile) tam erişim
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['abds','olcme_sinavlar','olcme_analizler','lab_talepleri','lab_beceriler',
    'danismanlik_ogrenciler','danismanlik_gorusmeler','pdk_ogrenciler','pdk_komisyon','pdk_basvurular',
    'pdk_randevular','pdk_gorusme_notlari','pdk_yonlendirmeler','staj_programlari','plan_faaliyetler','ders_dokumanlari']
  LOOP
    EXECUTE format('CREATE POLICY auth_all ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;

-- Öğrenci kapısı (anon): yalnızca PDK başvurusu ve Lab/Saha eksiklik bildirimi oluşturabilir
CREATE POLICY anon_insert_talep ON public.lab_talepleri FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY anon_insert_basvuru ON public.pdk_basvurular FOR INSERT TO anon WITH CHECK (true);

-- ============ @firat.edu.tr DOMAIN KISITI (Auth seviyesi) ============
CREATE OR REPLACE FUNCTION public.enforce_firat_email()
RETURNS trigger AS $$
BEGIN
  IF NEW.email IS NOT NULL AND lower(NEW.email) NOT LIKE '%@firat.edu.tr' THEN
    RAISE EXCEPTION 'Yalnızca @firat.edu.tr uzantılı e-posta adresleri kabul edilir.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_enforce_firat_email
  BEFORE INSERT OR UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.enforce_firat_email();

-- ============ STORAGE: abd-dokumanlar (ABD bazlı izole klasörler) ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('abd-dokumanlar', 'abd-dokumanlar', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY storage_auth_all ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'abd-dokumanlar') WITH CHECK (bucket_id = 'abd-dokumanlar');

-- ============ BAŞLANGIÇ ABD'LERİ ============
INSERT INTO public.abds (ad) VALUES
 ('Hemşirelik Esasları ABD'),
 ('İç Hastalıkları Hemşireliği ABD'),
 ('Cerrahi Hastalıkları Hemşireliği ABD'),
 ('Doğum ve Kadın Hastalıkları Hemşireliği ABD'),
 ('Çocuk Sağlığı ve Hastalıkları Hemşireliği ABD'),
 ('Ruh Sağlığı ve Hastalıkları Hemşireliği ABD'),
 ('Halk Sağlığı Hemşireliği ABD'),
 ('Hemşirelikte Yönetim ABD')
ON CONFLICT (ad) DO NOTHING;
