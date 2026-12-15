# Savrul! · Mobil uygulama devir notu

## Claude Opus 5.5 için başlangıç mesajı

> Savrul! yatay oynanan bir mobil parti oyunu. GitHub deposu `mrtunahan/Savrul`, çalışma dalı `codex/mobil-hamur-hamleleri`. Önce bu dalın güncel hâlini ve `docs/mobil-devir.md` dosyasını oku. Aşağıdaki özellikler kodda uygulanmış durumda. Mevcut Capacitor projesi ve Canvas 2D oyun döngüsü üzerinden devam et. Oyun hamuru görünümünü, Türkçe arayüzü, eski cihaz kayıtlarını ve çoklu dokunmayı koru. Öncelikle fiziksel Android cihazda alttan kurtulma süresini, ekran kenarlarını, aynı cihazda iki oyuncunun hareketlerini ve iki telefonla oda bağlantısını kontrol et. Saptadığın hataları yeniden üret, düzelt ve test et. Raporunda cihazda doğruladığın davranışları ve açık kalan konuları belirt.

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

- Etkinlikler → Sezon ve koleksiyon ekranında 14 kart ve dört kalıcı başarım var. Tek kişilik ve çevrimiçi tamamlanan maçlar birer hamur verir. Aynı ayın 3., 7. ve 14. maçında üçer ek hamur, her yeni başarımda iki ek hamur kazanılır. Ay cihazın yerel takvimine göre değişir. Hamur, kartlar ve başarımlar kalıcıdır.
- Atölye → Karakter → Üret bölümünde Yay adımı 3 hamur ve 10 Hamur Coin, Lagün 5 hamur ve 15 Hamur Coin, Çifte dönüş 7 hamur ve 20 Hamur Coin gerektirir. Satın alma, malzeme tüketimi ve kuşanma aynı yerel kayıt işleminde yapılır.
- Kayıtlar `savrul-workshop-v1`, `savrul-prog`, `savrul-online` ve `savrul-cfg` anahtarlarında tutulur. Atölye cihazdaki ana profile aittir. İkinci yerel oyuncu misafir olarak oynar.
- Test coini kapalı (`www/workshop.js` içinde `SAVRUL_TEST_COINS = 0`). Daha önce 5.000 test coini almış cihazlar bu bakiyeyi korur; temiz bir deneme için uygulama verisini sil. `www/coin-config.js` canlı reklam ve satın alma kimliklerini bekliyor.

## Doğrulama

Proje kökünde Node.js 22, JDK 21 ve Android SDK 36 ile çalıştır (Capacitor 8, hedef API 36).

```sh
npm ci
npm test
npx cap sync android
cd android
bash gradlew assembleDebug
```

APK yolu `android/app/build/outputs/apk/debug/app-debug.apk`. Web kodunu `www/` içinde düzenle. Capacitor senkronizasyonu Android kopyasını yeniler.

Tarayıcı kontrolleri 568 × 320, 844 × 390 ve 1024 × 768 ekranlarda tuş sınırlarını, 640 × 360 ekranda dokunmatik hamleleri ve iki oyunculu girişi kapsadı. 14 arenada can kaybı, KO puanı, yeniden doğma ve tekrar kaydı denendi. Çevrimiçi test aynı tarayıcıdaki iki oturum arasında yerel test kanalını kullandı. Gerçek telefonlarda internet üzerinden oda bağlantısı, fiziksel dokunma hissi ve mağaza işlemleri ayrıca doğrulanmalı.
