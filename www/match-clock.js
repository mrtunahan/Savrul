'use strict';

// Süre ve fizik farklı ilerler. Uzun bir takılma süreyi geri bırakmaz,
// ancak tek karede en fazla 100 ms fizik hesaplanır.
function advanceMatch(elapsed, step) {
  if (!(elapsed > 0) || !Number.isFinite(elapsed)) return;
  const simulation = Math.min(elapsed, 0.1);
  // RAF zaman damgalarının ~0,1 ms yuvarlanması ek adım üretmesin.
  const count = Math.max(1, Math.ceil(simulation * 60 - 0.01));
  for (let i = 0; i < count; i++) {
    if (step(simulation / count, elapsed / count) === false) break;
  }
}
if (typeof module !== 'undefined') module.exports = advanceMatch;
else window.SavrulAdvanceMatch = advanceMatch;
