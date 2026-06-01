// ======================= ГЛОБАЛЬНЫЕ НАСТРОЙКИ САЙТА =======================

// Используем уникальные имена, чтобы не конфликтовать с catalog.js
let siteOrderSettings = {
    email: ''
};

let siteSeoSettings = {
    title: 'Мой сайт на MuTilda',
    description: 'Сайт, созданный с помощью конструктора MuTilda',
    keywords: 'сайт, конструктор, MuTilda, визитка',
    author: 'MuTilda User',
    viewport: 'width=device-width, initial-scale=1.0',
    robots: 'index, follow',
    og_title: '',
    og_description: '',
    og_image: '',
    og_url: '',
    og_type: 'website',
    twitter_card: 'summary',
    twitter_title: '',
    twitter_description: '',
    twitter_image: '',
    favicon: '',
    custom_meta: [],
    robots_txt_content: 'User-agent: *\nAllow: /\nSitemap: https://yourdomain.com/sitemap.xml',
    sitemap_lastmod: new Date().toISOString().split('T')[0],
    sitemap_changefreq: 'weekly',
    sitemap_priority: 0.8,
    head_scripts: '',
    body_scripts: ''
};

function loadSiteOrderSettings() {
    const saved = localStorage.getItem('mutilda_order_settings');
    if (saved) siteOrderSettings = JSON.parse(saved);
}

function saveSiteOrderSettings() {
    localStorage.setItem('mutilda_order_settings', JSON.stringify(siteOrderSettings));
}

function loadSiteSeoSettings() {
    const saved = localStorage.getItem('mutilda_seo_settings');
    if (saved) {
        try { siteSeoSettings = JSON.parse(saved); } catch(e) {}
    }
    if (!siteSeoSettings.custom_meta) siteSeoSettings.custom_meta = [];
    if (!siteSeoSettings.head_scripts) siteSeoSettings.head_scripts = '';
    if (!siteSeoSettings.body_scripts) siteSeoSettings.body_scripts = '';
    if (!siteSeoSettings.robots_txt_content) siteSeoSettings.robots_txt_content = 'User-agent: *\nAllow: /';
}

function saveSiteSeoSettings() {
    localStorage.setItem('mutilda_seo_settings', JSON.stringify(siteSeoSettings));
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, m => m === '&' ? '&amp;' : (m === '<' ? '&lt;' : '&gt;'));
}

function showToastMsg(message, type = 'success') {
    let toast = document.querySelector('.settings-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'settings-toast';
        toast.style.cssText = `
            position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%);
            background: ${type === 'success' ? '#10b981' : '#3b82f6'};
            color: white; padding: 12px 24px; border-radius: 40px; font-size: 0.9rem;
            z-index: 10001; animation: slideToast 0.3s ease; box-shadow: 0 4px 20px rgba(0,0,0,0.2);
        `;
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.animation = 'slideToastOut 0.3s ease';
        setTimeout(() => toast.style.display = 'none', 300);
    }, 3000);
}

// Открытие настроек (полная версия)
function openSiteSettings() {
    loadSiteOrderSettings();
    loadSiteSeoSettings();
    
    const modalHtml = `
        <div id="siteSettingsModal" style="
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); backdrop-filter: blur(4px);
            z-index: 20000; display: flex; align-items: center; justify-content: center;
        ">
            <div style="
                background: #0f172a; border-radius: 24px; width: 90%; max-width: 900px;
                max-height: 85vh; overflow: hidden; display: flex; flex-direction: column;
                border: 1px solid #334155;
            ">
                <div style="padding: 20px 24px; border-bottom: 1px solid #334155; display: flex; justify-content: space-between; align-items: center;">
                    <h2 style="color: #fff; margin: 0;">⚙️ Настройки сайта</h2>
                    <button onclick="document.getElementById('siteSettingsModal').remove()" style="background: none; border: none; font-size: 28px; cursor: pointer; color: #94a3b8;">&times;</button>
                </div>
                
                <div style="display: flex; border-bottom: 1px solid #334155;">
                    <button class="settings-tab-btn active" data-tab="seo" style="flex:1; background: none; border: none; padding: 12px; cursor: pointer; color: #fff; border-bottom: 2px solid #667eea;">🔍 SEO</button>
                    <button class="settings-tab-btn" data-tab="orders" style="flex:1; background: none; border: none; padding: 12px; cursor: pointer; color: #94a3b8;">📧 Заказы</button>
                    <button class="settings-tab-btn" data-tab="robots" style="flex:1; background: none; border: none; padding: 12px; cursor: pointer; color: #94a3b8;">🤖 robots.txt</button>
                    <button class="settings-tab-btn" data-tab="sitemap" style="flex:1; background: none; border: none; padding: 12px; cursor: pointer; color: #94a3b8;">🗺️ Sitemap</button>
                    <button class="settings-tab-btn" data-tab="scripts" style="flex:1; background: none; border: none; padding: 12px; cursor: pointer; color: #94a3b8;">📜 Скрипты</button>
                </div>
                
                <div id="settingsTabContent" style="padding: 24px; overflow-y: auto; flex: 1;"></div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Переключение вкладок
    document.querySelectorAll('.settings-tab-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.settings-tab-btn').forEach(b => {
                b.style.color = '#94a3b8';
                b.style.borderBottom = 'none';
                b.classList.remove('active');
            });
            btn.style.color = '#fff';
            btn.style.borderBottom = '2px solid #667eea';
            btn.classList.add('active');
            renderSettingsTab(btn.dataset.tab);
        };
    });
    
    renderSettingsTab('seo');
}

function renderSettingsTab(tab) {
    const container = document.getElementById('settingsTabContent');
    if (!container) return;
    
    if (tab === 'seo') {
        container.innerHTML = `
            <div style="display: grid; gap: 20px;">
                <div>
                    <h4 style="color:#fff; margin-bottom:12px;">📄 Основные мета-теги</h4>
                    <div class="property-group"><label style="color:#fff">🔖 Заголовок (title)</label><input type="text" id="seoTitle" value="${escapeHtml(siteSeoSettings.title)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff; border:1px solid #475569;"></div>
                    <div class="property-group"><label style="color:#fff">📝 Описание (description)</label><textarea id="seoDescription" rows="3" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;">${escapeHtml(siteSeoSettings.description)}</textarea></div>
                    <div class="property-group"><label style="color:#fff">🏷️ Ключевые слова</label><input type="text" id="seoKeywords" value="${escapeHtml(siteSeoSettings.keywords)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                    <div class="property-group"><label style="color:#fff">✍️ Автор</label><input type="text" id="seoAuthor" value="${escapeHtml(siteSeoSettings.author)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                    <div class="property-group"><label style="color:#fff">⭐ Favicon (URL)</label><input type="text" id="seoFavicon" value="${escapeHtml(siteSeoSettings.favicon)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                    <div class="property-group"><label style="color:#fff">🤖 Индексация</label><input type="text" id="seoRobots" value="${escapeHtml(siteSeoSettings.robots)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                </div>
                <div>
                    <h4 style="color:#fff; margin-bottom:12px;">🌐 Open Graph (соцсети)</h4>
                    <div class="property-group"><label style="color:#fff">OG Заголовок</label><input type="text" id="seoOgTitle" value="${escapeHtml(siteSeoSettings.og_title)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                    <div class="property-group"><label style="color:#fff">OG Описание</label><textarea id="seoOgDescription" rows="3" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;">${escapeHtml(siteSeoSettings.og_description)}</textarea></div>
                    <div class="property-group"><label style="color:#fff">OG Изображение (URL)</label><input type="text" id="seoOgImage" value="${escapeHtml(siteSeoSettings.og_image)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                    <div class="property-group"><label style="color:#fff">OG URL сайта</label><input type="text" id="seoOgUrl" value="${escapeHtml(siteSeoSettings.og_url)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                </div>
                <div>
                    <h4 style="color:#fff; margin-bottom:12px;">🐦 Twitter Card</h4>
                    <div class="property-group"><label style="color:#fff">Twitter Заголовок</label><input type="text" id="seoTwitterTitle" value="${escapeHtml(siteSeoSettings.twitter_title)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                    <div class="property-group"><label style="color:#fff">Twitter Описание</label><textarea id="seoTwitterDescription" rows="3" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;">${escapeHtml(siteSeoSettings.twitter_description)}</textarea></div>
                    <div class="property-group"><label style="color:#fff">Twitter Изображение</label><input type="text" id="seoTwitterImage" value="${escapeHtml(siteSeoSettings.twitter_image)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                </div>
                <button class="tool-btn" onclick="saveSeoSettingsFull()" style="width:100%; background:#10b981;">💾 Сохранить SEO</button>
            </div>
        `;
    } 
    else if (tab === 'orders') {
        container.innerHTML = `
            <div style="display: grid; gap: 20px;">
                <div>
                    <h4 style="color:#fff; margin-bottom:12px;">📧 Настройки получения заказов</h4>
                    <div class="property-group"><label style="color:#fff">Email для получения заказов</label><input type="email" id="orderEmailSetting" value="${escapeHtml(siteOrderSettings.email)}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff; border:1px solid #475569;"></div>
                    <p style="color:#94a3b8; font-size:12px; margin-top:5px;">Заказы из формы будут отправляться на этот email.</p>
                </div>
                <button class="tool-btn" onclick="saveOrderSettingsFull()" style="width:100%; background:#10b981;">💾 Сохранить настройки заказов</button>
            </div>
        `;
    }
    else if (tab === 'robots') {
        container.innerHTML = `
            <div style="display: grid; gap: 20px;">
                <div>
                    <h4 style="color:#fff; margin-bottom:12px;">🤖 robots.txt</h4>
                    <textarea id="robotsTxtContent" rows="12" style="width:100%; padding:12px; border-radius:8px; background:#334155; color:#fff; font-family:monospace; font-size:12px;">${escapeHtml(siteSeoSettings.robots_txt_content)}</textarea>
                    <p style="color:#94a3b8; font-size:12px; margin-top:8px;">Инструкции для поисковых роботов. По умолчанию разрешает индексацию всех страниц.</p>
                </div>
                <button class="tool-btn" onclick="saveRobotsTxtFull()" style="width:100%; background:#10b981;">💾 Сохранить robots.txt</button>
                <button class="tool-btn" onclick="downloadRobotsTxtFull()" style="width:100%; background:#8b5cf6;">📥 Скачать robots.txt</button>
            </div>
        `;
    }
    else if (tab === 'sitemap') {
        container.innerHTML = `
            <div style="display: grid; gap: 20px;">
                <div>
                    <h4 style="color:#fff; margin-bottom:12px;">🗺️ Настройки Sitemap</h4>
                    <div class="property-group"><label style="color:#fff">Частота обновления</label>
                        <select id="sitemapChangefreq" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff; border:1px solid #475569;">
                            <option value="always" ${siteSeoSettings.sitemap_changefreq === 'always' ? 'selected' : ''}>always</option>
                            <option value="hourly" ${siteSeoSettings.sitemap_changefreq === 'hourly' ? 'selected' : ''}>hourly</option>
                            <option value="daily" ${siteSeoSettings.sitemap_changefreq === 'daily' ? 'selected' : ''}>daily</option>
                            <option value="weekly" ${siteSeoSettings.sitemap_changefreq === 'weekly' ? 'selected' : ''}>weekly</option>
                            <option value="monthly" ${siteSeoSettings.sitemap_changefreq === 'monthly' ? 'selected' : ''}>monthly</option>
                            <option value="yearly" ${siteSeoSettings.sitemap_changefreq === 'yearly' ? 'selected' : ''}>yearly</option>
                            <option value="never" ${siteSeoSettings.sitemap_changefreq === 'never' ? 'selected' : ''}>never</option>
                        </select>
                    </div>
                    <div class="property-group"><label style="color:#fff">Приоритет (0.0-1.0)</label><input type="number" step="0.1" min="0" max="1" id="sitemapPriority" value="${siteSeoSettings.sitemap_priority}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                    <div class="property-group"><label style="color:#fff">Дата последнего изменения</label><input type="date" id="sitemapLastmod" value="${siteSeoSettings.sitemap_lastmod}" style="width:100%; padding:8px; border-radius:8px; background:#334155; color:#fff;"></div>
                </div>
                <button class="tool-btn" onclick="saveSitemapSettingsFull()" style="width:100%; background:#10b981;">💾 Сохранить настройки Sitemap</button>
                <button class="tool-btn" onclick="downloadSitemapFull()" style="width:100%; background:#8b5cf6;">📥 Скачать sitemap.xml</button>
            </div>
        `;
    }
    else if (tab === 'scripts') {
        container.innerHTML = `
            <div style="display: grid; gap: 20px;">
                <div>
                    <h4 style="color:#fff; margin-bottom:12px;">📜 Код в &lt;head&gt;</h4>
                    <textarea id="headScripts" rows="6" style="width:100%; padding:12px; border-radius:8px; background:#334155; color:#fff; font-family:monospace; font-size:12px;">${escapeHtml(siteSeoSettings.head_scripts)}</textarea>
                    <p style="color:#94a3b8; font-size:12px; margin-top:5px;">Например, код аналитики Google, метрики.</p>
                </div>
                <div>
                    <h4 style="color:#fff; margin-bottom:12px;">📜 Код перед &lt;/body&gt;</h4>
                    <textarea id="bodyScripts" rows="6" style="width:100%; padding:12px; border-radius:8px; background:#334155; color:#fff; font-family:monospace; font-size:12px;">${escapeHtml(siteSeoSettings.body_scripts)}</textarea>
                </div>
                <button class="tool-btn" onclick="saveScriptsFull()" style="width:100%; background:#10b981;">💾 Сохранить скрипты</button>
            </div>
        `;
    }
}

// Функции сохранения
function saveSeoSettingsFull() {
    siteSeoSettings.title = document.getElementById('seoTitle')?.value || '';
    siteSeoSettings.description = document.getElementById('seoDescription')?.value || '';
    siteSeoSettings.keywords = document.getElementById('seoKeywords')?.value || '';
    siteSeoSettings.author = document.getElementById('seoAuthor')?.value || '';
    siteSeoSettings.favicon = document.getElementById('seoFavicon')?.value || '';
    siteSeoSettings.robots = document.getElementById('seoRobots')?.value || '';
    siteSeoSettings.og_title = document.getElementById('seoOgTitle')?.value || '';
    siteSeoSettings.og_description = document.getElementById('seoOgDescription')?.value || '';
    siteSeoSettings.og_image = document.getElementById('seoOgImage')?.value || '';
    siteSeoSettings.og_url = document.getElementById('seoOgUrl')?.value || '';
    siteSeoSettings.twitter_title = document.getElementById('seoTwitterTitle')?.value || '';
    siteSeoSettings.twitter_description = document.getElementById('seoTwitterDescription')?.value || '';
    siteSeoSettings.twitter_image = document.getElementById('seoTwitterImage')?.value || '';
    saveSiteSeoSettings();
    showToastMsg('✅ SEO настройки сохранены', 'success');
}

function saveOrderSettingsFull() {
    siteOrderSettings.email = document.getElementById('orderEmailSetting')?.value || '';
    saveSiteOrderSettings();
    showToastMsg('✅ Настройки заказов сохранены', 'success');
}

function saveRobotsTxtFull() {
    siteSeoSettings.robots_txt_content = document.getElementById('robotsTxtContent')?.value || '';
    saveSiteSeoSettings();
    showToastMsg('✅ robots.txt сохранён', 'success');
}

function saveSitemapSettingsFull() {
    siteSeoSettings.sitemap_changefreq = document.getElementById('sitemapChangefreq')?.value || 'weekly';
    siteSeoSettings.sitemap_priority = parseFloat(document.getElementById('sitemapPriority')?.value) || 0.8;
    siteSeoSettings.sitemap_lastmod = document.getElementById('sitemapLastmod')?.value || new Date().toISOString().split('T')[0];
    saveSiteSeoSettings();
    showToastMsg('✅ Настройки Sitemap сохранены', 'success');
}

function saveScriptsFull() {
    siteSeoSettings.head_scripts = document.getElementById('headScripts')?.value || '';
    siteSeoSettings.body_scripts = document.getElementById('bodyScripts')?.value || '';
    saveSiteSeoSettings();
    showToastMsg('✅ Скрипты сохранены', 'success');
}

function downloadRobotsTxtFull() {
    const content = siteSeoSettings.robots_txt_content;
    const blob = new Blob([content], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'robots.txt';
    link.click();
    URL.revokeObjectURL(link.href);
}

function downloadSitemapFull() {
    let pages = [];
    if (typeof window.pages !== 'undefined') pages = window.pages;
    else {
        const saved = localStorage.getItem('mutilda_pages');
        if (saved) pages = JSON.parse(saved);
    }
    const baseUrl = siteSeoSettings.og_url ? siteSeoSettings.og_url.replace(/\/$/, '') : window.location.origin;
    let sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
    pages.forEach(page => {
        sitemap += `  <url>\n    <loc>${baseUrl}/#page-${page.id}</loc>\n    <lastmod>${siteSeoSettings.sitemap_lastmod}</lastmod>\n    <changefreq>${siteSeoSettings.sitemap_changefreq}</changefreq>\n    <priority>${siteSeoSettings.sitemap_priority}</priority>\n  </url>\n`;
    });
    sitemap += '</urlset>';
    const blob = new Blob([sitemap], { type: 'application/xml' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'sitemap.xml';
    link.click();
    URL.revokeObjectURL(link.href);
}

// Добавление кнопки
function addSiteSettingsButton() {
    const checkInterval = setInterval(() => {
        const logo = document.querySelector('.logo');
        if (logo && !document.querySelector('.site-settings-nav-btn')) {
            clearInterval(checkInterval);
            const btn = document.createElement('button');
            btn.className = 'site-settings-nav-btn';
            btn.innerHTML = '⚙️ Настройки';
            btn.style.cssText = `
                background: rgba(255,255,255,0.2);
                border: none;
                color: #fff;
                padding: 6px 14px;
                border-radius: 30px;
                cursor: pointer;
                font-size: 0.85rem;
                margin-left: 12px;
                transition: all 0.2s;
            `;
            btn.onmouseenter = () => btn.style.background = 'rgba(255,255,255,0.3)';
            btn.onmouseleave = () => btn.style.background = 'rgba(255,255,255,0.2)';
            btn.onclick = openSiteSettings;
            logo.appendChild(btn);
            console.log('✅ Кнопка настроек добавлена');
        }
    }, 100);
}

// Инициализация
loadSiteOrderSettings();
loadSiteSeoSettings();
addSiteSettingsButton();

// Глобальные функции
window.openSiteSettings = openSiteSettings;
window.saveSeoSettingsFull = saveSeoSettingsFull;
window.saveOrderSettingsFull = saveOrderSettingsFull;
window.saveRobotsTxtFull = saveRobotsTxtFull;
window.saveSitemapSettingsFull = saveSitemapSettingsFull;
window.saveScriptsFull = saveScriptsFull;
window.downloadRobotsTxtFull = downloadRobotsTxtFull;
window.downloadSitemapFull = downloadSitemapFull;