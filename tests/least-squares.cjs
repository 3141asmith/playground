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
    assert.equal(await page.locator('.residual-square').count(),0);
    await page.locator('#show-squares').check();
    assert.equal(await page.locator('.residual-square').count(),9);
    assert(await page.locator('#square-legend').isVisible());
    assert.match(await page.locator('.residual-square').first().locator('title').textContent(),/squared residual/);
    const squareGeometry=await page.locator('.residual-square').evaluateAll(squares=>squares.map(square=>{
      const residual=document.querySelector(`.residual-line[data-student="${square.dataset.student}"]`);
      const x=Number(residual.getAttribute('x1')),y1=Number(residual.getAttribute('y1')),y2=Number(residual.getAttribute('y2'));
      const left=Number(square.getAttribute('x')),top=Number(square.getAttribute('y')),width=Number(square.getAttribute('width')),height=Number(square.getAttribute('height'));
      return {width,height,residualHeight:Math.abs(y1-y2),sharedEdge:Math.min(Math.abs(left-x),Math.abs(left+width-x)),topGap:Math.abs(top-Math.min(y1,y2))};
    }));
    assert(squareGeometry.every(square=>Math.abs(square.width-square.height)<.01&&Math.abs(square.height-square.residualHeight)<.01&&square.sharedEdge<.01&&square.topGap<.01));
    const squareSize=await page.locator('.residual-square').first().getAttribute('width');
    await page.locator('#slope').evaluate(input=>{input.value='7';input.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.notEqual(await page.locator('.residual-square').first().getAttribute('width'),squareSize);
    await page.locator('#fit-button').click();
    await page.locator('#show-squares').uncheck();
    assert.equal(await page.locator('.residual-square').count(),0);
    assert.equal(await page.locator('#square-legend').isVisible(),false);
    await page.locator('#show-squares').check();
    for (const [slope,intercept] of [[0,0],[10,0],[0,60],[10,60]]) {
      await page.locator('#slope').evaluate((input,value)=>{input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));},slope);
      await page.locator('#intercept').evaluate((input,value)=>{input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));},intercept);
      const inBounds=await page.locator('.residual-square').evaluateAll(squares=>squares.every(square=>{
        const x=Number(square.getAttribute('x')),y=Number(square.getAttribute('y')),side=Number(square.getAttribute('width'));
        return x>=78&&x+side<=930&&y>=34&&y+side<=398;
      }));
      assert(inBounds,`Squares should remain in the plot at slope ${slope}, intercept ${intercept}.`);
    }
    await page.locator('#show-squares').uncheck();
    await page.locator('#fit-button').click();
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
    console.log('PASS sample data, residual squares toggle and scaling, live SSE, least-squares snap, keyboard graph control and mobile layout');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
