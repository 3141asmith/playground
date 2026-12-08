const {chromium}=require('../../.runtime/tools/node_modules/playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'}),errors=[];
  await page.addInitScript(()=>{
   const AudioContextConstructor=window.AudioContext||window.webkitAudioContext;
   if(!AudioContextConstructor)return;
   window.stillroomToneFrequencies=[];
   const createOscillator=AudioContextConstructor.prototype.createOscillator;
   AudioContextConstructor.prototype.createOscillator=function(){
    const oscillator=createOscillator.call(this),schedule=oscillator.frequency.setTargetAtTime.bind(oscillator.frequency);
    oscillator.frequency.setTargetAtTime=(value,...args)=>{window.stillroomToneFrequencies.push(value);return schedule(value,...args);};
    return oscillator;
   };
  });
  page.on('pageerror',error=>errors.push(error.message));
  const base=process.env.PLAYGROUND_URL||'http://127.0.0.1:4185/playground/';
  await page.goto(base+'still/');
  assert.equal(await page.locator('.scene-choice').count(),8);
  assert.equal(await page.locator('#play-toggle').textContent(),'▶ Play');
  assert.equal(await page.locator('#sound-toggle').getAttribute('aria-pressed'),'false');
  assert.equal(await page.locator('#status').textContent(),'Paused because your device prefers reduced motion.');
  assert.equal(await page.evaluate(()=>stillroom.state.speed),1.2);
  assert.deepEqual(await page.locator('#speed option').evaluateAll(options=>options.map(option=>Number(option.value))),[.42,.78,1.2,1.8]);
  const canvases=[];
  for(const name of ['aurora','tide','orbit','bloom','clouds','rain','dunes','ink']){
   await page.locator('[data-scene="'+name+'"]').click();
   assert.equal(await page.locator('[data-scene="'+name+'"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#scene-title').textContent(),name[0].toUpperCase()+name.slice(1));
   canvases.push(await page.locator('#scene').evaluate(canvas=>canvas.toDataURL()));
  }
  assert.equal(new Set(canvases).size,8);
  await page.locator('#play-toggle').click();
  await page.waitForTimeout(120);
  assert.equal(await page.locator('#play-toggle').textContent(),'Ⅱ Pause');
  assert(await page.evaluate(()=>stillroom.state.elapsed>0));
  await page.locator('#speed').selectOption('0.42');
  assert.equal(await page.evaluate(()=>stillroom.state.speed),.42);
  await page.locator('#play-toggle').click();
  const paused=await page.evaluate(()=>stillroom.state.elapsed);
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>stillroom.state.elapsed),paused);
  await page.locator('#sound-toggle').click();
  await page.waitForTimeout(100);
  const soundOn=await page.evaluate(()=>stillroom.state.soundEnabled);
  assert.equal(await page.locator('#sound-toggle').getAttribute('aria-pressed'),String(soundOn));
  if(soundOn){
   assert.match(await page.locator('#status').textContent(),/resonant liquid tones ambience is on/);
   await page.waitForTimeout(4100);
   assert((await page.evaluate(()=>window.stillroomToneFrequencies)).includes(392));
   await page.locator('[data-scene="rain"]').click();
   assert.match(await page.locator('#status').textContent(),/gentle rainfall ambience/);
   await page.locator('#sound-toggle').click();
   assert.equal(await page.evaluate(()=>stillroom.state.soundEnabled),false);
  }
  await page.evaluate(()=>{window.fullscreenTarget=null;document.getElementById('scene').requestFullscreen=()=>{window.fullscreenTarget='canvas';return Promise.reject(new Error('Denied'));};});
  await page.locator('#fullscreen-toggle').click();
  await page.waitForFunction(()=>document.body.classList.contains('immersive'));
  assert.equal(await page.evaluate(()=>window.fullscreenTarget),'canvas');
  assert.equal(await page.locator('.controls').isVisible(),false);
  assert.equal(await page.locator('.scene-caption').isVisible(),false);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.controls').isVisible(),true);
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'artifacts/stillroom-mobile.png',fullPage:true});
  await page.goto(base);
  assert.equal(await page.locator('.projects .project').count(),22);
  assert.equal(await page.locator('.stillroom').getAttribute('href'),'./still/');
  assert.equal(await page.locator('#collection-title span').textContent(),'22');
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('PASS eight scenes, reduced-motion default, animation and pause, pace and ambient sound controls, canvas-only fullscreen, Escape fallback, mobile layout and homepage entry');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
