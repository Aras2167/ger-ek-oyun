import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createWorld } from './world.js?v=10';
import { createPlayer, updatePlayer } from './player.js?v=7';
import { createControls } from './controls.js?v=7';
import { updateCamera } from './camera.js?v=5';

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
const questPanel=document.getElementById('questPanel');
const questText=document.getElementById('questText');
const dialogue=document.getElementById('dialogue');
let dialogueTimer=null;
function showDialogue(message){
  dialogue.textContent=message;
  dialogue.hidden=false;
  clearTimeout(dialogueTimer);
  dialogueTimer=setTimeout(()=>{dialogue.hidden=true;},3200);
}
let insideHouse=false;
let interactionMode='';
let questState='none'; // none -> shopping -> return
let shoppingList=[];

const groceryPool=['Ekmek','Süt','Yumurta','Elma','Peynir','Domates','Makarna','Pirinç','Muz','Su','Yoğurt','Patates','Salatalık','Portakal'];
function createShoppingList(){
  const items=[...groceryPool];
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items.slice(0,3+Math.floor(Math.random()*3));
}
function refreshQuestPanel(){
  const active=questState!=='none';
  questPanel.hidden=!active;
  if(!active){questText.textContent='';return;}
  const heading=questState==='shopping'?'MARKET ALIŞVERİŞ LİSTESİ':'ALIŞVERİŞ TAMAMLANDI';
  questText.innerHTML='<strong>'+heading+'</strong><ul>'+shoppingList.map(item=>'<li>'+item+'</li>').join('')+'</ul>'+
    (questState==='shopping'?'<small>Listeyi markete götür ve alışverişi tamamla.</small>':'<small>Şimdi eve dönüp annene teslim et.</small>');
}
function updateInteraction(){
  const p=playerState.player.position;
  interactionMode='';
  if(insideHouse){
    if(Math.hypot(p.x-506,p.z-500)<5.2) interactionMode='mom';
    else if(Math.hypot(p.x-500,p.z-510)<5.0) interactionMode='exit';
  }else{
    if(Math.hypot(p.x-8,p.z+3.4)<5.0) interactionMode='enter';
    else if(questState==='shopping' && Math.hypot(p.x+18,p.z-10)<5.5) interactionMode='market';
  }
  interactionButton.hidden=!interactionMode;
  const labels={mom:'ANNEYLE KONUŞ',exit:'DIŞARI ÇIK',enter:'EVE GİR',market:'ALIŞVERİŞİ TAMAMLA'};
  interactionButton.textContent=labels[interactionMode]||'ETKİLEŞİM';
  if(insideHouse) hud.innerHTML='EVİN İÇİ<br><small>Anneyle konuş ve görevini al</small>';
  else if(questState==='shopping') hud.innerHTML='MARKET GÖREVİ<br><small>Alışveriş listesini tamamla</small>';
  else if(questState==='return') hud.innerHTML='GÖREV TAMAMLANDI<br><small>Eve dön ve annenle konuş</small>';
  else hud.innerHTML='OPEN WORLD 3D<br><small>Keşfet • Koş • Zıpla</small>';
  refreshQuestPanel();
}
function interact(){
  if(!interactionMode)return;
  if(interactionMode==='enter'){
    playerState.player.position.set(500,0,510);
    insideHouse=true;
  }else if(interactionMode==='exit'){
    playerState.player.position.set(8,0,-3.1);
    insideHouse=false;
  }else if(interactionMode==='mom'){
    if(questState==='none'){
      shoppingList=createShoppingList();
      questState='shopping';
      showDialogue('Anne: Markete gidip şu ürünleri alır mısın? Liste hazır!');
    }else if(questState==='return'){
      showDialogue('Anne: Hepsini almışsın, teşekkür ederim!');
      questState='none';
      shoppingList=[];
    }else{
      showDialogue('Anne: Alışveriş listesi hazır. Markete gidip listedekileri alabilirsin.');
    }
  }else if(interactionMode==='market'&&questState==='shopping'){
    questState='return';
    showDialogue('Market: Listedeki tüm ürünleri aldın. Şimdi eve dön!');
  }
  playerState.velocityY=0;
  playerState.onGround=true;
  interactionMode='';
  interactionButton.hidden=true;
  refreshQuestPanel();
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
