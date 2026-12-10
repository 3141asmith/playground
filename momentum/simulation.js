(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const canvas=$('track'),ctx=canvas.getContext('2d');
 const trackLength=20,cartLength=2.2,stepSize=1/120,restSpeed=1e-6;
 const state={time:0,positionA:3.5,positionB:16.5,velocityA:4,velocityB:-2,running:false,paused:false,eventOccurred:false,eventResult:null,preEventVelocityA:4,preEventVelocityB:-2,stuck:false,wallBounces:0,secondaryCollisions:0,lastWallObject:null,edgeFlash:0,flash:0,complete:false};
 let lastFrame=0,accumulator=0,animationFrameId=0;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function config(){
  const eventType=$('event-type').value,sharedVelocity=Number($('joined-velocity').value);
  return {
   massA:Number($('mass-a').value),massB:Number($('mass-b').value),
   velocityA:eventType==='explosion'?sharedVelocity:Number($('velocity-a').value),
   velocityB:eventType==='explosion'?sharedVelocity:Number($('velocity-b').value),
   eventType,collisionType:$('collision-type').value,impulse:Number($('impulse').value),edgeRebound:$('edge-rebound').checked
  };
 }
 function calculate(c=config()){return MomentumModels.calculate(c);}
 function signed(value,digits=1){
  const rounded=Math.abs(value)<.5*Math.pow(10,-digits)?0:value;
  return (rounded>0?'+':'')+rounded.toFixed(digits).replace('-', '−');
 }
 function velocityText(value,digits=1){return signed(value,digits)+' m/s';}
 function momentumText(value){return signed(value)+' kg·m/s';}
 function energyText(value){return Math.max(0,value).toFixed(1)+' J';}
 function updateLabels(){
  $('mass-a-value').textContent=Number($('mass-a').value).toFixed(1)+' kg';
  $('mass-b-value').textContent=Number($('mass-b').value).toFixed(1)+' kg';
  $('velocity-a-value').textContent=velocityText(Number($('velocity-a').value));
  $('velocity-b-value').textContent=velocityText(Number($('velocity-b').value));
  $('joined-velocity-value').textContent=velocityText(Number($('joined-velocity').value));
  $('impulse-value').textContent=Number($('impulse').value).toFixed(Number($('impulse').value)%1?1:0)+' N·s';
 }
 function updateEventControls(){
  const explosion=$('event-type').value==='explosion';
  $('collision-velocities').hidden=explosion;
  $('explosion-velocity').hidden=!explosion;
  $('collision-options').hidden=explosion;
  $('explosion-options').hidden=!explosion;
 }
 function updateLedger(){
  const c=config(),beforeA=state.eventOccurred?state.preEventVelocityA:state.velocityA,beforeB=state.eventOccurred?state.preEventVelocityB:state.velocityB;
  const result=state.eventResult||calculate({...c,velocityA:beforeA,velocityB:beforeB});
  $('table-mass-a').textContent=c.massA.toFixed(1)+' kg';
  $('table-mass-b').textContent=c.massB.toFixed(1)+' kg';
  $('table-u-a').textContent=velocityText(beforeA);
  $('table-u-b').textContent=velocityText(beforeB);
  $('table-v-a').textContent=velocityText(result.finalVelocityA);
  $('table-v-b').textContent=velocityText(result.finalVelocityB);
  $('table-dp-a').textContent=signed(result.changeMomentumA)+' kg·m/s';
  $('table-dp-b').textContent=signed(result.changeMomentumB)+' kg·m/s';
  $('momentum-before').textContent=momentumText(result.momentumBefore);
  $('momentum-after').textContent=momentumText(result.momentumAfter);
  $('energy-before').textContent=energyText(result.kineticEnergyBefore);
  $('energy-after').textContent=energyText(result.kineticEnergyAfter);
  $('current-a').textContent=velocityText(state.velocityA,2);
  $('current-b').textContent=velocityText(state.velocityB,2);
  $('current-momentum').textContent=momentumText(c.massA*state.velocityA+c.massB*state.velocityB);
  $('time').textContent=state.time.toFixed(2)+' s';
  const isApproaching=state.velocityA>state.velocityB;
  if(state.running&&!state.paused){
   $('status').textContent=state.edgeFlash>0
    ?'Wall rebound · object '+state.lastWallObject
    :state.flash>0&&state.secondaryCollisions>0
     ?'Elastic collision after the event'
     :state.eventOccurred?(c.eventType==='explosion'?'Objects moving apart':'After the interaction')
      :isApproaching?'Approaching':'Moving apart · no collision';
  }
  if(state.eventOccurred){
   const interaction=c.eventType==='explosion'?'Explosion complete · the objects received equal and opposite impulses.':'Selected collision complete · momentum is conserved.';
   const later=state.secondaryCollisions?' '+state.secondaryCollisions+' later elastic collision'+(state.secondaryCollisions===1?'':'s')+' occurred.':'';
   const walls=state.wallBounces?' Track-wall impulses are external and can change current total momentum.':'';
   $('prediction-note').textContent=interaction+later+walls;
  }else if(state.wallBounces){
   $('prediction-note').textContent='Track-wall impulses have changed the pair momentum; collision values use the objects’ current velocities.';
  }else $('prediction-note').textContent=c.eventType==='explosion'
   ?'The objects start joined with the same initial velocity; shown values are after the selected impulse.'
   :isApproaching
    ?'Predicted values assume the selected collision occurs.'
    :'These are hypothetical collision values; the objects are not approaching in this setup.';
  $('track').setAttribute('aria-label','Two objects on a horizontal track. Object A velocity '+velocityText(state.velocityA,2)+', object B velocity '+velocityText(state.velocityB,2)+'. Positive velocity points right.');
 }
 function resetState(){
  const c=config(),explosion=c.eventType==='explosion';
  cancelFrame();
  Object.assign(state,{
   time:0,
   positionA:explosion?trackLength/2-cartLength/2:3.5,
   positionB:explosion?trackLength/2+cartLength/2:16.5,
   velocityA:c.velocityA,velocityB:c.velocityB,
   running:false,paused:false,eventOccurred:false,eventResult:null,
   preEventVelocityA:c.velocityA,preEventVelocityB:c.velocityB,
   stuck:false,wallBounces:0,secondaryCollisions:0,lastWallObject:null,
   edgeFlash:0,flash:0,complete:false
  });
  accumulator=0;lastFrame=0;
  $('status').textContent='Ready';$('start').textContent='Start simulation';
  $('pause').textContent='Pause';$('pause').disabled=true;$('stop').disabled=true;
 }
 function reset(){resetState();render();}
 function allObjectsAtRest(){return Math.abs(state.velocityA)<=restSpeed&&Math.abs(state.velocityB)<=restSpeed;}
 function completeSimulation(message){
  state.running=false;state.paused=false;state.complete=true;
  $('pause').disabled=true;$('stop').disabled=true;$('start').textContent='Run again';
  $('status').textContent=message;
  cancelFrame();
 }
 function start(){
  if(state.running){
   if(state.paused){
    state.paused=false;$('pause').textContent='Pause';
    $('status').textContent=state.eventOccurred?'After the interaction':'In motion';
    requestFrame();render();
   }
   return;
  }
  if(state.complete)resetState();
  const c=config(),result=calculate();
  state.running=true;state.paused=false;state.complete=false;
  $('start').textContent='Simulation running';$('pause').disabled=false;$('stop').disabled=false;
  if(c.eventType==='explosion'){
   state.preEventVelocityA=state.velocityA;state.preEventVelocityB=state.velocityB;
   state.eventResult=result;state.velocityA=result.finalVelocityA;state.velocityB=result.finalVelocityB;
   state.eventOccurred=true;state.flash=.45;$('status').textContent='Explosion · objects moving apart';
  }else $('status').textContent=c.velocityA>c.velocityB?'Approaching':'Moving apart · no collision';
  if(allObjectsAtRest())completeSimulation('Objects at rest');
  else requestFrame();
  render();
 }
 function step(delta){
  if(!state.running||state.paused||state.complete||!Number.isFinite(delta)||delta<=0)return;
  const c=config();
  let remaining=delta;
  const minEdge=cartLength/2,maxEdge=trackLength-cartLength/2;
  let eventCount=0;
  while(remaining>1e-10&&eventCount++<12&&state.running){
   let nextTime=remaining,event=null,eventObject=null;
   const canCollide=!state.stuck&&(c.eventType==='collision'||state.eventOccurred);
   if(canCollide&&state.velocityA>state.velocityB){
    const gap=state.positionB-state.positionA-cartLength;
    const collisionTime=Math.max(0,gap/(state.velocityA-state.velocityB));
    if(gap>=-1e-9&&collisionTime<=nextTime){nextTime=collisionTime;event='object-collision';}
   }
   if(state.stuck){
    const centre=(state.positionA+state.positionB)/2,velocity=(state.velocityA+state.velocityB)/2;
    const groupMin=cartLength,groupMax=trackLength-cartLength;
    const wallTime=velocity>0?(groupMax-centre)/velocity:velocity<0?(groupMin-centre)/velocity:Infinity;
    if(wallTime>=-1e-9&&wallTime<=nextTime){nextTime=Math.max(0,wallTime);event='joined-wall';}
   }else{
    for(const object of ['A','B']){
     const position=object==='A'?state.positionA:state.positionB;
     const velocity=object==='A'?state.velocityA:state.velocityB;
     const wallTime=velocity>0?(maxEdge-position)/velocity:velocity<0?(minEdge-position)/velocity:Infinity;
     if(wallTime>=-1e-9&&wallTime<=nextTime){nextTime=Math.max(0,wallTime);event='wall';eventObject=object;}
    }
   }
   state.positionA+=state.velocityA*nextTime;
   state.positionB+=state.velocityB*nextTime;
   state.time+=nextTime;remaining-=nextTime;
   if(!event)break;
   if(event==='object-collision'){
    const midpoint=(state.positionA+state.positionB)/2;
    state.positionA=midpoint-cartLength/2;state.positionB=midpoint+cartLength/2;
    const primary=!state.eventOccurred;
    const result=calculate({
     ...c,eventType:'collision',
     collisionType:primary?c.collisionType:'elastic',
     velocityA:state.velocityA,velocityB:state.velocityB
    });
    if(primary){
     state.preEventVelocityA=state.velocityA;state.preEventVelocityB=state.velocityB;
     state.eventResult=result;state.eventOccurred=true;state.stuck=c.collisionType==='stick';
    }else state.secondaryCollisions++;
    state.velocityA=result.finalVelocityA;state.velocityB=result.finalVelocityB;
    if(state.stuck)state.velocityB=state.velocityA;
    state.lastWallObject=null;state.flash=.45;
   }else{
    if(event==='joined-wall'){
     const groupCentre=state.velocityA>0?trackLength-cartLength:cartLength;
     state.positionA=groupCentre-cartLength/2;state.positionB=groupCentre+cartLength/2;
     eventObject='A + B';
    }else if(eventObject==='A')state.positionA=state.velocityA>0?maxEdge:minEdge;
    else state.positionB=state.velocityB>0?maxEdge:minEdge;
    if(!c.edgeRebound){
     completeSimulation(state.eventOccurred?'Track edge reached':'No collision · track edge reached');
     break;
    }
    if(event==='joined-wall'){
     state.velocityA=-state.velocityA;state.velocityB=state.velocityA;
    }else if(eventObject==='A')state.velocityA=-state.velocityA;
    else state.velocityB=-state.velocityB;
    state.wallBounces++;state.lastWallObject=eventObject;state.edgeFlash=.35;state.flash=0;
   }
  }
  state.flash=Math.max(0,state.flash-delta);
  state.edgeFlash=Math.max(0,state.edgeFlash-delta);
  if(state.running&&allObjectsAtRest())completeSimulation('Objects at rest');
 }
 function resize(){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
  const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  return {width:rect.width,height:rect.height};
 }
 function drawArrow(x,y,velocity,color,scale,width){
  const direction=Math.sign(velocity),length=Math.min(Math.abs(velocity)*scale,Math.max(20,width*.24));
  ctx.font='10px DM Sans, sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';
  ctx.fillStyle=color;ctx.fillText(velocityText(velocity),x,y-8);
  if(!direction||length<3)return;
  const end=x+direction*length;
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end,y);ctx.stroke();
  ctx.beginPath();ctx.moveTo(end,y);ctx.lineTo(end-direction*7,y-4);ctx.lineTo(end-direction*7,y+4);ctx.closePath();ctx.fill();
 }
 function drawObject(x,y,width,height,label,color){
  ctx.fillStyle=color;ctx.fillRect(x-width/2,y-height/2,width,height);
  ctx.fillStyle='#faf9f5';ctx.font='600 15px Space Grotesk, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y);
  ctx.fillStyle='#4a4b45';
  for(const wheelX of [x-width*.3,x+width*.3]){ctx.beginPath();ctx.arc(wheelX,y+height/2+4,4,0,Math.PI*2);ctx.fill();}
 }
 function drawScene(){
  const {width:w,height:h}=resize(),trackY=h*.72,padding=38,usable=w-padding*2,scale=usable/trackLength;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#e9eee6';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#f7f6f0';ctx.fillRect(padding,16,usable,h-32);
  ctx.strokeStyle='#778479';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(padding,trackY);ctx.lineTo(w-padding,trackY);ctx.stroke();
  ctx.fillStyle=$('edge-rebound').checked?'#4785a0':'#9da69a';
  ctx.fillRect(padding-4,trackY-25,8,31);ctx.fillRect(w-padding-4,trackY-25,8,31);
  ctx.strokeStyle='#abb4a8';ctx.lineWidth=1;ctx.font='9px DM Sans, sans-serif';ctx.fillStyle='#686a60';ctx.textAlign='center';
  for(let metre=0;metre<=trackLength;metre+=5){
   const x=padding+metre*scale;ctx.beginPath();ctx.moveTo(x,trackY-6);ctx.lineTo(x,trackY+7);ctx.stroke();
   ctx.fillText(metre+' m',x,trackY+22);
  }
  const xA=padding+clamp(state.positionA,0,trackLength)*scale,xB=padding+clamp(state.positionB,0,trackLength)*scale;
  const cartWidth=cartLength*scale,cartHeight=38,cartY=trackY-cartHeight/2-5,arrowScale=Math.min(12,usable/34);
  drawArrow(xA,cartY-cartHeight/2-14,state.velocityA,'#b64223',arrowScale,usable);
  drawArrow(xB,cartY-cartHeight/2-14,state.velocityB,'#4785a0',arrowScale,usable);
  drawObject(xA,cartY,cartWidth,cartHeight,'A','#b64223');
  drawObject(xB,cartY,cartWidth,cartHeight,'B','#4785a0');
  if(state.flash>0){
   const center=(xA+xB)/2,alpha=state.flash/.45,radius=18+(1-alpha)*14;
   ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle='#c98542';ctx.lineWidth=3;
   for(let i=0;i<8;i++){const angle=i*Math.PI/4;ctx.beginPath();ctx.moveTo(center+Math.cos(angle)*radius,cartY+Math.sin(angle)*radius);ctx.lineTo(center+Math.cos(angle)*(radius+12),cartY+Math.sin(angle)*(radius+12));ctx.stroke();}
   ctx.restore();
  }
  if(state.edgeFlash>0){
   const x=state.lastWallObject==='A'?xA:state.lastWallObject==='B'?xB:(xA+xB)/2;
   const alpha=state.edgeFlash/.35;
   ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle='#d6a64f';ctx.lineWidth=2;
   for(let i=0;i<5;i++){const y=cartY-16+i*7;ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+9,y);ctx.stroke();}
   ctx.restore();
  }
  ctx.fillStyle='#686a60';ctx.font='10px DM Sans, sans-serif';ctx.textAlign='right';ctx.fillText('Positive direction →',w-padding,h-10);
 }
 function render(){
  drawScene();updateLabels();updateLedger();
  $('start').disabled=state.running&&!state.paused;
  $('pause').disabled=!state.running;
  $('stop').disabled=!state.running;
  $('pause').textContent=state.paused?'Resume':'Pause';
 }
 function cancelFrame(){
  if(animationFrameId){cancelAnimationFrame(animationFrameId);animationFrameId=0;}
  lastFrame=0;accumulator=0;
 }
 function requestFrame(){
  if(state.running&&!state.paused&&!document.hidden&&!animationFrameId)animationFrameId=requestAnimationFrame(frame);
 }
 function onChange(){updateEventControls();reset();}
 ['mass-a','mass-b','velocity-a','velocity-b','joined-velocity','impulse','collision-type','edge-rebound'].forEach(id=>{
  $(id).addEventListener('input',onChange);$(id).addEventListener('change',onChange);
 });
 $('event-type').addEventListener('change',onChange);
 $('start').addEventListener('click',start);
 $('pause').addEventListener('click',()=>{
  if(!state.running)return;
  state.paused=!state.paused;
  $('status').textContent=state.paused?'Paused':state.eventOccurred?'After the interaction':'In motion';
  cancelFrame();if(!state.paused)requestFrame();render();
 });
 $('stop').addEventListener('click',()=>{if(state.running)completeSimulation('Stopped by user');render();});
 $('reset').addEventListener('click',reset);
 const notesDialog=$('momentum-notes');
 $('open-notes').addEventListener('click',()=>notesDialog.showModal());
 $('close-notes').addEventListener('click',()=>notesDialog.close());
 notesDialog.addEventListener('cancel',event=>{event.preventDefault();notesDialog.close();});
 notesDialog.addEventListener('click',event=>{if(event.target===notesDialog)notesDialog.close();});
 document.addEventListener('visibilitychange',()=>{
  cancelFrame();if(!document.hidden)requestFrame();
 });
 window.addEventListener('resize',render);
 function frame(now){
  animationFrameId=0;
  if(lastFrame&&!state.paused&&!document.hidden&&state.running){
   accumulator+=Math.min((now-lastFrame)/1000,.1);
   while(accumulator>=stepSize&&state.running){step(stepSize);accumulator-=stepSize;}
  }
  lastFrame=now;render();requestFrame();
 }
 updateEventControls();resetState();render();
 window.momentumLab={state,config,calculate,start,step,reset};
})();
