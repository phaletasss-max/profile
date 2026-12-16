import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const langs = ['es', 'en'];
const origin = 'https://profile-mm.vercel.app';
const readJson = lang => JSON.parse(fs.readFileSync(path.join(root, 'i18n', lang + '.json'), 'utf8'));
const escapeJson = value => JSON.stringify(value).replace(/</g, '\\u003c');

fs.mkdirSync(dist, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const sourceUrl = pathToFileURL(path.join(root, 'index.html')).href;
  for (const lang of langs) {
    await page.goto(sourceUrl + '?lang=' + lang, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => {
      const grid = document.querySelector('#projects-grid');
      return document.documentElement.lang && grid && grid.querySelectorAll('.card').length > 0 &&
        document.querySelectorAll('#education-container .t-card').length > 0 &&
        document.querySelectorAll('#ctf-table-body tr').length > 0 &&
        document.querySelectorAll('#stack-grid .skill').length > 0;
    }, { timeout: 30000 });
    const data = readJson(lang);
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: data.identity.name,
      jobTitle: data.identity.title,
      address: { '@type': 'PostalAddress', addressLocality: 'Arequipa', addressCountry: 'PE' },
      url: origin + (lang === 'es' ? '/es/' : '/en/'),
      sameAs: [data.identity.links.github].filter(Boolean),
      subjectOf: origin + '/cv/Manuel-Vilcazan-CV-' + lang + '.pdf',
      knowsAbout: [...new Set((data.stack || []).flatMap(group => group.tags || []))]
    };
    const html = await page.evaluate(({ lang, structuredData, origin }) => {
      document.documentElement.lang = lang;
      document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(node => node.remove());
      for (const [code, href] of [['es', origin + '/es/'], ['en', origin + '/en/']]) {
        const link = document.createElement('link');
        link.rel = 'alternate'; link.hreflang = code; link.href = href;
        document.head.appendChild(link);
      }
      const canonical = document.createElement('link');
      canonical.rel = 'canonical'; canonical.href = origin + (lang === 'es' ? '/es/' : '/en/');
      document.head.appendChild(canonical);
      const base = document.createElement('base'); base.href = '/';
      document.head.insertBefore(base, document.head.firstChild);
      const jsonld = document.createElement('script');
      jsonld.type = 'application/ld+json'; jsonld.textContent = JSON.stringify(structuredData);
      document.head.appendChild(jsonld);
      const selector = document.getElementById('lang-select');
      if (selector) selector.value = lang;
      return '<!doctype html>\\n' + document.documentElement.outerHTML;
    }, { lang, structuredData, origin });
    const folder = path.join(dist, lang);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'index.html'), html + '\\n');
    if (lang === 'es') fs.writeFileSync(path.join(dist, 'index.html'), html + '\\n');
    console.log('Pre-rendered ' + lang + ': ' + data.projects.length + ' projects, ' +
      data.education.length + ' education entries, ' + data.experience.length + ' experience entries, ' +
      data.competencies.ctf_writeups.items.length + ' CTF rows.');
  }
} finally {
  await browser.close();
}

const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  ['/', '/es/', '/en/'].map(p => '<url><loc>' + origin + p + '</loc></url>').join('') +
  '</urlset>\\n';
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap);
console.log('Generated static HTML, Person JSON-LD and sitemap.xml.');
