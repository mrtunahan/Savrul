# Savrul 1.1 (iOS) — yeni sürüm adımları

1.0 yayında. 1.1, 5 dil, global sıralama, yeni oyun türleri ve kendi çevrimiçi sunucumuzu getirir.
Projede **Version 1.1**, **Build 3** hazır (`MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`).

## 1. App Store Connect'te sürümü aç
1. Distribution > sol üstte **iOS App** yanındaki **+** > sürüm numarası: `1.1`.
2. 1.0'daki metinler ve görseller yeni sürüme kopyalanır; değiştirmek istediğin yerleri güncelle.

## 2. Mac'te derle ve yükle
1. Terminal: `git pull`, sonra `npm ci`, sonra `npx cap sync ios`.
2. Xcode: App hedefi > General'da **Version 1.1**, **Build 3** göründüğünü kontrol et.
3. Cihaz olarak **Any iOS Device (arm64)**, sonra **Product > Archive** > **Distribute App > App Store Connect**.
4. Yükleme "build numarası kullanılmış" derse Build'i `4` yap ve tekrar arşivle.
5. Derleme işlendikten sonra 1.1 sürüm sayfasında **Build** bölümünden seç.

## 3. Sürüm sayfası
- **Marketing URL** (her dilde): `https://oyun.dolcefarniente.com.tr/`
  AdMob, app-ads.txt dosyasını mağazadaki geliştirici web sitesinde arar; bu alan onu netleştirir.
- **Support URL**: dilin destek sayfası (`docs/magaza/metinler.md`).
- **What's New in This Version**: aşağıdaki metinler, dil başına.
- Yeni diller (English, Arabic, French, Spanish) ve onların Subtitle, Promotional Text, Keywords,
  Description alanları: `docs/magaza/metinler.md`. Görseller ve videolar Codex'ten.
- **App Review Information > Notes**: `docs/magaza/metinler.md` içindeki İngilizce inceleme notu
  (sıralama moderasyonu dahil).

## 4. App Information ve App Privacy
- App Information > **Privacy Policy URL**: her dil için kendi gizlilik sayfası.
- App Privacy: sıralama için **Name**, **User ID**, **Gameplay Content** ekle; kullanıcıya bağlı,
  izleme yok (ayrıntı `docs/magaza/metinler.md`).
- In-App Purchases: her ürüne 4 yeni dilin görünen adı ve açıklaması (`docs/magaza/metinler.md`).

## 5. Gönder
**Add for Review** > **Submit**. Onaydan sonra yayın: elle ya da otomatik.

---

## What's New in This Version

### Türkçe
```
• 4 yeni dil: İngilizce, Arapça, Fransızca ve İspanyolca
• Global sıralama: Kolay, Orta ve Zor için haftalık ve tüm zamanlar listeleri
• Yeni oyun türleri: 2'ye 2 Takım maçı, Tepenin Kralı ve Coin avı
• Botların artık kişilikleri var ve üst platformlara tırmanıyorlar
• Kamp Alanı'na 5 yeni bölüm ve yıldız hedefleri
• Savrulurken yön ver; kalkan ve hamur bombası sandıkları
• Çevrimiçi: daha hızlı ve kararlı bağlantı, kolay oda kodu ve davet linki
• Maç sonu en iyi an tekrarı ve birçok düzeltme
```

### English
```
• 4 new languages: English, Arabic, French and Spanish
• Global leaderboard: weekly and all-time lists for Easy, Medium and Hard
• New game types: 2v2 Team match, King of the Hill and Coin hunt
• Bots now have personalities and climb to upper platforms
• 5 new Camp levels with star goals
• Steer while you fly; shield and clay bomb crates
• Online: faster, more stable connections, easy room codes and invite links
• Best-moment replay after each match, plus many fixes
```

### العربية
```
• 4 لغات جديدة: الإنجليزية والعربية والفرنسية والإسبانية
• ترتيب عالمي: قوائم أسبوعية وعلى مر الزمن للمستويات السهل والمتوسط والصعب
• أنماط لعب جديدة: مباراة فرق 2 ضد 2، ملك التلّة، وصيد العملات
• للروبوتات الآن شخصيات، وتتسلق المنصات العليا
• 5 مراحل جديدة في المعسكر مع أهداف النجوم
• وجّه نفسك أثناء الطيران؛ صناديق الدرع وقنبلة الصلصال
• اللعب عبر الإنترنت: اتصال أسرع وأكثر ثباتًا، ورمز غرفة ورابط دعوة سهلان
• إعادة أفضل لحظة بعد كل مباراة، وإصلاحات كثيرة
```

### Français
```
• 4 nouvelles langues : anglais, arabe, français et espagnol
• Classement mondial : listes hebdomadaires et de tous les temps pour Facile, Moyen et Difficile
• Nouveaux types de partie : match en équipes 2 contre 2, Roi de la colline et Chasse aux pièces
• Les bots ont désormais une personnalité et grimpent sur les plateformes en hauteur
• 5 nouveaux niveaux au Camp avec des objectifs étoiles
• Dirige-toi pendant que tu voles ; caisses bouclier et bombe de pâte
• En ligne : connexion plus rapide et plus stable, code de salon et lien d'invitation simples
• Rediffusion du meilleur moment après chaque match et de nombreuses corrections
```

### Español
```
• 4 idiomas nuevos: inglés, árabe, francés y español
• Clasificación mundial: listas semanales e históricas para Fácil, Media y Difícil
• Nuevos tipos de partida: Partida por equipos 2 contra 2, Rey de la colina y Caza de monedas
• Los bots ahora tienen personalidad y trepan a las plataformas altas
• 5 niveles nuevos en el Campamento con objetivos de estrellas
• Dirígete mientras sales volando; cajas de escudo y bomba de plastilina
• En línea: conexión más rápida y estable, código de sala y enlace de invitación sencillos
• Repetición del mejor momento tras cada partida y muchas correcciones
```
