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
            try {
                return await gplay.default.app({ appId: app.appId });
            } catch (e) {
                console.error(`Error fetching details for ${app.appId}`, e);
                return app; // Fallback to basic info if detailed fails
            }
        }));

        // Ensure apps directory exists
        const appsDir = path.join(__dirname, 'apps');
        if (!fs.existsSync(appsDir)) {
            fs.mkdirSync(appsDir);
        }

        // Generate Main Index
        const indexHtml = generateIndexHtml(apps);
        fs.writeFileSync('index.html', indexHtml);
        console.log('Successfully generated index.html');

        // Generate Individual App Pages
        apps.forEach(app => {
            const appHtml = generateAppHtml(app, apps);
            const filename = getAppSlug(app) + '.html';
            fs.writeFileSync(path.join(appsDir, filename), appHtml);
            console.log(`Generated app page: ${filename}`);
        });

        // Generate Sitemap
        generateSitemap(apps);

    } catch (error) {
        console.error('Error generating site:', error);
    }
}

function getAppSlug(app) {
    // Generate a clean slug from the app title for SEO
    let title = app.title || app.appId;
    return title.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
}

function getAnalyticsScript() {
    return `
    <!-- Google Analytics -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-EWQP3BYBPR"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-EWQP3BYBPR'); // Replace with your measurement ID
    </script>
    `;
}

function generateIndexHtml(apps) {
    const appCards = apps.map(app => {
        const slug = getAppSlug(app);
        const coverImg = app.headerImage || (app.screenshots && app.screenshots[0]) || '';
        const summaryText = (app.summary || '').substring(0, 80) + '...';

        return `
        <article class="widget-card" onclick="window.location.href='apps/${slug}.html'">
            <div class="widget-cover">
                <img src="${coverImg}" alt="${app.title} cover" loading="lazy">
                <span class="widget-badge">${app.genre || 'App'}</span>
            </div>
            <div class="widget-content">
                <div class="widget-title-row">
                    <h3 class="widget-title">${app.title}</h3>
                    <span class="widget-arrow">↗</span>
                </div>
                <p class="widget-subtitle">Sapora Inc. • Android</p>
                <p class="widget-description">${summaryText}</p>
                <div class="widget-tags">
                    <span class="widget-tag">App</span>
                    <span class="widget-tag">${app.free ? 'Free' : 'Paid'}</span>
                </div>
            </div>
        </article>
        `;
    }).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sapora Inc. - Discover Our Latest Apps</title>
    <meta name="description" content="Discover professional, high-quality Android apps published by Sapora Inc. on the Google Play Store.">
    <meta property="og:title" content="Sapora Inc. - Android Apps">
    <meta property="og:description" content="Discover professional, high-quality Android apps published by Sapora Inc.">
    <meta property="og:type" content="website">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="css/modern-styles.css">
    <!-- JSON-LD for Organization -->
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "Sapora Inc.",
      "url": "https://sapora-inc.github.io/"
    }
    </script>
    ${getAnalyticsScript()}
</head>
<body>
    <main class="container">
        <header class="site-header">
            <h1>Sapora Inc.</h1>
            <p>Discover our latest applications on the Google Play Store</p>
        </header>
        
        <section class="app-grid">
            ${appCards}
        </section>
    </main>
</body>
</html>`;
}

function generateAppHtml(app, allApps) {
    const screenshots = app.screenshots || [];
    const screenshotTags = screenshots.map(url =>
        `<div class="screenshot-wrapper">
            <img loading="lazy" src="${url}" class="screenshot-img" alt="${app.title} screenshot" onload="this.classList.add('loaded')">
        </div>`
    ).join('');

    // Use the summary for the meta description, stripping any HTML just in case
    const metaDescription = (app.summary || `Download ${app.title} by Sapora Inc.`).replace(/"/g, '&quot;');
    const appDescription = app.descriptionHTML || app.summary || '';
    const slug = getAppSlug(app);
    const appUrl = `https://sapora-inc.github.io/apps/${slug}.html`;

    // Cross-promotion logic
    const otherApps = allApps.filter(a => a.appId !== app.appId).slice(0, 3);
    const relatedAppCards = otherApps.map(relatedApp => {
        const relSlug = getAppSlug(relatedApp);
        return `
        <article class="widget-card" style="min-width: 250px;" onclick="window.location.href='${relSlug}.html'">
            <div class="widget-cover" style="height: 140px;">
                <img src="${relatedApp.headerImage || relatedApp.icon}" alt="${relatedApp.title}" loading="lazy">
                <span class="widget-badge">${relatedApp.genre || 'App'}</span>
            </div>
            <div class="widget-content" style="padding: 1.25rem;">
                <h3 class="widget-title" style="font-size: 1.1rem; margin-bottom: 0.25rem;">${relatedApp.title}</h3>
                <p class="widget-subtitle" style="font-size: 0.85rem; margin-bottom: 0;">Sapora Inc.</p>
            </div>
        </article>
        `;
    }).join('');

    // JSON-LD Structured Data for Software Application
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": app.title,
        "operatingSystem": "Android",
        "applicationCategory": app.genre || "BusinessApplication",
        "offers": {
            "@type": "Offer",
            "price": app.free ? "0" : (app.price || "0"),
            "priceCurrency": "USD"
        },
        "description": app.summary || "",
        "url": app.url,
        "image": app.icon
    };

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${app.title} | Sapora Inc.</title>
    <meta name="description" content="${metaDescription}">
    <link rel="canonical" href="${appUrl}">
    <!-- Open Graph Tags -->
    <meta property="og:title" content="${app.title}">
    <meta property="og:description" content="${metaDescription}">
    <meta property="og:image" content="${app.icon}">
    <meta property="og:url" content="${appUrl}">
    <meta property="og:type" content="website">
    <!-- Twitter Card Tags -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${app.title}">
    <meta name="twitter:description" content="${metaDescription}">
    <meta name="twitter:image" content="${app.headerImage || app.icon}">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../css/modern-styles.css">
    <script type="application/ld+json">
    ${JSON.stringify(structuredData, null, 2)}
    </script>
    ${getAnalyticsScript()}
</head>
<body>
    <div class="container">
        <nav class="site-nav">
            <a href="../index.html">← Back to all apps</a>
        </nav>
        
        <main>
            <header class="app-detail-header">
                <img class="app-detail-icon" src="${app.icon}" alt="${app.title} icon">
                <div class="app-detail-info">
                    <h1>${app.title}</h1>
                    <span class="app-developer">Sapora Inc.</span>
                    <div class="app-detail-actions">
                        <a class="btn btn-primary" href="${app.url}" target="_blank" rel="noopener noreferrer">
                            Get on Google Play
                        </a>
                    </div>
                </div>
            </header>

            ${screenshots.length > 0 ? `
            <section class="screenshots-container">
                <h2>Screenshots</h2>
                <div class="screenshots-scroll">
                    ${screenshotTags}
                </div>
            </section>
            ` : ''}

            <section class="description-container" style="margin-bottom: 5rem;">
                <h2>About this app</h2>
                <div class="app-description">
                    ${appDescription}
                </div>
            </section>
            
            ${otherApps.length > 0 ? `
            <section class="related-apps-container">
                <h2 style="margin-bottom: 2rem; font-size: 1.75rem; color: #fff;">More from Sapora Inc.</h2>
                <div class="app-grid" style="grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));">
                    ${relatedAppCards}
                </div>
            </section>
            ` : ''}
        </main>
    </div>
</body>
</html>`;
}

function generateSitemap(apps) {
    const baseUrl = 'https://sapora-inc.github.io';
    const date = new Date().toISOString();

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url>
        <loc>${baseUrl}/index.html</loc>
        <lastmod>${date}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>1.0</priority>
    </url>`;

    apps.forEach(app => {
        const slug = getAppSlug(app);
        xml += `
    <url>
        <loc>${baseUrl}/apps/${slug}.html</loc>
        <lastmod>${date}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.8</priority>
    </url>`;
    });

    xml += `\n</urlset>`;

    fs.writeFileSync('sitemap.xml', xml);
    console.log('Successfully generated sitemap.xml');
}

build();
