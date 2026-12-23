# Savrul! · Atölye karakterleri

Bu dal, yedi karakter kategorisini çalışan oyun kodunda güncelliyor. Kırmızı Atölye kurdelesi, üst sekmeler ve cüzdan yerinde kalıyor. Görselleri karşılaştırmak için aşağıdaki kartlara dokunarak tam boy açabilirsin.

| Saç | Göz |
|---|---|
| [![Alev saçlı mavi hamur](01-sac.jpg)](01-sac.jpg) | [![Kalp gözlü mor hamur](02-goz.jpg)](02-goz.jpg) |
| **Kulak** | **Ağız** |
| [![Tavşan kulaklı kırmızı hamur](03-kulak.jpg)](03-kulak.jpg) | [![Dişli gülümseme](04-agiz.jpg)](04-agiz.jpg) |
| **Aksesuar** | **Hareket** |
| [![Mırmır büyücü şapkasını deniyor](05-aksesuar.jpg)](05-aksesuar.jpg) | [![Salınarak yürüme denemesi](06-hareket.jpg)](06-hareket.jpg) |

### Sevinç dansı

[![Taçlı karakter zıplayıp Yaşa diye bağırıyor](07-sevinc.jpg)](07-sevinc.jpg)

## Claude için uygulama notu

`design/atolye-karakter-efektleri` dalının başlangıcı `f046bb7e78e0a774736289164efd02281b7ff946`. Bu sürümdeki silah tezgâhı korunuyor. Hedef dal ilerlediyse önce iki dalın farklarını karşılaştır ve hedef dalda eklenen özellikleri koru. Dört uygulama dosyasındaki farkları birlikte uygula ve test dosyasını taşı. Entegrasyonda aşağıdaki sınırları koru.

- [workshop-art.js](../../../www/workshop-art.js) yüz, saç, kulak ve aksesuar katmanlarını derinliğe göre çizer. Yüzde göz kırpma, bakış, yanak, diş ve dil ayrıntıları var. Çerçeveler ışık alır, alev saç kıvılcım çıkarır, kulaklar ayrı zamanlarda esner. Baş üstünde dönen parçalar ayrı katmanda kalır.
- [workshop-stage.js](../../../www/workshop-stage.js) tezgâhta uzun kulaklara, başlıklara, zıplamaya ve baş üstü parçalarına yer ayırır. Dansı ve balonu, ana oyunun kullandığı `SavrulWorkshopArt.paint` ile çizer.
- [workshop-ui.js](../../../www/workshop-ui.js) yedi kategoride yakın plan kartlar ve sayfa geçişleri sunar. Takılı parçada sarı zemin ve yeşil tik, denemede mor çerçeve görünür. Kilitli parçayı denemek için karta dokun veya kartı tezgâha sürükle. Alışveriş, mevcut satın alma işlevinden geçer. Seçili dansı yeniden oynatmak için **Nidayı dinle** düğmesini kullan.
- [workshop.css](../../../www/workshop.css) yeni kart düzenini yalnız bu görünümlerde etkinleştirir. Dikey ekranda kartlar üç sütuna geçer. Yatayda tezgâhın altında eylem düğmeleri, sağında kartlar bulunur.
- [workshop-character.test.cjs](../../../test/workshop-character.test.cjs) dans döngüsünü, esnemeyi, azaltılmış hareketi, adımları ve baş üstü boşluğunu kontrol eder.

`www/workshop.js` içindeki katalog sırası, paylaşım kodları, karakter kayıtları, tarifler ve fiyatlar aynı kalmalı. `game.js` zaten maç ve podyumda ortak çizimi çağırıyor. Fizik, çarpışma alanı, karakter gücü, ağ mesajları, ses dosyaları ve satın alma kuralları değişmiyor. Demo ve ekran görüntüleri `docs` içinde kalır. Mobil uygulama için yeni bir dosya indirme adımı veya bağımlılık gerekmez.

## Yerel prova

Depo kökünden çalıştır.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

- [Karşılaştırma demosu](http://127.0.0.1:8080/docs/menuler/atolye-karakter/) aynı çizim kodunu kullanır. Beş karakteri yan yana gösterir. Alttan bölüm seçilebilir ve görüntü duraklatılabilir. Buradaki örnekler oyuncu kaydına yazılmaz. Demo sessizdir.
- [Oyun](http://127.0.0.1:8080/www/) içinde Atölye → Karakter yolunu izle. **Dene** ile hareketi, sevinç dansında **Nidayı dinle** ile animasyonu ve mevcut sesi kontrol et. Fiziksel cihazda dokunma, sürükleme ve ses kontrolünü tekrarla.

| Hareket | Görsel karşılık |
|---|---|
| Klasik, Sekerek, Salınarak, Kayar gibi, Yay adımı | Adım ritmi, esneme, yana yatma, renkli iz veya yere basışta toz |
| Zıpla · Yaşa! | İki ayrı sıçrama, inişte ezilme ve konfeti |
| Dön · Vay! | Tek tur ve yıldız izi |
| Poz · Ta da! | Salınımdan sonra sabit poz ve yıldız parlamaları |
| Kay · Kaydım! | Geriye kayış, adım ve uçuşan notalar |
| Çifte dönüş · Hop! | Havada iki tur ve iki yıldız izi |

## Kontrol

```sh
node --test test/workshop-character.test.cjs test/workshop-orbit.test.cjs
npm ci --prefix server/signal
npm test
```

Bu dalda 147 test geçti. Chromium ve WebKit üzerinde emüle edilmiş telefon boyutları, Chromium üzerinde tablet ve dikey düzen kontrol edildi. Deneme bakiyesiyle vazgeçme, yetersiz bakiye, sürükleme, tek ödeme, tekrar takma, tarifli parçaların sayfaları ve sıfırlama denendi. Geçici kayıtta Hızlı Oyna açıldı. Podyumu kontrol etmek için test oturumunda maç sonu çağrıldı. Fiziksel iOS ve Android cihazda performans, dokunma ve ses henüz doğrulanmadı.
