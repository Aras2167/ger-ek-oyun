import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function updateCamera(camera, player, controls, delta) {
  const {yaw,pitch}=controls.getCamera();
  const radius=controls.getCamera().distance??9.5,horizontal=Math.cos(pitch)*radius;
  const offset=new THREE.Vector3(Math.sin(yaw)*horizontal,Math.sin(pitch)*radius,Math.cos(yaw)*horizontal);
  const target=new THREE.Vector3(player.position.x,player.position.y+2.05,player.position.z);
  camera.position.lerp(target.clone().add(offset),1-Math.pow(.001,delta));
  camera.lookAt(target);
}