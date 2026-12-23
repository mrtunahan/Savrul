# Savrul! | Hamur grafikleri

Bu dal, `374d102` sürümündeki maçlara ve Atölye’ye Blender görsellerini bağlar. Mobil uygulama yalnızca `www` içeriğini alır. Bu klasördeki kaynaklar, test araçları ve video uygulamaya kopyalanmaz.

[Karakter kataloğu](preview/Savrul-Karakterler.jpg) · [Silah kataloğu](preview/Savrul-Silahlar.jpg) · [Efekt videosu](preview/Savrul-Efektler.mp4)

Video ayrı grafik demosunda kaydedildi. Videodaki deneme paneli ve geçici bakiye bu dalın oyununa eklenmedi.

## Oyunda inceleme

Depo kökünde `python3 -m http.server 8080 --bind 127.0.0.1 --directory www` komutunu çalıştır. Yatay tarayıcıda [yeni grafikleri](http://127.0.0.1:8080/) ve [önceki çizimi](http://127.0.0.1:8080/?clay=0) ayrı sekmelerde karşılaştır. İki sekme aynı kayıtları kullanır. Kayıtları ayırmak için yeni bir tarayıcı profili kullan.

1. Atölye → Karakter altında gözleri, kulakları ve başın üstündeki aksesuarları dene. Bir kostüm seçip koşma, zıplama, hasar ve zafer hareketlerini karşılaştır.
2. Atölye → Silahlar altında bir silah seç. Tezgâhın altındaki **0–3** düğmeleri kademeyi gösterir. **Karşılaştır** takılı kademeyi seçilen kademeyle yan yana açar. **Atış dene** ile kuklaya ateş et. Bu düğmeler satın alma yapmaz.
3. İki rakibi yaklaştır. Yatayda 104 ve dikeyde 58 oyun biriminden daha az mesafede geçerli bir isabette oklava görünür. Aynı ikili için 1,35 saniye bekleme vardır. Efekt hasar, savrulma veya konum değiştirmez. Işınlayan portallar bu katmanın parçası değildir; `www/portals.js` içindedir.
4. Sistem hareket azaltma tercihini ve oyun içi güç tasarrufunu kontrol et. Ek isabetler bu koşullarda veya düşük kare hızındaki son kalite kademesinde kapatılır. Ara kademelerde izler ve yıldızlar seyrekleşir.

## Dosyalar ve sınırlar

- `www/assets/clay/` altında 20 gövde, 36 silah görünümü ve bir oklava bulunur. Turuncu gövde beşinci oyuncunun rengidir. Atölye’ye yeni bir satın alma seçeneği eklenmedi.
- `www/clay-fx.js` görüntüleri yükler, hareketleri, mermi izlerini ve vuruşları çizer. Model yüklenemezse mevcut görsel kullanılır. `?clay=0` ve ayrı A/B pilotu bu katmanı açmaz.
- `www/game.js` maç ve podyum çizimini bağlar. `www/workshop-art.js`, `www/workshop-stage.js` ve `www/workshop-ui.js` karakter, kaplama ve silah önizlemelerini işler. `www/index.html` yalnızca yeni betiği yükler.
- Tabanca, Makineli, Pompalı, Roket, Yaylı Eldiven, Sakız Balığı, Şeker Çarkı, Bulut Bandosu ve Gül Yayı için 0–3 arası modeller vardır. **Ahtapot Kolu** kendi görselini ve çekme mekaniğini korur.
- Kademe, silaha özel parçanın, hasarın ve sürenin en yüksek seviyesidir. Görsel sırası temel, mekanik, hareketli ve altındır. Oyun her yükseltmenin etkisini ayrı hesaplar. Çevrimiçi modda kaplamalar korunur, yükseltme gösterilmez.
- Yakın isabet animasyonları yerel isabet işlemini izler. Çevrimiçi maçta kurucu, var olan vuruş olayının sonuna vuranı ve silahı ekler. Konuk efekti bununla çizer; ayrı bir paket yoktur ve eski sürümler fazladan alanları okumaz. Kurucu eski sürümse konukta isabet efekti görünmez. Geri tepme konukta mermiden ve yumruktan, En İyi An tekrarında kayıttan okunur.
- Seçilen sevinç dansı varsa karakterin varsayılan zafer animasyonundan önce gelir.

## Yükleme ve hız

- Açılışta yalnız ilk maçta görülebilecek resimler istenir: beş oyuncu gövdesi, dokuz silahın temel hâli, oklava, oyuncunun kendi kostümü ve takılı kademeleri. Kalanı oyun dosyaları bitince üçer üçer iner. Resmi gelmemiş bir kademe istenirse öne alınır, o sırada aynı silahın alt kademesi görünür.
- Geri sayımda o maçın gövdeleri ve silahları çözülür, oyuncunun kaplamalı silahları boyanır. Böylece ilk sandık maçın ortasında takılma yapmaz.
- Parıltı, yıldız ve ezikler bir kez boyanıp resim olarak basılır. Karede yeni geçiş (gradient) kurma: `test/clay-fx.test.cjs` bunu denetler.
- `SavrulClay.level` oyunun kalite kademesidir (0 tam, 1–2 seyrek). Yeni bir efekt eklerken bu değere uy.

## Blender ve dışa aktarım

[Karakterler](Savrul-Karakterler.blend) ve [Silahlar](Savrul-Silahlar.blend) Blender 4.3.2 ile hazırlandı. Dosyaları açıp 1–96 kare arasındaki hareketleri 24 fps ile oynatabilirsin. Oyunda gövdeler ve silahlar saydam katmanlardır. Yüz, aksesuarlar ve hareketler Canvas üzerinde birleştirilir.

`png/` klasöründe 57 oyun katmanı ile 20 tam portre var. Gövdelerin gözlerini ve ayaklarını saydam katmana ekleme. Oyun bunları ayrıca çizer. Katmanları değiştirirken orijinal tuvali, yönü ve merkezi koru. Portreler uygulamaya aktarılmaz.

PNG dosyalarını güncelledikten sonra depo kökünde aşağıdaki komutlarla WebP oluşturabilirsin. Araç bağımlılıkları geçici bir klasöre kurulur.

```sh
TOOLS=$(mktemp -d)
npm install --prefix "$TOOLS" --no-save sharp@0.35.5 playwright@1.62.1
export NODE_PATH="$TOOLS/node_modules"
node art/clay/export.cjs
```

Modelleri betiklerden yeniden üretmek istersen boş bir dizinde çalış. Betikler aynı adlı Blender dosyalarını yeniden yazar ve mevcut PNG karelerini atlar. Düzenlediğin sahneler için önce yedek al.

```sh
SCENE=$(mktemp -d)
cp art/clay/sculpt.py art/clay/animate.py "$SCENE/"
blender -b --factory-startup -t 4 -P "$SCENE/sculpt.py" -- heroes
blender -b --factory-startup -t 4 -P "$SCENE/sculpt.py" -- weapons
blender -b --factory-startup -t 4 -P "$SCENE/sculpt.py" -- roller
blender -b "$SCENE/Savrul-Karakterler.blend" -P "$SCENE/animate.py"
blender -b "$SCENE/Savrul-Silahlar.blend" -P "$SCENE/animate.py"
```

## Doğrulama

Depo kökünde Node.js 22 veya 24 ile çalıştır. Tarayıcı testleri için üstteki araç kurulumu ve aynı terminaldeki `NODE_PATH` gerekir. Hazır tarayıcılar varsa `CHROMIUM` ve `WK` ile çalıştırılabilir dosyalarını gösterebilirsin.

```sh
npm --prefix server/signal ci --ignore-scripts
node --test
"$TOOLS/node_modules/.bin/playwright" install chromium webkit
node art/clay/verify.cjs
ENGINE=webkit node art/clay/verify.cjs
```

Test, 844 × 390 dokunmatik görünümde ana menü düğmelerini karşılaştırır, Atölye’den antrenmana geçer ve 36 kombinasyonda kuklaya ateş eder. Gövde hareketlerini, oklava mesafesini ve bekleme süresini, Ahtapot Kolu seçimini ve denemelerin bakiyeyi etkilemediğini kontrol eder. Test tarayıcısı yalnızca yerel dosyaları okur. Fiziksel cihazda performans ve gerçek çok oyunculu oturum ayrıca kontrol edilmelidir.
