# Savrul 1.3 mağaza çekimi

İlk tur yalnızca Türkçe iPhone setini üretir. Başlıklar ve dosya adları doğrudan [istek tablosundan](../../gorsel-istegi.md) okunur. Oyun dosyalarının sürümü `b24d79f`.

## Tekrar üretme

Depo kökünde Node.js 24, Playwright 1.62.1, Sharp 0.35.5 ve Chromium 156 ile denendi. Aşağıdaki komutlar bağımlılıkları ve ara PNG’leri geçici bir klasörde tutar. Chromium başka bir konumdaysa `CHROMIUM` değişkenini ayarla.

```sh
U=docs/magaza/gorseller/uret
D="$(mktemp -d)"
npm install --prefix "$D" playwright@1.62.1 sharp@0.35.5
export NODE_PATH="$D/node_modules"
export CHROMIUM="${CHROMIUM:-/usr/bin/chromium}"
node "$U/capture.cjs" "$D/raw"
node "$U/compose.cjs" "$D/raw" "$U/../tr/iphone"
```

Tek bir sahneyi üretmek için iki Node komutunun da sonuna sahne numarasını ekle. Örneğin `2` portal, `6` Atölye karşılaştırmasıdır. Çıktıyı ayrı bir yerde denemek için ikinci komuttaki hedef klasörü değiştir.

## Çekim yöntemi

- `capture.cjs`, Playwright üzerinden yerel `www/` dosyalarını sunar. Sayfa açılmadan önce Türkçe seçilir. 956 × 440 görünüm, 3 kat piksel yoğunluğuyla 2868 × 1320 PNG verir. Dış istekler, servis çalışanları ve WebSocket bağlantıları engellenir.
- `scenes.js` yalnız tarayıcı belleğindeki oyun oturumuna eklenir. Maçlarda kamera, konum, ekipman ve çekim anını ayarlar. Patlamayı, portal geçişini ve kaynağı oyun motoru çalıştırır. Çevrimiçi mod yerel bir oda durumuyla açılır. Lig yanıtları ve isimler örnektir. Atölye, lig ve menü oyunun kendi ekranlarıdır. Hareketli ayrıntılar çekimler arasında değişebilir.
- `poster.js` arka planı ve çerçeveyi çizer. Son katmanda ekran görüntüsü, en boy oranı korunarak tek parça yerleştirilir. Sadece köşeler yuvarlatılır. Bunun üstüne çizim yapılmaz.
- `compose.cjs` tam ölçüyü, sRGB profilini, saydamlık bulunmadığını ve her JPG’nin 1.000.000 bayttan küçük olduğunu doğrular.
