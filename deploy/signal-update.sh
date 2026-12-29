#!/usr/bin/env bash
# Savrul 5f37b19 için tek seferlik systemd güncellemesi.
# Ayrı dosyadan bash ile çalıştırın. Terminale betiğin metnini yapıştırmayın.
# Komutlar ve hata yakalayıcıları sadece bu alt kabuğa aittir.
savrul_signal_update() (
set -Eeuo pipefail
if [[ $# != 1 || ${1:-} != --uygula || -z ${BASH_SOURCE[0]:-} || ${BASH_SOURCE[0]} != "$0" ]]; then
  echo 'İşlem yapılmadı. Dosyayı inceleyin ve güncellemek için bash ile --uygula parametresini kullanın.' >&2
  exit 2
fi
umask 022
stop_with_error() { printf 'DURDU — %s\n' "$*" >&2; exit 1; }
service=savrul-signal
app=/opt/savrul-signal
state=/var/lib/savrul-signal
envfile=/etc/savrul-signal.env
snippet=/etc/nginx/snippets/savrul-signal.conf
api=http://127.0.0.1:9100
commit=5f37b19bc484cc2bc32080355f875bba574315c1
[[ $EUID == 0 ]] || stop_with_error 'Bu betik sunucuda root olarak çalıştırılır.'
for c in systemctl git tar npm curl sha256sum flock; do
  command -v "$c" >/dev/null || stop_with_error "$c kurulu değil."
done
exec 9>/run/lock/savrul-signal-update.lock
flock -n 9 || stop_with_error 'Başka bir güncelleme çalışıyor.'
systemctl is-active --quiet "$service" || stop_with_error 'savrul-signal servisi çalışmıyor.'
[[ $(systemctl show -p WorkingDirectory --value "$service") == "$app" &&
   $(systemctl show -p User --value "$service") == savrul &&
   -f "$app/server.js" && ! -L "$app" && -d "$state" ]] ||
  stop_with_error 'Çalışan servisin dizini, kullanıcısı veya kurulum düzeni farklı.'
grep -Fxq "RANK_FILE=$state/rank.json" "$envfile" ||
  stop_with_error 'Standart sıralama yolu doğrulanamadı. Mevcut ayarları koruyun.'
[[ ! -e "$app/data" ]] || stop_with_error 'Uygulama klasöründe veri bulundu. Kayıt yolunu kontrol edin.'
pid=$(systemctl show -p MainPID --value "$service")
runtime=$(readlink -f "/proc/$pid/exe")
[[ -x "$runtime" && ${runtime##*/} == node ]] || stop_with_error 'Çalışan Node.js yolu belirlenemedi.'
export PATH="${runtime%/*}:$PATH"
echo "Servisin Node.js sürümü $("$runtime" -v)"
"$runtime" -e 'process.exit(Number(process.versions.node.split(".")[0])>=22?0:1)' ||
  stop_with_error 'Servisin kullandığı Node.js 22 veya üzeri olmalı. Servis durdurulmadı.'
config_ok() {
  curl -fsS --max-time "$2" "$1/api/rank/auth/config" |
    "$runtime" -e '
      try {
        const o = JSON.parse(require("fs").readFileSync(0, "utf8"));
        if (!(o.googleClientId === null || typeof o.googleClientId === "string") || typeof o.apple !== "boolean") process.exit(1);
        console.log("Google " + (o.googleClientId ? "açık" : "kapalı") + ", Apple " + (o.apple ? "açık" : "kapalı"));
      } catch { process.exit(1); }'
}
check_https() {
  if config_ok https://oyun.dolcefarniente.com.tr 10; then
    echo 'BAŞARILI — Giriş API’si HTTPS üzerinden yanıt verdi.'
  else
    echo 'Yerel API çalışıyor. Dışarıdan HTTPS erişimini ve nginx ayarını kontrol edin.' >&2
    return 1
  fi
}
if config_ok "$api" 4 >/dev/null 2>&1; then
  echo 'Giriş API’si yerelde zaten çalışıyor. Servis değiştirilmedi.'
  check_https
  exit 0
fi
check_room() {
  curl -fsS --max-time 4 "$api/peerjs/health" |
    "$runtime" -e 'const s=JSON.parse(require("fs").readFileSync(0,"utf8"));process.exit(s.ok===true&&s.peers===0?0:1)'
}
check_room || stop_with_error 'Aktif oda bağlantısı var veya yerel oda servisi yanıt vermiyor. Daha sonra tekrar deneyin.'
work=$(mktemp -d /opt/savrul-signal-update.XXXXXXXX)
next=$work/next
mkdir "$next" "$work/source"
echo "Hazırlık ve yedek dizini $work"
repo=
for dir in "$PWD" "$HOME/savrul" "$HOME/Savrul"; do
  if git -C "$dir" cat-file -e "$commit^{commit}" 2>/dev/null; then
    repo=$dir
    break
  fi
done
[[ -n "$repo" ]] || stop_with_error 'Kaynak sürüm bulunamadı. Sunucudaki Savrul deposunda git fetch origin main çalıştırın.'
git -C "$repo" archive "$commit" server/signal/{package.json,package-lock.json,server.js,rank.js,auth.js,stats.js} www/{name-filter.js,league-rules.js} |
  tar -x -C "$work/source"
cp "$work/source/server/signal/"* "$work/source/www/"* "$next/"
cd "$next"
sha256sum -c - <<'SUMS'
b188e47adde76756d06b9f5d767da81363430ea7a3d5d562a4fa334934450b2a  package.json
9884fc60cb33fbdedb8d2936df6215927d9644b332ec074471a9019f935c1023  package-lock.json
f4a5355b0db8bb948af2285e443b221849c28f0b57b7b882a3bad075bc82672a  server.js
f158ab9c025b47a5babf108dbf74c1599a9cd59ba979b12e82c27bb6958ff21d  auth.js
c50a7235ffef028a62e4297c3463237de966c5c310e333a92236523896069905  stats.js
35a32e175308c099d2c535bff0897e8c6f8a2b08a4e00c78e1478b2bf5a9859e  rank.js
b85890574d235ee4bd4076a2ae4da03d42672bcf92324499417eb4fe8551587a  league-rules.js
53f60db93c066ddfd4e28e632d4394986c91b9fd52cc4a128a7b3d7f50b6829a  name-filter.js
SUMS
npm ci --omit=dev --ignore-scripts --no-audit --no-fund </dev/null
"$runtime" --check server.js
"$runtime" -e 'require("peer");require("./stats");require("./rank").createRank();import("jose").catch(()=>process.exit(1))'
cd /
swap=0
nginx_change=0
recover() {
  local code=$?
  trap - EXIT INT TERM HUP
  set +e
  if (( swap )); then
    echo 'Yeni sürüm doğrulanamadı. Önceki servis geri yükleniyor.' >&2
    if [[ -d "$work/previous" ]]; then
      systemctl stop "$service"
      if [[ -d "$app" ]]; then mv -T "$app" "$work/failed"; fi
      mv -T "$work/previous" "$app"
    fi
    systemctl start "$service"
    systemctl is-active "$service"
  fi
  if (( nginx_change )); then
    cp -p "$work/nginx.before" "$snippet" && nginx -t && systemctl reload nginx
  fi
  echo "Güncelleme tamamlanamadı. İnceleme dizini $work" >&2
  exit "$code"
}
trap recover EXIT
trap 'exit 1' INT TERM HUP
# Yalnız projeye ait nginx dosyasındaki eski 4k sınırını yükselt.
if [[ -f "$snippet" && ! -L "$snippet" ]] && grep -Eq '^[[:space:]]*client_max_body_size[[:space:]]+4k;' "$snippet"; then
  cp -p "$snippet" "$work/nginx.before"
  nginx_change=1
  sed -i -E '/^[[:space:]]*client_max_body_size[[:space:]]+4k;/s/4k;/12k;/' "$snippet"
  nginx -t && systemctl reload nginx || stop_with_error 'nginx ayarı doğrulanamadı.'
elif ! grep -Eq '^[[:space:]]*client_max_body_size[[:space:]]+12k;' "$snippet" 2>/dev/null; then
  echo 'Özel nginx kurulumu korundu. Giriş istekleri için en az 12 KiB sınırını ayrıca kontrol edin.'
fi
check_room || stop_with_error 'Yeni bir oda bağlantısı var veya servis hazır değil. Geçiş ertelendi.'
swap=1
systemctl stop "$service"
cp -a "$state" "$work/data-backup"
mv -T "$app" "$work/previous"
mv -T "$next" "$app"
systemctl start "$service"
for attempt in {1..15}; do
  if config_ok "$api" 2 >/dev/null 2>&1 &&
     curl -fsS --max-time 2 "$api/peerjs/health" | grep -q '"ok":true'; then
    trap - EXIT INT TERM HUP
    echo 'Yerel giriş API’si ve oda servisi çalışıyor. Önceki sürüm ve veri yedeği korundu.'
    check_https
    exit 0
  fi
  sleep 1
done
stop_with_error 'Yerel giriş veya oda kontrolü başarısız.'
)
savrul_signal_update "$@"
