#!/usr/bin/env bash
# Savrul! web sürümünü yayınlar (Docker yok).
# Depoyu çeker, www/ klasörünü yeni bir sürüm klasörüne kopyalar ve
# /var/www/savrul/current bağlantısını tek hamlede yeni sürüme çevirir.
# Kullanım:  ./deploy/web-deploy.sh            (main dalını yayınlar)
#            ./deploy/web-deploy.sh geri       (bir önceki sürüme döner)
set -euo pipefail

REPO="${SAVRUL_REPO:-$HOME/savrul}"
BASE="${SAVRUL_WEB:-/var/www/savrul}"
BRANCH="${SAVRUL_BRANCH:-main}"
KEEP=5

cd "$BASE"

if [ "${1:-}" = "geri" ]; then
  cur="$(readlink current || true)"
  prev="$(ls -1dt releases/*/ | sed 's#/$##' | grep -vx "$cur" | head -n1 || true)"
  [ -n "$prev" ] || { echo "Dönülecek eski sürüm yok."; exit 1; }
  ln -sfn "$prev" current.tmp && mv -Tf current.tmp current
  echo "Geri alındı: $prev"
  exit 0
fi

git -C "$REPO" fetch --quiet origin "$BRANCH"
git -C "$REPO" checkout --quiet "$BRANCH"
git -C "$REPO" merge --quiet --ff-only "origin/$BRANCH"
rev="$(git -C "$REPO" rev-parse --short HEAD)"
dest="releases/$(date +%Y%m%d-%H%M%S)-$rev"

mkdir -p releases
cp -a "$REPO/www" "$dest"
echo "$rev" > "$dest/version.txt"

# Temel kontroller: sayfa ve çok oyunculu kütüphane yerinde mi?
for f in index.html game.js account.js session.js match-clock.js match-rewards.js room-protocol.js league-claim.js cloud.js net-smooth.js net.js vendor/peerjs.min.js app-ads.txt; do
  [ -s "$dest/$f" ] || { echo "Eksik dosya: $f, yayın durduruldu."; rm -rf "$dest"; exit 1; }
done

ln -sfn "$dest" current.tmp && mv -Tf current.tmp current
echo "Yayında: $rev  ($dest)"

# Eski sürümlerden son $KEEP tanesini tut.
ls -1dt releases/*/ | tail -n +$((KEEP + 1)) | xargs -r rm -rf
