'use strict';
// game.js içindeki küçük kurallar: kaynak metinden alınır, tarayıcı gerekmez.
const { test } = require('node:test'), assert = require('node:assert/strict'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const source = readFileSync(join(__dirname, '../www/game.js'), 'utf8');
const line = name => { const at = source.split('\n').filter(l => l.startsWith('function ' + name + '(')); assert.equal(at.length, 1, name); return at[0]; };

test('düşen oyuncu yarım kalan hamleyle yeniden doğmaz', () => {
  const dropMoves = new Function(line('dropMoves') + ';return dropMoves')();
  const p = { slam: .65, slamW: .2, chase: 1, chaseT: .4, chg: .9, punch: .3, jb: .1, sw: {}, ff: true, downLock: true, lives: 3, dmg: 40 };
  dropMoves(p);
  assert.deepEqual(p, { slam: 0, slamW: 0, chase: 0, chaseT: 0, chg: 0, punch: 0, jb: 0, sw: null, ff: false, downLock: false, lives: 3, dmg: 40 });
  assert.match(line('ko'), /dropMoves\(p\)/);
});

test('enerji, cihaz saati geri alınsa da dolmaya devam eder', () => {
  const at = source.indexOf('function hearts()'), body = source.slice(at, source.indexOf('\nconst needHeart', at));
  let now = 1e12; const prog = { hearts: { n: 2, t: 1e12 + 9e8 } }; // kayıt gelecekte: saat geri alınmış
  const hearts = new Function('prog', 'HMAX', 'HREG', 'Date', 'saveProg', body + ';return hearts')(prog, 5, 6e5, { now: () => now }, () => {});
  assert.equal(hearts().n, 2); now += 6e5; assert.equal(hearts().n, 3); now += 9e9; assert.equal(hearts().n, 5);
});

test('isimler emojinin ortasından kesilmez', () => {
  const names = require('../www/name-filter.js');
  assert.equal(names.tidy('12345678901😀'), '12345678901');
  assert.equal(names.tidy('1234567890😀'), '1234567890😀');
});

test('günlük görevler dört yıl boyunca her gün üç farklı görevdir', () => {
  const list = source.slice(source.indexOf('const DAILY=['), source.indexOf('const DAILY_N='));
  const at = source.indexOf('function ensureDaily()'), body = source.slice(at, source.indexOf('\nlet ', at));
  let day = ''; const prog = {};
  const { ensureDaily, DAILY } = new Function('prog', 'today', 'DAILY_N', 'saveProg', list + body + ';return{ensureDaily,DAILY}')(prog, () => day, 3, () => {});
  for (let d = new Date(2026, 0, 1); d.getFullYear() < 2030; d.setDate(d.getDate() + 1)) {
    day = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); ensureDaily();
    assert.equal(new Set(prog.daily.list.map(x => DAILY[x.id].k)).size, 3, day);
  }
});

test('başka sürümden gelen günlük görev kaydı oyunu durdurmaz', () => {
  const list = source.slice(source.indexOf('const DAILY=['), source.indexOf('const DAILY_N='));
  const at = source.indexOf('function ensureDaily()'), body = source.slice(at, source.indexOf('\nlet ', at));
  for (const saved of [[{ id: 99, p: 0, done: false }], [null, 'x'], 'bozuk', null]) {
    const prog = { daily: { date: 'bugün', list: saved } };
    const { ensureDaily, DAILY } = new Function('prog', 'today', 'DAILY_N', 'saveProg', list + body + ';return{ensureDaily,DAILY}')(prog, () => 'bugün', 3, () => {});
    ensureDaily();
    assert.equal(prog.daily.list.length, 3); assert.ok(prog.daily.list.every(x => DAILY[x.id]));
  }
});

test('arka plandan dönünce müzik kaçan notaları bir anda kurmaz', () => {
  const at = source.indexOf('function musicTick()'), body = source.slice(at, source.indexOf('\nconst CAP=', at));
  let n = 0; const mus = { next: 1, step: 0 }, ac = { currentTime: 601 };
  const tick = new Function('mus', 'ac', 'note', 'CHORDS', body + ';return musicTick')(mus, ac, () => n++, [[48, [0, 4, 7, 12]], [45, [0, 3, 7, 12]], [41, [0, 4, 7, 12]], [43, [0, 4, 7, 11]]]);
  tick(); assert.ok(n > 0 && n < 8, String(n)); assert.ok(mus.next > ac.currentTime);
  const step = mus.step; ac.currentTime += 1; tick(); assert.ok(mus.step >= step + 4 && mus.step <= step + 5, String(mus.step)); // akış sürer
});

test('sevinç sözü oyunun dilinde okunur', () => {
  const at = source.indexOf('function cheer(id'), body = source.slice(at, source.indexOf('\nconst sfx=', at)), said = [], tones = [];
  const run = (lang, voices) => { const window = { SavrulI18n: { lang, plain: s => lang + ':' + s }, speechSynthesis: { getVoices: () => voices.map(v => ({ lang: v })), speak: u => said.push([u.lang, u.text]) }, SpeechSynthesisUtterance: 1 };
    new Function('window', 'workshopArt', 'cfg', 'audio', 'snd', 'SpeechSynthesisUtterance', body + ";cheer('yay')")(window, { CHEER_WORDS: { yay: 'Yaşa!' } }, { sfx: 1 }, () => {}, () => tones.push(lang), function (t) { this.text = t; }); };
  run('en', ['tr-TR', 'en-GB']); run('tr', ['en-GB', 'tr-TR']); run('ar', ['tr-TR', 'en-GB']);
  assert.deepEqual(said, [['en-GB', 'en:Yaşa!'], ['tr-TR', 'tr:Yaşa!']]); assert.deepEqual(tones, ['ar']);
});
