const {chromium} = require('../../.runtime/tools/node_modules/playwright');
const assert = require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:950}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const base=process.env.PLAYGROUND_URL||'http://127.0.0.1:4185/playground/';
    await page.goto(base+'least-squares/');
    await page.waitForFunction(()=>document.getElementById('current-error').textContent!=='');
    assert.equal(await page.locator('#data-rows tr').count(),9);
    const bestError=Number(await page.locator('#best-error').textContent());
    const initialError=Number(await page.locator('#current-error').textContent());
    assert(initialError>bestError);
    await page.locator('#slope').evaluate(input=>{input.value='7';input.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.notEqual(Number(await page.locator('#current-error').textContent()),initialError);
    await page.locator('#intercept').evaluate(input=>{input.value='34';input.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await page.locator('.residual-line').count(),9);
    await page.locator('#fit-button').click();
    assert(Number(await page.locator('#current-error').textContent())-bestError<0.1);
    assert.match(await page.locator('#feedback').textContent(),/least-squares fit to the displayed precision/);
    const line=page.locator('[data-line="body"]'),box=await line.boundingBox();
    const dragX=box.x+box.width*.45,dragY=box.y+box.height*.55,fitError=Number(await page.locator('#current-error').textContent());
    await page.mouse.move(dragX,dragY);await page.mouse.down();await page.mouse.move(dragX,dragY-20,{steps:4});await page.mouse.up();
    assert(Number(await page.locator('#current-error').textContent())>fitError);
    await page.locator('#fit-button').click();
    await page.locator('[data-handle="right"]').focus();
    await page.keyboard.press('ArrowUp');
    assert(Number(await page.locator('#current-error').textContent())>bestError);
    await page.locator('#fit-button').click();
    await page.locator('details summary').click();
    assert(await page.locator('#data-rows').isVisible());
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log('PASS sample data, live residuals and SSE, least-squares snap, keyboard graph control, data table and mobile layout');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
