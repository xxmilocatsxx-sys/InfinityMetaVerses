import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
export function renderAvatar(canvas, rawConfig) {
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
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);avatar.add(o);};
  const sm=mat(skin),hm=mat(hair);
  box(.82,1.02,.42,0,1.48,0,mat(shirt));box(.72,.72,.68,0,2.42,0,sm);box(.78,.12,.72,0,2.78,0,hm);
  for(const x of [-.16,.16])box(.07,.09,.025,x,2.48,.347,mat('#202b3a'));
  box(.16,.025,.02,0,2.28,.35,mat('#985c55'));box(.27,.92,.3,-.59,1.52,0,sm);box(.27,.92,.3,.59,1.52,0,sm);
  box(.32,.88,.34,-.2,.48,0,mat(pants));box(.32,.88,.34,.2,.48,0,mat(pants));box(.34,.22,.48,-.2,.12,.06,mat('#263142'));box(.34,.22,.48,.2,.12,.06,mat('#263142'));
  if(style==='long'){box(.78,.18,.74,0,2.76,0,hm);box(.78,1.62,.2,0,1.91,-.31,hm);box(.16,1.62,.22,-.38,1.91,-.12,hm);box(.16,1.62,.22,.38,1.91,-.12,hm);}else if(style==='spiky'){for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.ConeGeometry(.14,.42,5),hm);s.position.set(-.28+i*.14,2.98,(i%2)*.12-.04);avatar.add(s);}}else if(style==='ponytail'){box(.78,.15,.72,0,2.77,0,hm);box(.13,.48,.15,.38,2.48,-.28,hm);}else if(style==='buns'){box(.78,.14,.72,0,2.77,0,hm);for(const x of [-.38,.38]){const b=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),hm);b.position.set(x,2.83,0);avatar.add(b);}}else if(style==='short'){box(.78,.15,.72,0,2.77,0,hm);box(.12,.2,.7,-.34,2.68,.02,hm);}
  if(accessory==='cap'){box(.84,.14,.8,0,2.9,-.02,mat('#e34c4c'));box(.72,.06,.42,0,2.82,.34,mat('#e34c4c'));}else if(accessory==='crown'){const gold=mat('#f5c542');box(.76,.13,.64,0,2.88,0,gold);for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.09,.25,4),gold);p.position.set(-.3+i*.15,3.07,0);avatar.add(p);}}else if(accessory==='headphones'){const band=new THREE.Mesh(new THREE.TorusGeometry(.43,.055,8,24,Math.PI),mat('#303847'));band.position.set(0,2.55,0);band.rotation.z=Math.PI;avatar.add(band);box(.16,.35,.16,-.43,2.48,0,mat('#303847'));box(.16,.35,.16,.43,2.48,0,mat('#303847'));}
  let drag=false,last=0;canvas.addEventListener('pointerdown',e=>{drag=true;last=e.clientX;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(drag){avatar.rotation.y+=(e.clientX-last)*.012;last=e.clientX;}});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
  function resize(){const w=canvas.clientWidth||240,h=canvas.clientHeight||240;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(canvas);resize();let active=true;function frame(){if(!active)return;requestAnimationFrame(frame);renderer.render(scene,camera);}frame();
}


export function renderHeadshot(canvas, rawConfig) {
  let c = rawConfig || {};
  if (typeof c === 'string') { try { c = JSON.parse(c); } catch { c = {}; } }
  const pick=(key,fallback)=>typeof c[key]==='string'&&c[key].length<32?c[key]:fallback;
  const skin=pick('skinColor','#f2c6a0'),hair=pick('hairColor','#38251f'),style=pick('hairStyle','short'),accessory=pick('accessory','none');
  const scene=new THREE.Scene(); scene.background=null;
  const camera=new THREE.PerspectiveCamera(32,1,.1,50); camera.position.set(0,0,5.7); camera.lookAt(0,0,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)); renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xffffff,0x9aa9bf,2.2));
  const light=new THREE.DirectionalLight(0xffffff,2); light.position.set(-3,5,6); scene.add(light);
  const head=new THREE.Group(); scene.add(head);
  const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.82});
  const face=mat(skin), hm=mat(hair), dark=mat('#252b35');
  const sphere=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),m);o.scale.set(w,h,d);o.position.set(x,y,z);head.add(o);};
  // Roblox-inspired rounded block head, centered as a circular profile portrait.
  const h=new THREE.Mesh(new THREE.BoxGeometry(1.72,1.72,1.42),face); h.position.y=-.02; head.add(h);
  sphere(.09,.11,.055,-.34,.14,.75,dark); sphere(.09,.11,.055,.34,.14,.75,dark);
  const smile=new THREE.Mesh(new THREE.BoxGeometry(.34,.045,.035),mat('#985c55')); smile.position.set(0,-.38,.735); head.add(smile);
  if(style==='long') {
    const cap=new THREE.Mesh(new THREE.BoxGeometry(1.82,.28,1.5),hm); cap.position.set(0,.82,-.02); head.add(cap);
    const back=new THREE.Mesh(new THREE.BoxGeometry(1.78,2.05,.22),hm); back.position.set(0,-.72,-.69); head.add(back);
    for(const x of [-.84,.84]){const side=new THREE.Mesh(new THREE.BoxGeometry(.22,1.55,.25),hm);side.position.set(x,-.48,-.1);head.add(side);}
  } else if(style==='spiky') {
    for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.ConeGeometry(.22,.48,5),hm);p.position.set(-.62+i*.31,.93,(i%2)*.12);head.add(p);}
  } else if(style==='ponytail') {
    const cap=new THREE.Mesh(new THREE.BoxGeometry(1.82,.28,1.5),hm);cap.position.set(0,.82,0);head.add(cap);
    sphere(.18,.5,.18,.86,.2,-.55,hm);
  } else if(style==='buns') {
    const cap=new THREE.Mesh(new THREE.BoxGeometry(1.82,.28,1.5),hm);cap.position.set(0,.82,0);head.add(cap);
    for(const x of [-.88,.88])sphere(.25,.25,.25,x,.82,0,hm);
  } else {
    const cap=new THREE.Mesh(new THREE.BoxGeometry(1.82,.28,1.5),hm);cap.position.set(0,.82,0);head.add(cap);
    const fringe=new THREE.Mesh(new THREE.BoxGeometry(.7,.22,.18),hm);fringe.position.set(-.28,.62,.72);head.add(fringe);
  }
  if(accessory==='cap'){const cap=new THREE.Mesh(new THREE.BoxGeometry(1.9,.18,1.6),mat('#e34c4c'));cap.position.y=1.0;head.add(cap);}
  else if(accessory==='crown'){const gold=mat('#f5c542');const band=new THREE.Mesh(new THREE.BoxGeometry(1.8,.12,1.45),gold);band.position.y=.94;head.add(band);}
  else if(accessory==='headphones'){const band=new THREE.Mesh(new THREE.TorusGeometry(.96,.08,8,24,Math.PI),dark);band.position.y=.2;band.rotation.z=Math.PI;head.add(band);}
  function resize(){const w=canvas.clientWidth||54,h=canvas.clientHeight||54;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(canvas); resize(); renderer.render(scene,camera);
}
