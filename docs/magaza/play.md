# Google Play'e ilk gönderim (Android 1.3)

Savrul Android'de ilk kez yayınlanıyor. Sıra: paketi üret, Play Console'da uygulamayı aç, dahili test, formlar ve
mağaza sayfası, (hesap istiyorsa) kapalı test, üretim.

**Hazır olanlar:** uygulama kimliği `com.savrul.oyun`, hedef Android 16 (API 36), AdMob ve RevenueCat Android
kimlikleri, imza düzeni (`android/keystore.properties`), derleme betiği (`deploy/android-build.sh`), gizlilik ve destek
sayfaları. 1.3 paketi 25 Aralık'ta denendi: derleme geçiyor, 28 MB, Billing 9.1, 16 KB bellek sayfası uyumlu.

## 1. İmza anahtarı ve paket (sunucuda)

Anahtar yoksa bir kez oluşturulur. **Kaybolmamalı:** dosyayı ve şifresini iki ayrı yerde sakla, GitHub'a koyma.

```bash
keytool -genkeypair -v -keystore ~/savrul-upload.jks -alias savrul -keyalg RSA -keysize 2048 -validity 10000
```

Şifreyi derleme ayarına yaz (yazarken ekranda görünmez):

```bash
read -s -p "Anahtar şifresi: " P; echo; printf 'storeFile=%s\nstorePassword=%s\nkeyAlias=savrul\nkeyPassword=%s\n' "$HOME/savrul-upload.jks" "$P" "$P" > ~/savrul/android/keystore.properties; chmod 600 ~/savrul/android/keystore.properties; unset P
```

Derle. İlk sayı (`versionCode`) her yüklemede bir artar; sürüm adı yayınlanana kadar `1.3` kalır:

```bash
~/savrul/deploy/android-build.sh 3 1.3
```

Çıktı: `~/savrul-builds/savrul-1.3-3-<kod>/` içinde `savrul-1.3.aab` (Play'e) ve `savrul-1.3.apk` (telefona doğrudan).

## 2. Play Console: uygulamayı oluştur

| Alan | Değer |
|---|---|
| Uygulama adı | `Savrul` |
| Paket adı | `com.savrul.oyun` |
| Varsayılan dil | Türkçe – tr-TR |
| Tür | Oyun |
| Fiyat | Ücretsiz (yayından sonra ücretliye çevrilemez) |

## 3. Dahili test
1. **Test ve yayınla > Test > Dahili test > Yeni sürüm oluştur**, `savrul-1.3.aab` dosyasını yükle.
2. Play Uygulama İmzalama önerisini kabul et.
3. Kendi Gmail adresini test kullanıcısı yap, verilen bağlantıdan telefona kur.

### Android telefonda kontrol listesi
- [ ] Oyun yatay açılıyor; çentik ve gezinme çubuğu tuşları kapatmıyor.
- [ ] Hareket kolunu sol kenardan çekince oyundan çıkmıyor (hareketle gezinme açıkken dene).
- [ ] Geri tuşu maçı duraklatıyor, ikinci basış oyuna döndürüyor; çevrimiçi maçta odadan atmıyor.
- [ ] Ses, titreşim ve hatırlatma bildirimi çalışıyor.
- [ ] Atölye > Dükkân'da fiyatlar görünüyor, test satın alması coin ekliyor.
- [ ] Ödüllü reklam açılıyor, ödül geliyor.
- [ ] iPhone ile Android aynı çevrimiçi odada oynayabiliyor.
- [ ] Hızlı maç akıcı (mümkünse bir de eski telefonda).

## 4. Uygulama içi ürünler
İlk paket yüklendikten sonra açılır: **Play'den para kazanın > Ürünler > Tek seferlik ürünler**. Kimlikler birebir aynı olmalı.
Adlar ve açıklamalar 5 dilde `metinler.md` içinde.

| Ürün kimliği | Varsayılan | Türkiye |
|---|---|---|
| `savrul_coin_100` | $0.99 | ₺29,99 |
| `savrul_coin_300` | $2.49 | ₺69,99 |
| `savrul_coin_800` | $4.99 | ₺139,99 |
| `savrul_hamur_karti` | $2.99 | ₺79,99 |

1. Dört ürünü de **etkinleştir**.
2. **Kullanıcılar ve izinler:** RevenueCat servis hesabına Savrul uygulamasını ekle (uygulama bilgileri, finansal veriler, siparişler).
3. RevenueCat > Savrul > Play Store uygulaması: servis hesabı JSON'unu yükle, **Check again**, dört ürünü ekle (**Consumable**).
4. **Ayarlar > Lisans testi:** kendi Gmail adresini ekle; test alımları para çekmez.

## 5. Uygulama içeriği formları

| Form | Cevap |
|---|---|
| Gizlilik politikası | `https://oyun.dolcefarniente.com.tr/gizlilik.html` |
| Oturum açma bilgileri (eski adı Uygulama erişimi) | **Evet**: tek seferlik ürünler ve iki cihazlı çevrimiçi oda var. Aşağıdaki not eklenir, kullanıcı adı ve şifre yok |
| Reklamlar | Evet, reklam içeriyor |
| Reklam kimliği | Evet. Amaç: Reklamcılık veya pazarlama; Sahtekarlık önleme |
| Hedef kitle | 13–15, 16–17, 18 ve üzeri. 13 yaş altını **seçme** |
| Çocukların ilgisini istemeden çekebilir mi? | Evet (hamur karakterler). Oyun çocuklar için tasarlanmadı |
| Resmi kurum, haber, finans, sağlık | Hayır / hiçbiri |

**İçerik derecelendirmesi (IARC):** kategori Oyun. Çizgi film tarzı, kansız şiddet: evet. Korku, cinsellik, küfür, madde,
kumar: hayır. Kullanıcılar çevrimiçi etkileşime girer: evet (oyuncu adları görünür, sohbet yok). Konum paylaşımı: hayır.
Dijital satın alma: evet. Parayla alınan rastgele içerik: hayır.

### Oturum açma bilgileri notu (İngilizce)
Ad: `No sign-in needed`. Kullanıcı adı ve şifre boş kalır; zorunluysa ikisine de `not required` yazılır.
```
No account or sign-in is needed; every mode is open from the main menu.
Optional purchases: Workshop > Shop (3 coin packs) and Events > Clay Pass (Gold Card). Nothing requires real money: coins are also earned by playing, and the Gold Card can be bought with those coins on the same screen.
Online: create a room on one device and enter its code on another. Alone? Use Quick Play against bots.
Clay League matches open at player level 5 by playing. Language: Settings > Language.
```

### Veri güvenliği
- Zorunlu veri türlerini topluyor veya paylaşıyor: **Evet**. Aktarımda şifreli: **Evet**.
- Hesap oluşturma: **Hesap oluşturulamıyor**. Uygulama dışında açılan hesapla giriş: **Hayır**.
- Silme isteği: **Evet** ("Sıralamada görün" kapatılınca kayıt silinir; ayrıca e-posta ile). Bağlantı istenirse gizlilik politikası adresi.
- Ek rozetler: ikisi de boş.
- Bütün türlerde "geçici olarak mı işleniyor" sorusu: **Hayır**.

| Veri türü | Toplanır / paylaşılır | Zorunlu mu | Amaç | Kaynak |
|---|---|---|---|---|
| Konum > Yaklaşık konum | İkisi de | İsteğe bağlı | Analiz, Reklam, Sahtekarlık önleme | AdMob (IP adresi), yalnız reklam izlenince |
| Kişisel bilgiler > Ad | Toplanır | İsteğe bağlı | Uygulama işlevi | Sıralamadaki oyuncu adı |
| Kişisel bilgiler > Kullanıcı kimlikleri | Toplanır | İsteğe bağlı | Uygulama işlevi | Sıralama için rastgele kimlik |
| Finansal bilgiler > Satın alma geçmişi | Toplanır | Zorunlu | Uygulama işlevi, Analiz | RevenueCat |
| Uygulama etkinliği > Uygulama etkileşimleri | İkisi de | İsteğe bağlı | Analiz, Reklam, Sahtekarlık önleme | AdMob, kapatılabilen anonim sayılar |
| Uygulama etkinliği > Diğer işlemler | Toplanır | İsteğe bağlı | Uygulama işlevi, Sahtekarlık önleme | Sıralamadaki KO ve lig puanı |
| Uygulama bilgileri ve performansı > Teşhis | İkisi de | İsteğe bağlı | Analiz, Reklam, Sahtekarlık önleme | AdMob |
| Cihaz kimliği veya diğer kimlikler | İkisi de | İsteğe bağlı | Analiz, Reklam, Sahtekarlık önleme | AdMob (reklam kimliği) |

AdMob satırları Google'ın kendi beyanına göredir: <https://developers.google.com/admob/android/privacy/play-data-disclosure>.

## 6. Mağaza sayfası
**Büyüme > Mağaza varlığı > Ana mağaza girişi**, sonra **Çeviriler**: en-US, ar, fr-FR, es-ES.
- **Uygulama adı:** her dilde `Savrul`.
- **Tam açıklama:** `metinler.md` içindeki Description metinleri aynen kullanılır (Apple'a özgü bir ifade yok).
- **Kategori:** Oyun > Aksiyon. **E-posta** ve **web sitesi** (`https://oyun.dolcefarniente.com.tr/`) zorunlu iletişim alanlarına yazılır.

### Kısa açıklama (en çok 80 karakter)

Türkçe
```
Rakiplerini arenadan savur! Hamur kahramanlar, çılgın silahlar, çevrimiçi oda.
```

English
```
Fling your rivals off the arena! Clay heroes, wild weapons, online rooms.
```

العربية
```
أطِح بخصومك خارج الساحة! أبطال من الصلصال وأسلحة مرحة وغرف عبر الإنترنت.
```

Français
```
Éjecte tes rivaux de l’arène ! Héros en pâte, armes folles, salons en ligne.
```

Español
```
¡Lanza a tus rivales fuera de la arena! Héroes de plastilina y salas en línea.
```

### Sürüm notları (en çok 500 karakter; kutuya olduğu gibi yapıştır)
```
<tr-TR>
Savrul artık Android'de!
• 15 hamur arena, her birinin kendi tuzağı ve sandık eşyası
• Hızlı maç, takım maçı, Tepenin Kralı ve Coin avı
• 2–5 kişilik çevrimiçi odalar
• Her ay yenilenen Hamur Ligi
• Atölyede kahramanını ve silahlarını geliştir
</tr-TR>
<en-US>
Savrul is now on Android!
• 15 clay arenas, each with its own hazard and crate item
• Quick play, team match, King of the Hill and Coin hunt
• Online rooms for 2–5 players
• A new Clay League season every month
• Upgrade your hero and weapons in the Workshop
</en-US>
<ar>
Savrul الآن على أندرويد!
• 15 ساحة من الصلصال، لكل منها فخها وغرضها الخاص في الصناديق
• لعب سريع ومباراة فرق وملك التلّة وصيد العملات
• غرف عبر الإنترنت من 2 إلى 5 لاعبين
• موسم جديد من دوري الصلصال كل شهر
• طوّر بطلك وأسلحتك في الورشة
</ar>
<fr-FR>
Savrul arrive sur Android !
• 15 arènes en pâte à modeler, chacune avec son piège et son objet de caisse
• Partie rapide, match en équipes, Roi de la colline et Chasse aux pièces
• Salons en ligne de 2 à 5 joueurs
• Une nouvelle saison de la Ligue Pâte chaque mois
• Améliore ton héros et tes armes dans l’Atelier
</fr-FR>
<es-ES>
¡Savrul llega a Android!
• 15 arenas de plastilina, cada una con su trampa y su objeto de caja
• Juego rápido, partida por equipos, Rey de la colina y Caza de monedas
• Salas en línea de 2 a 5 jugadores
• Una nueva temporada de la Liga Plastilina cada mes
• Mejora a tu héroe y tus armas en el Taller
</es-ES>
```

### Görseller
Play 16:9 (1920 × 1080) önerir. App Store iPhone görselleri (2868 × 1320, oran 2,17) geçici olarak denenebilir; en az 2 tane gerekir. `store/1…5.png` eski grafikleri gösterir, kullanılmaz.

| Görsel | Ölçü | Durum |
|---|---|---|
| Uygulama simgesi | 512 × 512 PNG | `store/icon-512.png` hazır |
| Öne çıkan görsel (özellik grafiği) | 1024 × 500, saydamlıksız JPG/PNG | `store/one-cikan-1024x500.png` hazır, yazı yalnız logo olduğu için beş dilde de kullanılır |
| Ekran görüntüleri, dil başına 8 | 1920 × 1080, saydamlıksız JPG | Codex |

Aynı 1920 × 1080 görseller telefon, 7" ve 10" tablet alanlarının üçüne de yüklenebilir.

**Codex'e iletilecek istek**
```
Savrul'un Google Play görsellerini hazırla. design/magaza-gorselleri-1.3 dalındaki sahneleri, başlıkları ve çekim betiklerini kullan (docs/magaza/gorsel-istegi.md geçerli). Çekimden önce güncel main'i dalına al: maçtaki "sn" yazısı ve olay uyarıları diğer dillerde yeni çevrildi.
1) Her dil için (tr, en, ar, fr, es) 8 ekran: 1920×1080 JPG, sRGB, saydamlıksız. Oyunu 16:9 görünümde yeniden çek; iPhone karesini kırpma ya da esnetme. Klasör: docs/magaza/gorseller/<dil>/play/ (dosya adları aynı: 1-aksiyon … 8-menu).
2) Her dil için 1 öne çıkan görsel: 1024×500 JPG, saydamlıksız, docs/magaza/gorseller/<dil>/play/one-cikan.jpg. Ortada Savrul! logosu ve 2–3 hamur kahraman; yazı yalnız logo olsun, önemli öğeler ortada kalsın (kenarlar kırpılabilir).
Görsellerde fiyat, "ücretsiz", puan, sıralama iddiası, mağaza ya da cihaz markası olmasın. www/, server/, ios/, android/ dosyalarına dokunma; main'e birleştirme.
```

## 7. Kapalı test (hesap türüne bağlı)
13 Kasım 2023'ten sonra açılmış **kişisel** geliştirici hesapları, üretime çıkmadan önce en az **12 kişiyle 14 gün
kesintisiz** kapalı test yapmak zorunda. Kural uygulama başınadır. Play Console'un ana sayfasındaki
"Üretime erişim" kutusu gerekip gerekmediğini gösterir. Kuruluş hesaplarında ve daha eski hesaplarda bu adım yoktur.

1. **Kapalı test** kanalında sürüm oluştur (dahili testteki paketi yükselt), ülkeleri seç.
2. En az 12 kişinin (yedekli 15–20) Gmail adresini listeye ekle, katılım bağlantısını gönder.
3. 14 gün sonunda ana sayfadan **üretime erişim için başvur**.

## 8. Üretim
**Üretim > Yeni sürüm oluştur**, paketi seç, ülkeleri ekle, sürüm notlarını yapıştır, incelemeye gönder.
Yayından sonra AdMob > Savrul (Android) > **Uygulama ayarları**: Play mağaza sayfasını bağla.
