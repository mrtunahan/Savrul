#!/usr/bin/env bash
# Savrul! Android derlemesi (Docker yok).
# Depoyu çeker, web dosyalarını Android projesine kopyalar, imzalı AAB (Play Store)
# ve APK (telefona doğrudan kurulum) üretir, çıktıları ~/savrul-builds/ altına koyar.
# Kullanım:  ./deploy/android-build.sh <versionCode> <versionName>
#   örnek:   ./deploy/android-build.sh 2 1.0.1
# versionCode Play'e her yüklemede bir öncekinden büyük olmalı.
set -euo pipefail

CODE="${1:?versionCode gerekli, örnek: ./deploy/android-build.sh 2 1.0.1}"
NAME="${2:?versionName gerekli, örnek: 1.0.1}"
REPO="${SAVRUL_REPO:-$HOME/savrul}"
OUT="${SAVRUL_BUILDS:-$HOME/savrul-builds}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"

[ -f "$REPO/android/keystore.properties" ] || {
  echo "android/keystore.properties yok: imzasız derleme Play'e yüklenemez. Kurulum adımlarına bakın."; exit 1; }

cd "$REPO"
git fetch --quiet origin main
git checkout --quiet main
git merge --quiet --ff-only origin/main
rev="$(git rev-parse --short HEAD)"

npm ci --no-audit --no-fund --loglevel=error
npm test >/dev/null || { echo "Testler geçmedi, derleme durduruldu."; exit 1; }
npx cap sync android >/dev/null

cd android
./gradlew --quiet bundleRelease assembleRelease \
  -PsavrulVersionCode="$CODE" -PsavrulVersionName="$NAME"

dest="$OUT/savrul-$NAME-$CODE-$rev"
mkdir -p "$dest"
cp app/build/outputs/bundle/release/app-release.aab "$dest/savrul-$NAME.aab"
cp app/build/outputs/apk/release/app-release.apk   "$dest/savrul-$NAME.apk"
echo "Hazır: $dest"
ls -lh "$dest"
