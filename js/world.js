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
  const roadPoints=[new THREE.Vector3(0,.035,12),new THREE.Vector3(2,.035,7),new THREE.Vector3(5,.035,2),new THREE.Vector3(7,.035,-3),new THREE.Vector3(8,.035,-8)];
  const road=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(roadPoints),48,1.65,8,false),pathMat);
  road.position.y=.015; scene.add(road);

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


  // Küçük mahalle marketi: görev alışverişinin yapıldığı yer.
  const market=new THREE.Group();
  const marketWall=material(0xf0dfbd), marketRed=material(0xc94f42), marketGreen=material(0x4f8a54);
  const shopBase=new THREE.Mesh(new THREE.BoxGeometry(7,3.4,5),marketWall);
  shopBase.position.y=1.7; shopBase.castShadow=true; market.add(shopBase);
  const shopRoof=new THREE.Mesh(new THREE.BoxGeometry(7.8,.35,5.8),marketRed);
  shopRoof.position.y=3.55; shopRoof.castShadow=true; market.add(shopRoof);
  const awning=new THREE.Mesh(new THREE.BoxGeometry(7.5,.25,1.5),marketGreen);
  awning.position.set(0,2.8,3); market.add(awning);
  const counter=new THREE.Mesh(new THREE.BoxGeometry(5,.9,1),darkWood);
  counter.position.set(0,.55,2.15); market.add(counter);
  const sign=new THREE.Mesh(new THREE.BoxGeometry(4.4,.85,.18),darkWood);
  sign.position.set(0,3.05,2.65); market.add(sign);
  const signText=new THREE.Mesh(new THREE.BoxGeometry(3.6,.18,.08),white);
  signText.position.set(0,3.08,2.77); market.add(signText);
  for(let i=0;i<5;i++){
    const crate=new THREE.Mesh(new THREE.BoxGeometry(.65,.55,.65),i%2?marketGreen:marketRed);
    crate.position.set(-1.8+i*.9,1.25,1.7); market.add(crate);
  }
  market.position.set(-18,0,10); scene.add(market);

  // Ana adadaki ev: kapısı kapalı, yalnızca etkileşimle girilebilir.
  const cabin=new THREE.Group();
  const base=new THREE.Mesh(new THREE.BoxGeometry(6,3.6,5),wall);
  base.position.y=1.8; base.castShadow=true; base.receiveShadow=true; cabin.add(base);
  const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(4.8,2.8,4),roof);
  roofMesh.rotation.y=Math.PI/4; roofMesh.position.y=4.7; roofMesh.castShadow=true; cabin.add(roofMesh);
  const door=new THREE.Mesh(new THREE.BoxGeometry(1.35,2.5,.18),darkWood);
  door.position.set(0,1.25,2.58); cabin.add(door);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),white);
  knob.position.set(.48,1.2,2.7); cabin.add(knob);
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
    {type:'rect',minX:5.0,maxX:11.0,minZ:-5.75,maxZ:-5.25}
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
  addInteriorWall(interiorX,3.5,interiorZ+14,36,7,.6);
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
    {type:'rect',minX:interiorX-18,maxX:interiorX+18,maxZ:interiorZ+14.3,minZ:interiorZ+13.7}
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