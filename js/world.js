import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function createWorld(scene) {
  const material = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness });
  const makeSurfaceTexture=(base,detail,count)=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
    const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
    for(let i=0;i<count;i++){
      const x=Math.random()*512,y=Math.random()*512;
      ctx.globalAlpha=.08+Math.random()*.16;ctx.fillStyle=detail;
      ctx.beginPath();ctx.ellipse(x,y,1+Math.random()*3,1+Math.random()*2,Math.random()*Math.PI,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(12,12);texture.anisotropy=8;texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
  };
  const makeTileTexture=()=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#cfcfc7';ctx.fillRect(0,0,512,512);
    const size=128;
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){
      ctx.fillStyle=(x+y)%2?'#d8d8d0':'#c9cbc5';ctx.fillRect(x*size+2,y*size+2,size-4,size-4);
      ctx.strokeStyle='#aaa99f';ctx.lineWidth=3;ctx.strokeRect(x*size+2,y*size+2,size-4,size-4);
    }
    const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(5,4);texture.anisotropy=8;texture.colorSpace=THREE.SRGBColorSpace;return texture;
  };
  const makeWoodTexture=()=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#b58a60';ctx.fillRect(0,0,512,512);
    for(let y=0;y<512;y+=64){ctx.fillStyle=y%128?'#bd946b':'#a97d55';ctx.fillRect(0,y,512,62);ctx.strokeStyle='#805c40';ctx.lineWidth=2;ctx.strokeRect(0,y,512,62);}
    for(let i=0;i<90;i++){ctx.strokeStyle='rgba(75,48,29,.13)';ctx.lineWidth=1;const y=Math.random()*512;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(150,y-5,330,y+5,512,y);ctx.stroke();}
    const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(3,2);texture.anisotropy=8;texture.colorSpace=THREE.SRGBColorSpace;return texture;
  };
  const grass = material(0xffffff), grassLight = material(0x8bc96a);
  grass.map=makeSurfaceTexture('#79b963','#315d32',2600);grass.needsUpdate=true;
  const sand = material(0xe4cf96);sand.map=makeSurfaceTexture('#d9c18a','#8c7048',1500);sand.needsUpdate=true;
  const trunk = material(0x80502f);
  const leaves = [material(0x267b48), material(0x3d9951), material(0x65ad55)];
  const stone = material(0x899393), wall = material(0xe4c99a);
  const roof = material(0xa94f3d), darkWood = material(0x68432d);
  const glass = new THREE.MeshStandardMaterial({ color:0x8bd5e8, roughness:.25 });
  const white = material(0xf4e8c9), pathMat = material(0xc5ad79);
  const colliders=[];

  const sea = new THREE.Mesh(new THREE.CircleGeometry(230,128), new THREE.MeshStandardMaterial({color:0x45a9c2,roughness:.35}));
  sea.rotation.x = -Math.PI/2; sea.position.y = -5.25; scene.add(sea);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(73,78,6,160,3),grass);
  island.position.y=-3; island.receiveShadow=true; scene.add(island);
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(75,79,1.5,160,3),sand);
  beach.position.y=-4.1; beach.receiveShadow=true; scene.add(beach);
  // Güvenli başlangıç alanı: oyuncunun doğduğu merkezde düz ve görünür zemin.
  const spawnPad=new THREE.Mesh(new THREE.CircleGeometry(8,32),grassLight);
  spawnPad.rotation.x=-Math.PI/2;spawnPad.position.set(0,.005,0);spawnPad.receiveShadow=true;scene.add(spawnPad);


  // Mahallede ağaç yoğunluğu azaltıldı; yerine farklı işlevlerde yeni binalar eklendi.
  const addCommunityBuilding=(x,z,{wallColor=0xd9c7a2,roofColor=0x8c5140,sign='MAHALLE'}={})=>{
    const g=new THREE.Group();
    const wallMat=material(wallColor,.92),roofMat=material(roofColor,.78),frameMat=material(0x5b4030,.8);
    wallMat.map=makeSurfaceTexture('#d9cbb2','#927d62',900);wallMat.needsUpdate=true;
    const glassMat=new THREE.MeshPhysicalMaterial({color:0x8bcbdc,roughness:.16,metalness:.08,clearcoat:1,clearcoatRoughness:.12});
    const part=(geo,mat,px,py,pz)=>{const o=new THREE.Mesh(geo,mat);o.position.set(px,py,pz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
    part(new THREE.BoxGeometry(7,3.6,6),wallMat,0,1.8,0);
    part(new THREE.BoxGeometry(7.7,.35,6.7),roofMat,0,3.78,0);
    part(new THREE.BoxGeometry(7.82,.16,6.82),frameMat,0,3.57,0);
    part(new THREE.BoxGeometry(7.45,.12,6.45),material(0xf0e5d0),0,3.42,0);
    part(new THREE.BoxGeometry(1.55,.22,.72),material(0x9a8a72),0,.11,3.28);
    part(new THREE.BoxGeometry(1.28,2.45,.15),frameMat,0,1.23,3.06);
    part(new THREE.BoxGeometry(1.08,2.25,.08),material(0x8a5739),0,1.2,3.15);
    part(new THREE.BoxGeometry(.78,.72,.025),glassMat,0,1.82,3.205);
    part(new THREE.SphereGeometry(.055,12,10),material(0xd9b56d,.35),.38,1.12,3.23);
    for(const wx of [-2.25,2.25]){
      part(new THREE.BoxGeometry(1.58,1.3,.16),frameMat,wx,2.15,3.08);
      part(new THREE.BoxGeometry(1.32,1.04,.06),glassMat,wx,2.17,3.18);
      part(new THREE.BoxGeometry(1.45,.1,.22),material(0xf2e5ce),wx,1.55,3.18);
      part(new THREE.BoxGeometry(.1,1.12,.12),frameMat,wx,2.17,3.23);
      part(new THREE.BoxGeometry(1.38,.09,.12),frameMat,wx,2.17,3.23);
      part(new THREE.BoxGeometry(.12,1.18,.14),material(0xe9ddc7),wx-.72,2.16,3.18);
      part(new THREE.BoxGeometry(.12,1.18,.14),material(0xe9ddc7),wx+.72,2.16,3.18);
    }
    for(const cx of [-3.38,3.38])part(new THREE.BoxGeometry(.18,3.48,.2),material(0xf0e2c8),cx,1.8,3.03);
    part(new THREE.BoxGeometry(2.15,.16,1.05),roofMat,0,2.75,3.65);
    for(const px of [-.88,.88])part(new THREE.BoxGeometry(.1,.95,.1),frameMat,px,2.25,4.05);
    for(const lx of [-2.75,2.75]){
      part(new THREE.BoxGeometry(.24,.34,.18),frameMat,lx,2.95,3.2);
      const glow=new THREE.PointLight(0xffd99a,5,7,2);glow.position.set(x+lx,2.95,z+3.65);scene.add(glow);
      part(new THREE.SphereGeometry(.09,12,8),new THREE.MeshBasicMaterial({color:0xffe2a8}),lx,2.96,3.31);
    }
    part(new THREE.BoxGeometry(3.1,.62,.16),material(0x245b49),0,3.15,3.12);
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#245b49';ctx.fillRect(0,0,768,192);
    ctx.strokeStyle='#d7bd83';ctx.lineWidth=9;ctx.strokeRect(9,9,750,174);
    ctx.fillStyle='#fff4d8';ctx.font='bold 62px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(sign,384,99);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
    const label=new THREE.Mesh(new THREE.PlaneGeometry(2.9,.5),new THREE.MeshBasicMaterial({map:tex,transparent:true}));label.position.set(0,3.15,3.215);g.add(label);
    const forecourt=new THREE.Mesh(new THREE.BoxGeometry(9.2,.12,3.5),material(0xb7b1a3));forecourt.position.set(0,.02,5.05);forecourt.receiveShadow=true;g.add(forecourt);
    for(const px of [-3.55,3.55]){
      part(new THREE.BoxGeometry(.8,.38,1.05),material(0x986b4b),px,.28,5.05);
      const shrub=part(new THREE.SphereGeometry(.42,18,14),material(px<0?0x3d824b:0x4b9657),px,.72,5.05);shrub.scale.set(1,.72,1);
    }
    g.position.set(x,0,z);scene.add(g);
    colliders.push({type:'rect',minX:x-3.65,maxX:x+3.65,minZ:z-3.15,maxZ:z+3.15});
    return g;
  };
  addCommunityBuilding(-42,-12,{wallColor:0xe1d2b5,roofColor:0x3c7e83,sign:'POSTANE'});
  addCommunityBuilding(-43,22,{wallColor:0xd5c5a8,roofColor:0x9a5846,sign:'BERBER'});
  addCommunityBuilding(7,-49,{wallColor:0xc6d1d0,roofColor:0x4b718c,sign:'ATÖLYE'});
  const barberChair=new THREE.Group();
  const chairMat=material(0x292b35),chairMetal=material(0x8a969a);
  const chairPart=(geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;barberChair.add(o);};
  chairPart(new THREE.CylinderGeometry(.12,.16,.75,16),chairMetal,0,.42,0);
  chairPart(new THREE.BoxGeometry(1.05,.22,.9),chairMat,0,.88,0);
  chairPart(new THREE.BoxGeometry(1.05,1.15,.2),chairMat,0,1.48,-.34);
  chairPart(new THREE.BoxGeometry(.18,.65,.85),chairMat,-.56,1.15,0);
  chairPart(new THREE.BoxGeometry(.18,.65,.85),chairMat,.56,1.15,0);
  barberChair.position.set(-43,0,28.5);scene.add(barberChair);
  const repairBench=new THREE.Group();
  const benchTop=new THREE.Mesh(new THREE.BoxGeometry(2.6,.18,1.05),material(0x795036));benchTop.position.y=1.05;benchTop.castShadow=true;repairBench.add(benchTop);
  for(const x of [-1,1])for(const z of [-.36,.36]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.14,1,.14),material(0x49372c));leg.position.set(x, .5,z);leg.castShadow=true;repairBench.add(leg);}
  const toolBox=new THREE.Mesh(new THREE.BoxGeometry(.62,.42,.48),material(0x315b83));toolBox.position.set(.72,1.34,0);toolBox.castShadow=true;repairBench.add(toolBox);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.34,.09,10,24),material(0x20252a));wheel.position.set(-.55,1.42,0);wheel.rotation.y=Math.PI/2;wheel.castShadow=true;repairBench.add(wheel);
  repairBench.position.set(7,0,-42.1);scene.add(repairBench);
  scene.userData.jobBuildings={postOffice:{x:-42,z:-7.7},barber:{x:-43,z:26.2},workshop:{x:7,z:-45.3}};

  // Araç yollarının ve görüş alanının açık kalması için çevredeki büyük yeşil tepeler kaldırıldı.

  function addTree(x,z,s=1,variant=0){
    const group=new THREE.Group();
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.2*s,.32*s,2.1*s,24,2),trunk);
    stem.position.y=1.05*s; stem.castShadow=true; group.add(stem);
    for(let i=0;i<3;i++){
      const crown=variant===1
        ? new THREE.Mesh(new THREE.SphereGeometry((1.05-i*.12)*s,32,24),leaves[(i+variant)%3])
        : new THREE.Mesh(new THREE.SphereGeometry((1.08-i*.13)*s,28,20),leaves[(i+variant)%3]);
      crown.position.set((i%2===0?-.16:.16)*s,(2+i*.58)*s,(i===1?.12:0)*s);
      crown.scale.set(1.08,.88,1.02);crown.castShadow=true;group.add(crown);
    }
    group.position.set(x,0,z); group.rotation.y=(x*13+z*7)%6; scene.add(group);
    colliders.push({type:'circle',x,z,radius:1.45*s});
  }
  for(let i=0;i<64;i++){
    const a=Math.random()*Math.PI*2,r=15+Math.random()*48,x=Math.cos(a)*r,z=Math.sin(a)*r;
    const roadDx=x-39,roadDz=z-37,roadAlong=roadDx*Math.sin(2.05)+roadDz*Math.cos(2.05),roadAcross=roadDx*Math.cos(2.05)-roadDz*Math.sin(2.05);
    if(Math.hypot(x-8,z+8)<9 || Math.hypot(x+18,z-10)<7 || Math.hypot(x+12,z+19)<7 || Math.hypot(x-22,z+17)<7 || Math.hypot(x-25,z-12)<7 || (Math.abs(roadAlong)<30&&Math.abs(roadAcross)<7.5)) continue;
    addTree(x,z,.72+Math.random()*.65,i%3===0?1:0);
  }
  for(let i=0;i<30;i++){
    const a=Math.random()*Math.PI*2,r=9+Math.random()*58;
    const rx=Math.cos(a)*r,rz=Math.sin(a)*r;
    const roadDx=rx-39,roadDz=rz-37,roadAlong=roadDx*Math.sin(2.05)+roadDz*Math.cos(2.05),roadAcross=roadDx*Math.cos(2.05)-roadDz*Math.sin(2.05);
    if(Math.hypot(rx+18,rz-10)<6 || (Math.abs(roadAlong)<30&&Math.abs(roadAcross)<7.5)) continue;
    const rock=new THREE.Mesh(new THREE.SphereGeometry(.58+Math.random()*.45,28,20),stone);
    rock.position.set(rx,.05,rz); rock.rotation.set(Math.random(),Math.random(),Math.random());
    rock.scale.set(.85+Math.random()*.5,.48+Math.random()*.35,.85+Math.random()*.5); rock.castShadow=true; scene.add(rock);
    colliders.push({type:'circle',x:rx,z:rz,radius:.18,jumpable:true,height:.72});
  }


  // Market dış cephesi: giriş etkileşimle açılır; kapı boşluğu kapı paneliyle tamamen kapalıdır.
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
  // Dış kapı: iç kapıyla aynı ölçüde, duvar açıklığını tamamen kapatır.
  const marketDoorWidth=2.1,marketDoorHeight=2.65,marketDoorThickness=.14;
  const shopDoor=new THREE.Mesh(new THREE.BoxGeometry(marketDoorWidth,marketDoorHeight,marketDoorThickness),darkWood);
  shopDoor.position.set(0,marketDoorHeight/2,2.48);shopDoor.castShadow=true;market.add(shopDoor);
  const doorGlass=new THREE.Mesh(new THREE.BoxGeometry(.95,.9,.04),glass);
  doorGlass.position.set(0,1.75,2.39);market.add(doorGlass);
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
  addMarketCollider(0,2.5,2.1,.35);

  // Büyük market içi: raflar yalnızca iki yan duvarda, orta alan tamamen açık.
  const shopX=600,shopZ=500,shopFloor=material(0xffffff),shopInteriorWall=material(0xf0ece3),shelfMat=material(0x80583b);
  shopFloor.map=makeTileTexture();shopFloor.roughness=.88;shopFloor.needsUpdate=true;
  shopInteriorWall.map=makeSurfaceTexture('#eeeae1','#b9b4a9',650);shopInteriorWall.needsUpdate=true;
  const shopGround=new THREE.Mesh(new THREE.BoxGeometry(42,.5,32),shopFloor);shopGround.position.set(shopX,-.28,shopZ);shopGround.receiveShadow=true;scene.add(shopGround);
  const shopWall=(x,y,z,w,h,d,mat=shopInteriorWall)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);};
  shopWall(shopX,3.5,shopZ-16,42,7,.5);
  shopWall(shopX-21,3.5,shopZ,.5,7,32);shopWall(shopX+21,3.5,shopZ,.5,7,32);
  shopWall(shopX-11.025,3.5,shopZ+16,19.95,7,.5);shopWall(shopX+11.025,3.5,shopZ+16,19.95,7,.5);
  shopWall(shopX,4.825,shopZ+16,2.1,4.35,.5);
  const shopCeiling=new THREE.Mesh(new THREE.BoxGeometry(42,.4,32),material(0xe7e3d9));shopCeiling.position.set(shopX,7.1,shopZ);shopCeiling.receiveShadow=true;scene.add(shopCeiling);
  // Markette tavana gömülü geniş, yumuşak ışık panelleri.
  for(const lx of [-12,0,12]){
    const panel=new THREE.Mesh(new THREE.BoxGeometry(5,.08,2.2),new THREE.MeshBasicMaterial({color:0xfff4d8}));
    panel.position.set(shopX+lx,6.86,shopZ-1);scene.add(panel);
    const panelLight=new THREE.PointLight(0xffefd0,42,18,2);panelLight.position.set(shopX+lx,6.45,shopZ-1);scene.add(panelLight);
  }
  // İç kapı dış kapıyla birebir aynı ölçüdedir ve açıklığı tamamen kapatır.
  const innerDoor=new THREE.Mesh(new THREE.BoxGeometry(marketDoorWidth,marketDoorHeight,marketDoorThickness),darkWood);
  innerDoor.position.set(shopX,marketDoorHeight/2,shopZ+15.72);innerDoor.castShadow=true;scene.add(innerDoor);
  const innerDoorGlass=new THREE.Mesh(new THREE.BoxGeometry(.95,.9,.04),glass);
  innerDoorGlass.position.set(shopX,1.75,shopZ+15.63);scene.add(innerDoorGlass);
  const innerFrameMat=material(0x68432d);
  for(const dx of [-1.15,1.15]){const post=new THREE.Mesh(new THREE.BoxGeometry(.16,3,.2),innerFrameMat);post.position.set(shopX+dx,1.5,shopZ+15.72);scene.add(post);}
  const topFrame=new THREE.Mesh(new THREE.BoxGeometry(2.4,.18,.2),innerFrameMat);topFrame.position.set(shopX,2.95,shopZ+15.72);scene.add(topFrame);
  const productNames=['Ekmek','Süt','Yumurta','Elma','Peynir','Domates','Makarna','Pirinç','Muz','Su','Yoğurt','Patates','Salatalık','Portakal'];
  const productPrices=[18,32,45,12,58,16,28,35,14,10,30,15,13,17];
  const productUnits=['adet','şişe','adet','kg','kg','kg','paket','kg','kg','şişe','adet','kg','kg','kg'];
  const productColors=[0xd69a36,0x8bc8e8,0xf0e6c9,0xd94b3d,0xe7c44d,0xf2a4b4,0xd6b58b,0xc7a56b,0xe8d05c,0x58a9d4,0xe8e1cf,0x9c7446,0x4d9b55,0xef8c36];
  const marketItems=[];
  const makeShelf=(side)=>{
    const x=shopX+side*18.6;
    const rack=new THREE.Group();
    const back=new THREE.Mesh(new THREE.BoxGeometry(2.1,3.6,25),shelfMat);back.position.y=1.8;rack.add(back);
    for(const y of [.7,1.75,2.8]){
      const plank=new THREE.Mesh(new THREE.BoxGeometry(2.5,.16,25.2),darkWood);plank.position.set(-side*.35,y,0);plank.castShadow=true;plank.receiveShadow=true;rack.add(plank);
      const lip=new THREE.Mesh(new THREE.BoxGeometry(2.5,.13,25.2),material(0xb58a5b));lip.position.set(-side*.35,y+.12,0);rack.add(lip);
    }
    const header=new THREE.Mesh(new THREE.BoxGeometry(2.3,.55,25),material(side<0?0x477b50:0x426f91));header.position.set(0,3.9,0);rack.add(header);
    rack.position.set(x,0,shopZ);scene.add(rack);
    colliders.push({type:'rect',minX:x-1.35,maxX:x+1.35,minZ:shopZ-12.7,maxZ:shopZ+12.7});
  };
  makeShelf(-1);makeShelf(1);
  productNames.forEach((name,i)=>{
    const side=i<8?-1:1,slot=i%8;
    const x=shopX+side*18.25,z=shopZ-10.5+slot*2.8;
    const group=new THREE.Group();
    const model=new THREE.Group();
    const addPart=(geometry,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{
      const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);
      mesh.castShadow=true;mesh.receiveShadow=true;model.add(mesh);return mesh;
    };
    const colored=material(productColors[i],.72), green=material(0x397b3d), cream=material(0xf4e8c9);
    const bottle=(color)=>{
      addPart(new THREE.CylinderGeometry(.28,.34,.72,16),material(color,.28),0,.42,0);
      addPart(new THREE.CylinderGeometry(.19,.25,.2,14),material(color,.28),0,.87,0);
      addPart(new THREE.CylinderGeometry(.115,.115,.22,12),cream,0,1.08,0);
      addPart(new THREE.CylinderGeometry(.13,.13,.1,12),material(0xd64a3e),0,1.23,0);
      addPart(new THREE.BoxGeometry(.44,.25,.025),white,0,.46,.33);
    };
    switch(name){
      case 'Ekmek':
        addPart(new THREE.SphereGeometry(.55,20,14),material(0xc8893d),0,.4,0,1,.66,.72);
        addPart(new THREE.SphereGeometry(.48,18,12),material(0xe9bd72),0,.48,0,1,.57,.68);
        for(let k=-1;k<=1;k++)addPart(new THREE.BoxGeometry(.055,.018,.52),material(0xb77a36),k*.2,.79,0);
        break;
      case 'Süt': bottle(0xe7f5fb); break;
      case 'Yumurta':
        addPart(new THREE.BoxGeometry(1.05,.28,.88),material(0xb58d65),0,.2,0);
        for(let row=0;row<2;row++)for(let col=0;col<3;col++)
          addPart(new THREE.SphereGeometry(.19,12,10),cream,(col-1)*.3,.43,(row-.5)*.34,.82,1.15,.82);
        break;
      case 'Elma':
        addPart(new THREE.SphereGeometry(.42,18,14),material(0xd83d32),0,.43,0,1,.95,1);
        addPart(new THREE.CylinderGeometry(.035,.045,.18,8),trunk,0,.85,0);
        addPart(new THREE.SphereGeometry(.13,10,8),green,.12,.91,0,1.5,.35,.7);
        break;
      case 'Peynir': {
        const shape=new THREE.Shape();shape.moveTo(-.5,0);shape.lineTo(.5,0);shape.lineTo(.25,.65);shape.lineTo(-.5,0);
        const wedge=new THREE.ExtrudeGeometry(shape,{depth:.72,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.035});
        addPart(wedge,material(0xf0c84f),0,.08,-.36);
        for(const [x,y,z] of [[-.18,.25,-.12],[.13,.3,.12],[.02,.18,.28]])addPart(new THREE.SphereGeometry(.07,8,6),material(0xd8a92d),x,y,z);
        break;
      }
      case 'Domates':
        addPart(new THREE.SphereGeometry(.4,18,14),material(0xd94b36),0,.42,0,1,.88,1);
        for(let k=0;k<5;k++){const leaf=addPart(new THREE.ConeGeometry(.13,.28,5),green,Math.cos(k*1.256)*.13,.78,Math.sin(k*1.256)*.13);leaf.rotation.z=Math.PI/2;}
        break;
      case 'Makarna':
        addPart(new THREE.BoxGeometry(.78,.95,.18),material(0xd9b35f),0,.52,0);
        addPart(new THREE.BoxGeometry(.8,.12,.2),material(0x477b91),0,.98,0);
        for(let k=0;k<5;k++)addPart(new THREE.CylinderGeometry(.025,.025,.55,6),material(0xe9cf8c),-.25+k*.12,.48,.12);
        break;
      case 'Pirinç':
        addPart(new THREE.CylinderGeometry(.34,.4,.9,16),material(0xf1eadb),0,.5,0);
        addPart(new THREE.CylinderGeometry(.36,.36,.12,16),material(0x5b8c63),0,.98,0);
        addPart(new THREE.BoxGeometry(.42,.25,.025),white,0,.48,.36);
        break;
      case 'Muz': {
        const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.42,.65,0),new THREE.Vector3(-.22,.28,0),new THREE.Vector3(.12,.22,0),new THREE.Vector3(.42,.55,0)]);
        addPart(new THREE.TubeGeometry(curve,18,.14,10,false),material(0xf0d34e),0,0,0);
        addPart(new THREE.SphereGeometry(.09,8,6),trunk,-.42,.65,0);
        addPart(new THREE.SphereGeometry(.09,8,6),trunk,.42,.55,0);
        break;
      }
      case 'Su': bottle(0x55b9e8); break;
      case 'Yoğurt':
        addPart(new THREE.CylinderGeometry(.34,.28,.72,16),material(0xf7f1e5),0,.42,0);
        addPart(new THREE.CylinderGeometry(.36,.36,.09,16),material(0x5797c6),0,.82,0);
        addPart(new THREE.BoxGeometry(.4,.24,.025),white,0,.43,.29);
        break;
      case 'Patates':
        addPart(new THREE.SphereGeometry(.4,16,12),material(0x9c7045),0,.36,0,1.2,.72,.78);
        for(let k=0;k<4;k++)addPart(new THREE.SphereGeometry(.025,6,5),material(0x60452f),-.2+k*.13,.48,.27);
        break;
      case 'Salatalık':
        addPart(new THREE.CylinderGeometry(.22,.25,.95,14),material(0x4c984e),0,.48,0);
        addPart(new THREE.SphereGeometry(.22,12,8),material(0x4c984e),0,.95,0);
        break;
      case 'Portakal':
        addPart(new THREE.SphereGeometry(.4,18,14),material(0xf18a28),0,.42,0);
        addPart(new THREE.SphereGeometry(.07,8,6),green,0,.82,0,.8,.35,.8);
        break;
    }
    // Her rafın üç katında da aynı üründen tam üç adet bulunur.
    // Görünen ürünler gerçek stok sayısından bağımsızdır.
    const shelfLevels=[.82,1.87,2.92];
    shelfLevels.forEach(level=>{
      [-.65,0,.65].forEach(offset=>{
        const copy=model.clone(true);
        copy.scale.setScalar(.48);
        copy.position.set(offset,level,0);
        group.add(copy);
      });
    });

    const labelCanvas=document.createElement('canvas');labelCanvas.width=384;labelCanvas.height=96;
    const labelCtx=labelCanvas.getContext('2d');
    const drawLabel=(stock)=>{labelCtx.clearRect(0,0,384,96);labelCtx.fillStyle='#49372b';labelCtx.fillRect(0,0,384,96);labelCtx.fillStyle='#fff8e8';labelCtx.font='bold 35px Arial';labelCtx.textAlign='center';labelCtx.textBaseline='middle';labelCtx.fillText(name+'  ₺'+productPrices[i]+'/'+productUnits[i],192,34);labelCtx.font='bold 24px Arial';labelCtx.fillText('Stok: '+stock,192,73);labelTexture.needsUpdate=true;};
    const labelTexture=new THREE.CanvasTexture(labelCanvas);labelTexture.colorSpace=THREE.SRGBColorSpace;
    shelfLevels.forEach(level=>{
      const label=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTexture,transparent:true,depthWrite:false}));
      label.position.set(-side*.98,level+.5,.5);label.scale.set(1.35,.34,1);group.add(label);
    });
    group.position.set(x,0,z);scene.add(group);
    const item={id:name,name,price:productPrices[i],unit:productUnits[i],stock:300,mesh:group,position:new THREE.Vector3(x,0,z),collected:false,refreshLabel:drawLabel};
    colliders.push({type:'circle',x,z,radius:.55});
    drawLabel(item.stock);marketItems.push(item);
  });
  const till=new THREE.Mesh(new THREE.BoxGeometry(4.8,1.2,2),darkWood);till.position.set(shopX,.6,shopZ-12.5);till.castShadow=true;scene.add(till);
  colliders.push({type:'rect',minX:shopX-2.55,maxX:shopX+2.55,minZ:shopZ-13.65,maxZ:shopZ-11.35});
  const tillTop=new THREE.Mesh(new THREE.BoxGeometry(4.9,.15,2.1),material(0x4c3428));tillTop.position.set(shopX,1.28,shopZ-12.5);scene.add(tillTop);
  const tillScreen=new THREE.Mesh(new THREE.BoxGeometry(.8,.6,.12),material(0x263b43));tillScreen.position.set(shopX-1,1.65,shopZ-12.7);scene.add(tillScreen);
  const cashier=createHumanoid({shirtColor:0x3b7c9d,pantsColor:0x26384b,skinColor:0xe9b995,hairColor:0x302923,hairStyle:'short'});
  // Kasiyer tezgâhın müşteri tarafında değil, arka tarafında durur ve müşteriye bakar.
  cashier.position.set(shopX,0,shopZ-14.55);cashier.rotation.y=0;scene.add(cashier);
  scene.userData.cashier=cashier;

  // Market müşterileri: rafların arasında dolaşan, farklı görünümlü üç müşteri.
  const marketCustomers=[];
  const createCustomer=(id,shirtColor,hairColor,start,waypoints,speed,hairStyle='short',skinColor=0xe7b995)=>{
    const customer=createHumanoid({shirtColor,pantsColor:0x34465b,skinColor,hairColor,hairStyle});
    const basket=new THREE.Group();
    const basketBody=new THREE.Mesh(new THREE.BoxGeometry(.42,.28,.34),material(0xb98248));basketBody.position.y=.55;basket.add(basketBody);
    const handle=new THREE.Mesh(new THREE.TorusGeometry(.16,.025,6,12,Math.PI),material(0x68432d));handle.rotation.z=Math.PI;handle.position.y=.72;basket.add(handle);
    basket.position.set(.42,.0,.12);customer.add(basket);
    customer.position.set(start[0],0,start[1]);scene.add(customer);
    marketCustomers.push({id,mesh:customer,waypoints,speed,waypointIndex:0,phase:Math.random()*6});
  };
  createCustomer('shopper1',0x477fa8,0x49352b,[595,496],[[595,496],[595,503],[596,507],[595,501]],.72,'parted',0xe7b995);
  createCustomer('shopper2',0x9a6548,0x252525,[605,504],[[605,504],[605,497],[604,493],[605,500]],.62,'curly',0xd9a47f);
  createCustomer('shopper3',0x6c9256,0x6b4934,[600,507],[[600,507],[602,505],[602,499],[600,502]],.55,'long',0xf0c49b);
  scene.userData.marketCustomers=marketCustomers;
  const shopLight=new THREE.PointLight(0xffe2b0,190,55,2);shopLight.position.set(shopX,6,shopZ);scene.add(shopLight);
  const shopLamp=new THREE.Mesh(new THREE.SphereGeometry(.55,12,8),material(0xffe6b3));shopLamp.position.set(shopX,6.65,shopZ);scene.add(shopLamp);
  scene.userData.marketItems=marketItems;
  const marketEntry=localToWorld(0,5.3);
  // Çıkış noktası market kapısının önünde ve giriş tetik alanından uzakta tutulur.
  const marketExit=localToWorld(0,10.5);
  scene.userData.marketInterior={x:shopX,z:shopZ,doorX:shopX,doorZ:shopZ+13.5,entryX:marketEntry.x,entryZ:marketEntry.z,exitX:marketExit.x,exitZ:marketExit.z,cashierX:shopX,cashierZ:shopZ-14.0};
  colliders.push(
    {type:'rect',minX:shopX-21.3,maxX:shopX-20.7,minZ:shopZ-16,maxZ:shopZ+16},
    {type:'rect',minX:shopX+20.7,maxX:shopX+21.3,minZ:shopZ-16,maxZ:shopZ+16},
    {type:'rect',minX:shopX-21,maxX:shopX+21,minZ:shopZ-16.3,maxZ:shopZ-15.7},
    {type:'rect',minX:shopX-21,maxX:shopX-1.05,minZ:shopZ+15.7,maxZ:shopZ+16.3},
    {type:'rect',minX:shopX+1.05,maxX:shopX+21,minZ:shopZ+15.7,maxZ:shopZ+16.3},
    // İçerideki kapı da kapalıdır; oyuncu yalnızca oyun etkileşimiyle çıkabilir.
    {type:'rect',minX:shopX-1.1,maxX:shopX+1.1,minZ:shopZ+15.55,maxZ:shopZ+16.25}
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
  const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(4.8,2.8,32,2),roof);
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
    {type:'rect',minX:8.675,maxX:11.0,minZ:-5.75,maxZ:-5.25},
    // Ana adadaki evin kapı boşluğu da fiziksel olarak kapalıdır.
    {type:'rect',minX:7.3,maxX:8.7,minZ:-5.82,maxZ:-5.18}
  );


  // Mahalle: üç yeni ev, bahçe detayları, yürüyüş yolları ve komşular.
  const neighborHomes=[
    {id:'neighborA',x:-12,z:-19,wall:0xe9c89a,roof:0x9b5144,shirt:0x477fa8,hair:0x49352b},
    {id:'neighborB',x:22,z:-17,wall:0xd9e5df,roof:0x456d83,shirt:0xa45f45,hair:0x292522},
    {id:'neighborC',x:25,z:12,wall:0xe8d5b4,roof:0x687c48,shirt:0x7c9854,hair:0x65452f}
  ];
  const pathMaterial=material(0xc4a779);
  const neighborActors=[];
  function addPath(points){
    const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,.035,z)));
    const path=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.58,7,false),pathMaterial);
    path.receiveShadow=true;scene.add(path);
  }
  function buildNeighborHouse(data,index){
    const house=new THREE.Group();
    const wallMat=material(data.wall),roofMat=material(data.roof),trim=material(0x68432d);
    const part=(geo,mat,x,y,z)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;house.add(mesh);return mesh;};
    part(new THREE.BoxGeometry(7,.25,6),material(0x9a7957),0,.05,0);
    part(new THREE.BoxGeometry(7,3.5,.25),wallMat,0,1.8,-3);
    part(new THREE.BoxGeometry(.25,3.5,6),wallMat,-3.5,1.8,0);
    part(new THREE.BoxGeometry(.25,3.5,6),wallMat,3.5,1.8,0);
    part(new THREE.BoxGeometry(2.55,3.5,.25),wallMat,-2.225,1.8,3);
    part(new THREE.BoxGeometry(2.55,3.5,.25),wallMat,2.225,1.8,3);
    part(new THREE.BoxGeometry(2,1,.25),wallMat,0,3.05,3);
    const roofShape=part(new THREE.ConeGeometry(5.25,2.9,32,2),roofMat,0,4.65,0);roofShape.rotation.y=Math.PI/4;
    part(new THREE.BoxGeometry(1.45,2.45,.16),trim,0,1.25,2.92);
    part(new THREE.SphereGeometry(.07,8,6),material(0xe8c36e),.48,1.2,3.03);
    for(const x of [-2.15,2.15]){
      part(new THREE.BoxGeometry(1.25,1.2,.16),trim,x,2.15,3.02);
      part(new THREE.BoxGeometry(1.02,.96,.08),glass,x,2.15,3.1);
      part(new THREE.BoxGeometry(.07,1.02,.1),white,x,2.15,3.16);
      part(new THREE.BoxGeometry(1.05,.07,.1),white,x,2.15,3.16);
      part(new THREE.BoxGeometry(1.35,.12,.45),trim,x,1.48,3.15);
    }
    // Sundurma, baca ve ev numarası.
    part(new THREE.BoxGeometry(3.2,.18,1.5),trim,0,2.85,3.8);
    part(new THREE.BoxGeometry(.22,2,.22),material(0x87584a),2.25,5,-1.4);
    const numberCanvas=document.createElement('canvas');numberCanvas.width=128;numberCanvas.height=128;
    const nctx=numberCanvas.getContext('2d');nctx.fillStyle='#68432d';nctx.fillRect(0,0,128,128);nctx.fillStyle='#fff4d6';nctx.font='bold 78px Arial';nctx.textAlign='center';nctx.textBaseline='middle';nctx.fillText(String(index+2),64,66);
    const numberTex=new THREE.CanvasTexture(numberCanvas);numberTex.colorSpace=THREE.SRGBColorSpace;
    const numberPlate=new THREE.Mesh(new THREE.PlaneGeometry(.55,.55),new THREE.MeshBasicMaterial({map:numberTex}));
    numberPlate.position.set(1.15,2.05,3.14);house.add(numberPlate);
    house.position.set(data.x,0,data.z);scene.add(house);
    // Ön bahçe: alçak çit, posta kutusu, çiçekler ve taş döşeme.
    const fenceMat=material(0xf0e3c9);
    for(let side=-1;side<=1;side+=2){
      const fence=new THREE.Mesh(new THREE.BoxGeometry(.12,.65,4.6),fenceMat);fence.position.set(side*5,.34,1.4);house.add(fence);
      for(let k=0;k<5;k++){const post=new THREE.Mesh(new THREE.BoxGeometry(.18,.85,.18),trim);post.position.set(side*5,.42,-.7+k*1.05);house.add(post);}
    }
    const mailbox=new THREE.Group();
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.9,7),trim);pole.position.y=.45;mailbox.add(pole);
    const box=new THREE.Mesh(new THREE.BoxGeometry(.55,.38,.42),material(0x477b91));box.position.y=1;mailbox.add(box);
    mailbox.position.set(-4.5,0,3.6);house.add(mailbox);
    for(let k=0;k<7;k++){
      const flower=new THREE.Group();
      const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.35,5),material(0x3c8546));stem.position.y=.18;flower.add(stem);
      const bloom=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),material([0xe6a4b0,0xf1d36c,0xffffff][k%3]));bloom.position.y=.39;flower.add(bloom);
      flower.position.set(-2.7+k*.9,0,4.35+(k%2)*.35);house.add(flower);
    }
    colliders.push(
      {type:'rect',minX:data.x-3.8,maxX:data.x+3.8,minZ:data.z-3.35,maxZ:data.z-2.8},
      {type:'rect',minX:data.x-3.8,maxX:data.x-3.2,minZ:data.z-2.8,maxZ:data.z+2.8},
      {type:'rect',minX:data.x+3.2,maxX:data.x+3.8,minZ:data.z-2.8,maxZ:data.z+2.8},
      {type:'rect',minX:data.x-3.8,maxX:data.x-1.25,minZ:data.z+2.8,maxZ:data.z+3.35},
      {type:'rect',minX:data.x+1.25,maxX:data.x+3.8,minZ:data.z+2.8,maxZ:data.z+3.35},
      {type:'rect',minX:data.x-1.25,maxX:data.x+1.25,minZ:data.z+2.8,maxZ:data.z+3.35}
    );
    // Bahçe lambası ve evin sıcak ışığı.
    const lamp=new THREE.PointLight(0xffd49a,10,9,2);lamp.position.set(data.x+4,3,data.z+2);scene.add(lamp);
    const lampPost=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,2.5,7),trim);lampPost.position.set(data.x+4,1.25,data.z+2);scene.add(lampPost);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),material(0xffe2a6));bulb.position.set(data.x+4,2.6,data.z+2);scene.add(bulb);

    const hairStyles=['long','parted','curly'];
    const person=createHumanoid({shirtColor:data.shirt,pantsColor:[0x34465b,0x51463e,0x354d3d][index],skinColor:[0xe9b995,0xd9a47f,0xf0c49b][index],hairColor:data.hair,hairStyle:hairStyles[index],scale:1.0});
    const shoppingBag=new THREE.Mesh(new THREE.BoxGeometry(.38,.42,.28),material(0xd6b87a));shoppingBag.position.set(.42,.72,.12);person.add(shoppingBag);
    person.position.set(data.x,0,data.z+4.8);scene.add(person);
    const route=[[data.x,data.z+4.8],[data.x*.55-3,data.z*.35+7],[ -9,11],[-13.4,7]];
    addPath([[data.x,data.z+4.8],[data.x*.55-3,data.z*.35+7],[-9,11],[-13.4,7]]);
    neighborActors.push({id:data.id,mesh:person,home:[data.x,data.z+4.8],route,speed:1.15+index*.12,phase:'home',timer:5+index*8,waypointIndex:0,walkPhase:0,shoppingRoute:[[596,505],[600,505],[604,500],[602,495],[598,495]]});
  }
  neighborHomes.forEach(buildNeighborHouse);
  scene.userData.neighbors=neighborActors;

  // Ana adadan çok uzakta bulunan, daha geniş ayrı ev içi alanı.
  const interiorX=500, interiorZ=500;
  const homeFloorMat=material(0xffffff);homeFloorMat.map=makeWoodTexture();homeFloorMat.roughness=.9;homeFloorMat.needsUpdate=true;
  const interiorFloor=new THREE.Mesh(new THREE.BoxGeometry(36,.5,28),homeFloorMat);
  interiorFloor.position.set(interiorX,-.28,interiorZ); interiorFloor.receiveShadow=true; scene.add(interiorFloor);
  const interiorWall=material(0xf0e8d8), interiorTrim=material(0x76523b);
  interiorWall.map=makeSurfaceTexture('#eee5d4','#c8bda8',520);interiorWall.needsUpdate=true;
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
  const ceiling=new THREE.Mesh(new THREE.BoxGeometry(36,.5,28),material(0xe8e3d8));
  ceiling.position.set(interiorX,7.25,interiorZ);ceiling.receiveShadow=true;scene.add(ceiling);
  // Tavanda iki yumuşak ışık kaynağı; siyah görünen tavan etkisini azaltır.
  for(const dx of [-7,7]){
    const fixture=new THREE.Mesh(new THREE.BoxGeometry(2.8,.09,.65),new THREE.MeshBasicMaterial({color:0xfff0cb}));
    fixture.position.set(interiorX+dx,6.96,interiorZ-1);scene.add(fixture);
    const fixtureLight=new THREE.PointLight(0xffe7c1,34,17,2);fixtureLight.position.set(interiorX+dx,6.45,interiorZ-1);scene.add(fixtureLight);
  }
  const rug=new THREE.Mesh(new THREE.BoxGeometry(13,.08,8),material(0x9e493d));
  rug.position.set(interiorX,0,interiorZ); scene.add(rug);
  // Mobilyalar için oyuncu çarpışma sınırları.
  colliders.push(
    // TV ünitesi, bilgisayar masası ve mutfak: koltuk önü oturma alanı açık bırakılır.
    {type:'rect',minX:interiorX-11.0,maxX:interiorX-5.0,minZ:interiorZ-13.2,maxZ:interiorZ-10.8},
    {type:'rect',minX:interiorX+.7,maxX:interiorX+5.8,minZ:interiorZ-12.2,maxZ:interiorZ-9.8},
    {type:'rect',minX:interiorX+6.2,maxX:interiorX+13.8,minZ:interiorZ-6.3,maxZ:interiorZ-3.7}
  );
  // Oturma alanı: ayaklar, minderler, sırtlık ve kolçakları ayrı modeller.
  const furniturePart=(geometry,mat,x,y,z)=>{
    const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  };
  const sofaX=interiorX-8,sofaZ=interiorZ-6,sofaMat=material(0x39777a),cushionMat=material(0x6a9b98);
  furniturePart(new THREE.BoxGeometry(6.8,.55,2.15),sofaMat,sofaX,.62,sofaZ);
  furniturePart(new THREE.BoxGeometry(6.7,1.25,.38),sofaMat,sofaX,1.35,sofaZ-.9);
  furniturePart(new THREE.BoxGeometry(.42,1.05,2.1),sofaMat,sofaX-3.2,1.05,sofaZ);
  furniturePart(new THREE.BoxGeometry(.42,1.05,2.1),sofaMat,sofaX+3.2,1.05,sofaZ);
  for(let k=-1;k<=1;k++)furniturePart(new THREE.BoxGeometry(1.85,.22,1.45),cushionMat,sofaX+k*2.05,1.02,sofaZ+.12);
  for(const x of [-2.8,2.8])for(const z of [-.75,.75])furniturePart(new THREE.CylinderGeometry(.09,.09,.55,8),interiorTrim,sofaX+x,.28,sofaZ+z);
  // Orta sehpa.
  furniturePart(new THREE.BoxGeometry(4,.2,2.1),interiorTrim,interiorX,1.0,interiorZ-5);
  for(const x of [-1.7,1.7])for(const z of [-.8,.8])furniturePart(new THREE.BoxGeometry(.13,.9,.13),interiorTrim,interiorX+x,.48,interiorZ-5+z);
  // TV ünitesi ve büyük ekran.
  furniturePart(new THREE.BoxGeometry(5,.75,.8),interiorTrim,interiorX-8,.42,interiorZ-12);
  furniturePart(new THREE.BoxGeometry(4.4,2.35,.22),material(0x171d25),interiorX-8,2.0,interiorZ-12.15);
  furniturePart(new THREE.BoxGeometry(4.05,1.98,.035),material(0x285b70,.2),interiorX-8,2.02,interiorZ-12.02);
  furniturePart(new THREE.BoxGeometry(.65,.18,.48),material(0x30343b),interiorX-8,3.25,interiorZ-12.05);
  // Bilgisayar masası, monitör, klavye ve kasa.
  furniturePart(new THREE.BoxGeometry(4.2,.2,1.8),interiorTrim,interiorX+3,.95,interiorZ-11);
  for(const x of [interiorX+1.3,interiorX+4.7])for(const z of [interiorZ-11.65,interiorZ-10.35])
    furniturePart(new THREE.BoxGeometry(.14,.9,.14),interiorTrim,x,.48,z);
  furniturePart(new THREE.BoxGeometry(1.75,1.15,.12),material(0x202832),interiorX+3,1.65,interiorZ-11.55);
  furniturePart(new THREE.BoxGeometry(1.52,.9,.035),material(0x438c9e),interiorX+3,1.68,interiorZ-11.46);
  furniturePart(new THREE.BoxGeometry(1.9,.08,.65),material(0x343c46),interiorX+3,.12,interiorZ-10.8);
  furniturePart(new THREE.BoxGeometry(.48,.95,.75),material(0x252d35),interiorX+5.4,.5,interiorZ-10.9);
  // Bilgisayar sandalyesi: masanın önünde, oturma etkileşimi için boşluk bırakır.
  furniturePart(new THREE.CylinderGeometry(.48,.48,.18,12),material(0x303943),interiorX+3,.58,interiorZ-8.55);
  furniturePart(new THREE.CylinderGeometry(.08,.08,.62,8),interiorTrim,interiorX+3,.27,interiorZ-8.55);
  furniturePart(new THREE.BoxGeometry(.9,.95,.18),material(0x303943),interiorX+3,1.08,interiorZ-8.95);
  // Oturma odasına bitkiler, duvar tabloları ve sıcak bir lambader.
  const plantPot=material(0x9b5940),plantLeaf=material(0x3f8c54);
  for(const [px,pz] of [[interiorX-15,interiorZ-10],[interiorX-15,interiorZ+10],[interiorX+15,interiorZ+9]]){
    furniturePart(new THREE.CylinderGeometry(.38,.48,.72,10),plantPot,px,.36,pz);
    for(let k=0;k<5;k++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.22,1.45,7),plantLeaf);leaf.position.set(px+Math.cos(k*1.256)*.28,1.2,pz+Math.sin(k*1.256)*.28);leaf.rotation.z=Math.cos(k*1.256)*.28;leaf.castShadow=true;scene.add(leaf);}
  }
  for(const [x,z,color] of [[interiorX-5,interiorZ-13.55,0x5b9ca8],[interiorX+9,interiorZ-13.55,0xd58b55],[interiorX-16.7,interiorZ+1,0x7b9b69]]){
    furniturePart(new THREE.BoxGeometry(2.1,1.5,.12),interiorTrim,x,3.5,z);
    furniturePart(new THREE.BoxGeometry(1.82,1.22,.035),material(color),x,3.5,z+.08);
  }
  furniturePart(new THREE.CylinderGeometry(.12,.18,.55,10),material(0xc8a46a),interiorX-13,2.1,interiorZ-8);
  furniturePart(new THREE.ConeGeometry(.55,.55,12),material(0xffe2a1),interiorX-13,2.55,interiorZ-8);
  const lampLight=new THREE.PointLight(0xffd59a,18,9,2);lampLight.position.set(interiorX-13,2.7,interiorZ-8);scene.add(lampLight);

  // Mutfak tezgâhı, dolaplar, evye, ocak ve buzdolabı.
  furniturePart(new THREE.BoxGeometry(7,.95,1.35),material(0x8c6345),interiorX+10,.55,interiorZ-5);
  furniturePart(new THREE.BoxGeometry(7.15,.16,1.5),material(0xe8e3d8),interiorX+10,1.08,interiorZ-5);
  for(let k=0;k<4;k++)furniturePart(new THREE.BoxGeometry(1.55,.72,.08),material(0x6b4936),interiorX+7.45+k*1.7,.55,interiorZ-4.28);
  furniturePart(new THREE.BoxGeometry(1.25,.08,.82),material(0x8b9da2),interiorX+8.2,1.19,interiorZ-5);
  for(const x of [interiorX+9.6,interiorX+10.6])furniturePart(new THREE.TorusGeometry(.25,.045,8,18),material(0x30363b),x,1.2,interiorZ-5);
  furniturePart(new THREE.BoxGeometry(1.8,4.4,1.7),material(0xe9e9df),interiorX+15.4,2.2,interiorZ-7);
  furniturePart(new THREE.BoxGeometry(1.82,.12,1.72),material(0x8db8c7),interiorX+15.4,3.1,interiorZ-7);
  furniturePart(new THREE.BoxGeometry(.08,1.9,.08),interiorTrim,interiorX+15.4,2.2,interiorZ-6.1);
  furniturePart(new THREE.BoxGeometry(.08,1.9,.08),interiorTrim,interiorX+15.4,2.2,interiorZ-7.9);
  const bed=new THREE.Mesh(new THREE.BoxGeometry(6,.8,8),material(0xeee2c9));
  bed.position.set(interiorX+10,.45,interiorZ+5); bed.castShadow=true; scene.add(bed);
  const bedHead=new THREE.Mesh(new THREE.BoxGeometry(6,2,.35),interiorTrim);
  bedHead.position.set(interiorX+10,1.2,interiorZ+9); scene.add(bedHead);
  const shelf=new THREE.Mesh(new THREE.BoxGeometry(5,4,.8),interiorTrim);
  shelf.position.set(interiorX-13,2,interiorZ+5); scene.add(shelf);

  // Ortak ayrıntılı NPC modeli: yüz, saç, kollar, eller, bacaklar ve ayakkabılar.
  function createHumanoid({shirtColor=0x477fa8,pantsColor=0x34465b,skinColor=0xe9b995,hairColor=0x49352b,hairStyle='short',scale=1,apronColor=null}={}){
    const person=new THREE.Group();
    const shirt=material(shirtColor),pants=material(pantsColor),skin=material(skinColor),hair=material(hairColor),shoe=material(0x292b32),whiteEye=material(0xf8f4e9),dark=material(0x292522),lip=material(0x8e4f4c);
    const add=(geo,mat,x,y,z)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;person.add(mesh);return mesh;};
    const body=add(new THREE.CapsuleGeometry(.34,.76,6,14),shirt,0,1.08,0);
    const neck=add(new THREE.CylinderGeometry(.105,.12,.2,12),skin,0,1.67,0);
    const head=add(new THREE.SphereGeometry(.3,24,18),skin,0,1.91,0);
    // Gözler, kaşlar, burun ve ağız karakterin ön tarafında (+Z).
    for(const side of [-1,1]){
      add(new THREE.SphereGeometry(.045,12,10),whiteEye,side*.105,1.96,.265);
      add(new THREE.SphereGeometry(.022,10,8),dark,side*.105,1.96,.303);
      const brow=add(new THREE.BoxGeometry(.105,.025,.035),hair,side*.105,2.045,.278);brow.rotation.z=side*.08;
    }
    add(new THREE.SphereGeometry(.052,12,10),skin,0,1.88,.302);
    const mouth=add(new THREE.BoxGeometry(.105,.022,.025),lip,0,1.79,.29);
    // Saç stilleri birbirinden farklı silüetlere sahip.
    if(hairStyle==='long'){
      add(new THREE.SphereGeometry(.315,20,14,0,Math.PI*2,0,Math.PI*.56),hair,0,2.055,-.015);
      for(const side of [-1,1])add(new THREE.CapsuleGeometry(.075,.42,4,10),hair,side*.265,1.78,-.015);
    }else if(hairStyle==='bun'){
      add(new THREE.SphereGeometry(.31,20,14,0,Math.PI*2,0,Math.PI*.58),hair,0,2.055,0);
      add(new THREE.SphereGeometry(.13,14,10),hair,0,2.29,-.16);
      add(new THREE.BoxGeometry(.48,.12,.2),hair,0,1.98,-.18);
    }else if(hairStyle==='curly'){
      add(new THREE.SphereGeometry(.29,18,14,0,Math.PI*2,0,Math.PI*.52),hair,0,2.07,0);
      for(let n=0;n<7;n++){const a=n*Math.PI*2/7;add(new THREE.SphereGeometry(.105,10,8),hair,Math.cos(a)*.22,2.05+Math.sin(a)*.07,Math.sin(a)*.2);}
    }else if(hairStyle==='parted'){
      add(new THREE.SphereGeometry(.31,20,14,0,Math.PI*2,0,Math.PI*.48),hair,0,2.06,-.015);
      add(new THREE.SphereGeometry(.17,14,10),hair,-.12,2.12,.12);
    }else{
      add(new THREE.SphereGeometry(.31,20,14,0,Math.PI*2,0,Math.PI*.5),hair,0,2.055,-.01);
      add(new THREE.SphereGeometry(.16,14,10),hair,0,2.12,.18);
    }
    const legs=[],arms=[],hands=[],feet=[];
    for(const side of [-1,1]){
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.43,5,10),pants);leg.position.set(side*.15,.48,0);leg.castShadow=true;person.add(leg);legs.push(leg);
      const foot=add(new THREE.BoxGeometry(.22,.15,.36),shoe,side*.15,.12,.09);feet.push(foot);
      const arm=new THREE.Group();arm.position.set(side*.405,1.42,0);
      const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.36,5,10),shirt);upper.position.y=-.19;upper.castShadow=true;arm.add(upper);
      const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.3,5,10),skin);forearm.position.y=-.53;forearm.castShadow=true;arm.add(forearm);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(.095,12,10),skin);hand.position.y=-.72;hand.castShadow=true;arm.add(hand);
      person.add(arm);arms.push(arm);hands.push(hand);
    }
    let apron=null;
    if(apronColor!==null){apron=add(new THREE.BoxGeometry(.48,.7,.055),material(apronColor),0,1.08,.325);}
    person.scale.setScalar(scale);
    person.userData.walkLegs=legs;person.userData.walkArms=arms;person.userData.walkFeet=feet;person.userData.head=head;person.userData.hairStyle=hairStyle;
    return person;
  }

  // Anne karakteri: evin içinde oyuncuyu market görevine yönlendirir.
  const mom=createHumanoid({shirtColor:0x8b6bb0,pantsColor:0x55465f,skinColor:0xe9b995,hairColor:0x49352d,hairStyle:'parted',apronColor:0xf0dfc4});
  mom.position.set(506,0,500);mom.rotation.y=-Math.PI/2;scene.add(mom);

  // Baba ve kardeş: ev içinde ayrı ayrı konuşulabilen aile üyeleri.
  function makeFamilyMember(clothesColor,hairColor,hairStyle='short',scale=1){
    const person=createHumanoid({shirtColor:clothesColor,hairColor,skinColor:0xe9b995,hairStyle,scale});
    scene.add(person);return person;
  }
  const dad=makeFamilyMember(0x477b9d,0x3c3029,'parted');
  dad.position.set(493,0,501);dad.rotation.y=Math.PI/2;
  const sibling=makeFamilyMember(0xe0a34a,0x593b2b,'curly',.82);
  sibling.scale.setScalar(.82);sibling.position.set(511,0,499);sibling.rotation.y=-Math.PI/2;
  scene.userData.familyActors=[
    {id:'mom',mesh:mom,speed:1.25,waypoints:[[506,500],[509,496],[509,491],[505,491],[503,496]]},
    {id:'dad',mesh:dad,speed:.95,waypoints:[[493,501],[495,497],[493,491],[497,491],[497,496]]},
    {id:'sibling',mesh:sibling,speed:1.55,waypoints:[[511,499],[506,499],[505,494],[510,492],[512,496]]}
  ];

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
    {type:'rect',minX:interiorX+.675,maxX:interiorX+18,minZ:interiorZ+13.7,maxZ:interiorZ+14.3},
    // Ev iç kapısı kapalıdır; dışarı çıkış yalnızca KAPIDAN ÇIK etkileşimiyle olur.
    {type:'rect',minX:interiorX-.7,maxX:interiorX+.7,minZ:interiorZ+13.55,maxZ:interiorZ+14.25}
  );


  // Yeni doğu yakası: asfalt yol, otopark, araçlar ve otobüs durağı.
  const asphalt=material(0x454b50),roadLine=material(0xf4e6b5),rubber=material(0x202329),rim=material(0xaeb9bd);
  const road=new THREE.Mesh(new THREE.BoxGeometry(7,.12,52),asphalt);
  road.position.set(39,.02,37);road.rotation.y=2.05;road.receiveShadow=true;scene.add(road);
  for(const side of [-1,1]){
    const line=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,52),roadLine);
    line.position.set(39+side*3.05,.095,37);line.rotation.y=2.05;scene.add(line);
    const curb=new THREE.Mesh(new THREE.BoxGeometry(.28,.28,52),material(0xb9b9b2));
    curb.position.set(39+side*3.62,.12,37);curb.rotation.y=2.05;curb.castShadow=true;curb.receiveShadow=true;scene.add(curb);
    const sidewalk=new THREE.Mesh(new THREE.BoxGeometry(1.55,.16,52),material(0xc5c1b5));
    sidewalk.position.set(39+side*4.48,.04,37);sidewalk.rotation.y=2.05;sidewalk.receiveShadow=true;scene.add(sidewalk);
  }
  for(let z=-23;z<25;z+=5){
    const dash=new THREE.Mesh(new THREE.BoxGeometry(.14,.028,2.2),roadLine);
    dash.position.set(39,.095,37+z);dash.rotation.y=2.05;scene.add(dash);
  }
  function addVehicle(kind,x,z,yaw,color){
    const group=new THREE.Group();
    const paint=new THREE.MeshStandardMaterial({color,metalness:.42,roughness:.3});
    const trim=material(0x202a31,.42),rubber=material(0x171a1e,.9),rim=material(0xb9c4ca,.24);
    const glass=new THREE.MeshStandardMaterial({color:0x75b9cc,metalness:.28,roughness:.16});
    const darkGlass=new THREE.MeshStandardMaterial({color:0x193744,metalness:.3,roughness:.2});
    const chrome=material(0xc5cbd0,.22),lamp=new THREE.MeshStandardMaterial({color:0xfff0bd,emissive:0x66502b,roughness:.2});
    const tail=new THREE.MeshStandardMaterial({color:0xd32e26,emissive:0x4b0905,roughness:.25});
    const black=material(0x111820,.65);
    const part=(geo,mat,px,py,pz,rx=0,ry=0,rz=0)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(px,py,pz);mesh.rotation.set(rx,ry,rz);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;};
    const wheel=(xx,zz,r=.43,width=.25)=>{
      const tire=part(new THREE.CylinderGeometry(r,r,width,32),rubber,xx,r+.04,zz,0,0,Math.PI/2);
      const hub=part(new THREE.CylinderGeometry(r*.56,r*.56,width*1.04,28),rim,xx,r+.04,zz,0,0,Math.PI/2);
      part(new THREE.CylinderGeometry(r*.24,r*.24,width*1.08,20),trim,xx,r+.04,zz,0,0,Math.PI/2);
      for(let n=0;n<8;n++){const a=n*Math.PI/4;part(new THREE.SphereGeometry(.025,8,6),chrome,xx+(width*.56)*Math.cos(a),r+.04+(r*.38)*Math.sin(a),zz);}
      return tire;
    };
    if(kind==='car'){
      part(new THREE.BoxGeometry(2.3,.62,4.35),paint,0,.88,0);
      part(new THREE.BoxGeometry(2.18,.22,3.7),trim,0,.55,0);
      part(new THREE.BoxGeometry(2.12,.13,1.12),paint,0,1.18,1.48);
      part(new THREE.BoxGeometry(2.12,.13,1.05),paint,0,1.15,-1.55);
      part(new THREE.BoxGeometry(1.82,.78,2.12),paint,0,1.55,-.22);
      part(new THREE.BoxGeometry(1.62,.62,.08),glass,0,1.57, .86,-.24);
      part(new THREE.BoxGeometry(1.62,.6,.08),darkGlass,0,1.56,-1.3,.24);
      for(const side of [-1,1]){
        part(new THREE.BoxGeometry(.075,.56,1.72),glass,side*.925,1.57,-.18);
        part(new THREE.BoxGeometry(.1,.72,.1),trim,side*.96,1.55,-.2);
        part(new THREE.BoxGeometry(.13,.12,.28),paint,side*1.18,1.34,.88);
        part(new THREE.BoxGeometry(.12,.1,.22),darkGlass,side*1.22,1.39,.9);
        part(new THREE.BoxGeometry(.08,.12,.18),trim,side*1.17,1.25,-.78);
        part(new THREE.BoxGeometry(.12,.09,.2),chrome,side*1.19,1.28,-.78);
        part(new THREE.BoxGeometry(.035,.42,1.45),trim,side*1.16,.93,-.2);
        part(new THREE.BoxGeometry(.055,.045,.34),chrome,side*1.17,1.02,-.18);
      }
      part(new THREE.BoxGeometry(2.22,.16,.16),trim,0,.64,2.17);
      part(new THREE.BoxGeometry(2.22,.16,.16),trim,0,.64,-2.17);
      part(new THREE.BoxGeometry(.42,.2,.08),lamp,-.72,1.02,2.2);
      part(new THREE.BoxGeometry(.42,.2,.08),lamp,.72,1.02,2.2);
      part(new THREE.BoxGeometry(.38,.18,.08),tail,-.72,1.02,-2.2);
      part(new THREE.BoxGeometry(.38,.18,.08),tail,.72,1.02,-2.2);
      part(new THREE.BoxGeometry(.7,.1,.04),chrome,0,.82,2.22);
      part(new THREE.BoxGeometry(.8,.22,.08),trim,0,.86,-2.22);
      // Ön tampon ve farlar dışında kaputun üzerinde çıkıntı yapan plaka kaldırıldı; tüm parçalar gövdeye bağlı kalır.
      for(const zz of [-1.42,1.42])for(const xx of [-1.16,1.16])wheel(xx,zz,.43,.26);
      // Tavan, kaput ve bagajda yumuşak hat hissi veren ek paneller.
      part(new THREE.BoxGeometry(1.55,.07,1.65),paint,0,1.98,-.2);
      part(new THREE.BoxGeometry(.16,.12,.5),chrome,-.42,.92,.35);
      part(new THREE.BoxGeometry(.16,.12,.5),chrome,.42,.92,.35);
    }else if(kind==='bus'){
      part(new THREE.BoxGeometry(3.02,2.72,9.25),paint,0,1.88,0);
      part(new THREE.BoxGeometry(2.98,.28,9.18),material(0xe6e4d9),0,.62,0);
      part(new THREE.BoxGeometry(2.9,.12,8.95),trim,0,.79,0);
      // Ön ve arka camlar.
      part(new THREE.BoxGeometry(2.62,1.02,.09),glass,0,2.45,4.64);
      part(new THREE.BoxGeometry(2.62,.82,.09),darkGlass,0,2.43,-4.64);
      // Geniş yan camlar ve aralarındaki gövde dikmeleri.
      for(const side of [-1,1]){
        for(const zz of [-3.35,-1.68,0,1.68,3.35]){
          part(new THREE.BoxGeometry(.075,.92,1.48),glass,side*1.515,2.43,zz);
          part(new THREE.BoxGeometry(.09,1.08,.09),trim,side*1.55,2.43,zz+.78);
        }
        part(new THREE.BoxGeometry(.1,.5,1.05),paint,side*1.55,1.25,2.75);
        part(new THREE.BoxGeometry(.12,.16,.28),chrome,side*1.62,1.63,4.05);
        part(new THREE.BoxGeometry(.1,.1,.1),trim,side*1.62,1.95,4.05);
      }
      // Yolcu kapısı ve ön panel detayları.
      part(new THREE.BoxGeometry(.055,1.82,.92),trim,1.54,1.65,2.05);
      part(new THREE.BoxGeometry(.06,1.2,.78),glass,1.58,2.12,2.05);
      part(new THREE.BoxGeometry(.06,.08,.78),chrome,1.62,1.52,2.05);
      part(new THREE.BoxGeometry(2.45,.18,.12),trim,0,.62,4.68);
      part(new THREE.BoxGeometry(2.45,.18,.12),trim,0,.62,-4.68);
      part(new THREE.BoxGeometry(.46,.24,.08),lamp,-.92,1.05,4.7);
      part(new THREE.BoxGeometry(.46,.24,.08),lamp,.92,1.05,4.7);
      part(new THREE.BoxGeometry(.42,.2,.08),tail,-.95,1.02,-4.7);
      part(new THREE.BoxGeometry(.42,.2,.08),tail,.95,1.02,-4.7);
      part(new THREE.BoxGeometry(.8,.32,.06),darkGlass,0,1.02,4.72);
      part(new THREE.BoxGeometry(1.15,.28,.08),trim,0,2.95,4.66);
      part(new THREE.BoxGeometry(.7,.18,.07),material(0xf1f0e8),0,2.96,4.72);
      for(const zz of [-3.15,3.15])for(const xx of [-1.53,1.53])wheel(xx,zz,.55,.3);
      // İç koltuk sıraları camlardan seçilsin.
      for(const zz of [-2.7,-1.35,0,1.35,2.7]){
        for(const xx of [-.72,.72]){
          part(new THREE.BoxGeometry(.52,.52,.48),material(0x344e67),xx,1.25,zz);
          part(new THREE.BoxGeometry(.52,.48,.12),material(0x263d52),xx,1.72,zz-.16);
        }
      }
    }else{
      // Motosiklet: tüm parçalar ana şasiye ve tekerlek akslarına bağlı, dengeli model.
      wheel(0,-1.02,.42,.2);wheel(0,1.02,.42,.2);
      // Alt şasi ve motor bloğu tekerleklerin arasında.
      part(new THREE.BoxGeometry(.16,.16,1.72),trim,0,.72,0);
      part(new THREE.BoxGeometry(.52,.42,.58),chrome,0,.66,.12);
      part(new THREE.BoxGeometry(.58,.12,1.02),paint,0,.83,-.12);
      // Yakıt deposu alçak ve şasiyle birleşik; büyük küre görünümü kaldırıldı.
      const tank=part(new THREE.SphereGeometry(.34,24,18),paint,0,1.08,-.22);
      tank.scale.set(.92,.72,1.22);
      // Sele, arka kuyruk ve çamurluk.
      part(new THREE.BoxGeometry(.48,.16,.82),black,0,1.19,.58);
      part(new THREE.BoxGeometry(.42,.12,.48),paint,0,1.08,1.02);
      part(new THREE.BoxGeometry(.5,.1,.68),trim,0,.94,1.03);
      // Ön maşa: iki boru ön aksın üst noktasına bağlanır.
      for(const side of [-1,1]){
        part(new THREE.CylinderGeometry(.055,.065,.78,12),chrome,side*.13,.91,-.78,.12);
        part(new THREE.BoxGeometry(.12,.1,.48),trim,side*.39,.48,.28);
      }
      // Gidon ve iki ayna, ön maşanın hemen üstünde.
      part(new THREE.CylinderGeometry(.035,.035,.72,12),chrome,0,1.39,-.82,0,0,Math.PI/2);
      part(new THREE.CylinderGeometry(.022,.028,.22,10),chrome,-.29,1.52,-.82,0,0,-.18);
      part(new THREE.CylinderGeometry(.022,.028,.22,10),chrome,.29,1.52,-.82,0,0,.18);
      part(new THREE.BoxGeometry(.16,.1,.055),darkGlass,-.29,1.64,-.82);
      part(new THREE.BoxGeometry(.16,.1,.055),darkGlass,.29,1.64,-.82);
      // Far ve stop lambası gövdeye bitişik.
      part(new THREE.SphereGeometry(.16,18,12),lamp,0,1.12,-1.02);
      part(new THREE.BoxGeometry(.3,.13,.08),tail,0,1.02,1.18);
      // Egzoz ve ayaklıklar şasinin alt yanında.
      part(new THREE.CylinderGeometry(.07,.09,.78,12),chrome,.34,.57,.48,Math.PI/2,0,0);
      part(new THREE.CylinderGeometry(.045,.055,.34,10),trim,-.32,.5,.22,0,0,Math.PI/2);
      part(new THREE.CylinderGeometry(.045,.055,.34,10),trim,.32,.5,.22,0,0,Math.PI/2);
      // Ön çamurluk, tekerleğin hemen üstünde.
      part(new THREE.BoxGeometry(.48,.1,.72),paint,0,.91,-1.02);
    }
    group.position.set(x,0,z);group.rotation.y=yaw;scene.add(group);
    colliders.push({type:'orientedRect',x,z,width:kind==='bus'?3.35:(kind==='car'?2.75:1.25),depth:kind==='bus'?9.7:(kind==='car'?4.8:2.9),yaw});
    return group;
  }
  addVehicle('bus',23,45,2.05,0xe4bd45);
  addVehicle('car',42,35,2.05,0x3479bd);
  addVehicle('motorcycle',55,28,2.05,0xc84d3f);
  // Otobüs durağı ve küçük bekleme alanı.
  const stop=new THREE.Group();
  const stopPost=material(0x4d5960),stopRoof=material(0x3e7d83);
  for(const x of [-1.5,1.5]){
    const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,2.6,.12),stopPost);leg.position.set(x,1.3,0);stop.add(leg);
  }
  const stopRoofMesh=new THREE.Mesh(new THREE.BoxGeometry(3.4,.18,1.5),stopRoof);stopRoofMesh.position.y=2.65;stop.add(stopRoofMesh);
  const bench=new THREE.Mesh(new THREE.BoxGeometry(2.4,.16,.48),darkWood);bench.position.set(0,.55,.35);stop.add(bench);
  const back=new THREE.Mesh(new THREE.BoxGeometry(2.4,.8,.12),darkWood);back.position.set(0,1,.58);stop.add(back);
  stop.position.set(17,0,49);stop.rotation.y=2.05;scene.add(stop);
  const stopSign=new THREE.Mesh(new THREE.BoxGeometry(.12,3,.12),stopPost);stopSign.position.set(19,1.5,48);scene.add(stopSign);
  const signBoard=new THREE.Mesh(new THREE.BoxGeometry(.65,.8,.12),material(0x2f7d91));signBoard.position.set(19,2.9,48);scene.add(signBoard);
  // Yeni kıyı bölümüne ağaçlar ve kayalıklar.
  [[-8,57],[3,63],[12,59],[63,12],[66,2],[60,-10],[-55,22],[-60,8],[-48,-38],[48,-42]].forEach(([x,z],i)=>addTree(x,z,.85+(i%3)*.12,i%2));

  const cloudMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
  for(let i=0;i<9;i++){
    const cloud=new THREE.Group();
    for(let j=0;j<4;j++){
      const puff=new THREE.Mesh(new THREE.SphereGeometry(1.7+(j%2)*.35,32,24),cloudMaterial);
      puff.position.set((j-1.5)*1.5,Math.sin(j)*.35,Math.cos(j)*.25); cloud.add(puff);
    }
    cloud.position.set(-65+i*17,25+(i%3)*4,-45-(i%2)*22);
    cloud.scale.setScalar(.8+(i%3)*.18); scene.add(cloud);
  }
  return colliders;
}