# Savrul! · Mobil uygulama devir notu

Savrul! yatay oynanan, Canvas 2D ve Capacitor 8 kullanan bir parti oyunudur. Web kodu `www/` içinde geliştirilir. Mobil kopyalar `npx cap sync` ile yenilenir. [Kurulum](../README.md) ve [iOS yayın adımları](magaza/surum-1.3.md) güncel kontrol listelerini içerir.

- `match-clock.js` kare süresini en fazla altı fizik adımına böler. 100 ms üzerindeki takılmalarda maç saati gerçek zamanı izler. Duruş ve darbe sırasında saat ile fizik ayrı ilerleyebilir.
- `match-rewards.js` seviye, XP ve maç ödüllerini hesaplar. `workshop.js` yerel cüzdana yazar. `league-claim.js` teslim edilememiş sezon ödülünü yeniden dener.
- `room-protocol.js` oda ayarlarını, profilleri ve gönderilecek durum paketini hazırlar. Bağlantı kesintileri son alınan paket zamanından hesaplanır.

## Arenalar

![Dört arenada oyun motorundan alınan kontrollü düşüş örnekleri](arena-dususleri.gif)

Kayıt sırasıyla İstanbul, Kyoto, İzlanda ve Bulutlar arenalarındaki kontrollü düşüşleri gösterir. Özel Maç kartlarında konum adları oyun adının altında yer alır.

| Arena | Konum | Oyuncu nereye düşer? |
| --- | --- | --- |
| Kıtır Kule | Kule | Ahşap kulelerin altındaki sonbahar yaprakları |
| Şıpır Göl | Göl | Taş kemerlerin altındaki göl ve su yaprakları |
| Ay Pofuduğu | Bulutlar | Yıldızlar saçan mor bulut katmanı |
| Hoplak Tepe | Çayır | Otların savrulduğu çimenlik |
| Lokum Köprüsü | İstanbul | Askılı köprüden Boğaz'a, köpük ve martılar arasına |
| Balon Vadisi | Kapadokya | Kayalıkların altındaki toz bulutu |
| Kiraz Pagodası | Kyoto | Pembe kiraz çiçekleri |
| Kruvasan Kemeri | Paris | Kemerlerin altındaki altın yansımalı nehir |
| Gondol Geçidi | Venedik | Kabarcıklı kanal suyu |
| Mango Koyu | Rio | Tropik yaprakların savrulduğu koy |
| Karamel Piramit | Kahire | Kum tepelerinin altındaki kum bulutu |
| Neon Rıhtım | New York | Mavi ve turuncu yansımalı liman |
| Buz Çatlağı | İzlanda | Çatlayan buz ve kristaller |
| Işık Bahçesi | Singapur | Pembe ışıklı marina suyu |
| Pamuk Teras | Pamukkale | Travertenlerin altındaki turkuaz su |

- `www/arena-scenes.js` isimleri, köprü ayaklarını, kuleleri, alt yüzeyleri ve düşüş efektlerini çizer. `www/arena-terrain.js` oynanabilir platformların şeklini ve temas hesabını yönetir. Taşıyıcılar ve kablolar dekor görevi görür.
- `www/game.js` içindeki `MAPS` sırası kayıtlar ve odalar için önemlidir. Albüm kartları `bg_*` anahtarıyla saklanır.
- Aşağı düşüş sınırı 1280 × 720 oyun alanında 840'tan 664'e alındı. Ayaklar yüzeye geldiğinde bir can gider. Bu değişiklik son anda kurtulma süresini kısaltır. Yan ve üst sınırlar eski konumlarında. Son düşüş tekrarında efektin görülebilmesi için yaklaşık 0,92 saniye daha kayıt alınır.
- Maç saati 12 saniyeye geldiğinde yön uyarısı başlar. İki saniye sonra dört saniyelik yatay rüzgâr veya yükselen hava devreye girer. Döngü 22 saniyedir. Etkiler havadaki oyuncuları etkiler. Eğitimde hava olayları kapalıdır.

## Kontroller ve denge

- Mavi düğmeye yön vermeden dokunmak 0,48 saniye kalkan açar. Yönle dokunmak 0,16 saniye atılma başlatır. İki hamle 2,4 saniyelik bekleme süresini paylaşır. Havada bir kez atılabilirsin ve çift zıplama hakkın saklı kalır. Koruma sırasında ateş etme ve zıplama kapanır. Klavye karşılıkları E ve sağ Shift.
- `www/match-actions.js` süreleri, yönü ve hava olaylarını tanımlar. Çevrimiçi maçta oda sahibi hareketi işler. İstemci, maç ve hamle sıra numaralarını gönderir. İki uçta aynı sürümü kullan.
- Süre seviyeleri eski kayıttan okunur. Her kademe +10 saniyeye ek olarak makineliye 8, pompalıya 1, rokete 1, yaylı eldivene 2 ek kullanım verir. Yükseltmeler yalnızca bilgisayara karşı hızlı ve özel maçlarda etkindir.
- Menü enerjisi 10 dakikada bir yenilenir. Enerji sıfırda da maç başlatılabilir. Arenadaki kalpler maç canlarını gösterir.

## Sezon ve Atölye

- Etkinlikler → Sezon ve koleksiyon ekranında 15 arena kartı var. Tek kişilik ve çevrimiçi tamamlanan maçlar birer hamur verir. Aynı ayın 3., 7. ve 14. maçında üçer ek hamur, her yeni başarımda iki ek hamur kazanılır. Ay cihazın yerel takvimine göre değişir. Hamur, kartlar ve başarımlar kalıcıdır.
- Atölye → Karakter → Üret bölümünde Yay adımı 3 hamur ve 10 Hamur Coin, Lagün 5 hamur ve 15 Hamur Coin, Çifte dönüş 7 hamur ve 20 Hamur Coin gerektirir. Satın alma, malzeme tüketimi ve kuşanma aynı yerel kayıt işleminde yapılır.
- Kayıtlar `savrul-workshop-v1`, `savrul-prog`, `savrul-online` ve `savrul-cfg` anahtarlarında tutulur. Atölye cihazdaki ana profile aittir. İkinci yerel oyuncu misafir olarak oynar.
- Test coini kapalıdır. `SAVRUL_TEST_COINS` değeri sıfır kalmalıdır. Eski bir test kaydında bakiye olabilir. Temiz denemeyi ayrı test profilinde yapın.

## Doğrulama

```sh
npm run verify
npx playwright install chromium
npm run test:browser
npx cap sync android
cd android
./gradlew :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest
# Bir telefon veya emülatör bağlıyken
./gradlew :app:connectedDebugAndroidTest
```

Debug APK yolu `android/app/build/outputs/apk/debug/app-debug.apk`. Cihaz testi `com.savrul.oyun` paketini ve açılış etkinliğini kontrol eder. Tarayıcıdaki iki sekme `BroadcastChannel` kullanır. Bu testten WebRTC veya TURN başarısı çıkarılamaz.

### Fiziksel cihazlarda yayın kontrolü

| Senaryo | Beklenen sonuç |
| --- | --- |
| Önceki sürüm üstüne aynı imzayla güncelleme | Dil, ad, XP, tasarımlar, kazanılan parçalar ve bakiye korunur. |
| Android geri tuşu ve kenardan kaydırma | Maçta duraklatma açılır. Joystick hareketi geri sayılmaz. Lobide uygulama arka plana geçer. |
| 20–30 kare/sn ve pil tasarrufu | Süreli maçı kronometreyle karşılaştırın. Çevrimdışı duraklatma ve arka planda geçen süre maça eklenmez. |
| İki oyuncu aynı ekranı kullanırken | İki tarafta hareket, çift zıplama ve ateş birlikte çalışır. |
| İki telefonla davet | Aynı ağda doğrudan bağlantıyı ve ayrı ağlarda aktarma bağlantısını seçilen ICE aday çiftiyle doğrulayın. TURN için `relay` adayını kontrol edin. Beş saniyelik ağ kesintisi sonrası aynı koltuğa dönülür. |
| Lig ödülü ve kayıt alanı | Onaylanmış ödül yazılamazsa işlemi yeniden deneyin. Yeniden açılışta bakiye tek kez artar. |
| Apple Sandbox veya Google Play test hesabı | Satın alma, iptal ve bekleyen işlem sonrası bakiye doğrulanır. Test reklamını erken kapatınca ödeme yapılmaz. |
| İmzalı iOS uygulaması | Key-value storage yetkisini ve iki test kurulumunda ilk hediyenin geri yüklenmesini kontrol edin. Önceki ayın Altın Kartı yeni ayı açmaz. |
