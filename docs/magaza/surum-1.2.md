# Savrul 1.2 (iOS) — yeni sürüm adımları

1.1 yayında. 1.2, Hamur Ligi'ni, yeni hamleleri ve yeni sandık eşyalarını getirir.
Projede **Version 1.2**, **Build 4** hazır (`MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`).
Mac'teki imza ayarları aynı dosyada durduğu için Build numarası orada yükseltilir; açılış videosu
**Build 6** ile gider. Aşağıdaki "Build 4" yerine bunu kullan.

## 0. Önce sunucu
Gizlilik sayfaları ve lig ekranı web'de de güncel olmalı. Sunucuda:
`cd ~/savrul && git pull --ff-only && ./deploy/web-deploy.sh`

## 1. App Store Connect'te sürümü aç
1. Distribution > sol üstte **iOS App** yanındaki **+** > sürüm numarası: `1.2`.
2. 1.1'deki metinler ve görseller yeni sürüme kopyalanır.

## 2. Mac'te derle ve yükle
1. Terminal, proje klasöründe: `git pull`, sonra `npm ci`, sonra `npx cap sync ios`.
2. `npx cap open ios` ile Xcode'u aç. App hedefi > General: **Version 1.2**, **Build 4** görünmeli.
3. Arşivlemeden önce kendi iPhone'unda çalıştır ve aşağıdaki kontrol listesini geç.
4. Cihaz olarak **Any iOS Device (arm64)**, sonra **Product > Archive** > **Distribute App > App Store Connect**.
5. Yükleme "build numarası kullanılmış" derse Build'i `5` yap ve tekrar arşivle.
6. Derleme işlendikten sonra 1.2 sürüm sayfasında **Build** bölümünden seç.

### Telefonda kontrol listesi
- [ ] Uygulama baştan açılınca açılış videosu oynuyor, dokununca geçiliyor, sessiz tuşunda ses çıkmıyor.
- [ ] Hızlı maç açılıyor, akıcı oynanıyor, maç sonu ekranı geliyor.
- [ ] Hamur Ligi açılıyor, liste geliyor; başka bir oyuncunun satırındaki ⚑ düğmesi çalışıyor.
- [ ] Lig maçı bitince puan değişiyor (5. seviye gerekir).
- [ ] Çevrimiçi oda kurulup başka bir cihazdan girilebiliyor.
- [ ] Ödüllü reklam açılıyor, ödül geliyor.
- [ ] Coin dükkânında fiyatlar görünüyor; **Satın alımları geri yükle** çalışıyor.
- [ ] Eski sürümün üstüne kurulunca coin, seviye ve isim duruyor.

## 3. Sürüm sayfası (her dilde)
- **What's New in This Version**: aşağıdaki metinler. Zorunlu.
- **Promotional Text** ve **Description**: `docs/magaza/metinler.md` (lig ve yeni hamleler eklendi).
- Subtitle, Keywords, URL'ler ve görseller aynı kalabilir.
- **App Review Information > Notes**: `docs/magaza/metinler.md` içindeki İngilizce inceleme notu
  (lig bölümü eklendi; eskisinin yerine tamamını yapıştır).

## 4. App Privacy
1.1'de Name, User ID ve Gameplay Content işaretlendiyse yeni bir şey eklemek gerekmez: lig puanı da
aynı türe girer. Gizlilik sayfaları lig bilgisiyle güncellendi, adresleri değişmedi.

## 5. Gönder
**Add for Review** > **Submit**. Onaydan sonra yayın: elle ya da otomatik.

---

## What's New in This Version

### Türkçe
```
• Hamur Ligi: botlara karşı lig maçları oyna, 7 rütbede yüksel, her ay sezon ödülünü al
• Üst rütbelerde harita yasaklama, duruş seçimi ve 3 raundluk maçlar
• Yeni hamleler: hamur yumruğu, yere çakma, hızlı düşüş, kusursuz kalkan ve boş silahı fırlatma
• Özel maçta duruşunu seç: Dengeli, Güç, Hız ya da Savunma
• Yeni sandık eşyaları: zıplayan bomba, hamur gülle ve hamur yardımcısı
• Botlar daha akıllı
• Yenilenen sıralama, duraklatma ve maç sonu ekranları
• Daha akıcı oyun ve birçok düzeltme
```

### English
```
• Clay League: play ranked matches against bots, climb 7 ranks and claim a season reward every month
• Map bans, stance drafts and best-of-3 matches at higher ranks
• New moves: clay punch, ground pound, fast fall, perfect shield and throwing your empty weapon
• Choose your stance in custom matches: Balanced, Power, Speed or Defense
• New crate items: bouncing bomb, clay cannonball and clay helper
• Smarter bots
• Redesigned leaderboard, pause and match-end screens
• Smoother gameplay and many fixes
```

### العربية
```
• دوري الصلصال: العب مباريات مصنّفة ضد الروبوتات وارتقِ عبر 7 رتب واحصل على جائزة الموسم كل شهر
• حظر الخرائط واختيار الوضعية ومباريات الأفضل من 3 في الرتب العليا
• حركات جديدة: لكمة الصلصال، والضربة الأرضية، والسقوط السريع، والدرع المثالي، ورمي السلاح الفارغ
• اختر وضعيتك في المباراة المخصصة: متوازن أو قوة أو سرعة أو دفاع
• عناصر جديدة في الصناديق: قنبلة قافزة وقذيفة صلصال ومساعد الصلصال
• روبوتات أذكى
• شاشات جديدة للترتيب والإيقاف المؤقت ونهاية المباراة
• لعب أكثر سلاسة وإصلاحات كثيرة
```

### Français
```
• Ligue Pâte : affronte les bots en matchs classés, grimpe 7 rangs et gagne une récompense de saison chaque mois
• Cartes bannies, choix de posture et matchs au meilleur des 3 manches aux rangs élevés
• Nouveaux coups : poing de pâte, écrasement, chute rapide, bouclier parfait et lancer de l'arme vide
• Choisis ta posture en match personnalisé : Équilibré, Force, Vitesse ou Défense
• Nouveaux objets dans les caisses : bombe rebondissante, boulet de pâte et assistant en pâte
• Des bots plus malins
• Classement, pause et fin de match : des écrans repensés
• Un jeu plus fluide et de nombreuses corrections
```

### Español
```
• Liga Plastilina: juega partidas clasificatorias contra bots, sube por 7 rangos y gana un premio de temporada cada mes
• Veto de mapas, elección de postura y partidas al mejor de 3 rondas en los rangos altos
• Golpes nuevos: puñetazo de plastilina, golpe al suelo, caída rápida, escudo perfecto y lanzar el arma vacía
• Elige tu postura en la partida personalizada: Equilibrada, Fuerza, Velocidad o Defensa
• Objetos nuevos en las cajas: bomba saltarina, bala de plastilina y ayudante de plastilina
• Bots más listos
• Pantallas renovadas de clasificación, pausa y final de partida
• Juego más fluido y muchas correcciones
```
