const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../www/net-smooth.js');

// Kurucu 40 ms'de bir durum yollar (x = 300 px/sn). Paketler sıralı gelir; ağ verilen gecikmeyi ekler.
function play(lag, stamped = true, seconds = 20) {
  const tl = S.timeline(), q = [], xs = []; let next = 0;
  for (let t = 0; t < seconds * 1000; t += 40) { next = Math.max(next, t + lag(t / 40)); q.push({ at: next, tm: t }); }
  for (let now = 0; now < seconds * 1000; now += 1000 / 60) {
    while (q.length && q[0].at <= now) { const m = q.shift(); tl.push({ x: m.tm * .3 }, stamped ? m.tm + 5e6 : undefined, m.at); }
    const v = tl.sample(now); if (!v) continue;
    xs.push(v.a.s.x + (v.b.s.x - v.a.s.x) * v.k + v.ahead * 300);
  }
  return { tl, steps: xs.slice(1).map((x, i) => (x - xs[i]) / 5).slice(240) };
}
const seeded = () => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; };

test('steady network plays back at constant speed', () => {
  const { steps, tl } = play(() => 40);
  assert.ok(steps.every(v => v > .9 && v < 1.1));
  assert.ok(tl.delay() < 90);
});
test('uneven mobile network never freezes or jumps', () => {
  const rnd = seeded(), { steps } = play(() => 60 + rnd() * 80);
  assert.ok(Math.min(...steps) > .7, 'en yavaş ' + Math.min(...steps));
  assert.ok(Math.max(...steps) < 1.4, 'en hızlı ' + Math.max(...steps));
});
test('playback never runs backwards after a long stall', () => {
  const { steps } = play(i => i % 150 === 149 ? 330 : 50);
  assert.ok(Math.min(...steps) > -.6);
});
test('hosts without a clock stamp still play', () => {
  const { steps } = play(() => 40, false);
  assert.ok(steps.every(v => v > .5 && v < 1.6));
});
test('late or repeated states are ignored', () => {
  const tl = S.timeline();
  assert.equal(tl.push({}, 100, 1), true);
  assert.equal(tl.push({}, 100, 2), false);
  assert.equal(tl.push({}, 60, 3), false);
  assert.equal(S.timeline().sample(5), null);
});
