const gplay = require('google-play-scraper');
const fs = require('fs');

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

        const html = generateHtml(apps);
        fs.writeFileSync('index.html', html);
        console.log('Successfully generated index.html');
    } catch (error) {
        console.error('Error generating site:', error);
    }
}

function generateHtml(apps) {
    const appCards = apps.map((app, index) => {
        const screenshots = app.screenshots || [];
        const screenshotTags = screenshots.map(url => `<img loading="lazy" src="${url}" class="modal-screenshot" alt="screenshot">`).join('');
        
        return `
        <div class="app-card" onclick="openModal('modal-${index}')">
            <img class="app-icon" src="${app.icon}" alt="${app.title} icon">
            <div class="app-info">
                <h3 class="app-title">${app.title}</h3>
                <span class="view-btn">View Details</span>
            </div>
        </div>

        <div id="modal-${index}" class="modal" onclick="closeModal(event, 'modal-${index}')">
            <div class="modal-content" onclick="event.stopPropagation()">
                <span class="close-btn" onclick="closeModal(event, 'modal-${index}', true)">&times;</span>
                <div class="modal-header">
                    <img class="modal-icon" src="${app.icon}" alt="${app.title} icon">
                    <div class="modal-title-group">
                        <h2>${app.title}</h2>
                        <a class="install-link" href="${app.url}" target="_blank" rel="noopener noreferrer">Install from Play Store</a>
                    </div>
                </div>
                <div class="modal-screenshots">
                    ${screenshotTags}
                </div>
                <div class="modal-description">
                    ${app.descriptionHTML || app.summary || ''}
                </div>
            </div>
        </div>
        `;
    }).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sapora Inc. - Apps</title>
    <meta name="description" content="Discover our latest apps on the Google Play Store">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="css/modern-styles.css">
</head>
<body>
    <div class="glass-background"></div>
    <main class="container">
        <header class="site-header">
            <h1>Sapora Inc.</h1>
            <p>Discover our latest apps on the Google Play Store</p>
        </header>
        <section class="app-grid">
            ${appCards}
        </section>
    </main>
    <script>
        function openModal(id) {
            const modal = document.getElementById(id);
            if(modal) {
                modal.style.display = 'flex';
                document.body.style.overflow = 'hidden'; // prevent background scrolling
            }
        }
        function closeModal(event, id, force) {
            if(force || event.target.classList.contains('modal')) {
                const modal = document.getElementById(id);
                if(modal) {
                    modal.style.display = 'none';
                    document.body.style.overflow = 'auto';
                }
            }
        }
    </script>
</body>
</html>`;
}

build();
