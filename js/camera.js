import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Ev (500,500) ve market (600,500) ic odalari, duvarlardan biraz iceride. world.js olculeriyle ayni kalmali.
const rooms=[{x:500,z:500,w:17.3,d:13.3},{x:600,z:500,w:20.3,d:15.3}];

export function updateCamera(camera, player, controls, delta) {
  const {yaw,pitch,distance=9.5,firstPerson=false}=controls.getCamera();
  const smooth=1-Math.pow(.001,delta);
  player.visible=!firstPerson;
  if(firstPerson){
    const eye=new THREE.Vector3(player.position.x,player.position.y+(player.scale.y<.8?1.08:1.62),player.position.z);
    const direction=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
    camera.position.lerp(eye,camera.position.distanceTo(eye)>30?1:smooth);
    camera.lookAt(eye.clone().add(direction.multiplyScalar(12)));
    return;
  }
  const horizontal=Math.cos(pitch)*distance;
  const offset=new THREE.Vector3(Math.sin(yaw)*horizontal,Math.sin(pitch)*distance,Math.cos(yaw)*horizontal);
  const target=new THREE.Vector3(player.position.x,player.position.y+2.05,player.position.z);
  const goal=target.clone().add(offset);
  const room=rooms.find(r=>Math.abs(player.position.x-r.x)<r.w+1&&Math.abs(player.position.z-r.z)<r.d+1);
  if(room){
    goal.x=THREE.MathUtils.clamp(goal.x,room.x-room.w,room.x+room.w);
    goal.z=THREE.MathUtils.clamp(goal.z,room.z-room.d,room.z+room.d);
    // Duvara dayaninca kamera yukselir, oyuncunun kafasinin icine girmez.
    goal.y=Math.min(6.4,goal.y+(distance-Math.hypot(goal.x-target.x,goal.z-target.z))*.3);
  }
  camera.position.lerp(goal,camera.position.distanceTo(goal)>30?1:smooth);
  camera.lookAt(target);
}