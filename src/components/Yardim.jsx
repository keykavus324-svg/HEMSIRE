// Yardım sistemi: her modül için sade Türkçe "nasıl yapılır" rehberi + ilk girişte hoş geldin turu
import React, { useState } from "react";
import {
  HelpCircle,
  BookOpen,
  ClipboardList,
  FlaskConical,
  Users,
  HeartHandshake,
  Briefcase,
  CalendarRange,
  Lightbulb,
  CheckCircle2,
} from "lucide-react";
import { Modal, Button } from "./ui";

export const YARDIM = {
  baslangic: {
    baslik: "Başlarken — Genel Kullanım",
    ikon: BookOpen,
    ozet:
      "Bu portal; sınav analizi, laboratuvar talepleri, danışmanlık, PDK, staj ve bölüm planı işlerini tek ekranda toplar. Teknik bilgi gerekmez.",
    adimlar: [
      "Öncelikle üstteki ABD seçicisinden çalıştığınız Anabilim Dalını seçin — tüm kayıtlar ABD'ye göre ayrılır.",
      "Üst menüden ihtiyacınız olan ekrana tıklayın: Sınav, Lab, Danışmanlık, PDK, Staj veya Plan.",
      "Her ekranda 'Ekle' butonuyla kayıt oluşturun; tablo satırlarındaki 'Düzenle / Sil' ile yönetin.",
      "Çıktı almak için ekranın sağ üstündeki 'Fakülte Raporları' butonunu kullanın: Word, Excel veya A4 PDF.",
      "Takıldığınız her ekrada 'Nasıl yapılır?' butonu sizi bu rehbere getirir.",
    ],
    ipuclari: [
      "Kasa PIN'i yalnızca bu cihazın hafızasında tutulur; şifreli notlar PIN olmadan hiç kimse tarafından açılamaz.",
      "Tüm veriyi tek tuşla yedekleyebilirsiniz: sağ üstteki 'JSON Yedekleme' butonu.",
    ],
  },
  olcme: {
    baslik: "Sınav & Ölçme-Değerlendirme",
    ikon: ClipboardList,
    ozet:
      "Sınav kaydı oluşturun, soruların hangi konuyu ölçtüğünü belirleyin (belirtke tablosu), optik okuyucu sonucunu yükleyin; sistem zorluk-ayırt edicilik analizini ve değerlendirmeyi hazırlasın.",
    adimlar: [
      "1) 'Sınav Kayıtları' sekmesinde 'Sınav Kaydı Ekle'ye basın: ders, tarih, sınav türü, öğrenci sayısı ve puan bilgilerini girin.",
      "2) Tabloda sınavı seçin → 'Belirtke Tablosu' butonuna basın. Her soru için konu ve kazanım seçin (hazır tablo anında doldurulur).",
      "3) Optik okuyucu çıktısını yükleyin (.txt/.dat/.csv/.xlsx). Kolon eşleştirme ekranaında her alanı gösterilen örneğe göre seçin; başlık satırı varsa kutucuğu işaretleyin.",
      "4) 'Madde Analizi' sekmesinde her sorunun zorluk ve ayırt edicilik değerlerini görün; 'Fakülte Raporları'ndan çıktı alın.",
      "5) Öğrenci anketi (Google Forms CSV) yüklemek için 'Anket / Sınav Değerlendirme' sekmesini kullanın; 'Kanıt Listesi'nden evet/hayır kontrolünü işaretleyin.",
    ],
    ipuclari: [
      "Belirtke tablosu, sınav sorularının müfredattaki konu dağılımını gösterir — kurul denetimlerinde istenen resmî belgedir.",
      "Sınav analizi için en az 20 öğrenci önerilir; daha az sayıda kayıtta istatistikler yorumlanırken dikkatli olun.",
    ],
  },
  lab: {
    baslik: "Lab / Saha Eksiklik & Talep",
    ikon: FlaskConical,
    ozet:
      "Laboratuvar ve klinik alanlardaki eksiklikleri, arızaları ve malzeme taleplerini kaydedin; kurul takibini yapın; resmî tutanağı tek tuşla alın.",
    adimlar: [
      "1) 'Talep / Eksiklik Kaydı' sekmesinde 'Yeni Talep Ekle'ye basın: uygulama yerini, türü (sarf, cihaz arızası, fiziki ortam...), aciliyeti ve açıklamayı yazın.",
      "2) Kurul ekranında talebin durumunu güncelleyin: Beklemede → İnceleniyor → Tedarik/Onarım → Giderildi.",
      "3) Her durum değişikliğinde 'İşlem açıklaması' yazın — bu, tutanakta otomatik olarak yer alır.",
      "4) 'Eksiklik Giderme Tutanağı' butonuyla Word/Excel/A4 çıktı alın; 'Beceri Çizelgesi' sekmesinde uygulama becerilerini puanlayın.",
    ],
    ipuclari: [
      "Kurum içi Google Apps Script / Sheets sisteminiz varsa 'GAS/Sheets Senkron' butonuyla Web App adresinizi tanımlayıp kayıtları oraya gönderebilirsiniz.",
      "Acil talepleri 'Aciliyet' alanından 'Yüksek' yapın; raporlarda üst sıralarda listelenir.",
    ],
  },
  danismanlik: {
    baslik: "Akademik Danışmanlık",
    ikon: Users,
    ozet:
      "Danışmanı olduğunuz öğrencileri sınıflarına göre yönetin, görüşme tutanakları tutun, dönem sonu faaliyet raporunu tek tuşla hazırlayın.",
    adimlar: [
      "1) Sınıf sekmesini seçin (1.–4. sınıf) → 'Öğrenci Ekle' ile danışman listenizi oluşturun.",
      "2) Tabloda öğrenciyi seçin → 'Görüşme Tutanağı' ile görüşme kaydedin: tarih, konu (ders kaydı, devamsızlık, kariyer...), kararlar.",
      "3) Öğrencinin geçmiş tüm görüşmelerini satırdaki 'Görüntüle' butonuyla görebilirsiniz.",
      "4) Dönem sonunda 'Dönem Sonu Raporu'ndan Word/Excel/PDF çıktısı alın.",
    ],
    ipuclari: [
      "Tutanaklarda 'İmzalar' bölümü otomatik eklenir; çıktıyı alıp imzalamanız yeterlidir.",
    ],
  },
  pdk: {
    baslik: "PDK — Psikolojik Danışma ve Rehberlik",
    ikon: HeartHandshake,
    ozet:
      "Öğrenci başvurularını, randevuları, görüşme notlarını ve yönlendirmeleri yönetin. Gizli notlar AES-256 ile şifrelenir; yalnızca Kasa PIN'i olan açabilir.",
    adimlar: [
      "1) 'Başvurular' sekmesinde öğrencinin başvurusunu görüntüleyin; durumunu güncelleyin.",
      "2) 'Randevular' sekmesinden randevu atayın (danışman, tarih, saat, yöntem).",
      "3) 'Görüşme Notları'na seans notlarını girin. Gizli bilgi gerekiyorsa 'Gizli Not' alanını Kasa PIN ile şifreleyin (önce 'Kasa PIN' belirlemeniz gerekir).",
      "4) Gerektiğinde 'Yönlendirmeler' ile öğrenciyi Üniversite PDR Birimi veya Psikiyatri'ye yönlendirin.",
      "5) Dönem sonunda 'Kimliksiz İstatistik Raporu' ile başvuru nedeni dağılımı, yaş ortalamaları ve yönlendirme sayılarını alın.",
    ],
    ipuclari: [
      "Google Sheets tablonuzdaki 6 sekmeyi tek tuşla içe aktarabilirsiniz: 'Sheets İçe Aktar' butonu.",
      "Gizli notlar hiçbir zaman açık metin olarak kaydedilmez; şifre çözüldükten sonra ekranda kalır, kaydedilmez.",
    ],
  },
  staj: {
    baslik: "Staj Uygulamaları",
    ikon: Briefcase,
    ozet:
      "Staj programlarını, öğrenci gruplarını, devam çizelgesini ve klinik değerlendirmeyi yönetin; başarı notu otomatik hesaplanır.",
    adimlar: [
      "1) 'Yeni Staj Programı Ekle' ile kurum/klinik, sorumlu öğretim elemanı, rehber ve tarih aralığını girin.",
      "2) Program satırında 'Öğrenciler' butonuyla grupları oluşturun ve öğrencileri yerleştirin.",
      "3) 'Devam Çizelgesi'nde gün gün yoklama işaretleyin; 'Değerlendirme' sekmesinde uygulama ve vaka puanlarını girin.",
      "4) Başarı notu otomatik hesaplanır (uygulama %60 + vaka %40; devam %80'in altındaysa başarısız). Çıktıları 'Fakülte Raporları'ndan alın.",
    ],
    ipuclari: [
      "Kontenjan dolan gruplarda yeni öğrenci eklenemez; kontenjanı program düzenleme ekranından artırabilirsiniz.",
    ],
  },
  plan: {
    baslik: "Bölüm Planı & Ders Dökümanları",
    ikon: CalendarRange,
    ozet:
      "Stratejik plan faaliyetlerini takip edin, ders dökümanlarını (syllabus, formlar) ABD'ye göre arşivleyin.",
    adimlar: [
      "1) 'Plan Faaliyetleri' sekmesinden yıl, faaliyet, sorumlu ABD/komisyon ve hedef tarih girin.",
      "2) Faaliyet tamamlandığında satırdaki 'Tamamlandı' kutusunu işaretleyin.",
      "3) 'Ders Dökümanları' sekmesinden dersin dökümanını yükleyin; aynı adlı dökümanı tekrar yüklerseniz sürüm numarası otomatik artar.",
      "4) Dökümanı her zaman 'İndir' butonuyla geri alabilirsiniz.",
    ],
    ipuclari: [
      "Belgeler Supabase üzerinde ABD'ye özel klasörde saklanır; yalnızca o ABD'nin kullanıcıları görür.",
    ],
  },
};

const SIRA = ["baslangic", "olcme", "lab", "danismanlik", "pdk", "staj", "plan"];

export function YardimModal({ open, onClose, baslangic = "baslangic" }) {
  const [aktif, setAktif] = useState(baslangic);
  const bolum = YARDIM[aktif] || YARDIM.baslangic;
  const Ikon = bolum.ikon;
  return (
    <Modal open={open} onClose={onClose} title="Nasıl Yapılır? — Kullanım Rehberi" wide>
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex shrink-0 flex-row flex-wrap gap-1.5 sm:w-52 sm:flex-col">
          {SIRA.map((k) => {
            const b = YARDIM[k];
            const KIcon = b.ikon;
            return (
              <button
                key={k}
                onClick={() => setAktif(k)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                  aktif === k ? "bg-bordo text-white" : "bg-kirik-100 text-lacivert hover:bg-kirik-200"
                }`}
              >
                <KIcon size={15} className="shrink-0" /> {b.baslik}
              </button>
            );
          })}
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            <Ikon size={18} className="text-bordo" />
            <h3 className="font-display text-lg font-semibold text-lacivert">{bolum.baslik}</h3>
          </div>
          <p className="mb-4 rounded-lg border border-kirik-200 bg-kirik-50 p-3 text-sm text-lacivert">{bolum.ozet}</p>
          <div className="space-y-2.5">
            {bolum.adimlar.map((a, i) => (
              <div key={i} className="flex items-start gap-2.5 text-sm text-lacivert">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-turkuaz" />
                <div>{a}</div>
              </div>
            ))}
          </div>
          {bolum.ipuclari?.length > 0 && (
            <div className="mt-4 space-y-2">
              {bolum.ipuclari.map((ip, i) => (
                <div key={i} className="flex items-start gap-2 rounded-lg border border-turkuaz/30 bg-turkuaz/5 p-2.5 text-xs text-lacivert">
                  <Lightbulb size={15} className="mt-0.5 shrink-0 text-turkuaz" />
                  <div>{ip}</div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-5 flex justify-end">
            <Button variant="primary" onClick={onClose}>Anladım, Teşekkürler</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// Her modül ekranının üstüne konulan bilgilendirme bandı
export function YardimBandi({ modul, children }) {
  const [open, setOpen] = useState(false);
  const bolum = YARDIM[modul] || YARDIM.baslangic;
  return (
    <>
      <div className="mb-5 flex flex-col gap-2 rounded-xl border border-turkuaz/30 bg-turkuaz/5 p-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-start gap-2.5">
          <HelpCircle size={18} className="mt-0.5 shrink-0 text-turkuaz" />
          <div className="text-sm leading-relaxed text-lacivert">
            {children || bolum.ozet}
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          <HelpCircle size={15} /> Nasıl yapılır?
        </Button>
      </div>
      <YardimModal open={open} onClose={() => setOpen(false)} baslangic={modul} />
    </>
  );
}

// İlk girişte gösterilen hoş geldin turu
export function HosgeldinModal({ open, onClose }) {
  return (
      <Modal open={open} onClose={onClose} title="Hoş Geldiniz 👋">
      <p className="mb-4 text-sm text-lacivert">
        Bu portal <b>6 kolay ekrandan</b> oluşuyor. Teknik bilgi gerekmiyor — üç adımda
        kullanmaya başlayabilirsiniz:
      </p>
      <div className="space-y-3">
        {[
          ["ABD'nizi seçin", "Üstteki listeden çalıştığınız Anabilim Dalını seçin."],
          ["İhtiyacınız olan ekrana tıklayın", "Sınav, Lab, Danışmanlık, PDK, Staj veya Plan."],
          ["Kaydınızı girin, çıktınızı alın", "'Ekle' ile kayıt oluşturun; 'Fakülte Raporları'ndan Word/Excel/PDF çıktısı alın."],
        ].map(([b, a], i) => (
          <div key={i} className="flex items-start gap-3 rounded-lg border border-kirik-200 bg-white p-3">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-bordo text-sm font-bold text-white">
              {i + 1}
            </div>
            <div>
              <div className="font-medium text-lacivert">{b}</div>
              <div className="text-xs text-kirik-500">{a}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-lg border border-turkuaz/30 bg-turkuaz/5 p-3 text-xs text-lacivert">
        <Lightbulb size={14} className="mr-1 inline text-turkuaz" />
        Her ekranda <b>"Nasıl yapılır?"</b> butonu var. Takıldığınız yerde oraya basın — adım adım anlatılıyor.
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Kapat</Button>
        <Button variant="primary" onClick={onClose}>Haydi Başlayalım →</Button>
      </div>
    </Modal>
  );
}
