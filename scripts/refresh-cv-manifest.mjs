import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(root, 'cv/release-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const langs = ['es', 'en'];
const featuredIds = ['shadowbytes','htb-resolution','its-4-s3cr3-t','esp32-biometrico','intercomunicadores','etiquetado-industrial'];
const digest = value => createHash('sha256').update(value).digest('hex');

for (const lang of langs) {
  const localePath = path.join(root, 'i18n', lang + '.json');
  const bytes = fs.readFileSync(localePath);
  const data = JSON.parse(bytes.toString('utf8'));
  const projection = {
    identity: data.identity,
    education: data.education,
    experience: data.experience,
    projects: data.projects.filter(project => featuredIds.includes(project.id)),
    competencies: data.competencies,
    stack: data.stack,
    portfolioUI: data.ui?.portfolio
  };
  const currentCvData = digest(JSON.stringify(projection));
  if (!manifest.cvData || manifest.cvData[lang] !== currentCvData) {
    throw new Error('CV-relevant ' + lang + ' content changed. Run npm run build:cv and commit the refreshed CV assets.');
  }
  manifest.sources['i18n/' + lang + '.json'] = digest(bytes);
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('PASS: locale source hashes refreshed; CV-relevant content and PDFs remain unchanged.');
