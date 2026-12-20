/* ui/shop-ui.js — Interfaz de la tienda y mejoras.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
function switchW(i){if(i===4){if(P.wi!==4){P.mag[P.wi]=P.ammo;P.wi=4;P.ammo=0;P.rl=0}return}if(!invHas(HBW[i]))return;equipHandAuto(HBW[i]);P.useT=.35;P.useKind='swap';toast(WP[i].n)}
let bought=[];
function renderBought(){const c=$('shBoughtList');c.innerHTML='';const sep=c.previousSibling;if(!bought.length){c.textContent='';if(sep&&sep.nodeType===3)sep.textContent='';return}if(sep&&sep.nodeType===3)sep.textContent=' · ';c.textContent=bought.map(id=>{const it=SHOP.find(s=>s.id===id);return it?it.n:''}).filter(Boolean).join(' · ')}
function drawUpgIcon(cv,kind){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,64,40);
 const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 if(kind==='dmg'){R(26,8,12,3,PALETTE.hpRed);R(22,11,20,3,PALETTE.hpRed);R(20,14,24,12,PALETTE.hpRed);R(22,26,20,3,PALETTE.hpRed);R(26,29,12,3,PALETTE.hpRed);R(28,12,8,2,PALETTE.parchmentLight);R(25,14,14,2,PALETTE.parchmentLight);R(24,16,16,8,PALETTE.parchmentLight);R(25,24,14,2,PALETTE.parchmentLight);R(28,26,8,2,PALETTE.parchmentLight);R(29,16,6,2,PALETTE.hpRed);R(28,18,8,4,PALETTE.hpRed);R(29,22,6,2,PALETTE.hpRed)}
 else if(kind==='mag'){R(24,6,4,8,PALETTE.staminaGold);R(24,6,4,1,PALETTE.goldLight);R(30,6,4,8,PALETTE.staminaGold);R(30,6,4,1,PALETTE.goldLight);R(36,6,4,8,PALETTE.staminaGold);R(36,6,4,1,PALETTE.goldLight);R(22,14,20,20,PALETTE.brown700);R(22,14,2,20,PALETTE.metal);R(22,32,20,2,PALETTE.brown900);R(20,32,24,3,PALETTE.brown900);R(20,32,24,1,PALETTE.ink)}
 else if(kind==='rel'){R(20,8,24,24,PALETTE.steel);R(20,8,24,2,PALETTE.metalLight);R(20,8,2,24,PALETTE.metalLight);R(20,30,24,2,PALETTE.steelDark);R(30,14,4,10,PALETTE.parchmentLight);R(30,14,12,4,PALETTE.parchmentLight);R(30,14,4,2,PALETTE.parchmentLight);R(30,14,12,1,PALETTE.parchmentLight)}
}
function renderUpg(){const uw=upgWi(),t=$('shUpgTitle'),c=$('shUpg');t.textContent='MEJORAS — '+WP[uw].n;c.innerHTML='';
 UPG.forEach(u=>{const lv=P.upg[u.key][uw],max=lv>=3,cost=max?0:u.costs[lv];
  const b=document.createElement('button');b.className='shop-card upg';if(max)b.classList.add('owned');if(!max&&money<cost)b.classList.add('poor');b.disabled=max;
  const nm=document.createElement('div');nm.className='nm';nm.textContent=u.n;b.appendChild(nm);
  const ds=document.createElement('div');ds.className='ds';ds.textContent=u.d+' · Nivel '+lv+'/3';b.appendChild(ds);
  const cv=document.createElement('canvas');cv.width=64;cv.height=40;b.appendChild(cv);drawUpgIcon(cv,u.key);
  const pr=document.createElement('div');pr.className='pr';pr.textContent=max?'MÁXIMO':'$'+cost;b.appendChild(pr);
  b.onclick=()=>{buyUpg(u.key);renderShop()};c.appendChild(b)})}
function buyUpg(key){const u=UPG.find(x=>x.key===key);if(!u)return;const uw=upgWi(),lv=P.upg[key][uw];if(lv>=3)return;const cost=u.costs[lv];if(money<cost){sErr();shNoMoneyShow();shMsgSet('¡No tienes suficiente dinero! Necesitas $'+cost);return}money-=cost;P.upg[key][uw]++;sCoin();toast(u.n+' nivel '+(lv+1))}
function renderShop(){$('shInfoT').textContent='Oleada '+wave+' limpia · Tienes ';$('shInfoM').textContent='$'+money;renderBought();renderUpg();const c=$('shItems');c.innerHTML='';const ca=$('shArmor');ca.innerHTML='';SHOP.forEach((it,idx)=>{const b=document.createElement('button');b.className='shop-card '+it.cat;const owned=(it.w!==undefined&&P.own[it.w])||(it.id==='arm'&&invHas('arm'))||(it.id==='lamp'&&invHas('lamp'))||(it.id==='boots'&&invHas('boots'));const poor=!owned&&money<it.p;if(owned)b.classList.add('owned');if(poor)b.classList.add('poor');b.disabled=owned;
 const nm=document.createElement('div');nm.className='nm';nm.textContent=it.n;b.appendChild(nm);
 const ds=document.createElement('div');ds.className='ds';ds.textContent=it.d;b.appendChild(ds);
 const cv=document.createElement('canvas');cv.width=64;cv.height=40;b.appendChild(cv);drawShopIcon(cv,it.id);
 const pr=document.createElement('div');pr.className='pr';pr.textContent=owned?'COMPRADA':'$'+it.p;b.appendChild(pr);
 b.onclick=()=>{buyShop(it.id);renderShop()};(it.id==='arm'?ca:c).appendChild(b)});syncGodBadge()}
/* El mensaje de error de la tienda se oculta solo a los 3 segundos. */
let shMsgTimer=0;
function shMsgSet(t){$('shMsg').textContent=t;clearTimeout(shMsgTimer);shMsgTimer=setTimeout(()=>{$('shMsg').textContent=''},3000)}
function shMsgClear(){$('shMsg').textContent='';clearTimeout(shMsgTimer)}
/* Letrero rojo de dinero insuficiente (arriba de la tienda): se muestra 2
   segundos; si se pulsa otra vez, el temporizador se reinicia. */
let shNoMoneyTimer=0;
function shNoMoneyShow(){const el=$('shNoMoney');el.hidden=false;clearTimeout(shNoMoneyTimer);shNoMoneyTimer=setTimeout(()=>{el.hidden=true},2000)}
function buyShop(id){const it=SHOP.find(s=>s.id===id);if(!it)return;if(it.w!==undefined&&P.own[it.w])return;if(id==='arm'&&invHas('arm'))return;if(id==='lamp'&&invHas('lamp'))return;if(id==='boots'&&invHas('boots'))return;if(money<it.p){sErr();shNoMoneyShow();shMsgSet('¡No tienes suficiente dinero! Necesitas $'+it.p);return}if(id!=='ammo'&&!hbCanAdd(id)){sErr();shMsgSet('No hay espacio en el inventario');return}money-=it.p;shMsgClear();bought.push(id);if(it.w!==undefined&&typeof sMoney==='function')sMoney();else sCoin(); /* comprar un arma en la tienda suena money (2026-12-13) */if(it.w!==undefined){P.mag[it.w]=effMag(it.w);P.res[it.w]=WP[it.w].res;hbAdd(id)}else if(id==='ammo'){const aw=upgWi(),ammoId=WP[aw].ammo||'balasPistola',qty=effMag(aw)*2;P.res[aw]+=qty;itemFeed(ammoId,qty)} /* al comprar municion aviso el tipo del arma actual */else hbAdd(id)}
$('nextWave').onclick=()=>{shMsgClear();$('shop').hidden=true;startWave(wave+1);syncGodBadge()};