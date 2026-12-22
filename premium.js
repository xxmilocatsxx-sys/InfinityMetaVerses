(() => {
const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const box=document.getElementById('premiumAdmin');
const form=document.getElementById('premiumForm');
const status=document.getElementById('premiumStatus');
fetch(API+'/api/me',{credentials:'include'}).then(r=>r.json()).then(({user})=>{
 if(user && user.is_admin===1 && ['marrlow','buildercat'].includes(String(user.username||'').toLowerCase())) box.style.display='block';
}).catch(()=>{});
form.addEventListener('submit',async e=>{
 e.preventDefault();const button=form.querySelector('button');button.disabled=true;status.textContent='Applying test change…';
 try{
  const values=new FormData(form);
  const response=await fetch(API+'/api/admin/premium-test',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({public_id:Number(values.get('public_id')),is_premium:values.get('enabled')==='true'})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'Could not update Premium.');
  status.textContent=(data.is_premium?'Premium granted':'Premium revoked')+' for player #'+data.public_id+'.';
 }catch(error){status.textContent=error.message||'Something went wrong.';}
 finally{button.disabled=false;}
});
})();