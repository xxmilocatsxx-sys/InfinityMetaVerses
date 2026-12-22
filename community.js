(()=>{'use strict';
const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const id=new URLSearchParams(location.search).get('id');
const root=document.getElementById('communityDetail');
const msg=document.getElementById('communityMessage');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function req(path,opt={}){const r=await fetch(API+path,{credentials:'include',...opt,headers:{'Content-Type':'application/json',...(opt.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Request failed.');return d;}
async function load(){
 try{
  if(!id)throw Error('Community not found.');
  const d=await req('/api/communities/'+encodeURIComponent(id));
  const c=d.community;
  if(!c)throw Error('Community data was missing. Please return to Communities and open it again.');
  let me=null;
  try{me=await req('/api/me');}catch(_){/* Community details remain viewable if the optional account check fails. */}
  window.__imvAdmin=Number(me?.user?.is_admin)===1;
  document.title=c.name+' — InfinityMetaVerse';
  root.innerHTML='<p class="eyebrow">INFINITYMETAVERSE COMMUNITY</p><h1>'+esc(c.name)+(Number(c.is_verified)===1?' <img class="community-title-badge" src="assets/verified-badge.png" alt="Verified" title="Verified">':'')+'</h1>'+
   '<p>'+esc(c.description||'No description yet.')+'</p>'+
   '<p class="community-meta">'+Number(c.member_count||0).toLocaleString()+' members · Created '+new Date(Number(c.created_at)*1000).toLocaleDateString()+' · Owner: '+esc(c.owner_name)+'</p>'+
   (c.status==='pending'?'<p><span class="community-status">Pending moderation — hidden from discovery</span></p>':'')+
   '<div class="community-actions">'+(c.status==='approved'&&window.__imvAdmin?'<button class="secondary" id="verifyCommunity">'+(Number(c.is_verified)===1?'Remove Verified':'Verify Community')+'</button>':'')+
   (c.status==='approved'?(c.is_member?(c.can_leave?'<button class="secondary" id="leaveCommunity">Leave Community</button>':'<span class="community-status">You are a member</span>'):'<button id="joinCommunity">Join Community</button>'):'')+'</div>'+
   '<h2>Members</h2><ul class="community-members">'+(c.members||[]).map(m=>'<li class="community-member"><span class="community-member-name">'+esc(m.display_name||m.username)+'</span>'+
   (Number(m.is_verified)===1?'<img class="community-member-badge" src="assets/verified-badge.png" alt="Verified" title="Verified">':Number(m.is_admin)===1?'<img class="community-member-badge" src="assets/admin-badge.webp" alt="Administrator" title="Administrator">':'')+
   (m.role==='owner'?' <span class="community-owner-label">Owner</span>':'')+'</li>').join('')+'</ul>';
  const verify=root.querySelector('#verifyCommunity');
  if(verify)verify.addEventListener('click',async()=>{verify.disabled=true;try{await req('/api/communities/'+encodeURIComponent(id)+'/verify',{method:'POST',body:JSON.stringify({verified:Number(c.is_verified)!==1})});await load();}catch(e){msg.textContent=e.message;verify.disabled=false;}});
  const b=root.querySelector('#joinCommunity,#leaveCommunity');
  if(b)b.addEventListener('click',async()=>{b.disabled=true;try{await req('/api/communities/'+encodeURIComponent(id)+'/'+(c.is_member?'leave':'join'),{method:'POST',body:'{}'});await load();}catch(e){msg.textContent=e.message;b.disabled=false;}});
 }catch(e){root.textContent=e.message;}
}
load();
})();