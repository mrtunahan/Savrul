'use strict';

// İstek kimliği sunucudaki makbuzu, sezon kimliği yerel ödemeyi tekilleştirir.
// "Bekliyor" kaydı, cüzdana yazma başarısız olduğunda da kalır.
function leagueClaims(storage, wallet, request, newId) {
  const key = 'savrul_league_claim';
  let active = null;
  function pending(id) {
    const record = JSON.parse(storage.getItem(key) || 'null');
    return record && (!record.owner || record.owner === id) ? record : null;
  }
  function store(record) {
    storage.setItem(key, JSON.stringify(record));
  }
  async function deliver(who, prev) {
    let c = pending(who.id);
    if (!c && !prev) return 0;
    if (!c || !c.requestId) {
      // Eski sürüm sunucuya gitmeden önce yalnızca sezon ve miktarı saklıyordu.
      const legacy = c && c.season !== prev?.season;
      const item = legacy ? c : prev;
      c = { owner: who.id, season: item.season, coins: item.coins, requestId: newId(), confirmed: !!legacy };
      store(c); // Yazamıyorsak sunucudaki hakkı tüketme.
    }
    if (!c.confirmed) {
      const res = await request({ ...who, season: c.season, requestId: c.requestId });
      if (res.coins === 0 && (res.claimed || res.expired)) {
        // İstek başka cihazda tamamlandı veya sezonun süresi doldu.
        storage.removeItem(key);
        return res.expired ? null : 0;
      }
      if (res.coins === 0 && !('claimed' in res)) {
        // Önceki sunucu: yanıt yolda kaybolunca tekrar isteğinde yalnızca sıfır döner.
        if (prev?.season === c.season) throw new Error('claim pending');
      } else if (res.season !== c.season || !Number.isSafeInteger(res.coins) || res.coins <= 0) {
        throw new Error('invalid receipt');
      } else {
        c.coins = res.coins;
      }
      c.confirmed = true;
      store(c);
    }
    if (!Number.isSafeInteger(c.coins) || c.coins <= 0) throw new Error('invalid amount');
    const result = wallet.credit([{ id: 'league:' + c.season, amount: c.coins }]);
    if (!result.ok) throw new Error(result.message);
    storage.removeItem(key); // amount=0 ve ok=true ise aynı ödül zaten yazılmıştır.
    return result.amount;
  }
  return {
    pending,
    deliver(who, prev) {
      if (!active) active = deliver(who, prev).finally(() => { active = null; });
      return active;
    }
  };
}
if (typeof module !== 'undefined') module.exports = leagueClaims;
else window.SavrulLeagueClaims = leagueClaims;
