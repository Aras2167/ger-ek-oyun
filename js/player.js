import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function createPlayer(scene) {
  const player = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({color:0x2878d0});
  const pants = new THREE.MeshStandardMaterial({color:0x27334b});
  const skin = new THREE.MeshStandardMaterial({color:0xf0c49b});
  const shoe = new THREE.MeshStandardMaterial({color:0x292b32});
  // Daha ince gövde: bel hizasından itibaren bacaklar ve ayakkabılar net görünür.
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.31,.82,8,24),shirt);
  body.position.y=1.25; body.castShadow=true; player.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.36,28,20),skin);
  head.position.y=2.05; head.castShadow=true; player.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.39,24,16,0,Math.PI*2,0,Math.PI*.55),new THREE.MeshStandardMaterial({color:0x493329}));
  hair.position.y=2.18; hair.scale.set(.96,1,.96); hair.castShadow=true; player.add(hair);
  const legs=[],feet=[],arms=[];
  for(const side of [-1,1]){
    const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.46,8,16),shirt);
    arm.position.set(side*.39,1.2,0);arm.rotation.z=-side*.12;arm.castShadow=true;player.add(arm);arms.push(arm);
  }
  for(const x of [-.17,.17]){
    const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.64,8,16),pants);
    leg.position.set(x,.43,0); leg.castShadow=true; player.add(leg); legs.push(leg);
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.25,.17,.43),shoe);
    foot.position.set(x,.12,.17); foot.castShadow=true; player.add(foot); feet.push(foot);
  }
  player.position.set(0,.56,0);
  scene.add(player);
  return { player, body, head, hair, legs, feet, arms, velocityY:0, onGround:true, seated:false, crouching:false, activity:null };
}

export function setPlayerSeated(state,seated){
  const {body,head,hair,legs,feet,arms}=state;
  if(seated){
    body.position.y=1.02;body.rotation.x=0;
    arms?.forEach((arm,i)=>{arm.position.y=1.04;arm.rotation.z=i===0 ? -.35 : .35;});
    head.position.y=1.73;hair.position.y=1.86;
    legs[0].position.set(-.22,.55,.28);legs[1].position.set(.22,.55,.28);
    legs.forEach(leg=>leg.rotation.x=-Math.PI/2);
    feet[0].position.set(-.22,.48,.62);feet[1].position.set(.22,.48,.62);
    feet.forEach(foot=>foot.rotation.x=-Math.PI/2);
  }else{
    body.position.set(0,1.22,0);body.rotation.set(0,0,0);
    arms?.forEach((arm,i)=>{arm.position.set(i===0?-.39:.39,1.2,0);arm.rotation.set(0,0,i===0 ? .12 : -.12);});
    head.position.set(0,2.05,0);hair.position.set(0,2.18,0);
    legs[0].position.set(-.17,.43,0);legs[1].position.set(.17,.43,0);
    legs.forEach(leg=>leg.rotation.set(0,0,0));
    feet[0].position.set(-.17,.12,.17);feet[1].position.set(.17,.12,.17);
    feet.forEach(foot=>foot.rotation.set(0,0,0));
  }
}

export function updatePlayer(state, input, cameraYaw, delta, obstacles=[], groundY=0) {
  const {player,legs}=state;
  state.crouching=!!input.crouching;
  player.scale.y=state.crouching ? .68 : 1;
  const length=Math.hypot(input.x,input.forward);
  let moveX=0,moveZ=0;
  if(length>.05){
    const ix=input.x/Math.max(1,length), iz=input.forward/Math.max(1,length);
    const cos=Math.cos(cameraYaw), sin=Math.sin(cameraYaw);
    moveX=ix*cos-iz*sin; moveZ=-ix*sin-iz*cos;
  }
  const speed=state.crouching?2.8:(input.running?10:6);
  if(length>.05){
    const totalX=moveX*speed*delta, totalZ=moveZ*speed*delta;
    const radius=.28;
    function blocked(x,z){
      for(const obstacle of obstacles){
        if(obstacle.type==='circle'){
          if(obstacle.jumpable && player.position.y-groundY>=(obstacle.height||.72))continue;
          const dx=x-obstacle.x,dz=z-obstacle.z;
          const min=radius+obstacle.radius;
          const candidateDistance=Math.hypot(dx,dz);
          const currentDistance=Math.hypot(player.position.x-obstacle.x,player.position.z-obstacle.z);
          if(candidateDistance<min && !(currentDistance<min && candidateDistance>currentDistance+.001))return true;
        }else if(obstacle.type==='rect'){
          const nearX=Math.max(obstacle.minX,Math.min(x,obstacle.maxX));
          const nearZ=Math.max(obstacle.minZ,Math.min(z,obstacle.maxZ));
          const dx=x-nearX,dz=z-nearZ;
          if(dx*dx+dz*dz<radius*radius)return true;
        }else if(obstacle.type==='orientedRect'){
          const dx=x-obstacle.x,dz=z-obstacle.z,c=Math.cos(obstacle.yaw),s=Math.sin(obstacle.yaw);
          const localX=dx*c-dz*s,localZ=dx*s+dz*c;
          const nearX=Math.max(-obstacle.width/2,Math.min(localX,obstacle.width/2));
          const nearZ=Math.max(-obstacle.depth/2,Math.min(localZ,obstacle.depth/2));
          const ox=localX-nearX,oz=localZ-nearZ;
          if(ox*ox+oz*oz<radius*radius)return true;
        }
      }
      return false;
    }
    // Küçük adımlarla ilerle: hızlı hareket ederken engellerin içinden atlamayı önler.
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(totalX),Math.abs(totalZ))/.12));
    const stepX=totalX/steps, stepZ=totalZ/steps;
    for(let i=0;i<steps;i++){
      const nextX=player.position.x+stepX;
      if(!blocked(nextX,player.position.z)) player.position.x=nextX;
      const nextZ=player.position.z+stepZ;
      if(!blocked(player.position.x,nextZ)) player.position.z=nextZ;
    }
    player.rotation.y=Math.atan2(moveX,moveZ);
    const swing=Math.sin(performance.now()*.012*(input.running?1.6:1))*Math.min(1,length)*.45;
    legs[0].rotation.x=swing; legs[1].rotation.x=-swing;
  }else if(!state.seated){
    legs[0].rotation.x*=.8; legs[1].rotation.x*=.8;
  }
  // Ana adanın sınırı yalnızca ana ada bölgesinde uygulanır; uzak ev alanı serbesttir.
  const distance=Math.hypot(player.position.x,player.position.z);
  if(distance<100 && distance>68){player.position.x*=68/distance;player.position.z*=68/distance;}
  state.velocityY-=20*delta;
  player.position.y+=state.velocityY*delta;
  if(player.position.y<=groundY){player.position.y=groundY;state.velocityY=0;state.onGround=true;}
}
export function jumpPlayer(state){
  if(state.onGround){state.velocityY=8;state.onGround=false;}
}
