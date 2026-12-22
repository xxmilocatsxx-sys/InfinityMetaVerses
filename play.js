function formatInfBux(value) {
  let n;
  try { n = BigInt(String(value ?? '0')); } catch { return '0'; }
  if (n < 0n) return '0';
  if (n >= 10n ** 24n) {
    const digits = n.toString();
    const fraction = digits.slice(1, 3).replace(/0+$/, '');
    return digits[0] + (fraction ? '.' + fraction : '') + 'e' + (digits.length - 1);
  }
  const units = [
    [10n ** 3n, 'k'], [10n ** 6n, 'm'], [10n ** 9n, 'b'],
    [10n ** 12n, 't'], [10n ** 15n, 'qa'], [10n ** 18n, 'qi'],
    [10n ** 21n, 'sx']
  ];
  for (let i = units.length - 1; i >= 0; i--) {
    let [size, suffix] = units[i];
    if (n < size) continue;
    let precision = n / size >= 100n ? 0 : n / size >= 10n ? 1 : 2;
    let factor = 10n ** BigInt(precision);
    let rounded = (n * factor + size / 2n) / size;
    if (rounded >= 1000n * factor && i < units.length - 1) {
      [size, suffix] = units[i + 1];
      precision = n / size >= 100n ? 0 : n / size >= 10n ? 1 : 2;
      factor = 10n ** BigInt(precision);
      rounded = (n * factor + size / 2n) / size;
    }
    const whole = rounded / factor;
    const fraction = (rounded % factor).toString().padStart(precision, '0').replace(/0+$/, '');
    return whole.toString() + (fraction ? '.' + fraction : '') + suffix;
  }
  return n.toLocaleString('en-US');
}
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createAvatar, animateAvatar } from './avatar-rig.js';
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
const player=new THREE.Group();let avatarModel;
scene.add(player);
function makePlayerAvatar(rawConfig={}) {
  player.clear();
  avatarModel=createAvatar(rawConfig);
  player.add(avatarModel);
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
const keys={};let lastInputAt=0;let firstHeartbeatSent=false;const markActive=()=>{lastInputAt=Date.now();if(!firstHeartbeatSent){firstHeartbeatSent=true;sendGameHeartbeat()}};let jumping=false,vy=0,look=0,camPitch=.22,drag=false,lastX=0,lastY=0;const mobile={};
addEventListener('keydown',e=>{markActive();keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!jumping){vy=8;jumping=true}});addEventListener('keyup',e=>{markActive();keys[e.code]=false});
renderer.domElement.addEventListener('pointerdown',e=>{markActive();drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;markActive();look-=(e.clientX-lastX)*.006;camPitch=Math.max(-.05,Math.min(.7,camPitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY});
document.querySelectorAll('[data-move]').forEach(btn=>{const k=btn.dataset.move;btn.addEventListener('pointerdown',e=>{e.preventDefault();markActive();mobile[k]=true;if(k==='jump'&&!jumping){vy=8;jumping=true}});['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,()=>mobile[k]=false))});
let last=performance.now(),time=0,portalMessage=false;function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;time+=dt;
const forward=(keys.KeyW||keys.ArrowUp||mobile.forward?1:0)-(keys.KeyS||keys.ArrowDown||mobile.back?1:0);const strafe=(keys.KeyD||keys.ArrowRight||mobile.right?1:0)-(keys.KeyA||keys.ArrowLeft||mobile.left?1:0);const dir=new THREE.Vector3(strafe,0,-forward);if(dir.lengthSq()){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),look);player.position.addScaledVector(dir,7*dt);player.rotation.y=Math.atan2(dir.x,dir.z)}
vy-=19*dt;player.position.y+=vy*dt;if(player.position.y<0){player.position.y=0;vy=0;jumping=false}
player.position.x=THREE.MathUtils.clamp(player.position.x,-22,22);player.position.z=THREE.MathUtils.clamp(player.position.z,-44,12);
animateAvatar(avatarModel,time,dir.lengthSq()>0);crystal.rotation.y+=dt*.8;crystal.rotation.x=Math.sin(time)*.15;portal.rotation.z+=dt*.5;portal.scale.setScalar(1+Math.sin(time*2)*.045);
const offset=new THREE.Vector3(0,3.0,8.5).applyAxisAngle(new THREE.Vector3(0,1,0),look);camera.position.lerp(new THREE.Vector3(player.position.x+offset.x,player.position.y+offset.y,player.position.z+offset.z),.12);camera.lookAt(player.position.x,player.position.y+1.65,player.position.z-0.35);
if(player.position.distanceTo(new THREE.Vector3(2,0,-34))<4&&!portalMessage){portalMessage=true;notice.textContent='You found the Starfall Portal! More islands are coming.'}
renderer.render(scene,camera)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
requestAnimationFrame(animate);setTimeout(()=>loading.classList.add('done'),800);
// InfBux: the server credits one InfBux per 60 seconds of active gameplay.
// Activity is based on recent controls and the page being visible; the API
// independently limits heartbeat gaps and calculates the actual reward.
const walletLabel=document.getElementById('infBuxBalance');
async function sendGameHeartbeat(){
  const active=document.visibilityState==='visible' && lastInputAt>0 && Date.now()-lastInputAt<35000;
  try{
    const response=await fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/game-session',{
      method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({active})
    });
    const data=await response.json();
    if(response.ok && walletLabel) walletLabel.textContent=formatInfBux(data.balance||0);
  }catch(error){console.warn('InfBux balance could not be updated:',error)}
}
fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/wallet',{credentials:'include'})
  .then(r=>r.json()).then(data=>{if(walletLabel && /^\\d+$/.test(String(data.balance))) walletLabel.textContent=formatInfBux(data.balance)})
  .catch(error=>console.warn('InfBux balance could not be loaded:',error));
setInterval(sendGameHeartbeat,15000);
document.addEventListener('visibilitychange',sendGameHeartbeat);

