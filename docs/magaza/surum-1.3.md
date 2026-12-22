# Savrul 1.3 (iOS) — yeni sürüm adımları

Mac'te bir kez yapılacak iş: iCloud yeteneğini açmak.

## iCloud yedeği: Mac'te bir kez
1. Terminal, proje klasöründe: `git pull`, `npm ci`, `npx cap sync ios`, `npx cap open ios`.
2. App hedefi > **Signing & Capabilities** > **+ Capability** > **iCloud**.
3. **Services** altında yalnız **Key-value storage** kutusunu işaretle (CloudKit ve iCloud Documents kapalı kalsın).
4. **Automatically manage signing** açık kalsın; Xcode `App.entitlements` dosyasını kendisi oluşturur.

Yetenek açılmazsa oyun yine çalışır ama iCloud'a yedek gitmez.

### Gerçek telefonda kontrol listesi (iCloud açık)
- [ ] Oyunda birkaç maç yap, adını değiştir, ana menüde 1 dakika bekle, sonra uygulamadan çık.
- [ ] Uygulamayı sil, yeniden kur: birkaç saniye içinde menü yenilenir; ad, seviye, coin ve sıralama yeri geri gelir.
- [ ] Aynı Apple hesabıyla ikinci bir cihazda biraz ilerlemiş kayıt varsa oyun bir kez "Kaydın bulundu" diye sorar.
- [ ] iCloud kapalıyken oyun normal açılır.

## Nasıl çalışır
- Kurallar `www/cloud.js`, yerel eklenti `ios/App/App/SceneDelegate.swift` içinde.
- Bu bir yedektir, canlı eşitleme değildir: iki cihaz aynı kayıttan ayrı ayrı ilerler.
- iCloud yedeği için App Privacy'de yeni bir şey işaretlemek gerekmez; veri oyuncunun kendi iCloud'unda kalır, bize gelmez.

## App Privacy: anonim günlük sayılar
App Store Connect > App Privacy > **Usage Data > Product Interaction**:
- Amaç listesine **Analytics** ekle (App Functionality işaretliyse kalsın).
- **Linked to the user:** sıralama için zaten "evet" seçiliyse öyle kalsın; günlük sayılar kimliksizdir.
- **Tracking:** Hayır.

## App Store puan penceresi
- Kazanılan 6 maç ve 3 farklı günde oyundan sonra, galibiyet ekranında istenir; 75 günden sık istenmez.
- Xcode'dan kurulan sürümde her istekte görünür, TestFlight'ta hiç görünmez, mağazada Apple yılda en çok 3 kez gösterir.
