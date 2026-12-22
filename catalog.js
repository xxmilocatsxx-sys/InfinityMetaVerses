function formatInfBux(value) {
  let n;
  try { n = BigInt(String(value ?? '0')); } catch { return '0'; }
  if (n < 0n) return '0';
  if (n >= 10n ** 24n) {
    const digits = n.toString();
    const fraction = digits.slice(1, 3).replace(/0+$/, '');
    return digits[0] + (fraction ? '.' + fraction : '') + 'e' + (digits.length - 1);
  }
  const units = [
    [10n ** 3n, 'k'], [10n ** 6n, 'm'], [10n ** 9n, 'b'],
    [10n ** 12n, 't'], [10n ** 15n, 'qa'], [10n ** 18n, 'qi'],
    [10n ** 21n, 'sx']
  ];
  for (let i = units.length - 1; i >= 0; i--) {
    let [size, suffix] = units[i];
    if (n < size) continue;
    let precision = n / size >= 100n ? 0 : n / size >= 10n ? 1 : 2;
    let factor = 10n ** BigInt(precision);
    let rounded = (n * factor + size / 2n) / size;
    if (rounded >= 1000n * factor && i < units.length - 1) {
      [size, suffix] = units[i + 1];
      precision = n / size >= 100n ? 0 : n / size >= 10n ? 1 : 2;
      factor = 10n ** BigInt(precision);
      rounded = (n * factor + size / 2n) / size;
    }
    const whole = rounded / factor;
    const fraction = (rounded % factor).toString().padStart(precision, '0').replace(/0+$/, '');
    return whole.toString() + (fraction ? '.' + fraction : '') + suffix;
  }
  return n.toLocaleString('en-US');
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