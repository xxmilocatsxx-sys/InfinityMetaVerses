(() => {
const API='https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const box=document.getElementById('premiumAdmin');
const form=document.getElementById('premiumForm');
const status=document.getElementById('premiumStatus');
const trialButton=document.getElementById('claimTrial');
const trialStatus=document.getElementById('trialStatus');
fetch(API+'/api/premium-trial',{credentials:'include'}).then(r=>r.json()).then(({user,trial})=>{
 if(trial?.claimed && !trial.active){trialButton.disabled=true;trialButton.textContent='Coming Soon';trialStatus.textContent='Your one-time trial has ended. Full Premium is coming soon.';return;}
 if(trial?.active){trialButton.disabled=true;trialButton.textContent='Trial active';trialStatus.textContent='Your Premium trial is active until '+new Date(trial.expires_at*1000).toLocaleString()+'.';return;}

 if(!user){trialButton.disabled=true;trialButton.textContent='Log in to claim';trialStatus.textContent='Sign in to claim your one-time trial.';return;}
 if(Number(user.is_premium)===1){trialButton.disabled=true;trialButton.textContent='Premium active';trialStatus.textContent='Premium is already active on this account.';}

 if(user && user.is_admin===1 && ['marrlow','buildercat'].includes(String(user.username||'').toLowerCase())) box.style.display='block';
}).catch(()=>{trialButton.disabled=true;trialStatus.textContent='Could not check your account. Please refresh.';});
trialButton.addEventListener('click',async()=>{
 trialButton.disabled=true;trialStatus.textContent='Claiming your free 7-day trial…';
 try{const response=await fetch(API+'/api/premium-trial/claim',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:'{}'});const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'Could not claim trial.');
 trialButton.textContent='Trial claimed';trialStatus.textContent='Premium is active for 7 days. InfBux reward: 0.';
 }catch(error){trialButton.textContent='Coming Soon';trialStatus.textContent=error.message+' The trial cannot be claimed again.';}
});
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