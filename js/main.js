import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createWorld } from './world.js?v=16';
import { createPlayer, updatePlayer } from './player.js?v=8';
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
const marketItems=scene.userData.marketItems||[];
const marketInterior=scene.userData.marketInterior;
const playerState=createPlayer(scene);
const controls=createControls(renderer,playerState);

const interactionButton=document.getElementById('interact');
const questPanel=document.getElementById('questPanel');
const questText=document.getElementById('questText');
const moneyDisplay=document.getElementById('moneyDisplay');
const dialogue=document.getElementById('dialogue');
let dialogueTimer=null;
function showDialogue(message){
  dialogue.textContent=message;
  dialogue.hidden=false;
  clearTimeout(dialogueTimer);
  dialogueTimer=setTimeout(()=>{dialogue.hidden=true;},3500);
}
let insideHouse=false;
let insideMarket=false;
let interactionMode='';
let targetItem=null;
let questState='none'; // none -> shopping -> return
let shoppingList=[];
const collectedItems=new Set();
const groceryPool=['Ekmek','Süt','Yumurta','Elma','Peynir','Domates','Makarna','Pirinç','Muz','Su','Yoğurt','Patates','Salatalık','Portakal'];
const prices={Ekmek:18,Süt:32,Yumurta:45,Elma:12,Peynir:58,Domates:16,Makarna:28,Pirinç:35,Muz:14,Su:10,Yoğurt:30,Patates:15,Salatalık:13,Portakal:17};
const purchasedCounts={};
let budget=0,totalSpent=0,wallet=0;
function createShoppingList(){
  const items=[...groceryPool];
  for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
  return items.slice(0,3+Math.floor(Math.random()*3)).map(name=>({name,quantity:1+Math.floor(Math.random()*6)}));
}
function countPurchased(name){return purchasedCounts[name]||0;}
function refreshMoneyDisplay(){moneyDisplay.textContent='₺ '+wallet.toLocaleString('tr-TR');}
function refreshQuestPanel(){
  refreshMoneyDisplay();
  const active=questState!=='none';questPanel.hidden=!active;
  if(!active){questText.textContent='';return;}
  const complete=shoppingList.reduce((sum,item)=>sum+Math.min(item.quantity,countPurchased(item.name)),0);
  const required=shoppingList.reduce((sum,item)=>sum+item.quantity,0);
  const heading=questState==='return'?'ALIŞVERİŞ TAMAM':'ALIŞVERİŞ LİSTESİ';
  const rows=shoppingList.map(item=>'<li>'+(countPurchased(item.name)>=item.quantity?'✓ ':'○ ')+item.name+' x'+item.quantity+' <small>('+countPurchased(item.name)+' alındı)</small></li>').join('');
  questText.innerHTML='<strong>'+heading+'</strong><ul>'+rows+'</ul>'+
    '<small>'+complete+'/'+required+' gerekli ürün alındı.</small>'+
    '<small>Başlangıç parası: ₺'+budget+' · Harcanan: ₺'+totalSpent+'</small>'+
    '<small>Ekstra ürün de alabilirsin; kalan para sende kalır.</small>'+
    (questState==='return'?'<small>Eve dönüp annene haber ver.</small>':'');
}
function setInteraction(mode,label,item=null){
  interactionMode=mode;
  targetItem=item;
  interactionButton.hidden=!mode;
  interactionButton.textContent=label||'ETKİLEŞİM';
}
function updateInteraction(){
  const p=playerState.player.position;
  setInteraction('','');
  if(insideHouse){
    if(Math.hypot(p.x-506,p.z-500)<5.2)setInteraction('mom','ANNEYLE KONUŞ');
    else if(Math.hypot(p.x-500,p.z-510)<4.5)setInteraction('homeExit','KAPIDAN ÇIK');
  }else if(insideMarket){
    if(Math.hypot(p.x-marketInterior.doorX,p.z-marketInterior.doorZ)<3.2)setInteraction('marketExit','MARKETTEN ÇIK');
    if(questState==='shopping'){
      let nearest=null,nearestDistance=2.25;
      for(const item of marketItems){
        if(item.collected)continue;
        const distance=Math.hypot(p.x-item.position.x,p.z-item.position.z);
        if(distance<nearestDistance){nearest=item;nearestDistance=distance;}
      }
      if(nearest&&nearest.stock>0)setInteraction('product','AL: '+nearest.name.toLocaleUpperCase('tr-TR')+' · ₺'+nearest.price,nearest);
    }
    const cashierDistance=Math.hypot(p.x-marketInterior.cashierX,p.z-marketInterior.cashierZ);
    if(cashierDistance<2.5)setInteraction('cashier','KASİYERLE KONUŞ');
  }else{
    if(Math.hypot(p.x-8,p.z+3.4)<4.5)setInteraction('homeEnter','EVE GİR');
    if(Math.hypot(p.x-marketInterior.entryX,p.z-marketInterior.entryZ)<3.4)setInteraction('marketEnter','MARKETE GİR');
  }
  refreshQuestPanel();
}
function interact(){
  if(!interactionMode)return;
  const mode=interactionMode;
  if(mode==='homeEnter'){
    playerState.player.position.set(500,0,510);
    insideHouse=true;
  }else if(mode==='homeExit'){
    playerState.player.position.set(8,0,-3.1);
    insideHouse=false;
  }else if(mode==='marketEnter'){
    playerState.player.position.set(marketInterior.doorX,0,marketInterior.doorZ-2.8);
    insideMarket=true;
    showDialogue('Market: Hoş geldin! Listedeki ürünleri raflardan tek tek bul.');
  }else if(mode==='marketExit'){
    playerState.player.position.set(-15.95,0,8.55);
    insideMarket=false;
  }else if(mode==='mom'){
    if(questState==='none'){
      shoppingList=createShoppingList();
      collectedItems.clear();for(const key of Object.keys(purchasedCounts))delete purchasedCounts[key];
      for(const item of marketItems){item.stock=99;item.refreshLabel(item.stock);item.mesh.visible=true;}
      budget=shoppingList.reduce((sum,item)=>sum+prices[item.name]*item.quantity,0)+250;wallet+=budget;totalSpent=0;questState='shopping';
      showDialogue('Anne: Liste burada. Sana ₺'+budget+' verdim. Listede örneğin 3 yumurta yazsa bile 2 tane alabilirsin; kalanını sonra tamamlarsın. Fazladan ürün de alabilirsin.');
    }else if(questState==='return'){
      showDialogue('Anne: Teşekkür ederim! Cüzdanında ₺'+wallet+' kaldı. Artan para sende.');
      questState='none';shoppingList=[];collectedItems.clear();budget=0;totalSpent=0;
    }else{
      showDialogue('Anne: Önce markete git ve listedeki ürünleri raflardan topla.');
    }
  }else if(mode==='product'&&targetItem){
    if(wallet<targetItem.price){showDialogue('Bütçen yetmiyor. Cüzdanında ₺'+wallet+' var.');}
    else{
      targetItem.stock--;targetItem.refreshLabel(targetItem.stock);if(targetItem.stock<=0)targetItem.mesh.visible=false;totalSpent+=targetItem.price;wallet-=targetItem.price;
      purchasedCounts[targetItem.name]=countPurchased(targetItem.name)+1;
      const required=shoppingList.find(item=>item.name===targetItem.name);
      if(required&&countPurchased(targetItem.name)<=required.quantity)collectedItems.add(targetItem.name);
      showDialogue(targetItem.name+' alındı. ₺'+targetItem.price+' harcandı. Kalan paran: ₺'+wallet+'.');
    }
  }else if(mode==='cashier'){
    if(questState==='none'){
      showDialogue('Kasiyer: Merhaba! Alışveriş listeni annen verebilir.');
    }else if(questState==='return'){
      showDialogue('Kasiyer: Alışveriş tamamlandı. İyi günler!');
    }else {
    const missing=shoppingList.filter(item=>countPurchased(item.name)<item.quantity);
    if(missing.length){
      showDialogue('Kasiyer: Eksik ürünler: '+missing.map(item=>item.name+' x'+(item.quantity-countPurchased(item.name))).join(', ')+'. Raflara tekrar bak.');
    }else{
      questState='return';
      showDialogue('Kasiyer: Liste tamam! İstersen önce ekstra ürün de alabilirdin. Şimdi eve dön.');
    }
    }
  }
  playerState.velocityY=0;
  playerState.onGround=true;
  setInteraction('','');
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
