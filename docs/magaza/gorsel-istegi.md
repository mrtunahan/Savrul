# 1.3 mağaza görselleri — Codex için istek

App Store için 80 görsel: 8 sahne × 5 dil × 2 cihaz. `docs/magaza/gorseller` içindekiler 1.0 döneminden kalma;
grafikler, menü, Atölye ve sıralama ekranı o günden beri değişti.

## Teslim
- `magaza-gorsel-istegi` dalından (güncel `main` + bu dosya) `design/magaza-gorselleri-1.3` dalını aç, işi oraya gönder. `main`'e birleştirme.
- Yalnız `docs/magaza/gorseller/` değişsin. `www/`, `server/`, `ios/` ve `android/` dosyalarına dokunma.
- Görselleri üreten betik varsa `docs/magaza/gorseller/uret/` klasörüne koy.
- Yol: `docs/magaza/gorseller/<tr|en|ar|fr|es>/<iphone|ipad>/<dosya>.jpg`. Eski kareler silinsin, her klasörde yalnız aşağıdaki sekiz dosya kalsın.

| Cihaz | Ölçü (yatay) | Biçim |
|---|---|---|
| `iphone` | tam **2868 × 1320** | JPG, sRGB, saydamlık yok, 1 MB altı |
| `ipad` | tam **2752 × 2064** | JPG, sRGB, saydamlık yok, 1 MB altı |

iPad karesi iPhone karesinin kırpılmışı olmasın; oyun iPad oranında (1376 × 1032) açılıp ayrıca çekilsin.

## Kurallar
1. **Kare içindeki oyun gerçek olsun.** `www/` yerelde çalıştırılıp ekran görüntüsü alınır. Apple uygulamanın kullanımını
   gösteren görüntü ister; yapay zekâyla çizilmiş oyun sahnesi, oyunda olmayan karakter, silah, harita ya da düğme olmaz.
   Çizim yalnız arka planda ve çerçevede serbest.
2. **Dil tutsun.** Karenin içindeki oyun da başlıkla aynı dilde olsun: sayfa açılmadan önce
   `localStorage.savrul_lang` değerini `tr`, `en`, `ar`, `fr` ya da `es` yap.
3. **Başlıkları aşağıdan aynen kopyala**, yeniden çevirme. Yazı oyunun kendi fontuyla: Baloo 2, Arapçada Baloo Bhaijaan 2 (`www/fonts/`).
   Arapça sağdan sola ve harfler bitişik görünmeli. Başlık tek satır; sığmazsa yazıyı küçült, metni kısaltma.
4. **Tema:** oyun hamuru. Sıcak krem çerçeve, kabartma yazı, kırmızı alt başlık şeridi; sekiz kare aynı aileden görünsün.
5. **Yazılmayacaklar:** fiyat, "ücretsiz", indirim, "1 numara", puan ya da yıldız yorumu, başka oyun ya da marka adı, Android ve Google Play.
6. **Oyuncu adları uydurma olsun** (Lara, Mateo, Yuki, Amira, Chloé gibi). E-posta, oda kodu, hata ayıklama yazısı görünmesin.
7. **Canlı sunucuya yazma:** çekim sırasında `oyun.dolcefarniente.com.tr` isteklerini engelle, sıralama verisini sahte yanıtla doldur.
8. Çentik ve köşe payı: önemli yazı ve karakterler kenarlara yapışmasın. Karakterler büyük ve okunur olsun;
   arama sonuçlarında ilk kare küçük görünür, en vurucu an orada olmalı.

## Sahneler

| Dosya | Karede ne var |
|---|---|
| `1-aksiyon.jpg` | Lokum Köprüsü'nde dört oyunculu maç, bir rakip savrulurken "Savrul!" yazısı |
| `2-portal.jpg` | Balon Vadisi ya da Neon Rıhtım: oyuncu kenardaki kaçış portalından çıkarken, iki portal da görünür |
| `3-tuzak.jpg` | Karamel Piramit, Buz Çatlağı ya da Pamuk Teras: haritanın tuzağı çalışırken |
| `4-cevrimici.jpg` | 3–5 oyunculu çevrimiçi maç, oyuncu adları görünür |
| `5-modlar.jpg` | Tepenin Kralı: bayraklı bölge ve puanlar |
| `6-atolye.jpg` | Yeni Atölye: silah yükseltme karşılaştırması ya da karakter kartları |
| `7-lig.jpg` | Hamur Ligi ekranı, oyuncu listede üst sıralarda |
| `8-menu.jpg` | Yeni ana menü |

## Başlıklar

### Türkçe (`tr`)
| Dosya | Başlık | Alt başlık |
|---|---|---|
| 1-aksiyon | Rakiplerini arenadan savur! | Hamurdan kahramanlar · 15 arena |
| 2-portal | Portaldan kaç! | Bir kenardan gir, karşıdan çık |
| 3-tuzak | Her haritada başka bir tuzak | Her birinin kendi sandık eşyası var |
| 4-cevrimici | Arkadaşlarınla çevrimiçi kapış | Oda kodunu paylaş · 2–5 oyuncu |
| 5-modlar | Her maç yeni bir oyun | Takım maçı · Tepenin Kralı · Coin avı |
| 6-atolye | Kahramanını hamurdan yoğur | Renk · şapka · silah · yetenek ağacı |
| 7-lig | Hamur Ligi'nde yüksel | Her ay yeni sezon |
| 8-menu | İnternet olmadan da oyna | Botlara karşı, istediğin an |

### English (`en`)
| Dosya | Başlık | Alt başlık |
|---|---|---|
| 1-aksiyon | Fling your rivals off the arena! | Clay heroes · 15 arenas |
| 2-portal | Escape through the portal! | In one side, out the other |
| 3-tuzak | A different hazard on every map | Each with its own crate item |
| 4-cevrimici | Battle your friends online | Share a room code · 2–5 players |
| 5-modlar | A new game every match | Team match · King of the Hill · Coin hunt |
| 6-atolye | Shape your own clay hero | Colors · hats · weapons · skill tree |
| 7-lig | Climb the Clay League | A new season every month |
| 8-menu | Play offline, anytime | Against bots, whenever you like |

### العربية (`ar`)
| Dosya | Başlık | Alt başlık |
|---|---|---|
| 1-aksiyon | أطِح بخصومك خارج الساحة! | أبطال من الصلصال · 15 ساحة |
| 2-portal | اهرب عبر البوابة! | ادخل من جهة واخرج من الأخرى |
| 3-tuzak | فخ مختلف في كل خريطة | ولكل خريطة غرضها الخاص |
| 4-cevrimici | نافس أصدقاءك عبر الإنترنت | شارك رمز الغرفة · من 2 إلى 5 لاعبين |
| 5-modlar | لعبة جديدة في كل مباراة | مباراة فرق · ملك التلّة · صيد العملات |
| 6-atolye | اصنع بطلك من الصلصال | ألوان · قبعات · أسلحة · شجرة مهارات |
| 7-lig | ارتقِ في دوري الصلصال | موسم جديد كل شهر |
| 8-menu | العب دون إنترنت | ضد الروبوتات في أي وقت |

### Français (`fr`)
| Dosya | Başlık | Alt başlık |
|---|---|---|
| 1-aksiyon | Éjecte tes rivaux de l’arène ! | Héros en pâte à modeler · 15 arènes |
| 2-portal | Fuis par le portail ! | Entre d’un côté, ressors de l’autre |
| 3-tuzak | Un piège différent sur chaque carte | Et un objet de caisse unique |
| 4-cevrimici | Affronte tes amis en ligne | Partage un code de salon · 2 à 5 joueurs |
| 5-modlar | Un nouveau défi à chaque match | Match en équipes · Roi de la colline · Chasse aux pièces |
| 6-atolye | Façonne ton héros en pâte à modeler | Couleurs · chapeaux · armes · arbre de talents |
| 7-lig | Grimpe dans la Ligue Pâte | Une nouvelle saison chaque mois |
| 8-menu | Joue même hors ligne | Contre des bots, quand tu veux |

### Español (`es`)
| Dosya | Başlık | Alt başlık |
|---|---|---|
| 1-aksiyon | ¡Lanza a tus rivales fuera de la arena! | Héroes de plastilina · 15 arenas |
| 2-portal | ¡Escapa por el portal! | Entra por un lado, sal por el otro |
| 3-tuzak | Una trampa distinta en cada mapa | Y un objeto de caja propio |
| 4-cevrimici | Enfréntate a tus amigos en línea | Comparte un código de sala · 2 a 5 jugadores |
| 5-modlar | Cada partida, un juego nuevo | Por equipos · Rey de la colina · Caza de monedas |
| 6-atolye | Moldea tu héroe de plastilina | Colores · sombreros · armas · árbol de habilidades |
| 7-lig | Sube en la Liga Plastilina | Una temporada nueva cada mes |
| 8-menu | Juega sin conexión | Contra bots, cuando quieras |

## Göndermeden önce kontrol
- [ ] 80 dosya var, ölçüler tam, saydamlık yok.
- [ ] Başlıklar ve kare içindeki dil her klasörde doğru.
- [ ] Hiçbir karede yarım yüklenmiş resim, kesik yazı ya da açık kalmış pencere yok.
- [ ] `git diff --stat origin/magaza-gorsel-istegi` yalnız `docs/magaza/gorseller/` gösteriyor.
