'use strict';

window.SavrulAtelier = (() => {
  const shop = window.SavrulWorkshop, art = window.SavrulWorkshopArt, coins = window.SavrulCoinStore;
  const $ = id => document.getElementById(id);
  const panel = $('atelier'), choices = $('atelier-choices'), preview = $('atelier-preview');
  const ui = preview.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const amounts = new Intl.NumberFormat('tr');
  const pictures = Object.fromEntries(Object.keys(shop.arms).map(name => {
    const image = new Image();
    image.src='assets/w_'+name+'.webp';
    return [name,image];
  }));
  let player=0, tab='character', category='body', weapon='pistol', running=0, busy=false;
  let products=null, loading=false, note='', playCheer=()=>{};

  function create(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent=text;
    if (cls) node.className=cls;
    return node;
  }
  function action(label, fn, { value, pressed, disabled, cls }={}) {
    const b=create('button',label,cls);
    b.type='button';
    if(value)b.dataset.choice=value;
    if(pressed!=null)b.setAttribute('aria-pressed', String(pressed));
    b.disabled=Boolean(disabled);
    b.addEventListener('click',fn);
    return b;
  }
  function amount(n) { return amounts.format(n)+' Coin'; }
  function announce(text) { note=text; $('atelier-status').textContent=note; }
  function apply(result) {
    announce(result.ok?'Seçim kaydedildi.':result.message);
    render();
  }
  function pick(group, label, on, select) {
    group.append(action(label,select,{pressed:on}));
  }
  function item(grid, entry, selected, key, onSelect) {
    const unlocked = shop.owns(key,entry.cost);
    const b=action('',onSelect,{value:key,pressed:selected,cls:'atelier-option'});
    const name=create('span',entry.name);
    const meta=create('small',selected?'Seçili':unlocked?entry.cost?'Açıldı':'Ücretsiz':amount(entry.cost));
    if(entry.color){
      const chip=create('i','', 'atelier-swatch');
      chip.style.background=entry.color;
      b.append(chip);
    }
    b.append(name,meta);
    grid.append(b);
  }
  function renderCharacter() {
    const selected=shop.character(player);
    const groups=create('div','', 'atelier-pickers');
    for(const [key, group] of Object.entries(shop.parts))pick(groups,group.name,category===key,()=>{
      category=key;note='';render();
    });
    const items=create('div','', 'atelier-options');
    const group=shop.parts[category];
    for(const entry of group.items){
      const active=entry.id===(selected?.[category] || (category==='body'&&player?'blue':group.items[0].id));
      item(items,entry,active,category+':'+entry.id,()=>apply(shop.selectPart(player,category,entry.id)));
    }
    choices.append(groups,create('h3',group.name),items);
    if(category==='cheer')choices.append(action('Nidayı dinle',()=>{
      playCheer((shop.character(player)||shop.standard).cheer,true);
    },{disabled:!selected||selected.cheer==='none'}));
    if(!selected)choices.append(action('Boş hamurla başla',()=>apply(shop.blankCharacter(player)),{cls:'atelier-subtle'}));
    if(selected)choices.append(action('Hazır karaktere dön',()=>apply(shop.resetCharacter(player)),{cls:'atelier-subtle'}));
  }
  function renderWeapons() {
    const groups=create('div','', 'atelier-pickers');
    for(const [key,name] of Object.entries(shop.arms))pick(groups,name,weapon===key,()=>{
      weapon=key;note='';render();
    });
    const current=shop.weapon(player,weapon), items=create('div','', 'atelier-options');
    for(const entry of shop.skins)item(items,entry,current.skin===entry.id,'skin:'+entry.id,()=>apply(shop.selectSkin(player,weapon,entry.id)));
    choices.append(groups,create('h3','Kaplama'),items);
    const stats=create('div','', 'atelier-stats');
    for(const [type,label] of [['damage','Hasar'],['duration','Ek kullanım süresi']]){
      if(type==='duration'&&weapon==='pistol')continue;
      const level=current[type], next=shop.grades[type][level+1];
      const info=type==='damage'?`+%${level*8} hasar`:`+${level*10} sn`;
      const row=create('div','', 'atelier-upgrade');
      row.append(create('strong',label),create('span',`${level}/3 · ${info}`),
        action(next?'Yükselt · '+amount(next):'En yüksek seviye',()=>apply(shop.upgrade(player,weapon,type)),
          {disabled:!next||player!==0,value:type}));
      stats.append(row);
    }
    choices.append(stats,create('p','Güç yükseltmeleri bilgisayara karşı hızlı ve özel maçlarda geçerli. Kaplamalar her modda görünür.','atelier-footnote'));
  }
  async function storeAction(fn, success) {
    if(busy)return;
    busy=true;announce('İşlem sürüyor…');render();
    try {
      const count=await fn();
      announce(success(count));
    } catch (error) {
      announce(error?.message ? 'İşlem tamamlanamadı. '+error.message:'İşlem tamamlanamadı.');
    } finally {
      busy=false;render();
    }
  }
  async function loadProducts() {
    if(loading || products!==null || !coins.canPurchase)return;
    loading=true;
    try { products=await coins.products(); }
    catch { products=[];announce('Mağaza ürünlerine ulaşılamadı.'); }
    finally { loading=false;if(tab==='coins')render(); }
  }
  function renderCoinShop() {
    choices.append(create('h3','Hamur Coin'),create('p','Coin ile parçaların, kaplamaların ve yükseltmelerin kilidini aç.'));
    const row=create('div','', 'atelier-options');
    row.append(action('Reklam izle · +'+amount(coins.rewardCoins),
      ()=>storeAction(coins.watchAd,n=>n?amount(n)+' eklendi.':'Reklam tamamlanmadı.'),
      {disabled:busy||!coins.canAdvertise}));
    if(!coins.canAdvertise)row.append(create('small','Ödüllü reklam bu cihazda etkin değil.'));
    choices.append(row);
    if(!coins.canPurchase){
      choices.append(create('p','Ücretli paketler yalnızca mağaza bağlantısı etkin olan mobil sürümde kullanılabilir.','atelier-footnote'));
      return;
    }
    choices.append(create('h3','Coin paketleri'));
    if(loading || products===null)choices.append(create('p','Mağaza ürünleri yükleniyor…'));
    else if(!products.length){
      choices.append(action('Ürünleri yeniden yükle',()=>{products=null;render();},{disabled:busy}));
    }else{
      const packs=create('div','', 'atelier-options');
      for(const product of products)packs.append(action(amount(coins.packs[product.identifier])+' · '+product.priceString,
        ()=>storeAction(()=>coins.buy(product),n=>n===null?'Satın alma iptal edildi.':n?amount(n)+' eklendi.':'İşlem kaydı bekleniyor.'),
        {disabled:busy}));
      choices.append(packs);
    }
    choices.append(action('İşlemleri kontrol et',()=>storeAction(coins.checkTransactions,n=>n?amount(n)+' eklendi.':'Yeni işlem kaydı yok.'),{disabled:busy}));
    void loadProducts();
  }
  function render() {
    const focused=document.activeElement?.dataset.choice;
    $('atelier-balance').textContent=amount(shop.coins());
    $('atelier-status').textContent=note;
    $('atelier-player').hidden=tab==='coins';
    panel.querySelectorAll('[data-atelier-tab]').forEach(b=>b.setAttribute('aria-pressed',String(tab===b.dataset.atelierTab)));
    panel.querySelectorAll('[data-atelier-player]').forEach(b=>b.setAttribute('aria-pressed',String(player===Number(b.dataset.atelierPlayer))));
    choices.replaceChildren();
    if(tab==='character')renderCharacter();
    else if(tab==='weapons')renderWeapons();
    else renderCoinShop();
    if(focused)[...choices.querySelectorAll('[data-choice]')].find(b=>b.dataset.choice===focused)?.focus({preventScroll:true});
  }

  function draw(now) {
    if(panel.hidden){running=0;return;}
    const w=preview.width,h=preview.height;
    ui.clearRect(0,0,w,h);
    const background=ui.createLinearGradient(0,0,0,h);
    background.addColorStop(0,'#33264f');background.addColorStop(1,'#513a72');
    ui.fillStyle=background;ui.fillRect(0,0,w,h);
    ui.fillStyle='#2a211844';ui.beginPath();ui.ellipse(w/2,h*.81,w*.28,h*.07,0,0,2*Math.PI);ui.fill();
    if(tab==='weapons'){
      const image=pictures[weapon];
      if(image.naturalWidth){
        const ratio=Math.min(w*.68/image.naturalWidth,h*.65/image.naturalHeight);
        const iw=image.naturalWidth*ratio,ih=image.naturalHeight*ratio;
        art.drawWeapon(ui,image,(w-iw)/2,(h-ih)/2,iw,ih,shop.weapon(player,weapon).skin);
      }
    }else if(tab==='coins'){
      ui.fillStyle='#d59323';ui.beginPath();ui.ellipse(w/2,h*.49,70,67,0,0,2*Math.PI);ui.fill();
      ui.fillStyle='#f3c13a';ui.beginPath();ui.arc(w/2,h*.45,65,0,2*Math.PI);ui.fill();
      ui.fillStyle='#895311';ui.font='800 50px "Baloo 2", sans-serif';ui.textAlign='center';ui.textBaseline='middle';
      ui.fillText('H',w/2,h*.45);
    }else{
      const setup=shop.character(player)||{...shop.standard,body:player?'blue':'red'};
      const t=reduce.matches?0:now/1000;
      const frame=category==='motion'&&!reduce.matches?[1,0,2,0][Math.floor(t*7)%4]:0;
      art.paint(ui,setup,w/2,h*.8,h*.66,{ frame,time:t,front:true });
    }
    running=requestAnimationFrame(draw);
  }
  panel.querySelectorAll('[data-atelier-tab]').forEach(b=>b.addEventListener('click',()=>{
    tab=b.dataset.atelierTab;note='';render();
  }));
  panel.querySelectorAll('[data-atelier-player]').forEach(b=>b.addEventListener('click',()=>{
    player=Number(b.dataset.atelierPlayer);note='';render();
  }));
  function open(callback) {
    playCheer=callback;
    render();
    if(!running)running=requestAnimationFrame(draw);
  }
  return { open };
})();
