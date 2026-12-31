export function createControls(renderer, playerState) {
  const keys={};
  let joyX=0,joyY=0,running=false,draggingCamera=false,lastX=0,lastY=0;
  let cameraYaw=0,cameraPitch=.18,cameraDistance=9.5,interactRequested=false,firstPerson=false,crouchTouch=false;
  const activeTouchPoints=new Map();
  let pinchDistance=null;
  addEventListener('keydown',e=>{
    keys[e.key.toLowerCase()]=true;
    if(e.code==='Space'){e.preventDefault();jump();}
  });
  addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e'&&!e.repeat)interactRequested=true;});
  function jump(){
    if(playerState.onGround&&!playerState.seated){playerState.velocityY=8;playerState.onGround=false;}
  }
  document.getElementById('jump').addEventListener('pointerdown',e=>{e.preventDefault();jump();});
  const viewButton=document.getElementById('viewMode');
  viewButton.textContent='3. KİŞİ';
  const crosshair=document.getElementById('crosshair');
  function updateViewMode(){
    viewButton.textContent=firstPerson?'1. KİŞİ':'3. KİŞİ';
    crosshair.hidden=!(firstPerson&&window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    if(firstPerson&&window.matchMedia('(hover: hover) and (pointer: fine)').matches){
      if(document.pointerLockElement!==renderer.domElement){
        try{const lock=renderer.domElement.requestPointerLock();if(lock&&lock.catch)lock.catch(()=>{});}catch{}
      }
    }else if(document.pointerLockElement===renderer.domElement){
      document.exitPointerLock();
    }
  }
  viewButton.addEventListener('click',()=>{firstPerson=!firstPerson;updateViewMode();});
  const crouchButton=document.getElementById('crouch');
  crouchButton.addEventListener('pointerdown',e=>{e.preventDefault();crouchTouch=true;crouchButton.setPointerCapture(e.pointerId);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>crouchButton.addEventListener(type,()=>crouchTouch=false));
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
    return !!(target && target.closest && target.closest('#joy,#run,#jump,#crouch,#interact,#viewMode'));
  }
  function beginCameraDrag(e){
    const touch=e.pointerType==='touch';
    const mouse=e.pointerType==='mouse'&&e.button===2;
    if(!touch&&!mouse)return;
    if(touch&&isControlElement(e.target))return;
    e.preventDefault();
    if(touch){
      activeTouchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(activeTouchPoints.size>=2){
        const pts=[...activeTouchPoints.values()];
        pinchDistance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
        draggingCamera=false;
        return;
      }
    }
    draggingCamera=true;
    cameraPointerId=e.pointerId;
    lastX=e.clientX;
    lastY=e.clientY;
  }
  canvas.addEventListener('click',()=>{
    if(firstPerson&&window.matchMedia('(hover: hover) and (pointer: fine)').matches&&document.pointerLockElement!==canvas){
      try{const lock=canvas.requestPointerLock();if(lock&&lock.catch)lock.catch(()=>{});}catch{}
    }
  });
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===canvas)crosshair.hidden=!firstPerson;
    else crosshair.hidden=!(firstPerson&&window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  });
  function moveCameraDrag(e){
    // Pointer lock keeps the cursor fixed at screen center while mouse deltas rotate the view.
    if(firstPerson&&e.pointerType==='mouse'&&document.pointerLockElement===canvas){
      const dx=e.movementX||0,dy=e.movementY||0;
      if(dx||dy){
        cameraYaw-=dx*.012;
        cameraPitch=Math.max(-.35,Math.min(.85,cameraPitch+(firstPerson?-dy:dy)*.008));
      }
      return;
    }
    if(e.pointerType==='touch'&&activeTouchPoints.has(e.pointerId)){
      activeTouchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(activeTouchPoints.size>=2){
        e.preventDefault();
        const pts=[...activeTouchPoints.values()];
        const distance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
        if(pinchDistance!==null)cameraDistance=Math.max(1.15,Math.min(16,cameraDistance-(distance-pinchDistance)*.025));
        pinchDistance=distance;
        return;
      }
    }
    if(!draggingCamera||e.pointerId!==cameraPointerId)return;
    e.preventDefault();
    const dx=e.clientX-lastX,dy=e.clientY-lastY;
    lastX=e.clientX;lastY=e.clientY;
    cameraYaw-=dx*.012;
    cameraPitch=Math.max(-.35,Math.min(.85,cameraPitch-dy*.008));
  }
  function stopDrag(e){
    if(e&&e.pointerType==='touch'){
      activeTouchPoints.delete(e.pointerId);
      if(activeTouchPoints.size<2)pinchDistance=null;
    }
    if(e && e.pointerId!==cameraPointerId)return;
    draggingCamera=false;
    cameraPointerId=null;
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    cameraDistance=Math.max(1.15,Math.min(16,cameraDistance+Math.sign(e.deltaY)*.8));
  },{passive:false});
  document.addEventListener('pointerdown',beginCameraDrag,{capture:true,passive:false});
  document.addEventListener('pointermove',moveCameraDrag,{capture:true,passive:false});
  document.addEventListener('pointerup',stopDrag,true);
  document.addEventListener('pointercancel',stopDrag,true);
  addEventListener('blur',()=>{stopDrag();for(const key in keys)keys[key]=false;running=false;crouchTouch=false;});

  return {
    getCamera(){return {yaw:cameraYaw,pitch:cameraPitch,distance:cameraDistance,firstPerson};},
    consumeInteract(){const requested=interactRequested;interactRequested=false;return requested;},
    getMovement(){
      return {
        x:(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joyX,
        forward:(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joyY,
        running:running||!!keys.shift,
        crouching:crouchTouch||!!keys.control
      };
    }
  };
}