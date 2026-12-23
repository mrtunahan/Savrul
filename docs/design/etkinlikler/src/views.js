function arrows(action,position,max){
 const button=(d,label)=>`<button class="carrow" data-action="${action}" data-step="${d}" aria-label="${label}"><svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><path d="${d===1?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}"/></svg></button>`;
 return `<div class="pager row">${button(-1,'Önceki sayfa')}<b>${position} / ${max}</b>${button(1,'Sonraki sayfa')}</div>`;
}
function card(){
 const gold=i=>i===10?img('cherry','skin'):i===25?img('rocket','skin pearl'):i===30?reward('+80'):i===1?reward('+40'):i%3?reward('+12'):reward('+3','clay');
 const free=i=>i===30?reward('+60'):i===20?reward('+5','clay'):i===10?reward('+25'):i%2?reward('+8'):reward('+1','clay');
 return `<div class="heading"><div class="passname row"><h2>Aralık Hamur Kartı</h2><span class="sub">9 gün kaldı</span></div><button class="goldbtn" data-action="gold">Altın Kart ${reward('400')}</button></div>
 <div class="progtop"><div class="split"><b>İlk kademeye 54 puan kaldı</b><span>146 / 200 puan</span></div>${bar(146,200)}</div>
 <div class="rewardtable"><div class="legend"><span>Kademe</span><b>Ücretsiz</b><b>${img('lock')} Altın</b></div>
 ${Array.from({length:5},(_,j)=>tier*5+j+1).map(i=>`<div class="tier ${i===1?'next':''}"><span>${i}</span>${free(i)}${gold(i)}</div>`).join('')}</div>
 <div class="split footer"><span>Maçlardan ve günlük görevlerden puan kazan.</span>${arrows('tiers',tier+1,6)}</div>`
}
function season(){
 return `<div class="heading"><div class="passname row"><h2>Aralık sezonu</h2><span class="sub">6 maç oynadın</span></div><div class="row reset">${img('clay')}Her maç +1 hamur</div></div>
 <div class="trail"><div class="goal"><h3>1 maç daha oyna</h3><span>7. maçta <b>+3 hamur</b> kazan.</span></div><div class="line"><i></i>${[3,7,14].map((i,j)=>`<div class="stop s${j}">${j===0?tick:img('clay')}<b>${i} maç</b></div>`).join('')}</div></div>
 <div class="heading badges"><h3>Rozetler</h3><span class="sub">Her yeni rozet +2 hamur</span></div>
 <div class="medals">${[['trophy','İlk zafer'],['star','Tek maçta 3 KO'],['boot','Düşmeden kazan'],['globe','15 arenayı gez']].map(([icon,label],i)=>`<div class="medal">${img(icon)}<b>${label}</b>${i<3?tick:'<small>3 / 15</small>'}</div>`).join('')}</div>`
}
const arenas=['Kıtır Kule','Şıpır Göl','Ay Pofuduğu','Hoplak Tepe','Lokum Köprüsü','Balon Vadisi','Kiraz Pagodası','Kruvasan Kemeri','Gondol Geçidi','Mango Koyu','Karamel Piramit','Neon Rıhtım','Buz Çatlağı','Işık Bahçesi','Pamuk Teras'];
function scene(i){
 const src=i===14?'pamuk':i===3?'meadow':'arenas';
 return `<div class="land" style="background-image:url('${files[src]}');background-size:${src==='arenas'?'500% 300%':'cover'};background-position:${src==='arenas'?(i%5)*25+'% '+Math.floor(i/5)*50+'%':'center'}"></div>`
}
function album(){
 return `<div class="heading"><div class="passname row"><h2>Arena kartları</h2><span class="sub">3 / 15 kart</span></div>${arrows('maps',page+1,3)}</div><div class="lands">${arenas.slice(page*5,page*5+5).map((label,j)=>{
  const i=page*5+j,owned=[0,1,3].includes(i);
  return `<button data-action="map" data-map="${i}" class="landcard ${owned?'won':''}">${scene(i)}${owned?tick:''}<b>${label}</b></button>`
 }).join('')}</div><p class="albumtip">Kartı kazanmak için o arenada bir maç tamamla.</p>`
}
function calendar(){
 const gifts=[['coin','10 HC'],['clay','2 hamur'],['coin','15 HC'],['star','100 kart puanı'],['coin','20 HC'],['clay','3 hamur'],['gift','50 HC + 3 hamur']];
 return `<div class="heading"><h2>Günlük hediyeler</h2><span class="sub">1 günlük seri</span></div><div class="tomorrow row">${img('clay')}<div><span>Bugünün hediyesini aldın.</span><h3>Yarın 2 hamur seni bekliyor</h3></div></div>
 <div class="week">${gifts.map(([key,label],i)=>`<div class="day d${i+1}"><span>${i===0?'Bugün':i===1?'Yarın':(i+1)+'. gün'}</span>${i===0?tick:img(key)}<b>${label}</b></div>`).join('')}</div>`
}
function detail(action,id){
 const content={gold:['gold','Altın Kart','Aralık ayında 10. kademede Vişne Girdabı hamuru, 25. kademede İnci kaplaması açılır.','400 HC için 320 HC daha gerekiyor.'],
 play:['play','Hızlı Oyna','Oyunda bu düğme hızlı bir maç başlatır. Yaylı eldiveni maçta bulup iki rakibi platformdan düşür.','Bu bir tasarım önizlemesi.'],
 map:['map',arenas[id],'Oyunda bu kart seçtiğin arenayla Özel Maç ekranını açar.','Bir maç tamamlayınca kartı kazanırsın.'],
 back:['back','Etkinlikler','Oyunda bu düğme seni ana menüye götürür.','Önizleme için farklı düzenleri ve sekmeleri deneyebilirsin.']}[action];
 const modal=document.createElement('div');modal.className='veil';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
 modal.innerHTML=`<div class="detail">${action==='map'?scene(+id):img(({gold:'cherry',play:'blue',back:'red'})[action])}<h3>${content[1]}</h3><p>${content[2]}</p><b>${content[3]}</b><button class="primary" data-action="close">Kapat</button></div>`;
 game.append(modal);modal.querySelector('button').focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const {style,action,step,map}=b.dataset;
 if(style){game.querySelector('.veil')?.remove();design=style;render();return}
 if(b.dataset.tab!==undefined){tab=Number(b.dataset.tab);render();return}
 if(action==='close'){game.querySelector('.veil')?.remove();events.children[tab].focus({preventScroll:true});return}
 if(action==='tiers'||action==='maps'){
   if(action==='tiers')tier=(tier+Number(step)+6)%6;else page=(page+Number(step)+3)%3;
   render();panel.querySelector('[data-step="'+step+'"]').focus({preventScroll:true});return
 }
 if(action||b.id==='back')detail(action||'back',map);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')game.querySelector('.veil')?.remove();
 if(e.key==='Tab'&&game.querySelector('.veil')){e.preventDefault();game.querySelector('.veil button').focus()}
});
