import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { RoundedBoxGeometry } from 'https://esm.sh/three@0.160.0/examples/jsm/geometries/RoundedBoxGeometry.js';
(() => {
'use strict';
const canvas=document.getElementById('avatarCanvas');
const ids=['bodyStyle','skinColor','shirtColor','pantsColor','clothingStyle','pantsStyle','hairStyle','hairColor','accessory'];
const controls=Object.fromEntries(ids.map(id=>[id,document.getElementById(id)]));
const defaults={bodyStyle:'man',skinColor:'#f2c6a0',shirtColor:'#335fff',pantsColor:'#26364f',clothingStyle:'classic',pantsStyle:'classic',hairStyle:'short',hairColor:'#38251f',accessory:'none'};
let bodyDetail='classic';
const storageKey='imv-avatar-v1';
const status=document.getElementById('avatarStatus');
const scene=new THREE.Scene();scene.background=new THREE.Color(0xeaf4ff);
const camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(4,3.1,7);camera.lookAt(0,1.35,0);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xffffff,0x9aa9bf,2.1));
const key=new THREE.DirectionalLight(0xffffff,2.3);key.position.set(-3,7,5);key.castShadow=true;scene.add(key);
const fill=new THREE.DirectionalLight(0xb8d9ff,.8);fill.position.set(4,3,-4);scene.add(fill);
const floor=new THREE.Mesh(new THREE.CircleGeometry(3.2,64),new THREE.MeshStandardMaterial({color:0xd7e4f2,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
const avatar=new THREE.Group();scene.add(avatar);
function mat(color,roughness=.82,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(parent,w,h,d,x,y,z,m){const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(.055,w*.12,h*.12,d*.12)),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function sphere(parent,r,x,y,z,m,sx=1,sy=1,sz=1){const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;parent.add(o);return o;}
function addDetailedHair(parent,style,hair,boxFn,sphereFn){
 const b=(w,h,d,x,y,z)=>boxFn(w,h,d,x,y,z,hair);
 const s=(r,x,y,z,sx=1,sy=1,sz=1)=>sphereFn(r,x,y,z,hair,sx,sy,sz);
 if(style==='none')return;
 if(style==='catgirl-long'){
  // Long back layers, face-framing locks, soft fringe and upright cat ears.
  b(.84,.2,.78,0,2.78,-.01);
  b(.78,1.55,.24,0,1.98,-.36);
  for(const x of [-.34,0,.34]){
   b(.16,1.72,.24,x,1.82,-.2);
   b(.13,.42,.25,x*1.05,.92,-.18);
  }
  b(.8,.25,.25,0,2.62,.27);
  b(.24,.34,.22,-.22,2.52,.34);
  b(.24,.28,.22,.2,2.56,.34);
  for(const x of [-.29,.29]){
   const ear=new THREE.Mesh(new THREE.ConeGeometry(.19,.55,4),hair);
   ear.position.set(x,3.08,-.015);ear.rotation.z=x<0?.22:-.22;ear.castShadow=true;parent.add(ear);
   const innerMat=hair.clone();if(innerMat.color)innerMat.color.set('#f3a2b8');
   const inner=new THREE.Mesh(new THREE.ConeGeometry(.095,.31,4),innerMat);
   inner.position.set(x,3.08,.105);inner.rotation.z=x<0?.22:-.22;parent.add(inner);
  }
 }else if(style==='long'||style==='layered'){
  b(.82,.2,.76,0,2.78,0);b(.78,1.35,.22,0,2.03,-.34);
  for(const x of [-.34,0,.34]){b(.16,1.55,.23,x,1.92,-.19);b(.13,.62,.25,x*1.08,1.35,-.17);}
  b(.78,.24,.24,0,2.61,.27);b(.2,.34,.2,-.3,2.53,.32);b(.2,.28,.2,.28,2.55,.32);
 }else if(style==='bob'){
  b(.82,.2,.76,0,2.78,0);b(.8,.72,.23,0,2.35,-.31);
  for(const x of [-.38,.38]){b(.18,.72,.28,x,2.22,-.12);b(.2,.2,.3,x,1.86,-.12);}b(.78,.2,.24,0,2.62,.25);
 }else if(style==='curly'){
  b(.82,.2,.76,0,2.76,0);for(let row=0;row<3;row++)for(let i=0;i<7;i++){const x=-.42+i*.14,z=row===0?.27:((i%2)*.16-.12);s(.12,x,2.69+row*.16,z,1,1,.9);}for(let x=-.4;x<=.4;x+=.2)s(.12,x,2.9,-.12);
 }else if(style==='braids'){
  b(.82,.2,.76,0,2.78,0);b(.78,.25,.24,0,2.63,.25);
  for(const x of [-.4,.4]){for(let i=0;i<5;i++)s(.105,x+(i%2)*.035,2.35-i*.25,-.08,1,1.25,1);s(.1,x,1.12,-.08,1,.8,1);}
 }else if(style==='ponytail'){
  b(.82,.2,.76,0,2.78,0);b(.78,.18,.28,0,2.64,.23);s(.16,.36,2.5,-.3);
  for(let i=0;i<5;i++)s(.12,.38+i*.025,2.28-i*.22,-.42-i*.025,1,1.35,1);b(.18,.28,.2,-.35,2.48,.28);
 }else if(style==='buns'){
  b(.82,.2,.76,0,2.78,0);b(.78,.18,.25,0,2.64,.24);for(const x of [-.48,.48]){s(.2,x,2.85,-.02,1.2,1,1);s(.14,x,2.85,.1);}
 }else if(style==='spiky'){
  b(.78,.16,.7,0,2.76,0);for(let i=0;i<7;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.13,.42+(i%2)*.12,6),hair);p.position.set(-.36+i*.12,2.98,(i%3)*.1-.08);p.castShadow=true;parent.add(p);}
 }else{
  b(.82,.2,.76,0,2.78,0);b(.78,.18,.25,0,2.64,.24);b(.16,.32,.3,-.34,2.5,.18);
 }
}

function addClothingDetails(parent,shirtStyle,pantsStyle,shirtColor,pantsColor,boxFn,materialFn){
 const shirt=materialFn(shirtColor),pants=materialFn(pantsColor),trim=materialFn('#dce5f2'),dark=materialFn('#263142'),accent=materialFn('#e34c4c'),denim=materialFn('#7795bd');
 const b=(w,h,d,x,y,z,m)=>boxFn(w,h,d,x,y,z,m);
 // Full-size garment layers cover the torso and both arms; details are added on top.
 if(shirtStyle!=='classic'){
  b(.86,.98,.47,0,1.53,0,shirt);
  b(.34,.94,.38,-.61,1.52,0,shirt);b(.34,.94,.38,.61,1.52,0,shirt);
 }
 if(shirtStyle==='hoodie'){
  b(.5,.42,.22,0,2.02,-.25,shirt);
  b(.44,.2,.035,0,1.3,.25,dark);
  b(.035,.56,.025,0,1.56,.254,trim);
  b(.16,.16,.025,-.22,1.34,.25,trim);b(.16,.16,.025,.22,1.34,.25,trim);
 }else if(shirtStyle==='jacket'){
  b(.28,.9,.035,-.25,1.54,.252,trim);b(.28,.9,.035,.25,1.54,.252,trim);
  b(.055,.9,.045,0,1.54,.275,dark);
  for(const y of [1.28,1.5,1.72,1.9])b(.035,.035,.025,.08,y,.3,trim);
 }else if(shirtStyle==='suit'){
  b(.27,.86,.04,-.25,1.55,.255,trim);b(.27,.86,.04,.25,1.55,.255,trim);
  b(.09,.55,.055,0,1.58,.29,accent);
  b(.13,.16,.05,-.2,1.94,.28,trim);b(.13,.16,.05,.2,1.94,.28,trim);
 }else if(shirtStyle==='striped'){
  for(const y of [1.2,1.4,1.6,1.8])b(.86,.065,.025,0,y,.25,trim);
  for(const x of [-.61,.61])for(const y of [1.3,1.6,1.85])b(.35,.055,.025,x,y,.205,trim);
 }else if(shirtStyle==='graphic'){
  b(.3,.3,.035,0,1.62,.26,trim);b(.12,.12,.045,0,1.62,.285,accent);
 }
 // Pants styles now cover the full leg pieces instead of adding tiny floating patches.
 if(pantsStyle==='jeans'){
  for(const x of [-.2,.2]){b(.34,.9,.36,x,.49,0,denim);b(.035,.82,.025,x,.49,.195,dark);}
 }else if(pantsStyle==='cargo'){
  for(const x of [-.2,.2]){b(.34,.9,.36,x,.49,0,pants);b(.16,.24,.055,x*1.9,.58,.21,materialFn('#66764c'));}
 }else if(pantsStyle==='shorts'){
  // Matching-color shorts over matching fishnet tights.
  const netColor=new THREE.Color(pantsColor).multiplyScalar(.48);
  const fishnet=materialFn('#'+netColor.getHexString());
  for(const x of [-.2,.2]){
   b(.34,.48,.36,x,.27,0,pants);
   b(.34,.42,.37,x,.7,0,pants);
   for(let y=.10;y<=.43;y+=.105){
    for(let dx=-.105;dx<=.105;dx+=.105){
     const left=b(.014,.15,.016,x+dx,y,.191,fishnet);left.rotation.z=-.62;
     const right=b(.014,.15,.016,x+dx,y,.192,fishnet);right.rotation.z=.62;
    }
   }
  }
  b(.025,.42,.025,0,.7,.2,trim);
 }else if(pantsStyle==='tights'){
  // Smooth, opaque, full-length tights in the selected pants color.
  const waistbandColor=new THREE.Color(pantsColor).multiplyScalar(.78);
  const waistband=materialFn('#'+waistbandColor.getHexString());
  b(.68,.09,.39,0,.91,0,waistband);
 }
}
function build(){
 avatar.clear();
 const skin=mat(controls.skinColor.value),shirt=mat(controls.shirtColor.value),pants=mat(controls.pantsColor.value),hair=mat(controls.hairColor.value),shoe=mat('#263142'),eye=mat('#202b3a'),gold=mat('#f5c542',.35,.55);
 const woman=controls.bodyStyle.value==='woman';
 const shirtStyle=controls.clothingStyle.value,pantsStyle=controls.pantsStyle.value;
 // Classic Roblox proportions, with an optional purchased articulated body.
 box(avatar,.82,.92,.42,0,1.53,0,shirt);
 box(avatar,.72,.72,.68,0,2.42,0,skin);
 box(avatar,.78,.12,.72,0,2.78,0,hair);
 for(const x of [-.16,.16])box(avatar,.07,.09,.025,x,2.48,.347,eye);
 const smile=mat('#985c55');box(avatar,.16,.025,.02,0,2.28,.35,smile);
 const legW=woman?.34:.32;
 if(bodyDetail==='detailed'){
   box(avatar,.88,.48,.44,0,1.72,0,shirt);
   box(avatar,.72,.32,.4,0,1.34,0,shirt);
   for(const side of [-1,1]){
     box(avatar,.29,.48,.32,side*.59,1.78,0,shirt);
     box(avatar,.25,.43,.3,side*.59,1.32,0,skin);
     box(avatar,.27,.2,.29,side*.59,1.02,.01,skin);
     box(avatar,legW,.43,.36,side*.2,.7,0,pantsStyle==='shorts'?skin:pants);
     box(avatar,legW,.43,.35,side*.2,.27,0,pantsStyle==='shorts'?skin:pants);
     box(avatar,.36,.2,.5,side*.2,.08,.07,shoe);
   }
   box(avatar,.22,.16,.44,0,1.10,0,pants);
   box(avatar,.12,.12,.025,0,1.94,.23,mat('#ffffff'));
 }else{
   box(avatar,.27,.92,.3,-.59,1.52,0,skin);box(avatar,.27,.92,.3,.59,1.52,0,skin);
   sphere(avatar,.14,-.43,2.4,0,skin);sphere(avatar,.14,.43,2.4,0,skin);box(avatar,.16,.1,.12,0,2.38,.37,skin);
   box(avatar,legW,.88,.34,-.2,.48,0,pantsStyle==='shorts'?skin:pants);box(avatar,legW,.88,.34,.2,.48,0,pantsStyle==='shorts'?skin:pants);
   box(avatar,.34,.22,.48,-.2,.12,.06,shoe);box(avatar,.34,.22,.48,.2,.12,.06,shoe);
   box(avatar,.3,.12,.025,0,1.94,.218,mat('#ffffff'));
 }
 addClothingDetails(avatar,shirtStyle,pantsStyle,controls.shirtColor.value,controls.pantsColor.value,(w,h,d,x,y,z,m)=>box(avatar,w,h,d,x,y,z,m),color=>mat(color));
 // Detailed layered hair, including curls, braids and long back layers.
 addDetailedHair(avatar,controls.hairStyle.value,hair,(w,h,d,x,y,z,m)=>box(avatar,w,h,d,x,y,z,m),(r,x,y,z,m,sx=1,sy=1,sz=1)=>sphere(avatar,r,x,y,z,m,sx,sy,sz));
 // Optional headwear/accessories.
 const accessory=controls.accessory.value;
 if(accessory==='cap'){
  box(avatar,.84,.14,.8,0,2.9,-.02,mat('#e34c4c'));box(avatar,.72,.06,.42,0,2.82,.34,mat('#e34c4c'));
 }else if(accessory==='crown'){
  const crownMat=gold;box(avatar,.76,.13,.64,0,2.88,0,crownMat);
  for(let i=0;i<5;i++){const point=new THREE.Mesh(new THREE.ConeGeometry(.09,.25,4),crownMat);point.position.set(-.3+i*.15,3.07,0);avatar.add(point);}
 }else if(accessory==='headphones'){
  const band=new THREE.Mesh(new THREE.TorusGeometry(.43,.055,8,24,Math.PI),mat('#303847'));band.position.set(0,2.55,0);band.rotation.z=Math.PI;avatar.add(band);
  box(avatar,.16,.35,.16,-.43,2.48,0,mat('#303847'));box(avatar,.16,.35,.16,.43,2.48,0,mat('#303847'));
 }
}
function getSettings(){return {...Object.fromEntries(ids.map(id=>[id,controls[id].value])),bodyDetail};}
function applySettings(data){for(const id of ids)if(data&&typeof data[id]==='string'&&controls[id].querySelector('option[value="'+CSS.escape(data[id])+'"]'))controls[id].value=data[id];bodyDetail=data?.bodyDetail==='detailed'?'detailed':'classic';build();}
async function save(){const config=getSettings();try{const base='https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/profile';const currentResponse=await fetch(base,{credentials:'include'});const current=await currentResponse.json().catch(()=>({}));if(!currentResponse.ok)throw new Error(current.error||'Sign in to save your avatar.');const profile=current.profile||{};const response=await fetch(base,{method:'PUT',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({display_name:profile.display_name||'',description:profile.description||'',avatar_color:profile.avatar_color||'#7657d9',avatar_config:config})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Could not save avatar.');localStorage.setItem(storageKey,JSON.stringify(config));status.textContent='Avatar saved to your account. Your profile will show this character.';}catch(e){status.textContent='Could not save to your account: '+e.message;}}
async function load(){try{const response=await fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/profile',{credentials:'include'});if(response.ok){const data=await response.json();if(data.profile?.avatar_config){applySettings(typeof data.profile.avatar_config==='string'?JSON.parse(data.profile.avatar_config):data.profile.avatar_config);return;}}}catch(e){}try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved)applySettings(saved);else build();}catch{build();}}
async function loadBodyUpgrade(){
 const button=document.getElementById('unlockDetailedBody'),label=document.getElementById('bodyUpgradeStatus');
 try{const r=await fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/avatar/body',{credentials:'include'});const d=await r.json();if(!r.ok)throw new Error(d.error||'Sign in to view body upgrades.');
 if(d.unlocked){bodyDetail='detailed';build();button.disabled=true;button.textContent=d.admin_free?'Administrator access':'Detailed body owned';label.textContent=d.admin_free?'Free for administrators.':'Unlocked for this account.';}
 else{label.textContent='250 IMV Coins · Balance: '+d.balance;button.textContent='Unlock for 250 IMV Coins';}
 }catch(e){label.textContent=e.message;button.textContent='Sign in to unlock';}
}
document.getElementById('unlockDetailedBody').addEventListener('click',async()=>{
 const button=document.getElementById('unlockDetailedBody'),label=document.getElementById('bodyUpgradeStatus');button.disabled=true;label.textContent='Processing secure unlock…';
 try{const r=await fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/avatar/body/unlock',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:'{}'});const d=await r.json();if(!r.ok)throw new Error(d.error||'Could not unlock the detailed body.');
 bodyDetail='detailed';build();label.textContent=d.admin_free?'Administrator access — free.':'Unlocked! Remaining balance: '+d.balance+' IMV Coins.';button.textContent=d.admin_free?'Administrator access':'Detailed body owned';await save();
 }catch(e){label.textContent=e.message;button.disabled=false;}
});
ids.forEach(id=>controls[id].addEventListener('change',()=>{build();status.textContent='Unsaved changes — select Save Avatar to keep this design.';}));
document.getElementById('saveAvatar').addEventListener('click',save);
document.getElementById('resetAvatar').addEventListener('click',()=>{applySettings(defaults);status.textContent='Avatar reset. Select Save Avatar to keep the default design.';});
let dragging=false,lastX=0;canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!dragging)return;avatar.rotation.y+=(e.clientX-lastX)*.012;lastX=e.clientX;});const stop=()=>dragging=false;canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
function resize(){const w=canvas.clientWidth||320,h=canvas.clientHeight||340;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(canvas);resize();load().then(loadBodyUpgrade);
function frame(){requestAnimationFrame(frame);renderer.render(scene,camera);}frame();
})();