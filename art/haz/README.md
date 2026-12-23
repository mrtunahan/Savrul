# Harita tuzakları, özel sandıklar, rehber ve Atölye görselleri

Blender (bpy 5.3) ile üretilir; oyundaki kopyaları `www/assets/haz/` altındadır.

| Dosya | Üretir |
| --- | --- |
| `clay3d.py` | Ortak hamur malzemesi, ışık, kamera ve biçimler |
| `props.py ad…` | Tuzaklar ve özel sandık eşyaları |
| `simge.py ad…` | Atölye kategori (`k_`) ve rehber (`r_`) simgeleri |
| `tezgah.py karakter 14` · `silah 14` | Atölye tezgâhı arka planları |

PNG'ler `png/` klasörüne yazılır. Oyuna 128–288 px genişlikte WebP (kalite 86) olarak konur;
tuval ortası korunmalıdır, çünkü oyun çizimleri ortadan yerleştirir.

Kurallar `www/hazards.js` (tuzaklar) ve `www/map-items.js` (eşyalar) içindedir.
