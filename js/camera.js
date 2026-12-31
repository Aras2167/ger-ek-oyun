import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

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
  camera.position.lerp(goal,camera.position.distanceTo(goal)>30?1:smooth);
  camera.lookAt(target);
}