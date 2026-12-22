function formatInfBux(value) {
  const n = Number(value || 0);
  if (!Number.isFinite(n)) return '0';
  const units = [[1e21, 'sx'], [1e18, 'qi'], [1e15, 'qa'], [1e12, 't'], [1e9, 'b'], [1e6, 'm'], [1e3, 'k']];
  for (let i = units.length - 1; i >= 0; i--) {
    let [size, suffix] = units[i];
    if (Math.abs(n) < size) continue;
    let scaled = n / size;
    let decimals = Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2;
    let rounded = Number(scaled.toFixed(decimals));
    if (Math.abs(rounded) >= 1000 && i > 0) {
      [size, suffix] = units[i - 1];
      scaled = n / size;
      decimals = Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2;
      rounded = Number(scaled.toFixed(decimals));
    }
    return String(rounded) + suffix;
  }
  return Math.trunc(n).toLocaleString('en-US');
}
(() => {
const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const grid=document.getElementById('catalogGrid'),status=document.getElementById('catalogStatus'),balance=document.getElementById('catalogBalance');
let items=[],kind='all',owned=new Set();
const icons={hat:'🧢',hair:'💇',clothing:'🧥',accessory:'🎒'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function refreshBalance(){try{const r=await fetch(API+'/api/wallet',{credentials:'include'}),d=await r.json();if(!r.ok)throw Error(d.error||'Sign in to see balance');balance.textContent='InfBux balance: '+formatInfBux(d.balance||0);}catch(e){balance.textContent=e.message;}}
function render(){const visible=items.filter(x=>kind==='all'||x.item_type===kind);status.textContent=visible.length?visible.length+' items':'No items in this category yet.';grid.innerHTML=visible.map(x=>'<article class="catalog-item"><div class="catalog-art">'+(icons[x.item_type]||'✦')+'</div><h3>'+esc(x.name)+'</h3><p>'+esc(x.item_type)+'</p><div class="catalog-price">'+formatInfBux(x.price||0)+' InfBux</div><button class="button" data-buy="'+esc(x.id)+'" '+(owned.has(x.id)?'disabled':'')+'>'+(owned.has(x.id)?'Owned':'Buy')+'</button></article>').join('');}
document.getElementById('catalogTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-kind]');if(!b)return;kind=b.dataset.kind;document.querySelectorAll('#catalogTabs button').forEach(x=>x.classList.toggle('active',x===b));render();});
grid.addEventListener('click',async e=>{const b=e.target.closest('button[data-buy]');if(!b)return;const item=items.find(x=>x.id===b.dataset.buy);if(!item)return;if(!confirm('Buy '+item.name+' for '+formatInfBux(item.price)+' InfBux?'))return;b.disabled=true;b.textContent='Buying...';try{const r=await fetch(API+'/api/catalog/purchase',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({item_id:item.id})});const d=await r.json();if(!r.ok)throw Error(d.error||'Purchase failed');owned.add(item.id);balance.textContent='InfBux balance: '+formatInfBux(d.balance);render();status.textContent='Purchased '+d.item+'!';}catch(err){alert(err.message);b.disabled=false;b.textContent='Buy';}});
(async()=>{await refreshBalance();try{const r=await fetch(API+'/api/catalog'),d=await r.json();if(!r.ok)throw Error(d.error||'Could not load Catalog');items=d.items||[];render();}catch(e){status.textContent=e.message;}})();
})();