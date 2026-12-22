(()=>{'use strict';
const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const id=new URLSearchParams(location.search).get('id');
const root=document.getElementById('communityDetail');
const msg=document.getElementById('communityMessage');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const badge=(verified,admin)=>((Number(verified)===1?'<img class="community-inline-badge" src="assets/verified-badge.png" alt="Verified" title="Verified">':'')+(Number(admin)===1?'<img class="community-inline-badge" src="assets/admin-badge.webp" alt="Administrator" title="Administrator">':''));
async function req(path,opt={}){const r=await fetch(API+path,{credentials:'include',...opt,headers:{'Content-Type':'application/json',...(opt.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Request failed.');return d;}
function renderPosts(posts,emptyText){if(!posts.length)return empty(emptyText,'');return '<div class="community-post-list">'+posts.map(p=>'<article class="community-post"><div class="community-post-author">'+esc(p.display_name)+badge(p.is_verified,p.is_admin)+'</div><p>'+esc(p.body).replace(/\\n/g,'<br>')+'</p><time>'+new Date(Number(p.created_at)*1000).toLocaleString()+'</time></article>').join('')+'</div>'; }
function empty(title,description){return '<div class="community-empty"><strong>'+esc(title)+'</strong><p>'+esc(description)+'</p></div>';}
function showTab(name){root.querySelectorAll('[data-community-panel]').forEach(p=>p.hidden=p.dataset.communityPanel!==name);root.querySelectorAll('[data-community-tab]').forEach(b=>{const active=b.dataset.communityTab===name;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});}
async function load(){
 try{
  if(!id)throw Error('Community not found.');
  const d=await req('/api/communities/'+encodeURIComponent(id));
  const c=d.community;
  if(!c)throw Error('Community data was missing. Please return to Communities and open it again.');
  let me=null;try{me=await req('/api/me');}catch(_){/* Keep public community viewing available. */}
  window.__imvAdmin=Number(me?.user?.is_admin)===1;
  const owner=esc(c.owner_display_name||c.owner_name||'Unknown');
  const ownerBadges=badge(c.owner_is_verified??c.owner_verified,c.owner_is_admin);
  const members=(c.members||[]).map(m=>'<li class="community-member"><span class="community-member-name">'+esc(m.display_name||m.username)+'</span>'+badge(m.is_verified,m.is_admin)+(m.role==='owner'?' <span class="community-owner-label">Owner</span>':'')+(m.role&&m.role!=='owner'?' <span class="community-owner-label">'+esc(m.role)+'</span>':'')+'</li>').join('');
  document.title=c.name+' — InfinityMetaVerse';
  root.innerHTML=
   '<div class="community-heading"><div><p class="eyebrow">INFINITYMETAVERSE COMMUNITY</p><h1>'+esc(c.name)+badge(c.is_verified,0)+'</h1></div><details class="community-menu"><summary aria-label="Community menu">•••</summary><div><a href="communities.html">All Communities</a></div></details></div>'+
   '<p class="community-description">'+esc(c.description||'No description yet.')+'</p>'+
   '<p class="community-meta">'+Number(c.member_count||0).toLocaleString()+' members · Created '+(c.created_at?new Date(Number(c.created_at)*1000).toLocaleDateString():'—')+'</p>'+
   '<div class="community-byline">By <span class="community-owner-name">'+owner+ownerBadges+'</span></div>'+
   '<div class="community-roleline"><span><b>Roles</b></span><span>Your role: <b>'+esc(c.viewer_role||c.user_role||(c.is_member?'Member':'Not a member'))+'</b></span></div>'+
   (c.status==='pending'?'<p><span class="community-status">Pending moderation — hidden from discovery</span></p>':'')+
   '<div class="community-actions">'+(c.status==='approved'&&window.__imvAdmin?'<button class="secondary" id="verifyCommunity">'+(Number(c.is_verified)===1?'Remove Verified':'Verify Community')+'</button>':'')+
   (c.status==='approved'?(c.is_member?(c.can_leave?'<button class="secondary" id="leaveCommunity">Leave Community</button>':'<span class="community-status">You are a member</span>'):'<button id="joinCommunity">Join Community</button>'):'')+'</div>'+
   '<nav class="community-tabs" aria-label="Community pages" role="tablist">'+[['main','Main'],['sales','Sales'],['affiliates','Affiliates'],['settings','Settings']].map(([k,v])=>'<button type="button" role="tab" data-community-tab="'+k+'" aria-selected="'+(k==='main')+'">'+v+'</button>').join('')+'</nav>'+
   '<section data-community-panel="main"><h2>Announcements</h2>'+(c.owner_id===me?.user?.id||window.__imvAdmin?'<form id="announcementForm" class="community-post-form"><label for="announcementText">Write an announcement</label><textarea id="announcementText" maxlength="2000" rows="3" placeholder="Share community news..." required></textarea><button type="submit">Publish announcement</button></form>':'')+renderPosts(d.announcements||[],'No announcements yet.')+
   '<h2>Community Wall</h2>'+(c.is_member?'<form id="wallForm" class="community-post-form"><label for="wallText">Write a message</label><textarea id="wallText" maxlength="2000" rows="3" placeholder="Write something to the community..." required></textarea><button type="submit">Send message</button></form>':'<p class="community-meta">Join this community to post on the wall.</p>')+renderPosts(d.wall_posts||[],'The wall is quiet.')+
   '<h2>Members</h2><ul class="community-members">'+(members||'<li>No members to show yet.</li>')+'</ul></section>'+
   '<section data-community-panel="sales" hidden><h2>Sales</h2><div class="community-category-grid"><div><h3>Shirts</h3>'+empty('No shirts for sale yet.','')+'</div><div><h3>T-shirts</h3>'+empty('No T-shirts for sale yet.','')+'</div><div><h3>Pants</h3>'+empty('No pants for sale yet.','')+'</div></div></section>'+
   '<section data-community-panel="affiliates" hidden><h2>Allies</h2>'+empty('No allied communities yet.','')+'<h2>Enemies</h2>'+empty('No enemy communities yet.','')+'</section>'+
   '<section data-community-panel="settings" hidden><h2>Community Settings</h2><div class="community-settings-list"><div><b>Community Name</b><span>'+esc(c.name)+'</span></div><div><b>Revisions</b><span>Revision history will appear here.</span></div><div><b>Manage Roles</b><span>Role management tools are not connected yet.</span></div><div><b>Members’ Roles</b><span>Member role controls are not connected yet.</span></div><div><b>Create Items</b><span>Community item creation is not connected yet.</span></div></div></section>';
  root.querySelectorAll('[data-community-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.communityTab)));
  for (const [formId,endpoint] of [['announcementForm','announcements'],['wallForm','wall']]) {
    const form=root.querySelector('#'+formId);
    if(form)form.addEventListener('submit',async event=>{event.preventDefault();const button=form.querySelector('button'),input=form.querySelector('textarea');button.disabled=true;try{await req('/api/communities/'+encodeURIComponent(id)+'/'+endpoint,{method:'POST',body:JSON.stringify({body:input.value})});await load();}catch(e){msg.textContent=e.message;button.disabled=false;}});
  }
  const verify=root.querySelector('#verifyCommunity');
  if(verify)verify.addEventListener('click',async()=>{verify.disabled=true;try{await req('/api/communities/'+encodeURIComponent(id)+'/verify',{method:'POST',body:JSON.stringify({verified:Number(c.is_verified)!==1})});await load();}catch(e){msg.textContent=e.message;verify.disabled=false;}});
  const b=root.querySelector('#joinCommunity,#leaveCommunity');
  if(b)b.addEventListener('click',async()=>{b.disabled=true;try{await req('/api/communities/'+encodeURIComponent(id)+'/'+(c.is_member?'leave':'join'),{method:'POST',body:'{}'});await load();}catch(e){msg.textContent=e.message;b.disabled=false;}});
 }catch(e){root.textContent=e.message;}
}
load();
})();