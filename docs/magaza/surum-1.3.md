# Savrul 1.3 (iOS) — yeni sürüm adımları

1.3; yeni hamur grafiklerini, başarımları, kaçış portallarını, her haritaya özel tuzakları, Pamuk Teras haritasını,
Ahtapot Kolu'nu, iCloud yedeğini ve çevrimiçi maça geri dönmeyi getirir.

Sıra: 1.2 onaylansın, Mac'te derle, telefonda dene, yükle, sonra App Store Connect.

- **1.2 incelemedeyken** App Store Connect'te 1.3 sürüm sayfası açılamaz. Derlemek, telefonda denemek ve
  TestFlight'a yüklemek için beklemek gerekmez.
- Lig makbuzları için [sunucuyu önce güncelle](../cevrimici-sunucu.md#lig-ödülleri-ve-yeniden-başlatma).

## 1. Mac'te derle
Yerel imza ve sürüm ayarlarını `git status` ile kontrol et. Depodaki proje 1.2 ve derleme 4 değerlerini içerir. Debug reklam yapılandırması değişti. Aşağıdaki yayın değerlerini arşivde yeniden kontrol et.

```bash
git pull --ff-only
```

```bash
npm run verify
```

```bash
npx cap sync ios
```

Sürüm 1.3, Build 7 (1.2 için en son Build 6 gönderildi):

```bash
sed -i '' 's/MARKETING_VERSION = [^;]*/MARKETING_VERSION = 1.3/; s/CURRENT_PROJECT_VERSION = [^;]*/CURRENT_PROJECT_VERSION = 7/' ios/App/App.xcodeproj/project.pbxproj
```

En düşük iOS sürümü 16 (önerilen). Menü ölçüleri (`cqh`) iOS 16 ile geldi, iOS 15'te ekranlar bozuk görünür.
iOS 15'teki oyuncular App Store'dan eski sürümü almaya devam eder:

```bash
sed -i '' 's/IPHONEOS_DEPLOYMENT_TARGET = [^;]*/IPHONEOS_DEPLOYMENT_TARGET = 16.0/' ios/App/App.xcodeproj/project.pbxproj
```

Kontrol; `1.3`, `7` ve `16.0` yazmalı:

```bash
grep -E "MARKETING_VERSION|CURRENT_PROJECT_VERSION|IPHONEOS_DEPLOYMENT_TARGET" ios/App/App.xcodeproj/project.pbxproj | sort -u
```

```bash
npx cap open ios
```

## 2. Xcode: iCloud yeteneği (bir kez)
1. App hedefi > **Signing & Capabilities** > **+ Capability** > **iCloud**.
2. **Services** altında yalnız **Key-value storage** kutusunu işaretle (CloudKit ve iCloud Documents kapalı kalsın).
3. **Automatically manage signing** açık kalsın. Projedeki `App/App.entitlements` dosyasını kullan.
4. **Sign in with Apple** yetkisini de imza profilinde doğrula. [Hesap girişini](../giris.md) yayına almadan önce mağaza gizlilik beyanlarını gözden geçir.

Yetenek açılmazsa oyun yine çalışır ama iCloud'a yedek gitmez.

## 3. Kendi iPhone'unda dene
Kabloyla bağla, üst çubukta telefonunu seç, ▶ ile çalıştır.

### Eski kayıt ve oyun
- [ ] 1.2'nin üstüne kurulunca coin, seviye, isim ve atölye eşyaları duruyor.
- [ ] Hızlı maç akıcı; telefon ısınınca da kasma yok.
- [ ] Özel Maç > Balon Vadisi: tuzak ve sandık eşyası maçta çıkıyor.
- [ ] Portallı bir haritada kenardaki halkaya girince karşı kenardan çıkıyorsun.
  Portallı haritalar: Balon Vadisi, Lokum Köprüsü, Ay Pofuduğu, Kruvasan Kemeri, Neon Rıhtım, Işık Bahçesi.
- [ ] Özel Maç > Pamuk Teras: sıcak su kaynağı yukarı fırlatıyor.
- [ ] Ayarlar > **Tuşları yerleştir**: hareket kolu taşınıyor, kapatıp açınca yerinde kalıyor.
- [ ] Oyunu arka plana alıp dönünce maç duraklamış oluyor, müzik ve ses geri geliyor.

### Ekranlar
- [ ] Atölye > Silahlar: **Karşılaştır** ve **Atış dene** çalışıyor.
- [ ] Etkinlikler'in beş sekmesi açılıyor, hazır ödül bir kez alınıyor.
- [ ] Profil > **Başarımlar** açılıyor; maç sonunda "Yeni başarım" yazısı geliyor.
- [ ] Ayarlar > **Anonim istatistik** açılıp kapanıyor.

### Çevrimiçi
- [ ] Maçta telefonu 5 saniye uçak moduna alınca aynı maça geri dönülüyor.
- [ ] Rakip bulunamayınca "Botlarla başla" çıkıyor.

### Satın alma ve reklam
- [ ] Atölye > Dükkân'da fiyatlar görünüyor.
- [ ] Etkinlikler > Hamur Kartı'nda Altın Kart düğmesi çalışıyor.
- [ ] Debug sürümünde örnek reklam açılıyor. Tamamlanan reklam ödül veriyor, erken kapatılan vermiyor. Release doğrulamasında kayıtlı AdMob test cihazı ve mağaza test hesabı kullan.
- [ ] Aynı mağaza işlemi ikinci kez yüklenince Coin eklenmiyor. Önceki aya ait makbuz yeni Altın Kartı açmıyor.

### iCloud (telefonda iCloud açıkken)
- [ ] Birkaç maç yap, adını değiştir, ana menüde 1 dakika bekle, uygulamadan çık.
- [ ] Yalnızca test verisiyle ayrı bir kuruluma geç. Adı, seviyeyi, bakiyeyi ve sıralama kimliğini karşılaştır.
- [ ] Aynı Apple hesabıyla ikinci cihazda ilerlemiş kayıt varsa oyun bir kez "Kaydın bulundu" diye sorar.
- [ ] iCloud kapalıyken oyun normal açılır.

### İmzalı arşiv

```bash
APP="/tam/yol/App.xcarchive/Products/Applications/App.app"
plutil -p "$APP/Info.plist" | grep -E 'CFBundleShortVersionString|CFBundleVersion|MinimumOSVersion|CFBundleIdentifier'
codesign -d --entitlements :- "$APP" 2>/dev/null | plutil -p - | grep 'com.apple.developer.ubiquity-kvstore-identifier'
```

Paket kimliğini, sürümü, derlemeyi, minimum iOS sürümünü ve doğru Apple takımıyla ilişkili iCloud anahtarını doğrula. Yetki yoksa imzayı düzeltip yeni bir arşiv al.

## 4. Yükle
1. Üst çubukta cihaz olarak **Any iOS Device (arm64)** seç.
2. **Product > Archive**, sonra **Distribute App > App Store Connect**.
3. "Build numarası kullanılmış" derse Build'i `8` yap, tekrar arşivle.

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

## 5. App Store Connect (1.2 onaylandıktan sonra)
1. **iOS App** yanındaki **+** > sürüm `1.3`. Metinler ve görseller 1.2'den kopyalanır.
2. **Build** bölümünden Build 7'yi seç.
3. **What's New**: aşağıdaki metinler, her dilde.
4. **Promotional Text** ve **Description**: `docs/magaza/metinler.md`, her dilde (portal, tuzak ve silah karşılaştırma eklendi).
5. **App Review Information > Notes**: `docs/magaza/metinler.md` sonundaki İngilizce not; eskisinin yerine tamamını yapıştır.
6. **App Privacy**: yukarıdaki "Analytics" maddesi.
7. Subtitle, Keywords ve adresler aynı kalır.
8. **Görseller:** `docs/magaza/gorseller` içindekiler 1.0 döneminden kalma; ilk karede "14 arena" yazıyor (artık 15),
   sıralama ekranı ve maç grafikleri eski. 1.3 ile yenilenmeli.
9. **Add for Review** > **Submit**.

## What's New in This Version

### Türkçe
```
• Yepyeni görünüm: kahramanlar, silahlar ve arenalar baştan yoğruldu
• Kaçış portalları: altı haritada savrulunca kenardaki portala gir, karşı kenardan geri dön
• Her haritaya özel tuzak ve özel sandık eşyası
• Yeni harita Pamuk Teras: sıcak su kaynağının üstüne geç, havaya fırla
• Yeni silah Ahtapot Kolu: rakibini itmez, kendine çeker
• Başarımlar: üç kademeli 16 hedefi tamamla, Hamur Coin kazan
• Yenilenen Atölye: silah yükseltmelerini almadan önce karşılaştır ve dene
• Yenilenen Etkinlikler ekranı
• Hareket kolunu istediğin yere taşı
• Çevrimiçi maçta bağlantın koparsa aynı maça dönersin; rakip bulunamazsa botlarla başlarsın
• iCloud yedeği: ilerlemen yeni telefonunda da seninle
• Daha akıcı oyun ve birçok düzeltme
```

### English
```
• A brand-new look: heroes, weapons and arenas reshaped in clay
• Escape portals: on six maps, fly into the portal at the edge and come back from the other side
• Every map now has its own hazard and its own crate item
• New map, Cotton Terrace: step on a hot spring and shoot into the air
• New weapon, Octo Arm: it pulls rivals toward you instead of pushing them away
• Achievements: complete 16 goals with three tiers each and earn Hamur Coins
• Redesigned Workshop: compare and test-fire weapon upgrades before you buy them
• Redesigned Events screen
• Move the joystick wherever you like
• Lost connection in an online match? You return to the same match. No rival found? Start with bots
• iCloud backup: your progress follows you to your new phone
• Smoother gameplay and many fixes
```

### العربية
```
• مظهر جديد كليًا: أعدنا تشكيل الأبطال والأسلحة والساحات بالصلصال
• بوابات الهروب: في ست خرائط ادخل البوابة عند الحافة وعُد من الجهة الأخرى
• لكل خريطة الآن فخها الخاص وغرضها الخاص في الصناديق
• خريطة جديدة، شرفة القطن: قف على الينبوع الحار وانطلق في الهواء
• سلاح جديد، ذراع الأخطبوط: يسحب خصمك نحوك بدلًا من دفعه
• الإنجازات: أكمل 16 هدفًا بثلاث درجات لكل منها واربح Hamur Coin
• ورشة بتصميم جديد: قارن ترقيات الأسلحة وجرّبها قبل شرائها
• شاشة فعاليات بتصميم جديد
• انقل عصا الحركة إلى المكان الذي تريده
• إذا انقطع اتصالك في مباراة عبر الإنترنت تعود إلى المباراة نفسها، وإن لم تجد منافسًا فابدأ مع الروبوتات
• نسخة احتياطية على iCloud: تقدّمك ينتقل معك إلى هاتفك الجديد
• لعب أكثر سلاسة وإصلاحات كثيرة
```

### Français
```
• Un tout nouveau look : héros, armes et arènes remodelés en pâte
• Portails de fuite : sur six cartes, plonge dans le portail au bord et reviens par l’autre côté
• Chaque carte a désormais son propre piège et son propre objet de caisse
• Nouvelle carte, Terrasse de coton : monte sur une source chaude et envole-toi
• Nouvelle arme, Bras de poulpe : elle attire ton rival vers toi au lieu de le repousser
• Succès : termine 16 objectifs à trois paliers et gagne des Hamur Coins
• Atelier repensé : compare et teste les améliorations d’armes avant de les acheter
• Écran Événements repensé
• Place le joystick où tu veux
• Connexion perdue en ligne ? Tu reviens dans le même match. Aucun rival ? Commence avec des bots
• Sauvegarde iCloud : ta progression te suit sur ton nouveau téléphone
• Un jeu plus fluide et de nombreuses corrections
```

### Español
```
• Un aspecto totalmente nuevo: héroes, armas y arenas remodelados en plastilina
• Portales de escape: en seis mapas, entra en el portal del borde y vuelve por el otro lado
• Cada mapa tiene ahora su propia trampa y su propio objeto de caja
• Mapa nuevo, Terraza de algodón: súbete a una fuente termal y sal volando
• Arma nueva, Brazo de pulpo: atrae a tu rival hacia ti en vez de empujarlo
• Logros: completa 16 objetivos de tres niveles y gana Hamur Coins
• Taller renovado: compara y prueba las mejoras de armas antes de comprarlas
• Pantalla de Eventos renovada
• Coloca el joystick donde quieras
• ¿Se cortó la conexión en línea? Vuelves a la misma partida. ¿No hay rival? Empieza con bots
• Copia en iCloud: tu progreso te acompaña en tu nuevo teléfono
• Juego más fluido y muchas correcciones
```
