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
