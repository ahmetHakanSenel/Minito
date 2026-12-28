# Minito: Production Planı

**Tarih:** 2026-12-25 · **Temel alınan kod:** `db44a44` ve commit edilmemiş 30 dosya
**Durum:** Faz 0 sürüyor. Ürün, gelir ve tanıtım planı: [MINITO_MASTER_PLAN.md](MINITO_MASTER_PLAN.md). Faz sırası için o belge geçerli.

## 1. Karar

**Minito bugün mağazaya hazır değil, ama temeli sağlam.** Sorun mühendislik kalitesi değil, ürünün etrafındaki yayın katmanı: hesap kurtarma, yasal metinler, mağaza kuralları, derleme yapılandırması ve gerçek cihaz testi.

Önerim önce **Android**, sonra iOS. Android cihazda denenmiş durumda, iOS hiç çalıştırılmadı.

## 2. Ölçülen durum

| Kontrol | Sonuç |
|---|---|
| Tip kontrolü, lint, format | Temiz |
| Jest | 280/280 geçti |
| Edge function testleri | 121/121 geçti |
| Veritabanı testleri | 49/49 geçti |
| Ekran ve bileşen testi | **0** (`.test.tsx` yok) |
| Uçtan uca (E2E) test | Yok |
| Canlı backend | Ayakta. Dört fonksiyon da yanıt veriyor, kimliksiz istekler 401 alıyor |
| Canlı RLS | `tasks` ve `task_breakdowns` anonim okumada boş dönüyor |
| Expo Doctor | 21/21 geçti. 13 paket güncellendi |
| `npm audit` (prod) | 0 kritik, 6 yüksek (önce 2 ve 17). `axios` güncellendi. `expo-router` zincirindekiler SDK 58 istiyor |
| Hedef Android API | 36. Google Play'in bugünkü şartını karşılıyor |
| Son EAS derlemesi | 25 Aralık, SDK 57, preview APK: **başarılı**. Telefonda açılışı henüz denenmedi |

## 3. Yayını engelleyenler

Her maddenin bitiş ölçütü var. Ölçüt sağlanmadan madde kapanmaz.

### A. Hesap ve güvenlik

| # | Sorun | Kanıt | Bitti sayılır |
|---|---|---|---|
| A1 | **Şifre sıfırlama yok.** Şifresini unutan kullanıcı hesabını kaybeder | Kodda sıfırlama akışı bulunmuyordu | **Kodda çözüldü (26 Aralık), deneme sunucusuyla emülatörde denendi.** Gerçek e-posta denemesi alan adını bekliyor, o güne dek düğme gizli. Kullanıcı e-postayla şifresini yenileyip uygulamaya dönebiliyor |
| A2 | **E-posta doğrulaması kapalı.** Başkasının adresiyle hesap açılabilir | Canlı ayar: `mailer_autoconfirm: true` | Doğrulama açık, kendi alan adından SMTP ile gönderiliyor |
| A3 | **Kayıtta bot koruması yok** | İstemcide CAPTCHA yok | Kayıt, giriş, misafir girişi ve sıfırlama uçları korunuyor |
| A4 | **Aynı telefonda hesap değişince veri karışıyor.** İçgörüler ve devam kartı önceki kişiye ait kalıyor | `focus-sessions` ve `active-session` tek dosya | **Kodda çözüldü.** Dosyalar hesap başına ayrıldı, geçiş testli. Telefonda denenecek |
| A5 | **AI için günlük tavan yok.** Kullanıcı başına saatte 20 istek, günde 480 eder | `handler.ts` `RATE_LIMITS` | **Canlıda (25 Aralık).** Hesap, cihaz, ağ ve sistem tavanı var (019 ve `quota.ts`). Kalan: gerçek hesapla bir plan denemesi ve sağlayıcıda sert harcama limiti |
| A6 | **Moderasyon sınırsız çağrılabiliyor.** Hakkı biten hesap da moderasyona ulaşıyor. Biri OpenAI moderasyon sınırını doldurursa herkesin isteği denetimsiz geçer | `handler.ts`: moderasyon ve kota paralel, moderasyon hata verirse açık kalıyor | **Canlıda (28 Aralık).** Önce kota düşülüyor. Reddedilen isteğin denetimine ayrı tavan var: hesap başına saatte 20, ağ başına 200. Bu tavan içinde kriz desteği plan hakkı bitene de geliyor. Kalan: `break-task` yayını |
| A7 | **Uyarılar kimseye ulaşmıyor.** Kurallar canlıda ama çalıştıran görev ve bildirim adresi yok | Canlıda bakıldı (27 Aralık): `cron.job` içinde `ops-alerts` yok, `pg_net` kurulu değil, `ALERT_WEBHOOK_URL` tanımlı değil | Görev zamanlanmış, deneme bildirimi Discord ya da Slack'e ulaşmış |
| A8 | **Canlıdaki migration geçmişi boş.** `supabase db push` 001'den başlayıp hepsini yeniden çalıştırır, veri silen 015 dahil | `migration list --linked` uzak sütunu boş | Geçmiş `migration repair` ile işaretlenmiş, liste iki tarafta aynı |
| A9 | **AI anahtarının süresi doldu.** 16 Ekim'den beri plan üretilmiyordu, kimse fark etmedi | OpenAI anahtar listesi; canlı kayıtta 25 Aralık `AI_DOWN` | ~~Yeni anahtar canlıda, bir plan `model` kaynaklı kaydedilmiş~~ (25 Aralık). Kalan: `provider_access` uyarısı çalışıyor, bitiş tarihi takvimde |
| A10 | **`gpt-4o-mini` 14 Ocak 2027'de kapanıyor.** `gpt-6-luna` geçişi ölçüldü ve 25 Aralıkta canlıya alındı | [OpenAI kapanış listesi](https://developers.openai.com/api/docs/deprecations) | ~~20 görevlik ölçüm geçmiş, planlar elle okunmuş~~. ~~`break-task` ve `ops-alerts` yayınlanmış~~ (25 Aralık, canlıda bir plan `gpt-6-luna` ile 4,2 sn) |

### B. Yasal ve mağaza

| # | Sorun | Kanıt | Bitti sayılır |
|---|---|---|---|
| B1 | **Gizlilik ekranındaki bir iddia yanlış.** "Orijinal görev girişleri saklanmaz" yazıyor, metin saklanıyor | `privacy.exportData.description` ile `task_breakdowns.title` çelişiyor | **Kodda çözüldü.** İki dilde metin gerçeği anlatıyor |
| B2 | **Metnin üçüncü taraf AI'a gittiği söylenmiyor.** Apple açık bilgilendirme ve izin istiyor (5.1.2(i)) | Dil dosyalarında sağlayıcı adı geçmiyor | **Kodda çözüldü (26 Aralık), emülatörde denendi.** İlk plandan önce izin soruluyor, OpenAI adıyla yazıyor. İzin yoksa metin telefondan çıkmıyor, hazır adımlar geliyor. Seçim Gizlilik ekranından değişiyor |
| B3 | **Gizlilik politikası ve kullanım koşulları yok** | Uygulamada ve depoda bağlantı yok | **Metinler ve uygulama bağlantıları hazır, site yayında değil.** TR ve EN sayfalar yayında, uygulamadan açılıyor |
| B4 | **Web'den hesap silme bağlantısı yok.** Google Play uygulama içi yolun yanında bunu da şart koşuyor | Yalnızca uygulama içi silme var | **Sayfa hazır, yayında değil.** Uygulamayı indirmeden silme istenebilen bir sayfa yayında |
| B5 | **Sağlık beyanı ve sorumluluk reddi eksik.** Play'deki sağlık formunu tüm geliştiriciler dolduruyor | Uygulamada tıbbi cihaz olmadığı yazmıyor | **Uygulama ve site metni eklendi, form bekliyor.** Form dolduruldu, metin eklendi. "DEHB tedavisi" gibi bir iddia yok |
| B6 | **7 ses dosyasının kullanım hakkı belgelenmemiş** | Depoda lisans notu yok | Her parça için kaynak ve ticari kullanım izni kayıtlı, yoksa parça değişti |

### C. Kullanıcı güvenliği

| # | Sorun | Kanıt | Bitti sayılır |
|---|---|---|---|
| C1 | **Panik ekranından çıkış butonu yok** | `PanicKit` içinde hiç buton yok | **Kodda çözüldü.** Sağ üstte kapatma butonu var. 25 Aralıkta emülatörde denendi. Başlık da düzeltildi, 112 eklendi. Destek hattı seçimi ve uzman kontrolü bekliyor |
| C2 | **Destek hattı öneriliyor ama gerçek bir numara verilmiyor** | `panic.steps.support` genel bir cümle | Ülkeye göre doğrulanmış, tek dokunuşla aranan kaynaklar |

### D. Derleme ve işletim

| # | Sorun | Kanıt | Bitti sayılır |
|---|---|---|---|
| D1 | **Yanlış dosyalar derlemeye gidiyor.** `.easignore`, `.gitignore`'u devre dışı bırakıyor. Eylülden kalma yerel `android/` klasörü ve `.env` arşive giriyor. `android/` varken `app.json` değişiklikleri derlemeye yansımayabilir | `eas build:inspect` çıktısı | Arşivde ikisi de yok (**tamam**), ortam değişkenleri EAS'te (**bekliyor**, şu an hiç değişken yok) |
| D2 | **Production profili boş.** Sürüm numarası otomatik artmıyor | `eas.json` | Otomatik artan sürüm kodu (**ayarlandı**), imzalı AAB üretiliyor (**denenmedi**) |
| D3 | **Çökme takibi kapalı** | `.env` içinde Sentry DSN yok | Test hatası Sentry'de okunabilir satır numarasıyla görünüyor |
| D4 | **Acil düzeltme yolu yok.** Her hata için mağaza onayı beklenir | `expo-updates` kurulu değil | OTA güncelleme kanalı ve geri alma denendi |
| D5 | **Gereksiz Android izinleri.** Diğer uygulamaların üzerinde gösterme ve depolama | Yerel manifest | **Ayarlandı (27 Aralık).** `app.json` ekran üstü gösterme, depolama ve fiziksel aktivite izinlerini çıkarıyor. Kalan: sonraki release derlemesinin izin listesine bakmak |
| D6 | **Zamanlanmış temizlik işleri doğrulanmadı.** 90 günlük silme sözü bunlara bağlı | Canlıda bakıldı (27 Aralık): görev kayıtları, sayaçlar ve planlayıcı işleri aktif, son 7 günde hepsi başarılı | **Üç iş tamam.** Kalan: `cleanup-stale-guests` kurulu değil (şu an misafir hesabı yok). `cleanup-usage-events` de kurulu değil: göç 020 canlıda (28 Aralık), ilk kayıtlar 90 günü Mart 2027 sonunda dolduruyor, iş ondan önce kurulmalı |

## 4. Ürün kalitesi: yayından önce yapılması gerekenler

Engel değiller, ama ilk yorumları bunlar belirler.

1. **İlk açılış deneyimi.** Şu an ilk ekran giriş formu. Kullanıcı ürünün ne yaptığını görmeden hesap açmak zorunda.
2. **Planlayıcı düzenleme.** Ad, renk ve tarih değiştirme, görev ekleme, silme ve sıralama.
3. **Bitiş tarihi seçici.** Sıralama hazır, giriş alanı yok.
4. **İçgörülerde AI planları.** Bitirilen planlar sayılmıyor.
5. **"Bu adım çok büyük" butonu.** Çekirdek vaadin en güçlü tamamlayıcısı.
6. **Demo öneriyi gerçek AI'a bağlamak ya da kaldırmak.** Yayında "DEMO" rozeti kalmamalı. Kodda gerçek AI'a bağlandı ve emülatörde denendi (26 Aralık).
7. **Erişilebilirlik.** Hareket azaltma, büyük yazı, kontrast ve ekran okuyucu.
8. **Ses boyutu.** 35 MB. Sıkıştırma ya da ilk kullanımda indirme.
9. **"Yakında" satırları.** Yardım gerçek bir destek adresine bağlanmalı, bildirimler ya yapılmalı ya gizlenmeli.

## 5. Yol haritası

Sıra bağımlılığa göre. Her faz bir geçiş kapısıyla biter.

| Faz | İçerik | Kapı |
|---|---|---|
| **0. Zemin** | Bekleyen değişikliklerin commit'i, D1, D2, paket yamaları, veritabanı testleri | SDK 57 ile imzalı release derlemesi telefonda açılıyor |
| **1. Güvenlik ve hesap** | C1, C2, A4, A2, A1, A3, A5 | Hesap yaşam döngüsü uçtan uca testten geçiyor |
| **2. Yasal** | B1, B2, B3, B4, B5, B6 | Mağaza formları gerçeğe uygun doldurulabiliyor |
| **3. Ürün** | Bölüm 4, maddeler 1–9 | Tasarım ve erişilebilirlik denetiminde açık kritik bulgu yok |
| **4. İşletim** | D3, D4, D5, D6, E2E testler, yük ve maliyet denemesi | Bilerek yaratılan hata alarm üretiyor, OTA ile düzeltiliyor |
| **5. Kapalı test** | Google Play kapalı testi, geri bildirim, mağaza görselleri | Çökmesiz oturum ≥ %99,5 ve açık kritik hata yok |
| **6. Yayın** | Kademeli: %10, %50, %100 | Her adımda 48 saat temiz izleme |
| **7. iOS** | Cihaz testi, Sign in with Apple, TestFlight | Aynı kapılar iOS için sağlanıyor |

**Takvimi belirleyen iki şey kod değil:**

- **Google'ın test kuralı.** 13 Kasım 2023'ten sonra açılmış kişisel geliştirici hesapları, en az 12 kişiyle kesintisiz 14 gün kapalı test yapmak zorunda. Test kullanıcılarını Faz 0'da toplamaya başla.
- **iOS'ta giriş kuralı.** Google girişi sunan uygulama, gizliliği koruyan eşdeğer bir seçenek de sunmalı. Sign in with Apple kodu hazır, bayrağı kapalı.

## 6. Kalite standardı

Her değişiklik şunlardan geçer:

1. Davranışı kanıtlayan test. Hata düzeltmesinde önce hatayı gösteren test.
2. Tip, lint, format, Jest, Deno ve veritabanı testleri.
3. Kritik akışlarda Maestro ile cihaz üstünde E2E: kayıt, plan alma, adımları bitirme, çevrimdışı kullanım, hesap silme.
4. Ekran değiştiyse tasarım ve erişilebilirlik incelemesi, TR ve EN görüntüler.
5. Faz sonunda ayrı kod ve güvenlik incelemesi.

## 7. Araçlar

| Araç | Neden | Durum |
|---|---|---|
| Expo eklentisi | EAS derleme, mağaza gönderimi, OTA, SDK yükseltme | Onayın gerekiyor |
| Supabase eklentisi | Canlı şema, cron, güvenlik uyarıları, loglar | Onayın gerekiyor |
| Design eklentisi | Tasarım eleştirisi, erişilebilirlik, metin | Onayın gerekiyor |
| Sentry bağlantısı | Çökmeleri buradan inceleyip düzeltmek | Onayın gerekiyor |
| Docker Desktop | Veritabanı testleri | Kurulu, kapalı |
| JDK 17 ve Maestro | Cihaz üstünde E2E. Mevcut Java 8 yetmiyor | Kurulacak |
| Android Emulator | Farklı ekran boyutları ve sürümler | Kurulacak |
| GitHub CLI | CI ve PR takibi | Kurulacak |
| Kod ve güvenlik incelemesi, tarayıcı | Faz sonu denetimleri | Hazır |

Supabase bağlantısını ilk aşamada **salt okunur** açmanı öneririm. Canlı veritabanında değişiklik ancak migration dosyasıyla ve senin onayınla yapılmalı.

## 8. Senden gereken bilgiler

1. Google Play geliştirici hesabın var mı? Kişisel mi, kurumsal mı, ne zaman açıldı?
2. Apple Developer üyeliğin ve test edebileceğin bir iPhone var mı?
3. Alan adın var mı? E-posta, politika ve silme sayfaları için gerekiyor.
4. 7 ses dosyasının kaynağı ne?
5. Supabase hangi planda? Ücretsiz planda 7 gün az kullanılan proje duraklatılabiliyor.
6. İlk sürüm ücretsiz mi olacak? Ücretliyse ödeme altyapısı Faz 3'e eklenir.
7. Hedef ülkeler neler? Kriz kaynakları ve yasal metinler buna göre hazırlanır. Metinleri yayından önce bir hukukçu görmeli.

## 9. Kaynaklar

- [Google Play hedef API şartı](https://developer.android.com/google/play/requirements/target-sdk)
- [Google Play kapalı test kuralı](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Google Play hesap silme şartı](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Google Play sağlık politikası](https://support.google.com/googleplay/android-developer/answer/16679511)
- [App Store inceleme kuralları](https://developer.apple.com/app-store/review/guidelines/)
- [Apple yaklaşan şartlar](https://developer.apple.com/news/upcoming-requirements/)
- [EAS derleme arşivi](https://expo.fyi/eas-build-archive)
- [Supabase production kontrol listesi](https://supabase.com/docs/guides/deployment/going-into-prod)
