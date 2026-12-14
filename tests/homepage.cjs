const {chromium}=require('../../.runtime/tools/node_modules/playwright');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const base=process.env.PLAYGROUND_URL||'http://127.0.0.1:4185/playground/';
    await page.goto(base);
    await page.evaluate(()=>localStorage.removeItem('playground-project-order-v1'));
    await page.reload();
    assert.deepEqual(await page.locator('.project-section').evaluateAll(sections=>sections.map(section=>[section.id,section.querySelectorAll('.project').length])),[
      ['learning-resources',4],['physics-astronomy',9],['tools-data',7],['mindful-spaces',1],['games',2]
    ]);
    assert.equal(await page.locator('.project').count(),23);
    assert.equal(await page.locator('.project.least-squares').getAttribute('href'),'./least-squares/');
    await page.locator('#learning-resources .project-item[data-project="papers"] [data-direction="1"]').click();
    assert.deepEqual(await page.locator('#learning-resources .project-item').evaluateAll(items=>items.map(item=>item.dataset.project)),['computing','papers','aqa-physics','r-lab']);
    await page.reload();
    assert.deepEqual(await page.locator('#learning-resources .project-item').evaluateAll(items=>items.map(item=>item.dataset.project)),['computing','papers','aqa-physics','r-lab']);
    await page.locator('#learning-resources .project-item[data-project="papers"] [data-direction="-1"]').click();
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log('PASS homepage sections, project counts, saved within-section reordering and mobile layout');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
