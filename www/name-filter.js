'use strict';
/* Savrul! isim filtresi: başkalarının gördüğü isimlerde (sıralama, çevrimiçi oda) küfür ve hakaret
   engellenir. Hem oyunda hem sıralama sunucusunda (server/signal) aynı dosya kullanılır.
   Uygunsuz isim yerine "Oyuncu1234" gösterilir. Liste bilerek kısa ve yaygın sözcüklerle sınırlı;
   yanlış alarmı azaltmak için kısa sözcükler yalnız tek başına yazılınca yakalanır. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SavrulNames = api;
})(typeof self !== 'undefined' ? self : this, function () {
  const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g' };
  // Herhangi bir yerde geçerse uygunsuz (uzun, başka sözcüklerin içinde pek geçmeyenler).
  const ANY = [
    'orospu', 'orspu', 'amcik', 'aminak', 'yarrak', 'yarak', 'dalyarak', 'siktir', 'sikerim', 'sikeyim', 'sikik', 'sikis',
    'pezevenk', 'kahpe', 'gavat', 'ibne', 'yavsak', 'serefsiz', 'kaltak', 'fahise', 'puset', 'kevase', 'godos',
    'fuck', 'fuk', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'pussy', 'asshole', 'bastard', 'retard',
    'porn', 'hitler', 'motherf', 'dickhead', 'jerkoff', 'wanker', 'twat',
    'putain', 'salope', 'connard', 'connasse', 'encule', 'merde', 'batard', 'niquer', 'nique ta', 'fdp',
    'mierda', 'cabron', 'pendejo', 'joder', 'maricon', 'gilipollas', 'hijueputa', 'hijodeputa', 'culero', 'chinga', 'zorra',
    'شرموط', 'منيك', 'قحبة', 'قحبه', 'عرص', 'متناك'
  ];
  // Yalnız tek başına (ayrı sözcük olarak) uygunsuz: başka sözcüklerin içinde zararsızca geçebilirler.
  const WORD = [
    'sik', 'sikim', 'amk', 'aq', 'pic', 'got', 'gotlek', 'pipi',
    'dick', 'cock', 'fag', 'cum', 'rape', 'nazi', 'anal', 'sex', 'sexy', 'tits', 'penis', 'vagina',
    'pute', 'bite', 'puta', 'puto', 'cono', 'polla', 'verga', 'culo',
    'كس', 'زب', 'طيز', 'خول', 'نيك'
  ];
  const strip = s => s.normalize('NFKD').replace(/\p{M}/gu, '');
  function norm(s) {
    s = strip(String(s).normalize('NFKC')).replace(/İ/g, 'i').toLowerCase().replace(/ı/g, 'i');
    s = s.replace(/[0-9!|@$]/g, c => LEET[c] || c);
    s = s.replace(/[\u0640\u064B-\u065F]/g, '');         // Arapça uzatma ve harekeler
    s = s.replace(/[ة]/g, 'ه').replace(/[أإآ]/g, 'ا');
    return s.replace(/(\p{L})\1+/gu, '$1');               // fuuuck → fuck
  }
  const ANYn = ANY.map(norm), WORDn = new Set(WORD.map(norm));
  function bad(name) {
    const n = norm(name), joined = n.replace(/[^\p{L}]/gu, '');
    if (!joined) return false;
    if (ANYn.some(w => joined.includes(w.replace(/[^\p{L}]/gu, '')))) return true;
    if (WORDn.has(joined)) return true;
    return n.split(/[^\p{L}]+/u).some(t => t && WORDn.has(t));
  }
  // Görünmez ve yön değiştiren karakterleri at, boşlukları sadeleştir, 12 karakterle sınırla.
  function tidy(name) {
    return String(name || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '')
      .replace(/\s+/g, ' ').trim().slice(0, 12).replace(/[\ud800-\udbff]$/, '').trim();
  }
  const clean = name => { const t = tidy(name); return t && !bad(t) ? t : ''; };
  // Kimlikten sabit bir "Oyuncu1234" üretir.
  function fallback(id) {
    let h = 0;
    for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return 'Oyuncu' + (1000 + h % 9000);
  }
  return { bad, clean, tidy, fallback, norm };
});
