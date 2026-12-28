# Minito: Master Plan

**Tarih:** 2026-12-25 · **Kapsam:** ürün, alışkanlık, gelir, mağaza, reklam, promosyon
**Teknik ve yasal yayın engelleri:** [MINITO_PRODUCTION_PLANI.md](MINITO_PRODUCTION_PLANI.md). Bu belge onun üst planıdır, sıralama çelişirse bu belge geçerlidir.
**Türkiye'den dünyaya rehber (isim, alan adı, vergi, KVKK, pazarlama, para):** [MINITO_TURKIYE_REHBERI.md](MINITO_TURKIYE_REHBERI.md)

Metinde **[ölçüm]** kaynaklı veriyi, **[varsayım]** benim tahminimi gösterir. Varsayımlar gerçek kullanıcı verisi gelince değişmeli.

## 1. Özet karar

1. **Görevi adımlara bölmek artık fark yaratmıyor.** Google Play'de bunu yapan çok sayıda uygulama var. Minito'nun yeri "başlayamadığın an" olmalı: açılıştan ilk hamleye en kısa yol.
2. **Kapsam geniş, sıra belli.** Planlayıcı ve içgörüler dahil her bölüm profesyonel düzeye getirilir. Çekirdek döngü yine önce gelir.
3. **Önce geri dönüş, sonra para, en son reklam.** Kullanıcı geri dönmüyorsa reklam bütçesi boşa gider.
4. **Gelir Pro'dan ve sınırlı reklamdan gelir.** Reklam yalnız istatistik ve ses sayfalarında durur, Pro'da hiç görünmez.
5. **Hesap zorunluluğu kalkar.** Bugünkü en büyük kayıp noktası bu. Sınırlar canlıda. Misafir girişi, bot koruması eklenince açılacak.
6. **Asıl pazar yurt dışı (karar: 26 Aralık 2026).** Uygulama, mağaza ve içerik önce İngilizce düşünülür. Türkiye test alanı ve ikinci dil.

## 2. Pazar

### 2.1 Google Play'de gördüklerim (25 Aralık 2026) [ölçüm]

| Uygulama | Ne yapıyor | İndirme, puan | Minito için anlamı |
|---|---|---|---|
| **Goblin Tools** | Görev bölme ve 8 küçük araç. Web sürümü ücretsiz | 100 B+, 4,7. Türkiye'de ₺66,99, ücretli verimlilikte 3. sırada | Türkiye'de bu işe para ödeyen var. Bir yorumcu daha modern arayüz istiyor |
| **Unstuck** | AI ile 3–7 adım, tek adım gösterme, enerji etiketi, widget, birlikte çalışma. **Hesap yok** | 100+ | **Neredeyse aynı ürün, bazı yönleri daha ileri.** İndirmesi düşük: iyi özellik tek başına yetmiyor |
| **Buddy** | Türkçe planlayıcı, sanal arkadaş, ilaç, su, uyku | 10 B+, 4,6 | Türkçe pazarda ilgi var. Çok geniş, Minito dar kalmalı |
| **Tiimo** (App Store) | Görsel gün planı, AI, Türkçe dahil 24 dil | Türkiye'de 655 oy, 4,5. Satın almalar ₺34,99–₺4.399 | Güçlü ve pahalı. Yorumlarda fiyat, karmaşa ve yavaş görev ekleme şikâyeti var |

### 2.2 Arama kelimeleri [ölçüm]

| Arama | Sonuç | Karar |
|---|---|---|
| `DEHB` | Kalabalık. "DEHB planlayıcı" adlı çok sayıda uygulama | Açıklamada geçsin, tek dayanak olmasın |
| `erteleme` | İlk sonuçların çoğu **çalar saat**. Doğrudan rakip az | **En iyi fırsat. Başlıkta kullan** |
| `odaklanma` | Forest ve pomodoro uygulamaları hâkim | İkincil kelime |
| `görev bölme` | **Matematikte bölme** uygulamaları çıkıyor | Kullanma |
| `ADHD task breakdown` (ABD) | Çok kalabalık | İngilizcede farklı bir açı gerek |

Arama hacmini bu sayfalardan göremiyorum. Play Console verisi gelince yeniden sıralanmalı.

### 2.3 Konumlandırma

> **Minito, başlayamadığın an için. Ne yapacağını yaz, ilk hamleyi 10 saniyede yap.**

Elimizdeki gerçek farklar:

- İlk adımın kolay olması kodla zorunlu.
- Her planda "burada bırakabilirsin" izni var.
- Türkçe kalitesi ölçülüyor.
- Zor anlar için güvenlik akışı var.
- İnternet yokken de çalışıyor.

## 3. Kullanıcı alışkanlıkları

**Minito'nun gerçek kullanıcı verisi yok.** Bu bölüm dış araştırmaya dayanıyor. Kendi verimizi toplama planı bölüm 5'te.

| Bulgu | Kaynak | Minito'da karşılığı |
|---|---|---|
| Zaman yönetimiyle ilgili 5.379 r/ADHD gönderisinin %68,9'unda erteleme, %55,1'inde suçluluk geçiyor | [arXiv 2610.12629](https://arxiv.org/abs/2610.12629)¹ | Çekirdek vaat doğru. Suçluluk üreten her öğe çıkarılmalı |
| Hatırlatıcılar tanıdıklaşınca etkisini yitiriyor. Bir üye "bir hafta sonra arka plan gürültüsü" diyor | aynı¹ | Günlük sabit bildirim yok. Az, kişisel, kullanıcının seçtiği |
| Araç bozulunca kişi onu onarmıyor, yenisine geçiyor | aynı¹ | Bakım isteyen özellik ekleme. Aradan sonra dönmek kolay olmalı |
| En sık geçen strateji başka insanlardan destek (%70,4) | aynı¹ | "Birlikte başla" güçlü bir 2.0 adayı |
| Ruh sağlığı uygulamalarında ortanca 30. gün geri dönüşü **%3,3** | [Baumel 2019](https://www.jmir.org/2019/9/e14567)² | Başarı eşiğimizin gerçekçi zemini |
| Inflow çalışmasında kullanım haftada 3–4 kez. 7. hafta anketine katılanların %52,7'si ulaştı | [PLOS Digital Health](https://journals.plos.org/digitalhealth/article?id=10.1371/journal.pdig.0000083)³ | Her gün kullanım beklemek yanlış. Ölçü haftalık olmalı |

¹ Hakem değerlendirmesinden geçmemiş ön baskı, tek bir topluluk. Yüzdeler gönderilerde geçme sıklığı, DEHB'lilerdeki yaygınlık değil. Rakamları makalenin otomatik özetinden aldım, dışarıda kullanmadan önce tam metinle karşılaştır.
² 93 Android uygulaması, DEHB'ye özel değil.
³ Kontrol grubu yok, yazarların ikisi şirketin kurucusu.

### 3.1 Hedef kişiler [varsayım]

| Kişi | Tetikleyen an | Minito'dan beklediği |
|---|---|---|
| **Öğrenci** (birincil) | Teslim yaklaştı, dosyayı açamıyor | İlk 10 saniyelik hamle |
| **Evden çalışan yetişkin** | Tek bir e-posta üç gündür bekliyor | Küçük ve utandırmayan bir başlangıç |
| **Ev işinde tıkanan kişi** | Mutfak dağıldı, nereden başlayacağını bilmiyor | Karar vermeden izlenecek sıra |

Kapalı testten önce bu üç gruptan 8–10 kişiyle 20 dakikalık görüşme yapılmalı. Soru "beğendin mi" değil, "en son neye başlayamadın, o an ne yaptın".

### 3.2 Alışkanlık döngüsü

```
Tıkanma → Minito'yu aç → yaz → ilk hamle → küçük bitiş → "yarın kaldığın yerden" → geri dönüş
```

Bugün iki halka eksik: **uygulamaya giriş** (hesap duvarı) ve **geri dönüş** (hatırlatıcı ve widget yok).

**Yapılmayacaklar:** kırılan seri, kırmızı gecikme sayısı, "seni özledik" bildirimi, boş gün vurgusu.

## 4. Özellik denetimi

Ölçüt tek: **tıkanmış birinin başlamasına ya da geri dönmesine yardım ediyor mu?**

| Özellik | Fayda | Karar |
|---|---|---|
| AI planı, odak ekranı, ilk hamle | Çekirdek | **Güçlendir** |
| "Burada bırakabilirsin" izni | Yüksek ve ayırt edici | Mağaza görsellerinde öne çıkar |
| Yarım planı sürdürme | Yüksek | **Güçlendir:** hatırlatıcı ve widget buna bağlanır |
| Adım zamanlayıcısı | Orta | Tut. 26 Aralık: çalışırken ekran kapanmıyor, bitince çan çalıyor. Önceden ekran kararınca alarm da susuyordu |
| Odak oturumu (masa saati) | Yüksek: masada duran, göz önünde bir başlangıç | 26 Aralık: baştan yazıldı. Yatayda dev rakam, çevirme düğmesi, OLED koruması, kararma, "+5 dk", çıkışta soru. Uygulama kapalıyken de süre bitince haber verir, yarım kalan oturum açılışta sürer |
| Plan geri bildirimi | Orta, kalite için gerekli | **Plan sırasında çalışsın:** "çok büyük" denince adım o anda bölünsün |
| Panik ekranı | Seyrek ama kritik | Düzelt: çıkış butonu, gerçek kaynaklar |
| Odak sesleri | Orta | Tut. 35 MB'ı küçült, hakları belgele |
| Geçmiş | Orta | Tut |
| Kutlama ve konfeti | Orta | Tut. Düğmeler ilk anda basılabilir, konfeti yolu kapatmıyor (26 Aralık) |
| Planlayıcı | Belirsiz. Bakım istiyor, rakipler daha güçlü | **Geliştir.** Önce düzenleme ve silme, sonra AI planına bağlama |
| Planlayıcıdaki "DEMO" öneri | Zararlı | ~~Gerçek AI'a bağla ya da kaldır~~ Gerçek AI'a bağlandı, emülatörde denendi (26 Aralık) |
| ~~Odak skoru (100 üzerinden)~~ | Zararlı: telefonu eline almayı ceza puanına çeviriyordu | Kaldırıldı (26 Aralık). Yalnız iyi haber söyleniyor: "Telefonu hiç eline almadın" |
| İçgörüler | Düşük. AI planını bitiren kullanıcı boş ekran görüyor | 26 Aralık: baştan yazıldı. Yargılamaz, süreyi, saatleri, günleri ve projeleri söyler. **Eksik:** Pro ayrımı |
| Isı haritası | Boş günler suçluluk üretebilir | Kapalı testte sor, sonra karar ver |
| ~~"Yakında" satırları~~ | Zararlı | Kaldırıldı (26 Aralık) |

### 4.1 Eklenecekler, önem sırasıyla

| # | Özellik | Neden | Sürüm |
|---|---|---|---|
| 1 | **Hesapsız başlama.** Hesap yalnız yedek ve senkron için sonradan istenir | İlk değer kayıttan önce gelmeli. Unstuck bunu yapıyor | 1.0 |
| 2 | ~~**"Bu adım çok büyük"**~~ **"Takıldım"** olarak yapıldı ve canlıda (26 Aralık). Gerçek telefonda deneme bekliyor | Kullanıcının bıraktığı yer çoğunlukla fazla büyük adım [varsayım] | 1.0 |
| 3 | **Tek seferlik hatırlatıcı.** "Bunu yarın 10:00'da hatırlat". Aynı altyapı odak oturumunun bitişini de haber verir | Geri dönüşün en ucuz yolu, bildirim yorgunluğu yaratmaz | Yapıldı, 26 Aralık |
| 4 | **60 saniyelik ilk açılış.** Örnek görev, tek dokunuş, ilk adım | Vaadi anlatmak yerine yaşatır | Yapıldı, 26 Aralık |
| 5 | **Ana ekran widget'ı.** Sıradaki adım | Açmayı hatırlamayan kullanıcıya görünür kalır | 1.1 |
| 6 | **Enerji seçimi.** "Bugün az gücüm var" | Aynı görev için daha küçük plan | 1.1 |
| 7 | **Plan paylaşma** | Hem destek hem doğal tanıtım | 1.1 |
| 8 | **Birlikte başla** | En sık geçen strateji sosyal destek | 2.0 |

#### Minito'yu ayıran yön: neden durduğunu öğrenen uygulama

Görev bölmek herkeste var. [Ishi](https://apps.apple.com/us/app/-/id6767989715) enerji seçimi ve "başka adım göster" de sunuyor. Baktığım uygulamaların tanıtımında **durma nedenini sorup planı ona göre değiştiren ve bunu hatırlayan** bir örnek görmedim. Tam pazar taraması değil, yayından önce yeniden bakılmalı.

| Sıra | Parça | Ne yapar | Durum |
|---|---|---|---|
| 1 | **Takıldım** | "Seni ne durdurdu?" Dört neden, dört farklı yardım. Yalnız o adım değişir | Canlıda |
| 2 | **Seni tanıyan plan** | Nedenlerin sayısı ve adım boyu geri bildirimi bir sonraki planı şekillendirir. Kişi ne öğrenildiğini görür, siler. Görev metni saklanmaz | Sırada |
| 3 | **Birlikte başla** | Arkadaşına ilk adımını yollar, o da kendininkini. Seri ve sıralama yok, "başladım" işareti var | Sonra |

**Kanıtın gücü:** 1.035 kişilik deneyde, görevden neden kaçındığını düşünüp küçük bir alt görev seçenlerin ertesi gün başlama niyeti 9 üzerinden 5,38, diğerlerinin 4,88 ([BMC Psychology 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12533354)). Etki küçük (d = 0,2) ve ölçülen niyet, davranış değil. Asıl kanıt kendi verimiz olmalı: "Takıldım" diyenlerin kaçı sonraki adımı bitiriyor?

#### Hesapsız kullanımın sınırları

Bir istek dört bütçeye birden sığmalı. Biri doluysa hiçbirinden düşülmez.

| Bütçe | Hesaplı | Misafir |
|---|---|---|
| Kişi | saatte 20, günde 30 | günde 5 |
| Cihaz | günde 60 (ailenin ortak tableti için pay) | misafir kullanımı günde 5, silip kurmak sıfırlamaz |
| Ağ (modem) | saatte 300, günde 1.000 | saatte 120, günde 500 |
| Bütün sistem | günde 10.000 plan, yaklaşık 4 dolar | bunun en çok 5.000'i |

**Aile durumu:** aynı modemdeki her kişinin kendi hakkı var. Beş kişilik bir aile misafir hakkının tamamını kullansa 25 plan eder, ağ sınırı 120.
**Plan gelmezse hak yanmaz:** AI çökerse ya da istek güvenlik filtresine takılırsa kişinin hakkı geri verilir.
**Herkesi kilitleme:** tek bir ağ, sistem tavanının en çok onda birini kullanabilir. Tavanın %80'inde uyarı gider.
**Açık kalan nokta:** cihaz kimliğini uygulama bildiriyor, bir betik sahtesini uydurabilir. O zaman da ağ ve misafir bütçelerine takılır. Kesin çözüm Play Integrity, Faz 6'da.

## 5. Ölçüm

**Kuzey yıldızı:** haftada en az bir planın **ilk adımını** bitiren kişi sayısı. Plan üretmek değil başlamak ölçülür.

| Ölçü | Tanım | Geçiş eşiği [varsayım] |
|---|---|---|
| Aktivasyon | İlk gün ilk adımı bitirenler | ≥ %50 |
| İlk hamleye süre | Açılıştan ilk adım ekranına | ortanca ≤ 60 sn |
| Plan kalitesi | "İşe yaradı" oranı | ≥ %70 |
| 7. gün geri dönüş | | ≥ %15 |
| 30. gün geri dönüş | | ≥ %8 |
| Çökmesiz oturum | | ≥ %99,5 |

**Durum (28 Aralık 2026):** olay kaydı canlıda (göç 020), 90 günlük temizlik işi henüz kurulmadı. Yedi olay var: uygulama açıldı, ilk adım görüldü, ilk adım bitti, plan bitti, oturum bitti, hatırlatma kuruldu, hatırlatmaya dokunuldu. Üstteki ölçülerin sorguları `docs/ops/telemetry-queries.sql` içinde 8, 9 ve 10 numara. "Açılış" ölçümde girişten sonraki ilk andır, çünkü giriş yapmamış birini kimseye bağlamıyoruz. Çökme ölçümü Sentry hesabını bekliyor.

**Gizlilik kuralı:** olaylar kendi Supabase projemize gider. Görev metni asla kaydedilmez. Reklam izleyicisi yok. İzin ve politika metni yayından önce hazır olur.

## 6. Gelir modeli

### 6.1 Uygulama içi reklam: yalnız iki sayfada

| Kural | Ayrıntı |
|---|---|
| **Nerede var** | İstatistik ve ses sayfaları |
| **Nerede asla yok** | Ana sayfa, odak ekranı, zamanlayıcı, başarı, panik ekranı |
| **Biçim** | Sayfanın içinde duran, "Reklam" etiketli tek alan. Tam ekran, sesli ya da kendiliğinden açılan reklam yok |
| **Pro** | Hiç reklam yok |
| **Veri** | Kişiselleştirilmemiş reklam. Görev metni ve planlar reklam ağına asla gitmez |

**Bedeli:** reklam SDK'sı izin ekranı, ek mağaza beyanı ve gizlilik metni değişikliği demek. Rakiplerden Tiimo "sonsuza dek reklamsız" diyor. Bu yüzden mağaza sayfasında "reklamsız" iddiası kullanılamaz, "çalışırken reklam yok" denebilir.
**Sıra:** reklam geliri az kullanıcıda çok küçük olur. SDK, Pro ile birlikte 1.1'de eklenir ve 7. gün geri dönüşüne etkisi ölçülür.

### 6.2 Ücretsiz ve Pro

| Ücretsiz, her zaman | Pro |
|---|---|
| Günlük AI planı hakkı | Daha yüksek plan sınırı |
| Odak ekranı, zamanlayıcı, "çok büyük" butonu | Enerjiye göre plan |
| **2 ses** | **Bütün sesler** |
| **İstatistikte haftalık özet** | **Ayrıntılar:** ısı haritası, saatlere göre akış, projelere göre dağılım, uzun geçmiş |
| Çevrimdışı planlar, bir hatırlatıcı | Çoklu hatırlatıcı, widget stilleri |
| Panik ekranı ve destek kaynakları | Reklamsız |

**Kurallar:**

- Ödeme ekranı ilk plan bitmeden çıkmaz, plan ortasında asla çıkmaz.
- Kilitli istatistik gerçek veriyi bulanık gösterip merak ettirmez, ne olduğunu düz yazıyla söyler.
- Kişinin kendi verisi dışa aktarmada her zaman tamdır, Pro gerekmez.
- Deneme bitmeden önce haber verilir, iptal tek dokunuşta bulunur.
- Yıllık planın yanında **ömür boyu** seçeneği olur. Unutulan abonelik bu kitle için gerçek bir sorun [varsayım].

### 6.3 Fiyat ve birim ekonomisi

- **AI maliyeti düşük:** 20 görevlik değerlendirme 0,0076 dolar tuttu, plan başına yaklaşık **0,0004 dolar** [ölçüm, fiyat tablosu koddaki tahmini değer]. Sınırın nedeni maliyet değil, kötüye kullanım ve Pro değeri.
- **Başlangıç fiyatı [varsayım]:** yurt dışında aylık 6,99 $, yıllık 39,99 $, ömür boyu 79,99 $. Türkiye'de ₺69, ₺499, ₺999. Hesabı rehberin 6.3 bölümünde: 1.000 **ödeyen** yaklaşık ayda 3.000 $ net, bunun için yaklaşık 48.000 indirme gerekiyor.
- **Dönüşüm:** ücretsiz modelde yükleme başına ilk 35 günde ödeme ortancası **%2,1** ([RevenueCat 2026](https://www.revenuecat.com/state-of-subscription-apps-2026-productivity)). Baştan ücretli modelde %10,7, ama tanınmayan bir uygulama için riskli buluyorum.
- **Deneme süresi:** 17 gün ve üstü denemeler %42,5, 4 günden kısalar %25,5 dönüşüyor (aynı kaynak). Bu bir ilişki, neden-sonuç kanıtı değil. 14 ve 21 gün denenmeli.

**Reklama ne kadar ödenebilir?**

```
₺499 yıllık → %20 KDV düşülünce ₺416 → %15 mağaza payı düşülünce ₺353
₺353 × %2,1 ödeme oranı = yükleme başına yaklaşık ₺7,4
```

Bütün ödeyenler yıllık alsa bile bir yükleme ₺7'den pahalıysa reklam zarar eder. **Bu yüzden ücretli reklam ilk aşamada yok.** Google, Türkiye'de yeni ücret yapısını [31 Aralık 2026'da](https://support.google.com/googleplay/android-developer/answer/16954621) başlatıyor. Türkiye oranı açıklanınca hesap yenilenmeli.

## 7. Mağaza sayfası

- **Başlık (30 karakter sınırı):** TR `Minito: Ertelemeyi Bırak`. "Adım" kelimesi adım sayar uygulamalarını getirdiği için çıkarıldı. EN `Minito: Stop Procrastinating`. ADHD geçmiyor (kalabalık ve sağlık uygulaması sayılma riski)
- **İlk görsel:** özellik değil, an. "Başlayamıyor musun?" ve altında gerçek bir ilk hamle.
- **Görsel sırası:** yaz → ilk hamle → tek adım → "burada bırakabilirsin" → hesapsız başlama ve gizlilik.
- **30 saniyelik video:** gerçek görev, gerçek ekran, sessiz de anlaşılır.
- **Dil:** "tedavi eder", "DEHB'yi iyileştirir" gibi iddia yok.
- **Test:** yayından sonra her seferinde tek öğe değiştirilir. Sıra: ikon, ilk görsel, kısa açıklama.

**Puan isteme:** ikinci plan bitince, ayrı bir anda. Google, puan kartından önce ya da kart açıkken [fikir sorusu sorulmasını istemiyor](https://developer.android.com/guide/playcore/in-app-review). Başarı ekranındaki "Plan sana uydu mu?" sorusuyla aynı anda gösterilmemeli. Puan karşılığı ödül verilmez.

## 8. Tanıtım

### 8.1 Kanallar, sırayla

| Kanal | Ne yapılır | Ne zaman |
|---|---|---|
| **Topluluklar** | DEHB ve öğrenci gruplarında yönetici izniyle test daveti. Kurucu olarak açık kimlikle | Kapalı test |
| **Kısa video** | "Görevini yaz, Minito'layayım" serisi. Yorumdaki gerçek görev plana dönüşür | Kapalı testten itibaren, haftada 3 |
| **Ücretsiz web aracı** | Tek görevlik deneme sayfası, altında indirme bağlantısı. Goblin Tools'un ücretsiz web modeline benzer | 1.1 |
| **Küçük üreticiler** | Bu konuyu gerçekten yaşayan 5–10 kişi. İş birliği açıkça belirtilir | Yayından 2 hafta önce |
| **Üniversiteler** | Psikolojik danışma ve öğrenci kulüpleri. Tıbbi iddia yok | Sınav dönemleri |
| **Ücretli reklam** | Küçük test | Yalnız 8.3'teki kapıdan sonra |

### 8.2 Promosyon takvimi

| Dönem | Fikir |
|---|---|
| Kapalı test | Testçilere ömür boyu Pro. Puan ya da yorum şartı yok |
| Yayın | "Kurucu üye" fiyatı, ilk 30 gün, gerçek bir bitiş tarihiyle |
| Mayıs–Haziran 2027 | Üniversite finalleri: "Bugün yalnızca ilk sayfa". İlk sürüm 18+, bu yüzden YKS kitlesi hedef değil |
| Eylül 2027 | Okula dönüş, öğrenci fiyatı |
| Ekim 2027 | DEHB farkındalık ayı: eğitici içerik |
| Yeni yıl | "Büyük hedef yok, küçük adım var" |

Sahte geri sayım ve sahte indirim yapılmaz.

### 8.3 Ücretli reklam kapısı

Üçü birden sağlanmadan bütçe açılmaz:

1. 30. gün geri dönüş ≥ %8, en az 300 kullanıcıyla ölçülmüş.
2. Ödeme oranı en az 60 günlük veriyle biliniyor.
3. Yükleme maliyeti, yükleme başına gelirin altında kalabiliyor.

**Hedefleme kısıtı:** Google, sağlık kategorisinde [yeniden pazarlama, müşteri listesi ve benzer kitleyi desteklemiyor](https://support.google.com/adspolicy/answer/16701855?hl=en). Sayfada DEHB adıyla geçmiyor, ama kapsama girebilir. Reklam metni tanıya değil "başlayamama" anına konuşmalı.

## 9. Yol haritası

Tarihler hedef. Asıl süreyi senin kararların, 14 günlük test kuralı ve hukuk incelemesi belirler.

| Faz | İçerik | Hedef | Geçiş kapısı |
|---|---|---|---|
| **0. Zemin** | Derleme, paketler, veritabanı testleri | Aralık sonu | Release sürümü telefonda açılıyor |
| **1. Güvenlik** | Hesap kurtarma, doğrulama, bot koruması, AI tavanı, panik ekranı | Ocak başı | Hesap döngüsü testten geçiyor |
| **2. Çekirdek döngü** | Hesapsız başlama, "çok büyük", hatırlatıcı, ilk açılış, denetim kararları | Ocak | 5 kişi yardımsız ilk adımı bitiriyor |
| **3. Yasal ve ölçüm** | Politika, AI izni, web'den silme, sağlık beyanı, olaylar, Sentry, OTA | Ocak sonu | Mağaza formları doğru doldurulabiliyor |
| **4. Kapalı test** | 12'den fazla kişi, 14 gün, haftalık görüşme | Şubat | Aktivasyon ≥ %50, kritik hata yok |
| **5. Yayın 1.0** | ABD, Kanada, Avustralya, Yeni Zelanda ve Türkiye. Android ve iOS, ücretsiz, kademeli | Mart | 7. gün geri dönüş ≥ %15 |
| **6. 1.1 ve Pro** | Pro, iki sayfada reklam, widget, enerji, paylaşım, Play Integrity, web aracı | Nisan–Mayıs | Ödeme oranı ölçüldü |
| **7. Büyüme** | İngiltere ve AB (temsilci ve satıcı bilgisiyle), yeni diller, reklam testi | Yaz–Ekim | 8.3'teki kapı |

### Tutmazsa ne yapılır?

| Durum | Karar |
|---|---|
| Aktivasyon < %35 | Yayın durur, ilk açılış yeniden tasarlanır |
| 7. gün < %8 | Yeni özellik yok. 10 görüşme, sonra tek değişiklik |
| 30. gün < %4, iki iyileştirmeden sonra | Konumlandırma ya da kitle değişir |
| Geri dönüş iyi, ödeme < %1 | Pro içeriği ve fiyat değişir, çekirdek ücretsiz kalır |

## 10. Riskler

| Risk | Önlem |
|---|---|
| Kopyalanabilir özellik | "Takıldım" ve hafıza, dil kalitesi ve güven üzerinden fark |
| ABD'de isim çakışması | Alan adından önce USPTO ve TÜRKPATENT araması |
| iPhone'da hiç denenmemiş olması | Şubat testine en az bir iPhone. Masa saatinin yatay hali iOS'ta ek yapılandırma isteyebilir |
| Görünürlük alamamak | Yayından önce içerik ve test grubu, "erteleme" kelimesi |
| AI hatası ya da zararlı plan | Moderasyon, değerlendirme seti, plan geri bildirimi |
| Kötüye kullanım faturası | Günlük tavan, sağlayıcıda sert limit |
| Tek kişilik ekip, geniş kapsam | Faz sırasına uymak. Çekirdek döngü bitmeden Pro ve reklama geçilmez |
| Reklamın güveni zedelemesi | Yalnız iki sayfa, etki ölçülür, kötüyse kaldırılır |

## 11. Senden gereken kararlar

**Verilenler (25 Aralık 2026):** hesapsız başlama var, cihaz ve ağ sınırlarıyla. Pro var. Reklam yalnız istatistik ve ses sayfalarında. Ücretsiz sürümde 2 ses. İstatistik ayrıntıları Pro'da. Planlayıcı ve içgörüler dondurulmuyor. **26 Aralık:** asıl pazar yurt dışı.

**Bekleyenler:**

1. **Aylık tanıtım ve altyapı bütçen ne kadar?** Sıfır da olur, plan buna göre yazıldı.
2. **Kısa videolarda İngilizce konuşmak ister misin?** İstemezsen ekran, altyazı ve müzikle de olur.
3. **Bir iPhone'a ya da iPhone kullanan bir testçiye erişimin var mı?**

Play hesabı, alan adı ve ses hakları soruları üretim planının 8. bölümünde duruyor.
