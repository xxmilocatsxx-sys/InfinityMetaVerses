import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createAvatar, normalizeAvatar } from './avatar-rig.js';

function mount(canvas, config, headshot=false, username='') {
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(headshot ? '#dce3eb' : '#0d1120');
  const camera=new THREE.PerspectiveCamera(headshot?34:32,1,.1,100);
  camera.position.set(headshot?0:4,headshot?2.85:3.0,headshot?6.0:8.2);
  camera.lookAt(0,headshot?2.62:1.55,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xffffff,0x9aa9bf,2.0));
  const key=new THREE.DirectionalLight(0xffffff,2.0);key.position.set(-3,7,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0xb8d9ff,.65);fill.position.set(4,3,-4);scene.add(fill);
  const avatar=createAvatar(normalizeAvatar(config));scene.add(avatar);
  if(String(username).toLowerCase()==='marrlow') {
    addMarrlowRobloxHair(avatar).catch(error=>console.error('Could not load Marrlow Roblox hair:',error));
  }
  let dragging=false,lastX=0;
  const down=e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture?.(e.pointerId)};
  const move=e=>{if(!dragging)return;avatar.rotation.y+=(e.clientX-lastX)*.012;lastX=e.clientX};
  const up=()=>dragging=false;
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  function resize(){
    const w=Math.max(1,canvas.clientWidth||(headshot?54:240));
    const h=Math.max(1,canvas.clientHeight||(headshot?54:240));
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
  observer?.observe(canvas);resize();
  if(!headshot){
    let active=true;
    const frame=()=>{if(!active)return;renderer.render(scene,camera);requestAnimationFrame(frame)};
    requestAnimationFrame(frame);
    canvas.__imvDispose=()=>{active=false;observer?.disconnect();renderer.dispose();};
  }
  return avatar;
}
export function renderAvatar(canvas,config,username=''){return mount(canvas,config,false,username)}
export function renderHeadshot(canvas,config,username=''){return mount(canvas,config,true,username)}
