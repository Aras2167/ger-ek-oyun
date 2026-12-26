import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createWorld } from './world.js?v=27';
import { createPlayer, updatePlayer, setPlayerSeated } from './player.js?v=12';
import { createControls } from './controls.js?v=8';
import { updateCamera } from './camera.js?v=6';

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
function showDialogue(message,replies=[]){
  dialogue.replaceChildren();
  const line=document.createElement('div');line.textContent=message;dialogue.appendChild(line);
  if(replies.length){
    const choices=document.createElement('div');choices.className='dialogueChoices';
    replies.forEach(reply=>{
      const button=document.createElement('button');button.type='button';button.textContent=reply.label;
      button.addEventListener('click',()=>{
        dialogue.replaceChildren();
        const playerLine=document.createElement('div');playerLine.className='playerLine';playerLine.textContent='Sen: '+reply.say;dialogue.appendChild(playerLine);
        const answer=document.createElement('div');answer.textContent=reply.answer;dialogue.appendChild(answer);
        choices.remove();
        if(reply.action){reply.action();return;}
        clearTimeout(dialogueTimer);dialogueTimer=setTimeout(()=>{dialogue.hidden=true;},5000);
      });
      choices.appendChild(button);
    });
    dialogue.appendChild(choices);
  }
  dialogue.hidden=false;
  clearTimeout(dialogueTimer);
  dialogueTimer=setTimeout(()=>{dialogue.hidden=true;},replies.length?9000:5000);
}
let insideHouse=false;
let insideMarket=false;
let interactionMode='';
let targetItem=null;
let questState='none'; // none -> shopping -> return
let shoppingList=[];
const collectedItems=new Set();
const groceryPool=['Ekmek','Süt','Yumurta','Elma','Peynir','Domates','Makarna','Pirinç','Muz','Su','Yoğurt','Patates','Salatalık','Portakal'];
const prices={Ekmek:18,Süt:32,Yumurta:45,Elma:12,Peynir:58,Domates:16,Makarna:28,Pirinç:35,Muz:14,Su:10,Yoğurt:30,Patates:15,Salatalık:13,Portakal:17,Poşet:2};
const units={Ekmek:'adet',Süt:'şişe',Yumurta:'adet',Elma:'kg',Peynir:'kg',Domates:'kg',Makarna:'paket',Pirinç:'kg',Muz:'kg',Su:'şişe',Yoğurt:'adet',Patates:'kg',Salatalık:'kg',Portakal:'kg',Poşet:'adet'};
const basket={};const purchasedCounts={};
let budget=0,totalSpent=0,wallet=500;
function createShoppingList(){
  const items=[...groceryPool];
  for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
  return items.slice(0,3+Math.floor(Math.random()*3)).map(name=>({
    name,
    quantity: name==='Ekmek'?1+Math.floor(Math.random()*2)
      : name==='Süt'||name==='Su'?1+Math.floor(Math.random()*2)
      : 1
  }));
}
function countPurchased(name){return purchasedCounts[name]||0;}
function basketCount(name){return basket[name]||0;}
function basketTotal(){return Object.entries(basket).reduce((sum,[name,qty])=>sum+(prices[name]||0)*qty,0);}
function basketLabel(){const rows=Object.entries(basket).filter(([,qty])=>qty>0);return rows.length?rows.map(([name,qty])=>name+' × '+qty+' '+(units[name]||'adet')).join(', '):'Sepet boş';}
function refreshMoneyDisplay(){moneyDisplay.textContent='₺ '+wallet.toLocaleString('tr-TR');}
function refreshQuestPanel(){
  refreshMoneyDisplay();
  const hasBasket=Object.values(basket).some(qty=>qty>0);
  const active=questState!=='none'||hasBasket;questPanel.hidden=!active;
  if(!active){questText.textContent='';return;}
  if(questState==='none'){
    questText.innerHTML='<strong>ALIŞVERİŞ SEPETİ</strong><small>'+basketLabel()+'</small><small>Sepet tutarı: ₺'+basketTotal()+' · Cüzdan: ₺'+wallet+'</small><small>Ödeme için kasaya git.</small>';
    return;
  }
  const complete=shoppingList.reduce((sum,item)=>sum+Math.min(item.quantity,countPurchased(item.name)+basketCount(item.name)),0);
  const required=shoppingList.reduce((sum,item)=>sum+item.quantity,0);
  const heading=questState==='return'?'ALIŞVERİŞ BİTTİ':'ALIŞVERİŞ LİSTESİ';
  const rows=shoppingList.map(item=>'<li>'+(countPurchased(item.name)>=item.quantity?'✓ ':'○ ')+item.name+' x'+item.quantity+' <small>('+countPurchased(item.name)+' alındı)</small></li>').join('');
  questText.innerHTML='<strong>'+heading+'</strong><ul>'+rows+'</ul>'+
    '<small>'+complete+'/'+required+' listedeki ürün sepete eklendi.</small>'+
    '<small>Sepet: '+basketLabel()+'</small>'+
    '<small>Sepet tutarı: ₺'+basketTotal()+' · Cüzdan: ₺'+wallet+'</small>'+
    '<small>Ödeme kasada yapılır.</small>'+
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
    if(playerState.seated){setInteraction('stand','KALK');return;}
    const sofaDistance=Math.hypot(p.x-492,p.z-494);
    const computerDistance=Math.hypot(p.x-503,p.z-491);
    if(sofaDistance<3.2)setInteraction('sitSofa','KOLTUĞA OTUR · TV İZLE');
    else if(computerDistance<2.7)setInteraction('sitComputer','BİLGİSAYAR OYNA');
    const actors=scene.userData.familyActors||[];
    const nearby=(id)=>{const actor=actors.find(entry=>entry.id===id);return actor&&Math.hypot(p.x-actor.mesh.position.x,p.z-actor.mesh.position.z)<3.2;};
    if(!interactionMode){
      if(nearby('mom'))setInteraction('mom','ANNEYLE KONUŞ');
      else if(nearby('dad'))setInteraction('dad','BABAYLA KONUŞ');
      else if(nearby('sibling'))setInteraction('sibling','KARDEŞİNLE KONUŞ');
      else if(Math.hypot(p.x-500,p.z-510)<4.5)setInteraction('homeExit','KAPIDAN ÇIK');
    }
  }else if(insideMarket){
    if(Math.hypot(p.x-marketInterior.doorX,p.z-marketInterior.doorZ)<3.2)setInteraction('marketExit','MARKETTEN ÇIK');
    {
      let nearest=null,nearestDistance=2.25;
      for(const item of marketItems){
        if(item.stock<=0)continue;
        const distance=Math.hypot(p.x-item.position.x,p.z-item.position.z);
        if(distance<nearestDistance){nearest=item;nearestDistance=distance;}
      }
      if(nearest&&nearest.stock>0)setInteraction('product','SEPETE EKLE: '+nearest.name.toLocaleUpperCase('tr-TR')+' · ₺'+nearest.price+'/'+(units[nearest.name]||'adet'),nearest);
    }
    const cashierDistance=Math.hypot(p.x-marketInterior.cashierX,p.z-marketInterior.cashierZ);
    if(cashierDistance<2.5)setInteraction('cashier',questState==='shopping'?'KASAYA GİT / ÖDE':'KASİYERLE KONUŞ');
  }else{
    if(Math.hypot(p.x-marketInterior.entryX,p.z-marketInterior.entryZ)<3.4)setInteraction('marketEnter','MARKETE GİR');
    if(Math.hypot(p.x-8,p.z+3.4)<4.5)setInteraction('homeEnter','EVE GİR');
  }
}
function finishCheckout(bagCount){
  const subtotal=basketTotal();
  const total=subtotal+bagCount*prices.Poşet;
  if(wallet<total){
    showDialogue('Kasiyer: Ürünler ve '+bagCount+' poşet için toplam ₺'+total+'. Cüzdanında ₺'+wallet+' var. Birkaç ürünü veya poşeti azaltabilirsin.',[
      {label:'Tekrar dene',say:'Sepetimi düzenleyip tekrar geleceğim.',answer:'Kasiyer: Tabii, beklerim.'}
    ]);
    return;
  }
  wallet-=total;totalSpent+=total;
  for(const [name,qty] of Object.entries(basket))purchasedCounts[name]=(purchasedCounts[name]||0)+qty;
  questState=questState==='none'?'none':'return';
  showDialogue('Kasiyer: Ödemen tamamlandı. Ürünler ₺'+subtotal+' · Poşet ('+bagCount+' adet) ₺'+(bagCount*prices.Poşet)+' · Toplam ₺'+total+'. İyi günler!',[
    {label:'Teşekkürler',say:'Teşekkür ederim, iyi günler.',answer:'Kasiyer: Güle güle!'}
  ]);
  for(const key of Object.keys(basket))delete basket[key];
  refreshQuestPanel();
}
function interact(){
  if(!interactionMode)return;
  const mode=interactionMode;
  if(mode==='sitSofa'){
    playerState.player.position.set(492,0,494.65);
    playerState.player.rotation.y=Math.PI;
    playerState.seated=true;playerState.activity='tv';
    setPlayerSeated(playerState,true);
  }else if(mode==='sitComputer'){
    playerState.player.position.set(503,0,491.45);
    playerState.player.rotation.y=Math.PI;
    playerState.seated=true;playerState.activity='computer';
    setPlayerSeated(playerState,true);
  }else if(mode==='stand'){
    playerState.seated=false;
    setPlayerSeated(playerState,false);
    if(playerState.activity==='tv')playerState.player.position.set(492,0,496.6);
    else playerState.player.position.set(503,0,492.35);
    playerState.activity=null;
  }else if(mode==='homeEnter'){
    playerState.player.position.set(500,0,510);
    insideHouse=true;
  }else if(mode==='homeExit'){
    playerState.player.position.set(8,.5,-3.1);
    insideHouse=false;
  }else if(mode==='marketEnter'){
    // Kapı paneli çarpışmayı korur; etkileşim oyuncuyu marketin içine geçirir.
    playerState.player.position.set(marketInterior.doorX,0,marketInterior.doorZ-2.8);
    insideMarket=true;
  }else if(mode==='marketExit'){
    playerState.player.position.set(marketInterior.exitX,.5,marketInterior.exitZ);
    insideMarket=false;
  }else if(mode==='dad'){
    showDialogue('Baba: Markete mi gidiyorsun? İhtiyacımız olanları alırken bütçeyi de kontrol et.',[
      {label:'Tamam baba',say:'Merak etme, fiyatlara dikkat edeceğim.',answer:'Baba: Güzel. Dönünce görüşürüz.'},
      {label:'Bir şeye ihtiyacın var mı?',say:'Sana da bir şey alayım mı?',answer:'Baba: Teşekkürler, şimdilik bir ihtiyacım yok.'}
    ]);
  }else if(mode==='sibling'){
    showDialogue('Kardeş: Bana da meyve alabilir misin?',[
      {label:'Olur',say:'Tamam, listede varsa alırım.',answer:'Kardeş: Teşekkür ederim!'},
      {label:'Listeye bakalım',say:'Önce annemin listesini kontrol edeyim.',answer:'Kardeş: Tamam, kolay gelsin.'}
    ]);
  }else if(mode==='mom'){
    if(questState==='none'){
      shoppingList=createShoppingList();
      collectedItems.clear();for(const key of Object.keys(purchasedCounts))delete purchasedCounts[key];for(const key of Object.keys(basket))delete basket[key];
      for(const item of marketItems){item.stock=300;item.refreshLabel(item.stock);item.mesh.visible=true;}
      budget=500;wallet+=budget;totalSpent=0;questState='shopping';
      showDialogue('Anne: Alışveriş listeni hazırladım. Ürünleri sepete koy, sonra kasada öde.',[{label:'Tamam, anladım',say:'Tamam anne, alışverişe başlıyorum.',answer:'Anne: Dikkatli ol, poşet de almayı unutma.'},{label:'Poşet alabilir miyim?',say:'Poşet de alacağım.',answer:'Anne: Tabii, marketteki poşet rafından alabilirsin.'}]);
    }else if(questState==='return'){
      showDialogue('Anne: Alışveriş için teşekkür ederim. Cüzdanında ₺'+wallet+' kaldı.',[{label:'Rica ederim',say:'Rica ederim anne.',answer:'Anne: Ellerine sağlık!'}]);
      questState='none';shoppingList=[];collectedItems.clear();budget=0;totalSpent=0;
    }else{
      showDialogue('Anne: Alışverişe başladığında listeyi takip edebilirsin.');
    }
  }else if(mode==='product'&&targetItem){
    if(targetItem.stock<=0){}
    else{
      const name=targetItem.name;basket[name]=basketCount(name)+1;
      targetItem.stock--;targetItem.refreshLabel(targetItem.stock);if(targetItem.stock<=0)targetItem.mesh.visible=false;
      const required=shoppingList.find(item=>item.name===name);
      if(required&&basketCount(name)<=required.quantity)collectedItems.add(name);
    }
  }else if(mode==='cashier'){
    if(questState==='none'&&Object.values(basket).every(qty=>qty<=0)){
      showDialogue('Kasiyer: Merhaba! Sepetinde ürün yok. Önce raflardan ürün seçebilirsin.', [{label:'Tamam',say:'Biraz alışveriş yapayım.',answer:'Kasiyer: Elbette, iyi alışverişler.'}]);
    }else if(questState==='return'&&Object.values(basket).every(qty=>qty<=0)){
      showDialogue('Kasiyer: İyi günler! Yine bekleriz.');
    }else{
      const itemCount=Object.values(basket).reduce((sum,qty)=>sum+qty,0);
      if(itemCount===0){
        showDialogue('Kasiyer: Sepetinde ürün yok. Ödeme alınmadı; raflardan ürün seçebilirsin.',[{label:'Teşekkürler',say:'Teşekkür ederim.',answer:'Kasiyer: İyi günler!'}]);
      }else{
        const subtotal=basketTotal();
        showDialogue('Kasiyer: Ürünlerin toplamı ₺'+subtotal+'. Kaç poşet istersin? Her poşet ₺2.',[
          {label:'Poşet istemiyorum',say:'Poşet istemiyorum.',answer:'',action:()=>finishCheckout(0)},
          {label:'1 poşet',say:'Bir poşet alayım.',answer:'',action:()=>finishCheckout(1)},
          {label:'2 poşet',say:'İki poşet alayım.',answer:'',action:()=>finishCheckout(2)},
          {label:'3 poşet',say:'Üç poşet alayım.',answer:'',action:()=>finishCheckout(3)}
        ]);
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
const familyClocks=new Map();
function updateFamily(delta){
  for(const actor of scene.userData.familyActors||[]){
    if(actor.waypointIndex===undefined)actor.waypointIndex=0;
    const [tx,tz]=actor.waypoints[actor.waypointIndex];
    const dx=tx-actor.mesh.position.x,dz=tz-actor.mesh.position.z;
    const distance=Math.hypot(dx,dz);
    if(distance>.08){
      const step=Math.min(distance,actor.speed*delta);
      actor.mesh.position.x+=dx/distance*step;
      actor.mesh.position.z+=dz/distance*step;
      actor.mesh.rotation.y=Math.atan2(dx,dz);
      const phase=(familyClocks.get(actor.id)||0)+delta*9;
      familyClocks.set(actor.id,phase);
      const legs=actor.mesh.userData.walkLegs||[];
      if(legs[0])legs[0].rotation.x=Math.sin(phase)*.42;
      if(legs[1])legs[1].rotation.x=-Math.sin(phase)*.42;
      actor.mesh.position.y=Math.abs(Math.sin(phase*2))*.035;
    }else{
      actor.waypointIndex=(actor.waypointIndex+1)%actor.waypoints.length;
      (actor.mesh.userData.walkLegs||[]).forEach(leg=>leg.rotation.x*=.65);
      actor.mesh.position.y=0;
    }
  }
}

function animate(){
  requestAnimationFrame(animate);
  const delta=Math.min(clock.getDelta(),.04);
  const actorColliders=[];
  if(insideHouse){
    for(const actor of scene.userData.familyActors||[]){
      actorColliders.push({type:'circle',x:actor.mesh.position.x,z:actor.mesh.position.z,radius:.44});
    }
  }
  if(insideMarket&&scene.userData.cashier){
    const cashier=scene.userData.cashier;
    actorColliders.push({type:'circle',x:cashier.position.x,z:cashier.position.z,radius:.44});
  }
  const movement=playerState.seated?{x:0,forward:0,running:false}:controls.getMovement();
  updatePlayer(playerState,movement,controls.getCamera().yaw,delta,worldColliders.concat(actorColliders),insideHouse||insideMarket?0:.5);
  if(insideHouse)updateFamily(delta);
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
