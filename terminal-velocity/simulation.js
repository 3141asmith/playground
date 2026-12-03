(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const g=9.81,airDensity=1.225,airViscosity=1.81e-5,waterViscosity=.001002,dt=1/120,sampleInterval=1/30;
 const presets={
  steel:{mass:.5,area:.003,volume:.06},
  tennis:{mass:.058,area:.0035,volume:.157},
  skydiver:{mass:75,area:.7,volume:70},
  custom:{mass:.5,area:.01,volume:.5}
 };
 const world=$('world'),worldCtx=world.getContext('2d'),chart=$('chart'),chartCtx=chart.getContext('2d');
 const chartTooltip=$('chart-tooltip'),chartContainer=$('chart-container'),graphPanel=chart.closest('.graph');
 const state={time:0,distance:0,velocity:0,acceleration:g,running:false,paused:false,landed:false,enteredLiquid:false};
 const runColors=['#315f4e','#b64223','#4785a0','#695695','#b29350','#287c78','#a34d76','#6b7b3c'];
 let samples=[],comparisonRuns=[],lastSample=0,lastFrame=0,accumulator=0;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function config(){
  const liquid=$('liquid').value==='liquid';
  return {
   mass:Number($('mass').value),area:Number($('area').value),volume:Number($('volume').value)/1000,
   parachute:$('parachute').checked,canopyArea:Number($('canopy-area').value),
   liquid,liquidDensity:$('liquid-type').value==='water'?1000:900,
   oilViscosity:Number($('oil-viscosity').value)/1000,
   surface:Number($('surface-depth').value),liquidDepth:Number($('liquid-depth').value),
   dropHeight:Number($('drop-height').value)
  };
 }
 function dragMagnitude(c,submerged,speed){
  if(speed===0)return 0;
  const density=submerged?c.liquidDensity:airDensity;
  const viscosity=submerged?($('liquid-type').value==='water'?waterViscosity:c.oilViscosity):airViscosity;
  const diameter=Math.sqrt(4*c.area/Math.PI);
  const reynolds=density*speed*diameter/viscosity;
  const coefficient=reynolds<1000?24/reynolds*(1+.15*Math.pow(reynolds,.687)):.44;
  const bodyDrag=.5*density*coefficient*c.area*speed*speed;
  const canopyDrag=!submerged&&c.parachute?0.5*density*1.5*c.canopyArea*speed*speed:0;
  return bodyDrag+canopyDrag;
 }
 function terminalSpeed(c,submerged){
  const density=submerged?c.liquidDensity:airDensity;
  const effectiveWeight=c.mass*g-(submerged?density*c.volume*g:0);
  if(effectiveWeight===0)return 0;
  const target=Math.abs(effectiveWeight),direction=Math.sign(effectiveWeight);
  let low=0,high=1;
  while(dragMagnitude(c,submerged,high)<target)high*=2;
  for(let i=0;i<48;i++){
   const middle=(low+high)/2;
   if(dragMagnitude(c,submerged,middle)<target)low=middle;
   else high=middle;
  }
  return direction*(low+high)/2;
 }
 function solveVelocity(c,submerged,oldVelocity,freeAcceleration,delta){
  const unopposed=oldVelocity+freeAcceleration*delta;
  const residual=velocity=>velocity-oldVelocity-freeAcceleration*delta+
   Math.sign(velocity)*dragMagnitude(c,submerged,Math.abs(velocity))*delta/c.mass;
  let low=Math.min(oldVelocity,unopposed,0),high=Math.max(oldVelocity,unopposed,0);
  let lowResidual=residual(low),highResidual=residual(high),span=Math.max(1,high-low);
  for(let i=0;i<32&&(lowResidual>0||highResidual<0);i++){
   if(lowResidual>0){low-=span;lowResidual=residual(low);}
   if(highResidual<0){high+=span;highResidual=residual(high);}
   span*=2;
  }
  for(let i=0;i<36;i++){
   const middle=(low+high)/2;
   if(residual(middle)<0)low=middle;
   else high=middle;
  }
  return (low+high)/2;
 }
 function recordImpact(time,velocity,liquid){
  samples.push({time,velocity,liquid,parachute:$('parachute').checked},{time,velocity:0,liquid,parachute:$('parachute').checked});
  lastSample=time;
 }
 function runDescription(c,trace){
  const environment=c.liquid?$('liquid-type').selectedOptions[0].textContent:'air only';
  const viscosity=c.liquid&&$('liquid-type').value==='oil'?' · '+Math.round(c.oilViscosity*1000)+' mPa·s':'';
  const usedParachute=trace.some(sample=>sample.parachute&&!sample.liquid);
  return c.mass.toFixed(2)+' kg · '+environment+viscosity+(usedParachute?' · parachute':'');
 }
 function saveCurrentRun(){
  if(samples.length<2||state.time<=0)return false;
  const c=config(),trace=samples.map(sample=>({...sample}));
  comparisonRuns.push({
   samples:trace,
   color:runColors[comparisonRuns.length%runColors.length],
   label:runDescription(c,trace)
  });
  state.running=false;
  state.paused=false;
  prepare();
  return true;
 }
 function updateGraphLegend(c){
  const legend=$('graph-legend');
  legend.replaceChildren();
  const entries=comparisonRuns.map((run,index)=>({label:'Run '+(index+1)+' · '+run.label,color:run.color}));
  entries.push({label:'Current · '+runDescription(c,samples),color:runColors[comparisonRuns.length%runColors.length]});
  entries.forEach(entry=>{
   const span=document.createElement('span'),swatch=document.createElement('i');
   swatch.className='run-key';swatch.style.setProperty('--run-color',entry.color);
   span.append(swatch,document.createTextNode(entry.label));legend.append(span);
  });
 }
 function prepare(){
  Object.assign(state,{time:0,distance:0,velocity:0,acceleration:g,running:false,paused:false,landed:false,enteredLiquid:false});
  samples=[{time:0,velocity:0,liquid:false,parachute:$('parachute').checked}];lastSample=0;accumulator=0;lastFrame=0;
  $('status').textContent='Ready';$('pause').textContent='Pause';$('pause').disabled=true;
  render();
 }
 function start(){
  if(state.running&&!state.landed)return;
  if(!$('volume').checkValidity()){
   $('status').textContent='Enter a valid object volume';
   $('volume').reportValidity();
   return;
  }
  prepare();state.running=true;$('status').textContent='Falling';$('pause').disabled=false;
 }
 function step(delta){
  if(!state.running||state.paused||state.landed)return;
  const c=config(),submerged=c.liquid&&state.distance>=c.surface;
  if(submerged&&!state.enteredLiquid)state.enteredLiquid=true;
  const density=submerged?c.liquidDensity:airDensity;
  const buoyancy=submerged?density*c.volume*g:0;
  const oldVelocity=state.velocity,oldDistance=state.distance;
  const freeAcceleration=(c.mass*g-buoyancy)/c.mass;
  state.velocity=solveVelocity(c,submerged,oldVelocity,freeAcceleration,delta);
  state.acceleration=(state.velocity-oldVelocity)/delta;
  state.distance+=(oldVelocity+state.velocity)*.5*delta;
  if(c.liquid&&oldDistance<c.surface&&state.distance>=c.surface)state.distance=c.surface;
  if(c.liquid&&submerged&&oldDistance>=c.surface&&state.distance<c.surface){
   recordImpact(state.time+delta,state.velocity,true);
   state.distance=c.surface;state.velocity=0;state.acceleration=0;state.landed=true;state.running=false;
  }
  const end=c.liquid?c.surface+c.liquidDepth:c.dropHeight;
  if(state.distance>=end){
   recordImpact(state.time+delta,state.velocity,submerged);
   state.distance=end;state.velocity=0;state.landed=true;state.running=false;
  }
  state.time+=delta;
  if(state.time-lastSample>=sampleInterval){
   samples.push({time:state.time,velocity:state.velocity,liquid:state.enteredLiquid,parachute:c.parachute});
   lastSample=state.time;
   if(samples.length>5000)samples.shift();
  }
  if(state.landed){
   $('status').textContent=c.liquid&&state.distance<=c.surface?'Floating at the surface':'At the bottom';
   $('pause').disabled=true;
  }
 }
 function resize(canvas,ctx){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
  const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  return {width:rect.width,height:rect.height};
 }
 function drawWorld(){
  const {width:w,height:h}=resize(world,worldCtx),c=config(),ctx=worldCtx;
  ctx.clearRect(0,0,w,h);
  const total=c.liquid?c.surface+c.liquidDepth:c.dropHeight;
  const top=18,bottom=h-21,scale=(bottom-top)/total,surfaceY=top+c.surface*scale;
  ctx.fillStyle='#e7ecdf';ctx.fillRect(0,top,w,bottom-top);
  if(c.liquid){
   ctx.fillStyle=$('liquid-type').value==='water'?'#dcebf0':'#e9e3ce';
   ctx.fillRect(0,surfaceY,w,bottom-surfaceY);
   ctx.strokeStyle=$('liquid-type').value==='water'?'#4785a0':'#b29350';ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(0,surfaceY);ctx.lineTo(w,surfaceY);ctx.stroke();
   ctx.fillStyle='#536b70';ctx.font='10px DM Sans, sans-serif';ctx.textAlign='left';ctx.fillText($('liquid-type').value==='water'?'WATER':'OIL',12,surfaceY+17);
  }
  ctx.strokeStyle='#cbd1c4';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){
   const y=top+(bottom-top)*i/4;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();
   ctx.fillStyle='#73786e';ctx.font='9px DM Sans, sans-serif';ctx.textAlign='right';ctx.fillText((total*i/4).toFixed(0)+' m',w-9,y-4);
  }
  const itemY=clamp(top+state.distance*scale,top+14,bottom-12),x=w*.5;
  const submerged=c.liquid&&state.distance>=c.surface;
  if(c.parachute&&!submerged){
   const canopyWidth=clamp(24+Math.sqrt(c.canopyArea)*9,38,100),canopyTop=Math.max(2,itemY-38);
   ctx.beginPath();ctx.moveTo(x-canopyWidth/2,canopyTop+15);ctx.quadraticCurveTo(x,canopyTop-12,x+canopyWidth/2,canopyTop+15);ctx.quadraticCurveTo(x,canopyTop+25,x-canopyWidth/2,canopyTop+15);ctx.fillStyle='#c96b48';ctx.fill();
   ctx.strokeStyle='#765241';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-canopyWidth/2,canopyTop+15);ctx.lineTo(x-5,itemY-5);ctx.moveTo(x+canopyWidth/2,canopyTop+15);ctx.lineTo(x+5,itemY-5);ctx.stroke();
  }
  ctx.beginPath();ctx.arc(x,itemY,11,0,Math.PI*2);ctx.fillStyle='#b64223';ctx.fill();
  ctx.beginPath();ctx.arc(x-3,itemY-3,3,0,Math.PI*2);ctx.fillStyle='#f3c4a5';ctx.fill();
  if($('show-vectors').checked)drawForces(x,itemY,w,h,c,submerged);
  const environment=c.liquid?$('liquid-type').value:'air';
  const vectorDescription=$('show-vectors').checked?' Force vectors show weight, drag'+(submerged?', and buoyancy':'')+'.':'';
  $('world').setAttribute('aria-label','Animated object falling through '+environment+'.'+vectorDescription);
 }
 function drawVector(ctx,x,y,magnitude,downward,color,label,weight,h){
  if(magnitude<.01)return;
  const direction=downward?1:-1;
  const available=downward?h-y-26:y-20;
  const length=Math.min(clamp(magnitude/weight*58,7,82),Math.max(0,available));
  if(length<3)return;
  const tip=y+direction*length;
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,tip);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x,tip);ctx.lineTo(x-4,tip-direction*7);ctx.lineTo(x+4,tip-direction*7);ctx.closePath();ctx.fill();
  ctx.font='9px DM Sans, sans-serif';ctx.textAlign='left';
  ctx.fillStyle='#faf9f5';ctx.fillRect(x+5,tip+(downward?-13:2),label.length*5.5+5,13);
  ctx.fillStyle=color;ctx.fillText(label,x+8,clamp(tip+(downward?-4:11),11,h-5));
 }
 function drawForces(x,y,w,h,c,submerged){
  const density=submerged?c.liquidDensity:airDensity;
  const velocity=state.velocity;
  const weight=c.mass*g;
  const drag=dragMagnitude(c,submerged,Math.abs(velocity));
  const buoyancy=submerged?density*c.volume*g:0;
  const startY=clamp(y,25,h-30),ctx=worldCtx;
  drawVector(ctx,clamp(x-52,18,w-100),startY-6,weight,true,'#b64223','Weight',weight,h);
  drawVector(ctx,clamp(x+12,18,w-100),startY,drag,velocity<0,'#3c705d','Drag',weight,h);
  if(buoyancy>0)drawVector(ctx,clamp(x+70,18,w-100),startY+6,buoyancy,false,'#4785a0','Buoyancy',weight,h);
 }
 function drawChart(){
  const {width:w,height:h}=resize(chart,chartCtx),ctx=chartCtx;
  ctx.clearRect(0,0,w,h);
  const left=48,right=w-12,top=12,bottom=h-30,plotW=Math.max(1,right-left),plotH=Math.max(1,bottom-top);
  const c=config(),traces=comparisonRuns.map((run,index)=>({
   samples:run.samples,color:run.color,label:'Run '+(index+1)+' · '+run.label
  })).concat([{
   samples,color:runColors[comparisonRuns.length%runColors.length],label:'Current · '+runDescription(c,samples)
  }]);
  let maxTime=state.time,minObserved=0,maxObserved=0;
  traces.forEach(trace=>trace.samples.forEach(sample=>{
   maxTime=Math.max(maxTime,sample.time);
   minObserved=Math.min(minObserved,sample.velocity);
   maxObserved=Math.max(maxObserved,sample.velocity);
  }));
  const tMax=Math.max(10,maxTime*1.12),maxV=Math.max(2,maxObserved*1.12),minV=minObserved<0?minObserved*1.12:0;
  const range=Math.max(1,maxV-minV),x=t=>left+clamp(t/tMax,0,1)*plotW,y=v=>top+(maxV-v)/range*plotH;
  ctx.font='9px DM Sans, sans-serif';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){
   const value=minV+(maxV-minV)*i/4,py=y(value);
   ctx.strokeStyle=Math.abs(value)<.001?'#b4b7a9':'#e3e3d9';ctx.beginPath();ctx.moveTo(left,py);ctx.lineTo(right,py);ctx.stroke();
   ctx.fillStyle='#777b6f';ctx.textAlign='right';ctx.fillText(value.toFixed(1),left-7,py+3);
   const time=tMax*i/4,px=x(time);ctx.strokeStyle='#ecebe2';ctx.beginPath();ctx.moveTo(px,top);ctx.lineTo(px,bottom);ctx.stroke();
   ctx.fillStyle='#777b6f';ctx.textAlign='center';ctx.fillText(time.toFixed(0)+' s',px,h-8);
  }
  ctx.save();ctx.beginPath();ctx.rect(left,top,plotW,plotH);ctx.clip();
  ctx.lineWidth=2;ctx.lineJoin='round';
  traces.forEach(trace=>{
   ctx.strokeStyle=trace.color;ctx.setLineDash([]);
   for(let i=1;i<trace.samples.length;i++){
    const a=trace.samples[i-1],b=trace.samples[i];
    ctx.beginPath();ctx.moveTo(x(a.time),y(a.velocity));ctx.lineTo(x(b.time),y(b.velocity));ctx.stroke();
    if(a.parachute!==b.parachute||a.liquid!==b.liquid){
     ctx.save();ctx.globalAlpha=.55;ctx.setLineDash([3,3]);ctx.lineWidth=1;
     ctx.beginPath();ctx.moveTo(x(b.time),top);ctx.lineTo(x(b.time),bottom);ctx.stroke();ctx.restore();
    }
   }
  });
  ctx.setLineDash([]);
  ctx.restore();
  chart.dataset.minVelocity=minV.toString();
  chart.dataset.maxVelocity=maxV.toString();
  chart.dataset.timeRange=tMax.toString();
  chart.dataset.runCount=traces.length.toString();
  $('chart').setAttribute('aria-label','Velocity-time graph. Current time '+state.time.toFixed(2)+' seconds, downward velocity '+state.velocity.toFixed(2)+' metres per second.');
 }
 function hideChartTooltip(){
  chartTooltip.setAttribute('aria-hidden','true');
 }
 function velocityAt(samples,time){
  if(samples.length===0||time<samples[0].time||time>samples[samples.length-1].time)return null;
  let low=0,high=samples.length;
  while(low<high){
   const middle=(low+high)>>1;
   if(samples[middle].time<time)low=middle+1;
   else high=middle;
  }
  if(low<samples.length&&samples[low].time===time){
   while(low+1<samples.length&&samples[low+1].time===time)low++;
   return samples[low].velocity;
  }
  if(low===0)return samples[0].velocity;
  const before=samples[low-1],after=samples[low],portion=(time-before.time)/(after.time-before.time);
  return before.velocity+(after.velocity-before.velocity)*portion;
 }
 function showChartTooltip(event){
  if(event.pointerType==='touch')return;
  const rect=chart.getBoundingClientRect(),width=rect.width,height=rect.height;
  const left=48,right=width-12,top=12,bottom=height-30;
  const pointerX=event.clientX-rect.left,pointerY=event.clientY-rect.top;
  if(pointerX<left||pointerX>right||pointerY<top||pointerY>bottom){hideChartTooltip();return;}
  const time=clamp((pointerX-left)/(right-left)*Number(chart.dataset.timeRange),0,Number(chart.dataset.timeRange));
  const c=config(),traces=comparisonRuns.map((run,index)=>({
   samples:run.samples,color:run.color,label:'Run '+(index+1)+' · '+run.label
  })).concat([{
   samples,color:runColors[comparisonRuns.length%runColors.length],label:'Current · '+runDescription(c,samples)
  }]);
  chartTooltip.replaceChildren();
  const timeLabel=document.createElement('strong');
  timeLabel.className='chart-tooltip-time';timeLabel.textContent='Time: '+time.toFixed(2)+' s';
  chartTooltip.append(timeLabel);
  traces.forEach(trace=>{
   const row=document.createElement('span'),swatch=document.createElement('i'),label=document.createElement('span');
   const velocity=velocityAt(trace.samples,time);
   row.className='chart-tooltip-run';swatch.className='chart-tooltip-swatch';
   swatch.style.setProperty('--run-color',trace.color);
   label.textContent=trace.label+': '+(velocity===null?'—':velocity.toFixed(2)+' m/s');
   row.append(swatch,label);chartTooltip.append(row);
  });
  chartTooltip.setAttribute('aria-hidden','false');
  const containerRect=chartContainer.getBoundingClientRect();
  const x=event.clientX-containerRect.left+12,y=event.clientY-containerRect.top+12;
  chartTooltip.style.left=Math.max(8,Math.min(x,containerRect.width-chartTooltip.offsetWidth-8))+'px';
  chartTooltip.style.top=Math.max(8,Math.min(y,containerRect.height-chartTooltip.offsetHeight-8))+'px';
 }
 function setGraphExpanded(expanded){
  graphPanel.classList.toggle('is-expanded',expanded);
  document.body.classList.toggle('graph-expanded',expanded);
  $('graph-expand').textContent=expanded?'Exit full screen':'Full screen';
  $('graph-expand').setAttribute('aria-expanded',expanded.toString());
  hideChartTooltip();
  render();
 }
 function render(){
  drawWorld();drawChart();
  $('velocity').textContent=state.velocity.toFixed(2)+' m/s';
  $('time').textContent=state.time.toFixed(2)+' s';
  $('distance').textContent=state.distance.toFixed(2)+' m';
  if(state.running&&!state.paused)$('status').textContent=state.velocity<-.05?'Rising through liquid':state.enteredLiquid?'Falling through liquid':'Falling';
  const c=config();
  $('air-terminal').textContent=terminalSpeed(c,false).toFixed(2)+' m/s';
  const liquidTerminal=terminalSpeed(c,true);
  $('liquid-terminal').textContent=c.liquid?(liquidTerminal<0?liquidTerminal.toFixed(2)+' m/s (up)':liquidTerminal.toFixed(2)+' m/s (down)'):'—';
  $('liquid-terminal-wrap').hidden=!c.liquid;
  $('keep-run').disabled=samples.length<2||state.time<=0;
  $('clear-runs').disabled=comparisonRuns.length===0;
  updateGraphLegend(c);
  $('run-summary').textContent=comparisonRuns.length
   ?comparisonRuns.length+' saved comparison'+(comparisonRuns.length===1?'':'s')+' · y-axis scales to all runs'
   :'Current run · y-axis scales dynamically';
 }
 function updateLabels(){
  $('mass-value').textContent=Number($('mass').value).toFixed(2)+' kg';
  $('area-value').textContent=Number($('area').value).toFixed(3)+' m²';
  $('canopy-value').textContent=Number($('canopy-area').value).toFixed(1)+' m²';
  $('surface-value').textContent=$('surface-depth').value+' m';
  $('depth-value').textContent=$('liquid-depth').value+' m';
  $('drop-height-value').textContent=$('drop-height').value+' m';
  $('oil-viscosity-value').textContent=$('oil-viscosity').value+' mPa·s';
 }
 function updateLiquidControls(){
  const hasLiquid=$('liquid').value==='liquid';
  $('liquid-options').hidden=!hasLiquid;
  $('drop-height-field').hidden=hasLiquid;
  $('oil-viscosity-field').hidden=!hasLiquid||$('liquid-type').value!=='oil';
 }
 $('preset').addEventListener('change',()=>{
  const p=presets[$('preset').value];
  $('mass').value=p.mass;$('area').value=p.area;$('volume').value=p.volume;
  updateLabels();prepare();
 });
 ['mass','area','volume','canopy-area','surface-depth','liquid-depth','drop-height','oil-viscosity'].forEach(id=>{
  $(id).addEventListener('input',()=>{updateLabels();prepare();});
  $(id).addEventListener('change',()=>{updateLabels();prepare();});
 });
 $('liquid-type').addEventListener('change',()=>{updateLiquidControls();prepare();});
 $('parachute').addEventListener('change',()=>{
  $('canopy-field').hidden=!$('parachute').checked;
  if(state.running&&!state.landed){
   samples.push({time:state.time,velocity:state.velocity,liquid:state.enteredLiquid,parachute:$('parachute').checked});
   lastSample=state.time;
   render();
  }else prepare();
 });
 $('liquid').addEventListener('change',()=>{
  updateLiquidControls();
  prepare();
 });
 $('show-vectors').addEventListener('change',render);
 $('drop').addEventListener('click',start);
 $('reset').addEventListener('click',prepare);
 $('keep-run').addEventListener('click',saveCurrentRun);
 $('clear-runs').addEventListener('click',()=>{comparisonRuns=[];render();});
 $('graph-expand').addEventListener('click',()=>setGraphExpanded(!graphPanel.classList.contains('is-expanded')));
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&graphPanel.classList.contains('is-expanded'))setGraphExpanded(false);
 });
 chart.addEventListener('pointermove',showChartTooltip);
 chart.addEventListener('pointerleave',hideChartTooltip);
 $('pause').addEventListener('click',()=>{
  if(!state.running)return;
  state.paused=!state.paused;$('status').textContent=state.paused?'Paused':(state.enteredLiquid?'Falling through liquid':'Falling');
  $('pause').textContent=state.paused?'Resume':'Pause';lastFrame=0;accumulator=0;
 });
 document.addEventListener('visibilitychange',()=>{lastFrame=0;accumulator=0;});
 window.addEventListener('resize',render);
 function frame(now){
  if(lastFrame&&!state.paused&&!document.hidden&&state.running){
   accumulator+=Math.min((now-lastFrame)/1000,.1);
   while(accumulator>=dt){step(dt);accumulator-=dt;}
  }
  lastFrame=now;render();requestAnimationFrame(frame);
 }
 updateLiquidControls();updateLabels();prepare();requestAnimationFrame(frame);
 window.terminalVelocityLab={state,get samples(){return samples;},step,prepare,start,config,terminalSpeed};
})();
