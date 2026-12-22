(() => {
'use strict';
const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const params=new URLSearchParams(location.search);
const publicId=params.get('public_id');
const type=params.get('type');
const titles={friends:'Friends',followers:'Followers',following:'Following'};
const title=document.getElementById('listTitle');
const status=document.getElementById('listStatus');
const list=document.getElementById('socialList');
document.getElementById('backLink').href='/players.html?public_id='+encodeURIComponent(publicId||'');
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function avatar(p){if(Number(p.is_permanently_terminated)===1||Number(p.is_permanently_banned)===1)return '<span aria-hidden="true">●</span>';const valid=typeof p.avatar_image==='string'&&p.avatar_image.length<=300000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(p.avatar_image);return valid?'<img src="'+p.avatar_image+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">':esc((p.display_name||p.username||'?').slice(0,1).toUpperCase());}
if(!/^\d+$/.test(publicId||'')||!titles[type]){title.textContent='Invalid list';status.textContent='This community list could not be opened.';return;}
title.textContent=titles[type];
fetch(API+'/api/social/list?public_id='+encodeURIComponent(publicId)+'&type='+encodeURIComponent(type),{credentials:'include'})
.then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Could not load this list.');return d;})
.then(d=>{const players=Array.isArray(d.players)?d.players:[];status.textContent=players.length?players.length+' '+(players.length===1?'player':'players'):'No '+titles[type].toLowerCase()+' yet.';list.innerHTML=players.map(p=>Number(p.is_permanently_terminated)===1?'<div class="social-player permanently-banned-player" aria-disabled="true" style="background:#e5e5e5;color:#777;filter:grayscale(1);opacity:.78;cursor:not-allowed"><span class="social-avatar" style="background:#aaa;color:#666">'+avatar(p)+'</span><span><strong>'+esc(p.display_name||p.username)+'</strong><small>@'+esc(p.username)+'</small><small>Account Permanently Terminated</small></span></div>':Number(p.is_permanently_banned)===1?'<div class="social-player permanently-banned-player" aria-disabled="true" style="background:#e5e5e5;color:#777;filter:grayscale(1);opacity:.78;cursor:not-allowed"><span class="social-avatar" style="background:#aaa;color:#666">'+avatar(p)+'</span><span><strong>Permanently banned account</strong><small>@'+esc(p.username)+'</small></span></div>':'<a class="social-player" href="/players.html?public_id='+encodeURIComponent(p.public_id)+'"><span class="social-avatar" style="background:'+( /^#[0-9a-f]{6}$/i.test(p.avatar_color||'')?p.avatar_color:'#7657d9')+'">'+avatar(p)+'</span><span><strong>'+esc(p.display_name||p.username)+'</strong><small>@'+esc(p.username)+'</small></span></a>').join('');})
.catch(e=>{status.textContent=e.message;});
})();