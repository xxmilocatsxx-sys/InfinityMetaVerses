import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
(() => {
  'use strict';
  const canvas=document.getElementById('avatarCanvas');
  const controls={
    body:document.getElementById('bodyStyle'),
    skin:document.getElementById('skinColor'),
    shirt:document.getElementById('shirtColor'),
    pants:document.getElementById('pantsColor')
  };
  const defaults={body:'man',skin:'#f2c6a0',shirt:'#335fff',pants:'#26364f'};
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0xeaf4ff);
  const camera=new THREE.PerspectiveCamera(34,1,.1,100); camera.position.set(4,3.1,7); camera.lookAt(0,1.35,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene.add(new THREE.HemisphereLight(0xffffff,0x9aa9bf,2.1));
  const key=new THREE.DirectionalLight(0xffffff,2.3); key.position.set(-3,7,5); key.castShadow=true; scene.add(key);
  const fill=new THREE.DirectionalLight(0xb8d9ff,.8); fill.position.set(4,3,-4); scene.add(fill);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(3.2,64),new THREE.MeshStandardMaterial({color:0xd7e4f2,roughness:1}));
  floor.rotation.x=-Math.PI/2; floor.position.y=-.04; floor.receiveShadow=true; scene.add(floor);
  const avatar=new THREE.Group(); scene.add(avatar);
  let spin=true,dragging=false,lastX=0;
  const material=(color)=>new THREE.MeshStandardMaterial({color,roughness:.82});
  function part(parent,w,h,d,x,y,z,mat,round=.035){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  function build(){
    while(avatar.children.length) { const child=avatar.children.pop(); child.geometry?.dispose(); if(Array.isArray(child.material))child.material.forEach(m=>m.dispose()); else child.material?.dispose(); }
    const skin=material(controls.skin.value),shirt=material(controls.shirt.value),pants=material(controls.pants.value);
    const shoe=material(0x263142),hair=material(controls.body.value==='woman'?0x38251f:0x30251e),eye=material(0x202b3a);
    const feminine=controls.body.value==='woman';
    // Classic block-avatar silhouette, with two simple body presets.
    part(avatar,.82,1.02,.42,0,1.48,0,shirt);
    if(feminine) part(avatar,.9,.35,.44,0,1.18,0,shirt);
    const head=part(avatar,.72,.72,.68,0,2.42,0,skin);
    part(avatar,.78,.16,.72,0,2.82,0,hair);
    if(feminine){part(avatar,.13,.48,.2,-.36,2.48,0,hair);part(avatar,.13,.48,.2,.36,2.48,0,hair);}
    else {part(avatar,.74,.13,.69,0,2.76,-.015,hair);}
    for(const x of [-.16,.16]) part(avatar,.07,.09,.025,x,2.48,.347,eye);
    // Friendly minimal smile.
    const smile=new THREE.Mesh(new THREE.BoxGeometry(.16,.025,.02),material(0x985c55)); smile.position.set(0,2.28,.35); avatar.add(smile);
    const armW=.27,armH=.92;
    part(avatar,armW,armH,.3,-.59,1.52,0,skin); part(avatar,armW,armH,.3,.59,1.52,0,skin);
    const legWidth=feminine?.34:.32;
    part(avatar,legWidth,.88,.34,-.2,.48,0,pants); part(avatar,legWidth,.88,.34,.2,.48,0,pants);
    part(avatar,.34,.22,.48,-.2,.12,.06,shoe); part(avatar,.34,.22,.48,.2,.12,.06,shoe);
    // A small collar detail makes the outfit feel finished.
    part(avatar,.3,.12,.025,0,1.94,.218,material(0xffffff));
  }
  function resize(){const w=canvas.clientWidth||320,h=canvas.clientHeight||340;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const ro=new ResizeObserver(resize); ro.observe(canvas); resize();
  Object.values(controls).forEach(el=>el.addEventListener('change',build));
  document.getElementById('resetAvatar').addEventListener('click',()=>{Object.entries(controls).forEach(([k,el])=>el.value=defaults[k]);build();avatar.rotation.y=0;});
  canvas.addEventListener('pointerdown',e=>{dragging=true;spin=false;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;avatar.rotation.y+=(e.clientX-lastX)*.012;lastX=e.clientX;});
  const stop=()=>{dragging=false;}; canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
  build();
  function frame(){requestAnimationFrame(frame);if(spin&&!dragging)avatar.rotation.y+=.004;renderer.render(scene,camera);}
  frame();
})();