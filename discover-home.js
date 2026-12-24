(() => {
'use strict';
const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const badge=kind=>kind==='verified'?'<span class="account-badge verified-badge" title="Verified"><img src="/assets/verified-badge.png?v=20261222-check" alt="Verified"></span>':'<span class="account-badge admin-label" title="Administrator"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="20" fill="#050505" stroke="#fff" stroke-width="3"/><ellipse cx="32" cy="32" rx="31" ry="10" transform="rotate(-24 32 32)" fill="none" stroke="#fff" stroke-width="5"/></svg></span>';
const badges=p=>(Number(p?.is_verified)===1?badge('verified'):'')+(Number(p?.is_admin)===1?badge('admin'):'');
const initial=n=>esc((String(n||'?').trim()[0]||'?').toUpperCase());
const characterName=value=>{const text=String(value||'Player');return '<span class="imv-character-name"><span class="imv-character-initial">'+esc(text.slice(0,1).toUpperCase())+'</span><span class="imv-character-rest">'+esc(text.slice(1))+'</span></span>';};
const online=p=>Number(p?.is_online)===1||p?.is_online===true;
const avatar=(p,cls='')=>'<div class="headshot-wrap '+cls+'"><span class="headshot">'+initial(p?.display_name||p?.username)+'</span><span class="presence-dot '+(online(p)?'online':'offline')+'" title="'+(online(p)?'Online':'Offline')+'"></span></div>';
async function get(path){const r=await fetch(API+path,{credentials:'include'});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Could not load data');return d;}
function gameCard(g){const title=esc(g.title||'Untitled game'),url=esc(g.launch_path||'play.html'),thumb=g.thumbnail_url?'<img src="'+esc(g.thumbnail_url)+'" alt="">':'<span class="game-placeholder">✦</span>';return '<a class="home-game-card" href="'+url+'"><div class="home-game-art">'+thumb+'</div><div class="home-game-info"><strong>'+title+'</strong><span>'+esc(g.category||'Experience')+'</span></div></a>';}
function historyKey(username){return 'imv_recent_games_v1_'+String(username||'guest').toLowerCase();}
function readHistory(username){try{return JSON.parse(localStorage.getItem(historyKey(username))||'[]').filter(x=>x&&x.id);}catch(_){return [];}}
function saveGame(username,g){try{const list=readHistory(username).filter(x=>String(x.id)!==String(g.id));list.unshift({id:g.id,title:g.title,category:g.category,thumbnail_url:g.thumbnail_url,launch_path:g.launch_path,played_at:Date.now()});localStorage.setItem(historyKey(username),JSON.stringify(list.slice(0,30)));}catch(_){}}
function fillGames(id,list,empty){$(id).innerHTML=list.length?list.map(gameCard).join(''):'<p class="home-empty">'+empty+'</p>';}
async function load(){
 const [meResult,friendsResult,gamesResult]=await Promise.allSettled([
  get('/api/me'),get('/api/friends'),get('/api/games')
 ]);
 if(meResult.status==='fulfilled'){
  const d=meResult.value,u=d.user||{},name=u.display_name||u.username||'Player';window.imvHomeUsername=u.username||'guest';
  $('ownDisplayname').textContent=name;$('ownUsername').textContent='@'+(u.username||'');
  $('ownHeadshot').textContent=initial(name);$('navAvatar').textContent=initial(name);
  $('ownNameBadges').innerHTML=badges(u);const dot=$('ownPresence');
  dot.className='presence-dot '+(online(u)?'online':'offline');dot.title=online(u)?'Online':'Offline';
 }else{$('ownDisplayname').textContent='Profile unavailable';}
 if(friendsResult.status==='fulfilled'){
  const accepted=(friendsResult.value.friends||[]).filter(f=>f.status==='accepted').slice(0,24);
  $('friendsHeading').textContent='Friends ('+accepted.length+')';
  $('friendList').innerHTML='<a class="add-friend-card" href="search-players.html"><span class="add-friend-icon">♟+</span><span>Add Friends</span></a>'+
   (accepted.length?accepted.map(f=>{const p={username:f.other_username};return '<a class="friend-card" href="players.html?username='+encodeURIComponent(p.username||'')+'">'+avatar(p)+'<span class="friend-name">'+characterName(p.username||'Player')+'</span></a>';}).join(''):'<p class="home-empty">Your friends will appear here.</p>');
 }else{$('friendList').innerHTML='<a class="add-friend-card" href="search-players.html"><span class="add-friend-icon">♟+</span><span>Add Friends</span></a><p class="home-empty">Friends could not be loaded.</p>';}
 if(gamesResult.status==='fulfilled'){
  const games=gamesResult.value.games||[];
  const username=window.imvHomeUsername||'guest';
  const history=readHistory(username);
  const recent=history.map(item=>games.find(g=>String(g.id)===String(item.id))||item).filter(g=>g.launch_path||g.title);
  fillGames('gameGrid',recent.length?recent.slice(0,12):games.slice(0,12),recent.length?'You have no recently played games yet.':'No games available yet.');
  const role=games.filter(g=>/role.?play|life|town|city|brookhaven|hospital|school/i.test((g.category||'')+' '+(g.title||'')));
  fillGames('roleplayGrid',(role.length?role:games).slice(0,12),'Roleplay experiences will appear here.');
  fillGames('moreGamesGrid',games.slice(0,24),'More games will appear here.');
  fillGames('popularGrid',games.slice().sort((a,b)=>(Number(b.playing)||0)-(Number(a.playing)||0)).slice(0,12),'Popular experiences will appear here.');
  document.getElementById('gameGrid').addEventListener('click',event=>{const link=event.target.closest('a.home-game-card');if(!link)return;const g=games.find(item=>String(item.launch_path||'play.html')===link.getAttribute('href'))||recent.find(item=>String(item.launch_path||'play.html')===link.getAttribute('href'));if(g)saveGame(username,g);});
 }else{$('gameGrid').innerHTML=$('roleplayGrid').innerHTML=$('popularGrid').innerHTML='<p class="home-empty">Games could not be loaded.</p>';}
};

// Start the homepage data requests after the page script is parsed.
load().catch(error => console.error('InfinityMetaVerse homepage load failed:', error));
})();
