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


const MARRLOW_MODEL = {
  mtl: "30DAY-8c748c39c7ca0114450c2f76016b7313",
  obj: "30DAY-542babedea4a4b42354910a6585366bd",
  textures: [
    "30DAY-94ce8a6c6e304d83ccc3995b11c98e53",
    "30DAY-6a905a0927023ce9a7efd43e9439bbe8",
    "30DAY-1e4f24bde414e540d2dd0529a2135500",
    "30DAY-b01a87cbd4a22b1b97c135025d79840b",
    "30DAY-e2a97c97f3f541aa0d01509b8793de51",
    "30DAY-9aed6756aa192f136098b9f608497603",
    "30DAY-59480671cf2f470f33226104087ffa68"
  ]
};
const MODEL_ASSET_URL = IMV_API + "/api/roblox/avatar3d/model-assets/";
async function loadMarrlowRobloxModel(scene, camera, headshot) {
  const [{ MTLLoader }, { OBJLoader }] = await Promise.all([
    import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/MTLLoader.js"),
    import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/OBJLoader.js")
  ]);
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((requestedUrl) => {
    const hash = requestedUrl.split("/").pop().split(/[?#]/)[0];
    if (!MARRLOW_MODEL.textures.includes(hash)) {
      throw new Error("Unexpected texture reference in Roblox material file.");
    }
    return MODEL_ASSET_URL + encodeURIComponent(hash);
  });
  const mtlResponse = await fetch(MODEL_ASSET_URL + MARRLOW_MODEL.mtl);
  if (!mtlResponse.ok) throw new Error("Roblox material download failed (HTTP " + mtlResponse.status + ").");
  const materialLoader = new MTLLoader(manager);
  const materials = materialLoader.parse(await mtlResponse.text(), MODEL_ASSET_URL);
  materials.preload();
  Object.values(materials.materials).forEach(material => {
    material.transparent = false;
    material.opacity = 1;
    material.side = THREE.DoubleSide;
    material.needsUpdate = true;
  });
  const objResponse = await fetch(MODEL_ASSET_URL + MARRLOW_MODEL.obj);
  if (!objResponse.ok) throw new Error("Roblox avatar model download failed (HTTP " + objResponse.status + ").");
  const object = new OBJLoader(manager).setMaterials(materials).parse(await objResponse.text());
  const bounds = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);
  if (!Number.isFinite(size.y) || size.y <= 0) throw new Error("Roblox returned an empty avatar model.");
  object.position.sub(center);
  object.scale.setScalar(3.2 / size.y);
  object.traverse(child => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material) {
        const list = Array.isArray(child.material) ? child.material : [child.material];
        list.forEach(material => {
          material.side = THREE.DoubleSide;
          material.transparent = false;
          material.opacity = 1;
          material.needsUpdate = true;
        });
      }
    }
  });
  object.name = "MarrlowActualRobloxAvatar";
  scene.add(object);
  camera.fov = headshot ? 30 : 23.176;
  camera.position.set(0, headshot ? 1.35 : 1.65, headshot ? -4.2 : -8.0);
  camera.lookAt(0, headshot ? 1.95 : 0.05, 0);
  camera.updateProjectionMatrix();
  return object;
}

function mount(canvas, config, headshot=false, username='') {
  const isMarrlow = String(username).toLowerCase() === 'marrlow';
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
  const fallbackAvatar=createAvatar(normalizeAvatar(config));
  scene.add(fallbackAvatar);
  let activeObject=fallbackAvatar;
  let dragging=false,lastX=0;
  const down=e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture?.(e.pointerId)};
  const move=e=>{if(!dragging)return;activeObject.rotation.y+=(e.clientX-lastX)*.012;lastX=e.clientX};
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
    let running=true;
    const frame=()=>{if(!running)return;renderer.render(scene,camera);requestAnimationFrame(frame)};
    requestAnimationFrame(frame);
    canvas.__imvDispose=()=>{running=false;observer?.disconnect();renderer.dispose();};
  }
  if (isMarrlow) {
    return loadMarrlowRobloxModel(scene,camera,headshot).then(object => {
      scene.remove(fallbackAvatar);
      activeObject = object;
      resize();
      return object;
    });
  }
  return fallbackAvatar;
}
export function renderAvatar(canvas,config,username=''){return mount(canvas,config,false,username)}
export function renderHeadshot(canvas,config,username=''){return mount(canvas,config,true,username)}
