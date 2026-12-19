import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { RoundedBoxGeometry } from 'https://esm.sh/three@0.160.0/examples/jsm/geometries/RoundedBoxGeometry.js';
const root=document.getElementById('game'),loading=document.getElementById('loading'),notice=document.getElementById('notice');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x91c8ed);scene.fog=new THREE.Fog(0x91c8ed,35,105);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,250);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdaf3ff,0x53617c,2));
const sun=new THREE.DirectionalLight(0xfff1d5,2.2);sun.position.set(-15,28,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
const mat=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
const grass=mat(0x58b982),side=mat(0x596d83),stone=mat(0x8296a8),white=mat(0xf4f5ff),gold=mat(0xffd36e),portalMat=new THREE.MeshStandardMaterial({color:0x68eaff,emissive:0x1a9ed8,emissiveIntensity:2,roughness:.25});
function island(x,z,s=1,y=0){const g=new THREE.Group();g.position.set(x,y,z);const top=new THREE.Mesh(new THREE.CylinderGeometry(5*s,3.5*s,1.1*s,7),grass);top.position.y=0;top.castShadow=true;top.receiveShadow=true;g.add(top);const rock=new THREE.Mesh(new THREE.ConeGeometry(3.7*s,5*s,7),side);rock.position.y=-2.65*s;rock.rotation.y=.2;rock.castShadow=true;g.add(rock);for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.DodecahedronGeometry(.5*s,0),stone);b.position.set((Math.random()-.5)*5*s,-1.1*s-Math.random()*2*s,(Math.random()-.5)*5*s);g.add(b)}scene.add(g);return g}
island(0,0,1.5,0);island(-13,-10,.75,2);island(13,-18,.9,4);island(2,-34,1.05,6);island(-17,-39,.8,3);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(250,250),mat(0x8bc4e8));floor.rotation.x=-Math.PI/2;floor.position.y=-12;scene.add(floor);
for(let i=0;i<45;i++){const cloud=new THREE.Group();const x=(Math.random()-.5)*110,z=-10-Math.random()*85,y=9+Math.random()*17;for(let j=0;j<4;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(1.2+Math.random()*1.2,12,10),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.75,roughness:1}));puff.position.set(j*1.4,Math.random()*.6,Math.random());cloud.add(puff)}cloud.position.set(x,y,z);scene.add(cloud)}
// Trees and crystal landmarks
function tree(x,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,1.7,7),mat(0x80583c));trunk.position.set(x,1,z);scene.add(trunk);const crown=new THREE.Mesh(new THREE.ConeGeometry(1.15,2.5,7),mat(0x267d67));crown.position.set(x,2.9,z);scene.add(crown)}
tree(-4,2);tree(4,-3);tree(-15,-10);tree(12,-19);
// Floating stepping-stone trail links the home island to the distant portal.
const trailMat=mat(0x8296a8);for(let i=0;i<12;i++){const step=new THREE.Mesh(new THREE.BoxGeometry(2.7,.32,2.1),trailMat);step.position.set(Math.sin(i*.8)*.8,-.48,-7-i*2.15);step.rotation.y=Math.sin(i)*.12;step.castShadow=true;scene.add(step)}
const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(1.15),new THREE.MeshStandardMaterial({color:0x77eaff,emissive:0x1989b9,emissiveIntensity:1.5,metalness:.2,roughness:.2}));crystal.position.set(13,6,-18);scene.add(crystal);
const portal=new THREE.Mesh(new THREE.TorusGeometry(1.7,.18,12,48),portalMat);portal.position.set(2,2,-34);scene.add(portal);const portalCore=new THREE.Mesh(new THREE.CircleGeometry(1.48,40),new THREE.MeshBasicMaterial({color:0x4bcbef,transparent:true,opacity:.22,side:THREE.DoubleSide}));portalCore.position.set(2,2,-34);scene.add(portalCore);
// Roblox-style player character, built from the signed-in player's saved avatar.
const player=new THREE.Group();let body;
scene.add(player);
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
function makePlayerAvatar(rawConfig={}) {
  while(player.children.length) {
    const child=player.children[player.children.length - 1];
    player.remove(child);
    child.geometry?.dispose();
  }
  let c=rawConfig||{}; if(typeof c==='string'){try{c=JSON.parse(c)}catch{c={}}}
  const pick=(k,d)=>typeof c[k]==='string'&&c[k].length<32?c[k]:d;
  const skin=mat(pick('skinColor','#f2c6a0')),shirt=mat(pick('shirtColor','#335fff')),pants=mat(pick('pantsColor','#26364f')),shirtStyle=pick('clothingStyle','classic'),pantsStyle=pick('pantsStyle','classic'),hair=mat(pick('hairColor','#38251f')),shoe=mat('#263142'),dark=mat('#202b3a');
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(.055,w*.12,h*.12,d*.12)),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;player.add(o);return o};
  // Classic Roblox proportions with the same purchased detailed-body option as the editor.
  body=box(.92,.92,.48,0,1.50,0,shirt);
  box(.78,.82,.72,0,2.40,0,skin);
  box(.13,.12,.045,-.19,2.47,.385,dark);box(.13,.12,.045,.19,2.47,.385,dark);box(.28,.045,.04,0,2.22,.39,mat('#985c55'));
  if(pick('bodyDetail','classic')==='detailed'){
    box(.88,.48,.44,0,1.72,0,shirt);box(.72,.32,.4,0,1.34,0,shirt);
    for(const side of [-1,1]){box(.29,.48,.32,side*.61,1.78,0,shirt);box(.25,.43,.3,side*.61,1.32,0,skin);box(.27,.2,.29,side*.61,1.02,.01,skin);box(.32,.43,.36,side*.22,.7,0,pantsStyle==='shorts'?skin:pants);box(.32,.43,.35,side*.22,.27,0,pantsStyle==='shorts'?skin:pants);box(.36,.2,.5,side*.22,.08,.07,shoe);}
    box(.22,.16,.44,0,1.10,0,pants);
  }else{
    box(.27,.92,.3,-.61,1.52,0,skin);box(.27,.92,.3,.61,1.52,0,skin);
    box(.32,.88,.34,-.22,.48,0,pantsStyle==='shorts'?skin:pants);box(.32,.88,.34,.22,.48,0,pantsStyle==='shorts'?skin:pants);box(.35,.22,.48,-.22,.12,.06,shoe);box(.35,.22,.48,.22,.12,.06,shoe);
  }
  addClothingDetails(player,shirtStyle,pantsStyle,pick('shirtColor','#335fff'),pick('pantsColor','#26364f'),box,color=>mat(color));
  const style=pick('hairStyle','short');
  addDetailedHair(player,style,hair,box,(r,x,y,z,m,sx=1,sy=1,sz=1)=>sphere(player,r,x,y,z,m,sx,sy,sz));
  const accessory=pick('accessory','none');
  if(accessory==='cap'){box(.84,.14,.8,0,2.9,-.02,mat('#e34c4c'));box(.72,.06,.42,0,2.82,.34,mat('#e34c4c'))}
  else if(accessory==='crown'){const gold=mat('#f5c542');box(.76,.13,.64,0,2.88,0,gold);for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.09,.25,4),gold);p.position.set(-.3+i*.15,3.07,0);player.add(p)}}
  else if(accessory==='headphones'){const band=new THREE.Mesh(new THREE.TorusGeometry(.43,.055,8,24,Math.PI),dark);band.position.set(0,2.55,0);band.rotation.z=Math.PI;player.add(band);box(.16,.35,.16,-.43,2.48,0,dark);box(.16,.35,.16,.43,2.48,0,dark)}
  player.position.set(0,0,0);
}
makePlayerAvatar();
(async()=>{
  try {
    const meResponse=await fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/me',{credentials:'include'});
    const meData=await meResponse.json();
    const me=meData.user;
    if(!me?.public_id) return;
    const profileResponse=await fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/users/'+encodeURIComponent(me.public_id)+'/profile',{credentials:'include'});
    if(!profileResponse.ok) throw new Error('Could not load your saved avatar.');
    const profileData=await profileResponse.json();
    if(profileData.player?.avatar_config) { const saved=typeof profileData.player.avatar_config==='string'?JSON.parse(profileData.player.avatar_config):profileData.player.avatar_config; makePlayerAvatar(String(me.username||'').toLowerCase()==='chatgpt'?{...saved,bodyStyle:'woman',hairStyle:'catgirl-long',hairColor:'#7b4bc4',shirtColor:'#9b72df',pantsColor:'#7b4bc4',pantsStyle:'shorts'}:saved); }
  } catch(error) { console.warn('Using default game avatar because saved avatar could not be loaded:',error); }
})();
const keys={};let jumping=false,vy=0,look=0,camPitch=.22,drag=false,lastX=0,lastY=0;const mobile={};
addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!jumping){vy=8;jumping=true}});addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;look-=(e.clientX-lastX)*.006;camPitch=Math.max(-.05,Math.min(.7,camPitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY});
document.querySelectorAll('[data-move]').forEach(btn=>{const k=btn.dataset.move;btn.addEventListener('pointerdown',e=>{e.preventDefault();mobile[k]=true;if(k==='jump'&&!jumping){vy=8;jumping=true}});['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,()=>mobile[k]=false))});
let last=performance.now(),time=0,portalMessage=false;function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;time+=dt;
const forward=(keys.KeyW||keys.ArrowUp||mobile.forward?1:0)-(keys.KeyS||keys.ArrowDown||mobile.back?1:0);const strafe=(keys.KeyD||keys.ArrowRight||mobile.right?1:0)-(keys.KeyA||keys.ArrowLeft||mobile.left?1:0);const dir=new THREE.Vector3(strafe,0,-forward);if(dir.lengthSq()){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),look);player.position.addScaledVector(dir,7*dt);player.rotation.y=Math.atan2(dir.x,dir.z)}
vy-=19*dt;player.position.y+=vy*dt;if(player.position.y<0){player.position.y=0;vy=0;jumping=false}
player.position.x=THREE.MathUtils.clamp(player.position.x,-22,22);player.position.z=THREE.MathUtils.clamp(player.position.z,-44,12);
body.position.y=1.05+Math.sin(time*10)*(dir.lengthSq()?0.045:0);crystal.rotation.y+=dt*.8;crystal.rotation.x=Math.sin(time)*.15;portal.rotation.z+=dt*.5;portal.scale.setScalar(1+Math.sin(time*2)*.045);
const offset=new THREE.Vector3(0,3.0,8.5).applyAxisAngle(new THREE.Vector3(0,1,0),look);camera.position.lerp(new THREE.Vector3(player.position.x+offset.x,player.position.y+offset.y,player.position.z+offset.z),.12);camera.lookAt(player.position.x,player.position.y+1.65,player.position.z-0.35);
if(player.position.distanceTo(new THREE.Vector3(2,0,-34))<4&&!portalMessage){portalMessage=true;notice.textContent='You found the Starfall Portal! More islands are coming.'}
renderer.render(scene,camera)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
requestAnimationFrame(animate);setTimeout(()=>loading.classList.add('done'),800);
