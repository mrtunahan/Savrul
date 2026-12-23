# Savrul! · Etkinlikler

Bu klasörde aynı beş sekmenin iki tasarımı var. **A**, kalan görevi karakter ve Hızlı Oyna düğmesiyle öne çıkarır. **B**, bütün görevleri tek listede ve sekmeleri solda gösterir. A tasarım önerisidir. İki yerleşim de karşılaştırma için sunuluyor.

[İnteraktif HTML](Savrul-Etkinlikler.html) · [Tüm ekranlar](Genel-bakis.png) · [Düzenlenebilir kaynak](src/)

HTML dosyasını yerel olarak tarayıcıda aç. Üstteki A/B düğmeleri aynı sekmeyi iki düzende gösterir. Oklarla kademeleri ve arenaları gezebilirsin. Bakiye, ay, ödüller ve görev durumları örnek veridir. Demo maç başlatmaz, ödül vermez veya satın alma yapmaz.

![Günlük görevler için iki farklı düzen](A-B.png)

| Ekran | A · Üst menü | B · Yan menü |
| --- | --- | --- |
| Günlük görevler | [Kalan görev](screens/A-01-Gorevler.png) | [Görev listesi](screens/B-01-Gorevler.png) |
| Hamur Kartı | [A](screens/A-02-Hamur-Karti.png) | [B](screens/B-02-Hamur-Karti.png) |
| Sezon | [A](screens/A-03-Sezon.png) | [B](screens/B-03-Sezon.png) |
| Arena kartları | [A](screens/A-04-Arenalar.png) | [B](screens/B-04-Arenalar.png) |
| Takvim | [A](screens/A-05-Takvim.png) | [B](screens/B-05-Takvim.png) |

## Claude için uygulama notları

Seçilen düzeni güncel oyun kodundaki Etkinlikler ekranına uygula. Bu dal yalnızca tasarım referansı içerir. Kullanıcıya gösterilen oyunda A/B seçicisine, örnek verilere ve demo açıklama pencerelerine yer verme.

- `www/index.html` içinde `#events`, sekme kimlikleri, `aria-controls` ve panel ilişkilerini koru. `www/events.css` değişikliklerini Etkinlikler ile sınırla. Prototipteki genel CSS kurallarını oyunun tamamına taşıma.
- `www/game.js` içinde `eventPage`, `eventCounter` ve `evBadge` ile sekme seçimini, alınabilir ödül bildirimlerini ve sayaçları güncel tut. `www/workshop.js` ve mevcut oyun kaydı veri kaynağı olarak kalsın. Fiyat, ödül, ilerleme ve kayıt kurallarını koru.
- Hamur dokusunu karakterlerde, resimlerde ve kırmızı başlıkta öne çıkar. Krem zemin üzerinde moru seçili sekme ve ana eylem için, yeşil onayı tamamlanma için kullan. Seçimi ve tamamlanmayı metin veya simgeyle de belirt. İkincil açıklamaları daha hafif yaz. Sürekli parlayan dekorlardan kaçın.

### Beş sekmenin davranışı

1. **Günlük görevler** · `dailyUI()` ve `prog.daily.list` üzerinden çiz. A'da ilk tamamlanmamış görevi öne çıkar. Başka açık görevler varsa sağda onları da göster ve seçilebilir yap. B'de açık görevleri listenin başına al. Hepsi bittiğinde bonusun alındığını göster. Otomatik verilen ödülü ikinci kez verme. Hızlı Oyna, ana menüdeki yükleme ve can kontrollerini kullanmalı. Görev özel bir oyun modu gerektiriyorsa uygun moda yönlendir. Silah, maç kuralı veya sonuç garanti etme.
2. **Hamur Kartı** · `cardUI()` ve `workshop.card()` ile sıradaki kademeyi ve kalan puanı hesapla. Ücretsiz ve Altın ödülleri aynı sütunda karşılaştır. İlk açılışta ilgili kademeyi göster. Tüm kademelere erişim, tekli ve toplu ödül alma, Altın Kart detayları, onay ve yetersiz bakiye akışlarını koru. Son kademede negatif puan gösterme.
3. **Sezon** · `seasonUI()`, `workshop.album()` ve `workshop.milestones` üzerinden bir sonraki hedefe kalan maç sayısını, rozetleri ve ayı güncelle. Tüm hedefler tamamlandığında bunu belirt.
4. **Arenalar** · `albumUI()`, `MAPS` ve `arenaThumb` kullan. Kart sayısını harita listesinden üret. Toplananları onayla, diğerlerini daha soluk göster. Her karta dokununca o harita seçilerek Özel Maç açılsın.
5. **Takvim** · `loginUI()` ve `workshop.login()` ile bugün alınabilir hediye varsa alma düğmesini göster. Alındıktan sonra sıradaki hediyeyi öne çıkar. `loginPanel` bağımsız giriş penceresiyle paylaşılıyor. Tek panel ve mevcut `claimLogin()` akışını koru. Yedinci günden sonra serinin geçişini kontrol et.

### Kaynak ve kontrol

- `src/template.html` ana yerleşimi ve görevleri, `src/more.css` diğer görünümleri ve telefon düzenini, `src/views.js` sekmelerin içeriğini, `src/nav.js` geçişleri içerir. Kaynakları okuyarak çalışmak için gömülü görsellerle dolu HTML dosyasını açmak gerekmez.
- Prototipi yeniden üretmek için depo kökünde `node docs/design/etkinlikler/src/build.cjs` çalıştır. Node.js ve depodaki `www/assets` ile `www/fonts` yeterlidir. Bu komut yalnızca örnek HTML'i yazar.
- Uygulamadan sonra `npm test` çalıştır. Yatay telefonda özellikle 667×375, 844×390, 932×430 ve tablette 1024×768 boyutlarını dene. Çentik paylarını, parmakla dokunmayı, klavye odağını, uzun çevirileri ve Arapça sağdan sola akışı kontrol et. Yeni metinleri oyunun mevcut çeviri sistemine ekle.
- Görevlerin hiçbiri, bir kısmı ve tamamı bittiğinde ekranı kontrol et. Gün değişimini, alınabilir ve alınmış hediyeleri, sayfalar arası gezinmeyi ve art arda dokununca ödülün yalnızca bir kez verilmesini dene. Gerçek satın alma başlatmadan mağaza durumlarını test et.
