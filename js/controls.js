export function createControls(renderer, playerState) {
  const keys={};
  let joyX=0,joyY=0,running=false,draggingCamera=false,lastX=0,lastY=0;
  let cameraYaw=0,cameraPitch=.42;
  addEventListener('keydown',e=>{
    keys[e.key.toLowerCase()]=true;
    if(e.code==='Space'){e.preventDefault();jump();}
  });
  addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  function jump(){
    if(playerState.onGround){playerState.velocityY=8;playerState.onGround=false;}
  }
  document.getElementById('jump').addEventListener('pointerdown',e=>{e.preventDefault();jump();});
  const runButton=document.getElementById('run');
  runButton.addEventListener('pointerdown',e=>{e.preventDefault();running=true;});
  ['pointerup','pointerleave','pointercancel'].forEach(type=>runButton.addEventListener(type,()=>running=false));

  const joy=document.getElementById('joy'),stick=document.getElementById('stick');
  let active=false,cx=0,cy=0;
  joy.addEventListener('pointerdown',e=>{
    active=true;joy.setPointerCapture(e.pointerId);
    const rect=joy.getBoundingClientRect();cx=rect.left+rect.width/2;cy=rect.top+rect.height/2;
    moveJoy(e);
  });
  joy.addEventListener('pointermove',e=>{if(active)moveJoy(e);});
  function moveJoy(e){
    let dx=e.clientX-cx,dy=e.clientY-cy,length=Math.hypot(dx,dy),max=43;
    if(length>max){dx=dx/length*max;dy=dy/length*max;}
    joyX=dx/max;joyY=dy/max;
    stick.style.transform='translate('+dx+'px,'+dy+'px)';
  }
  function endJoy(){active=false;joyX=joyY=0;stick.style.transform='translate(0,0)';}
  joy.addEventListener('pointerup',endJoy);joy.addEventListener('pointercancel',endJoy);

  const canvas=renderer.domElement;
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    // Telefonda oyun alanına dokunup sürükleyerek kamerayı döndür.
    // Bilgisayarda eski sağ tık davranışı korunur.
    if(e.pointerType==='touch'||e.button===2){
      e.preventDefault();draggingCamera=true;lastX=e.clientX;lastY=e.clientY;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(!draggingCamera)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
    cameraYaw-=dx*.006;
    cameraPitch=Math.max(.12,Math.min(1.12,cameraPitch+dy*.004));
  });
  function stopDrag(){draggingCamera=false;}
  canvas.addEventListener('pointerup',stopDrag);
  canvas.addEventListener('pointercancel',stopDrag);addEventListener('blur',stopDrag);

  return {
    getCamera(){return {yaw:cameraYaw,pitch:cameraPitch};},
    getMovement(){
      return {
        x:(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joyX,
        forward:(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joyY,
        running:running||!!keys.shift
      };
    }
  };
}