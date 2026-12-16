# Fırat SBF Akademik Kalite ve Otomasyon Portalı

React + Vite ile hazırlanmış akademik kalite portalı arayüzü. `npm install && npm run dev` ile yerel olarak başlatılır. `npm run build` üretim derlemesini oluşturur.

## Bağlantı ve güvenlik

- `.env.example` dosyasını `.env.local` olarak kopyalayıp portal için ayrılmış Supabase projesinin URL ve publishable/anon key değerlerini ekleyin. Gerçek sırları Git'e eklemeyin.
- Supabase temeli `supabase/migrations/202612160001_portal_foundation.sql` altında bulunur. Yalnızca onaylanmış, bu uygulamaya ayrılmış projeye uygulayın. Akademik OTP e-posta domain denetimi istemci, Auth kullanıcı trigger'ı ve RLS katmanlarında yapılır; Storage bucket özeldir ve her kullanıcıya `abd_memberships` tablosunda ABD bazlı erişim açıkça atanmalıdır. İlk yönetici/ABD üyelikleri, Auth kullanıcı UUID'leri bilindikten sonra yetkili SQL editöründen provision edilmelidir.
- Portal boş ayarlarda demo/localStorage kipinde açılır; bu kip canlı veritabanı değildir. Kurumsal OTP hesabı Supabase Auth'ta önceden davet edilmiş olmalıdır (`shouldCreateUser: false`). Auth e-posta OTP şablonunda 6 haneli kodun etkinleştirilmesi gereklidir.
- Öğrenci gönderimleri ayrı `student_requests` tablosuna yalnızca eklenir; öğrenci paneline akademik `portal_records` okuma yetkisi verilmez.
- Sıfır-bilgi kasası AES-GCM-256 + PBKDF2-SHA256 (310.000 iterasyon) kullanır. Parola/anahtar RAM dışında tutulmaz; sessizlikte 15 dakikada bellek anahtarı atılır. Kasa şifrelemesi yalnızca bu oturumdaki istemci işlevinde çalışır.

## Yayın hazırlığı

Portal için özel Supabase projesi `jddseuedyttitnjaysnv` oluşturuldu; temel tablolar, RLS, özel Storage bucket'ı ve e-posta domain kısıtı çalıştırıldı. Auth'ta kayıt açma kapalıdır; akademisyen hesapları kurum yöneticisi tarafından önceden davet edilmelidir. PDK başvuruları için `faculty_roles` tablosunda `pdk`/`administrator`, ABD kapsamı için `abd_memberships` tablosunda kullanıcı-ABD üyelikleri yetkili yönetici tarafından eklenmelidir. Storage klasör adı uygulamadaki `folderSlug(ABD adı)` ile aynı olmalıdır.

Vercel projesi oluşturulup `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` değişkenleri production/preview/development kapsamlarına eklendi. Vercel GitHub entegrasyonu özel `keykavus324-svg/HEMSIRE` deposunu bulamadığından dağıtım henüz oluşturulamadı; Vercel hesabında GitHub App erişimini bu private repo için yetkilendirdikten sonra `arena/46b1f467-hemsire` branch'inden deploy edin. Supabase Auth arayüzü mevcut projede 8 haneli e-posta OTP gösteriyor; istemci mevcut 8 haneli ayarla uyumludur. Tam 6 hane isteniyorsa Supabase Auth e-posta OTP uzunluğunu 6'ya ve e-posta şablonunu Token kodunu gösterecek şekilde değiştirin.

## Kapsam ve kabul testi

Altı modül için temel kayıt akışları, ABD seçimi, ABD bazlı RLS hazırlığı, demo veri, JSON/CSV/XLSX içe aktarma, XLSX/JSON/DOCX/yazdırma çıktıları, optik okuyucu madde analizi, öğrenci başvuru kapısı ve istemci tarafı kasa iş akışı dahildir. Resmi yayına almadan önce gerçek birim formlarıyla modül kabul testleri, danışman/komisyon rolleri, veri saklama politikası ve mevzuat onayları tamamlanmalıdır.
