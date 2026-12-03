
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=resolve('.');
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.pdf':'application/pdf','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+'/'))throw Error('invalid path');const body=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
  browser=await chromium.launch({args:['--no-sandbox','--disable-webgl']});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/?lang=es');await page.locator('#projects-grid .card').first().waitFor();
  for(const lang of ['es','en','pt','fr','de','it','zh','ja','ko','ru']){
    await page.selectOption('#lang-select',lang);
    await page.waitForFunction(l=>document.documentElement.lang===l,lang);
    assert.equal(await page.locator('#projects-grid .card').count(),14);
    for(const id of ['nav-cv-link','hero-cv-link','contact-cv-link'])assert.equal(await page.locator('#'+id).getAttribute('href'),'cv/Manuel-Vilcazan-CV-'+lang+'.pdf');
    assert.equal((await page.request.get(base+'/cv/Manuel-Vilcazan-CV-'+lang+'.pdf')).status(),200);
  }
  await page.locator('#project-type-filters [data-type="hackathon"]').click();
  assert.equal(await page.locator('#projects-grid .card:not([hidden])').count(),4);
  await page.locator('#project-type-filters [data-type="all"]').click();
  assert.equal(await page.locator('#professional-certifications .credential-entry').count(),1);
  assert.equal(await page.locator('#portfolio-events [data-phase="ongoing"]').count(),1);
  assert.equal(await page.locator('#portfolio-events [data-phase="past"]').count(),3);
  await page.locator('[data-filter="hw"]').click();
  assert.equal(await page.locator('#projects-grid .card:not([hidden])').count(),2);
  assert.equal(await page.locator('#project-counter').textContent(),'02');
  assert.equal(await page.locator('#particle-canvas').getAttribute('data-live'),null);
  await page.selectOption('#lang-select','es');
  assert.equal(await page.locator('#projects-grid .card:not([hidden])').count(),2);
  await page.locator('[data-filter="all"]').click();
  await page.locator('#projects-grid [data-full]').first().click();
  assert.equal(await page.locator('#image-modal').getAttribute('aria-hidden'),'false');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#image-modal').getAttribute('aria-hidden'),'true');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),true);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.locator('#projects-grid').isVisible(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(errors,[]);
  console.log('PASS: 10 languages, PDF routes, filtering, lightbox, desktop/mobile and WebGL fallback');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
