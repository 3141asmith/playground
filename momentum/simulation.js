(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const canvas=$('track'),ctx=canvas.getContext('2d');
 const trackLength=20,cartLength=2.2,stepSize=1/120,maxTime=10;
 const state={time:0,positionA:3.5,positionB:16.5,velocityA:4,velocityB:-2,running:false,paused:false,eventOccurred:false,flash:0,complete:false};
 let lastFrame=0,accumulator=0;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function config(){
  const eventType=$('event-type').value,sharedVelocity=Number($('joined-velocity').value);
  return {
   massA:Number($('mass-a').value),massB:Number($('mass-b').value),
   velocityA:eventType==='explosion'?sharedVelocity:Number($('velocity-a').value),
   velocityB:eventType==='explosion'?sharedVelocity:Number($('velocity-b').value),
   eventType,collisionType:$('collision-type').value,impulse:Number($('impulse').value)
  };
 }
 function calculate(){return MomentumModels.calculate(config());}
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
  const c=config(),result=calculate();
  $('table-mass-a').textContent=c.massA.toFixed(1)+' kg';
  $('table-mass-b').textContent=c.massB.toFixed(1)+' kg';
  $('table-u-a').textContent=velocityText(c.velocityA);
  $('table-u-b').textContent=velocityText(c.velocityB);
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
  $('time').textContent=state.time.toFixed(2)+' s';
  const isApproaching=c.velocityA>c.velocityB;
  if(state.running&&!state.paused){
   $('status').textContent=state.eventOccurred?(c.eventType==='explosion'?'Objects moving apart':'After the interaction'):isApproaching?'Approaching':'Moving apart · no collision';
  }
  $('prediction-note').textContent=state.eventOccurred
   ?(c.eventType==='explosion'?'Explosion complete · the objects received equal and opposite impulses.':'Collision complete · momentum is conserved.')
   :c.eventType==='explosion'
    ?'The objects start joined with the same initial velocity; shown values are after the selected impulse.'
    :isApproaching
     ?'Predicted values assume the selected collision occurs.'
     :'These are hypothetical collision values; the objects are not approaching in this setup.';
  $('track').setAttribute('aria-label','Two objects on a horizontal track. Object A velocity '+velocityText(state.velocityA,2)+', object B velocity '+velocityText(state.velocityB,2)+'. Positive velocity points right.');
 }
 function resetState(){
  const c=config(),explosion=c.eventType==='explosion';
  Object.assign(state,{
   time:0,
   positionA:explosion?trackLength/2-cartLength/2:3.5,
   positionB:explosion?trackLength/2+cartLength/2:16.5,
   velocityA:c.velocityA,velocityB:c.velocityB,
   running:false,paused:false,eventOccurred:false,flash:0,complete:false
  });
  accumulator=0;lastFrame=0;
  $('status').textContent='Ready';$('start').textContent='Start simulation';
  $('pause').textContent='Pause';$('pause').disabled=true;
 }
 function reset(){resetState();render();}
 function start(){
  if(state.running){
   if(state.paused){state.paused=false;$('pause').textContent='Pause';$('status').textContent=state.eventOccurred?'After the interaction':'In motion';}
   return;
  }
  if(state.complete)resetState();
  const c=config(),result=calculate();
  state.running=true;state.paused=false;state.complete=false;
  $('start').textContent='Simulation running';$('pause').disabled=false;
  if(c.eventType==='explosion'){
   state.velocityA=result.finalVelocityA;state.velocityB=result.finalVelocityB;
   state.eventOccurred=true;state.flash=.45;$('status').textContent='Explosion · objects moving apart';
  }else $('status').textContent=c.velocityA>c.velocityB?'Approaching':'Moving apart · no collision';
  render();
 }
 function step(delta){
  if(!state.running||state.paused||state.complete)return;
  const c=config();
  let remaining=delta;
  if(c.eventType==='collision'&&!state.eventOccurred&&state.velocityA>state.velocityB){
   const gap=state.positionB-state.positionA-cartLength;
   const timeToCollision=gap/(state.velocityA-state.velocityB);
   if(timeToCollision>=0&&timeToCollision<=remaining){
    state.positionA+=state.velocityA*timeToCollision;
    state.positionB+=state.velocityB*timeToCollision;
    const midpoint=(state.positionA+state.positionB)/2;
    state.positionA=midpoint-cartLength/2;state.positionB=midpoint+cartLength/2;
    const result=calculate();
    state.velocityA=result.finalVelocityA;state.velocityB=result.finalVelocityB;
    state.eventOccurred=true;state.flash=.45;
    remaining-=timeToCollision;
   }
  }
  state.positionA+=state.velocityA*remaining;
  state.positionB+=state.velocityB*remaining;
  state.time+=delta;
  state.flash=Math.max(0,state.flash-delta);
  const edge=cartLength/2;
  if(state.positionA<edge||state.positionA>trackLength-edge||state.positionB<edge||state.positionB>trackLength-edge||state.time>=maxTime){
   state.running=false;state.paused=false;state.complete=true;
   $('pause').disabled=true;$('start').textContent='Run again';
   $('status').textContent=state.eventOccurred?'Objects reached the end of the track':'No collision · run ended before impact';
  }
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
  ctx.fillStyle='#686a60';ctx.font='10px DM Sans, sans-serif';ctx.textAlign='right';ctx.fillText('Positive direction →',w-padding,h-10);
 }
 function render(){
  drawScene();updateLabels();updateLedger();
  $('start').disabled=state.running&&!state.paused;
  $('pause').disabled=!state.running;
  $('pause').textContent=state.paused?'Resume':'Pause';
 }
 function onChange(){updateEventControls();reset();}
 ['mass-a','mass-b','velocity-a','velocity-b','joined-velocity','impulse','collision-type'].forEach(id=>{
  $(id).addEventListener('input',onChange);$(id).addEventListener('change',onChange);
 });
 $('event-type').addEventListener('change',onChange);
 $('start').addEventListener('click',start);
 $('pause').addEventListener('click',()=>{
  if(!state.running)return;
  state.paused=!state.paused;
  $('status').textContent=state.paused?'Paused':state.eventOccurred?'After the interaction':'In motion';
  lastFrame=0;accumulator=0;render();
 });
 $('reset').addEventListener('click',reset);
 document.addEventListener('visibilitychange',()=>{lastFrame=0;accumulator=0;});
 window.addEventListener('resize',render);
 function frame(now){
  if(lastFrame&&!state.paused&&!document.hidden&&state.running){
   accumulator+=Math.min((now-lastFrame)/1000,.1);
   while(accumulator>=stepSize){step(stepSize);accumulator-=stepSize;}
  }
  lastFrame=now;render();requestAnimationFrame(frame);
 }
 updateEventControls();resetState();render();requestAnimationFrame(frame);
 window.momentumLab={state,config,calculate,start,step,reset};
})();
