# Minito web sitesi

Tanıtım sayfası, gizlilik politikası, kullanım koşulları, hesap silme ve destek sayfaları. Türkçe ve İngilizce.
Çerez, izleyici, JavaScript ve dış kaynak yok.

| Komut | Ne yapar |
|---|---|
| `npm run site:build` | Taslak üretir. Eksik bilgiler sarı görünür, arama motorlarına kapalıdır |
| `npm run site:release` | Yayın sürümü. `config.json` içinde eksik varsa durur ve hangisi olduğunu söyler |

Çıktı `site/dist/` klasörüdür.

## config.json

| Alan | Ne yazılır | Zorunlu |
|---|---|---|
| `domain` | Alan adı, `https://` olmadan | Evet |
| `contactEmail` | Destek ve KVKK başvuru adresi | Evet |
| `operatorName` | Veri sorumlusu: adın soyadın ya da şirket unvanı | Evet |
| `legalUpdated` | Metinlerin yürürlük tarihi, `2027-02-01` biçiminde | Evet |
| `transferBasis` | Yurt dışına aktarımın hukuki dayanağı, iki dilde. **Hukukçu onayıyla yazılır** | Evet |
| `playUrl` | Google Play bağlantısı | Hayır |
| `testUrl` | Kapalı teste katılma bağlantısı | Hayır |

Sayfa adresleri `src/lib/site/pages.json` dosyasından gelir. Uygulama da aynı dosyayı kullanır, böylece uygulamadaki bağlantı ile site birbirinden kopamaz.

Yayından önce doğru olması gerekenler: `MINITO_TURKIYE_REHBERI.md`, bölüm 4.4.
