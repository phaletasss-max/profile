import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const origin = 'https://profile-mm.vercel.app';
const langs = ['es', 'en'];
const esc = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const json = lang => JSON.parse(fs.readFileSync(path.join(root, 'i18n', lang + '.json'), 'utf8'));
const valueAt = (obj, key) => key.split('.').reduce((value, part) => value == null ? undefined : value[part], obj);
const safeUrl = value => typeof value === 'string' && /^https:\/\//i.test(value) ? value : '';

function replaceElement(html, attr, value, inner) {
  const escaped = String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const openRe = new RegExp('<([a-z][\\w:-]*)\\b(?=[^>]*\\b' + attr + '=["\\x27]' + escaped + '["\\x27])[^>]*>', 'i');
  const match = openRe.exec(html);
  if (!match) return html;
  const tag = match[1];
  const contentStart = match.index + match[0].length;
  const tokenRe = new RegExp('<\\/?' + tag + '\\b[^>]*>', 'gi');
  tokenRe.lastIndex = contentStart;
  let depth = 1, token;
  while ((token = tokenRe.exec(html))) {
    if (/^<\//.test(token[0])) depth--;
    else if (!/\/>$/.test(token[0])) depth++;
    if (depth === 0) return html.slice(0, contentStart) + inner + html.slice(token.index);
  }
  return html;
}
const byId = (html, id, inner) => replaceElement(html, 'id', id, inner);
const byAttr = (html, attr, value, inner) => replaceElement(html, attr, value, inner);

function render(data, lang, publicPath) {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ui = data.ui;
  const portfolio = ui.portfolio;
  const email = data.identity.email_user + '@' + data.identity.email_domain;
  html = html.replace(/<html([^>]*)lang="[^"]*"/i, '<html$1lang="' + lang + '"');
  html = html.replace(/<option value="(es|en)">/g, (tag, code) => '<option value="' + code + '"' + (code === lang ? ' selected' : '') + '>');
  const canonicalUrl = origin + publicPath;
  const ogTitle = data.meta.og_title || data.meta.title;
  const ogDescription = data.meta.description;
  html = html.replace(/<title>[^<]*<\/title>/i, '<title>' + esc(data.meta.title) + '</title>');
  html = html.replace(/(<meta name="description" content=")[^"]*(")/i, '$1' + esc(data.meta.description) + '$2');
  html = html.replace(/(<meta property="og:title" content=")[^"]*(")/i, '$1' + esc(ogTitle) + '$2');
  html = html.replace(/(<meta property="og:description" content=")[^"]*(")/i, '$1' + esc(ogDescription) + '$2');
  html = html.replace(/(<meta property="og:url" content=")[^"]*(")/i, '$1' + esc(canonicalUrl) + '$2');
  html = html.replace(/(<meta name="twitter:title" content=")[^"]*(")/i, '$1' + esc(ogTitle) + '$2');
  html = html.replace(/(<meta name="twitter:description" content=")[^"]*(")/i, '$1' + esc(ogDescription) + '$2');
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/i, '$1' + esc(canonicalUrl) + '$2');

  const i18nMatches = [...html.matchAll(/<([a-z][\w:-]*)\b([^>]*\bdata-i18n="([^"]+)"[^>]*)>/gi)];
  for (const match of i18nMatches) {
    const key = match[3];
    const val = valueAt(data, key);
    if (val == null) continue;
    let content = esc(val);
    if (key === 'identity.summary') {
      content = content.replace(/\b(build|construyo)\b/i, '<strong>$1</strong>');
      html = html.replace(new RegExp('(<[^>]*data-i18n="' + key + '"[^>]*>)[\\s\\S]*?(</[^>]+>)', 'g'), '$1' + content + '$2');
    } else {
      html = html.replace(new RegExp('(<[^>]*data-i18n="' + key + '"[^>]*>)[\\s\\S]*?(</[^>]+>)', 'g'), '$1' + content + '$2');
    }
  }

  html = byId(html, 'stats-container', (data.identity.stats || []).map(st => '<div class="stat"><b>' + esc(st.value) + '</b><span>' + esc(st.label) + '</span></div>').join(''));
  html = byId(html, 'pillars-container', (data.about_pillars || []).map(p => '<div class="pillar"><span class="ico">' + esc(p.ico) + '</span><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p></div>').join(''));
  html = byId(html, 'education-container', (data.education || []).map(ed => '<div class="t-card"><div class="t-head"><div><span class="t-company">' + esc(ed.institution) + '</span></div><span class="t-period">' + esc(ed.period) + '</span></div><h3 class="t-role">' + esc(ed.degree) + '</h3><div style="font-size:13.5px;color:var(--accent);margin:3px 0 6px;">' + esc(ed.status) + '</div>' + (ed.details ? '<p style="margin:0;color:var(--muted);font-size:14px;">' + esc(ed.details) + '</p>' : '') + '</div>').join(''));
  html = byId(html, 'experience-container', (data.experience || []).map(exp => '<div class="t-card"><div class="t-head"><div><span class="t-company">' + esc(exp.company) + '</span> · <span style="font-size:13.5px;color:var(--muted);">' + esc(exp.location) + '</span></div><span class="t-period">' + esc(exp.period) + '</span></div><h3 class="t-role">' + esc(exp.role) + '</h3><ul class="t-bullets">' + (exp.bullets || []).map(b => b && typeof b === 'object' && b.url ? '<li><a href="' + esc(safeUrl(b.url)) + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:none;">' + esc(b.text) + '</a></li>' : '<li>' + esc(b) + '</li>').join('') + '</ul></div>').join(''));

  html = byAttr(html, 'id', 'project-type-filters', Object.entries(portfolio.types || {}).map(([type, label]) => '<button type="button" class="chip" data-type="' + esc(type) + '" aria-pressed="' + String(type === 'all') + '">' + esc(label) + '</button>').join(''));
  html = byId(html, 'projects-grid', (data.projects || []).map(p => {
    const image = p.image ? '<div class="card-img-wrap" data-full="' + esc(p.image_full || p.image) + '" data-title="' + esc(p.title) + '" data-caption="' + esc(p.description) + '"><img src="' + esc(p.image) + '" alt="' + esc(p.image_alt || p.title) + '" loading="lazy"><span class="card-img-overlay mono">🔍 ' + esc(ui.actions.view_preview || 'Ver evidencia') + '</span></div>' : '';
    const bullets = p.bullets?.length ? '<ul>' + p.bullets.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>' : '';
    const tags = p.tags?.length ? '<div class="tags">' + p.tags.map(t => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>' : '';
    const links = p.links?.length ? '<div class="links">' + p.links.map(l => l.status_only ? '<span class="status">' + esc(l.label) + '</span>' : '<a href="' + esc(safeUrl(l.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + '</a>').join('') + (p.status ? '<span class="status' + (p.id === 'shadowbytes' ? ' status-development' : '') + '">' + esc(p.status) + '</span>' : '') + '</div>' : (p.status ? '<div class="links"><span class="status">' + esc(p.status) + '</span></div>' : '');
    return '<article class="card' + (p.featured ? ' featured' : '') + '" data-cat="' + esc(p.category) + '" data-type="' + esc(p.project_type || 'personal') + '"><span class="kind">' + esc(portfolio.types?.[p.project_type] || p.kind) + ' · ' + esc(p.kind) + '</span><h3>' + esc(p.title) + '</h3>' + image + '<p>' + esc(p.description) + '</p>' + bullets + tags + links + '</article>';
  }).join(''));

  const c = data.competencies || {};
  html = byId(html, 'professional-certifications', '<h3 class="subsection-heading">[' + esc(portfolio.certifications_title) + ']</h3>' + (c.professional_certifications || []).map(cert => '<article class="cert-card credential-entry"><span class="kind">' + esc(cert.issuer) + '</span><h3 class="cert-title">' + esc(cert.name) + '</h3><div class="cert-meta">' + esc(cert.code) + ' · ' + esc(cert.date) + '</div><p>' + esc(cert.description) + '</p><p class="cert-meta">' + esc(portfolio.valid_through) + ' ' + esc(cert.valid_until) + '</p><a class="cert-preview-btn mono" href="' + esc(safeUrl(cert.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(portfolio.verify) + ' ↗</a></article>').join(''));
  html = byId(html, 'portfolio-events', '<h3 class="subsection-heading">[' + esc(portfolio.events_title) + ']</h3>' + ['ongoing','past'].map(phase => '<h4 class="event-phase">' + esc(portfolio[phase]) + '</h4>' + (c.events || []).filter(e => e.phase === phase).map(e => '<article class="cert-card event-entry" data-phase="' + esc(phase) + '"><div class="cert-top"><h3 class="cert-title">' + esc(e.name) + '</h3><span class="event-status">' + esc(portfolio[e.result || phase]) + '</span></div><div class="cert-meta">' + esc([e.organizer,e.date].filter(Boolean).join(' · ')) + '</div><p>' + esc(e.description) + '</p>' + (e.url ? '<a class="cert-preview-btn mono" href="' + esc(safeUrl(e.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(portfolio.event_website) + ' ↗</a>' : '') + (e.project_url ? '<a class="cert-preview-btn mono" href="' + esc(safeUrl(e.project_url)) + '" target="_blank" rel="noopener noreferrer">GitHub ↗</a>' : '') + '</article>').join('')).join(''));
  html = byId(html, 'ctf-grid', (c.ctf_competitions || []).map(item => {
    let actions = item.certificate_status ? '<span class="cert-meta">' + esc(item.certificate_status) + '</span>' : '';
    if (item.preview_image) actions += '<button class="cert-preview-btn mono" type="button" data-full="' + esc(item.preview_image) + '" data-title="' + esc(item.name) + '" data-caption="' + esc(item.description) + '" data-ext="' + esc(item.original_file || '') + '">' + esc(ui.actions.view_preview) + '</button>';
    if (item.ranking_image) actions += '<button class="cert-preview-btn mono" type="button" data-full="' + esc(item.ranking_image) + '" data-title="Ranking · ' + esc(item.name) + '" data-caption="Tabla de clasificación general">' + esc(ui.actions.view_preview) + '</button>';
    if (item.is_pdf && item.original_file) actions += '<a class="cert-preview-btn mono" href="' + esc(item.original_file) + '" target="_blank" rel="noopener noreferrer">' + esc(ui.actions.open_pdf) + '</a>';
    if (item.url && !item.preview_image && !item.is_pdf) actions += '<a class="cert-preview-btn mono" href="' + esc(safeUrl(item.url)) + '" target="_blank" rel="noopener noreferrer">hacktheandes.com ↗</a>';
    return '<div class="cert-card"><div class="cert-top"><h3 class="cert-title">' + esc(item.name) + '</h3><span class="cert-badge">' + esc(item.badge) + '</span></div><div class="cert-meta">' + esc(item.date) + (item.score ? ' · ' + esc(item.score) : '') + '</div><p class="cert-desc">' + esc(item.description) + '</p><div style="margin-top:auto;display:flex;flex-direction:column;gap:6px;">' + actions + '</div></div>';
  }).join(''));
  const ps = c.platforms?.portswigger;
  html = byId(html, 'platforms-box', ps ? '<h3>' + esc(ps.title) + '</h3><div class="portswigger-badge">' + esc(ps.stat) + '</div><p class="platforms-text"><strong>' + esc(ui.actions.topics) + ':</strong> ' + esc(ps.topics) + '</p><div class="platforms-tools"><strong>' + esc(ui.actions.tools) + ':</strong> ' + esc(ps.tools) + '</div>' : '');
  const cc = c.cisco_courses;
  html = byId(html, 'cisco-box', cc ? '<h3 class="subsection-heading">' + esc(portfolio.cisco_title) + '</h3><div class="cisco-disclaimer">' + esc(cc.disclaimer) + '</div><div class="cisco-grid">' + cc.items.map(it => '<div class="cisco-item"><span>' + esc(it.title) + '</span><span>' + esc(it.date) + '</span></div>').join('') + '</div><div class="cisco-badges-summary">' + esc(cc.badges_summary) + '</div>' : '');
  html = byId(html, 'ctf-table-body', (c.ctf_writeups?.items || []).map(it => '<tr><td>' + esc(it.name) + '</td><td class="cat">' + esc(it.cat) + '</td><td class="tech">' + esc(it.tech) + '</td></tr>').join(''));
  html = byId(html, 'stack-grid', (data.stack || []).map(group => '<div class="skill"><h3>' + esc(group.category) + '</h3><div class="tags">' + group.tags.map(tag => '<span class="tag">' + esc(tag) + '</span>').join('') + '</div></div>').join(''));
  html = byId(html, 'email-mount', '<a href="mailto:' + esc(email) + '" id="email-link">' + esc(email) + '</a><button class="copy-btn mono" id="copy-email-btn" type="button">' + esc(ui.actions.copy_email) + '</button>');
  html = byId(html, 'ai-notice-container', data.ui.sections.ai_translation_notice ? '<div class="ai-notice">⚡ ' + esc(data.ui.sections.ai_translation_notice) + '</div>' : '');
  html = html.replace(/id="(nav-cv-link|hero-cv-link|contact-cv-link)"([^>]*?)href="[^"]*"/g, 'id="$1"$2href="cv/Manuel-Vilcazan-CV-' + lang + '.pdf"');
  html = html.replace(/<a([^>]*data-contact-link="([^"]+)"[^>]*)>/g, (tag, attrs, key) => {
    const href = key === 'email' ? 'mailto:' + email : safeUrl(data.identity.links[key]);
    if (!href) return tag;
    return tag.replace(/\s+hidden(?=[\s>])/, '').replace(/\s+href="[^"]*"/, '').replace(/>$/, ' href="' + esc(href) + '">');
  });
  const skills = [...new Set((data.stack || []).flatMap(group => group.tags || []))];
  const person = {'@context':'https://schema.org','@type':'Person',name:data.identity.name,jobTitle:data.identity.title,address:{'@type':'PostalAddress',addressLocality:'Arequipa',addressCountry:'PE'},url:canonicalUrl,sameAs:[data.identity.links.github].filter(Boolean),subjectOf:origin + '/cv/Manuel-Vilcazan-CV-' + lang + '.pdf',knowsAbout:skills};
  const alternate = '<link rel="alternate" hreflang="es" href="' + origin + '/es/"><link rel="alternate" hreflang="en" href="' + origin + '/en/"><link rel="alternate" hreflang="x-default" href="' + origin + '/"><base href="/">';
  html = html.replace('</head>', alternate + '<script type="application/ld+json">' + JSON.stringify(person).replace(/</g, '\\u003c') + '</script></head>');
  return html.startsWith('<!doctype html>') ? html : '<!doctype html>\n' + html;
}

fs.mkdirSync(dist, { recursive: true });
for (const lang of langs) {
  const data = json(lang);
  const output = render(data, lang, '/' + lang + '/');
  const expectedUrl = origin + '/' + lang + '/';
  if (!output.includes('<link rel="canonical" href="' + expectedUrl + '">') ||
      !output.includes('<meta property="og:url" content="' + expectedUrl + '">') ||
      !output.includes('<meta property="og:description" content="' + esc(data.meta.description) + '">') ||
      (output.match(/rel="canonical"/g) || []).length !== 1 ||
      (output.match(/property="og:url"/g) || []).length !== 1) {
    throw new Error('SEO metadata validation failed for ' + lang);
  }
  const requiredText = [
    data.identity.name, data.identity.title, data.identity.summary, data.identity.location,
    data.identity.email_user + '@' + data.identity.email_domain,
    ...(data.identity.stats || []).flatMap(item => [item.value, item.label]),
    ...(data.about_pillars || []).flatMap(item => [item.title, item.text]),
    ...data.education.flatMap(item => [item.institution, item.degree, item.period, item.status, item.details].filter(Boolean)),
    ...data.experience.flatMap(item => [item.company, item.location, item.role, item.period, ...(item.bullets || []).map(b => typeof b === 'object' ? b.text : b)].filter(Boolean)),
    ...data.projects.flatMap(item => [item.title, item.kind, item.description, ...(item.tags || []), ...(item.bullets || []), item.status].filter(Boolean)),
    ...(data.competencies.professional_certifications || []).flatMap(item => [item.issuer, item.name, item.code, item.date, item.description, item.valid_until]),
    ...(data.competencies.events || []).flatMap(item => [item.name, item.organizer, item.date, item.description].filter(Boolean)),
    ...(data.competencies.ctf_competitions || []).flatMap(item => [item.name, item.badge, item.date, item.score, item.description].filter(Boolean)),
    ...data.competencies.ctf_writeups.items.flatMap(item => [item.name, item.cat, item.tech]),
    ...data.stack.flatMap(group => [group.category, ...group.tags]),
    data.competencies.ctf_writeups.title, data.competencies.ctf_writeups.sub, data.competencies.ctf_writeups.honesty_note,
    data.competencies.cisco_courses.disclaimer, data.competencies.cisco_courses.badges_summary,
    ...data.competencies.cisco_courses.items.flatMap(item => [item.title, item.date]),
    data.competencies.platforms.portswigger.title, data.competencies.platforms.portswigger.stat,
    data.competencies.platforms.portswigger.topics, data.competencies.platforms.portswigger.tools
  ].filter(Boolean);
  const missing = requiredText.filter(value => !output.includes(esc(value)));
  const projectCards = (output.match(/<article class="card/g) || []).length;
  const ctfRows = (output.match(/<tr><td>/g) || []).length;
  if (missing.length || projectCards !== data.projects.length || ctfRows !== data.competencies.ctf_writeups.items.length) {
    throw new Error('Static HTML validation failed for ' + lang + ': missing=' + missing.slice(0, 8).join(', ') +
      ', projects=' + projectCards + '/' + data.projects.length + ', CTF rows=' + ctfRows + '/' + data.competencies.ctf_writeups.items.length);
  }
  for (const id of ['stats-container','pillars-container','education-container','experience-container','projects-grid','professional-certifications','portfolio-events','ctf-grid','platforms-box','cisco-box','ctf-table-body','stack-grid','email-mount']) {
    if (!output.includes('id="' + id + '"')) throw new Error('Missing static section: ' + id);
  }
  fs.mkdirSync(path.join(dist, lang), { recursive: true });
  fs.writeFileSync(path.join(dist, lang, 'index.html'), output);
  if (lang === 'es') {
    const rootOutput = render(data, lang, '/');
    const rootUrl = origin + '/';
    if (!rootOutput.includes('<link rel="canonical" href="' + rootUrl + '">') ||
        !rootOutput.includes('<meta property="og:url" content="' + rootUrl + '">') ||
        !rootOutput.includes('<meta property="og:description" content="' + esc(data.meta.description) + '">') ||
        (rootOutput.match(/rel="canonical"/g) || []).length !== 1 ||
        (rootOutput.match(/property="og:url"/g) || []).length !== 1) {
      throw new Error('SEO metadata validation failed for root Spanish page');
    }
    fs.writeFileSync(path.join(dist, 'index.html'), rootOutput);
  }
  console.log('Pre-rendered ' + lang + ': HTML generated from translation source.');
}
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  ['/', '/es/', '/en/'].map(p => '<url><loc>' + origin + p + '</loc></url>').join('') + '</urlset>\n';
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap);
console.log('Generated Person JSON-LD and sitemap.xml.');
