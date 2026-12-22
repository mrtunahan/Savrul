# Görsel pilot

Hoplak Tepe'de eski ve yeni görünümü aynı maçta karşılaştıran oynanabilir deneme.

- `node pilot/build.cjs <klasör>`: oyunu (`www/`) kopyalar, karşılaştırma çubuğunu (`pilot.js`, `pilot.css`) ekler.
- Yeni görünümün kendisi `www/look.js` + `www/look-atlas.js` + `assets/look.webp` içindedir ve yalnız çizim yapar.
- `window.SAVRUL_PILOT` tanımlı değilse oyun yeni görünümü yüklemez, eskisi gibi çalışır.
