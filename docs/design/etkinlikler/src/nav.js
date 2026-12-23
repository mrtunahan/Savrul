const screens=[daily,card,season,album,calendar];
const events=$('nav');
events.innerHTML=tabs.map(([title,k],i)=>`<button type="button" id="tab${i}" role="tab" data-tab="${i}" aria-selected="false" aria-controls="panel">${img(k)}${title}</button>`).join('');
function render(){
  game.dataset.style=design;
  document.querySelectorAll('.switch button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.style===design));
  [...events.children].forEach((b,i)=>{b.setAttribute('aria-selected',tab===i);b.tabIndex=tab===i?0:-1});
  $('.wallet').innerHTML=img('coin')+'80 HC';
  panel.setAttribute('aria-labelledby','tab'+tab);
  panel.className=['list','card','season','album','calendar'][tab];
  panel.innerHTML=screens[tab]();
}
events.addEventListener('keydown',e=>{
 const n={ArrowRight:1,ArrowLeft:-1,ArrowDown:1,ArrowUp:-1,Home:-tab,End:4-tab}[e.key];
 if(n===undefined)return;
 e.preventDefault();tab=(tab+n+tabs.length)%tabs.length;render();events.children[tab].focus();
});
window.go=(kind='a',i=0)=>{tab=i;design=kind;render()};
render();
