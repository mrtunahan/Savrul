# Savrul! – Android ve iOS uygulaması

Bu klasör oyunu Capacitor ile telefona uygulama olarak kurmak için hazırlandı.
Oyunun kendisi `www/` klasöründe; yazı tipleri de içinde olduğu için internetsiz çalışır.

## Bir kere kurulacaklar
- Node.js 18 veya üstü
- Android için: Android Studio
- iOS için: bir Mac, Xcode ve CocoaPods (`sudo gem install cocoapods`)

## Android
```
npm install
npx cap sync android
npx cap open android
```
Android Studio açılınca yeşil ▶ düğmesiyle telefona veya emülatöre kurun.
Mağaza için: Build > Generate Signed App Bundle.

Hazır olanlar: yatay ekran kilidi, uygulama ikonu ve açılış ekranı (`assets/` klasöründen üretildi).

## iOS (Mac üzerinde)
```
npm install
npx cap add ios
npm run icons
npx cap sync ios
npx cap open ios
```
Xcode'da "Signing & Capabilities" bölümünden kendi Apple hesabınızı seçin.
Sadece yatay çalışması için: proje ayarları > General > Device Orientation'da yalnızca
Landscape Left ve Landscape Right işaretli kalsın.

## Oyunu güncellemek
`www/` içindeki dosyaları değiştirin, sonra `npx cap sync` çalıştırın.

## Uygulama kimliği
`capacitor.config.json` içindeki `appId` şimdilik `com.ornek.savrul`.
Mağazaya göndermeden önce kendinize ait bir kimlikle değiştirin (örnek: `com.sirketadi.savrul`).

## Uygulamada otomatik çalışanlar
- Titreşim: Ayarlar'daki Hafif/Güçlü seçimi gerçek titreşim motorunu kullanır (Haptics).
- Ekran yatay kilitlenir, durum çubuğu gizlenir.
- "Tam ekran" düğmesi uygulamada gizlenir.

## Mağaza görselleri
`store/` klasöründe 1920×1080 boyutunda 5 ekran görüntüsü var.
Google Play yatay oyunlar için 16:9 ekran görüntüsü kabul eder.
App Store için Xcode simülatöründen ayrıca 6,7 inç ekran görüntüsü almanız gerekir.
