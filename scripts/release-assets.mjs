import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p));
const hash=p=>createHash('sha256').update(read(p)).digest('hex');
const config=JSON.parse(read('i18n/config.json'));
const langs=config.languages.map(l=>l.code);
if (langs.join(',')!=='es,en') throw Error('Expected approved ES/EN languages');
const sources=['i18n/config.json','i18n/contact.json',...langs.map(l=>'i18n/'+l+'.json'),'cv-template.html','scripts/build-cv.mjs','assets/img/og-profile.svg'];
const outputs=[...langs.map(l=>'cv/Manuel-Vilcazan-CV-'+l+'.pdf'),'assets/img/og-profile.png'];
const manifest='cv/release-manifest.json';
const featuredProjectIds=['shadowbytes','htb-resolution','its-4-s3cr3-t','esp32-biometrico','intercomunicadores','etiquetado-industrial'];
function cvDataHashes(){return Object.fromEntries(langs.map(lang=>{const d=JSON.parse(read('i18n/'+lang+'.json'));const projection={identity:d.identity,education:d.education,experience:d.experience,projects:d.projects.filter(p=>featuredProjectIds.includes(p.id)),competencies:d.competencies,stack:d.stack,portfolioUI:d.ui?.portfolio};return [lang,createHash('sha256').update(JSON.stringify(projection)).digest('hex')];}));}
function stamp(){return {sources:Object.fromEntries(sources.map(p=>[p,hash(p)])),outputs:Object.fromEntries(outputs.map(p=>[p,hash(p)])),cvData:cvDataHashes()};}
function check(){
  const expected=JSON.parse(read(manifest));
  if(JSON.stringify(expected)!==JSON.stringify(stamp()))throw Error('CV/social image stale: run npm run build:cv on the review branch and commit generated assets.');
  for(const p of outputs.slice(0,-1)) if(!read(p).subarray(0,5).equals(Buffer.from('%PDF-')))throw Error('Invalid PDF: '+p);
  const png=read(outputs.at(-1));if(png.readUInt32BE(16)!==1200||png.readUInt32BE(20)!==630)throw Error('Invalid OG image dimensions');
}
if(process.argv.includes('--generate')){
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  try{const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});await page.goto(pathToFileURL(path.join(root,'assets/img/og-profile.svg')).href);await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(root,'assets/img/og-profile.png')});}finally{await browser.close();}
  fs.writeFileSync(path.join(root,manifest),JSON.stringify(stamp(),null,2)+'\n');
}
check();
if(process.argv.includes('--stage')){
  const dist=path.join(root,'dist');
  // Dist is a dedicated generated output folder, never modify tracked originals.
  fs.mkdirSync(dist,{recursive:true});
  const allowed=new Set(['index.html','es/index.html','en/index.html','sitemap.xml','assets/css/base.css','assets/css/axon.css','assets/js/portfolio.js','assets/js/particles.js','assets/img/particle-fallback.svg','assets/img/og-profile.png','i18n/config.json','i18n/bundle.js',...langs.map(l=>'i18n/'+l+'.json'),...outputs.slice(0,-1)]);
  function scan(v){if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')Object.values(v).forEach(scan);else if(typeof v==='string'&&v.startsWith('photos/')){if(v.includes('..')||!/\.(png|webp|jpg|jpeg|pdf)$/i.test(v))throw Error('Invalid evidence path');allowed.add(v);}}
  for(const lang of langs){
    const d=JSON.parse(read('i18n/'+lang+'.json'));
    for(const key of ['phone','phone_label','whatsapp']) if(key in d.identity) throw Error('Private contact in public locale: '+key);
    scan(d);
  }
  function existing(dir){return fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?existing(path.join(dir,e.name)):[path.join(dir,e.name)]):[];}
  // Fail rather than delete any existing files not on the publication allowlist.
  for(const f of existing(dist)){if(!allowed.has(path.relative(dist,f).split(path.sep).join('/')))throw Error('Unexpected file in generated dist; use a fresh build directory');}
  const prerendered=new Set(['index.html','es/index.html','en/index.html','sitemap.xml']);
  for(const p of allowed){const target=path.join(dist,p);if(prerendered.has(p)&&fs.existsSync(target))continue;fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,p),target);}
  console.log('PASS: verified CV hashes, social image and '+allowed.size+' approved public assets.');
}
