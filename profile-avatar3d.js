import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
function addDetailedHair(parent,style,hair,boxFn,sphereFn){
 const b=(w,h,d,x,y,z)=>boxFn(w,h,d,x,y,z,hair);
 const s=(r,x,y,z,sx=1,sy=1,sz=1)=>sphereFn(r,x,y,z,hair,sx,sy,sz);
 if(style==='none')return;
 if(style==='long'||style==='layered'){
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
\nexport function renderAvatar(canvas, rawConfig) {
  let c = rawConfig || {};
  if (typeof c === 'string') { try { c = JSON.parse(c); } catch { c = {}; } }
  const pick=(key,fallback)=>typeof c[key]==='string'&&c[key].length<32?c[key]:fallback;
  const skin=pick('skinColor','#f2c6a0'),shirt=pick('shirtColor','#335fff'),pants=pick('pantsColor','#26364f'),hair=pick('hairColor','#38251f'),style=pick('hairStyle','short'),accessory=pick('accessory','none');
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0d1120);
  const camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(4,3.1,7);camera.lookAt(0,1.45,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xffffff,0x9aa9bf,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(-3,7,5);scene.add(light);
  const avatar=new THREE.Group();scene.add(avatar);
  const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.82});
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);avatar.add(o);};\n  const sphere=(r,x,y,z,m,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);avatar.add(o);};
  const sm=mat(skin),hm=mat(hair);
  box(.82,1.02,.42,0,1.48,0,mat(shirt));box(.72,.72,.68,0,2.42,0,sm);box(.78,.12,.72,0,2.78,0,hm);
  for(const x of [-.16,.16])box(.07,.09,.025,x,2.48,.347,mat('#202b3a'));
  box(.16,.025,.02,0,2.28,.35,mat('#985c55'));box(.27,.92,.3,-.59,1.52,0,sm);box(.27,.92,.3,.59,1.52,0,sm);
  box(.32,.88,.34,-.2,.48,0,mat(pants));box(.32,.88,.34,.2,.48,0,mat(pants));box(.34,.22,.48,-.2,.12,.06,mat('#263142'));box(.34,.22,.48,.2,.12,.06,mat('#263142'));
  addDetailedHair(avatar,style,hm,box,sphere);\n  if(accessory==='cap'){box(.84,.14,.8,0,2.9,-.02,mat('#e34c4c'));box(.72,.06,.42,0,2.82,.34,mat('#e34c4c'));}else if(accessory==='crown'){const gold=mat('#f5c542');box(.76,.13,.64,0,2.88,0,gold);for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.09,.25,4),gold);p.position.set(-.3+i*.15,3.07,0);avatar.add(p);}}else if(accessory==='headphones'){const band=new THREE.Mesh(new THREE.TorusGeometry(.43,.055,8,24,Math.PI),mat('#303847'));band.position.set(0,2.55,0);band.rotation.z=Math.PI;avatar.add(band);box(.16,.35,.16,-.43,2.48,0,mat('#303847'));box(.16,.35,.16,.43,2.48,0,mat('#303847'));}
  let drag=false,last=0;canvas.addEventListener('pointerdown',e=>{drag=true;last=e.clientX;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(drag){avatar.rotation.y+=(e.clientX-last)*.012;last=e.clientX;}});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
  function resize(){const w=canvas.clientWidth||240,h=canvas.clientHeight||240;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(canvas);resize();let active=true;function frame(){if(!active)return;requestAnimationFrame(frame);renderer.render(scene,camera);}frame();
}


export function renderHeadshot(canvas, rawConfig) {
  let c = rawConfig || {};
  if (typeof c === 'string') { try { c = JSON.parse(c); } catch { c = {}; } }
  const pick=(key,fallback)=>typeof c[key]==='string'&&c[key].length<32?c[key]:fallback;
  const skin=pick('skinColor','#f2c6a0'), hair=pick('hairColor','#38251f');
  const style=pick('hairStyle','short'), accessory=pick('accessory','none');
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#dce3eb');
  const camera=new THREE.PerspectiveCamera(38,1,.1,50);
  camera.position.set(0,0,5); camera.lookAt(0,0,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const head=new THREE.Group(); scene.add(head);
  const mat=color=>new THREE.MeshBasicMaterial({color});
  const face=mat(skin), hm=mat(hair), dark=mat('#252b35');
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);head.add(o);};
  const sphere=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,20,16),m);o.scale.set(w,h,d);o.position.set(x,y,z);head.add(o);};
  box(1.72,1.72,1.42,0,-.02,0,face);
  sphere(.09,.11,.06,-.34,.14,.75,dark); sphere(.09,.11,.06,.34,.14,.75,dark);
  box(.34,.045,.035,0,-.38,.735,mat('#985c55'));
  if(style==='long') {
    box(1.82,.28,1.5,0,.82,-.02,hm); box(1.78,2.05,.22,0,-.72,-.69,hm);
    for(const x of [-.84,.84])box(.22,1.55,.25,x,-.48,-.1,hm);
  } else if(style==='spiky') {
    for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.22,.48,5),hm);p.position.set(-.62+i*.31,.93,(i%2)*.12);head.add(p);}
  } else {
    box(1.82,.28,1.5,0,.82,0,hm);
    if(style==='ponytail') sphere(.18,.5,.18,.86,.2,-.55,hm);
    else if(style==='buns') for(const x of [-.88,.88])sphere(.25,.25,.25,x,.82,0,hm);
    else box(.7,.22,.18,-.28,.62,.72,hm);
  }
  if(accessory==='cap') box(1.9,.18,1.6,0,1.0,0,mat('#e34c4c'));
  else if(accessory==='crown') box(1.8,.12,1.45,0,.94,0,mat('#f5c542'));
  else if(accessory==='headphones') {
    const band=new THREE.Mesh(new THREE.TorusGeometry(.96,.08,8,24,Math.PI),dark);
    band.position.y=.2; band.rotation.z=Math.PI; head.add(band);
  }
  function resize(){
    const w=Math.max(1,canvas.clientWidth||54), h=Math.max(1,canvas.clientHeight||54);
    renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.render(scene,camera);
  }
  if(typeof ResizeObserver!=='undefined') new ResizeObserver(resize).observe(canvas);
  resize();
}
