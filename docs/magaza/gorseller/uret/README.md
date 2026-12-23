# Savrul 1.3 mağaza çekimleri

Her `dil/cihaz` klasöründe sekiz adet sRGB JPG bulunur. Başlık, alt başlık ve dosya adları [istek tablosundan](../../gorsel-istegi.md) okunur. Atölye sahnesi, Karakter sekmesindeki Yetenekler ağacını gösterir. Ses ve müzik açıktır.

## Yeniden üretme

Depo kökünde Node.js 24, Playwright 1.62.1, Sharp 0.35.5 ve Chromium 156 ile denendi. Bağımlılıklar ve ham çekimler geçici klasöre yazılır. `CHROMIUM` değişkeniyle kurulu tarayıcının yolunu belirtebilirsin.

```sh
U=docs/magaza/gorseller/uret
D="$(mktemp -d)"
npm install --prefix "$D" playwright@1.62.1 sharp@0.35.5
export NODE_PATH="$D/node_modules"
export CHROMIUM="${CHROMIUM:-/usr/bin/chromium}"
for lang in tr en ar fr es
do
  for device in iphone ipad
  do
    node "$U/capture.cjs" "$lang" "$device" "$D/raw" || exit 1
    node "$U/compose.cjs" "$lang" "$device" "$D/raw" || exit 1
  done
done
```

İlk üç argüman dil, cihaz ve ham çekimlerin kök klasörüdür. Dördüncü argümanla belirli kareler seçilebilir. Bir önizleme klasörüne yazmak için `compose.cjs` komutunda beşinci argüman olarak hedef kökü gir.

```sh
node "$U/capture.cjs" ar ipad "$D/raw" 6,8
node "$U/compose.cjs" ar ipad "$D/raw" 6,8 "$D/deneme"
```

## Çekim ve denetim

- `format.cjs` her çekim için dili, görünümü ve dosya yollarını belirler. iPhone sahnelerinde 956 × 440 görünüm ve 3× yoğunluk kullanılır. Yetenek ağacının dört dalı da görünsün diye iPhone Atölye ekranı aynı oranda 1434 × 660 ve 2× yoğunlukta açılır. iPad çekimleri ayrı tarayıcı oturumunda 1376 × 1032 ve 2× yoğunluktadır.
- `capture.cjs` yerel `www/` dosyalarını Playwright üzerinden sunar. Sayfa açılmadan önce `savrul_lang` ayarlanır ve oyunun seçtiği dil denetlenir. Harici istekler, servis çalışanları ve WebSocket bağlantıları engellenir. Tarayıcıdaki ses çıkışının sessize alınması oyundaki ses tercihini değiştirmez.
- `scenes.js` yalnızca tarayıcı belleğindeki oyun oturumunda çalışır. Her cihaz ve maç için kamera konumu ve yakınlaştırması ayrı ayarlanır. Patlamayı, portal geçişini ve kaynağı oyun motoru çalıştırır. Çevrimiçi maç yerel oda durumuyla açılır. Lig verileri ve oyuncu adları kurgusaldır. Atölye, lig ve menü oyunun kendi ekranlarıdır. Hareketli ayrıntılar çekimler arasında değişebilir.
- `poster.js` hamur bulutlarını ve çerçeveyi çıktı çözünürlüğünde çizer. Arapça başlık ve kurdele Baloo Bhaijaan 2 ile sağdan sola yazılır. Diğer diller Baloo 2 kullanır. Tek satır sığana kadar punto küçülür. Oyun görüntüsü en boy oranı korunarak tek parça ve son katman olarak yerleştirilir. Yalnız çerçeve köşeleri yuvarlatılır.
- `compose.cjs` boyutları, sRGB profilini, saydamlık bulunmadığını ve her JPG’nin 1.000.000 bayttan küçük olduğunu doğrular. Tam sekiz kare üretildiğinde aynı dil ve cihazdaki eski sürüme ait beş farklı dosya adını kaldırır.
