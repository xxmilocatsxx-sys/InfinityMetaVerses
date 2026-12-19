import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { RoundedBoxGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/RoundedBoxGeometry.js';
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
export function renderAvatar(canvas, rawConfig) {
  let c = rawConfig || {};
  if (typeof c === 'string') { try { c = JSON.parse(c); } catch { c = {}; } }
  if (!c || typeof c !== 'object' || Array.isArray(c)) c = {};
  const pick=(key,fallback)=>typeof c[key]==='string'&&c[key].length<32?c[key]:fallback;
  const skin=pick('skinColor','#f2c6a0'),shirt=pick('shirtColor','#335fff'),pants=pick('pantsColor','#26364f'),shirtStyle=pick('clothingStyle','classic'),pantsStyle=pick('pantsStyle','classic'),hair=pick('hairColor','#38251f'),style=pick('hairStyle','short'),accessory=pick('accessory','none');
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0d1120);
  const camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(4,3.1,7);camera.lookAt(0,1.45,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xffffff,0x9aa9bf,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(-3,7,5);scene.add(light);
  const avatar=new THREE.Group();scene.add(avatar);
  const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.82});
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(.055,w*.12,h*.12,d*.12)),m);o.position.set(x,y,z);avatar.add(o);};
  const sphere=(r,x,y,z,m,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);avatar.add(o);};
  const sm=mat(skin),hm=mat(hair);
  box(.82,1.02,.42,0,1.48,0,mat(shirt));box(.72,.72,.68,0,2.42,0,sm);box(.78,.12,.72,0,2.78,0,hm);
  for(const x of [-.16,.16])box(.07,.09,.025,x,2.48,.347,mat('#202b3a'));
  box(.16,.025,.02,0,2.28,.35,mat('#985c55'));
  if(c.bodyDetail==='detailed'){
    box(.88,.48,.44,0,1.72,0,mat(shirt));box(.72,.42,.4,0,1.27,0,mat(shirt));
    for(const side of [-1,1]){box(.29,.48,.32,side*.59,1.78,0,mat(shirt));box(.25,.43,.3,side*.59,1.32,0,sm);box(.27,.2,.29,side*.59,1.02,.01,sm);box(.32,.43,.36,side*.2,.7,0,mat(pantsStyle==='shorts'?skin:pants));box(.32,.43,.35,side*.2,.27,0,mat(pantsStyle==='shorts'?skin:pants));box(.36,.2,.5,side*.2,.08,.07,mat('#263142'));}
    box(.22,.12,.44,0,1.02,0,mat(pants));
  }else{
    box(.27,.92,.3,-.59,1.52,0,sm);box(.27,.92,.3,.59,1.52,0,sm);
    box(.32,.88,.34,-.2,.48,0,mat(pantsStyle==='shorts'?skin:pants));box(.32,.88,.34,.2,.48,0,mat(pantsStyle==='shorts'?skin:pants));box(.34,.22,.48,-.2,.12,.06,mat('#263142'));box(.34,.22,.48,.2,.12,.06,mat('#263142'));
  }
  addClothingDetails(avatar,shirtStyle,pantsStyle,shirt,pants,box,mat);
  addDetailedHair(avatar,style,hm,box,sphere);
  if(accessory==='cap'){box(.84,.14,.8,0,2.9,-.02,mat('#e34c4c'));box(.72,.06,.42,0,2.82,.34,mat('#e34c4c'));}else if(accessory==='crown'){const gold=mat('#f5c542');box(.76,.13,.64,0,2.88,0,gold);for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.09,.25,4),gold);p.position.set(-.3+i*.15,3.07,0);avatar.add(p);}}else if(accessory==='headphones'){const band=new THREE.Mesh(new THREE.TorusGeometry(.43,.055,8,24,Math.PI),mat('#303847'));band.position.set(0,2.55,0);band.rotation.z=Math.PI;avatar.add(band);box(.16,.35,.16,-.43,2.48,0,mat('#303847'));box(.16,.35,.16,.43,2.48,0,mat('#303847'));}
  let drag=false,last=0;canvas.addEventListener('pointerdown',e=>{drag=true;last=e.clientX;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(drag){avatar.rotation.y+=(e.clientX-last)*.012;last=e.clientX;}});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
  function resize(){const w=canvas.clientWidth||240,h=canvas.clientHeight||240;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);resize();let active=true;function frame(){if(!active)return;requestAnimationFrame(frame);renderer.render(scene,camera);}frame();
}


export function renderHeadshot(canvas, rawConfig) {
  let c = rawConfig || {};
  if (typeof c === 'string') { try { c = JSON.parse(c); } catch { c = {}; } }
  const pick=(key,fallback)=>typeof c[key]==='string'&&c[key].length<32?c[key]:fallback;
  const skin=pick('skinColor','#f2c6a0'),shirt=pick('shirtColor','#335fff');
  const hair=pick('hairColor','#38251f'),style=pick('hairStyle','short'),accessory=pick('accessory','none');
  const scene=new THREE.Scene();scene.background=new THREE.Color('#dce3eb');
  const camera=new THREE.PerspectiveCamera(38,1,.1,50);
  camera.position.set(0,2.2,5.4);camera.lookAt(0,2.0,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xffffff,0x8493a6,2.1));
  const light=new THREE.DirectionalLight(0xffffff,1.6);light.position.set(-2,4,5);scene.add(light);
  const avatar=new THREE.Group();scene.add(avatar);
  const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.86});
  const face=mat(skin),hm=mat(hair),dark=mat('#202b3a'),mouth=mat('#985c55'),torso=mat(shirt);
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(.055,w*.12,h*.12,d*.12)),m);o.position.set(x,y,z);o.castShadow=true;avatar.add(o);return o;};
  const sphere=(r,x,y,z,m,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);avatar.add(o);return o;};
  // Keep the head, face, hair and accessories identical to the full equipped avatar.
  box(.92,.92,.48,0,1.5,0,torso);
  box(.34,.42,.34,0,1.98,0,face);
  box(.27,.92,.3,-.61,1.52,0,face);box(.27,.92,.3,.61,1.52,0,face);
  box(.72,.82,.72,0,2.4,0,face);
  box(.13,.12,.045,-.19,2.47,.385,dark);box(.13,.12,.045,.19,2.47,.385,dark);
  box(.28,.045,.04,0,2.22,.39,mouth);
  addDetailedHair(avatar,style,hm,box,sphere);
  if(accessory==='cap'){box(.84,.14,.8,0,2.9,-.02,mat('#e34c4c'));box(.72,.06,.42,0,2.82,.34,mat('#e34c4c'));}
  else if(accessory==='crown'){const gold=mat('#f5c542');box(.76,.13,.64,0,2.88,0,gold);for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.09,.25,4),gold);p.position.set(-.3+i*.15,3.07,0);avatar.add(p);}}
  else if(accessory==='headphones'){const band=new THREE.Mesh(new THREE.TorusGeometry(.43,.055,8,24,Math.PI),dark);band.position.set(0,2.55,0);band.rotation.z=Math.PI;avatar.add(band);box(.16,.35,.16,-.43,2.48,0,dark);box(.16,.35,.16,.43,2.48,0,dark);}
  let drag=false,last=0;
  canvas.addEventListener('pointerdown',e=>{drag=true;last=e.clientX;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(drag){avatar.rotation.y+=(e.clientX-last)*.012;last=e.clientX;}});
  canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
  function resize(){const w=Math.max(1,canvas.clientWidth||54),h=Math.max(1,canvas.clientHeight||54);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);
  resize();
}
