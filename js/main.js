import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createWorld } from './world.js?v=7';
import { createPlayer, updatePlayer } from './player.js?v=5';
import { createControls } from './controls.js?v=5';
import { updateCamera } from './camera.js?v=3';

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x91d7f5);
scene.fog=new THREE.Fog(0x91d7f5,65,155);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,300);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdff6ff,0x65794d,2));
const sunlight=new THREE.DirectionalLight(0xfff1d2,2.7);
sunlight.position.set(-35,55,28);sunlight.castShadow=true;
sunlight.shadow.mapSize.set(2048,2048);
sunlight.shadow.camera.left=-75;sunlight.shadow.camera.right=75;
sunlight.shadow.camera.top=75;sunlight.shadow.camera.bottom=-75;sunlight.shadow.bias=-.00025;scene.add(sunlight);

const worldColliders=createWorld(scene);
const playerState=createPlayer(scene);
const controls=createControls(renderer,playerState);
const interactionButton=document.getElementById('interact');
const hud=document.getElementById('hud');
let insideHouse=false;
let nearPortal=false;

function updateInteraction(){
  const p=playerState.player.position;
  const target=insideHouse
    ? Math.hypot(p.x-500,p.z-510)<5.0
    : Math.hypot(p.x-8,p.z+3.4)<5.0;
  nearPortal=target;
  interactionButton.hidden=!target;
  interactionButton.textContent=insideHouse?'DIŞARI ÇIK':'EVE GİR';
  hud.innerHTML=insideHouse
    ? 'EVİN İÇİ<br><small>Geniş yaşam alanı</small>'
    : 'OPEN WORLD 3D<br><small>Keşfet • Koş • Zıpla</small>';
}
function interact(){
  if(!nearPortal)return;
  if(insideHouse){
    playerState.player.position.set(8,0,-3.1);
    insideHouse=false;
  }else{
    playerState.player.position.set(500,0,510);
    insideHouse=true;
  }
  playerState.velocityY=0;
  playerState.onGround=true;
  nearPortal=false;
  interactionButton.hidden=true;
}
interactionButton.addEventListener('pointerdown',e=>{e.preventDefault();interact();});
const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const delta=Math.min(clock.getDelta(),.04);
  updatePlayer(playerState,controls.getMovement(),controls.getCamera().yaw,delta,worldColliders);
  updateInteraction();
  if(controls.consumeInteract())interact();
  updateCamera(camera,playerState.player,controls,delta);
  renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
