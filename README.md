# Savrul! – Android ve iOS uygulaması

Bu klasör oyunu Capacitor ile telefona uygulama olarak kurmak için hazırlandı.
Oyunun kendisi `www/` klasöründe; yazı tipleri de içinde olduğu için internetsiz çalışır.

## Bir kere kurulacaklar
Proje Capacitor 8 kullanır (Android hedefi API 36 / Android 16, en düşük Android 7.0).
- Node.js 22 veya üstü
- Android için: JDK 21 ve Android SDK 36 (Android Studio Otter 2025.2.1 veya üstü ya da yalnızca komut satırı araçları)
- iOS için Mac ve Xcode 26 veya üstü. Paketleri Swift Package Manager kurar.

## Kurulum ve testler

Node.js 22 veya üstüyle depo kökünde çalıştırın.

```sh
npm run verify
npx playwright install chromium
npm run test:browser
```

`verify` kökteki ve `server/signal` altındaki kilit dosyalarından temiz kurulum yapar, ardından tüm Node testlerini çalıştırır. Sonraki denemelerde `npm test` yeterlidir. Sunucu bağımlılıkları eksikse testler hata verir. Android yayın betiği aynı doğrulamayı kullanır.

Tarayıcı testleri Chromium’da geçici bir yerel sunucu açar. Yüklü Chromium’u seçmek için `CHROMIUM_PATH=/usr/bin/chromium npm run test:browser` kullanılabilir. İlk açılış, lig ödemesi, maç saati, 15 arena, 15 kamp bölümü ve iki yerel sekme arasındaki oda sınanır. Telefonlar arası bağlantı ve mağaza kontrolleri [mobil devir notunda](docs/mobil-devir.md) yer alır.

Yayına hazırlık için [sunucu güncellemesini](docs/cevrimici-sunucu.md#lig-ödülleri-ve-yeniden-başlatma) önce uygulayın. Ardından [iOS 1.3 kontrol listesini](docs/magaza/surum-1.3.md) izleyin.

## İsteğe bağlı oyuncu hesabı

**Profil → Giriş yap** üzerinden web ve Android’de Google, iOS’ta Google ve Apple kullanılabilir. Giriş oyuncu adını, sıralamayı ve ligi taşır. Coin, kamp ve atölye mevcut cihaz ve iCloud kayıt düzeninde kalır. Kimlik ayarları olmadan oyun misafir olarak çalışır.

[Google ve Apple kurulumunu ve test adımlarını inceleyin](docs/giris.md).

## Android
```
npm ci
npx cap sync android
npx cap open android
```
Android Studio açılınca yeşil ▶ düğmesiyle telefona veya emülatöre kurun.
Mağaza için: Build > Generate Signed App Bundle.

Hazır olanlar: yatay ekran kilidi, uygulama ikonu ve açılış ekranı (`assets/` klasöründen üretildi).

## iOS (Mac üzerinde)
iOS projesi `ios/` klasöründe hazır (Swift Package Manager, CocoaPods gerekmez).
[Mac kurulum adımlarını](docs/ios-mac.md) izleyin.
```
npm ci
npx cap sync ios
npx cap open ios
```
Xcode'da "Signing & Capabilities" bölümünden kendi Apple hesabınızı (Team) seçin.
Yatay ekran, gizli durum çubuğu, ikon ve açılış ekranı projede ayarlı.

## Oyunu güncellemek
`www/` içindeki dosyaları değiştirin, sonra `npx cap sync` çalıştırın.

## Uygulama kimliği
Uygulama kimliği `com.savrul.oyun` (Android `applicationId` ve iOS Bundle ID).
Mağazaya yüklendikten sonra değiştirilemez.

## Uygulamada otomatik çalışanlar
- Titreşim: Ayarlar'daki Hafif/Güçlü seçimi gerçek titreşim motorunu kullanır (Haptics).
- Ekran yatay kilitlenir, durum çubuğu gizlenir.
- "Tam ekran" düğmesi uygulamada gizlenir.

## Mağaza görselleri
`store/` klasöründe 1920×1080 boyutunda 5 ekran görüntüsü var.
Google Play yatay oyunlar için 16:9 ekran görüntüsü kabul eder.
App Store için Xcode simülatöründen ayrıca 6,7 inç ekran görüntüsü almanız gerekir.

## Profil ve oda ayarları

[Lobide](docs/menuler/lobi-mobil.webp) adının yanındaki kaleme veya profil kartına
dokunarak [profilini](docs/menuler/profil.webp) açabilirsin. Adını değiştirebilir,
karakterini veya 12 portreden birini seçebilirsin. **Çevrimiçi → Oda kur → Seç** ekranında
[15 arena ve rastgele harita](docs/menuler/oda-haritalari.webp) bulunur.
Oda haritanı değiştirdiğinde Özel Maç seçimin korunur.

## Maç sonu

[Podyum ve sıralama](docs/menuler/mac-sonu.webp) · [Telefonda rövanş](docs/menuler/mac-sonu-mobil.webp) · [Çevrimiçi maç](docs/menuler/mac-sonu-oda.webp)

Maç bitince podyumda ilk üç oyuncuyu, sıralamada herkesin KO ve düşüş sayılarını
görebilirsin. Ödül şeridine dokunarak kazandığın Hamur Coin, XP ve hamurun
ayrıntılarını açabilirsin. Ödüller maç sonunda otomatik eklenir.

Bir tekrar kaydedildiyse **En iyi an** düğmesiyle izleyebilirsin. Çevrimiçi maçta
rövanşı oda kurucusu başlatır. Kamp alanında kazandığın maçtan sonra sıradaki
bölüme geçebilirsin.

## Hamur Atölyesi

[Karakterler](docs/menuler/hamur-karakterler.webp) · [Şapkalar](docs/menuler/hamur-sapkalar.webp) · [Oyuncaklar ve eklentiler](docs/menuler/hamur-oyuncaklar.webp)

**Karakter → Hamur dostları** bölümünden Mırmır, Vızvız, Çıtır veya Pofin’i ücretsiz
seçebilirsin. Gözleri, saçları ve aksesuarları değiştirebilir, tasarımını kaydedip kodla
paylaşabilirsin. Öğrendiğin yeteneklerin simgeleri tezgâhın solunda görünür.

**Karakter → [Baş üstü](docs/menuler/bas-ustu.webp)** bölümünden kuş, yıldız, papatya,
tüy, şimşek veya kar tanelerini ücretsiz seçebilirsin. **Hepsi** altı süsü birlikte
[başının üzerinde döndürür](docs/menuler/bas-ustu.gif). **Yok** ile süsleri kaldırabilirsin.
Şapkan ve diğer giysilerin değişmez. Seçimin tasarımına ve paylaşım koduna kaydedilir.
Çevrimiçi maçta kendi tasarımını kullanmak için **Atölyem**’i seç.
Cihazın hareketi azalt ayarı açıkken süsler sabit durur.

**Silahlar** bölümünde on oyuncak var. Sakız Balığı’nın topları yüzeyden seker,
Şeker Çarkı isabet etmezse geri döner, Bulut Bandosu dalga çizerek ilerleyen notalar çıkarır.
[Gül Yayı](docs/menuler/gul-yayi.webp) hafif bir kavis çizen gül okları atar.
İsabet yerinde papatyalar açar. Bahar yeli eklentisi her seviyede menzili %10 artırır.
Sandıktan çıkan yay 10 kez kullanılabilir. Her pil seviyesi 2 kullanım daha ekler.
Bu dört oyuncağı da maç sandıklarında, antrenmanda ve [çevrimiçi başlangıç seçiminde](docs/menuler/gul-yayi-oda.webp) bulabilirsin.

Tezgâhın altındaki **0–3** düğmeleri kademeleri ücretsiz gösterir. **Atış dene** görünen kademeyle
antrenmanı açar, **Karşılaştır** iki kademeyi yan yana koyar. **Yükselt** önce şimdiki ve sonraki seviyeyi
gösterir, yeşil düğmeye basınca satın alır. Her oyuncağın özel yeteneğini
farklı bir parça temsil eder. Sakız Balığı’na yüzgeç, Bulut Bandosu’na nota takılır.
Yıldız hasarı, pil ise süre ve kullanım sayısını artırır. Her hasar seviyesi %8 hasar ekler.
Sandık oyuncağının başlangıç süresi 45 saniyedir. Her pil seviyesi 10 saniye ekler.
Süre veya kullanım hakkı bitince tabancaya dönersin.

Güç yükseltmeleri bilgisayara karşı Hızlı Oyna ve Özel Maç’ta etkindir. Antrenmanda
satın aldığın yükseltmelerle on oyuncağı da deneyebilirsin. Çevrimiçi ve aynı cihazda iki kişilik maçlarda yalnızca
görünüş ve kaplamalar korunur. Çevrimiçi bir odada 2–5 oyuncu yer alabilir.
Karakter ve silahını seçtikten sonra oda açabilir veya 5 karakterli kodla katılabilirsin.

[Ödül kutuları](docs/menuler/odul-kutulari.webp) sekmesinde galibiyet, KO, kamp ve
günlük görev ödüllerini görebilirsin. Kutulara dokunarak koşulları oku ve ilgili
oyun ekranına geç. Kazandığın Coin’ler otomatik eklenir. Ödüllü reklam da bu sekmededir.

[Dükkân](docs/menuler/dukkan.webp) yalnızca 100, 300 ve 800 Hamur Coin paketlerini
ve satın alma işlemlerini içerir. Bir paket için mağazadan fiyat gelene kadar o paketi satın alamazsın.

### Arena ipuçları

[Pervanenin önündeki oklar](docs/menuler/arena-destek.webp) rüzgârın yönünü gösterir.
Testere kesik çizgiyi izler. [Dikenler ve lav](docs/menuler/arena-tuzaklari.webp)
yalnızca platforma bastığında etkili olur. Kalkan veya atılma sırasında tuzak hasarı almazsın.

Hızlı Oyna, Özel Maç ve çevrimiçi maçlarda canın liderden azsa portrendeki yeşil
kalp destek seviyeni gösterir. Daha az savrulursun ve geri döndüğünde daha uzun
süre korunursun. Yeşil paraşütlü sandık sana yakın bir yere inmeye çalışır.
Sandığı ilk dokunan oyuncu alır.

### Ödüllü reklam ve Coin paketlerini etkinleştirme

- Play Console ve App Store Connect’te `savrul_coin_100`, `savrul_coin_300`,
  `savrul_coin_800` ve `savrul_hamur_karti` tüketilebilir ürünlerini tanımla ve RevenueCat’e bağla.
  Mağaza fiyatları uygulamada ürün listesinden okunur.
- Önerilen fiyatlar (temel ülke ABD, Türkiye elle ayarlanır):
  `savrul_coin_100` $0.99 / ₺29,99 · `savrul_coin_300` $2.49 / ₺69,99 ·
  `savrul_coin_800` $4.99 / ₺139,99 · `savrul_hamur_karti` $2.99 / ₺79,99.
  App Store inceleme ekran görüntüleri: `docs/magaza/`.
- `www/coin-config.js` platformların herkese açık RevenueCat SDK anahtarlarını ve yayın reklam birimlerini içerir. Uygulama mağazası ve AdMob hesaplarında bu değerleri doğrulayın. Gizli anahtarları depoya eklemeyin.
- Debug derlemeleri Google’ın örnek uygulama ve ödüllü reklam kimliklerini kullanır. Release için Android’de `android/app/build.gradle` veya `-PsavrulAdMobAppId=...`, iOS’ta Release yapılandırmasındaki `SAVRUL_ADMOB_APP_ID` geçerlidir. Depodaki Release değerleri yayıncıya özgüdür.
- Satın almalar için Apple Sandbox veya Google Play lisans test hesabı kullanın. Reklam testi satın alma ortamını değiştirmez.
- AdMob’da ilgili gizlilik ve mesaj ayarlarını yapılandır. Uygulama ödüllü reklamdan
  önce UMP izin durumunu kontrol eder. Tamamlanan reklam 20 Coin verir.
- `npm run verify` ve `npx cap sync` çalıştır. Gerçek cihazda mağaza test hesabı ve
  AdMob test reklamıyla tamamlanan, iptal edilen ve bekleyen işlemleri dene.

Atölye bakiyesi ve daha önce işlenen işlem kimlikleri bu sürümde cihazın yerel
kaydındadır. Hesaplar arası eşitleme ve sunucu tarafı Coin cüzdanı için ayrı servis
gerekir. iOS’ta iCloud yetkisi ve kullanılabilir bir yedek varsa kayıt geri yüklenebilir. Birden fazla cihazın harcamaları tek bir bakiyede uzlaştırılmaz.
