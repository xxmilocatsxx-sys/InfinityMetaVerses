(() => {
  'use strict';
  const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const byId=id=>document.getElementById(id);
  const form=byId('profileForm');
  const status=byId('accountStatus');
  const avatar=byId('accountAvatar');
  let username='';
  async function request(path,options={}) {
    const response=await fetch(API+path,{credentials:'include',...options});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.error||'Something went wrong.');
    return data;
  }
  function paintAvatar() {
    avatar.style.background=/^#[0-9a-f]{6}$/i.test(byId('avatarColor').value)?byId('avatarColor').value:'#7657d9';
    avatar.textContent=(byId('displayName').value.trim()||username||'?').slice(0,1).toUpperCase();
  }
  async function init() {
    try {
      const me=await request('/api/me');
      if(!me.user){location.href='login.html';return;}
      username=me.user.username;
      byId('accountUsername').textContent='@'+username;
      const data=await request('/api/profile');
      const profile=data.profile||{};
      byId('displayName').value=profile.display_name||'';
      byId('description').value=profile.description||'';
      byId('avatarColor').value=profile.avatar_color||'#7657d9';
      paintAvatar();
    } catch(error) {
      status.textContent=error.message;
    }
  }
  byId('displayName').addEventListener('input',paintAvatar);
  byId('avatarColor').addEventListener('input',paintAvatar);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=form.querySelector('button[type="submit"]');
    button.disabled=true;status.textContent='Saving...';
    try {
      await request('/api/profile',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        display_name:byId('displayName').value.trim(),
        description:byId('description').value.trim(),
        avatar_color:byId('avatarColor').value
      })});
      status.textContent='Profile saved!';
      paintAvatar();
    } catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  });
  byId('logoutButton').addEventListener('click',async()=>{
    try{await request('/api/logout',{method:'POST'});location.href='index.html';}
    catch(error){status.textContent=error.message;}
  });
  init();
})();