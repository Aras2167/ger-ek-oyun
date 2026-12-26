import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function createWorld(scene) {
  const material = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness });
  const grass = material(0x70b85c), grassLight = material(0x8bc96a);
  const sand = material(0xe4cf96), trunk = material(0x80502f);
  const leaves = [material(0x267b48), material(0x3d9951), material(0x65ad55)];
  const stone = material(0x899393), wall = material(0xe4c99a);
  const roof = material(0xa94f3d), darkWood = material(0x68432d);
  const glass = new THREE.MeshStandardMaterial({ color:0x8bd5e8, roughness:.25 });
  const white = material(0xf4e8c9), pathMat = material(0xc5ad79);
  const colliders=[];

  const sea = new THREE.Mesh(new THREE.CircleGeometry(230,64), new THREE.MeshStandardMaterial({color:0x45a9c2,roughness:.35}));
  sea.rotation.x = -Math.PI/2; sea.position.y = -5.25; scene.add(sea);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(54,59,6,16),grass);
  island.position.y=-2.5; island.receiveShadow=true; scene.add(island);
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(56,60,1.5,16),sand);
  beach.position.y=-4.1; beach.receiveShadow=true; scene.add(beach);

  for(let i=0;i<13;i++){
    const a=i/13*Math.PI*2, r=35+(i%3)*4;
    const hill=new THREE.Mesh(new THREE.IcosahedronGeometry(7+(i%4)*1.5,1),i%2?grassLight:grass);
    hill.scale.set(1.35,.55,1.05); hill.position.set(Math.cos(a)*r,1,Math.sin(a)*r);
    hill.castShadow=true; hill.receiveShadow=true; scene.add(hill);
  }

  function addTree(x,z,s=1,variant=0){
    const group=new THREE.Group();
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.2*s,.32*s,2.1*s,7),trunk);
    stem.position.y=1.05*s; stem.castShadow=true; group.add(stem);
    for(let i=0;i<3;i++){
      const crown=variant===1
        ? new THREE.Mesh(new THREE.SphereGeometry((1.05-i*.12)*s,8,6),leaves[(i+variant)%3])
        : new THREE.Mesh(new THREE.ConeGeometry((1.35-i*.2)*s,1.75*s,7),leaves[(i+variant)%3]);
      crown.position.y=(2+i*.72)*s; crown.castShadow=true; group.add(crown);
    }
    group.position.set(x,0,z); group.rotation.y=(x*13+z*7)%6; scene.add(group);
    colliders.push({type:'circle',x,z,radius:1.45*s});
  }
  for(let i=0;i<78;i++){
    const a=Math.random()*Math.PI*2,r=15+Math.random()*33,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(Math.hypot(x-8,z+8)<9 || Math.hypot(x+18,z-10)<7) continue;
    addTree(x,z,.72+Math.random()*.65,i%3===0?1:0);
  }
  for(let i=0;i<28;i++){
    const a=Math.random()*Math.PI*2,r=9+Math.random()*42;
    const rx=Math.cos(a)*r,rz=Math.sin(a)*r;
    if(Math.hypot(rx+18,rz-10)<6) continue;
    const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.45+Math.random()*.75,0),stone);
    rock.position.set(rx,.05,rz); rock.rotation.set(Math.random(),Math.random(),Math.random());
    rock.scale.y=.65; rock.castShadow=true; scene.add(rock);
  }


  // Market dış cephesi: ön kapı açık, tabelası eve dönük.
  const market=new THREE.Group();
  const marketWall=material(0xf0dfbd), marketRed=material(0xc94f42), marketGreen=material(0x4f8a54);
  const marketYaw=2.18;
  market.rotation.y=marketYaw;
  const wallPart=(x,y,z,w,h,d,mat)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;market.add(o);return o;};
  wallPart(0,1.7,-2.5,7,3.4,.35,marketWall);
  wallPart(-3.5,1.7,0,.35,3.4,5,marketWall);
  wallPart(3.5,1.7,0,.35,3.4,5,marketWall);
  wallPart(-2.35,1.7,2.5,2.3,3.4,.35,marketWall);
  wallPart(2.35,1.7,2.5,2.3,3.4,.35,marketWall);
  wallPart(0,3.15,2.5,2.4,.5,.35,marketWall);
  wallPart(0,3.55,0,7.8,.35,5.8,marketRed);
  wallPart(0,2.75,3.15,7.5,.22,1.1,marketGreen);
  // Açık duran kapı kanadı ve kapı kasası.
  wallPart(-1.18,1.45,2.34,.16,2.9,.22,darkWood);
  wallPart(1.18,1.45,2.34,.16,2.9,.22,darkWood);
  const shopDoor=new THREE.Mesh(new THREE.BoxGeometry(1.9,2.65,.14),darkWood);
  shopDoor.position.set(-.88,1.32,1.72);shopDoor.rotation.y=-.75;shopDoor.castShadow=true;market.add(shopDoor);
  const doorGlass=new THREE.Mesh(new THREE.BoxGeometry(.95,.9,.04),glass);
  doorGlass.position.set(-.88,1.75,1.62);doorGlass.rotation.y=-.75;market.add(doorGlass);
  // MARKET yazılı, uzaktan okunabilen tabela.
  const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=128;
  const signCtx=signCanvas.getContext('2d');signCtx.fillStyle='#68432d';signCtx.fillRect(0,0,512,128);
  signCtx.fillStyle='#fff4d6';signCtx.font='bold 76px Arial';signCtx.textAlign='center';signCtx.textBaseline='middle';signCtx.fillText('MARKET',256,66);
  const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.8,1.05),new THREE.MeshBasicMaterial({map:signTexture}));
  sign.position.set(0,3.05,2.72);market.add(sign);
  // Vitrin kasaları ve ürün kasaları.
  for(let i=0;i<5;i++){
    const crate=new THREE.Mesh(new THREE.BoxGeometry(.65,.55,.65),i%2?marketGreen:marketRed);
    crate.position.set(-2+i, .45,3.35);crate.castShadow=true;market.add(crate);
  }
  market.position.set(-18,0,10);scene.add(market);
  const localToWorld=(lx,lz)=>({x:-18+lx*Math.cos(marketYaw)+lz*Math.sin(marketYaw),z:10-lx*Math.sin(marketYaw)+lz*Math.cos(marketYaw)});
  const addMarketCollider=(lx,lz,width,depth)=>{const p=localToWorld(lx,lz);colliders.push({type:'orientedRect',x:p.x,z:p.z,width,depth,yaw:marketYaw});};
  addMarketCollider(0,-2.5,7,.35);addMarketCollider(-3.5,0,.35,5);addMarketCollider(3.5,0,.35,5);
  addMarketCollider(-2.35,2.5,2.3,.35);addMarketCollider(2.35,2.5,2.3,.35);

  // Market içi: ayrı bir mekân, raflar, tek tek alınabilen ürünler ve kasa.
  const shopX=600,shopZ=500,shopFloor=material(0xc9b99b),shopInteriorWall=material(0xe8dfcf),shelfMat=material(0x80583b);
  const shopGround=new THREE.Mesh(new THREE.BoxGeometry(26,.5,20),shopFloor);shopGround.position.set(shopX,-.28,shopZ);shopGround.receiveShadow=true;scene.add(shopGround);
  const shopWall=(x,y,z,w,h,d)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),shopInteriorWall);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);};
  shopWall(shopX,3.5,shopZ-10,26,7,.5);shopWall(shopX-13,3.5,shopZ, .5,7,20);shopWall(shopX+13,3.5,shopZ,.5,7,20);
  // Ön cephede yalnızca kapı genişliğinde gerçek bir açıklık bırak.
  shopWall(shopX-6.975,3.5,shopZ+10,12.05,7,.5);
  shopWall(shopX+6.975,3.5,shopZ+10,12.05,7,.5);
  shopWall(shopX,4.825,shopZ+10,1.9,4.35,.5);
  const shopCeiling=new THREE.Mesh(new THREE.BoxGeometry(26,.4,20),material(0x6a5a49));shopCeiling.position.set(shopX,7.1,shopZ);scene.add(shopCeiling);
  // İçeriden de görünen giriş kapısı, açık kanat ve parlak kapı kasası.
  const innerDoor=new THREE.Mesh(new THREE.BoxGeometry(1.9,2.65,.14),darkWood);innerDoor.position.set(shopX-.9,1.35,shopZ+9.72);innerDoor.rotation.y=-.75;innerDoor.castShadow=true;scene.add(innerDoor);
  const innerFrameMat=material(0x68432d);
  for(const dx of [-1.05,1.05]){const post=new THREE.Mesh(new THREE.BoxGeometry(.16,3,.2),innerFrameMat);post.position.set(shopX+dx,1.5,shopZ+9.72);scene.add(post);}
  const topFrame=new THREE.Mesh(new THREE.BoxGeometry(2.55,.18,.2),innerFrameMat);topFrame.position.set(shopX,2.95,shopZ+9.72);scene.add(topFrame);
  const shelfPositions=[shopZ-4,shopZ+1.5];
  for(const z of shelfPositions){
    const rack=new THREE.Group();
    const back=new THREE.Mesh(new THREE.BoxGeometry(11,2.5,.22),shelfMat);back.position.y=1.25;rack.add(back);
    for(const y of [.65,1.55,2.35]){const plank=new THREE.Mesh(new THREE.BoxGeometry(11,.14,1.05),darkWood);plank.position.set(0,y,.35);plank.castShadow=true;rack.add(plank);}
    rack.position.set(shopX,0,z);scene.add(rack);
  }
  const productColors=[0xd69a36,0x8bc8e8,0xf0e6c9,0xd94b3d,0xe7c44d,0xf2a4b4,0xd6b58b,0xc7a56b,0xe8d05c,0x58a9d4,0xe8e1cf,0x9c7446,0x4d9b55,0xef8c36];
  const productNames=['Ekmek','Süt','Yumurta','Elma','Peynir','Domates','Makarna','Pirinç','Muz','Su','Yoğurt','Patates','Salatalık','Portakal'];
  const marketItems=[];
  productNames.forEach((name,i)=>{
    const row=i<7?0:1,col=i%7,x=shopX-4.8+col*1.6,z=shelfPositions[row]+(row===0?.72:.72);
    const group=new THREE.Group();
    const box=new THREE.Mesh(new THREE.BoxGeometry(.72,.72,.72),material(productColors[i]));box.position.y=.45;box.castShadow=true;group.add(box);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(.74,.12,.74),white);cap.position.y=.84;group.add(cap);
    group.position.set(x,1.65,z);
    const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=64;
    const labelCtx=labelCanvas.getContext('2d');labelCtx.fillStyle='#49372b';labelCtx.fillRect(0,0,256,64);
    labelCtx.fillStyle='#fff8e8';labelCtx.font='bold 30px Arial';labelCtx.textAlign='center';labelCtx.textBaseline='middle';labelCtx.fillText(name,128,33);
    const labelTexture=new THREE.CanvasTexture(labelCanvas);labelTexture.colorSpace=THREE.SRGBColorSpace;
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTexture,transparent:true,depthWrite:false}));
    label.position.set(0,1.2,0);label.scale.set(1.35,.34,1);group.add(label);
    scene.add(group);
    marketItems.push({name,mesh:group,position:new THREE.Vector3(x,0,z),collected:false});
  });
  // Rafların arka panelleri çarpışmalı; ürünlere ön taraftan yaklaşılır.
  for(const z of shelfPositions){
    colliders.push({type:'rect',minX:shopX-5.5,maxX:shopX+5.5,minZ:z-.12,maxZ:z+.12});
  }
  // Kasa ve kasiyer.
  const till=new THREE.Mesh(new THREE.BoxGeometry(4,1.15,1.5),darkWood);till.position.set(shopX+7,.58,shopZ-6);till.castShadow=true;scene.add(till);
  const tillTop=new THREE.Mesh(new THREE.BoxGeometry(4.1,.12,1.6),material(0x4c3428));tillTop.position.set(shopX+7,1.2,shopZ-6);scene.add(tillTop);
  const cashier=new THREE.Group();
  const cashierBody=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.9,4,8),material(0x3b7c9d));cashierBody.position.y=1.1;cashier.add(cashierBody);
  const cashierHead=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),material(0xe9b995));cashierHead.position.y=2;cashier.add(cashierHead);
  cashier.position.set(shopX+7,0,shopZ-4.5);cashier.rotation.y=Math.PI;scene.add(cashier);
  const shopLight=new THREE.PointLight(0xffe2b0,110,38,2);shopLight.position.set(shopX,6,shopZ);scene.add(shopLight);
  scene.userData.marketItems=marketItems;
  const marketEntry=localToWorld(0,5.3);\n  scene.userData.marketInterior={x:shopX,z:shopZ,doorX:shopX,doorZ:shopZ+7.5,entryX:marketEntry.x,entryZ:marketEntry.z,cashierX:shopX+7,cashierZ:shopZ-4.5};
  // İç market duvarları ve kapı boşluğu için çarpışma sınırları.
  colliders.push(
    {type:'rect',minX:shopX-13.3,maxX:shopX-12.7,minZ:shopZ-10,maxZ:shopZ+10},
    {type:'rect',minX:shopX+12.7,maxX:shopX+13.3,minZ:shopZ-10,maxZ:shopZ+10},
    {type:'rect',minX:shopX-13,maxX:shopX+13,minZ:shopZ-10.3,maxZ:shopZ-9.7},
    {type:'rect',minX:shopX-13,maxX:shopX-.95,minZ:shopZ+9.7,maxZ:shopZ+10.3},
    {type:'rect',minX:shopX+.95,maxX:shopX+13,minZ:shopZ+9.7,maxZ:shopZ+10.3}
  );

  // Ana adadaki ev: kapısı kapalı, yalnızca etkileşimle girilebilir.
  const cabin=new THREE.Group();
  // Dış duvarları ayrı parçalar halinde kur: kapı boşluğu gerçekten açık kalsın.
  const cabinFloor=new THREE.Mesh(new THREE.BoxGeometry(6,.2,5),wall);
  cabinFloor.position.y=-.1;cabinFloor.receiveShadow=true;cabin.add(cabinFloor);
  const cabinWall=(x,y,z,w,h,d)=>{
    const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wall);
    part.position.set(x,y,z);part.castShadow=true;part.receiveShadow=true;cabin.add(part);
  };
  cabinWall(0,1.8,-2.5,6,3.6,.18);
  cabinWall(-2.91,1.8,0,.18,3.6,5);
  cabinWall(2.91,1.8,0,.18,3.6,5);
  cabinWall(-1.8375,1.8,2.5,2.325,3.6,.18);
  cabinWall(1.8375,1.8,2.5,2.325,3.6,.18);
  cabinWall(0,3.05,2.5,1.35,1.1,.18);
  const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(4.8,2.8,4),roof);
  roofMesh.rotation.y=Math.PI/4; roofMesh.position.y=4.7; roofMesh.castShadow=true; cabin.add(roofMesh);
  const door=new THREE.Mesh(new THREE.BoxGeometry(1.35,2.5,.12),darkWood);
  door.position.set(0,1.25,2.38); cabin.add(door);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),white);
  knob.position.set(.48,1.2,2.48); cabin.add(knob);
  for(const x of [-1.8,1.8]){
    const frame=new THREE.Mesh(new THREE.BoxGeometry(1.25,1.15,.16),darkWood);
    frame.position.set(x,2.15,2.58); cabin.add(frame);
    const pane=new THREE.Mesh(new THREE.BoxGeometry(1.02,.92,.18),glass);
    pane.position.set(x,2.15,2.61); cabin.add(pane);
    const v=new THREE.Mesh(new THREE.BoxGeometry(.07,1,.2),white);
    v.position.set(x,2.15,2.72); cabin.add(v);
    const h=new THREE.Mesh(new THREE.BoxGeometry(1,.07,.2),white);
    h.position.set(x,2.15,2.72); cabin.add(h);
  }
  const chimney=new THREE.Mesh(new THREE.BoxGeometry(.7,2,.7),material(0x87584a));
  chimney.position.set(1.7,5.1,-1); chimney.castShadow=true; cabin.add(chimney);
  cabin.position.set(8,0,-8); scene.add(cabin);
  // Evin tüm dış duvarları kapalıdır.
  colliders.push(
    {type:'rect',minX:4.65,maxX:5.15,minZ:-10.75,maxZ:-5.25},
    {type:'rect',minX:10.85,maxX:11.35,minZ:-10.75,maxZ:-5.25},
    {type:'rect',minX:5.0,maxX:11.0,minZ:-10.75,maxZ:-10.25},
    {type:'rect',minX:5.0,maxX:7.325,minZ:-5.75,maxZ:-5.25},
    {type:'rect',minX:8.675,maxX:11.0,minZ:-5.75,maxZ:-5.25}
  );

  // Ana adadan çok uzakta bulunan, daha geniş ayrı ev içi alanı.
  const interiorX=500, interiorZ=500;
  const interiorFloor=new THREE.Mesh(new THREE.BoxGeometry(36,.5,28),material(0x9b7957));
  interiorFloor.position.set(interiorX,-.28,interiorZ); interiorFloor.receiveShadow=true; scene.add(interiorFloor);
  const interiorWall=material(0xd8c6a7), interiorTrim=material(0x76523b);
  const addInteriorWall=(x,y,z,w,h,d)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),interiorWall);
    mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; scene.add(mesh);
  };
  // İç mekânın tüm duvarları kapalıdır; dışarı çıkış etkileşim tuşuyla yapılır.
  addInteriorWall(interiorX,3.5,interiorZ-14,36,7,.6);
  addInteriorWall(interiorX-18,3.5,interiorZ, .6,7,28);
  addInteriorWall(interiorX+18,3.5,interiorZ, .6,7,28);
  addInteriorWall(interiorX-9.3375,3.5,interiorZ+14,17.325,7,.6);
  addInteriorWall(interiorX+9.3375,3.5,interiorZ+14,17.325,7,.6);
  addInteriorWall(interiorX,3.05,interiorZ+14,1.35,1.1,.6);
  const insideExitDoor=new THREE.Mesh(new THREE.BoxGeometry(1.35,2.5,.12),interiorTrim);
  insideExitDoor.position.set(interiorX,1.25,interiorZ+13.68);scene.add(insideExitDoor);
  const insideDoorKnob=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),white);insideDoorKnob.position.set(interiorX+.48,1.2,interiorZ+13.55);scene.add(insideDoorKnob);
  // Büyük odanın tavanı, dekorları ve sıcak aydınlatması.
  const ceiling=new THREE.Mesh(new THREE.BoxGeometry(36,.5,28),material(0x554638));
  ceiling.position.set(interiorX,7.25,interiorZ); scene.add(ceiling);
  const rug=new THREE.Mesh(new THREE.BoxGeometry(13,.08,8),material(0x9e493d));
  rug.position.set(interiorX,0,interiorZ); scene.add(rug);
  const sofa=new THREE.Mesh(new THREE.BoxGeometry(7,1.2,2.2),material(0x416d70));
  sofa.position.set(interiorX-8,.65,interiorZ-6); sofa.castShadow=true; scene.add(sofa);
  const table=new THREE.Mesh(new THREE.BoxGeometry(4,.35,2.5),interiorTrim);
  table.position.set(interiorX,1.1,interiorZ-5); table.castShadow=true; scene.add(table);
  const bed=new THREE.Mesh(new THREE.BoxGeometry(6,.8,8),material(0xeee2c9));
  bed.position.set(interiorX+10,.45,interiorZ+5); bed.castShadow=true; scene.add(bed);
  const bedHead=new THREE.Mesh(new THREE.BoxGeometry(6,2,.35),interiorTrim);
  bedHead.position.set(interiorX+10,1.2,interiorZ+9); scene.add(bedHead);
  const shelf=new THREE.Mesh(new THREE.BoxGeometry(5,4,.8),interiorTrim);
  shelf.position.set(interiorX-13,2,interiorZ+5); scene.add(shelf);

  // Anne karakteri: evin içinde oyuncuyu market görevine yönlendirir.
  const mom=new THREE.Group();
  const momSkin=material(0xe9b995), momHair=material(0x49352d), momClothes=material(0x8b6bb0), momApron=material(0xf0dfc4);
  const momBody=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.95,4,8),momClothes);
  momBody.position.y=1.15; momBody.castShadow=true; mom.add(momBody);
  const momHead=new THREE.Mesh(new THREE.SphereGeometry(.38,12,10),momSkin);
  momHead.position.y=2.05; momHead.castShadow=true; mom.add(momHead);
  const momHairCap=new THREE.Mesh(new THREE.SphereGeometry(.4,10,8,0,Math.PI*2,0,Math.PI*.72),momHair);
  momHairCap.position.y=2.18; mom.add(momHairCap);
  const apronMesh=new THREE.Mesh(new THREE.BoxGeometry(.62,.85,.12),momApron);
  apronMesh.position.set(0,1.12,.43); mom.add(apronMesh);
  for(const x of [-.2,.2]){
    const leg=new THREE.Mesh(new THREE.BoxGeometry(.2,.55,.22),darkWood);
    leg.position.set(x,.32,0); mom.add(leg);
  }
  mom.position.set(506,0,500); mom.rotation.y=-Math.PI/2; scene.add(mom);

  const warmLight=new THREE.PointLight(0xffd69a,95,55,2);
  warmLight.position.set(interiorX,5.8,interiorZ); scene.add(warmLight);
  const interiorLamp=new THREE.Mesh(new THREE.SphereGeometry(.45,10,8),material(0xffe4a8));
  interiorLamp.position.set(interiorX,6.3,interiorZ); scene.add(interiorLamp);
  // İç mekân duvarları ve çıkışın iki yanındaki kısa duvarlar.
  colliders.push(
    {type:'rect',minX:interiorX-18.3,maxX:interiorX-17.7,minZ:interiorZ-14,maxZ:interiorZ+14},
    {type:'rect',minX:interiorX+17.7,maxX:interiorX+18.3,minZ:interiorZ-14,maxZ:interiorZ+14},
    {type:'rect',minX:interiorX-18,maxX:interiorX+18,minZ:interiorZ-14.3,maxZ:interiorZ-13.7},
    {type:'rect',minX:interiorX-18,maxX:interiorX-.675,minZ:interiorZ+13.7,maxZ:interiorZ+14.3},
    {type:'rect',minX:interiorX+.675,maxX:interiorX+18,minZ:interiorZ+13.7,maxZ:interiorZ+14.3}
  );

  const cloudMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
  for(let i=0;i<9;i++){
    const cloud=new THREE.Group();
    for(let j=0;j<4;j++){
      const puff=new THREE.Mesh(new THREE.IcosahedronGeometry(1.7+(j%2)*.35,1),cloudMaterial);
      puff.position.set((j-1.5)*1.5,Math.sin(j)*.35,Math.cos(j)*.25); cloud.add(puff);
    }
    cloud.position.set(-65+i*17,25+(i%3)*4,-45-(i%2)*22);
    cloud.scale.setScalar(.8+(i%3)*.18); scene.add(cloud);
  }
  return colliders;
}