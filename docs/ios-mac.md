# iOS derlemesi (Mac)

## Bir kere kurulacaklar
- Xcode 26 veya üstü (App Store'dan). İlk açılışta ek bileşenleri kurmasına izin ver.
- Node.js 22 (`brew install node@22` ya da nodejs.org).
- Apple Developer Program üyeliği (yıllık). Sign in with Apple ve iCloud yetkileri için bu yetkileri destekleyen bir takım seçin.

## Projeyi al ve aç
```
git clone https://github.com/mrtunahan/Savrul.git
cd Savrul
npm ci
npx cap sync ios
npx cap open ios
```
`npx cap sync ios` oyun dosyalarını (`www/`) iOS projesine kopyalar. Oyunda her değişiklikten sonra tekrar çalıştır.
Xcode açılınca eklenti paketlerini (Swift Package Manager) kendisi indirir; ilk seferde birkaç dakika sürebilir.

## İmza
1. Sol listede **App** projesi > **App** hedefi > **Signing & Capabilities**.
2. **Automatically manage signing** açık kalsın, **Team** olarak Apple hesabını seç.
3. Bundle Identifier: `com.savrul.oyun` (Android ile aynı; değiştirme).
4. Uygulama içi satın alma için **+ Capability** > **In-App Purchase** ekle.
5. **Sign in with Apple** ve **iCloud → Key-value storage** yetkilerini takımın imza profilinde doğrula. İkisi de `App/App.entitlements` içinde tanımlı.
6. Google’ın iOS istemcisi Debug ve Release için tanımlı. İstemci değişirse [giriş kılavuzundaki](giris.md) adımları izle. Gerçek cihazda Google hesabını seçtikten sonra Savrul’a döndüğünü ve Profil ekranında **Hesabım** düğmesini gördüğünü doğrula.

## Telefonda dene
iPhone'u kabloyla bağla, Xcode'un üst çubuğunda cihazı seç ve ▶ ile çalıştır.
İlk seferde telefonda Ayarlar > Genel > VPN ve Aygıt Yönetimi'nden geliştiriciye güven.

## App Store'a gönder
1. App Store Connect'te `com.savrul.oyun` kimliğiyle uygulama kaydı aç.
2. Xcode'da cihaz yerine **Any iOS Device (arm64)** seç.
3. App hedefi > General: **Version** (ör. 1.0.0) ve **Build** (her yüklemede artır).
4. **Product > Archive**, sonra açılan pencerede **Distribute App > App Store Connect**.
5. Derleme birkaç dakika içinde App Store Connect > TestFlight'ta görünür.

## Projede hazır olanlar
- Yalnızca yatay ekran (iPhone ve iPad), tam ekran, gizli durum çubuğu.
- Uygulama ikonu ve açılış ekranı (`assets/` klasöründen üretildi).
- Şifreleme beyanı (`ITSAppUsesNonExemptEncryption = NO`): her yüklemede soru sorulmaz.
- AdMob için `GADApplicationIdentifier` ve Google'ın SKAdNetwork kimliği.

## Yayından önce değiştirilecekler
- **AdMob uygulama kimliği:** App hedefi > Build Settings > arama kutusuna `SAVRUL_ADMOB_APP_ID`
  yaz, değeri AdMob'daki **iOS** uygulamasının kimliğiyle değiştir (`ca-app-pub-...~...`).
  Şu anki değer Google'ın test kimliğidir.
- **`www/coin-config.js` > `ios`:** RevenueCat'in herkese açık iOS anahtarı (`appl_...`)
  ve AdMob iOS ödüllü reklam birimi kimliği (`ca-app-pub-.../...`).
- App Store Connect'te `savrul_coin_100`, `savrul_coin_300`, `savrul_coin_800` ve
  `savrul_hamur_karti` tüketilebilir ürünlerini tanımla, RevenueCat'e bağla.
- App Store Connect > App Privacy: reklam kimliği ve satın alma verisi için beyan.

## Build 3 (5 dil, sıralama, çevrimiçi davet)
- Derleme numarası projede `3` (`CURRENT_PROJECT_VERSION`). Sürüm `1.0`. App Store'da 1.0
  yayımlandıysa yeni sürümü `1.0.1` yap: App hedefi > General > **Version**.
- Mac'te sırasıyla: `git pull`, `npm ci`, `npx cap sync ios`, sonra Xcode'da **Product > Archive**.
- Mağaza metinleri, satın alma yerelleştirmeleri, inceleme notu ve App Privacy eklemeleri:
  `docs/magaza/metinler.md`. Görseller: `docs/magaza/gorseller/<dil>/{iphone,ipad}/`.

## Sürüm 1.1
- 1.0 yayında; proje artık **Version 1.1**, **Build 3**. Adım adım liste ve 5 dilde
  "What's New" metinleri: `docs/magaza/surum-1.1.md`.

## Sürüm 1.2
- 1.1 yayında; proje artık **Version 1.2**, **Build 4**. Adım adım liste, telefonda kontrol listesi ve
  5 dilde "What's New" metinleri: `docs/magaza/surum-1.2.md`.

## Sürüm 1.3
- Kod hazır; **Version 1.3**, **Build 7** Mac'te verilir. Derleme, iCloud yeteneği, telefonda kontrol listesi ve
  5 dilde "What's New" metinleri: `docs/magaza/surum-1.3.md`.
