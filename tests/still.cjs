const {chromium}=require('../../.runtime/tools/node_modules/playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const base=process.env.PLAYGROUND_URL||'http://127.0.0.1:4185/playground/';
  await page.goto(base+'still/');
  assert.equal(await page.locator('.scene-choice').count(),4);
  assert.equal(await page.locator('#play-toggle').textContent(),'▶ Play');
  assert.equal(await page.locator('#status').textContent(),'Paused because your device prefers reduced motion.');
  const canvases=[];
  for(const name of ['aurora','tide','orbit','bloom']){
   await page.locator('[data-scene="'+name+'"]').click();
   assert.equal(await page.locator('[data-scene="'+name+'"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#scene-title').textContent(),name[0].toUpperCase()+name.slice(1));
   canvases.push(await page.locator('#scene').evaluate(canvas=>canvas.toDataURL()));
  }
  assert.equal(new Set(canvases).size,4);
  await page.locator('#play-toggle').click();
  await page.waitForTimeout(120);
  assert.equal(await page.locator('#play-toggle').textContent(),'Ⅱ Pause');
  assert(await page.evaluate(()=>stillroom.state.elapsed>0));
  await page.locator('#speed').selectOption('0.35');
  assert.equal(await page.evaluate(()=>stillroom.state.speed),.35);
  await page.locator('#play-toggle').click();
  const paused=await page.evaluate(()=>stillroom.state.elapsed);
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>stillroom.state.elapsed),paused);
  await page.evaluate(()=>{document.documentElement.requestFullscreen=()=>Promise.reject(new Error('Denied'));});
  await page.locator('#fullscreen-toggle').click();
  await page.waitForFunction(()=>document.body.classList.contains('immersive'));
  assert(await page.locator('#exit-immersive').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#exit-immersive').isVisible(),false);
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
  console.log('PASS four distinct scenes, reduced-motion default, animation and pause, pace control, fullscreen fallback, mobile layout and homepage entry');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
