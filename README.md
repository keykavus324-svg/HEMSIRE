# Fırat SBF Akademik Kalite ve Otomasyon Portalı

React + Vite ile hazırlanmış akademik kalite portalı arayüzü. `npm install && npm run dev` ile yerel olarak başlatılır. `npm run build` üretim derlemesini oluşturur.

## Bağlantı ve güvenlik

- `.env.example` dosyasını `.env.local` olarak kopyalayıp portal için ayrılmış Supabase projesinin URL ve publishable/anon key değerlerini ekleyin. Gerçek sırları Git'e eklemeyin.
- Supabase temeli `supabase/migrations/202612160001_portal_foundation.sql` altında bulunur. Yalnızca onaylanmış, bu uygulamaya ayrılmış projeye uygulayın. Akademik OTP e-posta domain denetimi istemci, Auth kullanıcı trigger'ı ve RLS katmanlarında yapılır; Storage bucket özeldir ve her kullanıcıya `abd_memberships` tablosunda ABD bazlı erişim açıkça atanmalıdır. İlk yönetici/ABD üyelikleri, Auth kullanıcı UUID'leri bilindikten sonra yetkili SQL editöründen provision edilmelidir.
- Portal boş ayarlarda demo/localStorage kipinde açılır; bu kip canlı veritabanı değildir. Kurumsal OTP hesabı Supabase Auth'ta önceden davet edilmiş olmalıdır (`shouldCreateUser: false`). Auth e-posta OTP şablonunda 6 haneli kodun etkinleştirilmesi gereklidir.
- Öğrenci gönderimleri ayrı `student_requests` tablosuna yalnızca eklenir; öğrenci paneline akademik `portal_records` okuma yetkisi verilmez.
- Sıfır-bilgi kasası AES-GCM-256 + PBKDF2-SHA256 (310.000 iterasyon) kullanır. Parola/anahtar RAM dışında tutulmaz; sessizlikte 15 dakikada bellek anahtarı atılır. Kasa şifrelemesi yalnızca bu oturumdaki istemci işlevinde çalışır.

## Kapsam

Altı modül, ABD seçimi ve kayıt izolasyonu, demo veri, JSON/CSV/XLSX içe aktarma, XLSX/JSON/DOCX çıktı, optik okuyucu madde analizi, akademik başvuru kapısı ve istemci tarafı kasa iş akışı dahildir. Resmi yayına almadan önce gerçek birim formları, danışman/komisyon rolleri, veri saklama politikası, mevzuat onayları, gerçek kullanıcı kabul testleri ve kurumun Drive kaynak kodlarından doğrulama yapılmalıdır.
