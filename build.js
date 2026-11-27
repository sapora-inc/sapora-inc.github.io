const gplay = require('google-play-scraper');
const fs = require('fs');
const path = require('path');

const developerId = '5318811851275874925';

async function build() {
    try {
        console.log(`Fetching apps for developer: ${developerId}`);
        const basicApps = await gplay.default.developer({ devId: developerId });
        console.log(`Found ${basicApps.length} apps. Fetching details...`);

        const apps = await Promise.all(basicApps.map(async (app) => {
            try { return await gplay.default.app({ appId: app.appId }); }
            catch (e) { console.error(`Error: ${app.appId}`, e.message); return app; }
        }));

        const appsDir = path.join(__dirname, 'apps');
        if (!fs.existsSync(appsDir)) fs.mkdirSync(appsDir);

        fs.writeFileSync('index.html', generateIndexHtml(apps));
        console.log('Generated index.html');

        apps.forEach(app => {
            const filename = getAppSlug(app) + '.html';
            fs.writeFileSync(path.join(appsDir, filename), generateAppHtml(app, apps));
            console.log(`Generated apps/${filename}`);
        });

        generateAppsJson(apps);
        generateSitemap(apps);
    } catch (error) {
        console.error('Error:', error);
    }
}

function getAppSlug(app) {
    return (app.title || app.appId).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
}

function getHead({ title, description, ogImage, canonical, cssPath = 'css/modern-styles.css', structuredData }) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<meta name="description" content="${description}">
${canonical ? `<link rel="canonical" href="${canonical}">` : ''}
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
${ogImage ? `<meta property="og:image" content="${ogImage}"><meta name="twitter:image" content="${ogImage}">` : ''}
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${cssPath}">
${structuredData ? `<script type="application/ld+json">${JSON.stringify(structuredData)}</script>` : ''}
<script async src="https://www.googletagmanager.com/gtag/js?id=G-EWQP3BYBPR"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-EWQP3BYBPR');</script>
</head>`;
}

function getGenres(apps) {
    const seen = new Set();
    apps.forEach(a => { if (a.genre) seen.add(a.genre); });
    return ['All', ...seen];
}

function generateIndexHtml(apps) {
    const genres = getGenres(apps);
    // Layout: app[0] = featured, app[1..2] = side minis, app[3..] = list rows
    const featured = apps[0];
    const sideApps = apps.slice(1, 3);
    const listApps = apps.slice(3);

    const pillsHtml = genres.map(g =>
        `<button class="filter-pill${g === 'All' ? ' active' : ''}" data-genre="${g}">${g}</button>`
    ).join('');

    function featuredCard(app) {
        const slug = getAppSlug(app);
        const cover = app.headerImage || (app.screenshots && app.screenshots[0]) || '';
        const icon = app.icon || '';
        const desc = (app.summary || '').substring(0, 120);
        return `<a class="app-featured bento-item" href="apps/${slug}.html" data-genre="${app.genre||''}" aria-label="${app.title}">
  ${cover ? `<div class="app-featured-cover"><img src="${cover}" alt="" loading="lazy"></div>` : `<div class="app-featured-cover" style="background:linear-gradient(135deg,#c7d9ff,#ddd0ff)"></div>`}
  <div class="app-featured-body">
    <span class="app-featured-genre">${app.genre || 'App'}</span>
    <div class="app-featured-row">
      <img class="app-featured-icon" src="${icon}" alt="${app.title} icon" loading="lazy">
      <div class="app-featured-title">${app.title}</div>
    </div>
    <p class="app-featured-desc">${desc}</p>
    <span class="app-featured-cta">
      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29"/></svg>
      Get on Play Store
    </span>
  </div>
</a>`;
    }

    function miniCard(app) {
        const slug = getAppSlug(app);
        return `<a class="app-mini bento-item" href="apps/${slug}.html" data-genre="${app.genre||''}" aria-label="${app.title}">
  <img class="app-mini-icon" src="${app.icon||''}" alt="${app.title} icon" loading="lazy">
  <div class="app-mini-body">
    <div class="app-mini-title">${app.title}</div>
    <div class="app-mini-genre">${app.genre || 'App'}</div>
  </div>
  <span class="app-mini-btn">Get</span>
</a>`;
    }

    function listRow(app, idx) {
        const slug = getAppSlug(app);
        const desc = (app.summary || '').substring(0, 80);
        return `<a class="app-row bento-item" href="apps/${slug}.html" data-genre="${app.genre||''}" aria-label="${app.title}">
  <span class="app-row-num">${idx + 1}</span>
  <img class="app-row-icon" src="${app.icon||''}" alt="${app.title} icon" loading="lazy">
  <div class="app-row-body">
    <div class="app-row-title">${app.title}</div>
    <div class="app-row-meta">
      <span class="app-row-genre">${app.genre || 'App'}</span>
      <span class="app-row-desc">${desc}</span>
    </div>
  </div>
  <span class="app-row-cta">Get</span>
</a>`;
    }

    const orgLD = {"@context":"https://schema.org","@type":"Organization","name":"Sapora Inc.","url":"https://sapora-inc.github.io/"};
    const head = getHead({ title:'Sapora Inc. — Android Apps', description:'Discover Android apps published by Sapora Inc. on the Google Play Store.', cssPath:'css/modern-styles.css', structuredData:orgLD });

    return `${head}
<body>
<nav class="site-topnav">
  <a class="nav-brand" href="index.html">Sapora Inc.</a>
  <div class="nav-search">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
    <input type="search" id="search-input" placeholder="Search apps…" autocomplete="off" aria-label="Search apps">
  </div>
</nav>
<div class="page-wrap">
  <div class="filter-bar">
    ${pillsHtml}
    <span class="apps-count" id="apps-count">${apps.length} apps</span>
  </div>

  <div class="bento-grid" id="bento-grid">
    <div class="bento-cell-featured">
      ${featuredCard(featured)}
    </div>
    <div class="bento-cell-side">
      ${sideApps.map(miniCard).join('\n      ')}
    </div>
    ${listApps.length ? `<div class="bento-cell-list" id="list-block">
      ${listApps.map((app, i) => listRow(app, i + 4)).join('\n      ')}
    </div>` : ''}
  </div>
  <div class="empty-state" id="empty-state"><p>No apps match your search.</p></div>
</div>

<script>
(function(){
  var pills = document.querySelectorAll('.filter-pill');
  var items = document.querySelectorAll('.bento-item');
  var searchInput = document.getElementById('search-input');
  var countEl = document.getElementById('apps-count');
  var emptyEl = document.getElementById('empty-state');
  var listBlock = document.getElementById('list-block');
  var activeGenre = 'All';

  function applyFilters(){
    var query = searchInput.value.trim().toLowerCase();
    var visible = 0;
    items.forEach(function(el){
      var gm = activeGenre === 'All' || el.dataset.genre === activeGenre;
      var tm = !query || el.textContent.toLowerCase().includes(query);
      var show = gm && tm;
      el.style.display = show ? '' : 'none';
      if(show) visible++;
    });
    // hide list block wrapper if all its children are hidden
    if(listBlock){
      var anyRow = Array.from(listBlock.querySelectorAll('.app-row')).some(function(r){ return r.style.display !== 'none'; });
      listBlock.style.display = anyRow ? '' : 'none';
    }
    countEl.textContent = visible + ' app' + (visible !== 1 ? 's' : '');
    emptyEl.style.display = visible === 0 ? 'block' : 'none';
  }

  pills.forEach(function(pill){
    pill.addEventListener('click', function(){
      pills.forEach(function(p){ p.classList.remove('active'); });
      pill.classList.add('active');
      activeGenre = pill.dataset.genre;
      applyFilters();
    });
  });
  searchInput.addEventListener('input', applyFilters);
})();
</script>
</body>
</html>`;
}

// Parse "1,000,000+" style installs string into a number
function parseInstalls(str) {
    if (!str) return 0;
    return parseInt(String(str).replace(/[^0-9]/g, ''), 10) || 0;
}

function formatInstalls(str) {
    const n = parseInstalls(str);
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M+';
    if (n >= 1_000)     return (n / 1_000).toFixed(0) + 'K+';
    return n + '+';
}

function starBar(score) {
    if (!score) return '';
    const full = Math.floor(score);
    const half = score - full >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

function generateAppHtml(app, allApps) {
    const slug = getAppSlug(app);
    const appUrl = `https://sapora-inc.github.io/apps/${slug}.html`;
    const metaDesc = (app.summary || `Download ${app.title} by Sapora Inc.`).replace(/"/g, '&quot;').substring(0, 160);
    const appDescription = app.descriptionHTML || app.summary || '';

    const screenshots = (app.screenshots || []).map(url =>
        `<div class="screenshot-wrapper"><img loading="lazy" src="${url}" class="screenshot-img" alt="${app.title} screenshot" onload="this.classList.add('loaded')"></div>`
    ).join('');

    // Stats — only show installs if >= 10,000
    const installCount = parseInstalls(app.installs || app.maxInstalls);
    const showInstalls = installCount >= 10000;
    const statsItems = [];
    if (app.score)                   statsItems.push(`<div class="stat-item"><div class="stat-val">${Number(app.score).toFixed(1)} <span class="stat-stars">${starBar(app.score)}</span></div><div class="stat-label">Rating</div></div>`);
    if (app.ratings)                 statsItems.push(`<div class="stat-item"><div class="stat-val">${Number(app.ratings).toLocaleString()}</div><div class="stat-label">Reviews</div></div>`);
    if (showInstalls)                statsItems.push(`<div class="stat-item"><div class="stat-val">${formatInstalls(app.installs || app.maxInstalls)}</div><div class="stat-label">Downloads</div></div>`);
    if (app.version)                 statsItems.push(`<div class="stat-item"><div class="stat-val">${app.version}</div><div class="stat-label">Version</div></div>`);
    if (app.contentRating)           statsItems.push(`<div class="stat-item"><div class="stat-val">${app.contentRating}</div><div class="stat-label">Rating</div></div>`);
    if (app.updated) {
        const d = new Date(app.updated);
        const label = isNaN(d) ? app.updated : d.toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
        statsItems.push(`<div class="stat-item"><div class="stat-val">${label}</div><div class="stat-label">Updated</div></div>`);
    }
    const statsHtml = statsItems.length
        ? `<section class="stats-container"><div class="stats-row">${statsItems.join('')}</div></section>`
        : '';

    // Release notes
    const recentChanges = app.recentChanges || app.recentChangesHTML || '';
    const releaseNotesHtml = recentChanges
        ? `<section class="release-notes-container"><h2>What's New</h2><div class="release-notes">${recentChanges}</div></section>`
        : '';

    const otherApps = allApps.filter(a => a.appId !== app.appId).slice(0, 4);
    const relatedRows = otherApps.map((rel, i) => {
        const rs = getAppSlug(rel);
        return `<a class="app-row" href="${rs}.html" aria-label="${rel.title}">
  <span class="app-row-num">${i+1}</span>
  <img class="app-row-icon" src="${rel.icon||''}" alt="${rel.title} icon" loading="lazy">
  <div class="app-row-body">
    <div class="app-row-title">${rel.title}</div>
    <div class="app-row-meta"><span class="app-row-genre">${rel.genre||'App'}</span></div>
  </div>
  <span class="app-row-cta">Get</span>
</a>`;
    }).join('');

    const sd = {
        "@context":"https://schema.org","@type":"SoftwareApplication","name":app.title,
        "operatingSystem":"Android","applicationCategory":app.genre||"Application",
        "offers":{"@type":"Offer","price":app.free?"0":(app.price||"0"),"priceCurrency":"USD"},
        "description":app.summary||"","url":app.url,"image":app.icon,
        ...(app.score ? {"aggregateRating":{"@type":"AggregateRating","ratingValue":Number(app.score).toFixed(1),"ratingCount":app.ratings||0}} : {})
    };
    const head = getHead({ title:`${app.title} | Sapora Inc.`, description:metaDesc, ogImage:app.icon, canonical:appUrl, cssPath:'../css/modern-styles.css', structuredData:sd });

    return `${head}
<body>
<nav class="site-topnav">
  <a class="nav-brand" href="../index.html">Sapora Inc.</a>
</nav>
<div class="page-wrap">
  <nav class="site-nav">
    <a href="../index.html">
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      All Apps
    </a>
  </nav>
  <header class="app-detail-header">
    <img class="app-detail-icon" src="${app.icon}" alt="${app.title} icon">
    <div class="app-detail-info">
      <h1>${app.title}</h1>
      <span class="app-developer">Sapora Inc.</span>
      <div class="app-meta-row">
        ${app.genre ? `<span class="chip chip-genre">${app.genre}</span>` : ''}
        <span class="chip chip-free">${app.free !== false ? 'Free' : app.price || 'Paid'}</span>
        ${app.contentRating ? `<span class="chip chip-rating">${app.contentRating}</span>` : ''}
      </div>
      <div class="app-detail-actions">
        <a class="btn btn-primary" href="${app.url}" target="_blank" rel="noopener noreferrer">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29"/></svg>
          Get on Google Play
        </a>
      </div>
    </div>
  </header>
  ${statsHtml}
  ${screenshots ? `<section class="screenshots-container"><h2>Screenshots</h2><div class="screenshots-scroll">${screenshots}</div></section>` : ''}
  <section class="description-container"><h2>About</h2><div class="app-description">${appDescription}</div></section>
  ${releaseNotesHtml}
  ${relatedRows ? `<section class="related-apps-container"><h2>More from Sapora Inc.</h2><div class="related-list">${relatedRows}</div></section>` : ''}
</div>
</body>
</html>`;
}

function generateAppsJson(apps) {
    const payload = {
        updatedAt: new Date().toISOString(),
        developer: { name: 'Sapora Inc.', id: developerId, url: 'https://sapora-inc.github.io/' },
        apps: apps.map(app => ({
            id:          app.appId,
            title:       app.title,
            slug:        getAppSlug(app),
            url:         `https://sapora-inc.github.io/apps/${getAppSlug(app)}.html`,
            playStoreUrl: app.url,
            icon:        app.icon,
            headerImage: app.headerImage || null,
            screenshots: app.screenshots || [],
            genre:       app.genre || null,
            genreId:     app.genreId || null,
            summary:     app.summary || null,
            description: app.description || null,
            free:        app.free !== false,
            price:       app.price || '0',
            currency:    app.currency || 'USD',
            version:     app.version || null,
            updated:     app.updated || null,
            developer:   app.developer || 'Sapora Inc.',
            developerId: app.developerId || developerId,
            score:       app.score || null,
            ratings:     app.ratings || null,
            reviews:     app.reviews || null,
            installs:    app.installs || null,
            maxInstalls: app.maxInstalls || null,
            recentChanges: app.recentChanges || null,
            contentRating: app.contentRating || null,
        }))
    };
    fs.writeFileSync('apps.json', JSON.stringify(payload, null, 2));
    console.log('Generated apps.json');
}

function generateSitemap(apps) {
    const base = 'https://sapora-inc.github.io';
    const date = new Date().toISOString();
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${base}/index.html</loc><lastmod>${date}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`;
    apps.forEach(a => { xml += `\n  <url><loc>${base}/apps/${getAppSlug(a)}.html</loc><lastmod>${date}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`; });
    xml += '\n</urlset>';
    fs.writeFileSync('sitemap.xml', xml);
    console.log('Generated sitemap.xml');
}

build();
