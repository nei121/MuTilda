// ======================= КАТАЛОГ ТОВАРОВ (МНОГОБЛОЧНАЯ ВЕРСИЯ) =======================
// Каждый блок каталога имеет свой собственный список товаров
// Изображения хранятся в IndexedDB, метаданные – в localStorage

// -------------------- ГЛОБАЛЬНЫЕ CSS СТИЛИ ДЛЯ ЭФФЕКТОВ НАВЕДЕНИЯ --------------------
if (!document.querySelector('#catalog-global-styles')) {
    const style = document.createElement('style');
    style.id = 'catalog-global-styles';
    style.textContent = `
        .catalog-product-card {
            transition: transform 0.2s ease, box-shadow 0.2s ease !important;
        }
        .catalog-product-card:hover {
            transform: translateY(-5px) !important;
            box-shadow: var(--catalog-card-shadow-hover, 0 10px 30px rgba(0,0,0,0.15)) !important;
        }
        .catalog-prod-img div {
            pointer-events: none;
        }
    `;
    document.head.appendChild(style);
}

// -------------------- НАСТРОЙКИ БЛОКА КАТАЛОГА (глобальные) --------------------
let catalogBlockSettings = {
    blockBgColor: '#ffffff',
    blockBorderRadius: 24,
    blockPadding: '20px',
    blockShadow: '0 4px 15px rgba(0,0,0,0.05)',
    blockMargin: '20px 0',
    blockTitle: '🛍️ Каталог товаров',
    columns: 3,
    gap: 25,
    cardBgColor: '#ffffff',
    cardBorderRadius: 20,
    cardShadow: '0 4px 15px rgba(0,0,0,0.08)',
    cardShadowHover: '0 10px 30px rgba(0,0,0,0.15)',
    cardPadding: '16px',
    imageHeight: 200,
    imageFit: 'cover',
    titleColor: '#1e293b',
    titleFontSize: '1.1rem',
    descColor: '#64748b',
    descFontSize: '0.85rem',
    priceColor: '#667eea',
    priceFontSize: '1.2rem',
    btnText: 'Купить',
    btnBgColor: 'linear-gradient(135deg, #667eea, #764ba2)',
    btnTextColor: '#ffffff',
    btnBorderRadius: 30,
    btnPadding: '8px 16px'
};

function loadCatalogSettings() {
    const saved = localStorage.getItem('mutilda_catalog_settings');
    if (saved) catalogBlockSettings = JSON.parse(saved);
    document.documentElement.style.setProperty('--catalog-card-shadow-hover', catalogBlockSettings.cardShadowHover);
}

function saveCatalogSettings() { 
    localStorage.setItem('mutilda_catalog_settings', JSON.stringify(catalogBlockSettings));
    document.documentElement.style.setProperty('--catalog-card-shadow-hover', catalogBlockSettings.cardShadowHover);
}

function applyCatalogBlockStyles() {
    document.querySelectorAll('.catalog-main-block').forEach(block => {
        block.style.background = catalogBlockSettings.blockBgColor;
        block.style.borderRadius = catalogBlockSettings.blockBorderRadius + 'px';
        block.style.padding = catalogBlockSettings.blockPadding;
        block.style.boxShadow = catalogBlockSettings.blockShadow;
        block.style.margin = catalogBlockSettings.blockMargin;
    });
}

// -------------------- РАБОТА С ТОВАРАМИ КОНКРЕТНОГО БЛОКА --------------------
function loadCatalogProducts(blockId) {
    const saved = localStorage.getItem(`mutilda_catalog_products_${blockId}`);
    if (saved) return JSON.parse(saved);
    return [];
}

function saveCatalogProducts(blockId, products) {
    localStorage.setItem(`mutilda_catalog_products_${blockId}`, JSON.stringify(products));
}

// ========== INDEXEDDB ДЛЯ ИЗОБРАЖЕНИЙ ==========
let imageDB = null;
const DB_NAME = 'CatalogImagesDB';
const DB_VERSION = 1;
const STORE_NAME = 'images';

function initIndexedDB() {
    return new Promise((resolve, reject) => {
        if (imageDB) return resolve(imageDB);
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
        request.onsuccess = (e) => {
            imageDB = e.target.result;
            resolve(imageDB);
        };
        request.onerror = (e) => reject(e);
    });
}

async function saveImageToDB(dataUrl) {
    await initIndexedDB();
    const id = Date.now() + '_' + Math.random().toString(36).substr(2, 8);
    return new Promise((resolve, reject) => {
        const tx = imageDB.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put({ id: id, data: dataUrl });
        req.onsuccess = () => resolve(id);
        req.onerror = (e) => reject(e);
    });
}

async function getImageFromDB(id) {
    if (!id) return null;
    await initIndexedDB();
    return new Promise((resolve, reject) => {
        const tx = imageDB.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result ? req.result.data : null);
        req.onerror = (e) => reject(e);
    });
}

async function deleteImageFromDB(id) {
    if (!id) return;
    await initIndexedDB();
    return new Promise((resolve, reject) => {
        const tx = imageDB.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = (e) => reject(e);
    });
}

// -------------------- СЖАТИЕ ИЗОБРАЖЕНИЙ --------------------
function compressProductImage(file, maxWidth=400, maxHeight=300, quality=0.7) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = e => {
            const img = new Image();
            img.src = e.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width, height = img.height;
                if (width > height) {
                    if (width > maxWidth) { height = (height * maxWidth) / width; width = maxWidth; }
                } else {
                    if (height > maxHeight) { width = (width * maxHeight) / height; height = maxHeight; }
                }
                canvas.width = width; canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(dataUrl);
            };
            img.onerror = reject;
        };
        reader.onerror = reject;
    });
}

// -------------------- ЗАГРУЗКА ИЗОБРАЖЕНИЯ ДЛЯ ТОВАРА --------------------
async function uploadImageForCatalogProduct(blockId, productId) {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*';
    input.onchange = async e => {
        const file = e.target.files[0];
        if (!file || !file.type.startsWith('image/')) return alert('Выберите изображение');
        showToast('🔄 Сжатие...', 'info');
        try {
            const dataUrl = await compressProductImage(file);
            const imageId = await saveImageToDB(dataUrl);
            let products = loadCatalogProducts(blockId);
            const product = products.find(p => p.id === productId);
            if (product) {
                if (product.image && typeof product.image === 'string' && !product.image.startsWith('data:')) {
                    await deleteImageFromDB(product.image);
                }
                product.image = imageId;
                saveCatalogProducts(blockId, products);
                const imgContainer = document.querySelector(`#productsGridContainer_${blockId} .catalog-product-card[data-pid="${productId}"] .catalog-prod-img`);
                if (imgContainer) {
                    imgContainer.style.backgroundImage = `url('${dataUrl}')`;
                    imgContainer.style.backgroundSize = catalogBlockSettings.imageFit;
                    imgContainer.style.backgroundPosition = 'center';
                    imgContainer.style.backgroundColor = 'transparent';
                    imgContainer.classList.add('has-image');
                    showToast('✅ Изображение обновлено', 'success');
                } else {
                    renderCatalogBlockInContainer(blockId);
                    showToast('✅ Изображение обновлено (блок перерисован)', 'success');
                }
                saveCurrentPageBlocks();
                savePages();
            }
        } catch (err) {
            console.error(err);
            alert('Ошибка при обработке изображения');
        }
    };
    input.click();
}

// -------------------- РЕДАКТОР ТОВАРА --------------------
let editingContext = { blockId: null, productId: null };

async function openCatalogProductEditor(blockId, productId) {
    const products = loadCatalogProducts(blockId);
    const product = products.find(p => p.id === productId);
    if (!product) return;
    editingContext = { blockId, productId };
    const panel = document.getElementById('propertiesPanel');
    const content = document.getElementById('panelContent');
    if (!panel) return;
    panel.classList.add('open');
    let previewHtml = '<div style="height:80px;background:#334155;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#64748b;margin-bottom:10px">Нет изображения</div>';
    let imageDataUrl = null;
    if (product.image && typeof product.image === 'string' && !product.image.startsWith('data:')) {
        imageDataUrl = await getImageFromDB(product.image);
        if (imageDataUrl) previewHtml = `<img src="${imageDataUrl}" style="width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:10px" id="prodImagePreview">`;
    } else if (product.image && product.image.startsWith('data:')) {
        previewHtml = `<img src="${product.image}" style="width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:10px" id="prodImagePreview">`;
    }
    content.innerHTML = `
        <div style="margin-bottom:20px"><h3 style="color:#fff">✏️ Редактировать товар</h3></div>
        <div class="property-group"><label style="color:#fff">🏷️ Название</label><input type="text" id="prodTitle" value="${escapeHtml(product.title)}" style="width:100%;padding:8px;border-radius:8px;background:#334155;color:#fff"></div>
        <div class="property-group"><label style="color:#fff">📄 Описание</label><textarea id="prodDesc" rows="3" style="width:100%;padding:8px;border-radius:8px;background:#334155;color:#fff">${escapeHtml(product.description)}</textarea></div>
        <div class="property-group"><label style="color:#fff">💰 Цена (₽)</label><input type="number" id="prodPrice" value="${escapeHtml(product.price)}" style="width:100%;padding:8px;border-radius:8px;background:#334155;color:#fff"></div>
        <div class="property-group"><label style="color:#fff">🖼️ Изображение</label>
            ${previewHtml}
            <button class="tool-btn" onclick="uploadImageFromEditor()" style="width:100%;background:#3b82f6">📁 Загрузить</button>
            <input type="file" id="editorImageInput" accept="image/*" style="display:none" onchange="handleEditorImageUpload(this)">
        </div>
        <div style="display:flex;gap:10px;margin-top:20px"><button class="tool-btn" onclick="saveCatalogProductChanges()" style="flex:1;background:#10b981">💾 Сохранить</button><button class="tool-btn" onclick="closeProperties()" style="flex:1">Отмена</button></div>
    `;
    window._tempImageId = null;
    if (imageDataUrl && !document.getElementById('prodImagePreview')) {
        const group = document.querySelector('.property-group:last-of-type');
        const btn = group.querySelector('button');
        const img = document.createElement('img');
        img.id = 'prodImagePreview';
        img.src = imageDataUrl;
        img.style.cssText = 'width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:10px';
        group.insertBefore(img, btn);
    }
}

async function uploadImageFromEditor() {
    document.getElementById('editorImageInput').click();
}

async function handleEditorImageUpload(input) {
    const file = input.files[0];
    if (!file || !file.type.startsWith('image/')) return alert('Выберите изображение');
    showToast('🔄 Сжатие...', 'info');
    try {
        const dataUrl = await compressProductImage(file);
        const imageId = await saveImageToDB(dataUrl);
        window._tempImageId = imageId;
        let previewImg = document.getElementById('prodImagePreview');
        if (previewImg) {
            previewImg.src = dataUrl;
        } else {
            const group = document.querySelector('.property-group:last-of-type');
            const btn = group.querySelector('button');
            const img = document.createElement('img');
            img.id = 'prodImagePreview';
            img.src = dataUrl;
            img.style.cssText = 'width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:10px';
            group.insertBefore(img, btn);
        }
        showToast('✅ Изображение готово, сохраните изменения', 'success');
    } catch (err) {
        alert('Ошибка');
    }
}

async function saveCatalogProductChanges() {
    const { blockId, productId } = editingContext;
    if (!blockId || !productId) return;
    let products = loadCatalogProducts(blockId);
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const newTitle = document.getElementById('prodTitle')?.value;
    const newDesc = document.getElementById('prodDesc')?.value;
    const newPrice = document.getElementById('prodPrice')?.value;
    if (newTitle) product.title = newTitle;
    if (newDesc) product.description = newDesc;
    if (newPrice) product.price = newPrice;
    if (window._tempImageId) {
        if (product.image && typeof product.image === 'string' && !product.image.startsWith('data:')) {
            await deleteImageFromDB(product.image);
        }
        product.image = window._tempImageId;
        window._tempImageId = null;
    }
    saveCatalogProducts(blockId, products);
    renderCatalogBlockInContainer(blockId);
    saveCurrentPageBlocks();
    savePages();
    showToast('✅ Товар обновлён', 'success');
    closeProperties();
}

// -------------------- НАСТРОЙКИ БЛОКА (ПАНЕЛЬ) --------------------
function openCatalogSettingsEditor(blockId) {
    const panel = document.getElementById('propertiesPanel');
    const content = document.getElementById('panelContent');
    panel.classList.add('open');
    
    // Нормализация значений
    if (catalogBlockSettings.blockShadow === undefined || catalogBlockSettings.blockShadow === 'undefined') {
        catalogBlockSettings.blockShadow = '0 4px 15px rgba(0,0,0,0.05)';
    }
    if (catalogBlockSettings.blockMargin === undefined || catalogBlockSettings.blockMargin === 'undefined') {
        catalogBlockSettings.blockMargin = '20px 0';
    }
    if (catalogBlockSettings.columns === undefined) catalogBlockSettings.columns = 3;
    if (catalogBlockSettings.gap === undefined) catalogBlockSettings.gap = 25;
    if (catalogBlockSettings.cardPadding === undefined) catalogBlockSettings.cardPadding = '16px';
    if (catalogBlockSettings.btnPadding === undefined) catalogBlockSettings.btnPadding = '8px 16px';
    if (catalogBlockSettings.btnBorderRadius === undefined) catalogBlockSettings.btnBorderRadius = 30;
    if (catalogBlockSettings.cardShadow === undefined) catalogBlockSettings.cardShadow = '0 4px 15px rgba(0,0,0,0.08)';
    if (catalogBlockSettings.cardShadowHover === undefined) catalogBlockSettings.cardShadowHover = '0 10px 30px rgba(0,0,0,0.15)';
    if (catalogBlockSettings.titleFontSize === undefined) catalogBlockSettings.titleFontSize = '1.1rem';
    if (catalogBlockSettings.descFontSize === undefined) catalogBlockSettings.descFontSize = '0.85rem';
    if (catalogBlockSettings.priceFontSize === undefined) catalogBlockSettings.priceFontSize = '1.2rem';
    
    const sliderWithValue = (id, label, min, max, step, value, unit = '') => `
        <div class="property-group">
            <label style="color:#fff">${label}</label>
            <div style="display:flex; align-items:center; gap:10px;">
                <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" style="flex:1;">
                <span id="${id}Val" style="min-width:45px; color:#fff;">${value}${unit}</span>
            </div>
        </div>
    `;
    
    const remSlider = (id, label, value) => {
        const remValue = parseFloat(value);
        const initVal = isNaN(remValue) ? 1 : remValue;
        return `
            <div class="property-group">
                <label style="color:#fff">${label}</label>
                <div style="display:flex; align-items:center; gap:10px;">
                    <input type="range" id="${id}" min="0.5" max="3" step="0.05" value="${initVal}" style="flex:1;">
                    <span id="${id}Val" style="min-width:45px; color:#fff;">${initVal}rem</span>
                </div>
            </div>
        `;
    };
    
    content.innerHTML = `
        <div style="margin-bottom:20px"><h3 style="color:#fff">⚙️ Настройки каталога</h3></div>
        <div style="border-bottom:1px solid #334155; margin-bottom:15px; padding-bottom:10px;">
            <h4 style="color:#fff">📦 Оформление блока</h4>
            <div class="property-group"><label style="color:#fff">🎨 Цвет фона блока</label><input type="color" id="catBlockBgColor" value="${catalogBlockSettings.blockBgColor}"></div>
            ${sliderWithValue('catBlockRadius', '🔄 Скругление углов (px)', 0, 100, 1, catalogBlockSettings.blockBorderRadius, 'px')}
            ${sliderWithValue('catBlockPadding', '📏 Внутренние отступы (px)', 0, 100, 1, parseInt(catalogBlockSettings.blockPadding) || 20, 'px')}
            <div class="property-group"><label style="color:#fff">📦 Тень блока (CSS)</label><input type="text" id="catBlockShadow" value="${catalogBlockSettings.blockShadow}" style="width:100%"></div>
            <div class="property-group"><label style="color:#fff">📏 Внешний отступ (CSS)</label><input type="text" id="catBlockMargin" value="${catalogBlockSettings.blockMargin}" style="width:100%"></div>
        </div>
        <div style="border-bottom:1px solid #334155; margin-bottom:15px; padding-bottom:10px;">
            <h4 style="color:#fff">🎴 Сетка карточек</h4>
            <div class="property-group"><label style="color:#fff">📐 Колонок (1-4)</label><input type="range" id="catColumns" min="1" max="4" step="1" value="${catalogBlockSettings.columns}" style="width:calc(100% - 50px);"><span id="colVal" style="color:#fff;">${catalogBlockSettings.columns}</span></div>
            ${sliderWithValue('catGap', '📏 Отступ между карточками (px)', 0, 100, 5, catalogBlockSettings.gap, 'px')}
            <div class="property-group"><label style="color:#fff">🎨 Цвет фона карточки</label><input type="color" id="catCardBg" value="${catalogBlockSettings.cardBgColor}"></div>
            ${sliderWithValue('catCardRadius', '🔄 Закругление карточки (px)', 0, 100, 1, catalogBlockSettings.cardBorderRadius, 'px')}
            <div class="property-group"><label style="color:#fff">🎨 Тень карточки (CSS)</label><input type="text" id="catCardShadow" value="${catalogBlockSettings.cardShadow}" style="width:100%"></div>
            <div class="property-group"><label style="color:#fff">🎨 Тень при наведении (CSS)</label><input type="text" id="catCardShadowHover" value="${catalogBlockSettings.cardShadowHover}" style="width:100%"></div>
            <div class="property-group"><label style="color:#fff">📏 Внутренние отступы карточки (CSS)</label><input type="text" id="catCardPadding" value="${catalogBlockSettings.cardPadding}" style="width:100%"></div>
        </div>
        <div style="border-bottom:1px solid #334155; margin-bottom:15px; padding-bottom:10px;">
            <h4 style="color:#fff">🖼️ Изображения</h4>
            ${sliderWithValue('catImgHeight', '📏 Высота изображения (px)', 50, 500, 5, catalogBlockSettings.imageHeight, 'px')}
            <div class="property-group"><label style="color:#fff">🖼️ Режим изображения</label><select id="catImgFit"><option value="cover" ${catalogBlockSettings.imageFit==='cover'?'selected':''}>Cover (заполнить)</option><option value="contain" ${catalogBlockSettings.imageFit==='contain'?'selected':''}>Contain (вписать)</option></select></div>
        </div>
        <div style="border-bottom:1px solid #334155; margin-bottom:15px; padding-bottom:10px;">
            <h4 style="color:#fff">📝 Текст и кнопка</h4>
            <div class="property-group"><label style="color:#fff">📝 Заголовок блока</label><input type="text" id="catBlockTitle" value="${escapeHtml(catalogBlockSettings.blockTitle)}" style="width:100%"></div>
            <div class="property-group"><label style="color:#fff">🎨 Цвет названия товара</label><input type="color" id="catTitleColor" value="${catalogBlockSettings.titleColor}"></div>
            ${remSlider('catTitleFontSize', '📏 Размер названия', catalogBlockSettings.titleFontSize)}
            <div class="property-group"><label style="color:#fff">🎨 Цвет описания</label><input type="color" id="catDescColor" value="${catalogBlockSettings.descColor}"></div>
            ${remSlider('catDescFontSize', '📏 Размер описания', catalogBlockSettings.descFontSize)}
            <div class="property-group"><label style="color:#fff">💰 Цвет цены</label><input type="color" id="catPriceColor" value="${catalogBlockSettings.priceColor}"></div>
            ${remSlider('catPriceFontSize', '📏 Размер цены', catalogBlockSettings.priceFontSize)}
            <div class="property-group"><label style="color:#fff">🔘 Текст кнопки</label><input type="text" id="catBtnText" value="${catalogBlockSettings.btnText}"></div>
            <div class="property-group"><label style="color:#fff">🎨 Фон кнопки (gradient/hex)</label><input type="text" id="catBtnBg" value="${catalogBlockSettings.btnBgColor}" style="width:100%"></div>
            <div class="property-group"><label style="color:#fff">🎨 Цвет текста кнопки</label><input type="color" id="catBtnTextColor" value="${catalogBlockSettings.btnTextColor}"></div>
            ${sliderWithValue('catBtnRadius', '🔄 Закругление кнопки (px)', 0, 100, 1, catalogBlockSettings.btnBorderRadius, 'px')}
            <div class="property-group"><label style="color:#fff">📏 Отступы кнопки (CSS)</label><input type="text" id="catBtnPadding" value="${catalogBlockSettings.btnPadding}" style="width:100%"></div>
        </div>
        <button class="tool-btn" onclick="saveCatalogSettingsAndRerender()" style="width:100%;background:#10b981">💾 Сохранить настройки</button>
    `;
    
    // Обработчики слайдеров
    const sliders = ['catBlockRadius', 'catBlockPadding', 'catGap', 'catCardRadius', 'catImgHeight', 'catBtnRadius'];
    sliders.forEach(id => {
        const slider = document.getElementById(id);
        const span = document.getElementById(id + 'Val');
        if (slider && span) {
            slider.addEventListener('input', () => {
                span.innerText = slider.value + (id.includes('Radius') || id.includes('Padding') || id.includes('Gap') || id.includes('Height') ? 'px' : '');
            });
        }
    });
    
    const colSlider = document.getElementById('catColumns');
    const colSpan = document.getElementById('colVal');
    if (colSlider && colSpan) colSlider.addEventListener('input', () => { colSpan.innerText = colSlider.value; });
    
    const remSliders = ['catTitleFontSize', 'catDescFontSize', 'catPriceFontSize'];
    remSliders.forEach(id => {
        const slider = document.getElementById(id);
        const span = document.getElementById(id + 'Val');
        if (slider && span) slider.addEventListener('input', () => { span.innerText = slider.value + 'rem'; });
    });
}

function saveCatalogSettingsAndRerender() {
    catalogBlockSettings.blockBgColor = document.getElementById('catBlockBgColor')?.value || '#ffffff';
    catalogBlockSettings.blockBorderRadius = parseInt(document.getElementById('catBlockRadius')?.value) || 24;
    catalogBlockSettings.blockPadding = (document.getElementById('catBlockPadding')?.value || '20') + 'px';
    catalogBlockSettings.blockShadow = document.getElementById('catBlockShadow')?.value || '0 4px 15px rgba(0,0,0,0.05)';
    catalogBlockSettings.blockMargin = document.getElementById('catBlockMargin')?.value || '20px 0';
    
    catalogBlockSettings.columns = parseInt(document.getElementById('catColumns').value);
    catalogBlockSettings.gap = parseInt(document.getElementById('catGap').value);
    catalogBlockSettings.cardBgColor = document.getElementById('catCardBg')?.value;
    catalogBlockSettings.cardBorderRadius = parseInt(document.getElementById('catCardRadius').value);
    catalogBlockSettings.cardShadow = document.getElementById('catCardShadow')?.value || '0 4px 15px rgba(0,0,0,0.08)';
    catalogBlockSettings.cardShadowHover = document.getElementById('catCardShadowHover')?.value || '0 10px 30px rgba(0,0,0,0.15)';
    catalogBlockSettings.cardPadding = document.getElementById('catCardPadding')?.value || '16px';
    
    catalogBlockSettings.imageHeight = parseInt(document.getElementById('catImgHeight').value);
    catalogBlockSettings.imageFit = document.getElementById('catImgFit').value;
    
    catalogBlockSettings.blockTitle = document.getElementById('catBlockTitle')?.value || '🛍️ Каталог товаров';
    catalogBlockSettings.titleColor = document.getElementById('catTitleColor')?.value;
    const titleFontSizeVal = document.getElementById('catTitleFontSize')?.value;
    catalogBlockSettings.titleFontSize = titleFontSizeVal ? titleFontSizeVal + 'rem' : '1.1rem';
    
    catalogBlockSettings.descColor = document.getElementById('catDescColor')?.value;
    const descFontSizeVal = document.getElementById('catDescFontSize')?.value;
    catalogBlockSettings.descFontSize = descFontSizeVal ? descFontSizeVal + 'rem' : '0.85rem';
    
    catalogBlockSettings.priceColor = document.getElementById('catPriceColor')?.value;
    const priceFontSizeVal = document.getElementById('catPriceFontSize')?.value;
    catalogBlockSettings.priceFontSize = priceFontSizeVal ? priceFontSizeVal + 'rem' : '1.2rem';
    
    catalogBlockSettings.btnText = document.getElementById('catBtnText')?.value || 'Купить';
    catalogBlockSettings.btnBgColor = document.getElementById('catBtnBg')?.value || 'linear-gradient(135deg, #667eea, #764ba2)';
    catalogBlockSettings.btnTextColor = document.getElementById('catBtnTextColor')?.value || '#ffffff';
    catalogBlockSettings.btnBorderRadius = parseInt(document.getElementById('catBtnRadius')?.value) || 30;
    catalogBlockSettings.btnPadding = document.getElementById('catBtnPadding')?.value || '8px 16px';
    
    saveCatalogSettings();
    applyCatalogBlockStyles();
    
    document.querySelectorAll('.catalog-main-block').forEach(block => {
        const titleElem = block.querySelector('.catalog-block-title');
        if (titleElem && titleElem.innerText !== catalogBlockSettings.blockTitle) {
            titleElem.innerText = catalogBlockSettings.blockTitle;
        }
        renderCatalogBlockInContainer(block.id);
    });
    
    if (typeof refreshAllCatalogBlocks === 'function') refreshAllCatalogBlocks();
    saveCurrentPageBlocks();
    savePages();
    showToast('✅ Настройки сохранены', 'success');
    closeProperties();
}

// -------------------- ОТРИСОВКА СЕТКИ ТОВАРОВ В КОНТЕЙНЕРЕ БЛОКА --------------------
function renderCatalogBlockInContainer(blockId) {
    const container = document.getElementById(`productsGridContainer_${blockId}`);
    if (!container) {
        console.warn(`Контейнер productsGridContainer_${blockId} не найден`);
        return;
    }
    let products = loadCatalogProducts(blockId);
    if (!products.length) {
        container.innerHTML = `<div style="text-align:center;padding:40px;background:#f8fafc;border-radius:20px"><div style="font-size:3rem">🛒</div><p>Нет товаров. Нажмите «Добавить товар»</p></div>`;
        return;
    }
    const cols = Math.min(catalogBlockSettings.columns, 4);
    const gridStyle = `display:grid;grid-template-columns:repeat(${cols},1fr);gap:${catalogBlockSettings.gap}px;`;
    let html = `<div style="${gridStyle}">`;
    products.forEach(product => {
        const imgStyle = `background:linear-gradient(135deg,#667eea,#764ba2)`;
        html += `
            <div class="catalog-product-card" data-pid="${product.id}" data-image-id="${product.image || ''}" style="
                background:${catalogBlockSettings.cardBgColor};
                border-radius:${catalogBlockSettings.cardBorderRadius}px;
                box-shadow:${catalogBlockSettings.cardShadow};
                overflow:hidden;
                cursor:pointer;
                position:relative;
            ">
                <div class="catalog-prod-img" style="
                    height:${catalogBlockSettings.imageHeight}px;
                    ${imgStyle};
                    background-repeat:no-repeat;
                    cursor:pointer;
                    position:relative;
                ">
                    ${!window.isCatalogPreviewMode ? `<div style="position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,0.5);color:#fff;text-align:center;font-size:11px;padding:5px;opacity:0;transition:0.2s">📷 Заменить фото</div>` : ''}
                </div>
                <div style="padding:${catalogBlockSettings.cardPadding}">
                    <h3 class="catalog-product-title" contenteditable="true" style="margin:0 0 8px;color:${catalogBlockSettings.titleColor};font-size:${catalogBlockSettings.titleFontSize}">${escapeHtml(product.title)}</h3>
                    <p class="catalog-product-desc" contenteditable="true" style="margin:0 0 10px;color:${catalogBlockSettings.descColor};font-size:${catalogBlockSettings.descFontSize}">${escapeHtml(product.description)}</p>
                    <p class="catalog-product-price" contenteditable="true" style="margin:0 0 15px;color:${catalogBlockSettings.priceColor};font-weight:bold;font-size:${catalogBlockSettings.priceFontSize}">${escapeHtml(product.price)} ₽</p>
                    <button class="catalog-buy-btn" data-id="${product.id}" style="
                        background:${catalogBlockSettings.btnBgColor};
                        color:${catalogBlockSettings.btnTextColor};
                        border:none;
                        border-radius:${catalogBlockSettings.btnBorderRadius}px;
                        padding:${catalogBlockSettings.btnPadding};
                        cursor:pointer;
                        width:100%;
                        font-weight:500;
                    ">${escapeHtml(catalogBlockSettings.btnText)}</button>
                </div>
                ${!window.isCatalogPreviewMode ? `
                <div style="position:absolute;top:10px;right:10px;display:flex;gap:5px;z-index:2">
                    <button class="move-up-catalog" data-id="${product.id}" style="background:rgba(0,0,0,0.5);color:#fff;border:none;width:28px;height:28px;border-radius:50%;cursor:pointer">⬆️</button>
                    <button class="move-down-catalog" data-id="${product.id}" style="background:rgba(0,0,0,0.5);color:#fff;border:none;width:28px;height:28px;border-radius:50%;cursor:pointer">⬇️</button>
                    <button class="delete-catalog-product" data-id="${product.id}" style="background:rgba(239,68,68,0.8);color:#fff;border:none;width:28px;height:28px;border-radius:50%;cursor:pointer">🗑️</button>
                </div>
                ` : ''}
            </div>
        `;
    });
    html += `</div>`;
    container.innerHTML = html;

    document.documentElement.style.setProperty('--catalog-card-shadow-hover', catalogBlockSettings.cardShadowHover);

    // Асинхронно загружаем изображения из IndexedDB
    products.forEach(product => {
        if (product.image && typeof product.image === 'string' && !product.image.startsWith('data:')) {
            const imgDiv = container.querySelector(`.catalog-product-card[data-pid="${product.id}"] .catalog-prod-img`);
            if (imgDiv) {
                getImageFromDB(product.image).then(dataUrl => {
                    if (dataUrl && imgDiv) {
                        imgDiv.style.backgroundImage = `url('${dataUrl}')`;
                        imgDiv.style.backgroundSize = catalogBlockSettings.imageFit;
                        imgDiv.style.backgroundPosition = 'center';
                        imgDiv.style.backgroundColor = 'transparent';
                    }
                }).catch(err => console.warn('Ошибка загрузки изображения', err));
            }
        } else if (product.image && product.image.startsWith('data:')) {
            const imgDiv = container.querySelector(`.catalog-product-card[data-pid="${product.id}"] .catalog-prod-img`);
            if (imgDiv) {
                imgDiv.style.backgroundImage = `url('${product.image}')`;
                imgDiv.style.backgroundSize = catalogBlockSettings.imageFit;
                imgDiv.style.backgroundPosition = 'center';
                imgDiv.style.backgroundColor = 'transparent';
            }
        }
    });

    // Обработчики для редактирования текста
    container.querySelectorAll('.catalog-product-title, .catalog-product-desc, .catalog-product-price').forEach(el => {
        el.removeEventListener('blur', handleProductTextBlur);
        el.addEventListener('blur', handleProductTextBlur);
    });
    function handleProductTextBlur(e) {
        const card = e.target.closest('.catalog-product-card');
        if (!card) return;
        const productId = parseInt(card.dataset.pid);
        let products = loadCatalogProducts(blockId);
        const product = products.find(p => p.id === productId);
        if (!product) return;
        if (e.target.classList.contains('catalog-product-title')) product.title = e.target.innerText;
        else if (e.target.classList.contains('catalog-product-desc')) product.description = e.target.innerText;
        else if (e.target.classList.contains('catalog-product-price')) product.price = e.target.innerText.replace(' ₽', '');
        saveCatalogProducts(blockId, products);
        saveCurrentPageBlocks();
        savePages();
        showToast('✅ Текст обновлён', 'success');
    }

    if (!window.isCatalogPreviewMode) {
        container.querySelectorAll('.catalog-prod-img').forEach(img => {
            const card = img.closest('.catalog-product-card');
            const pid = parseInt(card.dataset.pid);
            img.onclick = e => { e.stopPropagation(); uploadImageForCatalogProduct(blockId, pid); };
            img.addEventListener('mouseenter', () => { const hint = img.querySelector('div'); if(hint) hint.style.opacity='1'; });
            img.addEventListener('mouseleave', () => { const hint = img.querySelector('div'); if(hint) hint.style.opacity='0'; });
        });
        container.querySelectorAll('.catalog-buy-btn').forEach(btn => {
            btn.onclick = e => {
                e.stopPropagation();
                const card = btn.closest('.catalog-product-card');
                const productTitle = card.querySelector('.catalog-product-title')?.innerText || '';
                const productPrice = card.querySelector('.catalog-product-price')?.innerText || '';
                if (typeof window.openOrderModal === 'function') {
                    window.openOrderModal(productTitle, productPrice);
                } else {
                    alert('Демо-покупка. Товар: ' + productTitle + '\nЦена: ' + productPrice);
                }
            };
        });
        container.querySelectorAll('.move-up-catalog').forEach(btn => {
            btn.onclick = e => { e.stopPropagation(); const idx = products.findIndex(p => p.id === parseInt(btn.dataset.id)); if(idx>0){ [products[idx-1], products[idx]] = [products[idx], products[idx-1]]; saveCatalogProducts(blockId, products); renderCatalogBlockInContainer(blockId); saveCurrentPageBlocks(); savePages(); } };
        });
        container.querySelectorAll('.move-down-catalog').forEach(btn => {
            btn.onclick = e => { e.stopPropagation(); const idx = products.findIndex(p => p.id === parseInt(btn.dataset.id)); if(idx<products.length-1){ [products[idx], products[idx+1]] = [products[idx+1], products[idx]]; saveCatalogProducts(blockId, products); renderCatalogBlockInContainer(blockId); saveCurrentPageBlocks(); savePages(); } };
        });
        container.querySelectorAll('.delete-catalog-product').forEach(btn => {
            btn.onclick = async e => {
                e.stopPropagation();
                if (confirm('Удалить товар?')) {
                    const product = products.find(p => p.id === parseInt(btn.dataset.id));
                    if (product && product.image && typeof product.image === 'string' && !product.image.startsWith('data:')) {
                        await deleteImageFromDB(product.image);
                    }
                    products = products.filter(p => p.id !== parseInt(btn.dataset.id));
                    saveCatalogProducts(blockId, products);
                    renderCatalogBlockInContainer(blockId);
                    saveCurrentPageBlocks();
                    savePages();
                    showToast('Товар удалён', 'info');
                }
            };
        });
    } else {
        container.querySelectorAll('.catalog-buy-btn').forEach(btn => {
            btn.onclick = e => { e.stopPropagation(); alert('Демо-покупка. Товар добавлен в корзину.'); };
        });
    }
}

// -------------------- ДОБАВЛЕНИЕ НОВОГО ТОВАРА В БЛОК --------------------
function addCatalogProduct(blockId) {
    let products = loadCatalogProducts(blockId);
    const newId = Date.now();
    products.push({ id: newId, title: 'Новый товар', description: 'Описание', price: '1000', image: null });
    saveCatalogProducts(blockId, products);
    renderCatalogBlockInContainer(blockId);
    saveCurrentPageBlocks();
    savePages();
    openCatalogProductEditor(blockId, newId);
    showToast('➕ Новый товар добавлен', 'success');
}

// -------------------- ВСТАВКА БЛОКА КАТАЛОГА НА СТРАНИЦУ --------------------
function insertCatalogBlock() {
    const contentContainer = document.getElementById('page-content-container');
    if (!contentContainer) return;
    const blockId = `catalog_block_${Date.now()}`;
    const blockHtml = `
        <div class="site-block catalog-main-block" id="${blockId}" style="margin:${catalogBlockSettings.blockMargin};padding:${catalogBlockSettings.blockPadding};background:${catalogBlockSettings.blockBgColor};border-radius:${catalogBlockSettings.blockBorderRadius}px;box-shadow:${catalogBlockSettings.blockShadow}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:10px">
                <h2 class="catalog-block-title" contenteditable="true" style="margin:0">${escapeHtml(catalogBlockSettings.blockTitle)}</h2>
                <div style="display:flex;gap:10px">
                    <button class="catalog-settings-btn" style="background:#3b82f6;color:#fff;border:none;padding:8px 18px;border-radius:30px;cursor:pointer">⚙️ Свойства блока</button>
                    <button class="add-catalog-product-btn" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:none;padding:8px 18px;border-radius:30px;cursor:pointer">➕ Добавить товар</button>
                </div>
            </div>
            <div id="productsGridContainer_${blockId}"></div>
            <div class="block-controls" style="position:absolute;top:-14px;right:12px;display:none;gap:6px;background:#fff;padding:5px 12px;border-radius:40px;z-index:10;box-shadow:0 4px 15px rgba(0,0,0,0.1);border:1px solid #e2e8f0;">
                <button class="move-up" onclick="moveBlockUp('${blockId}')" style="background:none;border:none;cursor:pointer">⬆️</button>
                <button class="move-down" onclick="moveBlockDown('${blockId}')" style="background:none;border:none;cursor:pointer">⬇️</button>
                <button class="delete" onclick="deleteBlock('${blockId}')" style="background:none;border:none;cursor:pointer">🗑️</button>
            </div>
        </div>
    `;
    contentContainer.insertAdjacentHTML('beforeend', blockHtml);
    const newBlock = document.getElementById(blockId);
    newBlock.querySelector('.catalog-settings-btn').onclick = (e) => {
        e.stopPropagation();
        openCatalogSettingsEditor(blockId);
    };
    newBlock.querySelector('.add-catalog-product-btn').onclick = (e) => {
        e.stopPropagation();
        addCatalogProduct(blockId);
    };
    const titleElem = newBlock.querySelector('.catalog-block-title');
    titleElem.addEventListener('blur', function() {
        const newTitle = this.innerText.trim();
        if (newTitle && newTitle !== catalogBlockSettings.blockTitle) {
            catalogBlockSettings.blockTitle = newTitle;
            saveCatalogSettings();
            showToast('✅ Название блока обновлено', 'success');
            saveCurrentPageBlocks();
            savePages();
        } else if (!newTitle) {
            this.innerText = catalogBlockSettings.blockTitle;
        }
    });
    titleElem.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.blur(); } });
    renderCatalogBlockInContainer(blockId);
    saveCurrentPageBlocks();
    savePages();
    showToast('✅ Блок каталога добавлен!', 'success');
}

// -------------------- ПЕРЕКЛЮЧЕНИЕ РЕЖИМОВ ДЛЯ ПРЕДПРОСМОТРА И ЭКСПОРТА --------------------
const originalPreviewSite = window.previewSite;
const originalExportToHtml = window.exportToHtml;

async function prepareCatalogForExport() {
    const blocks = document.querySelectorAll('.catalog-main-block');
    const originalDataMap = new Map();
    for (const block of blocks) {
        const blockId = block.id;
        let products = loadCatalogProducts(blockId);
        const originalProducts = JSON.parse(JSON.stringify(products));
        originalDataMap.set(blockId, originalProducts);
        for (const product of products) {
            if (product.image && typeof product.image === 'string' && !product.image.startsWith('data:')) {
                const dataUrl = await getImageFromDB(product.image);
                if (dataUrl) product.image = dataUrl;
            }
        }
        saveCatalogProducts(blockId, products);
    }
    return originalDataMap;
}

function restoreCatalogAfterExport(originalDataMap) {
    for (const [blockId, originalProducts] of originalDataMap.entries()) {
        saveCatalogProducts(blockId, originalProducts);
    }
    restoreCatalogBlocks();
}

function refreshAllCatalogBlocks() {
    document.querySelectorAll('.catalog-main-block').forEach(block => {
        renderCatalogBlockInContainer(block.id);
        const titleElem = block.querySelector('.catalog-block-title');
        if (titleElem) {
            if (window.isCatalogPreviewMode) titleElem.removeAttribute('contenteditable');
            else titleElem.setAttribute('contenteditable', 'true');
        }
        const controlsDiv = block.querySelector('div:first-child > div:last-child');
        if (controlsDiv) controlsDiv.style.display = window.isCatalogPreviewMode ? 'none' : 'flex';
        
        const settingsBtn = block.querySelector('.catalog-settings-btn');
        if (settingsBtn) settingsBtn.onclick = (e) => { e.stopPropagation(); openCatalogSettingsEditor(block.id); };
        const addBtn = block.querySelector('.add-catalog-product-btn');
        if (addBtn) addBtn.onclick = (e) => { e.stopPropagation(); addCatalogProduct(block.id); };
    });
    saveCurrentPageBlocks();
    savePages();
}

window.previewSite = async function() {
    window.isCatalogPreviewMode = true;
    refreshAllCatalogBlocks();
    const originalMap = await prepareCatalogForExport();
    if (originalPreviewSite) originalPreviewSite();
    restoreCatalogAfterExport(originalMap);
    window.isCatalogPreviewMode = false;
    refreshAllCatalogBlocks();
};

window.exportToHtml = async function() {
    window.isCatalogPreviewMode = true;
    refreshAllCatalogBlocks();
    const originalMap = await prepareCatalogForExport();
    if (originalExportToHtml) originalExportToHtml();
    restoreCatalogAfterExport(originalMap);
    window.isCatalogPreviewMode = false;
    refreshAllCatalogBlocks();
};

function restoreCatalogBlocks() {
    document.querySelectorAll('.catalog-main-block').forEach(block => {
        renderCatalogBlockInContainer(block.id);
        const titleElem = block.querySelector('.catalog-block-title');
        if (titleElem && titleElem.innerText !== catalogBlockSettings.blockTitle) {
            titleElem.innerText = catalogBlockSettings.blockTitle;
        }
    });
    refreshAllCatalogBlocks();
}

// -------------------- КНОПКА КАТАЛОГА НА ТУЛБАР --------------------
function addCatalogToolbarButton() {
    const checkInterval = setInterval(() => {
        const toolbar = document.querySelector('.toolbar-buttons');
        if (toolbar && !document.querySelector('.catalog-main-btn')) {
            clearInterval(checkInterval);
            const btn = document.createElement('button');
            btn.className = 'tool-btn catalog-main-btn';
            btn.innerHTML = '🛍️ Каталог товаров';
            btn.style.background = '#10b981';
            btn.onclick = () => { if (confirm('Добавить блок каталога на страницу?')) insertCatalogBlock(); };
            toolbar.appendChild(btn);
        }
    }, 100);
}

// -------------------- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ --------------------
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, m => m === '&' ? '&amp;' : (m === '<' ? '&lt;' : '&gt;'));
}

function showToast(msg, type='success') {
    let toast = document.querySelector('.catalog-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'catalog-toast';
        toast.style.cssText = `position:fixed;bottom:30px;left:50%;transform:translateX(-50%);background:${type==='success'?'#10b981':'#3b82f6'};color:#fff;padding:12px 24px;border-radius:40px;z-index:10001;animation:slideToast 0.3s ease;box-shadow:0 4px 20px rgba(0,0,0,0.2)`;
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.display = 'block';
    setTimeout(() => { toast.style.animation = 'slideToastOut 0.3s ease'; setTimeout(() => toast.style.display='none',300); }, 2000);
}

// ===== МОДАЛЬНОЕ ОКНО ЗАКАЗА (ОТПРАВКА ЧЕРЕЗ FORMSUBMIT) =====
(function() {
    // Функция отправки заказа через FormSubmit
    async function sendOrderViaFormSubmit(orderData) {
        let targetEmail = '';
        if (typeof orderSettings !== 'undefined' && orderSettings.email) {
            targetEmail = orderSettings.email;
        } else {
            const saved = localStorage.getItem('mutilda_order_settings');
            if (saved) {
                try {
                    const settings = JSON.parse(saved);
                    targetEmail = settings.email || '';
                } catch(e) {}
            }
        }
        if (!targetEmail) {
            alert('❌ Email для получения заказов не настроен. Пожалуйста, укажите его в "Настройки сайта → Заказы".');
            return false;
        }

        const formData = new FormData();
        formData.append('name', orderData.name);
        formData.append('phone', orderData.phone);
        formData.append('email', orderData.email || '');
        formData.append('product', orderData.product);
        formData.append('price', orderData.price);
        formData.append('comment', orderData.comment || '');
        formData.append('_subject', `🛍️ Новый заказ: ${orderData.product}`);
        formData.append('_captcha', 'false');  // отключаем капчу для простоты
        formData.append('_template', 'table');

        try {
            const response = await fetch(`https://formsubmit.co/ajax/${targetEmail}`, {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            if (result.success) {
                showToast('✅ Заказ отправлен! Мы свяжемся с вами.', 'success');
                return true;
            } else {
                console.error('FormSubmit error:', result);
                showToast('❌ Ошибка отправки. Попробуйте позже.', 'error');
                return false;
            }
        } catch (err) {
            console.error(err);
            showToast('❌ Ошибка соединения. Проверьте интернет.', 'error');
            return false;
        }
    }

    // Создаём модальное окно, если его ещё нет
    if (!document.getElementById('orderModal')) {
        const modalDiv = document.createElement('div');
        modalDiv.id = 'orderModal';
        modalDiv.style.cssText = 'display:none; position:fixed; z-index:100000; left:0; top:0; width:100%; height:100%; background:rgba(0,0,0,0.5);';
        modalDiv.innerHTML = `
            <div style="background:#fff; margin:10% auto; padding:25px; border-radius:16px; width:90%; max-width:450px;">
                <span style="float:right; font-size:28px; cursor:pointer; color:#aaa;" onclick="document.getElementById('orderModal').style.display='none'">&times;</span>
                <h3 style="margin-top:0;">📝 Оформление заказа</h3>
                <form id="orderFormSubmit">
                    <input type="text" id="orderName" placeholder="Ваше имя" required style="width:100%; padding:8px; margin:8px 0; border:1px solid #ddd; border-radius:8px;">
                    <input type="tel" id="orderPhone" placeholder="Телефон" required style="width:100%; padding:8px; margin:8px 0; border:1px solid #ddd; border-radius:8px;">
                    <input type="email" id="orderEmail" placeholder="Email (необязательно)" style="width:100%; padding:8px; margin:8px 0; border:1px solid #ddd; border-radius:8px;">
                    <textarea id="orderComment" placeholder="Комментарий к заказу" rows="3" style="width:100%; padding:8px; margin:8px 0; border:1px solid #ddd; border-radius:8px;"></textarea>
                    <input type="hidden" id="orderProductName">
                    <input type="hidden" id="orderProductPrice">
                    <button type="submit" style="background:linear-gradient(135deg,#667eea,#764ba2); color:#fff; border:none; padding:10px; border-radius:30px; cursor:pointer; width:100%; font-weight:bold;">Отправить заказ</button>
                </form>
            </div>
        `;
        document.body.appendChild(modalDiv);

        const form = document.getElementById('orderFormSubmit');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const orderData = {
                product: document.getElementById('orderProductName').value,
                price: document.getElementById('orderProductPrice').value,
                name: document.getElementById('orderName').value.trim(),
                phone: document.getElementById('orderPhone').value.trim(),
                email: document.getElementById('orderEmail').value.trim(),
                comment: document.getElementById('orderComment').value.trim()
            };
            if (!orderData.name || !orderData.phone) {
                showToast('Пожалуйста, заполните имя и телефон', 'error');
                return;
            }
            const success = await sendOrderViaFormSubmit(orderData);
            if (success) {
                document.getElementById('orderModal').style.display = 'none';
                form.reset();
            }
        });

        modalDiv.addEventListener('click', (e) => {
            if (e.target === modalDiv) modalDiv.style.display = 'none';
        });
    }

    window.openOrderModal = function(productTitle, productPrice) {
        document.getElementById('orderProductName').value = productTitle || '';
        document.getElementById('orderProductPrice').value = productPrice || '';
        document.getElementById('orderModal').style.display = 'block';
    };
})();

// Единый перехват кнопок "Купить"
setTimeout(function() {
    function bindAllBuyButtons() {
        document.querySelectorAll('.catalog-buy-btn').forEach(function(btn) {
            if (btn.hasAttribute('data-order-bound')) return;
            btn.setAttribute('data-order-bound', 'true');
            btn.onclick = function(e) {
                e.stopPropagation();
                e.preventDefault();
                const card = this.closest('.catalog-product-card');
                let title = 'Товар';
                let price = '';
                if (card) {
                    const titleEl = card.querySelector('.catalog-product-title');
                    const priceEl = card.querySelector('.catalog-product-price');
                    if (titleEl) title = titleEl.innerText;
                    if (priceEl) price = priceEl.innerText;
                }
                if (typeof window.openOrderModal === 'function') {
                    window.openOrderModal(title, price);
                } else {
                    showToast('Купить: ' + title + ' - ' + price, 'info');
                }
                return false;
            };
        });
    }
    bindAllBuyButtons();
    new MutationObserver(bindAllBuyButtons).observe(document.body, { childList: true, subtree: true });
}, 100);

// ===== НАСТРОЙКИ ЗАКАЗОВ =====
let orderSettings = { email: '' };

function loadOrderSettings() {
    const saved = localStorage.getItem('mutilda_order_settings');
    if (saved) orderSettings = JSON.parse(saved);
}

function saveOrderSettings() {
    localStorage.setItem('mutilda_order_settings', JSON.stringify(orderSettings));
}

function openOrderSettings() {
    const panel = document.getElementById('propertiesPanel');
    const content = document.getElementById('panelContent');
    panel.classList.add('open');
    content.innerHTML = `
        <div style="margin-bottom:20px"><h3 style="color:#fff">📧 Настройки заказов</h3></div>
        <div class="property-group"><label style="color:#fff">Email для получения заказов</label><input type="email" id="orderEmailSetting" value="${escapeHtml(orderSettings.email)}" style="width:100%"></div>
        <p style="color:#94a3b8; font-size:12px;">Заказы из формы будут отправляться на этот email. После первого заказа придёт письмо для подтверждения.</p>
        <button class="tool-btn" onclick="saveOrderSettingsAndClose()" style="width:100%; background:#10b981;">💾 Сохранить</button>
    `;
}

function saveOrderSettingsAndClose() {
    orderSettings.email = document.getElementById('orderEmailSetting')?.value || '';
    saveOrderSettings();
    showToast('✅ Настройки заказов сохранены', 'success');
    closeProperties();
}

function addOrderSettingsButton() {
    const toolbar = document.querySelector('.toolbar-buttons');
    if (toolbar && !document.querySelector('.order-settings-btn')) {
        const btn = document.createElement('button');
        btn.className = 'tool-btn order-settings-btn';
        btn.innerHTML = '📧 Заказы';
        btn.onclick = openOrderSettings;
        toolbar.appendChild(btn);
    }
}

// -------------------- ИНИЦИАЛИЗАЦИЯ --------------------
loadOrderSettings();
addOrderSettingsButton();
loadCatalogSettings();
addCatalogToolbarButton();
applyCatalogBlockStyles();
restoreCatalogBlocks();

// -------------------- ГЛОБАЛЬНЫЕ ФУНКЦИИ --------------------
window.insertCatalogBlock = insertCatalogBlock;
window.addCatalogProduct = addCatalogProduct;
window.openCatalogProductEditor = openCatalogProductEditor;
window.saveCatalogProductChanges = saveCatalogProductChanges;
window.uploadImageForCatalogProduct = uploadImageForCatalogProduct;
window.openCatalogSettingsEditor = openCatalogSettingsEditor;
window.saveCatalogSettingsAndRerender = saveCatalogSettingsAndRerender;
window.compressProductImage = compressProductImage;
window.refreshAllCatalogBlocks = refreshAllCatalogBlocks;
window.applyCatalogBlockStyles = applyCatalogBlockStyles;
window.restoreCatalogBlocks = restoreCatalogBlocks;