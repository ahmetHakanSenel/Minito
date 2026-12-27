# Minito: Türkiye'den Dünyaya Rehber

**Tarih:** 26 Aralık 2026 · **Kimin için:** Türkiye'de tek başına yayın yapacak geliştirici
**Ürün kararları:** [MINITO_MASTER_PLAN.md](MINITO_MASTER_PLAN.md) · **Teknik engeller:** [MINITO_PRODUCTION_PLANI.md](MINITO_PRODUCTION_PLANI.md)

Bu belge işin dış yüzünü anlatır: isim, alan adı, sunucu, vergi, hukuk, mağaza, pazarlama ve para. Rakamların kaynağı en sondadır. **[varsayım]** yazan yerler benim tahminimdir. Vergi ve hukuk bölümleri genel bilgidir. İmza ve beyandan önce mali müşavir ve KVKK bilen bir avukat görmeli.

## 1. Önce gerçek

1. **Uygulamayı yapmak artık zor kısım değil.** App Store Türkiye'de aynı fikri anlatan uygulamalar var ve neredeyse hiç puanları yok (bölüm 7). Kazanan, kendini duyurabilen olacak.
2. **Karar verildi: asıl pazar yurt dışı.** RevenueCat kullanan Türk geliştiricilerin abonelik gelirinin **%89,2'si yurt dışından** geliyor. Türkiye deneme sahası ve vergi adresimiz, para İngilizce sürümde. Hesabı bölüm 6.3'te.
3. **Garanti yok.** Bu rehber şansını artırır ve zararını sınırlar. Düzenli gelir gelmeden işini ya da okulunu bırakma.
4. **Yayından önce dört risk kapanmalı:** isim çakışması, OpenAI'ye veri aktarımının hukuki dayanağı, yaş sınırı, sağlık uygulaması sayılma ihtimali.

## 2. Yol, tek bakışta

| Aşama | Ne zaman | Ne yapılır | Geçiş kapısı |
|---|---|---|---|
| **1. Temel** | 28 Aralık – 17 Ocak | İsim (Türkiye **ve ABD**), alan adı, e-posta, Play ve Apple hesapları, avukat görüşmesi | İsim kesin, site yayında |
| **2. Güvenli zemin** | 11 – 31 Ocak | E-posta doğrulama, bot koruması, misafir girişi, uyarılar | Yabancı biri tek başına hesap açabiliyor |
| **3. Kapalı test** | Şubat | Android'de 20–25 kişi, 14 gün. iPhone'da TestFlight. **En az 5 kişi anadili İngilizce** | Aktivasyon ≥ %50 |
| **4. Birinci dalga** | Mart | ABD, Kanada, Avustralya, Yeni Zelanda ve Türkiye. Ücretsiz sürüm, **İngilizce** içerik serisi | 7. gün geri dönüş ≥ %15 |
| **5. Para** | Nisan – Mayıs | İstisna belgesi, banka hesabı, Pro | İlk 100 ödeyen |
| **6. İkinci dalga** | Yaz | İngiltere, İrlanda ve AB (bölüm 4.6'daki şartlarla) | Yurt dışından düzenli ödeme |

**Neden AB sonra?** AB'dekilere hizmet sunmak, AB'de yazılı bir temsilci atamayı gerektiriyor. Apple da orada satıcı olarak adresini, telefonunu ve e-postanı yayınlıyor. Birinci dalga bu iki yük olmadan başlar.

Tarihler hedeftir. Google'ın kimlik doğrulaması ve avukat kaydırabilir.

### Bu haftanın işleri, sırayla

1. ~~Yapay zekâ ölçümünü çalıştır~~. Yapıldı (26 Aralık): 32 cevabın 32'si ilk denemede geçerli, hepsi elle okundu.
2. ~~TÜRKPATENT'te ve ABD'de "Minito" ara~~. Yapıldı, engel görünmüyor (bölüm 3.1).
3. İsim temizse alan adını al (bölüm 3.2).
4. Beş kişiyle 20'şer dakika konuş, en az biri yurt dışında yaşasın. Tek soru: "En son neye başlayamadın, o an ne yaptın?"

## 3. İsim, alan adı, sunucu

### 3.1 İsim: alan adından önce bak

| Bulgu (26 Aralık 2026) | Anlamı |
|---|---|
| Google Play'de **"Minito: Baby Checklist & Care"** var, geliştiricisi Domeo Tecnologia | Aynı isim, farklı iş. Arama sonuçlarında karışırsınız |
| `minito.app` bu ay (5 Aralık) alınmış. Sayfası Portekizce bir bebek listesi uygulaması anlatıyor | Aynı şirket olabilir, yeni büyüyen bir isim |
| App Store'da **"miniTO - Remote security"** var. Son güncelleme 2023, puanı yok | Zayıf ama yazılımda eski bir kullanım |
| `minito.com` başka siteye yönleniyor, `minito.com.tr` Şubat 2026'dan beri başkasında | Bu ikisi alınamaz |

**Marka araştırması yapıldı (26 Aralık 2026, aramayı sen yaptın, sonuçları ben okudum):**

| Kayıt | Bulunan | Bizim için |
|---|---|---|
| **Türkiye (TÜRKPATENT)** | Geçerli görünen tek "minito", 2013/68756: **18 ve 24. sınıf** (çanta ve ev tekstili). Diğer "minito" kayıtları geçersiz | Yazılımda (9 ve 42) aynı isimli geçerli kayıt yok. 9. sınıfta yalnız "minitools", 42'de "minitown" var |
| **ABD (USPTO)** | "IIIT MINITO & CO.", tescil 7037730: **10. sınıf**, bebek meyve emziği. Tek sonuç bu | Yazılımla ilgisi yok |

**Kararım:** isim kullanılabilir görünüyor. Kesin temiz demek değil: yalnız birebir yazılış arandı, AB ve İngiltere kayıtlarına bakılmadı. ABD'de tescilsiz kullanım da hak doğurabilir ve Google Play'deki bebek uygulaması aynı adı kullanıyor. Marka başvurusundan önce bir marka vekili benzer yazılışlara da ("mini to", "minitto", "minido") baksın.

**Temizse önerim:** ismi koru, mağazada ek kullan: İngilizcede `Minito: Stop Procrastinating`, Türkçede `Minito: Ertelemeyi Bırak`. Marka başvurusunu kapalı testten sonra yap. 2026 ücreti iki sınıf için yaklaşık **12.650 TL** (2 × 2.820 başvuru + 7.010 tescil), geri alınmaz. Ocakta yeni tarife çıkar.

### 3.2 Alan adı

**Gerekli mi?** Evet. Google Play gizlilik politikası ve hesap silme için açık web sayfası istiyor. Kullanıcılara e-posta göndermek için de şart.

| Aday | Durum | Karar |
|---|---|---|
| **`getminito.com`** | Boş görünüyor | **İlk tercih.** Ana site ve e-posta adresi bu olur, yabancı kullanıcıya .com tanıdık |
| `minito.tr` | Kayıt yok, boş görünüyor | İsteğe bağlı. Alırsan ana siteye yönlendir |
| `minitoapp.com.tr`, `minito.io`, `minito.co` | Boş görünüyor | Gerek yok |

**Nasıl alınır:**

1. .com için Cloudflare Registrar ya da benzeri bir firma yeter. .tr için Natro, Turhost, İsimtescil gibi. Fiyatı karşılaştır.
2. **İlk yıla değil, yenileme fiyatına bak.** Örnek: Natro'da .com ilk yıl 145 TL, yenileme 1.115 TL listelenmiş (Eylül 2026).
3. Sepette hosting, e-posta, SSL ve "marka koruma" eklerini kaldır. Hiçbirine ihtiyacın yok.
4. Kaydı **kendi adına** yap. Belge gerekmiyor, isim ilk alana veriliyor.
5. Otomatik yenilemeyi ve iki adımlı girişi aç.
6. Alan adını Cloudflare'a bağla: Cloudflare hesabı aç, "Add a site" de, verdiği iki isim sunucusunu alan adı firmasındaki panele yaz.

### 3.3 Neyi nereye kuruyoruz?

Klasik hosting **alma**. cPanel'li bir pakete ihtiyacın yok.

| İş | Nerede | Aylık | Not |
|---|---|---|---|
| Web sitesi | Cloudflare Pages | 0 | Sayfalar statik. Ücretsiz planın ticari kullanım şartını hesap açarken oku, sınır sayfasında yazmıyor |
| Veritabanı, giriş, sunucu | Supabase, İrlanda (kurulu) | 0, testten itibaren **25 $** | Ücretsiz proje 1 hafta kullanılmazsa duruyor. **Kapalı test başlarken Pro'ya geç** |
| Gelen e-posta | Cloudflare Email Routing | 0 | `destek@` adresini Gmail'ine yönlendirir |
| Giden e-posta | Resend | 0 | Ayda 3.000, günde 100 e-posta. Doğrulama ve parola sıfırlama için |
| Yapay zekâ | OpenAI | Kullanım kadar | Plan başına yaklaşık 0,0004 $. Panelde aylık sert limit koy |
| Derleme | EAS | 0 | Ücretsiz hak yetmezse yerelde derlenir |

**Resend neden şart?** Supabase'in kendi e-postası saatte 2 mesajla sınırlı ve proje ekibi dışındaki adreslere göndermiyor. Bugün doğrulamayı açsak hiçbir kullanıcı e-postasını alamaz.

### 3.4 Siteyi yayına alma

Site hazır: `site/` klasörü, Türkçe ve İngilizce 10 sayfa. Çerez ve izleyici yok.

1. `site/config.json` dosyasını doldur (alanlar [site/README.md](site/README.md) içinde).
2. `npm run site:release` çalıştır. Eksik varsa durur ve söyler.
3. Cloudflare'da Workers & Pages → Create → Pages → doğrudan yükleme yolunu seç, `site/dist` klasörünü bırak.
4. Custom domains bölümünden alan adını ekle.
5. `EXPO_PUBLIC_SITE_URL` değerini `.env` dosyasına ve EAS'teki preview ile production ortamlarına ekle. Uygulamadaki politika, koşullar ve yardım satırları o zaman görünür.

## 4. Hukuk: KVKK, yaş, sağlık

### 4.1 Yurt dışına veri aktarımı (en önemli açık konu)

Supabase İrlanda'da, OpenAI ABD'de. Kaynaklara göre Kurul henüz hiçbir ülkeyi yeterli ilan etmedi ve **açık rıza, sürekli aktarım için yeterli dayanak sayılmıyor**. Beklenen yol, Kurul'un hazırladığı **standart sözleşme**: metin değiştirilmeden imzalanır ve imzadan sonra **5 iş günü** içinde Kurum'a bildirilir. Bildirmemenin 2026 cezası yaklaşık 90 bin ile 1,8 milyon TL arasında veriliyor.

| Sağlayıcı | Durum | Yapılacak |
|---|---|---|
| **Supabase** | Veri işleme sözleşmesinde Türkiye maddesi var. Planın kapsıyorsa Türk standart sözleşmesini destek üzerinden veriyor | Pro'ya geçince destekten iste, hangi planın kapsadığını sor |
| **OpenAI** | Sözleşmesinde Türkiye ya da KVKK geçmiyor | OpenAI'ye yaz. İmzalamazsa yolu avukat belirler |

**Riski şimdiden azaltan şeyler:** yeni kodda ad, e-posta ve hesap kimliği OpenAI'ye gitmiyor, izin olmadan metin gitmiyor, uygulama izinsiz de çalışıyor. Yine de kişi metnin içine kendi bilgisini yazabilir, yani risk sıfır değil.

**Avukata götüreceğin sorular:**

1. OpenAI standart sözleşmeyi imzalamazsa hangi dayanakla ilerleyebiliriz?
2. Adsız gönderilen görev metni kişisel veri sayılır mı?
3. Sitedeki aydınlatma metni ve uygulamadaki izin metni yeterli mi?
4. VERBİS'ten muaf mıyız? Genel sınır 50'den az çalışan ve 100 milyon TL'nin altında bilanço. Özel nitelikli veri ana faaliyetse sınırlar daha düşük.

### 4.2 Yaş: ilk sürüm 18+

OpenAI'nin hizmet sözleşmesi, 18 yaş altının **veli izni olmadan** kullanmasını yasaklıyor. Veli izni akışı kurmak ayrı bir iş. Bu yüzden sitedeki metinleri 18+ yazdım.

**Sonucu:** lise ve YKS kitlesi ilk sürümde hedef değil. Reklam, video ve mağaza ayarı buna uymalı. Onların yerine üniversiteliler, KPSS, ALES ve DGS'ye hazırlananlar ve çalışan yetişkinler var. YKS kitlesi istenirse veli izni 2. sürümde tasarlanır.

### 4.3 Sağlık uygulaması sayılmamak

Google, sağlık uygulamalarını **kurumsal hesaptan** istiyor. Verdiği örnekler tıbbi uygulamalar ve insan araştırmaları. Bir erteleme uygulamasının buna girip girmediği yazmıyor.

- Kategori: **Verimlilik**.
- Başlıkta DEHB ya da ADHD geçmesin. Açıklamada "DEHB'li kişiler de kullanıyor" gibi bir cümleyi ancak doğruysa yaz.
- "Tedavi", "terapi", "belirtileri azaltır" hiçbir yerde yok.
- Sağlık formunu her uygulama dolduruyor. Panik ekranını saklama. Emin değilsen formu göndermeden Play desteğine sor ve cevabı sakla.

### 4.4 Gizlilik politikası yayına çıkmadan doğru olması gerekenler

Sitedeki metin **yayın günündeki** durumu anlatıyor. Bugün şu maddeler henüz doğru değil:

- [ ] Yeni `break-task` sürümü canlıda. Şu anki canlı sürüm görünen adı hâlâ OpenAI'ye gönderiyor.
- [ ] 90 gün açılmayan misafirleri silen görev zamanlanmış.
- [ ] Yurt dışına aktarımın dayanağı belli.
- [ ] Yeni `export-user-data` canlıda. Veri indirmeye görünen ad eklendi.
- [ ] Sentry ya da reklam açılırsa metne eklendi.

### 4.5 Play veri güvenliği formu

"Toplanıyor" işaretlenecekler: ad, e-posta, kullanıcı kimliği, uygulama içi içerik (görevler), uygulama etkileşimleri (geri bildirim) ve **cihaz kimliği**. Cihaz kimliğini okunamaz hale getirsek de topluyoruz. Reklam ve satış amaçlı kullanım yok. Son hali form açıldığında koda bakarak birlikte doldururuz.

### 4.6 Yurt dışında satmak ne ekliyor?

| Konu | Kural | Ne yapacağız |
|---|---|---|
| **AB temsilcisi** | AB dışındaki bir işletme oradakilere hizmet sunuyorsa, AB'de **yazılı bir temsilci** atar (GDPR madde 27). Muafiyet yalnız "ara sıra" ve düşük riskli işleme için. Sürekli çalışan bir uygulama buna dayanmamalı [yorumum] | AB'yi ikinci dalgaya bırak. İngiltere'nin kendi kuralını avukata sor |
| **AB'de satıcı bilgisi** | Apple, AB'de "trader" olanın **adresini, telefonunu ve e-postasını** herkese gösterir. Adres yerine posta kutusu olabilir | Ev adresi yerine posta kutusu ya da sanal ofis |
| **Kriz hattı** | Panik ekranındaki numara ülkeye göre değişmeli | **Yapıldı.** ABD ve Kanada 988, İngiltere ve İrlanda 116 123, Avustralya 13 11 14, Yeni Zelanda 1737. Diğer ülkelerde genel metin var |
| **ABD eyalet yasaları ve Québec** | Sağlık verisi, otomatik yenilenen abonelik ve Fransızca için ek kurallar olabilir | Avukata sorulacak. Sağlık iddiası yapmamak riski en baştan azaltır |

KVKK yurt dışında da yakanı bırakmaz: verinin sorumlusu Türkiye'deki sensin. 4.1'deki iş her durumda yapılacak.

## 5. Mağaza

### 5.1 Google Play hesabı

| Konu | Bilgi |
|---|---|
| Ücret | 25 $, bir kez. Ön ödemeli kart kabul edilmiyor |
| Hesap türü | **Kişisel** ile başla. Kurumsal için şirket ve D-U-N-S numarası gerekiyor |
| Kimlik | Kimlik belgesi ve adına kayıtlı kart. Bilgi yanlışsa ücret iade edilmiyor |
| Telefon | Play Console mobil uygulamasıyla gerçek bir Android telefon doğrulanıyor |
| **Herkese görünen** | Yasal adın ve e-postan görünür. Google'ın metnine göre **ev adresin de yayınlanabilir**. Hesabı açmadan önce bunu bil |
| Kapalı test | En az **12 kişi, kesintisiz 14 gün**. 20–25 kişi topla, çünkü ayrılanlar olur |

### 5.2 Mağaza sayfası

- **İngilizce başlık:** `Minito: Stop Procrastinating` (28 karakter). iOS alt başlığı: `Tiny steps for task paralysis` (29). "ADHD" yok: hem çok kalabalık hem sağlık uygulaması sayılma riski.
- **İngilizce kısa açıklama:** `Write the thing you keep putting off. See only the first small move.`
- **Türkçe başlık:** `Minito: Ertelemeyi Bırak` (24 karakter). Önceki önerim "Ertelemeye Küçük Adım" idi, **vazgeçtim**: Google Play'de "adım" araması neredeyse tamamen adım sayar uygulamaları getiriyor.
- **Kısa açıklama:** `Günlerdir ertelediğin işi yaz, yalnızca ilk küçük hamleyi gör.`
- **İlk görsel:** "You're not lazy. The first step is too big." (Türkçede "Tembel değilsin. İlk adım fazla büyük.") ve altında tek bir gerçek adım.
- **Yorumlara cevap:** ilk üç ay her yoruma 24 saat içinde, kendi adınla.

### 5.3 Kapalı test: 25 kişi nereden?

| Kaynak | Hedef | Nasıl |
|---|---|---|
| Tanıdıklar | 8 | Tek tek mesaj. Gruba duyuru işe yaramaz |
| Üniversite | 8 | Bölüm grubu, kulüp, kütüphanede yüz yüze |
| Çevrimiçi topluluklar | 6 | Önce yöneticiden izin. **Yurt dışından en az 5 kişi buradan** |
| Geliştirici çevresi | 3 | Karşılıklı test |

Ücretli "12 testçi" hizmeti alma. Kullanmayan testçi ne Google'ı ikna eder ne sana bir şey öğretir.

**Davet mesajı:**

> Selam. Günlerdir ertelediğin bir iş var mı? Ben böyle anlar için bir uygulama yaptım: işi yazıyorsun, sana sadece ilk küçük hamleyi gösteriyor. 14 gün deneyecek 20 kişi arıyorum, Android gerekiyor. Beğenmen gerekmiyor, nerede bıraktığını söylemen yeter. Yazsam mı bağlantıyı?

### 5.4 iPhone: yaza bırakmıyoruz

Yurt dışı kararının en büyük teknik sonucu bu. RevenueCat verisinde yeni abonelik uygulamalarının yaklaşık **%77'si iOS'ta** açılıyor.

| Konu | Bilgi |
|---|---|
| Artısı | Google'daki "12 kişi, 14 gün" şartı Apple'da yok. İki mağazayı birlikte hazırlamak mantıklı |
| Bedeli | Apple Developer üyeliği yıllık ücretli, başvururken güncel fiyata bak. Mac gerekmiyor, derleme Expo'nun sunucusunda yapılır |
| Komisyon | Küçük geliştirici programına başvur: **%15** (yılda 1 milyon doların altı). Kendiliğinden gelmiyor, başvuru gerekiyor |
| Eksik | Uygulama iPhone'da **hiç denenmedi**. Bir iPhone ya da iPhone kullanan bir testçi şart |

## 6. Para ve vergi

### 6.1 Şirket kurmadan başlama: GVK mükerrer 20/B

Mağazadan kazanan gerçek kişiler için gelir vergisi istisnası var. Banka %15 keser, sınırın altında iş orada biter.

| Konu | Bilgi |
|---|---|
| 2026 sınırı | 5.300.000 TL. 2027 sınırı ocakta kontrol edilecek |
| Kimler | Yalnız gerçek kişiler. Şirket yararlanamaz |
| Kapsam | Uygulama satışı, abonelik ve mağaza üzerinden gelen reklam geliri. AdMob'u adıyla yazan resmî bir kaynak bulamadım |
| Kapsam dışı | Bir markayla doğrudan yaptığın anlaşma |
| Sınır aşılırsa | Yıllık beyanname gerekir. İstisnanın sürüp sürmediğinde **kaynaklar çelişiyor** |

**Sıra (Pro açılmadan önce, nisan):**

1. Dijital Vergi Dairesi'ne e-Devlet ile gir.
2. Dilekçelerim → Yeni Dilekçe → **"Sosyal İçerik Üreticiliği İstisna Belgesi Talebi"** (GVK Mük. 20/B).
3. Belge gelince bankaya götür, **yalnız bu iş için** bir hesap aç.
4. Bir ay içinde banka adını, şubeyi ve IBAN'ı aynı sistemden vergi dairesine bildir.
5. Google ve Apple ödeme profillerine bu IBAN'ı yaz. **Mağaza gelirinin tamamı** buraya gelmeli. Bir kısmı başka hesaba giderse istisna o dönem için bozulabilir.
6. Bu hesaba maaş, kira ya da harçlık girmesin. Belgeleri 5 yıl sakla.

**Mali müşavire soracakların:** Bağ-Kur doğar mı? Öğrenci, maaşlı ya da memur olmam bir şeyi değiştirir mi? OpenAI ve Supabase faturaları için sorumlu sıfatıyla KDV beyanı gerekir mi? Bu üçüne güvenilir kaynak bulamadım.

### 6.2 Destek programları: şimdi değil

| Program | Ne verir | Neden beklesin |
|---|---|---|
| TÜBİTAK BiGG 1812 | %3 hisse karşılığı 1.350.000 TL yatırım | Anonim şirket gerekiyor, 20/B biter. 2027-1 ön başvuruları Kasım–Aralık'ta kapandı |
| KOSGEB | İş geliştirmede 2.250.000 TL'ye kadar üst sınır | Şirket gerekiyor. 2027 takvimi açıklanmamıştı |

**Ne zaman?** Düzenli gelir varsa ve ikinci bir kişiye ihtiyaç duyuyorsan. BiGG için öğrenci ya da mezun olmak yetiyor. Üniversitenin teknoloji transfer ofisiyle tanışmak şimdiden bedava.

### 6.3 Gerçekçi hesap

Google'ın yeni ücreti Türkiye'de **31 Aralık 2026'da** başlıyor: aboneliklerde %10. Üstüne %5 ödeme altyapısı ücreti eklenip eklenmeyeceği Türkiye için açık değil.

#### Yurt dışı: senin hesabın

Fikrin şuydu: 6–7 dolarlık paket, bize 3 dolar kalsın, 1.000 kullanıcıda ayda 3.000 dolar. **Hesap tutuyor, tek düzeltmeyle: 1.000 kullanıcı değil, 1.000 ödeyen.**

| Paket [varsayım] | Mağaza payından sonra (%15) | Banka kesintisinden sonra (%15) | Aylık karşılığı |
|---|---|---|---|
| 6,99 $ aylık | 5,94 $ | **5,05 $** | 5,05 $ |
| 39,99 $ yıllık | 33,99 $ | **28,89 $** | 2,41 $ |

Dört kişiden biri aylık, üçü yıllık alırsa ortalama kişi başı ayda **yaklaşık 3 $** kalır. 1.000 ödeyen ≈ **ayda 3.000 $ ≈ 155.000 TL** (51,6 TL kurla). Yapay zekâ gideri kişi başı ayda birkaç sent, sunucu yaklaşık 25 $ sabit. Vergisi fiyata dahil ülkelerde (AB gibi) sana kalan daha az.

**1.000 ödeyene nasıl ulaşılır?**

| Hedef | İndirme (ödeme oranı %2,1) | Ayda sana kalan |
|---|---|---|
| 100 ödeyen | yaklaşık 4.800 | yaklaşık 300 $ |
| 300 ödeyen | yaklaşık 14.300 | yaklaşık 900 $ |
| **1.000 ödeyen** | **yaklaşık 48.000** | **yaklaşık 3.000 $** |

**Üç uyarı:**

1. **Ödeyenler ayrılır.** Bir yılın sonunda aylık abonelerin ortanca %8'i, yıllıkların %28'i kalıyor. Hepsi aylık olsaydı 1.000'de kalmak için her ay yaklaşık 9.000 yeni indirme gerekirdi. Yıllık plan bu yüzden öne konacak.
2. **Çoğu uygulama buraya gelmiyor.** Yeni abonelik uygulamalarının yalnız **%17'si** iki yıl içinde ayda 1.000 dolara ulaşıyor. İlk hedefimiz 1.000 değil, 100 ödeyen.
3. **Reklamla alınmaz.** Ücretsiz modelde bir indirme 60 günde ortanca 0,38 $ getiriyor. Bundan pahalıya alınan her indirme zarar. Büyüme içerikten gelecek.

**Fiyat neden 6,99 $?** Kuzey Amerika'da ortanca aylık fiyat 9,99 $, yıllık 39,99 $. Doğrudan rakip Ishi 3,99 $ ve 19,99 $. Biz ortadayız. 39,99 $ satmazsa ilk deneme 29,99 $ olur.

#### Türkiye: karşılaştırma için

```
₺499 yıllık → KDV çıkınca ₺416 → mağaza payı (%10–15) → banka kesintisi (%15) → sana ₺300–318
```

**Ayda ortalama ₺50.000 net için** yılda yaklaşık 1.900–2.000 yıllık abone gerekir:

| İndirenlerin ödeme oranı | Gereken yıllık indirme |
|---|---|
| %2,1 (dünya ortancası, ilk 35 gün) | yaklaşık 90–95 bin |
| %1 (Türkiye için temkinli [varsayım]) | yaklaşık 190–200 bin |

Supabase ve diğer giderler bu hesapta yok. **Bu yüzden iki şey planın merkezinde:** ücretsiz büyüyen içerik ve İngilizce sürüm.

### 6.4 Yayına kadar bütçe

| Kalem | Tutar |
|---|---|
| Google Play | 25 $ (yaklaşık 1.300 TL) |
| Alan adı | Birkaç yüz TL, yenilemesi daha pahalı |
| Supabase Pro, şubat ve mart | 50 $ (yaklaşık 2.600 TL) |
| OpenAI | Testte birkaç dolar |
| Avukat görüşmesi | Teklif al, en az iki kişiden |
| Marka, isteğe bağlı | Yaklaşık 12.650 TL |
| Apple, ocak ya da şubat | Yıllık üyelik, o gün bakılacak |
| AB temsilcisi, yazın | Teklif al. İkinci dalgadan önce |
| **Reklam** | **0.** Kapı koşulları master planın 8.3 bölümünde |

**Zarar sınırı:** yayından 90 gün sonra 7. gün geri dönüş %8'in altındaysa yeni para harcanmaz.

## 7. Rakipler ve öne geçme planı

### 7.1 App Store Türkiye, 26 Aralık 2026

| Uygulama | İlk sürüm | Puan sayısı | Öğrettiği |
|---|---|---|---|
| **Tiimo** | 2019 | 657 | 2025'in iPhone uygulaması. 3 milyondan fazla indirme. Kategorinin lideri, geniş bir planlayıcı |
| **Hop: DEHB Odak, Tek Adım** | Haziran 2026 | 3 | Fikri neredeyse aynı: tek adım, 2 dakikalık ilk hamle. Android'de de var |
| **Tinydo** | Kasım 2026 | 0 | Sesli anlatma, hatırlama, planlama, YKS örneği. Özellikçe zengin. Android'de ilk sonuçlarda göremedim |
| **Dopamin: DEHB Görev Yöneticisi** | Mayıs 2026 | 1 | Klasik görev listesi |
| **Patlat** | Ekim 2026 | 10 | Tek fikir, çok basit. Yeni olanlar içinde en çok puanı o almış |
| **Erteleme: To-Do & Focus** | Aralık 2026 | 0 | "Erteleme" adını ana isim yapmış, iki haftalık |

**Asıl ders:** Hop altı ayda 3 puan almış. Tinydo'nun zengin özellikleri ona henüz puan getirmemiş. Puan sayısı indirme sayısı değil, ama işaret açık: **özellik eklemek seni öne geçirmez.**

### 7.2 Nasıl öne geçeriz?

| # | Hamle | Neden işe yarayabilir |
|---|---|---|
| 1 | **İki mağaza birlikte** | Yurt dışında abonelik geliri iPhone ağırlıklı. Android ise Türkiye'deki testin zemini (telefonların yaklaşık %78'i) |
| 2 | **"Takıldım" ve hafıza** | Rakiplerin tanıtımında, durma nedenini sorup planı ona göre değiştiren görmedim |
| 3 | **Yorumdan plan serisi** | Ürünün kendisi içerik oluyor. Her videonun konusu izleyicinin gerçek işi |
| 4 | **İndirmeden deneme** | Sitedeki dört örnek şimdiden var. Sonra gerçek görev yazılabilen sürüm |
| 5 | **Güven** | Adını göndermeyen, izleyicisi olmayan, zor anda reklam göstermeyen uygulama. Bunu kanıtıyla söyle |
| 6 | **Dar kalmak** | İlaç, su, uyku, takvim yok. "Başlayamadığın an" var |

Ayda bir kez bu tabloyu yenileriz. Kendi puanımız ve geri dönüşümüz dışında kimseyi takip etmeye gerek yok.

### 7.3 App Store ABD, 26 Aralık 2026

| Arama | Gördüğüm | Anlamı |
|---|---|---|
| `task paralysis` | First Step, UnfreezeMe, Unblocked, Unstuck, Reduct: hepsi 2026'da çıkmış, **hepsi 0 puan** | Fikir çok, kazanan yok. Bu kelimeyi kimse sahiplenememiş |
| `procrastination` | Flora 83 bin, Focus Keeper 32 bin, one sec 24 bin puan. Yeniler 0–5 | Talep burada. Zirve büyük, altı boş |
| `ADHD task breakdown` | Tiimo 23 bin, Inflow 5,7 bin, neurolist 931 | Kalabalık ve sağlık tarafına yakın |
| `prokrastination` (Almanya) | Peachy 11, Slothy 1 puan | Almanca ileride boş bir alan olabilir |

**Ders Türkiye'dekiyle aynı, ölçeği büyük.** Bir yılda en az beş benzer uygulama çıkmış ve hiçbiri tek puan bile alamamış. Farkı uygulama değil, onu duyuran yapacak. İçerik işi en az kod kadar ciddi.

## 8. Pazarlama

### 8.1 Duygu: ne söylüyoruz, ne söylemiyoruz?

Erteleyen kişi zaten kendini suçluyor. Türkiye'de buna "tembelsin", "istesen yaparsın" cümleleri ekleniyor. Minito bu cümlelerin karşısında durur.

| Söyle | Söyleme |
|---|---|
| "Tembel değilsin. İlk adım fazla büyük." | "Hayatını değiştir" |
| "Bir bardağı lavaboya koy. Sadece bir tane." | "Verimliliğini 10 katına çıkar" |
| "Burada bırakabilirsin." | "Serini bozma!" |
| "Ben de bu e-postayı üç gün erteledim." | "Uzmanlar öneriyor" (öneren yoksa) |

**Kural:** kimseye tanı koyma, acıyı kullanma, sahte yorum ve sahte geri sayım yapma.

### 8.2 Kanallar

**Dil kararı:** videoların dili **İngilizce**. Aynı çekime Türkçe altyazı ya da ikinci ses eklenir, ayrı hesapta durur. İki dili tek hesapta karıştırma: algoritma kime göstereceğini bilemez.

| Yurt dışı kanalı | Ne yapılır | Dikkat |
|---|---|---|
| **TikTok, Reels, Shorts** | "Tell me what you're avoiding. I'll give you the first step." serisi. El, ekran, ses yeter | Aksan sorun değil, anlaşılmamak sorun. Altyazı şart |
| **Reddit** | Önce iki hafta yalnız yardım et. Sonra izin veren toplulukta kurucu olarak anlat | Çoğu topluluk tanıtımı yasaklıyor. Kuralı okumadan yazma |
| **Product Hunt** | Yayından 2–3 hafta sonra, tek seferlik | Bir günlük ilgi getirir, düzenli kullanıcı değil |
| **Sitedeki deneme** | İngilizce giriş sayfası, dört örnek görev | İngilizce ekran görüntüsü eklenecek |

**Türkiye kanalları**, kapalı test ve Türkçe hesap için:

| Kanal | Türkiye'de erişim | Ne için |
|---|---|---|
| **Instagram Reels** | 62,3 milyon | Ana kanal |
| **TikTok** | 44,9 milyon, 18+ | Aynı video, ayrı yükleme |
| **YouTube Shorts** | 57,9 milyon | Aynı video. Aramada uzun yaşar |
| **X ve LinkedIn** | LinkedIn 21 milyon üye | "Tek başıma uygulama yapıyorum" günlüğü. Basın ve geliştirici çevresi |
| **WhatsApp ve Telegram grupları** | – | Üniversite ve sınav grupları, yönetici izniyle |

Rakamlar reklam erişimidir, günlük kullanıcı değildir. **Haftada 3 video, 8 hafta, ara vermeden.** İlk 10 video tutmayacak, bu normal.

### 8.3 İlk 10 video

**İngilizce açılış cümleleri:** 1. "If you haven't opened that file in three days, this is for you." · 2. "The rule is one cup. Just one." · 3. "What are you avoiding? Comment it, I'll give you the first step." · 5. "Lazy and stuck are not the same thing." · 6. "I put off making this app too." · 9. "Stuck on a step? It asks you why." Türkçeleri aşağıda.

Hepsi 15–30 saniye. Yüzün görünmek zorunda değil: el, ekran ve ses yeter.

| # | İlk cümle | Devamı |
|---|---|---|
| 1 | "Tez dosyasını üç gündür açamıyorsan bu senin için." | Dosyayı açma adımı, canlı |
| 2 | "Mutfak bu halde. Tek kural: bir bardak." | Hızlandırılmış önce ve sonra |
| 3 | "Neyi erteliyorsun? Yaz, ilk adımını söyleyeyim." | Seriyi başlatan soru |
| 4 | "Birisi 'annemi aramam lazım' yazmış." | Yorumdan gerçek plan |
| 5 | "Tembellik ile başlayamamak aynı şey değil." | Tek cümlelik fark, iddia yok |
| 6 | "Bu uygulamayı yapmayı da erteledim." | Kendi hikâyen |
| 7 | "KPSS kitabını aç. Çalışma, sadece aç." | 10 saniyelik hamle |
| 8 | "Uygulamam bugün bunu yanlış yaptı." | Hatayı göster, düzelt |
| 9 | "Bir adımda takılırsan nedenini soruyor." | "Takıldım" özelliği |
| 10 | "İlk 100 kişi en çok neyi ertelemiş?" | Yalnız izin verenlerin anlattıkları. Kullanıcı verisinden metin **okunmaz** |

**Ölçü:** izlenme değil, kaydetme ve "ilk adımımı söyle" yorumları.

### 8.4 Nereye gitmeli? Yüz yüze

1. **Kendi üniversiten ya da en yakını.** Kütüphane çıkışında 10 kişiyle konuş. Soru aynı: "Bugün neyi erteledin?"
2. **Öğrenci kulüpleri:** psikoloji, yazılım, girişimcilik. Satış sunumu değil, "Başlayamama atölyesi" öner: herkes bir işini yazar, 10 dakikada ilk adımını yapar.
3. **Üniversitenin psikolojik danışma birimi.** Öneri isteme, metinleri okuyup rahatsız edici bir şey var mı diye bakmalarını rica et.
4. **Teknoloji transfer ofisi ve kuluçka merkezi.** Ücretsiz mentorluk ve çevre.
5. **Webrazzi Arena.** 2026 başvurusu ağustosta açılıp 18 Eylül'de kapandı. Ağustos 2027'yi takvime yaz, daha önce tanıtılmamış girişimleri tercih ettiklerini de.

**Kulübe mesaj:**

> Merhaba, ben {isim}. Ertelediği işe başlayamayanlar için bir uygulama geliştiriyorum. Üyelerinizle 40 dakikalık ücretsiz bir "başlama atölyesi" yapmak isterim: herkes ertelediği bir işi seçiyor, orada ilk adımını atıyor. Satış yok, uygulamayı indirmek şart değil. Uygun olur mu?

### 8.5 İçerik üreticileri

Büyük hesap arama. **5–30 bin takipçili**, erteleme, öğrencilik ya da DEHB'yi kendi hayatından anlatan 10 kişi listele. Türkçe toplulukları aradım, güvenilir bir isim listesi çıkmadı. Listeyi elle yapmak gerekiyor.

> Merhaba {isim}, {belirli video} videonu izledim, {gerçek bir ayrıntı} kısmı bende de aynen var. Başlayamadığım anlar için bir uygulama yaptım. Bir hafta kullanıp nerede kötü olduğunu söyler misin? Paylaşman gerekmiyor.

**Yasal kural:** 1 Ağustos 2026'dan beri para, **ücretsiz ürün** ya da davet karşılığı paylaşımda "reklam", "iş birliği" gibi açık bir ibare zorunlu. Birine ömür boyu Pro verirsen ve paylaşırsa ibare gerekir.

### 8.6 Takvim, Türkiye'ye göre

| Dönem | An | Mesaj |
|---|---|---|
| Ocak | Yeni yıl, üniversite finalleri | "Büyük hedef yok. Bugün bir sayfa." |
| 8 Şubat – 8 Mart | Ramazan, ardından bayram (9–11 Mart). **Kapalı testle çakışıyor**, testçiler daha düzensiz kullanabilir | Az paylaşım, sakin dil. Akşam saatleri |
| Mart, bayramdan sonra | Yayın | "Başlayamadığın an için yaptım" |
| Mayıs – Haziran | Finaller, bitirme projeleri | "Dosyayı aç, yazma" |
| Eylül | KPSS, okula dönüş | "Kitabı aç, çalışma" |
| Ekim | DEHB farkındalık ayı | Eğitici içerik, tedavi iddiası yok |

## 9. İş paketleri: kim, ne, ne durumda

Tek seferde yapmak kaliteyi düşürür. Her paket bitince denetlenir, sonra yenisi başlar.

| Paket | İçerik | Kim | Durum |
|---|---|---|---|
| **P1. Site ve yasal metinler** | 10 sayfa, uygulama bağlantıları, tıbbi uyarı | Ben | **Hazır.** Bilgilerin ve avukat bekleniyor |
| **P2. AI ölçümü ve canlıya alma** | Aşağıdaki komut, sonuçlara bakma, sunucu güncelleme | Sen çalıştırırsın, ben değerlendiririm | **Ölçüm geçti.** Canlıya alma onayın bekleniyor |
| **P3. İsim ve alan adı** | Bölüm 3.1 ve 3.2 | Sen | İsim bakıldı, engel görünmüyor. Sırada alan adı |
| **P4. Hesap güvenliği** | Parola sıfırlama, e-posta doğrulama, bot koruması, misafir girişi | Ben. Alan adı, Resend ve Turnstile hesapları senden | **Parola sıfırlama kodda hazır**, kapalı duruyor. Gerisi alan adını bekliyor |
| **P5. Geri dönüş** | Tek seferlik hatırlatıcı, 60 saniyelik ilk açılış | Ben | P4'ten sonra |
| **P6. Ölçüm** | Kendi sunucumuzda olay kaydı, Sentry, uyarı kanalı | Ben. Sentry ve Discord hesabı senden | Testten önce |
| **P7. Mağaza ve test** | Görseller, metinler, formlar, 25 testçi | Birlikte | Şubat |
| **P8. Seni tanıyan plan** | Takılma nedenlerinden öğrenme | Ben | Test sürerken |
| **P9. Pro** | Abonelik, 2 sayfada reklam | Ben. Vergi adımları sende | Nisan |
| **P10. İngilizce ve iOS** | Metin denetimi, kriz hatları, iPhone denemesi, İngilizce mağaza ve içerik | Birlikte | **Öne alındı, P7 ile birlikte.** Metinler ve kriz hatları yapıldı |

**P2 komutu.** Anahtarı sorar, yalnız o terminalde kullanır, dosyaya yazmaz:

```powershell
$env:OPENAI_API_KEY = Read-Host "OpenAI anahtarı"; npm run eval:unstick; npm run eval:ai
```

### Senin haftalık ritmin

| Gün | İş | Süre |
|---|---|---|
| Pazartesi | Geçen haftanın üç sayısına bak: ilk adım, geri dönüş, yorum | 20 dk |
| Salı | 3 video çek | 90 dk |
| Çarşamba, cuma, pazar | Birer video yayınla, yorumlara cevap ver | 30'ar dk |
| Perşembe | Bir kullanıcıyla konuş | 30 dk |

### Senin için de geçerli olan kural

Yayın günü büyük ihtimalle sessiz geçecek. Bu başarısızlık değil, herkesin ilk günü. Kendini indirme sayısıyla değil, o hafta konuştuğun kişi ve yayınladığın video sayısıyla ölç. Bunlar senin elinde.

## 10. Kaynaklar

Resmî sayfaları kendim okudum ya da okuttum. "İkincil" yazanlar haber, blog ya da danışmanlık sitesi.

- **Google:** [test kuralı](https://support.google.com/googleplay/android-developer/answer/14151465) · [yeni ücretler](https://support.google.com/googleplay/android-developer/answer/16954621) · [hesap türü](https://support.google.com/googleplay/android-developer/answer/13634885) · [kayıt](https://support.google.com/googleplay/android-developer/answer/6112435) · [görünen bilgiler](https://support.google.com/googleplay/android-developer/answer/10841920) · [sağlık içeriği](https://support.google.com/googleplay/android-developer/answer/16679511) · [sağlık formu](https://support.google.com/googleplay/android-developer/answer/14738291)
- **Altyapı:** [Supabase fiyat](https://supabase.com/pricing) · [Supabase e-posta sınırı](https://supabase.com/docs/guides/auth/auth-smtp) · [Supabase DPA](https://supabase.com/legal/dpa) · [Resend](https://resend.com/pricing) · [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) · [Cloudflare e-posta](https://developers.cloudflare.com/email-routing/)
- **OpenAI:** [hizmet sözleşmesi](https://openai.com/policies/services-agreement/) · [DPA](https://openai.com/policies/data-processing-addendum/) · [veri saklama](https://developers.openai.com/api/docs/guides/your-data)
- **Vergi (ikincil):** [Neuros](https://neuros.com.tr/rehberler/mobil-uygulama-vergi-istisnasi) · [Ar-Ge Tek Denetim](https://argetekdenetim.com/mobil-uygulama-gelirleri-vergi-muhasebe-2026-rehber/)
- **KVKK (ikincil):** [standart sözleşme](https://mertcanturan.av.tr/icerik/yurt-disina-veri-aktarimi-standart-sozlesme/) · [ceza aralığı](https://nettacompany.com/blog/kvkk-yurt-disina-veri-aktarimi-sunucunuz-yurt-disindaysa) · [VERBİS sınırları](https://www.alomaliye.com/2026/01/13/kisisel-verileri-koruma-kurulunun-2025-1572-sayili-kararinin-uygulama-esaslari/)
- **Reklam kuralı:** [Ticaret Bakanlığı](https://ticaret.gov.tr/haberler/ticaret-bakanligindan-sosyal-medyada-seffaf-reklam-donemi)
- **Marka ve alan adı:** [TÜRKPATENT ücretleri](https://www.turkpatent.gov.tr/marka-islem-ucretleri) · [belgesiz .tr](https://shiftdelete.net/com-tr-alan-adi-nasil-alinir) (ikincil) · [fiyatlar](https://www.karekod.org/blog/domain-fiyatlari/) (ikincil). Boşluk durumu 26 Aralık'ta kayıt sorgusuyla bakıldı, ayrılmış değil
- **Pazar:** [Digital 2026 Turkey](https://datareportal.com/reports/digital-2026-turkey) · [Android payı, StatCounter](https://gs.statcounter.com/os-market-share/mobile/turkey) · [Türk uygulamalarının geliri](https://quasa.io/tr/media/turk-mobil-uygulama-gelirinin-yuzde-89u-yurt-disindan-geliyor) (ikincil, RevenueCat verisi) · [ödeme oranı, RevenueCat](https://www.revenuecat.com/state-of-subscription-apps-2026-productivity)
- **Yurt dışı:** [abonelik verileri, RevenueCat 2026](https://www.revenuecat.com/state-of-subscription-apps) ve [özeti](https://arpubrothers.com/blog/revenuecat-subscription-app-report-2026/) (ikincil; kalma oranları ve ortanca fiyatlar otomatik özetten, raporun kendisinden teyit edilmeli) · [GDPR madde 27](https://gdpr-info.eu/art-27-gdpr/) · [Apple küçük geliştirici programı](https://developer.apple.com/app-store/small-business-program/) · [Apple AB satıcı kuralı](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
- **Kriz hatları:** [ABD](https://988lifeline.org/) · [Kanada](https://988.ca/) · [İngiltere ve İrlanda](https://www.samaritans.org/how-we-can-help/contact-samaritan/) · [Avustralya](https://www.lifeline.org.au/) · [Yeni Zelanda](https://1737.org.nz/)
- **Rakipler:** [Tiimo](https://apps.apple.com/tr/app/id1480220328) · [Hop](https://apps.apple.com/tr/app/id6779776126) · [Tinydo](https://apps.apple.com/tr/app/id6824203447) · [Dopamin](https://apps.apple.com/tr/app/id6765635710) · [Patlat](https://apps.apple.com/tr/app/id6810761516) · [Erteleme](https://apps.apple.com/tr/app/id6823660515)
- **Destekler (ikincil):** [BiGG 2027-1](https://ankaratto.com/tr/haberler/tubitak-1812-yatirim-tabanli-girisimcilik-destek-programi-2027-1-cagri-donemi-kapsaminda-son-basvuru-tarihi-27-kasim-2026-olarak-guncellendi) · [KOSGEB](https://www.secretcv.com/blog/yazi/2027-kosgeb-hibe-destegi-nasil-alinir-2636)
- **Etkinlik ve sınav:** [Webrazzi Arena 2026](https://webrazzi.com/2026/08/17/webrazzi-arena-2026-basvurulari-acildi/) · [ÖSYM 2027 takvimi](https://www.takvim.com.tr/egitim/2027-osym-sinav-takvimi-aciklandi-yks-kpss-ales-ve-tus-ne-zaman-6542155) (ikincil) · [2027 Ramazan](https://www.dunya.com/gundem/2027-ramazan-ayi-baslangici-2027de-ramazan-ayi-ne-zaman-baslayacak-haberi-830140) (ikincil)
