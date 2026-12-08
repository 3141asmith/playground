(()=>{
 'use strict';
 const canvas=document.getElementById('scene'),ctx=canvas.getContext('2d',{alpha:false}),sceneTitle=document.getElementById('scene-title'),status=document.getElementById('status'),playButton=document.getElementById('play-toggle'),speedSelect=document.getElementById('speed'),soundButton=document.getElementById('sound-toggle'),fullscreenButton=document.getElementById('fullscreen-toggle');
 const choices=[...document.querySelectorAll('.scene-choice')],reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const names={aurora:'Aurora',tide:'Tide',orbit:'Orbit',bloom:'Bloom',clouds:'Clouds',rain:'Rain',dunes:'Dunes',ink:'Ink'};
 const colors={
  aurora:{top:'#11182c',bottom:'#26394c',glow:'#70d7b4',violet:'#8178bb',star:'#e5e6db'},
  tide:{top:'#12202c',bottom:'#476671',glow:'#c0d8c8',violet:'#8ebbc0',star:'#f4e3bf'},
  orbit:{top:'#11172b',bottom:'#242844',glow:'#f0cc88',violet:'#a298dc',star:'#f4ead5'},
  bloom:{top:'#282038',bottom:'#543848',glow:'#e7b5ca',violet:'#d29b82',star:'#f4dfb7'},
  clouds:{top:'#35445f',bottom:'#d28f7a',glow:'#f8d7aa',violet:'#b49bc4',star:'#fff0d6'},
  rain:{top:'#12202a',bottom:'#304c55',glow:'#a6d0cc',violet:'#688f9b',star:'#e0e9dd'},
  dunes:{top:'#45405b',bottom:'#d98d69',glow:'#ffe1a8',violet:'#bf7e68',star:'#fff0d1'},
  ink:{top:'#181b30',bottom:'#34304b',glow:'#d47eaa',violet:'#72c6b7',star:'#edc58b'}
 };
 const soundProfiles={
  aurora:{tones:[174.61,261.63,349.23],melody:[349.23,392,440,523.25,587.33,523.25],noteInterval:4400,melodyLevel:.38,description:'airy, slow-moving tones',noise:0,depth:0,cutoff:1500,highpass:750,filter:'lowpass',rate:.035,filterDrift:0,vibrato:.35,pitchRate:.03},
  tide:{tones:[73.42,110,146.83],melody:[293.66,349.23,392,440,392,349.23],noteInterval:4200,melodyLevel:.34,description:'a soft surf-like wash',noise:.11,depth:.085,cutoff:560,highpass:90,filter:'lowpass',rate:.08,filterDrift:90,vibrato:.06,pitchRate:.06},
  orbit:{tones:[55,82.41,220],melody:[329.63,440,523.25,493.88,440,329.63],noteInterval:4800,melodyLevel:.3,description:'low, distant harmonics',noise:0,depth:0,cutoff:900,highpass:300,filter:'lowpass',rate:.025,filterDrift:0,vibrato:.02,pitchRate:.018},
  bloom:{tones:[130.81,196,261.63],melody:[392,523.25,659.25,783.99,659.25,523.25],noteInterval:3600,melodyLevel:.34,description:'warm, mellow chords',noise:.01,depth:.003,cutoff:750,highpass:400,filter:'lowpass',rate:.05,filterDrift:18,vibrato:.04,pitchRate:.035},
  clouds:{tones:[87.31,130.81,174.61],melody:[349.23,392,440,523.25,440,392],noteInterval:5000,melodyLevel:.31,description:'quiet, airy wind',noise:.05,depth:.04,cutoff:360,highpass:75,filter:'lowpass',rate:.045,filterDrift:55,vibrato:.025,pitchRate:.03},
  rain:{tones:[146.83,220,293.66],melody:[293.66,440,587.33,698.46,659.25,587.33],noteInterval:3400,melodyLevel:.28,description:'gentle rainfall',noise:.1,depth:.024,cutoff:2600,highpass:620,filter:'lowpass',rate:.34,filterDrift:240,vibrato:.015,pitchRate:.4},
  dunes:{tones:[65.41,98,130.81],melody:[261.63,329.63,392,440,392,329.63],noteInterval:5200,melodyLevel:.32,description:'low desert wind',noise:.07,depth:.052,cutoff:250,highpass:65,filter:'lowpass',rate:.03,filterDrift:45,vibrato:.02,pitchRate:.02},
  ink:{tones:[98,146.83,196],melody:[293.66,392,493.88,587.33,493.88,392],noteInterval:3900,melodyLevel:.3,description:'resonant liquid tones',noise:.055,depth:.034,cutoff:520,highpass:150,filter:'bandpass',rate:.16,filterDrift:180,vibrato:.16,pitchRate:.14}
 };
 let scene='aurora',playing=!reducedMotion.matches,speed=1.2,elapsed=0,lastTime=0,frame=0,width=0,height=0,dpr=1,stars=[],raindrops=[];
 let soundEnabled=false,audioContext=null,masterGain=null,toneOscillators=[],toneVibrato=[],melodyOscillator=null,melodyGain=null,melodyTimer=null,melodyIndex=0,noiseGain=null,noiseFilter=null,noiseHighpass=null,noiseModDepth=null,noiseSwell=null,pitchDrift=null,filterDrift=null;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function resize(){
  const rect=canvas.getBoundingClientRect();
  width=Math.max(1,rect.width);height=Math.max(1,rect.height);dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  let seed=8147;stars=Array.from({length:Math.round(width*height/7500)},()=>{seed=(seed*16807)%2147483647;const x=seed/2147483647;seed=(seed*16807)%2147483647;const y=seed/2147483647;return{x:x*width,y:y*height*.72,r:.5+(seed%100)/300};});
  let dropSeed=3917;raindrops=Array.from({length:240},()=>{dropSeed=(dropSeed*16807)%2147483647;const x=dropSeed/2147483647;dropSeed=(dropSeed*16807)%2147483647;const y=dropSeed/2147483647;dropSeed=(dropSeed*16807)%2147483647;return{x,y,speed:45+(dropSeed%80),length:5+(dropSeed%8)};});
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
 function clouds(t,p){
  background(p);
  const sx=width*.72,sy=height*.45,sr=Math.min(width,height)*.12,halo=ctx.createRadialGradient(sx,sy,1,sx,sy,sr*3.2);
  halo.addColorStop(0,p.glow+'aa');halo.addColorStop(.35,p.glow+'42');halo.addColorStop(1,p.glow+'00');ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
  for(let layer=0;layer<7;layer++){
   const base=height*(.45+layer*.075),amp=height*(.035+layer*.004),step=width/36,phase=t*(layer%2?.025:-.018)+layer*.85;
   ctx.beginPath();ctx.moveTo(0,height);
   for(let x=0;x<=width+step;x+=step){const y=base+Math.sin(x/width*5+phase)*amp+Math.sin(x/width*2.7-phase*.7)*amp*.35;ctx.lineTo(x,y);}
   ctx.lineTo(width,height);ctx.closePath();
   const g=ctx.createLinearGradient(0,base-amp,0,height);g.addColorStop(0,layer%2?p.violet+'28':p.glow+'40');g.addColorStop(.55,layer%2?p.glow+'48':p.star+'35');g.addColorStop(1,p.violet+'00');ctx.fillStyle=g;ctx.fill();
  }
 }
 function rain(t,p){
  background(p);
  const glow=ctx.createRadialGradient(width*.52,height*.5,1,width*.52,height*.5,height*.75);glow.addColorStop(0,p.glow+'20');glow.addColorStop(1,p.glow+'00');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
  ctx.beginPath();ctx.moveTo(0,height*.68);
  for(let x=0;x<=width+width/32;x+=width/32)ctx.lineTo(x,height*.68+Math.sin(x/width*5)*height*.025);
  ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fillStyle='#13262f88';ctx.fill();
  ctx.beginPath();
  for(const drop of raindrops){const x=(drop.x*width+t*drop.speed)%(width+20)-10,y=(drop.y*height+t*drop.speed*1.25)%(height+30)-15;if(y<height*.72){ctx.moveTo(x,y);ctx.lineTo(x-2,y+drop.length);}}
  ctx.strokeStyle=p.glow+'43';ctx.lineWidth=1;ctx.stroke();
  for(let i=0;i<8;i++){
   const phase=(t*.075+i/8)%1,x=width*(.12+(i*37%83)/100),y=height*(.76+(i%3)*.07),radius=phase*height*.09;
   ctx.beginPath();ctx.ellipse(x,y,radius*1.7,radius*.48,0,0,Math.PI*2);ctx.strokeStyle=p.star+Math.round((1-phase)*38).toString(16).padStart(2,'0');ctx.lineWidth=1;ctx.stroke();
  }
 }
 function dunes(t,p){
  background(p);
  const sx=width*.68,sy=height*.28,sr=Math.min(width,height)*.11,sun=ctx.createRadialGradient(sx,sy,1,sx,sy,sr*2.8);
  sun.addColorStop(0,p.star+'ef');sun.addColorStop(.32,p.glow+'78');sun.addColorStop(1,p.glow+'00');ctx.fillStyle=sun;ctx.fillRect(0,0,width,height);
  for(let layer=0;layer<6;layer++){
   const base=height*(.52+layer*.075),amp=height*(.055+layer*.006),step=width/36,phase=t*(.022+layer*.004)+layer*.75;
   ctx.beginPath();ctx.moveTo(0,height);
   for(let x=0;x<=width+step;x+=step){const y=base+Math.sin(x/width*4.2+phase)*amp+Math.sin(x/width*2.1-phase*.55)*amp*.22;ctx.lineTo(x,y);}
   ctx.lineTo(width,height);ctx.closePath();
   const g=ctx.createLinearGradient(0,base-amp,0,height);g.addColorStop(0,layer%2?p.glow+'ad':p.violet+'c2');g.addColorStop(1,layer%2?p.violet+'d8':p.glow+'96');ctx.fillStyle=g;ctx.fill();
  }
 }
 function inkBlob(x,y,r,t,phase,p){
  ctx.save();ctx.translate(x,y);
  const g=ctx.createRadialGradient(-r*.32,-r*.4,1,0,0,r*1.2);g.addColorStop(0,p.star+'cc');g.addColorStop(.35,p.glow+'c8');g.addColorStop(1,p.violet+'00');
  ctx.beginPath();
  for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,edge=r*(.83+.11*Math.sin(a*3+t*.09+phase)+.055*Math.cos(a*5-t*.07+phase));const px=Math.cos(a)*edge,py=Math.sin(a)*edge;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
  ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.restore();
 }
 function ink(t,p){
  background(p);
  const x1=width*(.34+Math.sin(t*.075)*.045),y1=height*(.48+Math.cos(t*.06)*.035),x2=width*(.66+Math.cos(t*.055)*.04),y2=height*(.53+Math.sin(t*.07)*.04);
  ctx.globalCompositeOperation='screen';
  inkBlob(x1,y1,Math.min(width,height)*.29,t,0,p);inkBlob(x2,y2,Math.min(width,height)*.26,t,2.1,p);
  inkBlob(width*(.5+Math.sin(t*.045)*.06),height*.34,Math.min(width,height)*.2,t,4.2,p);
  ctx.globalCompositeOperation='source-over';
 }
 function draw(t){if(!width||!height)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);const palette=colors[scene];if(scene==='aurora')aurora(t,palette);else if(scene==='tide')tide(t,palette);else if(scene==='orbit')orbit(t,palette);else if(scene==='bloom')bloom(t,palette);else if(scene==='clouds')clouds(t,palette);else if(scene==='rain')rain(t,palette);else if(scene==='dunes')dunes(t,palette);else ink(t,palette);}
 function tick(now){if(!playing||document.hidden){lastTime=0;return;}const dt=lastTime?clamp((now-lastTime)/1000,0,.05):0;lastTime=now;elapsed+=dt*speed;draw(elapsed);frame=requestAnimationFrame(tick);}
 function configureSound(){
  const profile=soundProfiles[scene],now=audioContext.currentTime;
  for(let i=0;i<toneOscillators.length;i++){
   toneOscillators[i].frequency.setTargetAtTime(profile.tones[i],now,.8);
   toneVibrato[i].gain.setTargetAtTime(profile.vibrato/(i+1),now,.8);
  }
  pitchDrift.frequency.setTargetAtTime(profile.pitchRate,now,.8);
  noiseFilter.type=profile.filter;
  noiseGain.gain.setTargetAtTime(profile.noise,now,.8);
  noiseFilter.frequency.setTargetAtTime(profile.cutoff,now,.8);
  noiseFilter.Q.setTargetAtTime(profile.filter==='bandpass'?1.6:.7,now,.8);
  noiseHighpass.frequency.setTargetAtTime(profile.highpass,now,.8);
  noiseModDepth.gain.setTargetAtTime(profile.depth,now,.8);
  noiseSwell.frequency.setTargetAtTime(profile.rate,now,.8);
  filterDrift.gain.setTargetAtTime(profile.filterDrift,now,.8);
 }
 function createAudio(){
  const AudioContextConstructor=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextConstructor)throw new Error('Ambient sound is not supported in this browser.');
  audioContext=new AudioContextConstructor();
  masterGain=audioContext.createGain();masterGain.gain.value=0;masterGain.connect(audioContext.destination);
  toneOscillators=[];toneVibrato=[];
  pitchDrift=audioContext.createOscillator();pitchDrift.frequency.value=.055;
  for(let i=0;i<3;i++){
   const oscillator=audioContext.createOscillator(),level=audioContext.createGain(),vibrato=audioContext.createGain();
   oscillator.type='sine';level.gain.value=[.12,.09,.045][i];oscillator.connect(level);level.connect(masterGain);
   pitchDrift.connect(vibrato);vibrato.gain.value=0;vibrato.connect(oscillator.frequency);
   oscillator.start();toneOscillators.push(oscillator);toneVibrato.push(vibrato);
  }
  pitchDrift.start();
  melodyOscillator=audioContext.createOscillator();melodyOscillator.type='sine';melodyOscillator.frequency.value=440;
  melodyGain=audioContext.createGain();melodyGain.gain.value=0;melodyOscillator.connect(melodyGain);melodyGain.connect(masterGain);melodyOscillator.start();
  noiseFilter=audioContext.createBiquadFilter();noiseFilter.type='lowpass';noiseFilter.frequency.value=400;
  noiseHighpass=audioContext.createBiquadFilter();noiseHighpass.type='highpass';noiseHighpass.frequency.value=80;noiseFilter.connect(noiseHighpass);
  noiseGain=audioContext.createGain();noiseGain.gain.value=0;noiseGain.connect(masterGain);
  noiseHighpass.connect(noiseGain);
  const buffer=audioContext.createBuffer(1,audioContext.sampleRate*3,audioContext.sampleRate),samples=buffer.getChannelData(0),fade=audioContext.sampleRate*.04;let seed=2417;
  for(let i=0;i<samples.length;i++){seed=(seed*16807)%2147483647;const edge=Math.min(1,i/fade,(samples.length-i-1)/fade);samples[i]=((seed/2147483647)*2-1)*edge;}
  const noise=audioContext.createBufferSource();noise.buffer=buffer;noise.loop=true;noise.connect(noiseFilter);noise.start();
  noiseSwell=audioContext.createOscillator();noiseSwell.frequency.value=.08;noiseModDepth=audioContext.createGain();noiseModDepth.gain.value=0;noiseSwell.connect(noiseModDepth);noiseModDepth.connect(noiseGain.gain);noiseSwell.start();
  const slowDrift=audioContext.createOscillator();slowDrift.frequency.value=.05;filterDrift=audioContext.createGain();filterDrift.gain.value=0;slowDrift.connect(filterDrift);filterDrift.connect(noiseFilter.frequency);slowDrift.start();
 }
 function playMelodyNote(){
  if(!soundEnabled)return;
  const profile=soundProfiles[scene],now=audioContext.currentTime;
  melodyOscillator.frequency.setTargetAtTime(profile.melody[melodyIndex%profile.melody.length],now,.35);
  melodyGain.gain.cancelScheduledValues(now);
  melodyGain.gain.setTargetAtTime(profile.melodyLevel,now,.12);
  melodyGain.gain.setTargetAtTime(0,now+1.25,.55);
  melodyIndex++;
  melodyTimer=window.setTimeout(playMelodyNote,profile.noteInterval);
 }
 function startMelody(){
  window.clearTimeout(melodyTimer);melodyIndex=0;playMelodyNote();
 }
 function updateSoundButton(){soundButton.setAttribute('aria-pressed',String(soundEnabled));soundButton.innerHTML=soundEnabled?'<span aria-hidden="true">♪</span> Sound on':'<span aria-hidden="true">♪</span> Sound off';}
 async function toggleSound(){
  if(soundEnabled){
   soundEnabled=false;window.clearTimeout(melodyTimer);melodyGain.gain.setTargetAtTime(0,audioContext.currentTime,.25);updateSoundButton();masterGain.gain.setTargetAtTime(0,audioContext.currentTime,.25);status.textContent='Ambient sound is off.';
   window.setTimeout(async()=>{if(!soundEnabled&&audioContext&&audioContext.state==='running'){try{await audioContext.suspend();}catch(error){status.textContent='Ambient sound could not be paused.';}}},900);
   return;
  }
  try{
   if(!audioContext)createAudio();
   await audioContext.resume();configureSound();masterGain.gain.setTargetAtTime(.12,audioContext.currentTime,.8);soundEnabled=true;startMelody();updateSoundButton();
   status.textContent=soundProfiles[scene].description+' ambience is on.';
  }catch(error){
   soundEnabled=false;updateSoundButton();status.textContent=error instanceof Error?error.message:'Ambient sound could not start.';
  }
 }
 function setPlaying(next,message){
  playing=next;playButton.setAttribute('aria-pressed',String(playing));playButton.innerHTML=playing?'<span aria-hidden="true">Ⅱ</span> Pause':'<span aria-hidden="true">▶</span> Play';
  cancelAnimationFrame(frame);lastTime=0;
  if(playing){if(!document.hidden)frame=requestAnimationFrame(tick);status.textContent=message||names[scene]+' is moving gently.';}
  else{draw(elapsed);status.textContent=message||names[scene]+' is paused.';}
 }
 function selectScene(next){
  scene=next;sceneTitle.textContent=names[scene];canvas.setAttribute('aria-label',names[scene]+' ambient animation');choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scene===scene)));if(soundEnabled){configureSound();startMelody();}draw(elapsed);
  status.textContent=names[scene]+' selected'+(playing?' · moving gently.':' · paused.')+(soundEnabled?' '+soundProfiles[scene].description+' ambience.':'');
 }
 function setImmersive(active){const wasImmersive=document.body.classList.contains('immersive');document.body.classList.toggle('immersive',active);if(active)status.textContent='Immersive view. Press Escape to return.';else if(wasImmersive){fullscreenButton.focus({preventScroll:true});status.textContent='Returned to the scene controls.';}resize();}
 async function toggleFullscreen(){
  if(document.fullscreenElement===canvas){try{await document.exitFullscreen();}catch(error){status.textContent='Fullscreen could not close. Press Escape to leave it.';}return;}
  if(typeof canvas.requestFullscreen!=='function'){setImmersive(true);return;}
  try{await canvas.requestFullscreen();}catch(error){setImmersive(true);status.textContent='Fullscreen could not open; immersive view is active.';}
 }
 choices.forEach(button=>button.addEventListener('click',()=>selectScene(button.dataset.scene)));
 playButton.addEventListener('click',()=>setPlaying(!playing));
 speedSelect.addEventListener('change',()=>{speed=Number(speedSelect.value);status.textContent='Pace set to '+speedSelect.options[speedSelect.selectedIndex].text.toLowerCase()+'.';});
 soundButton.addEventListener('click',()=>{void toggleSound();});
 fullscreenButton.addEventListener('click',()=>toggleFullscreen());
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  if(document.fullscreenElement===canvas){event.preventDefault();document.exitFullscreen().catch(()=>{if(document.fullscreenElement===canvas)status.textContent='Fullscreen could not close. Press Escape to leave it.';});}
  else if(document.body.classList.contains('immersive')){event.preventDefault();setImmersive(false);}
 });
 document.addEventListener('fullscreenchange',()=>{fullscreenButton.textContent=document.fullscreenElement===canvas?'Exit full screen':'Full screen ↗';resize();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);lastTime=0;}else if(playing){lastTime=0;frame=requestAnimationFrame(tick);}});
 reducedMotion.addEventListener?.('change',event=>{if(event.matches&&playing)setPlaying(false,'Paused because your device prefers reduced motion.');});
 new ResizeObserver(resize).observe(canvas);
 resize();setPlaying(playing,playing?'Aurora is moving gently.':'Paused because your device prefers reduced motion.');
 window.stillroom={selectScene,setPlaying,toggleSound,get state(){return{scene,playing,speed,elapsed,soundEnabled};}};
})();
