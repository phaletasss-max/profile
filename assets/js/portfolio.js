(function () {
  'use strict';

  var currentLang = 'es';
  var i18nBundle = window.__I18N_BUNDLE__ || { config: { default: 'es', languages: [] }, languages: {} };
  var activeData = null;
  var activeFilter = 'all';
  var activeType = 'all';

  function esc(s) {
    if (!s) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function safeUrl(value, localOnly) {
    if (typeof value !== 'string' || !value.trim() || value.startsWith('#')) return '';
    try {
      var u = new URL(value, document.baseURI);
      if (u.username || u.password) return '';
      if (u.origin === location.origin && !/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.startsWith('//')) return u.pathname + u.search + u.hash;
      if (!localOnly && u.protocol === 'https:') return u.href;
    } catch (e) {}
    return '';
  }
  // 1. Detect language: ?lang=xx -> localStorage -> navigator.language -> es
  function detectInitialLanguage() {
    var supported = (i18nBundle.config.languages || []).map(function (l) { return l.code; });
    if (!supported.length) {
      supported = ['es', 'en'];
    }

    // URL parameter
    var params = new URLSearchParams(window.location.search);
    var qLang = params.get('lang');
    if (qLang && supported.indexOf(qLang) !== -1) {
      return qLang;
    }

    // Static language routes take precedence over saved browser preference.
    var routeLang = location.pathname.split('/').filter(Boolean)[0];
    if (routeLang === 'es' || routeLang === 'en') return routeLang;

    // localStorage
    try {
      var stored = localStorage.getItem('profile_pref_lang');
      if (stored && supported.indexOf(stored) !== -1) {
        return stored;
      }
    } catch (e) {}

    // navigator.language
    if (navigator.language) {
      var navCode = navigator.language.split('-')[0].toLowerCase();
      if (supported.indexOf(navCode) !== -1) {
        return navCode;
      }
    }

    return i18nBundle.config.default || 'en';
  }

  // Load language JSON (from bundle or fetch)
  function fetchLanguageData(langCode, callback) {
    if (i18nBundle.languages && i18nBundle.languages[langCode]) {
      callback(null, i18nBundle.languages[langCode]);
      return;
    }
    fetch('i18n/' + langCode + '.json')
      .then(function (res) {
        if (!res.ok) throw new Error('Failed to load i18n/' + langCode + '.json');
        return res.json();
      })
      .then(function (data) {
        if (!i18nBundle.languages) i18nBundle.languages = {};
        i18nBundle.languages[langCode] = data;
        callback(null, data);
      })
      .catch(function (err) {
        if (i18nBundle.languages && i18nBundle.languages.es) {
          callback(null, i18nBundle.languages.es);
        } else {
          callback(err, null);
        }
      });
  }

  // Render DOM with loaded data
  function renderAll(data, langCode) {
    activeData = data;
    currentLang = langCode;

    // Update document metadata
    document.documentElement.lang = langCode;
    if (data.meta) {
      if (data.meta.title) document.title = data.meta.title;
      var metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && data.meta.description) metaDesc.setAttribute('content', data.meta.description);
    }

    document.querySelectorAll('[data-contact-link]').forEach(function(a) {
      var key = a.dataset.contactLink;
      var email = String(data.identity.email_user || '') + '@' + String(data.identity.email_domain || '');
      var url = key === 'email' ? (/^[^\s@<>?#]+@[^\s@<>?#]+\.[^\s@<>?#]+$/.test(email) ? 'mailto:' + email : '') : safeUrl(data.identity.links[key]);
      a.hidden = !url;
      if (url) a.href = url; else a.removeAttribute('href');
    });
    var languageSelector = document.getElementById('lang-select');
    if (languageSelector) languageSelector.setAttribute('aria-label', data.ui.nav.language_selector_aria);
    // Update CV download links
    var cvUrl = 'cv/Manuel-Vilcazan-CV-' + langCode + '.pdf';
    var navCv = document.getElementById('nav-cv-link');
    var heroCv = document.getElementById('hero-cv-link');
    var contactCv = document.getElementById('contact-cv-link');
    if (navCv) navCv.setAttribute('href', cvUrl);
    if (heroCv) heroCv.setAttribute('href', cvUrl);
    if (contactCv) contactCv.setAttribute('href', cvUrl);

    // Apply data-i18n attributes
    var i18nEls = document.querySelectorAll('[data-i18n]');
    i18nEls.forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var val = getDeepValue(data, key);
      if (val != null) {
        if (key === 'identity.summary') {
          // Keep strong tag formatting if present
          el.innerHTML = esc(val)
            .replace('construyo', '<strong>construyo</strong>')
            .replace('build', '<strong>build</strong>')
            .replace('construo', '<strong>construo</strong>')
            .replace('conçois', '<strong>conçois</strong>')
            .replace('baue', '<strong>baue</strong>')
            .replace('costruisco', '<strong>costruisco</strong>')
            .replace('en producción', '<strong>en producción</strong>')
            .replace('in production', '<strong>in production</strong>')
            .replace('em produção', '<strong>em produção</strong>')
            .replace('en production', '<strong>en production</strong>')
            .replace('im Produktiveinsatz', '<strong>im Produktiveinsatz</strong>')
            .replace('in produzione', '<strong>in produzione</strong>');
        } else {
          el.textContent = val;
        }
      }
    });

    // Stats
    var statsContainer = document.getElementById('stats-container');
    if (statsContainer && data.identity && data.identity.stats) {
      statsContainer.innerHTML = data.identity.stats.map(function (st) {
        return '<div class="stat"><b>' + esc(st.value) + '</b><span>' + esc(st.label) + '</span></div>';
      }).join('');
    }

    // Pillars
    var pillarsContainer = document.getElementById('pillars-container');
    if (pillarsContainer && data.about_pillars) {
      pillarsContainer.innerHTML = data.about_pillars.map(function (p) {
        return '<div class="pillar">' +
          '<span class="ico">' + esc(p.ico) + '</span>' +
          '<h3>' + esc(p.title) + '</h3>' +
          '<p>' + esc(p.text) + '</p>' +
          '</div>';
      }).join('');
    }

    // Education
    var eduContainer = document.getElementById('education-container');
    if (eduContainer && data.education) {
      eduContainer.innerHTML = data.education.map(function (ed) {
        return '<div class="t-card">' +
          '<div class="t-head">' +
            '<div><span class="t-company">' + esc(ed.institution) + '</span>' + '</div>' +
            '<span class="t-period">' + esc(ed.period) + '</span>' +
          '</div>' +
          '<h3 class="t-role">' + esc(ed.degree) + '</h3>' +
          '<div style="font-size: 13.5px; color: var(--accent); margin: 3px 0 6px;">' + esc(ed.status) + '</div>' +
          (ed.details ? '<p style="margin: 0; color: var(--muted); font-size: 14px;">' + esc(ed.details) + '</p>' : '') +
          '</div>';
      }).join('');
    }

    // Experience
    var expContainer = document.getElementById('experience-container');
    if (expContainer && data.experience) {
      expContainer.innerHTML = data.experience.map(function (exp) {
        return '<div class="t-card">' +
          '<div class="t-head">' +
            '<div><span class="t-company">' + esc(exp.company) + '</span> · <span style="font-size: 13.5px; color: var(--muted);">' + esc(exp.location) + '</span>' + '</div>' +
            '<span class="t-period">' + esc(exp.period) + '</span>' +
          '</div>' +
          '<h3 class="t-role">' + esc(exp.role) + '</h3>' +
          '<ul class="t-bullets">' +
            exp.bullets.map(function (b) {
              if (b && typeof b === 'object' && b.url) {
                return '<li><a href="' + esc(safeUrl(b.url)) + '" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:none;">' + esc(b.text) + '</a></li>';
              }
              return '<li>' + esc(b) + '</li>';
            }).join('') +
          '</ul>' +
          '</div>';
      }).join('');
    }

    var portfolioUI = data.ui.portfolio;
    var typeFilters = document.getElementById('project-type-filters');
    if (typeFilters && portfolioUI) {
      typeFilters.setAttribute('aria-label', portfolioUI.type_label);
      typeFilters.innerHTML = Object.entries(portfolioUI.types).map(function(entry) {
        return '<button type="button" class="chip" data-type="' + esc(entry[0]) + '" aria-pressed="' + String(entry[0] === activeType) + '">' + esc(entry[1]) + '</button>';
      }).join('');
    }

    // Projects Grid
    var projectsGrid = document.getElementById('projects-grid');
    if (projectsGrid && data.projects) {
      projectsGrid.innerHTML = data.projects.map(function (p) {
        var isFeatured = p.featured ? ' featured' : '';
        var imgHtml = '';
        if (p.image) {
          imgHtml = '<div class="card-img-wrap" data-full="' + esc(safeUrl(p.image_full || p.image, true)) + '" data-title="' + esc(p.title) + '" data-caption="' + esc(p.description) + '">' +
            '<img src="' + esc(safeUrl(p.image, true)) + '" alt="' + esc(p.image_alt || p.title) + '" loading="lazy">' +
            '<span class="card-img-overlay mono">🔍 ' + esc(data.ui.actions.view_preview || 'Ver evidencia') + '</span>' +
            '</div>';
        }
        var bulletsHtml = '';
        if (p.bullets && p.bullets.length) {
          bulletsHtml = '<ul>' + p.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
        }
        var tagsHtml = '';
        if (p.tags && p.tags.length) {
          tagsHtml = '<div class="tags">' + p.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>';
        }
        var linksHtml = '';
        if (p.links && p.links.length) {
          linksHtml = '<div class="links">' + p.links.map(function (l) {
            if (l.status_only) {
              return '<span class="status">' + esc(l.label) + '</span>';
            }
            return '<a href="' + esc(safeUrl(l.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + '</a>';
          }).join('') + (p.status ? '<span class="status' + (p.id === 'shadowbytes' ? ' status-development' : '') + '">' + esc(p.status) + '</span>' : '') + '</div>';
        } else if (p.status) {
          linksHtml = '<div class="links"><span class="status">' + esc(p.status) + '</span></div>';
        }

        return '<article class="card' + isFeatured + '" data-cat="' + esc(p.category) + '" data-type="' + esc(p.project_type || 'personal') + '">' +
          '<span class="kind">' + esc(portfolioUI ? portfolioUI.types[p.project_type] : p.kind) + ' · ' + esc(p.kind) + '</span>' +
          '<h3>' + esc(p.title) + '</h3>' +
          imgHtml +
          '<p>' + esc(p.description) + '</p>' +
          bulletsHtml +
          tagsHtml +
          linksHtml +
          '</article>';
      }).join('');

      attachProjectFilters();
      attachLightboxTriggers();
    }

    // Professional credentials and event history: separate from CTF results.
    if (portfolioUI) {
      var credentials = document.getElementById('professional-certifications');
      if (credentials) credentials.innerHTML = '<h3 class="subsection-heading">[' + esc(portfolioUI.certifications_title) + ']</h3>' +
        (data.competencies.professional_certifications || []).map(function(c) {
          return '<article class="cert-card credential-entry"><span class="kind">' + esc(c.issuer) + '</span><h3 class="cert-title">' + esc(c.name) + '</h3><div class="cert-meta">' + esc(c.code) + ' · ' + esc(c.date) + '</div><p>' + esc(c.description) + '</p><p class="cert-meta">' + esc(portfolioUI.valid_through) + ' ' + esc(c.valid_until) + '</p><a class="cert-preview-btn mono" href="' + esc(safeUrl(c.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(portfolioUI.verify) + ' ↗</a></article>';
        }).join('');
      var events = document.getElementById('portfolio-events');
      if (events) events.innerHTML = '<h3 class="subsection-heading">[' + esc(portfolioUI.events_title) + ']</h3>' +
        ['ongoing','past'].map(function(phase) {
          var items = (data.competencies.events || []).filter(function(e) { return e.phase === phase; });
          return '<h4 class="event-phase">' + esc(portfolioUI[phase]) + '</h4>' + items.map(function(e) {
            return '<article class="cert-card event-entry" data-phase="' + esc(phase) + '"><div class="cert-top"><h3 class="cert-title">' + esc(e.name) + '</h3><span class="event-status">' + esc(portfolioUI[e.result || phase]) + '</span></div>' +
            '<div class="cert-meta">' + esc([e.organizer,e.date].filter(Boolean).join(' · ')) + '</div><p>' + esc(e.description) + '</p>' +
            (e.url ? '<a class="cert-preview-btn mono" href="' + esc(safeUrl(e.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(portfolioUI.event_website) + ' ↗</a>' : '') +
            (e.project_url ? '<a class="cert-preview-btn mono" href="' + esc(safeUrl(e.project_url)) + '" target="_blank" rel="noopener noreferrer">GitHub ↗</a>' : '') + '</article>';
          }).join('');
        }).join('');
    }

    // CTF Competitions Grid
    var ctfGrid = document.getElementById('ctf-grid');
    if (ctfGrid && data.competencies && data.competencies.ctf_competitions) {
      ctfGrid.innerHTML = data.competencies.ctf_competitions.map(function (c) {
        var actionsHtml = '';
        if (c.certificate_status) { actionsHtml += '<span class="cert-meta">' + esc(c.certificate_status) + '</span>'; }
        if (c.preview_image) {
          actionsHtml += '<button class="cert-preview-btn mono" type="button" data-full="' + esc(safeUrl(c.preview_image, true)) + '" data-title="' + esc(c.name) + '" data-caption="' + esc(c.description) + '" data-ext="' + esc(safeUrl(c.original_file || '', true)) + '">' +
            '🔍 ' + esc(data.ui.actions.view_preview || 'Ver evidencia') +
            '</button>';
        }
        if (c.ranking_image) {
          actionsHtml += '<button class="cert-preview-btn mono" type="button" data-full="' + esc(safeUrl(c.ranking_image, true)) + '" data-title="Ranking · ' + esc(c.name) + '" data-caption="Tabla de clasificación general">' +
            '📊 ' + esc(data.ui.actions.view_preview || 'Ver ranking') +
            '</button>';
        }
        if (c.is_pdf && c.original_file) {
          actionsHtml += '<a class="cert-preview-btn mono" href="' + esc(safeUrl(c.original_file)) + '" target="_blank" rel="noopener">' +
            esc(data.ui.actions.open_pdf || 'Abrir PDF ↗') +
            '</a>';
        }
        if (c.url && !c.preview_image && !c.is_pdf) {
          actionsHtml += '<a class="cert-preview-btn mono" href="' + esc(safeUrl(c.url)) + '" target="_blank" rel="noopener">hacktheandes.com ↗</a>';
        }

        return '<div class="cert-card">' +
          '<div class="cert-top">' +
            '<h3 class="cert-title">' + esc(c.name) + '</h3>' +
            '<span class="cert-badge">' + esc(c.badge) + '</span>' +
          '</div>' +
          '<div class="cert-meta">' + esc(c.date) + (c.score ? ' · ' + esc(c.score) : '') + '</div>' +
          '<p class="cert-desc">' + esc(c.description) + '</p>' +
          '<div style="margin-top: auto; display: flex; flex-direction: column; gap: 6px;">' + actionsHtml + '</div>' +
          '</div>';
      }).join('');
      attachLightboxTriggers();
    }

    // Platforms (PortSwigger, THM, HTB)
    var platBox = document.getElementById('platforms-box');
    if (platBox && data.competencies && data.competencies.platforms) {
      var ps = data.competencies.platforms.portswigger;
      platBox.innerHTML = '<h3>' + esc(ps.title) + '</h3>' +
        '<div class="portswigger-badge">' + esc(ps.stat) + '</div>' +
        '<p class="platforms-text"><strong>' + esc(data.ui.actions.topics) + ':</strong> ' + esc(ps.topics) + '</p>' +
        '<div class="platforms-tools"><strong>' + esc(data.ui.actions.tools) + ':</strong> ' + esc(ps.tools) + '</div>';
    }

    // Cisco Courses
    var ciscoBox = document.getElementById('cisco-box');
    if (ciscoBox && data.competencies && data.competencies.cisco_courses) {
      var cc = data.competencies.cisco_courses;
      var itemsHtml = cc.items.map(function (it) {
        return '<div class="cisco-item"><span>' + esc(it.title) + '</span><span>' + esc(it.date) + '</span></div>';
      }).join('');
      ciscoBox.innerHTML = '<h3 class="subsection-heading">' + esc(portfolioUI ? portfolioUI.cisco_title : 'Cisco Networking Academy') + '</h3>' +
        '<div class="cisco-disclaimer">' + esc(cc.disclaimer) + '</div>' +
        '<div class="cisco-grid">' + itemsHtml + '</div>' +
        '<div class="cisco-badges-summary">' + esc(cc.badges_summary) + '</div>';
    }

    // CTF Table (HTB Writeups)
    var tableBody = document.getElementById('ctf-table-body');
    if (tableBody && data.competencies && data.competencies.ctf_writeups) {
      tableBody.innerHTML = data.competencies.ctf_writeups.items.map(function (it) {
        return '<tr>' +
          '<td>' + esc(it.name) + '</td>' +
          '<td class="cat">' + esc(it.cat) + '</td>' +
          '<td class="tech">' + esc(it.tech) + '</td>' +
          '</tr>';
      }).join('');
    }

    // Stack Grid
    var stackGrid = document.getElementById('stack-grid');
    if (stackGrid && data.stack) {
      stackGrid.innerHTML = data.stack.map(function (st) {
        return '<div class="skill">' +
          '<h3>' + esc(st.category) + '</h3>' +
          '<div class="tags">' +
            st.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') +
          '</div>' +
          '</div>';
      }).join('');
    }

    // Assemble Email via JS
    var emailMount = document.getElementById('email-mount');
    if (emailMount && data.identity) {
      var u = data.identity.email_user;
      var d = data.identity.email_domain;
      var fullEmail = u + '@' + d;
      emailMount.innerHTML = '<a href="mailto:' + esc(fullEmail) + '" id="email-link">' + esc(fullEmail) + '</a>' +
        '<button class="copy-btn mono" id="copy-email-btn" type="button">' + esc(data.ui.actions.copy_email) + '</button>';
      var copyBtn = document.getElementById('copy-email-btn');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          if (!navigator.clipboard) { copyBtn.textContent = data.ui.actions.copy_failed; return; }
          navigator.clipboard.writeText(fullEmail).then(function () {
            copyBtn.textContent = esc(data.ui.actions.email_copied || '¡Copiado!');
            setTimeout(function () {
              copyBtn.textContent = esc(data.ui.actions.copy_email || 'Copiar');
            }, 2000);
          }).catch(function () { copyBtn.textContent = data.ui.actions.copy_failed; });
        });
      }
    }

    // AI Translation Notice in Footer
    var aiNoticeContainer = document.getElementById('ai-notice-container');
    if (aiNoticeContainer) {
      if (data.ui.sections.ai_translation_notice) {
        aiNoticeContainer.innerHTML = '<div class="ai-notice">⚡ ' + esc(data.ui.sections.ai_translation_notice || 'Traducción asistida por IA') + '</div>';
      } else {
        aiNoticeContainer.innerHTML = '';
      }
    }

    // Update Terminal text
    if (data.terminal) {
      initTerminal(data.terminal);
    }
  }

  function getDeepValue(obj, path) {
    var parts = path.split('.');
    var curr = obj;
    for (var i = 0; i < parts.length; i++) {
      if (curr == null) return null;
      curr = curr[parts[i]];
    }
    return curr;
  }

  // Project filtering
  function attachProjectFilters() {
    var chips = document.querySelectorAll('#project-filters .chip');
    var types = document.querySelectorAll('#project-type-filters .chip');
    var cards = document.querySelectorAll('#projects-grid .card');
    function apply() {
      chips.forEach(function(c){c.setAttribute('aria-pressed', String(c.dataset.filter === activeFilter));});
      types.forEach(function(c){c.setAttribute('aria-pressed', String(c.dataset.type === activeType));});
      cards.forEach(function(card){
        var matchesTech = activeFilter === 'all' || (card.dataset.cat || '').split(' ').indexOf(activeFilter) !== -1;
        var matchesType = activeType === 'all' || card.dataset.type === activeType;
        card.hidden = !(matchesTech && matchesType);
      });
      var counter = document.getElementById('project-counter');
      if (counter) counter.textContent = String(Array.from(cards).filter(function(c){return !c.hidden;}).length).padStart(2,'0');
    }
    chips.forEach(function(chip){chip.onclick=function(){activeFilter=chip.dataset.filter;apply();};});
    types.forEach(function(chip){chip.onclick=function(){activeType=chip.dataset.type;apply();};});
    apply();
  }

  // Lightbox Modal
  var modal = document.getElementById('image-modal');
  var modalImg = document.getElementById('modal-img');
  var modalTitle = document.getElementById('modal-title');
  var modalCaption = document.getElementById('modal-caption');
  var modalExtLink = document.getElementById('modal-external-link');
  var modalClose = document.getElementById('modal-close-btn');

  var lastLightboxTrigger = null;
  function openLightbox(src, title, caption, extUrl) {
    if (!modal) return;
    var safeSrc = safeUrl(src, true);
    if (!safeSrc) return;
    lastLightboxTrigger = document.activeElement;
    modalImg.src = safeSrc;
    modalImg.alt = title || activeData.ui.actions.evidence;
    modalTitle.textContent = title || activeData.ui.actions.evidence;
    modalCaption.textContent = caption || '';
    var original = safeUrl(extUrl, true);
    modalExtLink.hidden = !original;
    if (original) {
      modalExtLink.href = original;
      modalExtLink.textContent = /\.pdf$/i.test(original) ? activeData.ui.actions.open_pdf : activeData.ui.actions.view_original;
    } else modalExtLink.removeAttribute('href');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal.focus();
  }

  function closeLightbox() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modalImg.removeAttribute('src');
    modalExtLink.hidden = true;
    modalExtLink.removeAttribute('href');
    if (lastLightboxTrigger && lastLightboxTrigger.isConnected) lastLightboxTrigger.focus();
  }

  if (modalClose) modalClose.addEventListener('click', closeLightbox);
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeLightbox();
    });
    modal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  function attachLightboxTriggers() {
    var triggers = document.querySelectorAll('[data-full]');
    triggers.forEach(function (trig) {
      if (trig.tagName !== 'BUTTON' && trig.tagName !== 'A') {
        trig.tabIndex = 0;
        trig.setAttribute('role', 'button');
        trig.setAttribute('aria-label', trig.getAttribute('data-title') || 'Evidence');
        trig.onkeydown = function(e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trig.click(); } };
      }
      trig.onclick = function (e) {
        e.preventDefault();
        var full = trig.getAttribute('data-full');
        var title = trig.getAttribute('data-title');
        var cap = trig.getAttribute('data-caption');
        var ext = trig.getAttribute('data-ext') || (trig.classList.contains('card-img-wrap') ? full : '');
        openLightbox(full, title, cap, ext);
      };
    });
  }

  // Terminal Simulator
  var termTimer = null;
  function initTerminal(termData) {
    var el = document.getElementById('term');
    if (!el) return;
    if (termTimer) clearTimeout(termTimer);

    var lines = [
      ['p', termData.whoami_prompt || '$ whoami'],
      ['o', termData.whoami_reply || 'manuel · ciberseguridad @ SENATI (4.º ciclo)'],
      ['p', termData.ls_prompt || '$ ls ~/proyectos'],
      ['o', termData.ls_reply || 'shadowbytes/  htb-writeups/  esp32-biometrico/\netiquetado-industrial/  intercom/  webs-clientes/'],
      ['p', termData.cat_prompt || '$ cat focus.txt'],
      ['o', termData.cat_reply || 'romper → entender → construir → shippear']
    ];

    function render(n, partial) {
      var html = '';
      for (var i = 0; i < n; i++) html += '<span class="' + lines[i][0] + '">' + esc(lines[i][1]) + '</span>\n';
      if (partial != null) html += '<span class="p">' + esc(partial) + '</span>';
      el.innerHTML = html + '<span class="cursor"></span>';
    }

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { render(lines.length); return; }

    var i = 0;
    function next() {
      if (i >= lines.length) return render(lines.length);
      var line = lines[i];
      if (line[0] === 'o') {
        i++;
        render(i);
        termTimer = setTimeout(next, 300);
        return;
      }
      var k = 0;
      (function type() {
        render(i, line[1].slice(0, k));
        if (k++ < line[1].length) {
          termTimer = setTimeout(type, 40);
        } else {
          i++;
          termTimer = setTimeout(next, 180);
        }
      })();
    }
    render(0);
    termTimer = setTimeout(next, 300);
  }

  // Language switch handler
  function setLanguage(langCode) {
    fetchLanguageData(langCode, function (err, data) {
      if (err || !data) {
        var sel = document.getElementById('lang-select');
        if (sel) sel.value = currentLang;
        if (activeData) document.getElementById('language-status').textContent = activeData.ui.actions.language_error;
        return;
      }
      renderAll(data, langCode);

      // Update URL without reload
      try {
        var url = new URL(window.location);
        url.searchParams.set('lang', langCode);
        window.history.replaceState({}, '', url);
      } catch (e) {}

      // Save preference
      try {
        localStorage.setItem('profile_pref_lang', langCode);
      } catch (e) {}

      // Sync selector dropdown
      var sel = document.getElementById('lang-select');
      if (sel && sel.value !== langCode) {
        sel.value = langCode;
      }
    });
  }

  // Initialize
  var initialLang = detectInitialLanguage();
  var langSelect = document.getElementById('lang-select');
  if (langSelect) {
    langSelect.value = initialLang;
    langSelect.addEventListener('change', function () {
      setLanguage(langSelect.value);
    });
  }

  var brand = document.querySelector('.brand');
  if (brand) brand.addEventListener('click', function() {
    document.querySelectorAll('.project-panel, .profile-panel').forEach(function(panel) { panel.scrollTop = 0; });
  });
  setLanguage(initialLang);

})();
