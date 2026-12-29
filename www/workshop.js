'use strict';

window.SavrulWorkshop = (() => {
  const key = 'savrul-workshop-v1';
  const option = (id, name, cost = 0, color) => ({ id, name, cost, color });
  /* Paylaşım kodları liste sırasına dayanır: yeni parçalar her zaman listenin SONUNA eklenir. */
  const parts = {
    body: { name: 'Hamur rengi', items: [option('red', 'Kırmızı', 0, '#e63946'), option('blue', 'Mavi', 0, '#2563eb'), option('green', 'Yeşil', 0, '#2a9d5c'), option('purple', 'Mor', 0, '#8b46d8'), option('gold', 'Altın', 30, '#f3c13a'),
      option('galaxy', 'Galaksi', 80, '#4b3590'), option('rainbow', 'Gökkuşağı', 150, '#f08a24')] },
    eyes: { name: 'Göz', items: [option('round', 'Yuvarlak'), option('none', 'Yok'), option('wide', 'Kocaman', 15), option('sleepy', 'Uykulu', 20), option('star', 'Yıldız', 35), option('heart', 'Kalp', 45)] },
    ears: { name: 'Kulak', items: [option('none', 'Yok'), option('round', 'Tombul', 15), option('bunny', 'Tavşan', 30)] },
    mouth: { name: 'Ağız', items: [option('none', 'Yok'), option('smile', 'Gülümse', 10), option('grin', 'Dişli', 20), option('surprise', 'Şaşkın', 20)] },
    motion: { name: 'Hareket', items: [option('normal', 'Klasik'), option('bounce', 'Sekerek', 20), option('wobble', 'Salınarak', 20), option('slide', 'Kayar gibi', 25)] },
    accessory: { name: 'Aksesuar', items: [option('none', 'Yok'), option('band', 'Ter bandı', 20), option('bow', 'Papyon', 25), option('flower', 'Çiçek', 25), option('glasses', 'Gözlük', 30), option('scarf', 'Atkı', 30), option('crown', 'Taç', 40),
      option('wizard', 'Büyücü şapkası', 85), option('halo', 'Hamur hale', 160)] },
    cheer: { name: 'Sevinç dansı', items: [option('none', 'Yok'), option('yay', 'Zıpla · Yaşa!', 15), option('wow', 'Dön · Vay!', 20), option('ta', 'Poz · Ta da!', 25), option('slide', 'Kay · Kaydım!', 30)] },
    hair: { name: 'Saç', items: [option('none', 'Yok'), option('tuft', 'Perçem', 15), option('curl', 'Kıvırcık', 25), option('spike', 'Dik saç', 30), option('flame', 'Alev saç', 140)] },
    orbit: { name: 'Baş üstü', items: [option('none', 'Yok'), option('bird', 'Kuş'), option('star', 'Yıldız'), option('daisy', 'Papatya'),
      option('feather', 'Tüy'), option('bolt', 'Şimşek'), option('snow', 'Kar taneleri'), option('all', 'Hepsi')] }
  };
  /* nadirlik fiyattan gelir: 30+ Nadir, 60+ Destansı, 120+ Efsanevi */
  const rarities = { common: 'Sıradan', rare: 'Nadir', epic: 'Destansı', legendary: 'Efsanevi' };
  const rarityOf = item => !item ? 'common' : item.card ? 'legendary' : item.clay ? (item.season ? 'epic' : 'rare') : item.cost >= 120 ? 'legendary' : item.cost >= 60 ? 'epic' : item.cost >= 30 ? 'rare' : 'common';
  /* mevsimler: tarif yalnız kendi mevsiminde üretilir, üretilen parça kalıcıdır */
  const seasons = { kis: { name: 'Kış', months: [11, 0, 1] }, ilkbahar: { name: 'İlkbahar', months: [2, 3, 4] }, yaz: { name: 'Yaz', months: [5, 6, 7] }, sonbahar: { name: 'Sonbahar', months: [8, 9, 10] } };
  function seasonOf(date = new Date()) { return Object.keys(seasons).find(k => seasons[k].months.includes(date.getMonth())); }
  function seasonDaysLeft(date = new Date()) {
    const s = seasons[seasonOf(date)], last = s.months[2], year = date.getFullYear() + (last < date.getMonth() ? 1 : 0);
    const end = new Date(year, last + 1, 1);
    return Math.max(1, Math.ceil((end - date) / 864e5));
  }
  const recipes = [
    { part: 'motion', id: 'spring', name: 'Yay adımı', clay: 3, cost: 10 },
    { part: 'body', id: 'lagoon', name: 'Lagün', color: '#15bcb0', clay: 5, cost: 15 },
    { part: 'cheer', id: 'flip', name: 'Çifte dönüş · Hop!', clay: 7, cost: 20 },
    { part: 'body', id: 'snow', name: 'Kar hamuru', color: '#eaf6ff', clay: 6, cost: 20, season: 'kis' },
    { part: 'accessory', id: 'beanie', name: 'Ponponlu bere', clay: 8, cost: 25, season: 'kis' },
    { part: 'body', id: 'blossom', name: 'Kiraz çiçeği', color: '#f7a8c4', clay: 6, cost: 20, season: 'ilkbahar' },
    { part: 'accessory', id: 'wreath', name: 'Çiçek tacı', clay: 8, cost: 25, season: 'ilkbahar' },
    { part: 'body', id: 'mango', name: 'Mango', color: '#ffb347', clay: 6, cost: 20, season: 'yaz' },
    { part: 'accessory', id: 'sunhat', name: 'Hasır şapka', clay: 8, cost: 25, season: 'yaz' },
    { part: 'body', id: 'pumpkin', name: 'Balkabağı', color: '#e8731c', clay: 6, cost: 20, season: 'sonbahar' },
    { part: 'accessory', id: 'leaf', name: 'Sonbahar yaprağı', clay: 8, cost: 25, season: 'sonbahar' }
  ];
  const recipeOpen = (recipe, date = new Date()) => !recipe.season || recipe.season === seasonOf(date);
  for (const recipe of recipes) parts[recipe.part].items.push(recipe);
  // Keep the original recipe indices stable for previously shared characters.
  const friends = [option('cat', 'Mırmır', 0, '#ff8536'), option('bee', 'Vızvız', 0, '#ffcd26'),
    option('dino', 'Çıtır', 0, '#23c098'), option('puffin', 'Pofin', 0, '#3451a1')];
  parts.body.items.push(...friends);
  /* Hamur Kartı parçaları: yalnız Altın Kart kademelerinden kazanılır, atölyede satılmaz.
     Paylaşım kodları liste sırasına dayandığı için listenin SONUNA eklenir. */
  const cardBodies = [{ ...option('aurora', 'Kuzey ışığı', 150, '#1d3b5c'), card: true },
    { ...option('sprinkle', 'Şeker serpme', 150, '#fff1e0'), card: true },
    { ...option('cherry', 'Vişne girdabı', 150, '#c3284a'), card: true }];
  parts.body.items.push(...cardBodies);
  const skins = [option('original', 'Orijinal'), option('mint', 'Nane', 20, '#52cda0'), option('berry', 'Orman meyvesi', 25, '#ed6289'), option('gold', 'Altın', 40, '#f3c13a'),
    option('ice', 'Buz', 35, '#9fd8ff'), option('lava', 'Lav', 70, '#ff6a2a'), option('rainbow', 'Gökkuşağı', 150, '#f08a24'),
    { ...option('neon', 'Neon', 150, '#b04cff'), card: true }, { ...option('choco', 'Çikolata', 150, '#7a4424'), card: true },
    { ...option('pearl', 'İnci', 150, '#eef0f6'), card: true }];
  /* rainbow: çizimde zamanla dönen renk (bkz. SavrulWorkshopArt.drawWeapon) */
  const filters = { mint: 'sepia(1) saturate(2.4) hue-rotate(85deg)', berry: 'sepia(1) saturate(2.8) hue-rotate(286deg)', gold: 'sepia(1) saturate(2.5)',
    ice: 'sepia(1) saturate(1.5) hue-rotate(165deg) brightness(1.12)', lava: 'sepia(1) saturate(4.2) hue-rotate(-28deg) brightness(.92) contrast(1.1)', rainbow: 'saturate(1.5)',
    neon: 'sepia(1) saturate(5) hue-rotate(235deg) brightness(1.08)', choco: 'sepia(1) saturate(1.4) hue-rotate(-12deg) brightness(.62) contrast(1.15)',
    pearl: 'grayscale(1) brightness(1.32) contrast(.86)' };
  const arms = { pistol: 'Tabanca', smg: 'Makineli', shot: 'Pompalı', rocket: 'Roket', glove: 'Yaylı eldiven',
    gum: 'Sakız Balığı', swirl: 'Şeker Çarkı', band: 'Bulut Bandosu', rose: 'Gül Yayı', octo: 'Ahtapot Kolu' };
  const grades = { damage: [0, 35, 65, 100], duration: [0, 25, 50, 80], perk: [0, 40, 75, 120] };
  const dec = n => String(Math.round(n * 10) / 10).replace('.', ',');
  /* silaha özel yükseltme: her silahta oyunu değiştiren tek bir özellik */
  const perks = {
    pistol: { name: 'Seri tetik', effect: l => `%${12 * l} daha hızlı ateş` },
    smg: { name: 'Dengeli namlu', effect: l => `%${25 * l} daha az sekme · %${8 * l} hızlı mermi` },
    shot: { name: 'Geniş saçma', effect: l => `+${l} saçma tanesi` },
    rocket: { name: 'Büyük patlama', effect: l => `%${15 * l} daha geniş patlama` },
    glove: { name: 'Uzun yay', effect: l => `+${14 * l} uzanma · %${10 * l} sert itiş` },
    gum: { name: 'Zıp zıp', effect: l => `Toplam ${1 + l} sekme`, hint: 'Sakız topu yere çarpınca seker.' },
    swirl: { name: 'Geniş tur', effect: l => `%${12 * l} daha uzağa gider`, hint: 'Şeker çarkı isabet etmezse geri döner.' },
    band: { name: 'Hızlı ritim', effect: l => `%${10 * l} daha hızlı nota`, hint: 'Notalar dalga çizerek ilerler.' },
    rose: { name: 'Bahar yeli', effect: l => '%' + (10 * l) + ' daha uzağa gider', hint: 'Gül oku hafifçe yükselir, isabet edince çiçek açar.' },
    octo: { name: 'Uzun kol', effect: l => `%${12 * l} daha uzağa uzanır`, hint: 'Rakibi itmez, sana doğru çeker.' }
  };
  /* karakter yetenekleri: bilgisayara karşı maçlarda bedene işler */
  const abilities = {
    speed: { name: 'Çevik adım', cost: [0, 40, 80, 130], effect: l => `%${6 * l} hızlı koşu` },
    jump: { name: 'Yaylı taban', cost: [0, 40, 80, 130], effect: l => `%${4 * l} yüksek zıplama` + (l >= 3 ? ' · havada 2 zıplama' : '') },
    armor: { name: 'Sert hamur', cost: [0, 45, 85, 140], effect: l => `%${7 * l} daha az savrulma` },
    guard: { name: 'Kalkan ustası', cost: [0, 40, 80, 130], effect: l => `+${dec(.1 * l)} sn kalkan · ${dec(2.4 - .3 * l)} sn dolum` }
  };
  const noAbilities = () => Object.fromEntries(Object.keys(abilities).map(k => [k, 0]));
  const standard = Object.fromEntries(Object.entries(parts).map(([part, group]) => [part, group.items[0].id]));
  const weaponDefault = { skin: 'original', damage: 0, duration: 0, perk: 0 };
  const empty = () => ({ coins: 40, owned: [], characters: [null, null], weapons: [{}, {}], credited: {} });
  const positiveInt = n => Number.isSafeInteger(n) && n >= 0;
  const playerIndex = n => n === 0; // atölye cihazdaki tek oyuncuya aittir
  const clipGrade = n => positiveInt(n) && n <= 3 ? n : 0;
  let state = empty();

  function read() {
    const raw = localStorage.getItem(key);
    if (!raw) return empty();
    const data = JSON.parse(raw);
    if (!positiveInt(data.coins) || !Array.isArray(data.owned) ||
        !Array.isArray(data.characters) || !Array.isArray(data.weapons) ||
        !data.credited || typeof data.credited !== 'object' || Array.isArray(data.credited)) {
      throw new Error('Atölye kaydı okunamadı.');
    }
    return data;
  }
  try { state = read(); } catch (error) { console.warn(error.message); }

  function change(update) {
    try {
      const next = read();
      const issue = update(next);
      if (issue) return { ok: false, message: issue };
      localStorage.setItem(key, JSON.stringify(next));
      state = next;
      return { ok: true };
    } catch {
      return { ok: false, message: 'Atölye kaydı yazılamadı.' };
    }
  }
  function owned(data, id, cost) {
    return !cost || data.owned.includes(id);
  }
  /* analitik: varsa olay katmanına bildir (testlerde ve eski sayfalarda yoktur) */
  const stat = (name, params) => { try { window.SavrulStats?.track(name, params); } catch {} };
  const spendKind = id => { const head = id.split(':')[0]; return /^\d+$/.test(head) ? 'weapon_' + id.split(':')[2] : head; };
  function unlock(data, id, cost) {
    if (owned(data, id, cost)) return '';
    if (data.coins < cost) return 'Hamur Coin bakiyen yetersiz.';
    data.coins -= cost;
    data.owned.push(id);
    stat('coins_spend', { item: spendKind(id), amount: cost });
    return '';
  }
  function character(player) {
    const setup = player === 0 ? state.characters[0] : null;
    if (!setup) return null;
    return Object.fromEntries(Object.entries(parts).map(([part, group]) => {
      const item = group.items.find(item => item.id === setup[part] && owned(state, part+':'+item.id, item.cost));
      return [part, item?.id || group.items[0].id];
    }));
  }
  function weapon(player, name) {
    const setup = player === 0 ? state.weapons[0]?.[name] : null;
    if (!setup) return { ...weaponDefault };
    return { skin: filters[setup.skin] && state.owned.includes('skin:'+setup.skin) ? setup.skin : 'original',
      damage: clipGrade(setup.damage), duration: name === 'pistol' ? 0 : clipGrade(setup.duration), perk: clipGrade(setup.perk) };
  }
  function ability(player) {
    const saved = player === 0 && state.abilities && typeof state.abilities === 'object' ? state.abilities : {};
    return Object.fromEntries(Object.keys(abilities).map(k => [k, clipGrade(saved[k])]));
  }
  function train(player, key) {
    if (!playerIndex(player) || !Object.hasOwn(abilities, key)) return { ok: false, message: 'Bu yetenek bulunamadı.' };
    return change(next => {
      const list = next.abilities && typeof next.abilities === 'object' && !Array.isArray(next.abilities) ? next.abilities : (next.abilities = {});
      const level = clipGrade(list[key]) + 1;
      if (level > 3) return 'En yüksek seviye açık.';
      const issue = unlock(next, ['ability', key, level].join(':'), abilities[key].cost[level]);
      if (issue) return issue;
      list[key] = level;
    });
  }
  function selectPart(player, part, id, date = new Date()) {
    const item = parts[part]?.items.find(item => item.id === id);
    if (!playerIndex(player) || !item) return { ok: false, message: 'Bu parça bulunamadı.' };
    return change(next => {
      const crafting = item.clay && !owned(next, part+':'+id, item.cost);
      if (item.card && !owned(next, part+':'+id, item.cost)) return 'Bu parça Hamur Kartı ödülü.';
      if (crafting && !recipeOpen(item, date)) return seasons[item.season].name + ' tarifi; mevsimi gelince üretilir.';
      if (crafting && (next.clay || 0) < item.clay) return 'Üretmek için daha fazla hamur topla.';
      const issue = unlock(next, part+':'+id, item.cost);
      if (issue) return issue;
      if (crafting) next.clay -= item.clay;
      next.characters[player] = { ...standard, ...(next.characters[player] || { body: 'red' }), [part]: id };
    });
  }
  function blankCharacter(player) {
    if (!playerIndex(player)) return { ok: false, message: 'Oyuncu bulunamadı.' };
    return change(next => {
      next.characters[player] = { ...standard, body: 'red', eyes: 'none' };
    });
  }
  function resetCharacter(player) {
    if (!playerIndex(player)) return { ok: false, message: 'Oyuncu bulunamadı.' };
    return change(next => { next.characters[player] = null; });
  }
  function selectSkin(player, name, id) {
    const item = skins.find(item => item.id === id);
    if (!playerIndex(player) || !Object.hasOwn(arms, name) || !item) return { ok: false, message: 'Bu kaplama bulunamadı.' };
    return change(next => {
      if (item.card && !owned(next, 'skin:'+id, item.cost)) return 'Bu kaplama Hamur Kartı ödülü.';
      const issue = unlock(next, 'skin:'+id, item.cost);
      if (issue) return issue;
      const list = next.weapons[player] || (next.weapons[player] = {});
      list[name] = { ...weaponDefault, ...list[name], skin: id };
    });
  }
  function upgrade(player, name, type) {
    if (!playerIndex(player) || !Object.hasOwn(arms, name) || !Object.hasOwn(grades, type) ||
        (name === 'pistol' && type === 'duration')) return { ok: false, message: 'Bu yükseltme kullanılamıyor.' };
    return change(next => {
      const list = next.weapons[player] || (next.weapons[player] = {});
      const preset = { ...weaponDefault, ...list[name] };
      const level = clipGrade(preset[type]) + 1;
      if (level > 3) return 'En yüksek seviye açık.';
      const issue = unlock(next, [player,name,type,level].join(':'), grades[type][level]);
      if (issue) return issue;
      list[name] = { ...preset, [type]: level };
    });
  }
  function credit(entries) {
    const earned = [];
    let total = 0;
    const result = change(next => {
      for (const { id, amount } of entries) {
        if (typeof id !== 'string' || !id || !positiveInt(amount) || !amount ||
            Object.hasOwn(next.credited, id)) continue;
        if (!positiveInt(next.coins + amount)) return 'Coin bakiyesi kaydedilemedi.';
        next.coins += amount;
        next.credited[id] = true;
        total += amount;
        const source = id.split(':')[0];
        if (source !== 'test') earned.push({ source: ['android', 'ios', 'web'].includes(source) ? 'store' : source, amount });
      }
    });
    if (result.ok) for (const event of earned) stat('coins_earn', event);
    return { ...result, amount: result.ok ? total : 0 };
  }

  /* ---------- tasarımlar, karakter adı, paylaşım kodu ---------- */
  const cleanName = text => String(text || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e<>]/g, '').trim().slice(0, 14).replace(/[\ud800-\udbff]$/, '');
  const DESIGN_SLOTS = 4;
  function characterName() { return cleanName(state.charName); }
  function nameCharacter(name) {
    const clean = cleanName(name);
    return change(next => { next.charName = clean; });
  }
  function designs() {
    const list = Array.isArray(state.designs) ? state.designs : [];
    return Array.from({ length: DESIGN_SLOTS }, (_, i) => {
      const d = list[i]; if (!d || typeof d !== 'object' || !d.setup) return null;
      const setup = validSetup(d.setup); return setup ? { name: cleanName(d.name) || 'Tasarım ' + (i + 1), setup } : null;
    });
  }
  function validSetup(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return Object.fromEntries(Object.entries(parts).map(([part, group]) => [part, group.items.some(item => item.id === raw[part]) ? raw[part] : group.items[0].id]));
  }
  function saveDesign(slot, name) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= DESIGN_SLOTS) return { ok: false, message: 'Tasarım yuvası bulunamadı.' };
    const setup = character(0) || { ...standard, body: 'red' };
    return change(next => {
      const list = Array.isArray(next.designs) ? next.designs : (next.designs = []);
      while (list.length < DESIGN_SLOTS) list.push(null);
      list[slot] = { name: cleanName(name) || cleanName(next.charName) || 'Tasarım ' + (slot + 1), setup };
    });
  }
  function deleteDesign(slot) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= DESIGN_SLOTS) return { ok: false, message: 'Tasarım yuvası bulunamadı.' };
    return change(next => { if (Array.isArray(next.designs)) next.designs[slot] = null; });
  }
  function wearDesign(slot) {
    const d = designs()[slot];
    if (!d) return { ok: false, message: 'Bu yuva boş.' };
    const missing = Object.entries(d.setup).filter(([part, id]) => !owned(state, part + ':' + id, parts[part].items.find(i => i.id === id).cost));
    if (missing.length) return { ok: false, message: 'Bu tasarımın bazı parçaları sende yok.' };
    return change(next => { next.characters[0] = { ...d.setup }; if (d.name) next.charName = d.name; });
  }
  /* paylaşılan ya da kaydedilen görünümü giy: sende olmayan parçalar şimdiki hâliyle kalır */
  function wearSetup(player, raw) {
    const setup = validSetup(raw);
    if (!playerIndex(player) || !setup) return { ok: false, message: 'Tasarım okunamadı.', skipped: 0 };
    let skipped = 0;
    const result = change(next => {
      skipped = 0;
      const current = { ...standard, ...(next.characters[player] || { body: 'red' }) };
      for (const [part, id] of Object.entries(setup)) {
        const item = parts[part].items.find(i => i.id === id);
        if (owned(next, part + ':' + id, item.cost)) current[part] = id; else skipped++;
      }
      next.characters[player] = current;
    });
    return { ...result, skipped };
  }
  const CODE_ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  function shareCode(setup) {
    const s = validSetup(setup || character(0) || { ...standard, body: 'red' });
    const idx = Object.entries(parts).map(([part, group]) => group.items.findIndex(item => item.id === s[part]));
    // Keep the original eight-part codes unchanged when the optional orbit is off.
    if (s.orbit === 'none') idx.pop();
    const sum = idx.reduce((a, n, i) => (a + n * (i + 3)) % 32, 7);
    const chars = idx.map(n => CODE_ABC[n]).join('');
    return 'SVR-' + chars.slice(0, 4) + '-' + chars.slice(4) + '-' + CODE_ABC[sum];
  }
  function readCode(code, date = new Date()) {
    const raw = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^SVR/, '');
    const keys = Object.keys(parts);
    if (raw.length === 9) keys.pop();
    if (raw.length !== keys.length + 1) return null;
    const idx = [...raw.slice(0, keys.length)].map(ch => CODE_ABC.indexOf(ch));
    if (idx.some((n, i) => n < 0 || n >= parts[keys[i]].items.length)) return null;
    const sum = idx.reduce((a, n, i) => (a + n * (i + 3)) % 32, 7);
    if (CODE_ABC[sum] !== raw[keys.length]) return null;
    const setup = { ...standard, ...Object.fromEntries(keys.map((k, i) => [k, parts[k].items[idx[i]].id])) };
    const missing = keys.map(k => ({ part: k, item: parts[k].items.find(i => i.id === setup[k]) }))
      .filter(({ part, item }) => !owned(state, part + ':' + item.id, item.cost))
      .map(({ part, item }) => ({ part, id: item.id, name: item.name, cost: item.cost, clay: item.clay || 0, card: Boolean(item.card),
        closed: Boolean(item.card || item.clay && !recipeOpen(item, date)) }));
    return { setup, missing };
  }

  const milestones = [3, 7, 14];
  const badges = [
    { id: 'win', name: 'İlk zafer', earned: (_, match) => match.won },
    { id: 'triple', name: 'Tek maçta 3 KO', earned: (_, match) => match.ko >= 3 },
    { id: 'perfect', name: 'Düşmeden kazan', earned: (_, match) => match.won && !match.falls },
    { id: 'world', name: '15 arenayı gez', earned: data => data.cards.length >= 15 }
  ];

  function album(date = new Date(), data = state) {
    const month = date.getFullYear() * 12 + date.getMonth();
    const saved = data.album || {};
    return {
      month, matches: saved.month === month ? saved.matches : 0,
      cards: [...(saved.cards || [])], badges: [...(saved.badges || [])],
      clay: data.clay || 0
    };
  }

  function finishMatch(match, date = new Date()) {
    let earned = 1;
    const rewards = [];
    const result = change(next => {
      const book = album(date, next);
      book.matches++;
      if (!book.cards.includes(match.bg)) {
        book.cards.push(match.bg);
        rewards.push('Yeni kart');
      }
      if (milestones.includes(book.matches)) {
        earned += 3;
        rewards.push('Sezon bonusu');
      }
      for (const badge of badges) {
        if (!book.badges.includes(badge.id) && badge.earned(book, match)) {
          book.badges.push(badge.id);
          rewards.push(badge.name);
          earned += 2;
        }
      }
      next.clay = book.clay + earned;
      next.album = { month: book.month, matches: book.matches, cards: book.cards, badges: book.badges };
    });
    return { ...result, earned: result.ok ? earned : 0, rewards: result.ok ? rewards : [] };
  }

  /* ---------- Hamur Kartı: aylık iki yollu ödül kartı ----------
     Maç XP'si ve günlük görevler kart puanı verir; her 200 puan bir kademe açar.
     Ücretsiz yol herkese açıktır. Altın Kart o ayın kartını Hamur Coin ile açar ve
     geçilmiş kademelerin altın ödüllerini de hemen alınabilir yapar. Ay bitince kart sıfırlanır,
     kazanılan parçalar kalır. */
  const CARD = { tiers: 30, step: 200, price: 400, dupe: 60 };
  const cardSets = [{ body: 'aurora', skin: 'neon' }, { body: 'sprinkle', skin: 'choco' }, { body: 'cherry', skin: 'pearl' }];
  const monthIndex = date => date.getFullYear() * 12 + date.getMonth();
  const cardSet = month => cardSets[month % cardSets.length];
  function cardReward(track, tier, month) {
    if (track === 'free') {
      if (tier === 30) return { coins: 60 };
      if (tier === 20) return { clay: 5 };
      if (tier === 10) return { coins: 25 };
      return tier % 2 ? { coins: 8 } : { clay: 1 };
    }
    const set = cardSet(month);
    if (tier === 1) return { coins: 40 };
    if (tier === 10) return { part: 'body', id: set.body };
    if (tier === 25) return { part: 'skin', id: set.skin };
    if (tier === 30) return { coins: 80 };
    return tier % 3 ? { coins: 12 } : { clay: 3 };
  }
  const tierList = list => Array.isArray(list) ? list.filter(n => Number.isInteger(n) && n >= 1 && n <= CARD.tiers) : [];
  function cardOf(data, date) {
    const month = monthIndex(date), saved = data.card && data.card.month === month ? data.card : {};
    return { month, xp: positiveInt(saved.xp) ? Math.min(saved.xp, CARD.tiers * CARD.step) : 0, gold: saved.gold === true,
      free: tierList(saved.free), goldClaimed: tierList(saved.goldClaimed) };
  }
  const tierOf = xp => Math.min(CARD.tiers, Math.floor(xp / CARD.step));
  function cardReady(c) {
    const reached = tierOf(c.xp), list = [];
    for (let t = 1; t <= reached; t++) {
      if (!c.free.includes(t)) list.push(['free', t]);
      if (c.gold && !c.goldClaimed.includes(t)) list.push(['gold', t]);
    }
    return list;
  }
  function card(date = new Date()) {
    const c = cardOf(state, date), tier = tierOf(c.xp), end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return { ...c, tier, tiers: CARD.tiers, step: CARD.step, price: CARD.price, dupe: CARD.dupe,
      into: tier >= CARD.tiers ? CARD.step : c.xp % CARD.step, ready: cardReady(c).length,
      daysLeft: Math.max(1, Math.ceil((end - date) / 864e5)), set: cardSet(c.month),
      reward: (track, t) => cardReward(track, t, c.month) };
  }
  function cardXp(amount, date = new Date()) {
    let before = 0, after = 0;
    if (!positiveInt(amount) || !amount) { const t = tierOf(cardOf(state, date).xp); return { ok: true, gained: 0, before: t, after: t }; }
    const result = change(next => {
      const c = cardOf(next, date);
      before = tierOf(c.xp);
      c.xp = Math.min(CARD.tiers * CARD.step, c.xp + amount);
      after = tierOf(c.xp);
      next.card = c;
    });
    return { ...result, gained: result.ok ? amount : 0, before, after: result.ok ? after : before };
  }
  /* ödülü kayda işler; zaten sahip olunan parça yerine coin verir */
  function grant(next, reward) {
    if (reward.part) {
      const key = reward.part + ':' + reward.id;
      if (!next.owned.includes(key)) { next.owned.push(key); stat('card_item', { item: reward.id }); return reward; }
      next.coins += CARD.dupe;
      stat('coins_earn', { source: 'card', amount: CARD.dupe });
      return { coins: CARD.dupe, dupe: reward };
    }
    if (reward.coins) { next.coins += reward.coins; stat('coins_earn', { source: 'card', amount: reward.coins }); }
    if (reward.clay) next.clay = (next.clay || 0) + reward.clay;
    return reward;
  }
  function claimCard(list, date) {
    const got = [];
    const result = change(next => {
      const c = cardOf(next, date), reached = tierOf(c.xp);
      got.length = 0;
      for (const [track, tier] of list) {
        if (!Number.isInteger(tier) || tier < 1 || tier > reached) return 'Bu kademe henüz açılmadı.';
        if (track === 'gold' && !c.gold) return 'Önce Altın Kartı aç.';
        const claimed = track === 'gold' ? c.goldClaimed : track === 'free' ? c.free : null;
        if (!claimed) return 'Bu ödül bulunamadı.';
        if (claimed.includes(tier)) continue;
        claimed.push(tier);
        got.push({ track, tier, ...grant(next, cardReward(track, tier, c.month)) });
      }
      if (!got.length) return 'Alınacak ödül yok.';
      next.card = c;
    });
    return { ...result, rewards: result.ok ? got : [] };
  }
  const claimTier = (track, tier, date = new Date()) => claimCard([[track, tier]], date);
  const claimAll = (date = new Date()) => claimCard(cardReady(cardOf(state, date)), date);
  function buyCard(date = new Date()) {
    return change(next => {
      const c = cardOf(next, date);
      if (c.gold) return 'Altın Kart zaten açık.';
      if (next.coins < CARD.price) return 'Hamur Coin bakiyen yetersiz.';
      next.coins -= CARD.price;
      stat('coins_spend', { item: 'card', amount: CARD.price });
      stat('card_gold', { via: 'coins' });
      c.gold = true;
      next.card = c;
    });
  }

  /* mağazadan alınan Altın Kart: işlem kimliği bir kez işlenir; kart zaten açıksa bedeli coin olarak döner */
  function giftCard(id, date = new Date()) {
    let result = 'skip';
    const saved = change(next => {
      if (typeof id !== 'string' || !id || Object.hasOwn(next.credited, id)) return;
      const c = cardOf(next, date);
      // Önceki ayın makbuzu sonraki ayın kartını açamaz. Eski boolean makbuzlar da geçerlidir.
      next.credited[id] = { month: c.month, refund: c.gold ? CARD.price : 0 };
      if (c.gold) { next.coins += CARD.price; result = 'coins'; stat('coins_earn', { source: 'card_refund', amount: CARD.price }); }
      else { c.gold = true; next.card = c; result = 'card'; stat('card_gold', { via: 'store' }); }
    });
    return { ...saved, result: saved.ok ? result : 'skip' };
  }

  /* ---------- Hamur Takvimi: her gün bir hediye ----------
     Oyunu açtığın her gün sıradaki hediyeyi alırsın. Gün kaçırmak seriyi sıfırlamaz,
     sadece takvim bekler. Yedi hediyede bir döngü tamamlanır, 7. gün büyük hediyedir. */
  const loginGifts = [{ coins: 10 }, { clay: 2 }, { coins: 15 }, { points: 100 }, { coins: 20 }, { clay: 3 }, { coins: 50, clay: 3 }];
  const dayKey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  function loginOf(data) {
    const l = data.login && typeof data.login === 'object' ? data.login : {};
    return { n: positiveInt(l.n) ? l.n : 0, last: typeof l.last === 'string' ? l.last : '' };
  }
  function login(date = new Date()) {
    const l = loginOf(state), can = l.last !== dayKey(date);
    // day: hediye sırası (0-6); bugün alındıysa son alınanı gösterir
    return { n: l.n, can, day: can ? l.n % 7 : (l.n + 6) % 7, round: Math.floor((can ? l.n : l.n - 1) / 7) + 1, gifts: loginGifts };
  }
  function claimLogin(date = new Date()) {
    let gift = null;
    const result = change(next => {
      const l = loginOf(next), key = dayKey(date);
      if (l.last === key) return 'Bugünkü hediyeni aldın. Yarın yine gel!';
      gift = loginGifts[l.n % 7];
      if (gift.coins) { next.coins += gift.coins; stat('coins_earn', { source: 'login', amount: gift.coins }); }
      if (gift.clay) next.clay = (next.clay || 0) + gift.clay;
      if (gift.points) { const c = cardOf(next, date); c.xp = Math.min(CARD.tiers * CARD.step, c.xp + gift.points); next.card = c; }
      next.login = { n: l.n + 1, last: key };
      stat('login_gift', { day: l.n % 7 + 1, total: l.n + 1 });
    });
    return { ...result, gift: result.ok ? gift : null, day: result.ok ? (loginOf(state).n - 1) % 7 : -1 };
  }

  function extraUses(name, loadout) {
    const perLevel = { smg: 8, shot: 1, rocket: 1, glove: 2, gum: 3, swirl: 2, band: 4, rose: 2, octo: 2 };
    return (perLevel[name] || 0) * clipGrade(loadout?.duration);
  }

  function pickColor(id) {
    return parts.body.items.find(item => item.id === id)?.color || '#e63946';
  }
  function snapshot(player, upgrades) {
    return {
      appearance: character(player),
      loadout: Object.fromEntries(Object.keys(arms).map(name => {
        const chosen = weapon(player, name);
        return [name, { skin: chosen.skin, damage: upgrades ? chosen.damage : 0, duration: upgrades ? chosen.duration : 0, perk: upgrades ? chosen.perk : 0 }];
      })),
      abilities: upgrades ? ability(player) : noAbilities()
    };
  }
  function multiplier(loadout) { return 1 + (loadout?.damage || 0) * .08; }
  function extraSeconds(loadout) { return (loadout?.duration || 0) * 10; }

  return { parts, friends, recipes, badges, milestones, album, finishMatch, extraUses, skins, filters, arms, grades, perks, abilities, standard, character, weapon, ability, snapshot, multiplier, extraSeconds,
    rarities, rarityOf, seasons, card, cardXp, claimTier, claimAll, buyCard, giftCard, login, claimLogin, seasonOf, seasonDaysLeft, recipeOpen,
    characterName, nameCharacter, designs, saveDesign, deleteDesign, wearDesign, wearSetup, shareCode, readCode, DESIGN_SLOTS,
    coins: () => state.coins, owns: (id, cost) => owned(state, id, cost),
    selectPart, blankCharacter, resetCharacter, selectSkin, upgrade, train, credit, pickColor };
})();

// Deneme bakiyesi: her cihaza bir kez eklenir. Yayından önce 0 yap.
const SAVRUL_TEST_COINS = 0;
if (SAVRUL_TEST_COINS) window.SavrulWorkshop.credit([{ id: 'test:grant-5000', amount: SAVRUL_TEST_COINS }]);
