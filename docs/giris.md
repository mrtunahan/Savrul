# Google ve Apple ile giriş

Oyuncular **Profil → Giriş yap** ekranından hesap seçebilir. Her iki sağlayıcı da başlangıçta kapalıdır. Eksik ayarla veya çevrimdışı oynarken misafir modu kullanılabilir.

| Platform | Google | Apple |
| --- | --- | --- |
| Web | Google Identity Services | Kapalı |
| Android | Credential Manager | Kapalı |
| iPhone ve iPad | Google Sign-In SDK | Sign in with Apple |

İlk girişte doğrulanmış misafir kaydının oyuncu adı, sıralaması ve ligi hesaba bağlanır. Eski misafir anahtarı geçersiz olur. Aynı hesapla başka bir cihazda oturum açıldığında hesaptaki kayıt kullanılır. İkinci cihazın misafir puanları birleştirilmez ve çıkışta o misafir kaydına dönülür. Google ve Apple, e-posta aynı olsa bile ayrı hesaplar oluşturur. Coin, kamp, atölye, satın almalar ve iCloud yedeği kendi kayıt düzeninde kalır.

## 1. Önce sunucuyu güncelleyin

Node.js 22 veya üzeri kullanın. İlk kurulumda [çevrimiçi sunucu adımlarını](cevrimici-sunucu.md) izleyin. Mevcut kurulumda önce `rank.json` dosyasını güvenli bir konuma yedekleyin. Sunucu dizininde bu değişiklikleri içeren sürümün bulunduğunu doğrulayın. Aşağıdaki komutlar mevcut systemd servisi ve nginx yapılandırması içindir.

```sh
cd ~/savrul
sudo cp server/signal/{package.json,package-lock.json,server.js,rank.js,auth.js,stats.js} www/{name-filter.js,league-rules.js} /opt/savrul-signal/
sudo npm ci --prefix /opt/savrul-signal --omit=dev
sudo cp deploy/savrul-signal.nginx /etc/nginx/snippets/savrul-signal.conf
sudo nginx -t && sudo systemctl reload nginx
sudo systemctl restart savrul-signal
curl -fsS https://oyun.dolcefarniente.com.tr/api/rank/auth/config
```

Kimlik ayarları boşken yanıt `{"googleClientId":null,"apple":false}` olur. nginx istek sınırı kimlik belirteçleri için 12 KiB olmalıdır. Sunucunun saati doğru olmalı ve Google ile Apple doğrulama uçlarına HTTPS erişimi bulunmalıdır. İstek gövdelerini günlüğe kaydetmeyin.

[Ortam değişkeni örneğini](../deploy/savrul-auth.env.example) kullanarak yalnız gerekli satırları `sudoedit /etc/savrul-signal.env` ile ekleyin. Mevcut TURN ve yönetim ayarlarını koruyun. Her ayar değişikliğinden sonra servisi yeniden başlatıp yukarıdaki sorguyu tekrarlayın.

## 2. Google Cloud

Google Auth Platform’da Savrul için izin ekranını ve test kullanıcılarını tanımlayın. Üç istemciyi aynı projede açın.

1. **Web application** için yetkili JavaScript kaynağına `https://oyun.dolcefarniente.com.tr` ekleyin. Yerel test için kullandığınız `http://localhost` adresini portuyla ekleyin. Web istemcisinin `.apps.googleusercontent.com` ile biten tam kimliğini sunucuda `GOOGLE_WEB_CLIENT_ID` olarak tanımlayın. Android ve iOS da aynı sunucu kimliğini kullanır. Bu akış Google istemci sırrı gerektirmez.
2. **Android** istemcisinde paket adı `com.savrul.oyun` olmalı. `cd android && ./gradlew :app:signingReport` ile yerel imza SHA-1 değerlerini bulun. Kullanılan her sertifika için ilgili istemciyi oluşturun. Play Store dağıtımında Play Console’daki uygulama imzalama sertifikasının SHA-1 değerini de kaydedin.
3. **iOS** istemcisinin Bundle ID değeri `com.savrul.oyun` olmalıdır. Savrul’un iOS istemcisi Debug ve Release için Xcode projesinde tanımlıdır. İstemci değişirse **App → Build Settings → SAVRUL_GOOGLE_IOS_PREFIX** alanına yeni iOS kimliğinin `.apps.googleusercontent.com` öncesindeki kısmını her iki yapılandırmada da girin. Xcode bu değerden `Info.plist` içindeki `GIDClientID` ve uygulamaya dönüş şemasını üretir. Sunucuda `GOOGLE_WEB_CLIENT_ID` olarak Web istemcisini kullanmaya devam edin.

## 3. Apple Developer

1. **Identifiers** altında `com.savrul.oyun` için **Sign in with Apple** yetkisini etkinleştirin. Xcode’da takım ve imza profilini güncelleyin. **Signing & Capabilities** bölümünde bu yetki ile **iCloud → Key-value storage** birlikte görünmelidir.
2. **Keys** altında Sign in with Apple anahtarı oluşturup doğru App ID ile ilişkilendirin. **Team ID** ve **Key ID** değerlerini sunucuda `APPLE_TEAM_ID` ve `APPLE_KEY_ID` olarak ayarlayın.
3. İndirilen özel anahtarı güvenli biçimde yalnız sunucuya aktarın. Dosyayı Git’e, uygulama paketine veya sohbete eklemeyin. Aşağıdaki örnekte kaynak dosya sunucuda güvenli bir konumdadır.

```sh
sudo install -d -o root -g savrul -m 0750 /etc/savrul
sudo install -o root -g savrul -m 0640 /guvenli/konum/AuthKey.p8 /etc/savrul/SignInWithApple.p8
sudo -u savrul test -r /etc/savrul/SignInWithApple.p8
```

`APPLE_PRIVATE_KEY_FILE=/etc/savrul/SignInWithApple.p8` satırını ortam dosyasına ekleyin. Apple hesabını silerken sunucu bu anahtarla yeni yetkilendirme kodunu değiştirir ve Apple iznini iptal eder. İptal başarısız olursa hesap korunur. Bu kurulum yalnız yerel iOS akışını kullanır.

## 4. Doğrulama ve yayın

```sh
npm run verify
npx playwright install chromium
npm run test:browser
npx cap sync
```

Otomatik testler yerel sunucu, geçici imza anahtarları ve benzetilmiş sağlayıcılar kullanır. Simülatör derlemesi imza profilini veya gerçek hesapları doğrulamaz. Web ve mobil sürümleri yayınlamadan önce aşağıdaki kontrolleri gerçek test hesaplarıyla yapın.

- [ ] `/api/rank/auth/config` beklenen genel Web istemci kimliğini ve Apple durumunu döndürüyor.
- [ ] Android, iPhone ve web’de Google, iPhone’da Apple hesap seçimi açılıyor. İptalde misafir kaydı değişmiyor.
- [ ] İlk girişten ve uygulamayı tekrar açtıktan sonra sıralama ve lig korunuyor. İkinci cihazdan girişte de aynı oyuncu açılıyor.
- [ ] **Profil → Hesabım → Çıkış yap** yalnız o oturumu kapatıyor. En çok beş oturum geçerli. Oturum süresi 30 gün. Mobilde oturum anahtarı Keychain veya Android Keystore ile korunuyor. Web’de sekme oturumunda tutuluyor.
- [ ] **Profil → Hesabım → Hesabı sil** aynı sağlayıcı ve hesapla yeniden doğrulama istiyor. Onaydan sonra diğer oturumlar, sıralama ve lig kaydı geçersiz oluyor. Apple izninin de kaldırıldığını kontrol edin.
- [ ] App Store gizlilik ve Google Play veri güvenliği beyanlarını güncelleyin. Web sürümünü yayınladıktan sonra [hesap silme bölümünü](https://oyun.dolcefarniente.com.tr/destek.html#delete-account) uygulama yüklü olmayan bir cihazda kontrol edin. Bu adresi Play Console’a ekleyin. Destek taleplerinde hesap sahipliğini doğrulamadan kayıt silmeyin.
