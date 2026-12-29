# Çevrimiçi mod sunucusu (Docker yok)

Çevrimiçi maçlarda oyun verisi oyuncular arasında doğrudan (WebRTC) akar. Çevrimiçi özellikler aşağıdaki servisleri kullanır.

1. **Oda sunucusu** (`server/signal`, Node.js): oyuncular oda koduyla birbirini burada bulur.
   `https://oyun.dolcefarniente.com.tr/peerjs/` adresinden nginx üzerinden yayınlanır.
2. **TURN sunucusu** (coturn): mobil veri ve sıkı ağlarda doğrudan bağlantı kurulamazsa
   oyun verisini aktarır. Bu olmadan bazı oyuncular odaya katılamaz.
3. **Sıralama** (aynı Node.js servisi, `/api/rank/`): botlara karşı Hızlı Oyna ve Özel Maç
   skorlarını haftalık ve tüm zamanlar listelerinde tutar. Veriler
   `/var/lib/savrul-signal/rank.json` dosyasında durur.
4. **Oyuncu hesabı** aynı süreçte `/api/rank/auth/` altında çalışır. [Google ve Apple ayarları](giris.md) isteğe bağlıdır.

Uygulama önce kendi sunucumuzu dener; ulaşamazsa herkes aynı şekilde PeerJS'in ücretsiz genel
sunucusuna döner. Yani sunucu kapalıyken de oyun bozulmaz, ama güvenilir olan kendi sunucumuzdur.

Sunucudaki diğer servislere (offline asistan, Hookly) dokunulmaz: oda sunucusu yalnız
`127.0.0.1:9100`'ü dinler, TURN ise 3478 ve 49160–49260 UDP portlarını kullanır.

## Adımlar

Her komutu tek tek çalıştır; bir adımda hata çıkarsa dur ve çıktıyı gönder.

### 1. Node.js sürümü
```bash
node -v
```
Node.js 22 veya üstünü kullanın. systemd altında çalışan Node.js sürümünü de kontrol edin.

### 2. Depoyu güncelle
```bash
cd ~/savrul && git pull --ff-only
```

### 3. Oda sunucusunu kur
```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin savrul
```
```bash
sudo mkdir -p /opt/savrul-signal && sudo cp ~/savrul/server/signal/package.json ~/savrul/server/signal/package-lock.json ~/savrul/server/signal/server.js ~/savrul/server/signal/rank.js ~/savrul/server/signal/auth.js ~/savrul/server/signal/stats.js ~/savrul/www/name-filter.js ~/savrul/www/league-rules.js /opt/savrul-signal/
```
```bash
cd /opt/savrul-signal && sudo npm ci --omit=dev
```

### 4. Gizli anahtarı üret (sunucuda kalır, kimseye gönderme)
```bash
sudo sh -c 'umask 077; printf "PORT=9100\nHOST=127.0.0.1\nTURN_HOST=oyun.dolcefarniente.com.tr\nTURN_SECRET=%s\nRANK_FILE=/var/lib/savrul-signal/rank.json\nADMIN_TOKEN=%s\n" "$(openssl rand -hex 32)" "$(openssl rand -hex 24)" > /etc/savrul-signal.env'
```

### 5. Servisi başlat
```bash
sudo cp ~/savrul/deploy/savrul-signal.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now savrul-signal
```
```bash
curl -s http://127.0.0.1:9100/peerjs/health
```
`{"ok":true,"peers":0}` görmelisin.
```bash
curl -s "http://127.0.0.1:9100/api/rank/top?diff=1&period=week"
```
`{"rows":[],...}` görmelisin (liste henüz boş).

### 6. nginx'e ekle (certbot'un düzenlediği dosya korunur, yalnız bir satır eklenir)
```bash
sudo cp ~/savrul/deploy/savrul-signal.nginx /etc/nginx/snippets/savrul-signal.conf
```
```bash
sudo sed -i '\#root /var/www/savrul/current;#a\    include snippets/savrul-signal.conf;' /etc/nginx/sites-available/oyun.dolcefarniente.com.tr
```
```bash
sudo nginx -t && sudo systemctl reload nginx
```
```bash
curl -s https://oyun.dolcefarniente.com.tr/peerjs/health
```

### 7. TURN sunucusu (coturn)
```bash
sudo apt install -y coturn
```
```bash
sudo cp -n /etc/turnserver.conf /etc/turnserver.conf.orijinal; sudo cp ~/savrul/deploy/turnserver.conf /etc/turnserver.conf
```
```bash
sudo sh -c 'sed -i "s/^static-auth-secret=.*/static-auth-secret=$(grep ^TURN_SECRET= /etc/savrul-signal.env | cut -d= -f2)/" /etc/turnserver.conf && chown root:turnserver /etc/turnserver.conf && chmod 640 /etc/turnserver.conf'
```
```bash
sudo systemctl enable coturn && sudo systemctl restart coturn && systemctl is-active coturn
```

### 8. Güvenlik duvarı
```bash
sudo ufw status
```
"Status: active" ise:
```bash
sudo ufw allow 3478/udp && sudo ufw allow 3478/tcp && sudo ufw allow 49160:49260/udp
```
Sunucu sağlayıcının panelinde ayrı bir güvenlik duvarı varsa aynı portları orada da aç.

### 9. Web sürümünü yayınla
```bash
cd ~/savrul && ./deploy/web-deploy.sh
```

### 10. Dene
- Bir telefonda oyunu aç, **Çevrimiçi > Oda Kur**, **Davet et** ile linki başka bir telefona gönder.
- Diğer telefonda linke dokun (web sürümü açılır ve odaya katılır) ya da uygulamada **Odaya Katıl**'a kodu yaz.
- Biri Wi-Fi, diğeri mobil verideyken seçilen ICE aday çiftini incele. TURN kullanıldığını doğrulamak için adaylardan birinin `relay` olduğunu kontrol et.

## Lig ödülleri ve yeniden başlatma

Önce mevcut `rank.json` dosyasını yedekle, ardından sunucuyu güncelle. Web ve mobil istemcileri sonrasında yayınla. İlk güncellemeyi aktif maç sayısı düşükken yap. Önceki sunucu biletleri yalnız bellekte tutuyor.

- `/league/claim` aynı oyuncu, sezon ve istek kimliğiyle yeniden çağrıldığında aynı makbuzu döndürür. Sunucu makbuzu diske yazdıktan sonra yanıt verir. Ödül dönemi değişince onaylanmamış eski istek kapanır. Eski istemcilerin tek seferlik isteği de desteklenir.
- Normal ve lig biletleri puanlarla aynı dosyada saklanır. Normal kapanışta kayıt tamamlanır. Ani güç kaybında en son toplu yazımdan sonraki değişiklikler kaybolabilir. Bilet ömrü 45 dakikadır. Günlük yedekten açılan sunucu eski biletleri kabul etmez.
- `npm run verify` içinde geçici bir dosyayla yeniden başlatma, çift sonuç, süresi dolmuş bilet ve makbuz tekrarı sınanır. Tek bir sunucu süreci aynı dosyaya yazmalıdır.
- Günlüklerde `rank: yavaş kayıt` (100 ms) ve `rank: yavaş yanıt` (250 ms) satırlarını izleyin. Bu tanılama yalnız rota, durum ve süre bilgisi kullanır.

## Bakım
- Durum: `systemctl status savrul-signal coturn`
- Günlük: `journalctl -u savrul-signal -n 50` ve `journalctl -u coturn -n 50`
- Güncelleme (server.js, rank.js, auth.js, stats.js, name-filter.js veya league-rules.js değişirse): adım 3'teki `cp` ve `npm ci`, sonra `sudo systemctl restart savrul-signal`
- Sıralama yedeği: `sudo cp /var/lib/savrul-signal/rank.json ~/rank-yedek.json`

## Günlük sayılar (kaç kişi açtı, ertesi gün kaçı döndü)
Oyun, kimlik göndermeden günlük sayılar yollar (`server/signal/stats.js`, `/api/rank/beat`); kayıt
`/var/lib/savrul-signal/stats.json` dosyasındadır. Son 14 günün tablosu (yalnız sunucunun içinden):
```bash
T=$(sudo grep ^ADMIN_TOKEN= /etc/savrul-signal.env | cut -d= -f2)
```
```bash
curl -s -H "X-Admin-Token: $T" "http://127.0.0.1:9100/admin/rank/ozet?gun=14"
```
- **Açan:** o gün oyunu açan cihaz sayısı. **Yeni:** ilk kez açanlar. **D1 / D7:** o gün yeni gelenlerin 1 ve 7 gün sonra dönen yüzdesi.
- **İlk hediye** ilk dil penceresinden sonra gösterilen ilk takvim sayısını verir. **Eğitime geçiş** bu gösterimlerin ardından aynı sayfada ve günde ilk kez açılan eğitim ekranlarının oranıdır. Hediyeyi alma veya eğitimi bitirme koşulu yoktur. Veriler anonim toplamlardır.
- "Olaylar" satırı huniyi gösterir: `tutorial_complete`, `match_start_quick`, `level_up_2`, `camp_clear_1`, `ad_reward`, `purchase` …

## Sıralama yönetimi (isim kaldırma)
Yönetim yalnız sunucunun içinden çalışır; dışarıya açık değildir. Anahtar `/etc/savrul-signal.env`
dosyasındaki `ADMIN_TOKEN`'dır, kimseye gönderme. Önce anahtarı bu oturuma al:
```bash
T=$(sudo grep ^ADMIN_TOKEN= /etc/savrul-signal.env | cut -d= -f2)
```
Şikâyetleri gör (en yenisi sonda; `id` oyuncunun kimliği, `name` şikâyet edilen isim):
```bash
curl -s -H "X-Admin-Token: $T" http://127.0.0.1:9100/admin/rank/reports
```
Bir ismi gizle (oyuncu listede "Oyuncu1234" gibi görünür, skoru kalır). `who` yerine oyuncu
kimliği, listede görünen 6 harflik kısa kimlik ya da isim yazılabilir:
```bash
curl -s -H "X-Admin-Token: $T" -H "Content-Type: application/json" -d '{"who":"ISIM"}' http://127.0.0.1:9100/admin/rank/hide
```
Diğer işlemler aynı biçimde: `unhide` (gizlemeyi geri al), `ban` (oyuncuyu listeden çıkar,
yeni skor gönderemez), `remove` (oyuncunun tüm kaydını sil). Örnek:
```bash
curl -s -H "X-Admin-Token: $T" -H "Content-Type: application/json" -d '{"who":"ISIM"}' http://127.0.0.1:9100/admin/rank/ban
```
Aynı isim 3 farklı oyuncu tarafından şikâyet edilince kendiliğinden gizlenir; sen `unhide`
yaparsan bir daha kendiliğinden gizlenmez.
