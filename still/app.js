(()=>{
 'use strict';
 const canvas=document.getElementById('scene'),ctx=canvas.getContext('2d',{alpha:false}),sceneTitle=document.getElementById('scene-title'),status=document.getElementById('status'),playButton=document.getElementById('play-toggle'),speedSelect=document.getElementById('speed'),fullscreenButton=document.getElementById('fullscreen-toggle'),immersiveExit=document.getElementById('exit-immersive');
 const choices=[...document.querySelectorAll('.scene-choice')],reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const names={aurora:'Aurora',tide:'Tide',orbit:'Orbit',bloom:'Bloom'};
 const colors={
  aurora:{top:'#11182c',bottom:'#26394c',glow:'#70d7b4',violet:'#8178bb',star:'#e5e6db'},
  tide:{top:'#12202c',bottom:'#476671',glow:'#c0d8c8',violet:'#8ebbc0',star:'#f4e3bf'},
  orbit:{top:'#11172b',bottom:'#242844',glow:'#f0cc88',violet:'#a298dc',star:'#f4ead5'},
  bloom:{top:'#282038',bottom:'#543848',glow:'#e7b5ca',violet:'#d29b82',star:'#f4dfb7'}
 };
 let scene='aurora',playing=!reducedMotion.matches,speed=1,elapsed=0,lastTime=0,frame=0,width=0,height=0,dpr=1,stars=[];
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function resize(){
  const rect=canvas.getBoundingClientRect();
  width=Math.max(1,rect.width);height=Math.max(1,rect.height);dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  let seed=8147;stars=Array.from({length:Math.round(width*height/7500)},()=>{seed=(seed*16807)%2147483647;const x=seed/2147483647;seed=(seed*16807)%2147483647;const y=seed/2147483647;return{x:x*width,y:y*height*.72,r:.5+(seed%100)/300};});
  draw(elapsed);
 }
 function background(palette){
  const g=ctx.createLinearGradient(0,0,0,height);g.addColorStop(0,palette.top);g.addColorStop(1,palette.bottom);ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
 }
 function starfield(t,palette){
  ctx.fillStyle=palette.star;
  for(let i=0;i<stars.length;i++){const s=stars[i],alpha=.3+.3*(.5+.5*Math.sin(t*.23+i*2.7));ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1;
 }
 function aurora(t,p){
  background(p);starfield(t,p);
  for(let band=0;band<4;band++){
   const base=height*(.35+band*.105),amplitude=height*(.09+band*.012),step=width/36;
   ctx.beginPath();ctx.moveTo(0,height);
   for(let x=0;x<=width+step;x+=step){const y=base+Math.sin(x/width*5.2+t*.18+band*.8)*amplitude+Math.sin(x/width*9-t*.12+band)*amplitude*.24;ctx.lineTo(x,y);}
   ctx.lineTo(width,height);ctx.closePath();
   const g=ctx.createLinearGradient(0,base-amplitude,0,height);g.addColorStop(0,band%2?p.violet+'11':p.glow+'23');g.addColorStop(.42,band%2?p.glow+'45':p.violet+'32');g.addColorStop(1,'#11182700');ctx.fillStyle=g;ctx.fill();
   ctx.beginPath();
   for(let x=0;x<=width+step;x+=step){const y=base+Math.sin(x/width*5.2+t*.18+band*.8)*amplitude+Math.sin(x/width*9-t*.12+band)*amplitude*.24;if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
   ctx.strokeStyle=band%2?p.violet+'63':p.glow+'75';ctx.lineWidth=1.2;ctx.stroke();
  }
  ctx.fillStyle='#11182733';ctx.fillRect(0,height*.78,width,height*.22);
 }
 function tide(t,p){
  background(p);
  const moonX=width*.72,moonY=height*.24,moonR=Math.min(width,height)*.075;
  const moon=ctx.createRadialGradient(moonX-moonR*.3,moonY-moonR*.3,1,moonX,moonY,moonR*1.6);moon.addColorStop(0,p.star+'c0');moon.addColorStop(.35,p.star+'35');moon.addColorStop(1,p.star+'00');ctx.fillStyle=moon;ctx.beginPath();ctx.arc(moonX,moonY,moonR*1.6,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.star+'df';ctx.beginPath();ctx.arc(moonX,moonY,moonR,0,Math.PI*2);ctx.fill();
  const horizon=height*.57;ctx.fillStyle='#121d2b4d';ctx.fillRect(0,horizon,width,height-horizon);
  const lines=27;
  for(let i=0;i<lines;i++){
   const y=horizon+i*(height-horizon)/lines,amp=2+i*.34,phase=t*.17+i*.4;
   ctx.beginPath();
   for(let x=0;x<=width+8;x+=8){const yy=y+Math.sin(x/width*8+phase)*amp+Math.sin(x/width*3.1-phase*.6)*amp*.48;if(x===0)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);}
   ctx.strokeStyle=i%4===0?p.star+'66':p.glow+(i%3===0?'4c':'2b');ctx.lineWidth=i%5===0?1.5:1;ctx.stroke();
  }
  const reflection=ctx.createLinearGradient(0,horizon,0,height);reflection.addColorStop(0,p.star+'26');reflection.addColorStop(1,p.star+'00');ctx.fillStyle=reflection;ctx.fillRect(width*.65,horizon,width*.14,height-horizon);
 }
 function orbit(t,p){
  background(p);starfield(t,p);
  const x=width*.5,y=height*.49,r=Math.min(width,height)*.09;
  const halo=ctx.createRadialGradient(x,y,0,x,y,r*3.5);halo.addColorStop(0,p.glow+'58');halo.addColorStop(.3,p.violet+'1c');halo.addColorStop(1,p.violet+'00');ctx.fillStyle=halo;ctx.fillRect(x-r*3.5,y-r*3.5,r*7,r*7);
  const sun=ctx.createRadialGradient(x-r*.35,y-r*.35,0,x,y,r);sun.addColorStop(0,'#fff0c8');sun.addColorStop(.45,p.glow);sun.addColorStop(1,p.violet);ctx.fillStyle=sun;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  for(let ring=0;ring<4;ring++){
   const rx=r*(1.9+ring*.8),ry=rx*(.29+ring*.035),rot=-.22+ring*.25;
   ctx.save();ctx.translate(x,y);ctx.rotate(rot);
   ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.strokeStyle=p.star+(ring%2?'31':'48');ctx.lineWidth=1;ctx.stroke();
   const a=t*(.08+ring*.013)+ring*1.7,px=Math.cos(a)*rx,py=Math.sin(a)*ry,planetR=2.5+ring*.8;
   ctx.fillStyle=ring%2?p.violet:p.star;ctx.beginPath();ctx.arc(px,py,planetR,0,Math.PI*2);ctx.fill();ctx.restore();
  }
 }
 function bloom(t,p){
  background(p);const x=width*.5,y=height*.51,base=Math.min(width,height)*.17,pulse=1+Math.sin(t*.2)*.025;
  const aura=ctx.createRadialGradient(x,y,base*.1,x,y,base*3.5);aura.addColorStop(0,p.glow+'3d');aura.addColorStop(.6,p.violet+'16');aura.addColorStop(1,p.violet+'00');ctx.fillStyle=aura;ctx.fillRect(0,0,width,height);
  for(let layer=3;layer>=0;layer--){
   const petals=8+layer*2,reach=base*(1+layer*.35)*pulse;
   for(let i=0;i<petals;i++){
    const angle=(Math.PI*2*i/petals)+t*(.018+layer*.006)*(layer%2?1:-1),spread=reach*(.27+layer*.018);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    const g=ctx.createLinearGradient(0,-reach*.14,0,-reach);g.addColorStop(0,p.glow+'a0');g.addColorStop(.55,layer%2?p.violet+'a0':p.glow+'89');g.addColorStop(1,p.star+'24');
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-spread,-reach*.32,-spread*.72,-reach*.78,0,-reach);ctx.bezierCurveTo(spread*.72,-reach*.78,spread,-reach*.32,0,0);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=p.star+'35';ctx.lineWidth=1;ctx.stroke();ctx.restore();
   }
  }
  const center=ctx.createRadialGradient(x-base*.03,y-base*.03,1,x,y,base*.3);center.addColorStop(0,p.star);center.addColorStop(.5,p.glow);center.addColorStop(1,p.violet);ctx.fillStyle=center;ctx.beginPath();ctx.arc(x,y,base*.29,0,Math.PI*2);ctx.fill();
 }
 function draw(t){if(!width||!height)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);const palette=colors[scene];if(scene==='aurora')aurora(t,palette);else if(scene==='tide')tide(t,palette);else if(scene==='orbit')orbit(t,palette);else bloom(t,palette);}
 function tick(now){if(!playing||document.hidden){lastTime=0;return;}const dt=lastTime?clamp((now-lastTime)/1000,0,.05):0;lastTime=now;elapsed+=dt*speed;draw(elapsed);frame=requestAnimationFrame(tick);}
 function setPlaying(next,message){
  playing=next;playButton.setAttribute('aria-pressed',String(playing));playButton.innerHTML=playing?'<span aria-hidden="true">Ⅱ</span> Pause':'<span aria-hidden="true">▶</span> Play';
  cancelAnimationFrame(frame);lastTime=0;
  if(playing){if(!document.hidden)frame=requestAnimationFrame(tick);status.textContent=message||names[scene]+' is moving gently.';}
  else{draw(elapsed);status.textContent=message||names[scene]+' is paused.';}
 }
 function selectScene(next){
  scene=next;sceneTitle.textContent=names[scene];choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scene===scene)));draw(elapsed);
  status.textContent=names[scene]+' selected'+(playing?' · moving gently.':' · paused.');
 }
 function setImmersive(active){const wasImmersive=document.body.classList.contains('immersive');document.body.classList.toggle('immersive',active);immersiveExit.hidden=!active;fullscreenButton.textContent=active?'Exit full view':'Full screen ↗';if(active)immersiveExit.focus({preventScroll:true});else if(wasImmersive){fullscreenButton.focus({preventScroll:true});status.textContent='Returned to the scene controls.';}}
 async function toggleFullscreen(){
  if(document.fullscreenElement){try{await document.exitFullscreen();}catch(error){status.textContent='Fullscreen could not close. Press Escape to leave it.';}return;}
  if(!document.documentElement.requestFullscreen){setImmersive(true);status.textContent='Fullscreen is unavailable; immersive view is active.';return;}
  try{await document.documentElement.requestFullscreen();}catch(error){setImmersive(true);status.textContent='Fullscreen could not open; immersive view is active.';}
 }
 choices.forEach(button=>button.addEventListener('click',()=>selectScene(button.dataset.scene)));
 playButton.addEventListener('click',()=>setPlaying(!playing));
 speedSelect.addEventListener('change',()=>{speed=Number(speedSelect.value);status.textContent='Pace set to '+speedSelect.options[speedSelect.selectedIndex].text.toLowerCase()+'.';});
 fullscreenButton.addEventListener('click',()=>toggleFullscreen());
 immersiveExit.addEventListener('click',()=>setImmersive(false));
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.body.classList.contains('immersive')){event.preventDefault();setImmersive(false);}});
 document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement){setImmersive(false);fullscreenButton.textContent='Exit full screen';}else if(!document.body.classList.contains('immersive'))fullscreenButton.textContent='Full screen ↗';});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);lastTime=0;}else if(playing){lastTime=0;frame=requestAnimationFrame(tick);}});
 reducedMotion.addEventListener?.('change',event=>{if(event.matches&&playing)setPlaying(false,'Paused because your device prefers reduced motion.');});
 new ResizeObserver(resize).observe(canvas);
 resize();setPlaying(playing,playing?'Aurora is moving gently.':'Paused because your device prefers reduced motion.');
 window.stillroom={selectScene,setPlaying,get state(){return{scene,playing,speed,elapsed};}};
})();
