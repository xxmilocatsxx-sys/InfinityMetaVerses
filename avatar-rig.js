import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js';

const DEFAULTS = {
  skinColor:'#f2c6a0', shirtColor:'#335fff', pantsColor:'#26364f',
  hairColor:'#38251f', hairStyle:'short', clothingStyle:'classic',
  pantsStyle:'classic', accessory:'none', bodyDetail:'classic', faceIndex:0
};
const validColor = (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d;
export function normalizeAvatar(input={}) {
  let raw=input;
  if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch{raw={}}}
  if(!raw || typeof raw!=='object' || Array.isArray(raw)) raw={};
  const c={...DEFAULTS,...raw};
  for(const k of ['skinColor','shirtColor','pantsColor','hairColor']) c[k]=validColor(c[k],DEFAULTS[k]);
  const allowed={
    hairStyle:['none','short','long','layered','bob','curly','braids','ponytail','buns','spiky','catgirl-long'],
    clothingStyle:['classic','hoodie','jacket','suit','striped','graphic'],
    pantsStyle:['classic','jeans','cargo','shorts','tights'],
    accessory:['none','cap','crown','headphones'], bodyDetail:['classic','detailed']
  };
  for(const [k,values] of Object.entries(allowed)) if(!values.includes(c[k])) c[k]=DEFAULTS[k];
  c.faceIndex=Number.isInteger(c.faceIndex)&&c.faceIndex>=0&&c.faceIndex<382?c.faceIndex:0;
  return c;
}
const faceAtlasTexture=new THREE.TextureLoader().load('assets/faces-atlas.webp');
faceAtlasTexture.colorSpace=THREE.SRGBColorSpace;
faceAtlasTexture.magFilter=THREE.LinearFilter;
faceAtlasTexture.minFilter=THREE.LinearMipmapLinearFilter;
export function createAvatar(input={}) {
  const c=normalizeAvatar(input), root=new THREE.Group();
  const material=(color,roughness=.86)=>new THREE.MeshStandardMaterial({color,roughness});
  const skin=material(c.skinColor), shirt=material(c.shirtColor), pants=material(c.pantsColor), hair=material(c.hairColor), dark=material('#202b3a'), shoe=material('#263142');
  const box=(parent,w,h,d,x,y,z,m,round=0)=>{
    const geo=round ? new THREE.BoxGeometry(w,h,d) : new THREE.BoxGeometry(w,h,d);
    const mesh=new THREE.Mesh(geo,m); mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  };
  // Classic R6 silhouette: rectangular head, torso, two arms and two legs.
  const torso=new THREE.Group(); torso.position.y=1.95; root.add(torso);
  box(torso,.92,.96,.46,0,-.43,0,shirt);
  const head=new THREE.Group(); head.position.set(0,.18,0); torso.add(head);
  box(head,.82,.82,.72,0,.60,0,skin);
  // Face is on the front (+Z), centered and aligned for every view.
  box(head,.105,.12,.025,-.19,.64,.374,dark);
  box(head,.105,.12,.025,.19,.64,.374,dark);
  // Classic face texture selected in the face picker (16 × 24 atlas).
  const faceTile=new THREE.Mesh(
    new THREE.PlaneGeometry(.62,.62),
    new THREE.MeshBasicMaterial({map:faceAtlasTexture,transparent:true,side:THREE.DoubleSide})
  );
  const faceCol=c.faceIndex%16, faceRow=Math.floor(c.faceIndex/16);
  const faceMap=faceAtlasTexture.clone();
  faceMap.needsUpdate=true;
  faceMap.repeat.set(1/16,1/24);
  faceMap.offset.set(faceCol/16,1-(faceRow+1)/24);
  faceTile.material.map=faceMap;
  faceTile.position.set(0,.60,.373);
  head.add(faceTile);
  const arms=[], legs=[];
  for(const side of [-1,1]){
    const arm=new THREE.Group(); arm.position.set(side*.62,-.08,0); torso.add(arm); arms.push(arm);
    box(arm,.28,.92,.34,0,-.43,0,skin);
    const leg=new THREE.Group(); leg.position.set(side*.23,1.04,0); root.add(leg); legs.push(leg);
    box(leg,.36,.94,.38,0,-.46,0,c.pantsStyle==='shorts'?skin:pants);
    box(leg,.38,.20,.50,0,-.99,.055,shoe);
  }
  // Layered clothing is kept within the block silhouette.
  if(c.clothingStyle!=='classic'){
    box(torso,.94,.98,.48,0,-.43,0,shirt);
    for(const arm of arms) box(arm,.30,.94,.36,0,-.43,0,shirt);
  }
  if(c.clothingStyle==='hoodie'){
    box(torso,.48,.36,.04,0,-.10,.245,shirt);
    box(torso,.42,.045,.025,0,-.82,.25,dark);
  } else if(c.clothingStyle==='jacket' || c.clothingStyle==='suit'){
    box(torso,.035,.82,.035,0,-.43,.25,dark);
    for(const x of [-.23,.23]) box(torso,.22,.82,.025,x,-.43,.25,material('#e1e8f2'));
    if(c.clothingStyle==='suit') box(torso,.10,.54,.035,0,-.43,.28,material('#d84c59'));
  } else if(c.clothingStyle==='striped'){
    for(const y of [-.12,-.34,-.56,-.78]) box(torso,.94,.045,.025,0,y,.245,material('#f0f3fa'));
  } else if(c.clothingStyle==='graphic'){
    box(torso,.26,.24,.025,0,-.40,.25,material('#f4f5ff'));
  }
  if(c.pantsStyle==='jeans'){
    for(const leg of legs) box(leg,.37,.94,.395,0,-.46,.005,material('#7795bd'));
  } else if(c.pantsStyle==='cargo'){
    for(const leg of legs) box(leg,.37,.94,.395,0,-.46,.005,material('#66764c'));
  } else if(c.pantsStyle==='shorts'){
    for(const leg of legs) box(leg,.37,.48,.395,0,-.20,.005,pants);
  } else if(c.pantsStyle==='tights'){
    for(const leg of legs) box(leg,.37,.94,.395,0,-.46,.005,pants);
  }
  // Hair styles use block-compatible pieces and sit on the head, not the shoulders.
  const hb=(w,h,d,x,y,z)=>box(head,w,h,d,x,y,z,hair);
  if(c.hairStyle!=='none'){
    hb(.88,.20,.78,0,1.04,0);
    if(c.hairStyle==='long'||c.hairStyle==='layered'||c.hairStyle==='catgirl-long'){
      hb(.78,1.18,.22,0,.42,-.34);
      for(const x of [-.34,.34]) hb(.17,1.38,.24,x,.25,-.18);
      hb(.78,.22,.24,0,.88,.34);
      if(c.hairStyle==='catgirl-long') for(const x of [-.29,.29]){
        const ear=new THREE.Mesh(new THREE.ConeGeometry(.15,.48,4),hair);
        ear.position.set(x,1.32,0); ear.rotation.z=x<0?.2:-.2; head.add(ear);
      }
    } else if(c.hairStyle==='bob'){
      hb(.80,.62,.24,0,.70,-.28);
      for(const x of [-.37,.37]) hb(.18,.66,.25,x,.45,-.05);
    } else if(c.hairStyle==='curly'){
      for(let i=0;i<7;i++) for(let j=0;j<3;j++){
        const curl=new THREE.Mesh(new THREE.SphereGeometry(.115,10,8),hair);
        curl.position.set(-.38+i*.125,1.04+j*.10,j===0?.30:-.12); head.add(curl);
      }
    } else if(c.hairStyle==='ponytail'||c.hairStyle==='braids'){
      for(const x of [-.39,.39]) for(let i=0;i<5;i++){
        const piece=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),hair);
        piece.position.set(x,.55-i*.20,-.20); head.add(piece);
      }
    } else {
      hb(.78,.18,.25,0,.88,.30);
      hb(.16,.30,.25,-.34,.72,.23);
    }
  }
  if(c.accessory==='cap'){
    box(head,.88,.14,.80,0,1.17,-.02,material('#d94b4b'));
    box(head,.72,.06,.40,0,1.10,.34,material('#d94b4b'));
  } else if(c.accessory==='crown'){
    const gold=material('#f5c542');
    box(head,.76,.12,.64,0,1.16,0,gold);
    for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.08,.22,4),gold);p.position.set(-.30+i*.15,1.32,0);head.add(p)}
  } else if(c.accessory==='headphones'){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.43,.05,8,24,Math.PI),dark);
    band.position.set(0,.84,0);band.rotation.z=Math.PI;head.add(band);
    for(const x of [-.43,.43]) box(head,.15,.32,.15,x,.62,0,dark);
  }
  if(c.catTail){
    const tailMaterial=material('#171717');
    const tailCurve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,1.00,-.22),
      new THREE.Vector3(0,1.05,-.62),
      new THREE.Vector3(.12,1.35,-.90),
      new THREE.Vector3(.34,1.62,-.78),
      new THREE.Vector3(.40,1.72,-.52)
    ]);
    const tail=new THREE.Mesh(new THREE.TubeGeometry(tailCurve,24,.075,8,false),tailMaterial);
    tail.name='MarrlowCatTail'; tail.castShadow=true; root.add(tail);
  }
  if(c.collar){
    const collar=new THREE.Mesh(
      new THREE.TorusGeometry(.25,.045,8,24),
      material('#171717')
    );
    collar.name='MarrlowBlackCollar';
    collar.position.set(0,.02,.02);
    collar.rotation.x=Math.PI/2;
    head.add(collar);
  }
  root.userData.rig={torso,arms,legs,head};
  return root;
}
export function animateAvatar(root,time=0,moving=false){
  const rig=root?.userData?.rig;
  if(!rig)return;
  const walkPhase=time*8.5;
  const swing=moving?Math.sin(walkPhase)*.58:Math.sin(time*1.65)*.018;
  const idleBreath=Math.sin(time*2.1)*.012;
  const stepLift=moving?Math.abs(Math.sin(walkPhase))*.045:idleBreath;
  if(rig.imported){
    // Imported GLB bones keep their original rest pose; animate by applying
    // small local rotations instead of overwriting the rig's authored positions.
    const rotateFromRest=(bone,axis,angle)=>{
      if(!bone)return;
      const rest=bone.userData.imvRestQuaternion;
      if(!rest)return;
      const delta=new THREE.Quaternion().setFromAxisAngle(axis,angle);
      bone.quaternion.copy(rest).multiply(delta);
    };
    const xAxis=new THREE.Vector3(1,0,0);
    const yAxis=new THREE.Vector3(0,1,0);
    const zAxis=new THREE.Vector3(0,0,1);
    rotateFromRest(rig.arms[0],xAxis,swing);
    rotateFromRest(rig.arms[1],xAxis,-swing);
    rotateFromRest(rig.legs[0],xAxis,-swing*.88);
    rotateFromRest(rig.legs[1],xAxis,swing*.88);
    rotateFromRest(rig.torso,yAxis,moving?Math.sin(walkPhase)*.025:Math.sin(time*1.1)*.01);
    rotateFromRest(rig.torso,zAxis,moving?Math.sin(walkPhase)*.012:0);
    rotateFromRest(rig.head,xAxis,moving?Math.sin(walkPhase+Math.PI/2)*.018:Math.sin(time*1.3)*.008);
    root.position.y=stepLift;
    return;
  }
  // Procedural R6 fallback animation.
  rig.arms[0].rotation.x=swing;
  rig.arms[1].rotation.x=-swing;
  rig.arms[0].rotation.z=moving?-.035:Math.sin(time*1.2)*.012;
  rig.arms[1].rotation.z=moving?.035:-Math.sin(time*1.2)*.012;
  rig.legs[0].rotation.x=-swing*.88;
  rig.legs[1].rotation.x=swing*.88;
  rig.torso.position.y=1.95+stepLift;
  rig.torso.rotation.y=moving?Math.sin(walkPhase)*.035:Math.sin(time*1.1)*.012;
  rig.torso.rotation.z=moving?Math.sin(walkPhase)*.018:0;
  rig.head.rotation.x=moving?Math.sin(walkPhase+Math.PI/2)*.018:Math.sin(time*1.3)*.008;
}

// Imported converted Starter 2.0 GLB. Keep the procedural R6 rig as a fallback.
const convertedRigUrl = new URL('./assets/rigs/converted/Roblox%20Starter%20Rigs%20v1.2.glb', import.meta.url).href;
const convertedRigLoader = new GLTFLoader();
let convertedRigPromise;
function getConvertedRig(){
  if(!convertedRigPromise) convertedRigPromise=new Promise((resolve,reject)=>{
    convertedRigLoader.load(convertedRigUrl,gltf=>resolve(gltf.scene),undefined,reject);
  });
  return convertedRigPromise;
}
export async function createConvertedAvatar(input={}){
  const c=normalizeAvatar(input);
  const source=await getConvertedRig();
  const model=cloneSkeleton(source);
  model.name='IMVConvertedStarterRig';
  const materials={
    skin:new THREE.MeshStandardMaterial({color:c.skinColor,roughness:.86}),
    shirt:new THREE.MeshStandardMaterial({color:c.shirtColor,roughness:.86}),
    pants:new THREE.MeshStandardMaterial({color:c.pantsColor,roughness:.86})
  };
  let headMesh=null;
  model.traverse(object=>{
    if(!object.isMesh)return;
    const n=(object.name||'').toLowerCase();
    object.castShadow=true; object.receiveShadow=true;
    if(n==='head'||n.includes('head')){headMesh=object;object.material=materials.skin.clone();}
    else if(n.includes('arm'))object.material=materials.skin.clone();
    else if(n.includes('leg'))object.material=materials.pants.clone();
    else if(n.includes('torso'))object.material=materials.shirt.clone();
    else if(object.material)object.material=object.material.clone();
  });
  // Apply the selected classic face as a transparent atlas tile on the front of the head.
  if(headMesh){
    headMesh.geometry.computeBoundingBox();
    const bounds=headMesh.geometry.boundingBox;
    const size=new THREE.Vector3(); bounds.getSize(size);
    const center=new THREE.Vector3(); bounds.getCenter(center);
    const faceMap=faceAtlasTexture.clone();
    faceMap.needsUpdate=true;
    faceMap.repeat.set(1/16,1/24);
    faceMap.offset.set((c.faceIndex%16)/16,1-(Math.floor(c.faceIndex/16)+1)/24);
    const face=new THREE.Mesh(
      new THREE.PlaneGeometry(size.x*.76,size.y*.76),
      new THREE.MeshBasicMaterial({map:faceMap,transparent:true,side:THREE.DoubleSide,depthWrite:false})
    );
    face.name='IMVClassicFace';
    face.position.set(center.x,center.y,bounds.max.z+Math.max(.002,size.z*.015));
    headMesh.add(face);
  }
  // Normalize imported model size and place its feet on the preview floor.
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  const size=new THREE.Vector3(); bounds.getSize(size);
  const center=new THREE.Vector3(); bounds.getCenter(center);
  const scale=3.0/Math.max(size.y,.001);
  const wrapper=new THREE.Group();
  wrapper.name='IMVAvatarRoot';
  model.scale.setScalar(scale);
  model.position.x-=center.x*scale;
  model.position.z-=center.z*scale;
  model.position.y-=bounds.min.y*scale;
  wrapper.add(model);
  wrapper.scale.setScalar(1);
  const importedRig={
    imported:true,
    model,
    torso:model.getObjectByName('Uppertorso')||model.getObjectByName('Torso'),
    arms:[model.getObjectByName('Upperarm.L'),model.getObjectByName('Upperarm.R')].filter(Boolean),
    legs:[model.getObjectByName('Upperleg.L'),model.getObjectByName('Upperleg.R')].filter(Boolean),
    head:model.getObjectByName('Head')||headMesh
  };
  for(const bone of [importedRig.torso,...importedRig.arms,...importedRig.legs,importedRig.head]){
    if(bone)bone.userData.imvRestQuaternion=bone.quaternion.clone();
  }
  wrapper.userData.rig=importedRig;
  return wrapper;
}
