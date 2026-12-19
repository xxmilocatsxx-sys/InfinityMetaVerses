import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
(() => {
'use strict';
const canvas=document.getElementById('avatarCanvas');
const ids=['bodyStyle','skinColor','shirtColor','pantsColor','hairStyle','hairColor','accessory'];
const controls=Object.fromEntries(ids.map(id=>[id,document.getElementById(id)]));
const defaults={bodyStyle:'man',skinColor:'#f2c6a0',shirtColor:'#335fff',pantsColor:'#26364f',hairStyle:'short',hairColor:'#38251f',accessory:'none'};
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
function box(parent,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function sphere(parent,r,x,y,z,m,sx=1,sy=1,sz=1){const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;parent.add(o);return o;}
function build(){
 avatar.clear();
 const skin=mat(controls.skinColor.value),shirt=mat(controls.shirtColor.value),pants=mat(controls.pantsColor.value),hair=mat(controls.hairColor.value),shoe=mat('#263142'),eye=mat('#202b3a'),gold=mat('#f5c542',.35,.55);
 const woman=controls.bodyStyle.value==='woman';
 // Classic blocky head, torso, separate arms and legs.
 box(avatar,.82,1.02,.42,0,1.48,0,shirt);
 box(avatar,.72,.72,.68,0,2.42,0,skin);
 box(avatar,.78,.12,.72,0,2.78,0,hair);
 for(const x of [-.16,.16])box(avatar,.07,.09,.025,x,2.48,.347,eye);
 const smile=mat('#985c55');box(avatar,.16,.025,.02,0,2.28,.35,smile);
 box(avatar,.27,.92,.3,-.59,1.52,0,skin);box(avatar,.27,.92,.3,.59,1.52,0,skin);
 if(woman){box(avatar,.13,.5,.16,-.37,2.42,-.02,hair);box(avatar,.13,.5,.16,.37,2.42,-.02,hair);}
 const legW=woman?.34:.32;
 box(avatar,legW,.88,.34,-.2,.48,0,pants);box(avatar,legW,.88,.34,.2,.48,0,pants);
 box(avatar,.34,.22,.48,-.2,.12,.06,shoe);box(avatar,.34,.22,.48,.2,.12,.06,shoe);
 box(avatar,.3,.12,.025,0,1.94,.218,mat('#ffffff'));
 // Selectable original IMV hair silhouettes.
 const style=controls.hairStyle.value;
 if(style==='long'){box(avatar,.78,.18,.74,0,2.76,0,hair);box(avatar,.78,1.62,.2,0,1.91,-.31,hair);box(avatar,.16,1.62,.22,-.38,1.91,-.12,hair);box(avatar,.16,1.62,.22,.38,1.91,-.12,hair);}else if(style==='spiky'){
  for(let i=0;i<5;i++){const spike=new THREE.Mesh(new THREE.ConeGeometry(.14,.42,5),hair);spike.position.set(-.28+i*.14,2.98,(i%2)*.12-.04);spike.castShadow=true;avatar.add(spike);}
 }else if(style==='ponytail'){
  box(avatar,.78,.15,.72,0,2.77,0,hair);box(avatar,.13,.48,.15,.38,2.48,-.28,hair);sphere(avatar,.13,.4,2.23,-.3,hair,1,1.5,1);
 }else if(style==='buns'){
  box(avatar,.78,.14,.72,0,2.77,0,hair);sphere(avatar,.2,-.38,2.83,0,hair);sphere(avatar,.2,.38,2.83,0,hair);
 }else if(style==='short'){
  box(avatar,.78,.15,.72,0,2.77,0,hair);box(avatar,.12,.2,.7,-.34,2.68,.02,hair);
 }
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
function getSettings(){return Object.fromEntries(ids.map(id=>[id,controls[id].value]));}
function applySettings(data){for(const id of ids)if(data&&typeof data[id]==='string'&&controls[id].querySelector('option[value="'+CSS.escape(data[id])+'"]'))controls[id].value=data[id];build();}
async function save(){const config=getSettings();try{const base='https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/profile';const currentResponse=await fetch(base,{credentials:'include'});const current=await currentResponse.json().catch(()=>({}));if(!currentResponse.ok)throw new Error(current.error||'Sign in to save your avatar.');const profile=current.profile||{};const response=await fetch(base,{method:'PUT',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({display_name:profile.display_name||'',description:profile.description||'',avatar_color:profile.avatar_color||'#7657d9',avatar_config:config})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Could not save avatar.');localStorage.setItem(storageKey,JSON.stringify(config));status.textContent='Avatar saved to your account. Your profile will show this character.';}catch(e){status.textContent='Could not save to your account: '+e.message;}}
async function load(){try{const response=await fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/profile',{credentials:'include'});if(response.ok){const data=await response.json();if(data.profile?.avatar_config){applySettings(typeof data.profile.avatar_config==='string'?JSON.parse(data.profile.avatar_config):data.profile.avatar_config);return;}}}catch(e){}try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved)applySettings(saved);else build();}catch{build();}}
ids.forEach(id=>controls[id].addEventListener('change',()=>{build();status.textContent='Unsaved changes — select Save Avatar to keep this design.';}));
document.getElementById('saveAvatar').addEventListener('click',save);
document.getElementById('resetAvatar').addEventListener('click',()=>{applySettings(defaults);status.textContent='Avatar reset. Select Save Avatar to keep the default design.';});
let dragging=false,lastX=0;canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!dragging)return;avatar.rotation.y+=(e.clientX-lastX)*.012;lastX=e.clientX;});const stop=()=>dragging=false;canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
function resize(){const w=canvas.clientWidth||320,h=canvas.clientHeight||340;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(canvas);resize();load();
function frame(){requestAnimationFrame(frame);renderer.render(scene,camera);}frame();
})();