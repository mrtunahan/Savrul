# Savrul 1.3 (iOS) — yeni sürüm adımları

1.3; iCloud yedeğini, çevrimiçi maça geri dönmeyi, başarımları, Pamuk Teras haritasını ve Ahtapot Kolu'nu getirir.
Sıra: önce sunucu, sonra Mac'te derleme, sonra App Store Connect. 1.2 onaylanmadan 1.3 sürümü açılamaz.

## 1. Sunucu
Site (oyun ve gizlilik sayfaları):

```bash
cd ~/savrul && git pull --ff-only && ./deploy/web-deploy.sh
```

Sıralama kaydının yedeği:

```bash
sudo cp /var/lib/savrul-signal/rank.json ~/rank-yedek.json
```

Sunucu dosyaları:

```bash
sudo cp ~/savrul/server/signal/server.js ~/savrul/server/signal/rank.js ~/savrul/server/signal/stats.js ~/savrul/www/name-filter.js ~/savrul/www/league-rules.js /opt/savrul-signal/
```

```bash
sudo systemctl restart savrul-signal
```

```bash
systemctl is-active savrul-signal
```

Son komut `active` yazmalı.

## 2. Mac'te derle ve yükle
Terminal, proje klasöründe:

```bash
git pull --ff-only
```

```bash
npm ci && npx cap sync ios
```

Sürüm 1.3, Build 7 (1.2 için en son Build 6 gönderildi):

```bash
sed -i '' 's/MARKETING_VERSION = [^;]*/MARKETING_VERSION = 1.3/; s/CURRENT_PROJECT_VERSION = [^;]*/CURRENT_PROJECT_VERSION = 7/' ios/App/App.xcodeproj/project.pbxproj
```

Önerilen: en düşük iOS sürümünü 16 yap. Menü ölçüleri (`cqh`) ve bazı çizimler iOS 16 ile geldi; iOS 15'te ekranlar
bozuk görünür. iOS 15'teki oyuncular App Store'dan eski sürümü almaya devam eder.

```bash
sed -i '' 's/IPHONEOS_DEPLOYMENT_TARGET = [^;]*/IPHONEOS_DEPLOYMENT_TARGET = 16.0/' ios/App/App.xcodeproj/project.pbxproj
```

```bash
npx cap open ios
```

Sonra aşağıdaki iCloud adımı, kendi iPhone'unda deneme, **Any iOS Device (arm64)** ile **Product > Archive** ve
**Distribute App > App Store Connect**.

### iCloud yeteneği: bir kez
1. App hedefi > **Signing & Capabilities** > **+ Capability** > **iCloud**.
2. **Services** altında yalnız **Key-value storage** kutusunu işaretle (CloudKit ve iCloud Documents kapalı kalsın).
3. **Automatically manage signing** açık kalsın; Xcode `App.entitlements` dosyasını kendisi oluşturur.

Yetenek açılmazsa oyun yine çalışır ama iCloud'a yedek gitmez.

### Gerçek telefonda kontrol listesi (iCloud açık)
- [ ] Oyunda birkaç maç yap, adını değiştir, ana menüde 1 dakika bekle, sonra uygulamadan çık.
- [ ] Uygulamayı sil, yeniden kur: birkaç saniye içinde menü yenilenir; ad, seviye, coin ve sıralama yeri geri gelir.
- [ ] Aynı Apple hesabıyla ikinci bir cihazda biraz ilerlemiş kayıt varsa oyun bir kez "Kaydın bulundu" diye sorar.
- [ ] iCloud kapalıyken oyun normal açılır.

### Gerçek telefonda kontrol listesi (oyun)
- [ ] Profil > **Başarımlar** açılıyor; bir maç sonunda "Yeni başarım" yazısı geliyor.
- [ ] Özel Maç > Pamuk Teras açılıyor, sıcak su kaynağı yukarı fırlatıyor, oyun akıcı.
- [ ] Çevrimiçi maçta telefonu 5 saniye uçak moduna alınca aynı maça geri dönülüyor.
- [ ] Rakip bulunamayınca "Botlarla başla" çıkıyor.
- [ ] Ayarlar > **Anonim istatistik** açılıp kapanıyor.
- [ ] 1.2'nin üstüne kurulunca coin, seviye ve isim duruyor.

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

## 3. App Store Connect
- 1.3 sürümünü aç, Build 7'yi seç.
- **What's New**: aşağıdaki metinler (her dilde).
- **Promotional Text**, **Description** ve **App Review Information > Notes**: `docs/magaza/metinler.md` (1.3'e göre güncellendi).
- **App Privacy**: yukarıdaki "Analytics" maddesi.
- Subtitle, Keywords, adresler ve görseller aynı kalabilir.

## What's New in This Version

### Türkçe
```
• Başarımlar: üç kademeli 16 hedefi tamamla, Hamur Coin kazan
• Yeni harita Pamuk Teras: sıcak su kaynağının üstüne geç, havaya fırla
• Yeni silah Ahtapot Kolu: rakibini itmez, kendine çeker
• Çevrimiçi maçta bağlantın koparsa aynı maça geri dönersin
• Rakip bulunamazsa beklemeden botlarla başla
• iCloud yedeği: ilerlemen yeni telefonunda da seninle
• Birçok iyileştirme ve düzeltme
```

### English
```
• Achievements: complete 16 goals with three tiers each and earn Hamur Coins
• New map, Cotton Terrace: step on a hot spring and shoot into the air
• New weapon, Octo Arm: it pulls rivals toward you instead of pushing them away
• Lost connection in an online match? You return to the same match
• No rival found? Start right away with bots
• iCloud backup: your progress follows you to your new phone
• Many improvements and fixes
```

### العربية
```
• الإنجازات: أكمل 16 هدفًا بثلاث درجات لكل منها واربح Hamur Coin
• خريطة جديدة، شرفة القطن: قف على الينبوع الحار وانطلق في الهواء
• سلاح جديد، ذراع الأخطبوط: يسحب خصمك نحوك بدلًا من دفعه
• إذا انقطع اتصالك في مباراة عبر الإنترنت تعود إلى المباراة نفسها
• لم تجد منافسًا؟ ابدأ فورًا مع الروبوتات
• نسخة احتياطية على iCloud: تقدّمك ينتقل معك إلى هاتفك الجديد
• تحسينات وإصلاحات كثيرة
```

### Français
```
• Succès : termine 16 objectifs à trois paliers et gagne des Hamur Coins
• Nouvelle carte, Terrasse de coton : monte sur une source chaude et envole-toi
• Nouvelle arme, Bras de poulpe : elle attire ton rival vers toi au lieu de le repousser
• Connexion perdue en ligne ? Tu reviens dans le même match
• Aucun rival trouvé ? Commence tout de suite avec des bots
• Sauvegarde iCloud : ta progression te suit sur ton nouveau téléphone
• De nombreuses améliorations et corrections
```

### Español
```
• Logros: completa 16 objetivos de tres niveles y gana Hamur Coins
• Mapa nuevo, Terraza de algodón: súbete a una fuente termal y sal volando
• Arma nueva, Brazo de pulpo: atrae a tu rival hacia ti en vez de empujarlo
• ¿Se cortó la conexión en una partida en línea? Vuelves a la misma partida
• ¿No aparece ningún rival? Empieza enseguida con bots
• Copia en iCloud: tu progreso te acompaña en tu nuevo teléfono
• Muchas mejoras y correcciones
```
