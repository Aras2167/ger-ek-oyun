export function createControls(renderer, playerState) {
  const keys={};
  let joyX=0,joyY=0,running=false,draggingCamera=false,lastX=0,lastY=0;
  let cameraYaw=0,cameraPitch=.42,interactRequested=false;
  addEventListener('keydown',e=>{
    keys[e.key.toLowerCase()]=true;
    if(e.code==='Space'){e.preventDefault();jump();}
  });
  addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);\n  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e'&&!e.repeat)interactRequested=true;});\n  document.getElementById('interact').addEventListener('pointerdown',()=>{interactRequested=true;});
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
  canvas.style.touchAction='none';
  document.body.style.touchAction='none';
  canvas.addEventListener('contextmenu',e=>e.preventDefault());

  // Listen at document level so mobile browsers and overlays do not
  // prevent the game surface from receiving camera drag movements.
  let cameraPointerId=null;
  function isControlElement(target){
    return !!(target && target.closest && target.closest('#joy,#run,#jump'));
  }
  function beginCameraDrag(e){
    const touch=e.pointerType==='touch';
    const mouse=e.pointerType==='mouse'&&e.button===2;
    if(!touch&&!mouse)return;
    if(touch&&isControlElement(e.target))return;
    e.preventDefault();
    draggingCamera=true;
    cameraPointerId=e.pointerId;
    lastX=e.clientX;
    lastY=e.clientY;
  }
  function moveCameraDrag(e){
    if(!draggingCamera||e.pointerId!==cameraPointerId)return;
    e.preventDefault();
    const dx=e.clientX-lastX,dy=e.clientY-lastY;
    lastX=e.clientX;lastY=e.clientY;
    cameraYaw-=dx*.012;
    cameraPitch=Math.max(.12,Math.min(1.12,cameraPitch+dy*.008));
  }
  function stopDrag(e){
    if(e && e.pointerId!==cameraPointerId)return;
    draggingCamera=false;
    cameraPointerId=null;
  }
  document.addEventListener('pointerdown',beginCameraDrag,{capture:true,passive:false});
  document.addEventListener('pointermove',moveCameraDrag,{capture:true,passive:false});
  document.addEventListener('pointerup',stopDrag,true);
  document.addEventListener('pointercancel',stopDrag,true);
  addEventListener('blur',()=>stopDrag());

  return {
    getCamera(){return {yaw:cameraYaw,pitch:cameraPitch};},\n    consumeInteract(){const requested=interactRequested;interactRequested=false;return requested;},
    getMovement(){
      return {
        x:(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joyX,
        forward:(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joyY,
        running:running||!!keys.shift
      };
    }
  };
}