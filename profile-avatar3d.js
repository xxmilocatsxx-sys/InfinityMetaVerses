import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createAvatar, normalizeAvatar } from './avatar-rig.js';

const IMV_API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
let dracoLoader;
async function getDracoLoader() {
  if (dracoLoader) return dracoLoader;
  const { DRACOLoader } = await import('https://esm.sh/three@0.160.0/examples/jsm/loaders/DRACOLoader.js');
  dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  dracoLoader.setDecoderConfig({ type: 'js' });
  dracoLoader.preload();
  return dracoLoader;
}
function findAscii(bytes, word, from = 0) {
  const needle = new TextEncoder().encode(word);
  outer: for (let i = from; i <= bytes.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) if (bytes[i + j] !== needle[j]) continue outer;
    return i;
  }
  return -1;
}
async function addMarrlowRobloxHair(avatar) {
  const head = avatar?.userData?.rig?.head;
  if (!head) return;
  const [meshResponse, textureResponse] = await Promise.all([
    fetch(IMV_API + '/api/roblox/avatar3d/assets/94691650237071'),
    fetch(IMV_API + '/api/roblox/avatar3d/assets/90542997934312')
  ]);
  if (!meshResponse.ok) throw new Error('Roblox hair mesh request failed (' + meshResponse.status + ')');
  if (!textureResponse.ok) throw new Error('Roblox hair texture request failed (' + textureResponse.status + ')');
  const meshBytes = new Uint8Array(await meshResponse.arrayBuffer());
  const dracoStart = findAscii(meshBytes, 'DRACO');
  const lodsStart = dracoStart >= 0 ? findAscii(meshBytes, 'LODS', dracoStart + 5) : -1;
  if (dracoStart < 0) throw new Error('The Roblox mesh does not contain a Draco stream.');
  const dracoBytes = meshBytes.slice(dracoStart, lodsStart > dracoStart ? lodsStart : meshBytes.length);
  const loader = await getDracoLoader();
  const geometry = await new Promise((resolve, reject) => {
    loader.decodeDracoFile(
      dracoBytes.buffer.slice(dracoBytes.byteOffset, dracoBytes.byteOffset + dracoBytes.byteLength),
      resolve,
      { position: 0, normal: 1, uv: 2 },
      { position: 'Float32Array', normal: 'Float32Array', uv: 'Float32Array' },
      reject
    );
  });
  if (!geometry.getAttribute('position')) throw new Error('The decoded Roblox hair has no positions.');
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);
  const horizontal = Math.max(size.x, size.z, 0.001);
  const scale = 1.02 / horizontal;
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(scale, scale, scale);
  const textureBlob = await textureResponse.blob();
  const textureUrl = URL.createObjectURL(textureBlob);
  const texture = await new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(textureUrl, resolve, undefined, reject);
  });
  URL.revokeObjectURL(textureUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  const material = new THREE.MeshStandardMaterial({
    map: texture, color: 0xffffff, roughness: 0.82,
    side: THREE.DoubleSide, transparent: true, alphaTest: 0.04
  });
  const hair = new THREE.Mesh(geometry, material);
  hair.name = 'MarrlowRobloxHair';
  hair.castShadow = true;
  hair.receiveShadow = true;
  // Approximate Roblox Head attachment placement; the real accessory attachment
  // transform can be applied later if it is extracted from the original RBXM.
  hair.position.set(0, 0.68, 0);
  hair.scale.setScalar(1);
  head.add(hair);
}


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
