import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createWorld } from './world.js?v=47';
import { createPlayer, updatePlayer, setPlayerSeated } from './player.js?v=19';
import { createControls } from './controls.js?v=10';
import { updateCamera } from './camera.js?v=8';

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x91d7f5);
scene.fog=new THREE.Fog(0x91d7f5,65,155);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,300);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdff6ff,0x65794d,2));
const sunlight=new THREE.DirectionalLight(0xfff1d2,2.7);
sunlight.position.set(-35,55,28);sunlight.castShadow=true;
sunlight.shadow.mapSize.set(innerWidth<700?2048:4096,innerWidth<700?2048:4096);
sunlight.shadow.camera.left=-75;sunlight.shadow.camera.right=75;
sunlight.shadow.camera.top=75;sunlight.shadow.camera.bottom=-75;sunlight.shadow.bias=-.00025;sunlight.shadow.normalBias=.025;scene.add(sunlight);

const worldColliders=createWorld(scene);
const marketItems=scene.userData.marketItems||[];
const marketInterior=scene.userData.marketInterior;
const jobBuildings=scene.userData.jobBuildings;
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
let budget=0,totalSpent=0,wallet=0;
let jobWorking=false;
let activeJob=null;
const deliveryRoute=[
  {name:'Ayşe',x:-12,z:-14.4},
  {name:'Mehmet',x:22,z:-12.4},
  {name:'Zeynep',x:25,z:16.6}
];
function makeParcel(){
  const group=new THREE.Group();
  const carton=new THREE.Mesh(new THREE.BoxGeometry(.72,.62,.62),new THREE.MeshStandardMaterial({color:0xb9824d,roughness:.88}));
  carton.position.y=.42;carton.castShadow=true;carton.receiveShadow=true;group.add(carton);
  const tape=new THREE.Mesh(new THREE.BoxGeometry(.16,.635,.635),new THREE.MeshStandardMaterial({color:0xe6d5a8,roughness:.8}));
  tape.position.y=.42;tape.castShadow=true;group.add(tape);
  const label=new THREE.Mesh(new THREE.BoxGeometry(.25,.18,.012),new THREE.MeshStandardMaterial({color:0xf4eee0,roughness:.9}));
  label.position.set(0,.47,.316);group.add(label);
  return group;
}
const depotParcel=makeParcel(),carriedParcel=makeParcel();
scene.add(depotParcel,carriedParcel);
depotParcel.visible=false;carriedParcel.visible=false;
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
  const active=questState!=='none'||hasBasket||!!activeJob;questPanel.hidden=!active;
  if(!active){questText.textContent='';return;}
  if(activeJob){
    if(activeJob.kind==='post'){
      const target=deliveryRoute[activeJob.index];
      const status=activeJob.stage==='pickup'?'Postaneden paketi al.':activeJob.stage==='deliver'?(target.name+' adlı komşuya paketi göt.'):activeJob.stage==='return'?'Postaneye dön ve vardiyanı tamamla.':'Görev sürüyor.';
      questText.innerHTML='<strong>POSTANE · KARGO DAĞITIMI</strong><small>İlerleme: '+activeJob.index+'/3 teslimat</small><small>'+status+'</small><small>Her teslimat: ₺60 · Cüzdan: ₺'+wallet+'</small>';
    }else if(activeJob.kind==='barber'){
      const steps=['Müşterinin saçını tara.','Saç kesimini yap.','Aynayı müşteriye göster.'];
      questText.innerHTML='<strong>BERBER · MÜŞTERİ</strong><small>Adım: '+activeJob.step+'/3</small><small>'+(steps[activeJob.step]||'İşi tamamla.')+'</small><small>İş bitince kazanç: ₺90 · Cüzdan: ₺'+wallet+'</small>';
    }else if(activeJob.kind==='workshop'){
      const steps=['Bisikletin sorununu incele.','Gevşek vidaları sık.','Zinciri kontrol et.','Tamiri test et.'];
      questText.innerHTML='<strong>ATÖLYE · TAMİR</strong><small>Adım: '+activeJob.step+'/4</small><small>'+(steps[activeJob.step]||'İşi tamamla.')+'</small><small>İş bitince kazanç: ₺110 · Cüzdan: ₺'+wallet+'</small>';
    }
    return;
  }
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
    const kitchenDistance=Math.hypot(p.x-510,p.z-495);
    const bedDistance=Math.hypot(p.x-510,p.z-505);
    const bookshelfDistance=Math.hypot(p.x-487,p.z-505);
    if(sofaDistance<3.2)setInteraction('sitSofa','KOLTUĞA OTUR · TV İZLE');
    else if(computerDistance<2.7)setInteraction('sitComputer','BİLGİSAYAR OYNA');
    else if(kitchenDistance<3.0)setInteraction('kitchen','MUTFAKTA ATIŞTIR');
    else if(bedDistance<3.0)setInteraction('bed','YATAKTA DİNLEN');
    else if(bookshelfDistance<2.8)setInteraction('read','KİTAP OKU');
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
    const nearbyNeighbor=(scene.userData.neighbors||[]).find(n=>n.mesh.visible&&n.phase==='home'&&Math.hypot(p.x-n.mesh.position.x,p.z-n.mesh.position.z)<3.2);
    if(nearbyNeighbor)setInteraction('neighbor','KOMŞUYLA KONUŞ',nearbyNeighbor);
    if(Math.hypot(p.x-marketInterior.entryX,p.z-marketInterior.entryZ)<3.4)setInteraction('marketEnter','MARKETE GİR');
    const postDistance=Math.hypot(p.x-jobBuildings.postOffice.x,p.z-jobBuildings.postOffice.z);
    const barberDistance=Math.hypot(p.x-jobBuildings.barber.x,p.z-jobBuildings.barber.z);
    if(activeJob){
      if(activeJob.kind==='post'){
        if(activeJob.stage==='pickup'&&postDistance<3.4)setInteraction('jobPickup','POSTANEDEN KARGO AL');
        else if(activeJob.stage==='deliver'){
          const target=deliveryRoute[activeJob.index];
          if(target&&Math.hypot(p.x-target.x,p.z-target.z)<3.2)setInteraction('jobDeliver',target.name.toLocaleUpperCase('tr-TR')+' · KARGOYU TESLİM ET');
        }else if(activeJob.stage==='return'&&postDistance<3.4)setInteraction('jobFinish','POSTANEDE VARDİYAYI BİTİR');
      }else if(activeJob.kind==='barber'&&barberDistance<4.0){
        const labels=['MÜŞTERİNİN SAÇINI TARA','SAÇ KESİMİNİ YAP','AYNAYI GÖSTER'];
        if(activeJob.step<3)setInteraction('barberStep',labels[activeJob.step]);
      }else if(activeJob.kind==='workshop'&&Math.hypot(p.x-jobBuildings.workshop.x,p.z-jobBuildings.workshop.z)<4.2){
        const labels=['BİSİKLETİ İNCELE','VİDALARI SIK','ZİNCİRİ KONTROL ET','TAMİRİ TEST ET'];
        if(activeJob.step<4)setInteraction('workshopStep',labels[activeJob.step]);
      }
    }else{
      if(postDistance<4.2)setInteraction('postOffice','POSTANEDE İŞ AL');
      else if(barberDistance<4.2)setInteraction('barber','BERBERDE İŞ AL');
      else if(Math.hypot(p.x-jobBuildings.workshop.x,p.z-jobBuildings.workshop.z)<4.2)setInteraction('workshop','ATÖLYEDE İŞ AL');
    }
    if(Math.hypot(p.x-8,p.z+3.4)<4.5)setInteraction('homeEnter','EVE GİR');
  }
}
function startPostOfficeJob(){
  if(activeJob)return;
  activeJob={kind:'post',stage:'pickup',index:0};
  depotParcel.position.set(jobBuildings.postOffice.x,.02,jobBuildings.postOffice.z);
  depotParcel.visible=true;carriedParcel.visible=false;
  refreshQuestPanel();
  showDialogue('Postane: Dağıtılacak üç paket var. Her paketi alıp belirtilen komşuya kendin teslim et. Her teslimat ₺60 kazandırır.');
}
function startBarberJob(){
  if(activeJob)return;
  activeJob={kind:'barber',step:0};
  refreshQuestPanel();
  showDialogue('Berber: Müşterimizin saçını sen keseceksin. Önce tara, sonra kes ve son olarak aynayı göster. İş bitince ₺90 kazanacaksın.');
}
function startWorkshopJob(){
  if(activeJob)return;
  activeJob={kind:'workshop',step:0};
  refreshQuestPanel();
  showDialogue('Atölye: Bir bisikletin bakıma ihtiyacı var. Bisikleti incele, vidaları sık, zinciri kontrol et ve tamiri test et. İş bitince ₺110 kazanacaksın.');
}
function pickUpParcel(){
  if(!activeJob||activeJob.kind!=='post'||activeJob.stage!=='pickup')return;
  depotParcel.visible=false;carriedParcel.visible=true;activeJob.stage='deliver';
  const target=deliveryRoute[activeJob.index];
  refreshQuestPanel();
  showDialogue('Paketi aldın. Şimdi '+target.name+' adlı komşunun evine götür ve kapısının önünde teslim et.');
}
function deliverParcel(){
  if(!activeJob||activeJob.kind!=='post'||activeJob.stage!=='deliver')return;
  const target=deliveryRoute[activeJob.index];
  wallet+=60;activeJob.index++;carriedParcel.visible=false;
  if(activeJob.index>=deliveryRoute.length){
    activeJob.stage='return';
    showDialogue(target.name+' adlı komşuya paketi teslim ettin. ₺60 kazandın. Üç teslimat tamamlandı; postaneye dön.');
  }else{
    activeJob.stage='pickup';depotParcel.position.set(jobBuildings.postOffice.x,.02,jobBuildings.postOffice.z);depotParcel.visible=true;
    showDialogue(target.name+' adlı komşuya paketi teslim ettin ve ₺60 kazandın. Sıradaki paketi almak için postaneye dön.');
  }
  refreshQuestPanel();
}
function finishPostOfficeJob(){
  if(!activeJob||activeJob.kind!=='post'||activeJob.stage!=='return')return;
  activeJob=null;depotParcel.visible=false;carriedParcel.visible=false;
  refreshQuestPanel();
  showDialogue('Postane: Üç paketi de başarıyla dağıttın. Toplam ₺180 kazandın.');
}
function completeBarberStep(){
  if(!activeJob||activeJob.kind!=='barber')return;
  activeJob.step++;
  if(activeJob.step>=3){
    wallet+=90;activeJob=null;
    showDialogue('Müşteri yeni saç kesimini beğendi. Berber işi tamamlandı; ₺90 kazandın.');
  }else{
    const next=['Saçını tara.','Saç kesimini yap.','Aynayı müşteriye göster.'][activeJob.step];
    showDialogue('Güzel! Şimdi sıradaki adım: '+next);
  }
  refreshQuestPanel();
}
function completeWorkshopStep(){
  if(!activeJob||activeJob.kind!=='workshop')return;
  activeJob.step++;
  if(activeJob.step>=4){
    wallet+=110;activeJob=null;
    showDialogue('Bisiklet tamir edildi ve testten geçti. Atölye işi tamamlandı; ₺110 kazandın.');
  }else{
    const next=['Bisikletin sorununu incele.','Gevşek vidaları sık.','Zinciri kontrol et.','Tamiri test et.'][activeJob.step];
    showDialogue('İyi gidiyor! Sıradaki adım: '+next);
  }
  refreshQuestPanel();
}
function returnBasketItem(name){
  if(!basket[name])return;
  basket[name]--;
  if(basket[name]<=0)delete basket[name];
  const item=marketItems.find(entry=>entry.name===name);
  if(item){item.stock++;item.mesh.visible=true;item.refreshLabel(item.stock);}
  refreshQuestPanel();
}
function askBagChoice(){
  const subtotal=basketTotal();
  showDialogue('Kasiyer: Ürünlerin toplamı ₺'+subtotal+'. Kaç poşet istersin? Her poşet ₺2.',[
    {label:'Poşet istemiyorum',say:'Poşet istemiyorum.',answer:'',action:()=>finishCheckout(0)},
    {label:'1 poşet',say:'Bir poşet alayım.',answer:'',action:()=>finishCheckout(1)},
    {label:'2 poşet',say:'İki poşet alayım.',answer:'',action:()=>finishCheckout(2)},
    {label:'3 poşet',say:'Üç poşet alayım.',answer:'',action:()=>finishCheckout(3)}
  ]);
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
    openTv();
  }else if(mode==='sitComputer'){
    playerState.player.position.set(503,0,491.45);
    playerState.player.rotation.y=Math.PI;
    playerState.seated=true;playerState.activity='computer';
    setPlayerSeated(playerState,true);
    startMiniGame();
  }else if(mode==='stand'){
    playerState.seated=false;
    setPlayerSeated(playerState,false);
    if(playerState.activity==='tv')playerState.player.position.set(492,0,496.6);
    else playerState.player.position.set(503,0,492.35);
    playerState.activity=null;
  }else if(mode==='kitchen'){
    showDialogue('Mutfak: Buzdolabında meyve, süt ve atıştırmalıklar var. Kendine küçük bir meyve tabağı hazırladın. Afiyet olsun!');
  }else if(mode==='bed'){
    showDialogue('Biraz dinlendin. Ev sessiz ve huzurlu. Hazır olduğunda tekrar keşfe çıkabilirsin.');
  }else if(mode==='read'){
    showDialogue('Kitap: Ada’nın Gizemi — Kıyıdaki eski deniz fenerinin ışığı her gece yanıp sönüyordu. Bir gün bu sırrı çözmeye karar verdin...');
  }else if(mode==='homeEnter'){
    playerState.player.position.set(500,0,510);
    insideHouse=true;
  }else if(mode==='homeExit'){
    playerState.player.position.set(8,0,-3.1);
    insideHouse=false;
  }else if(mode==='neighbor'&&targetItem){
    const neighborName=targetItem.id==='neighborA'?'Ayşe':targetItem.id==='neighborB'?'Mehmet':'Zeynep';
    showDialogue(neighborName+': Merhaba! Birazdan markete gidip alışveriş yapacağım. Sen de uğrarsan içeride görüşürüz.');
  }else if(mode==='marketEnter'){
    // Kapı paneli çarpışmayı korur; etkileşim oyuncuyu marketin içine geçirir.
    playerState.player.position.set(marketInterior.doorX,0,marketInterior.doorZ-2.8);
    insideMarket=true;
  }else if(mode==='marketExit'){
    playerState.player.position.set(marketInterior.exitX,0,marketInterior.exitZ);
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
      budget=shoppingList.reduce((sum,item)=>sum+prices[item.name]*item.quantity,0);
      wallet+=budget;totalSpent=0;questState='shopping';
      showDialogue('Anne: Alışveriş listenin toplamı ₺'+budget+'. Sana tam bu kadar para veriyorum. Listedeki ürünleri alıp kasada ödeyebilirsin.',[{label:'Tamam anne',say:'Tamam, listedeki ürünleri alacağım.',answer:'Anne: Kolay gelsin. Parayı dikkatli harca.'}]);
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
  }else if(mode==='postOffice'){
    showDialogue('Postane: Üç kargoyu sahiplerine dağıt. Her teslimat için ₺60 kazanırsın.',[
      {label:'Dağıtıma başla',say:'Kargoları dağıtacağım.',answer:'Postane: İlk paket hazır.',action:()=>startPostOfficeJob()},
      {label:'Daha sonra',say:'Daha sonra geleceğim.',answer:'Postane: Bekleriz.'}
    ]);
  }else if(mode==='barber'){
    showDialogue('Berber: Müşterimizin saçını sen kesmek ister misin? Üç adımı tamamla, ₺90 kazan.',[
      {label:'Müşteriyi tıraş et',say:'İşe başlayacağım.',answer:'Berber: Kolay gelsin.',action:()=>startBarberJob()},
      {label:'Daha sonra',say:'Sonra gelirim.',answer:'Berber: Tamam.'}
    ]);
  }else if(mode==='workshop'){
    showDialogue('Atölye: Bir bisikletin tamire ihtiyacı var. Dört adımı tamamla, ₺110 kazan.',[
      {label:'Tamire başla',say:'Bisikleti tamir edeceğim.',answer:'Atölye: Aletler tezgâhta.',action:()=>startWorkshopJob()},
      {label:'Daha sonra',say:'Sonra gelirim.',answer:'Atölye: Bekleriz.'}
    ]);
  }else if(mode==='jobPickup'){
    pickUpParcel();
  }else if(mode==='jobDeliver'){
    deliverParcel();
  }else if(mode==='jobFinish'){
    finishPostOfficeJob();
  }else if(mode==='barberStep'){
    completeBarberStep();
  }else if(mode==='workshopStep'){
    completeWorkshopStep();
  }else if(mode==='cashier'){
    const basketEntries=Object.entries(basket).filter(([,qty])=>qty>0);
    if(basketEntries.length){
      const returnChoices=basketEntries.map(([name,qty])=>({label:name+' × '+qty+' geri bırak',say:name+' ürününü geri bırakıyorum.',answer:'Kasiyer: Ürünü sepete geri ekledim.',action:()=>returnBasketItem(name)}));
      returnChoices.push({label:'Ödemeye geç',say:'Ödeme yapmak istiyorum.',answer:'Kasiyer: Kaç poşet istersin?',action:()=>askBagChoice()});
      showDialogue('Kasiyer: İstersen ürünleri geri bırakabilir veya ödemeye geçebilirsin.',returnChoices);
    }else if(questState==='none'&&Object.values(basket).every(qty=>qty<=0)){
      showDialogue('Kasiyer: Merhaba! Sepetinde ürün yok. Önce raflardan ürün seçebilirsin.', [{label:'Tamam',say:'Biraz alışveriş yapayım.',answer:'Kasiyer: Elbette, iyi alışverişler.'}]);
    }else if(questState==='return'&&Object.values(basket).every(qty=>qty<=0)){
      showDialogue('Kasiyer: İyi günler! Yine bekleriz.');
    }else{
      const itemCount=Object.values(basket).reduce((sum,qty)=>sum+qty,0);
      if(itemCount===0){
        showDialogue('Kasiyer: Sepetinde ürün yok. Ödeme alınmadı; raflardan ürün seçebilirsin.',[{label:'Teşekkürler',say:'Teşekkür ederim.',answer:'Kasiyer: İyi günler!'}]);
      }else{
        askBagChoice();
      }
    }
  }
  playerState.velocityY=0;
  playerState.onGround=true;
  setInteraction('','');
  refreshQuestPanel();
}

const activityPanel=document.getElementById('activityPanel'),activityTitle=document.getElementById('activityTitle'),activityHint=document.getElementById('activityHint');
const activityClose=document.getElementById('activityClose'),miniCanvas=document.getElementById('miniGameCanvas'),miniCtx=miniCanvas.getContext('2d');
const activityScore=document.getElementById('activityScore'),activityTime=document.getElementById('activityTime'),activityResult=document.getElementById('activityResult'),tvControls=document.getElementById('tvControls');
let miniFrame=0,miniLast=0,miniElapsed=0,miniScore=0,miniObjects=[],miniPlayerX=320,miniRunning=false,tvChannel=0;
function showActivity(title,hint,game=false){activityTitle.textContent=title;activityHint.textContent=hint;activityPanel.hidden=false;miniCanvas.hidden=!game;document.getElementById('activityInfo').hidden=!game;tvControls.hidden=game;activityResult.hidden=true;}
function closeActivity(){miniRunning=false;cancelAnimationFrame(miniFrame);activityPanel.hidden=true;}
activityClose.addEventListener('click',closeActivity);
function drawMiniGame(){
 const g=miniCtx,w=640,h=360,sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#07172f');sky.addColorStop(1,'#254b71');g.fillStyle=sky;g.fillRect(0,0,w,h);
 for(let i=0;i<55;i++){g.fillStyle=i%4?'#c8eaff':'#fff3b0';g.globalAlpha=.35+(i%5)*.12;g.fillRect((i*97)%w,(i*53)%h,2,2);}g.globalAlpha=1;
 g.fillStyle='#173b58';g.fillRect(0,h-42,w,42);g.fillStyle='#5a9c9a';g.fillRect(miniPlayerX-38,h-62,76,18);g.fillStyle='#b7e6d9';g.fillRect(miniPlayerX-30,h-48,60,8);
 for(const item of miniObjects){g.save();g.translate(item.x,item.y);g.rotate(item.spin);g.fillStyle='#ffe17b';g.beginPath();for(let i=0;i<10;i++){const r=i%2?7:16,a=-Math.PI/2+i*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();g.restore();}
 g.fillStyle='#fff';g.font='bold 18px Arial';g.fillText('YILDIZ YAKALA',20,30);g.font='14px Arial';g.fillStyle='#cdeaff';g.fillText('Sepeti hareket ettir, yıldızları yakala!',20,52);
}
function miniGameLoop(now){
 if(!miniRunning)return;const dt=Math.min((now-miniLast)/1000,.04);miniLast=now;miniElapsed+=dt;
 if(Math.random()<dt*1.7)miniObjects.push({x:22+Math.random()*596,y:-20,spin:0});
 for(const item of miniObjects){item.y+=145*dt;item.spin+=dt*2;}
 miniObjects=miniObjects.filter(item=>{if(item.y>280&&item.y<330&&Math.abs(item.x-miniPlayerX)<48){miniScore++;return false;}return item.y<390;});
 activityScore.textContent='Puan: '+miniScore+' / 15';activityTime.textContent='Süre: '+Math.max(0,Math.ceil(30-miniElapsed));drawMiniGame();
 if(miniScore>=15||miniElapsed>=30){miniRunning=false;activityResult.hidden=false;activityResult.textContent=miniScore>=15?'HARİKA! 15 yıldız topladın. Oyunu kazandın!':'Oyun bitti! '+miniScore+' yıldız topladın. Tekrar deneyebilirsin.';activityClose.textContent='OYUNU KAPAT';return;}
 miniFrame=requestAnimationFrame(miniGameLoop);
}
function startMiniGame(){showActivity('YILDIZ YAKALA','30 saniyede 15 yıldız topla. Fareyle veya parmağınla sepeti hareket ettir.',true);miniScore=0;miniElapsed=0;miniObjects=[];miniPlayerX=320;miniLast=performance.now();miniRunning=true;activityClose.textContent='ÇIKIŞ';drawMiniGame();miniFrame=requestAnimationFrame(miniGameLoop);}
miniCanvas.addEventListener('pointermove',event=>{if(!miniRunning)return;const rect=miniCanvas.getBoundingClientRect();miniPlayerX=Math.max(40,Math.min(600,(event.clientX-rect.left)/rect.width*640));});
miniCanvas.addEventListener('pointerdown',event=>{if(!miniRunning)return;miniCanvas.setPointerCapture(event.pointerId);const rect=miniCanvas.getBoundingClientRect();miniPlayerX=Math.max(40,Math.min(600,(event.clientX-rect.left)/rect.width*640));});
window.addEventListener('keydown',event=>{if(!miniRunning)return;if(event.key==='ArrowLeft'||event.key.toLowerCase()==='a'){miniPlayerX=Math.max(40,miniPlayerX-28);event.preventDefault();}if(event.key==='ArrowRight'||event.key.toLowerCase()==='d'){miniPlayerX=Math.min(600,miniPlayerX+28);event.preventDefault();}});
function openTv(){
 const channels=[['HABER','Ada belediyesi sahil yolunu yeniliyor. Hafta sonu meydanda küçük bir festival düzenlenecek.'],['DOĞA','Kıyıdaki deniz kaplumbağalarını ve adanın renkli kuşlarını izliyorsun.'],['ÇİZGİ FİLM','Minik bir robot, kayıp yıldızını bulmak için uzayda komik bir yolculuğa çıkıyor!']];
 showActivity('EV TELEVİZYONU','Kanal seçerek farklı yayınları izle.');
 function renderChannel(index){tvChannel=index;activityHint.textContent=channels[index][0];activityResult.hidden=false;activityResult.textContent=channels[index][1];}
 tvControls.querySelectorAll('button').forEach(button=>button.onclick=()=>renderChannel(Number(button.dataset.channel)));renderChannel(tvChannel);activityClose.textContent='TV’Yİ KAPAT';
}

interactionButton.addEventListener('pointerdown',e=>{e.preventDefault();interact();});
function actorCanMoveTo(mesh,x,z){
  const player=playerState.player.position;
  const minDistance=.86;
  const current=Math.hypot(mesh.position.x-player.x,mesh.position.z-player.z);
  const next=Math.hypot(x-player.x,z-player.z);
  if(next<minDistance && !(current<minDistance && next>current+.001))return false;
  return true;
}
function moveActor(mesh,x,z){
  if(actorCanMoveTo(mesh,x,z)){mesh.position.x=x;mesh.position.z=z;return true;}
  return false;
}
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
      moveActor(actor.mesh,actor.mesh.position.x+dx/distance*step,actor.mesh.position.z+dz/distance*step);
      actor.mesh.rotation.y=Math.atan2(dx,dz);
      const phase=(familyClocks.get(actor.id)||0)+delta*9;
      familyClocks.set(actor.id,phase);
      const legs=actor.mesh.userData.walkLegs||[];
      if(legs[0])legs[0].rotation.x=Math.sin(phase)*.42;
      if(legs[1])legs[1].rotation.x=-Math.sin(phase)*.42;
      const arms=actor.mesh.userData.walkArms||[];
      if(arms[0])arms[0].rotation.x=-Math.sin(phase)*.32;
      if(arms[1])arms[1].rotation.x=Math.sin(phase)*.32;
      actor.mesh.position.y=Math.abs(Math.sin(phase*2))*.035;
    }else{
      actor.waypointIndex=(actor.waypointIndex+1)%actor.waypoints.length;
      (actor.mesh.userData.walkLegs||[]).forEach(leg=>leg.rotation.x*=.65);
      actor.mesh.position.y=0;
    }
  }
}

function updateNeighbors(delta){
  const entry=marketInterior.entryX===undefined?{x:-13.4,z:7}: {x:marketInterior.entryX,z:marketInterior.entryZ};
  for(const neighbor of scene.userData.neighbors||[]){
    neighbor.timer-=delta;
    if(neighbor.phase==='home'){
      if(neighbor.timer<=0){neighbor.phase='toMarket';neighbor.waypointIndex=1;neighbor.mesh.visible=true;}
      else continue;
    }
    if(neighbor.phase==='toMarket'){
      const target=neighbor.route[neighbor.waypointIndex];
      const dx=target[0]-neighbor.mesh.position.x,dz=target[1]-neighbor.mesh.position.z,distance=Math.hypot(dx,dz);
      if(distance>.12){
        const step=Math.min(distance,neighbor.speed*delta);
        moveActor(neighbor.mesh,neighbor.mesh.position.x+dx/distance*step,neighbor.mesh.position.z+dz/distance*step);
        neighbor.mesh.rotation.y=Math.atan2(dx,dz);neighbor.walkPhase+=delta*9;
        const legs=neighbor.mesh.userData.walkLegs||[];if(legs[0])legs[0].rotation.x=Math.sin(neighbor.walkPhase)*.45;if(legs[1])legs[1].rotation.x=-Math.sin(neighbor.walkPhase)*.45;
        const arms=neighbor.mesh.userData.walkArms||[];if(arms[0])arms[0].rotation.x=-Math.sin(neighbor.walkPhase)*.34;if(arms[1])arms[1].rotation.x=Math.sin(neighbor.walkPhase)*.34;
        neighbor.mesh.position.y=Math.abs(Math.sin(neighbor.walkPhase*2))*.035;
      }else if(neighbor.waypointIndex<neighbor.route.length-1){neighbor.waypointIndex++;}
      else{
        neighbor.phase='shopping';neighbor.timer=13+Math.random()*9;neighbor.shopIndex=0;
        neighbor.mesh.position.set(596+Math.random()*8,0,505+Math.random()*2);
      }
    }else if(neighbor.phase==='shopping'){
      const route=neighbor.shoppingRoute,target=route[neighbor.shopIndex];
      if(target){
        const dx=target[0]-neighbor.mesh.position.x,dz=target[1]-neighbor.mesh.position.z,distance=Math.hypot(dx,dz);
        if(distance>.12){
          const step=Math.min(distance,neighbor.speed*delta);moveActor(neighbor.mesh,neighbor.mesh.position.x+dx/distance*step,neighbor.mesh.position.z+dz/distance*step);
          neighbor.mesh.rotation.y=Math.atan2(dx,dz);neighbor.walkPhase+=delta*8;
          const legs=neighbor.mesh.userData.walkLegs||[];if(legs[0])legs[0].rotation.x=Math.sin(neighbor.walkPhase)*.4;if(legs[1])legs[1].rotation.x=-Math.sin(neighbor.walkPhase)*.4;
          const arms=neighbor.mesh.userData.walkArms||[];if(arms[0])arms[0].rotation.x=-Math.sin(neighbor.walkPhase)*.3;if(arms[1])arms[1].rotation.x=Math.sin(neighbor.walkPhase)*.3;
        }else neighbor.shopIndex=(neighbor.shopIndex+1)%route.length;
      }
      if(neighbor.timer<=0){
        neighbor.phase='returning';neighbor.waypointIndex=neighbor.route.length-1;
        neighbor.mesh.position.set(entry.x,0,entry.z);
      }
    }else if(neighbor.phase==='returning'){
      const target=neighbor.route[neighbor.waypointIndex];
      const dx=target[0]-neighbor.mesh.position.x,dz=target[1]-neighbor.mesh.position.z,distance=Math.hypot(dx,dz);
      if(distance>.12){
        const step=Math.min(distance,neighbor.speed*delta);moveActor(neighbor.mesh,neighbor.mesh.position.x+dx/distance*step,neighbor.mesh.position.z+dz/distance*step);
        neighbor.mesh.rotation.y=Math.atan2(dx,dz);neighbor.walkPhase+=delta*9;
        const legs=neighbor.mesh.userData.walkLegs||[];if(legs[0])legs[0].rotation.x=Math.sin(neighbor.walkPhase)*.45;if(legs[1])legs[1].rotation.x=-Math.sin(neighbor.walkPhase)*.45;
      }else if(neighbor.waypointIndex>0){neighbor.waypointIndex--;}
      else{
        neighbor.phase='home';neighbor.timer=22+Math.random()*16;
        neighbor.mesh.position.set(neighbor.home[0],0,neighbor.home[1]);
        neighbor.mesh.visible=true;
      }
    }
  }
}

function updateMarketCustomers(delta){
  for(const customer of scene.userData.marketCustomers||[]){
    const [tx,tz]=customer.waypoints[customer.waypointIndex];
    const dx=tx-customer.mesh.position.x,dz=tz-customer.mesh.position.z;
    const distance=Math.hypot(dx,dz);
    if(distance>.08){
      const step=Math.min(distance,customer.speed*delta);
      moveActor(customer.mesh,customer.mesh.position.x+dx/distance*step,customer.mesh.position.z+dz/distance*step);
      customer.mesh.rotation.y=Math.atan2(dx,dz);
      customer.phase+=delta*8;
      const legs=customer.mesh.userData.walkLegs||[];if(legs[0])legs[0].rotation.x=Math.sin(customer.phase)*.4;if(legs[1])legs[1].rotation.x=-Math.sin(customer.phase)*.4;
      const arms=customer.mesh.userData.walkArms||[];if(arms[0])arms[0].rotation.x=-Math.sin(customer.phase)*.3;if(arms[1])arms[1].rotation.x=Math.sin(customer.phase)*.3;
      customer.mesh.position.y=Math.abs(Math.sin(customer.phase))*.025;
    }else{
      customer.waypointIndex=(customer.waypointIndex+1)%customer.waypoints.length;
      customer.mesh.position.y=0;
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
  if(insideMarket){
    for(const customer of scene.userData.marketCustomers||[]){
      actorColliders.push({type:'circle',x:customer.mesh.position.x,z:customer.mesh.position.z,radius:.44});
    }
  }
  for(const neighbor of scene.userData.neighbors||[]){
    const atMarket=neighbor.phase==='shopping';
    const inCurrentArea=neighbor.mesh.visible&&((insideMarket&&atMarket)||(!insideMarket&&!insideHouse&&!atMarket));
    if(inCurrentArea)actorColliders.push({type:'circle',x:neighbor.mesh.position.x,z:neighbor.mesh.position.z,radius:.43});
  }
  if(insideMarket&&scene.userData.cashier){
    const cashier=scene.userData.cashier;
    actorColliders.push({type:'circle',x:cashier.position.x,z:cashier.position.z,radius:.44});
  }
  const movement=playerState.seated?{x:0,forward:0,running:false}:controls.getMovement();
  updatePlayer(playerState,movement,controls.getCamera().yaw,delta,worldColliders.concat(actorColliders),0);
  if(insideHouse)updateFamily(delta);
  if(insideMarket)updateMarketCustomers(delta);
  updateNeighbors(delta);
  if(carriedParcel.visible){
    const offset=new THREE.Vector3(.52,1.0,.22).applyAxisAngle(new THREE.Vector3(0,1,0),playerState.player.rotation.y);
    carriedParcel.position.set(playerState.player.position.x+offset.x,playerState.player.position.y+offset.y,playerState.player.position.z+offset.z);
    carriedParcel.rotation.y=playerState.player.rotation.y;
  }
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
