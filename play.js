import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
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
function makePlayerAvatar(rawConfig={}) {
  while(player.children.length) {
    const child=player.children[player.children.length - 1];
    player.remove(child);
    child.geometry?.dispose();
  }
  let c=rawConfig||{}; if(typeof c==='string'){try{c=JSON.parse(c)}catch{c={}}}
  const pick=(k,d)=>typeof c[k]==='string'&&c[k].length<32?c[k]:d;
  const skin=mat(pick('skinColor','#f2c6a0')),shirt=mat(pick('shirtColor','#335fff')),pants=mat(pick('pantsColor','#26364f')),hair=mat(pick('hairColor','#38251f')),shoe=mat('#263142'),dark=mat('#202b3a');
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;player.add(o);return o};
  // Classic blocky Roblox proportions.
  body=box(.92,1.05,.48,0,1.43,0,shirt);
  // A clearly visible, separate block head with a forward-facing face panel.
  box(.78,.82,.72,0,2.40,0,skin);
  box(.13,.12,.045,-.19,2.47,.385,dark);
  box(.13,.12,.045,.19,2.47,.385,dark);
  box(.28,.045,.04,0,2.22,.39,mat('#985c55'));
  box(.27,.92,.3,-.61,1.52,0,skin);box(.27,.92,.3,.61,1.52,0,skin);
  box(.32,.88,.34,-.22,.48,0,pants);box(.32,.88,.34,.22,.48,0,pants);
  box(.35,.22,.48,-.22,.12,.06,shoe);box(.35,.22,.48,.22,.12,.06,shoe);
  const style=pick('hairStyle','short');
  if(style==='long'){box(.84,.16,.76,0,2.86,-.02,hair);box(.2,.3,.74,-.29,2.76,.22,hair);box(.78,1.55,.2,0,1.91,-.39,hair);box(.16,1.55,.22,-.41,1.91,-.13,hair);box(.16,1.55,.22,.41,1.91,-.13,hair);}
  else if(style==='spiky'){for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.14,.42,5),hair);p.position.set(-.28+i*.14,2.98,(i%2)*.12-.04);player.add(p)}}
  else if(style==='ponytail'){box(.78,.15,.72,0,2.77,0,hair);box(.13,.48,.15,.38,2.48,-.28,hair)}
  else if(style==='buns'){box(.78,.14,.72,0,2.77,0,hair);for(const x of [-.38,.38]){const bun=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),hair);bun.position.set(x,2.83,0);player.add(bun)}}
  else {box(.84,.16,.76,0,2.86,0,hair);box(.14,.18,.74,-.34,2.76,.03,hair)}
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
    if(profileData.player?.avatar_config) makePlayerAvatar(profileData.player.avatar_config);
  } catch(error) { console.warn('Using default game avatar because saved avatar could not be loaded:',error); }
})();
const keys={};let jumping=false,vy=0,look=0,camPitch=.22,drag=false,lastX=0,lastY=0;const mobile={};
addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!jumping){vy=8;jumping=true}});addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;look-=(e.clientX-lastX)*.006;camPitch=Math.max(-.05,Math.min(.7,camPitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY});
document.querySelectorAll('[data-move]').forEach(btn=>{const k=btn.dataset.move;btn.addEventListener('pointerdown',e=>{e.preventDefault();mobile[k]=true;if(k==='jump'&&!jumping){vy=8;jumping=true}});['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,()=>mobile[k]=false))});
let last=performance.now(),time=0,portalMessage=false;function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;time+=dt;
const forward=(keys.KeyW||keys.ArrowUp||mobile.forward?1:0)-(keys.KeyS||keys.ArrowDown||mobile.back?1:0);const strafe=(keys.KeyD||keys.ArrowRight||mobile.right?1:0)-(keys.KeyA||keys.ArrowLeft||mobile.left?1:0);const dir=new THREE.Vector3(strafe,0,-forward);if(dir.lengthSq()){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),look);player.position.addScaledVector(dir,7*dt);player.rotation.y=Math.atan2(-dir.x,-dir.z)}
vy-=19*dt;player.position.y+=vy*dt;if(player.position.y<0){player.position.y=0;vy=0;jumping=false}
player.position.x=THREE.MathUtils.clamp(player.position.x,-22,22);player.position.z=THREE.MathUtils.clamp(player.position.z,-44,12);
body.position.y=1.05+Math.sin(time*10)*(dir.lengthSq()?0.045:0);crystal.rotation.y+=dt*.8;crystal.rotation.x=Math.sin(time)*.15;portal.rotation.z+=dt*.5;portal.scale.setScalar(1+Math.sin(time*2)*.045);
const offset=new THREE.Vector3(0,3.0,8.5).applyAxisAngle(new THREE.Vector3(0,1,0),look);camera.position.lerp(new THREE.Vector3(player.position.x+offset.x,player.position.y+offset.y,player.position.z+offset.z),.12);camera.lookAt(player.position.x,player.position.y+1.65,player.position.z-0.35);
if(player.position.distanceTo(new THREE.Vector3(2,0,-34))<4&&!portalMessage){portalMessage=true;notice.textContent='You found the Starfall Portal! More islands are coming.'}
renderer.render(scene,camera)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
requestAnimationFrame(animate);setTimeout(()=>loading.classList.add('done'),800);
