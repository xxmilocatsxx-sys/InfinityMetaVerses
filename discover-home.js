(() => {
'use strict';
const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const badge=kind=>kind==='verified'?'<span class="account-badge verified-badge" title="Verified"><img src="/assets/verified-badge.png?v=20261222-check" alt="Verified"></span>':'<span class="account-badge admin-label" title="Administrator"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="20" fill="#050505" stroke="#fff" stroke-width="3"/><ellipse cx="32" cy="32" rx="31" ry="10" transform="rotate(-24 32 32)" fill="none" stroke="#fff" stroke-width="5"/></svg></span>';
const badges=p=>(Number(p?.is_verified)===1?badge('verified'):'')+(Number(p?.is_admin)===1?badge('admin'):'');
const initial=n=>esc((String(n||'?').trim()[0]||'?').toUpperCase());
const online=p=>Number(p?.is_online)===1||p?.is_online===true;
const avatar=(p,cls='')=>'<div class="headshot-wrap '+cls+'"><span class="headshot">'+initial(p?.display_name||p?.username)+'</span><span class="presence-dot '+(online(p)?'online':'offline')+'" title="'+(online(p)?'Online':'Offline')+'"></span></div>';
async function get(path){const r=await fetch(API+path,{credentials:'include'});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Could not load data');return d;}
async function playerByName(username){try{const d=await get('/api/players?q='+encodeURIComponent(username)+'&limit=50');const list=d.players||d.results||[];return list.find(p=>String(p.username).toLowerCase()===String(username).toLowerCase())||{username};}catch{return{username};}}
function gameCard(g){const title=esc(g.title||'Untitled game'),url=esc(g.launch_path||'play.html'),thumb=g.thumbnail_url?'<img src="'+esc(g.thumbnail_url)+'" alt="">':'<span class="game-placeholder">✦</span>';return '<a class="home-game-card" href="'+url+'"><div class="home-game-art">'+thumb+'</div><div class="home-game-info"><strong>'+title+'</strong><span>'+esc(g.category||'Experience')+'</span></div></a>';}
function fillGames(id,list,empty){$(id).innerHTML=list.length?list.map(gameCard).join(''):'<p class="home-empty">'+empty+'</p>';}
async function load(){
 try{const d=await get('/api/me'),u=d.user||{},name=u.display_name||u.username||'Player';setDarkThemeAccount(u.username||'guest');$('ownDisplayname').textContent=name;$('ownUsername').textContent='@'+(u.username||'');$('ownHeadshot').textContent=initial(name);$('navAvatar').textContent=initial(name);$('ownNameBadges').innerHTML=badges(u);const dot=$('ownPresence');dot.className='presence-dot '+(online(u)?'online':'offline');dot.title=online(u)?'Online':'Offline';}
 catch(e){$('ownDisplayname').textContent='Profile unavailable';}
 try{const d=await get('/api/friends'),accepted=(d.friends||[]).filter(f=>f.status==='accepted');$('friendsHeading').textContent='Friends ('+accepted.length+')';const people=await Promise.all(accepted.slice(0,24).map(f=>playerByName(f.other_username)));$('friendList').innerHTML='<a class="add-friend-card" href="search-players.html"><span class="add-friend-icon">♟+</span><span>Add Friends</span></a>'+(people.length?people.map(p=>'<a class="friend-card" href="players.html'+(p.public_id?'?public_id='+encodeURIComponent(p.public_id):'?username='+encodeURIComponent(p.username||''))+'">'+avatar(p)+'<span class="friend-name">'+esc(p.display_name||p.username||'Player')+'<span class="name-badges">'+badges(p)+'</span></span></a>').join(''):'<p class="home-empty">Your friends will appear here.</p>');}
 catch{$('friendList').innerHTML='<a class="add-friend-card" href="search-players.html"><span class="add-friend-icon">♟+</span><span>Add Friends</span></a><p class="home-empty">Friends could not be loaded.</p>';}
 try{const d=await get('/api/games'),games=d.games||[];fillGames('gameGrid',games.slice(0,12),'No games available yet.');const role=games.filter(g=>/role.?play|life|town|city|brookhaven|hospital|school/i.test((g.category||'')+' '+(g.title||'')));fillGames('roleplayGrid',(role.length?role:games).slice(0,12),'Roleplay experiences will appear here.');fillGames('popularGrid',games.slice().sort((a,b)=>(Number(b.playing)||0)-(Number(a.playing)||0)).slice(0,12),'Popular experiences will appear here.');}
 catch{$('gameGrid').innerHTML=$('roleplayGrid').innerHTML=$('popularGrid').innerHTML='<p class="home-empty">Games could not be loaded.</p>';}
}
let themeAccount='guest';
function setDarkThemeAccount(username){
 themeAccount=String(username||'guest').toLowerCase();
 const enabled=localStorage.getItem('imv-home-dark:'+themeAccount)==='1';
 document.body.classList.toggle('imv-dark',enabled);
 const toggle=$('darkThemeToggle');
 if(toggle){toggle.textContent='Dark theme: '+(enabled?'On':'Off');toggle.setAttribute('aria-checked',String(enabled));}
}
$('darkThemeToggle')?.addEventListener('click',()=>{
 const enabled=!document.body.classList.contains('imv-dark');
 document.body.classList.toggle('imv-dark',enabled);
 localStorage.setItem('imv-home-dark:'+themeAccount,enabled?'1':'0');
 const toggle=$('darkThemeToggle');
 if(toggle){toggle.textContent='Dark theme: '+(enabled?'On':'Off');toggle.setAttribute('aria-checked',String(enabled));}
});
const sb=$('settingsButton'),sm=$('settingsMenu');sb?.addEventListener('click',()=>{const open=sm.hidden;sm.hidden=!open;sb.setAttribute('aria-expanded',String(open));});
document.addEventListener('click',e=>{if(sm&&!e.target.closest('.settings-wrap')){sm.hidden=true;sb?.setAttribute('aria-expanded','false');}});
$('settingsLogout')?.addEventListener('click',async()=>{try{const r=await fetch(API+'/api/logout',{method:'POST',credentials:'include'});if(!r.ok)throw Error();location.href='login.html';}catch{alert('Could not log out. Please try again.');}});
$('search')?.addEventListener('input',()=>{const q=$('search').value.trim().toLowerCase();document.querySelectorAll('.home-game-card').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(q));document.querySelectorAll('.friend-card').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(q));});
load();
})();