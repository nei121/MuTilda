let selectedBlock = null;
let blockIdCounter = 0;
let draggedBlock = null;

// ===== ЗАГРУЗКА СОХРАНЁННОГО САЙТА =====
function loadSite() {
    const saved = localStorage.getItem('mutilda_site');
    if (saved) {
        const canvas = document.getElementById('canvas');
        canvas.innerHTML = saved;
        document.getElementById('emptyMessage')?.remove();
        
        attachBlockEvents();
        if (typeof loadHeaderFooterSettings === 'function') loadHeaderFooterSettings();
        if (typeof loadPages === 'function') loadPages();

        // ВОССТАНАВЛИВАЕМ ПРОЗРАЧНОСТЬ ФОНА (RGBA)
        document.querySelectorAll('.site-block').forEach(block => {
            const savedOpacity = localStorage.getItem(`block_bg_opacity_${block.id}`);
            if (savedOpacity && savedOpacity !== '1') {
                // Получаем текущий цвет фона блока
                let r = 255, g = 255, b = 255; // белый по умолчанию
                
                // Пробуем получить цвет из style или computed
                let bgColor = block.style.backgroundColor;
                if (!bgColor || bgColor === '') {
                    bgColor = window.getComputedStyle(block).backgroundColor;
                }
                
                // Извлекаем RGB значения
                const match = bgColor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)/);
                if (match) {
                    r = match[1];
                    g = match[2];
                    b = match[3];
                }
                
                // Применяем цвет фона с прозрачностью
                block.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${savedOpacity})`;
            }
        });
    }
}
// Сохранение прозрачности фона блока
function saveBlockBgOpacity(blockId, opacity) {
    localStorage.setItem(`block_bg_opacity_${blockId}`, opacity);
}
// После загрузки canvas, применяем прозрачность
function applySavedOpacity() {
    document.querySelectorAll('.site-block').forEach(block => {
        const savedOpacity = localStorage.getItem(`block_opacity_${block.id}`);
        if (savedOpacity) {
            block.style.opacity = savedOpacity;
        }
    });
}
// ===== СОХРАНЕНИЕ САЙТА =====
function saveSite() {
    if (typeof saveCurrentPageBlocks === 'function') saveCurrentPageBlocks();
    if (typeof savePages === 'function') savePages();
    if (typeof saveHeaderFooterSettings === 'function') saveHeaderFooterSettings();
    const fullHtml = generateFullHtmlWithHeaderFooter();
    downloadFile('mutilda_site.html', fullHtml);
    alert('Сайт сохранён! Файл скачан.');
}

// ===== СКАЧИВАНИЕ ФАЙЛА =====
function downloadFile(filename, content) {
    const blob = new Blob([content], { type: 'text/html' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
}

// ===== ОЧИСТКА САЙТА =====
function clearSite() {
    if (confirm('Вы уверены? Все блоки будут удалены.')) {
        localStorage.removeItem('mutilda_site');
        localStorage.removeItem('mutilda_pages');
        localStorage.removeItem('mutilda_current_page');
        localStorage.removeItem('mutilda_header');
        localStorage.removeItem('mutilda_footer');
        localStorage.removeItem('mutilda_images');
        location.reload();
    }
}

// ===== ПРОСМОТР САЙТА =====
function previewSite() {
    if (typeof saveCurrentPageBlocks === 'function') saveCurrentPageBlocks();
    const fullHtml = generateFullHtmlWithHeaderFooter();
    const previewWindow = window.open();
    previewWindow.document.write(fullHtml);
    previewWindow.document.close();
}

// ===== ДОБАВЛЕНИЕ БЛОКА =====
function addBlock(type) {
    if (typeof addBlockToCurrentPage === 'function') addBlockToCurrentPage(type);
}

// ===== ПЕРЕМЕЩЕНИЕ БЛОКА ВВЕРХ =====
function moveBlockUp(blockId) {
    const block = document.getElementById(blockId);
    const prev = block.previousElementSibling;
    if (prev && prev.classList.contains('site-block')) {
        block.parentNode.insertBefore(block, prev);
        selectBlock(blockId);
        saveCurrentPageBlocks();
        savePages();
    }
}

// ===== ПЕРЕМЕЩЕНИЕ БЛОКА ВНИЗ =====
function moveBlockDown(blockId) {
    const block = document.getElementById(blockId);
    const next = block.nextElementSibling;
    if (next && next.classList.contains('site-block')) {
        block.parentNode.insertBefore(next, block);
        selectBlock(blockId);
        saveCurrentPageBlocks();
        savePages();
    }
}

// ===== УДАЛЕНИЕ БЛОКА =====
function deleteBlock(blockId) {
    if (confirm('Удалить блок?')) {
        const block = document.getElementById(blockId);
        block.remove();
        selectedBlock = null;
        closeProperties();
        const contentContainer = document.getElementById('page-content-container');
        if (contentContainer && contentContainer.children.length === 0) {
            contentContainer.innerHTML = '<div class="empty-message" id="emptyMessage"><span>➕</span><p>Добавьте первый блок с помощью панели инструментов</p></div>';
        }
        saveCurrentPageBlocks();
        savePages();
    }
}

// ===== ВЫБОР БЛОКА =====
function selectBlock(blockId) {
    document.querySelectorAll('.site-block').forEach(b => b.classList.remove('selected'));
    const block = document.getElementById(blockId);
    if (block) {
        block.classList.add('selected');
        selectedBlock = blockId;
        openProperties(block);
    }
}

// ===== ПРИМЕНЕНИЕ СТИЛЕЙ БЛОКА =====
function applyBlockStyles(block, blockWidth, blockAlign, blockHeight = null) {
    if (!block) return;
    block.style.float = 'none';
    block.style.margin = '';
    block.style.display = '';
    block.style.width = '';
    block.style.clear = '';
    
    if (blockHeight) block.style.height = blockHeight;
    
    if (blockWidth === 'auto' || blockWidth === '') {
        block.style.width = 'auto';
        block.style.display = 'inline-block';
    } else if (blockWidth.includes('%')) {
        block.style.width = blockWidth;
        block.style.display = 'block';
    } else if (blockWidth.includes('px')) {
        block.style.width = blockWidth;
        block.style.display = 'inline-block';
    } else if (!isNaN(blockWidth) && blockWidth !== '') {
        block.style.width = blockWidth + 'px';
        block.style.display = 'inline-block';
    } else {
        block.style.width = 'auto';
        block.style.display = 'inline-block';
    }
    
    if (blockAlign === 'left') {
        block.style.float = 'left';
        block.style.margin = '0 24px 20px 0';
        block.style.display = 'inline-block';
        block.style.clear = 'none';
    } else if (blockAlign === 'right') {
        block.style.float = 'right';
        block.style.margin = '0 0 20px 24px';
        block.style.display = 'inline-block';
        block.style.clear = 'none';
    } else {
        block.style.float = 'none';
        block.style.margin = '20px auto';
        block.style.display = 'block';
        block.style.width = block.style.width === 'auto' ? 'fit-content' : block.style.width;
        block.style.clear = 'both';
        block.style.textAlign = 'center';
    }
}

// ===== DRAG AND DROP =====
function initDragAndDrop() {
    const blocks = document.querySelectorAll('.site-block');
    blocks.forEach(block => {
        block.setAttribute('draggable', 'true');
        block.removeEventListener('dragstart', handleDragStart);
        block.removeEventListener('dragend', handleDragEnd);
        block.removeEventListener('dragover', handleDragOver);
        block.removeEventListener('dragenter', handleDragEnter);
        block.removeEventListener('dragleave', handleDragLeave);
        block.removeEventListener('drop', handleDrop);
        block.addEventListener('dragstart', handleDragStart);
        block.addEventListener('dragend', handleDragEnd);
        block.addEventListener('dragover', handleDragOver);
        block.addEventListener('dragenter', handleDragEnter);
        block.addEventListener('dragleave', handleDragLeave);
        block.addEventListener('drop', handleDrop);
    });
}

function handleDragStart(e) {
    draggedBlock = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.id);
    this.style.opacity = '0.5';
}

function handleDragEnd(e) {
    this.style.opacity = '';
    document.querySelectorAll('.site-block').forEach(block => {
        block.classList.remove('drag-over');
        block.style.borderTop = '';
        block.style.borderBottom = '';
    });
    draggedBlock = null;
}

function handleDragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }

function handleDragEnter(e) {
    e.preventDefault();
    if (this !== draggedBlock) {
        this.classList.add('drag-over');
        const rect = this.getBoundingClientRect();
        const mouseY = e.clientY;
        const midPoint = rect.top + rect.height / 2;
        if (mouseY < midPoint) {
            this.style.borderTop = '3px solid #667eea';
            this.style.borderBottom = '';
        } else {
            this.style.borderTop = '';
            this.style.borderBottom = '3px solid #667eea';
        }
    }
}

function handleDragLeave(e) {
    this.classList.remove('drag-over');
    this.style.borderTop = '';
    this.style.borderBottom = '';
}

function handleDrop(e) {
    e.preventDefault();
    this.classList.remove('drag-over');
    this.style.borderTop = '';
    this.style.borderBottom = '';
    if (draggedBlock && draggedBlock !== this) {
        const parent = this.parentNode;
        const rect = this.getBoundingClientRect();
        const mouseY = e.clientY;
        const midPoint = rect.top + rect.height / 2;
        if (mouseY < midPoint) parent.insertBefore(draggedBlock, this);
        else parent.insertBefore(draggedBlock, this.nextSibling);
        saveCurrentPageBlocks();
        savePages();
        initDragAndDrop();
        attachBlockEvents();
    }
}

// ===== ВСПОМОГАТЕЛЬНАЯ ФУНКЦИЯ ДЛЯ КОНВЕРТАЦИИ RGB В HEX =====
function rgbToHex(rgb) {
    if (!rgb) return '#667eea';
    if (rgb.startsWith('#')) return rgb;
    const match = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (!match) return '#667eea';
    const r = parseInt(match[1]);
    const g = parseInt(match[2]);
    const b = parseInt(match[3]);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ===== ОТКРЫТИЕ ПАНЕЛИ СВОЙСТВ (исправленная) =====
function openProperties(block) {
    const panel = document.getElementById('propertiesPanel');
    const content = document.getElementById('panelContent');
    if (!panel || !content) return;
    panel.classList.add('open');

    // ===== 1. ОПРЕДЕЛЕНИЕ ТИПА БЛОКА (сначала виджеты) =====
    let widgetType = null;
    if (block.classList.contains('widget-map')) widgetType = 'map';
    else if (block.classList.contains('widget-payment')) widgetType = 'payment';
    else if (block.classList.contains('widget-chat')) widgetType = 'chat';
    else if (block.classList.contains('widget-subscribe')) widgetType = 'subscribe';

    if (widgetType) {
        if (typeof openWidgetEditor === 'function') {
            openWidgetEditor(block, widgetType);
        } else {
            content.innerHTML = '<p style="color: #888; text-align: center;">Редактор виджетов временно недоступен</p>';
        }
        return;
    }

    // ===== 2. ОБЫЧНЫЕ БЛОКИ =====
    const blockType = block.querySelector('.block-text') ? 'text' :
                      block.querySelector('.block-heading') ? 'heading' :
                      block.querySelector('.block-image') ? 'image' :
                      block.querySelector('.block-button') ? 'button' :
                      block.querySelector('.block-html') ? 'html' :
                      block.querySelector('.block-feedback') ? 'feedback' : 'separator';

    // Вспомогательные функции (если не определены – заглушки)
    const safeEscape = (typeof escapeHtml === 'function') ? escapeHtml : (s) => s;
    const safeRgbToHex = (typeof rgbToHex === 'function') ? rgbToHex : (c) => c || '#ffffff';

    // Общие параметры блока
    const currentBlockWidth = block.style.width === 'auto' ? '100%' : (block.style.width || '100%');
    const currentBlockAlign = block.style.float === 'left' ? 'left' : (block.style.float === 'right' ? 'right' : 'center');
    const currentBgColor = safeRgbToHex(block.style.backgroundColor) || '#ffffff';
    const currentBorderRadius = block.style.borderRadius || '20px';
    const currentWidthNum = parseInt(currentBlockWidth) || 100;
    const currentBlockHeight = block.style.height === 'auto' || !block.style.height ? 'auto' : block.style.height;
    const currentHeightNum = parseInt(currentBlockHeight) || 200;
    const isHeightFixed = currentBlockHeight !== 'auto';

    // Шаблон общих настроек (оформление, размер, позиция)
    const commonSettingsHtml = `
        <div style="border-top:1px solid #334155; margin:15px 0; padding-top:10px;">
            <h4>🎨 Оформление блока</h4>
            <div class="property-group"><label>🎨 Цвет фона</label><input type="color" id="propBlockBgColor" value="${currentBgColor}"></div>
            <div class="property-group"><label>🔄 Закругление (px)</label><input type="number" id="propBlockRadius" value="${parseInt(currentBorderRadius)}" min="0" max="100" step="5"></div>
            <div class="property-group"><label>✨ Прозрачность блока</label>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <input type="range" id="propBlockOpacity" min="0" max="1" step="0.05" value="${block.style.opacity || '1'}" style="flex: 1;">
                    <span id="propBlockOpacityValue" style="min-width: 45px; color: #fff;">${block.style.opacity || '1'}</span>
                </div>
            </div>
        </div>
        <div style="border-top:1px solid #334155; margin:15px 0; padding-top:10px;">
            <h4>📦 Размер и позиция</h4>
            <div class="property-group"><label>📏 Ширина блока</label>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <input type="range" id="propBlockWidthSlider" min="10" max="100" value="${currentWidthNum}" step="5" style="flex: 1;">
                    <span id="propBlockWidthValue" style="min-width: 45px; color: #fff;">${currentWidthNum}%</span>
                </div>
            </div>
            <div class="property-group"><label>📐 Высота блока</label>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <select id="propBlockHeightType" style="flex: 1;">
                        <option value="auto" ${!isHeightFixed ? 'selected' : ''}>Авто (по содержимому)</option>
                        <option value="fixed" ${isHeightFixed ? 'selected' : ''}>Фиксированная</option>
                    </select>
                </div>
                <div id="propBlockHeightFixedGroup" style="display: ${isHeightFixed ? 'flex' : 'none'}; align-items: center; gap: 10px; margin-top: 8px;">
                    <input type="range" id="propBlockHeightSlider" min="50" max="500" value="${currentHeightNum}" step="10" style="flex: 1;">
                    <span id="propBlockHeightValue" style="min-width: 45px; color: #fff;">${currentHeightNum}px</span>
                </div>
            </div>
            <div class="property-group"><label>📍 Выравнивание</label>
                <select id="propBlockAlign">
                    <option value="left" ${currentBlockAlign === 'left' ? 'selected' : ''}>Слева (обтекание)</option>
                    <option value="center" ${currentBlockAlign === 'center' ? 'selected' : ''}>По центру</option>
                    <option value="right" ${currentBlockAlign === 'right' ? 'selected' : ''}>Справа (обтекание)</option>
                </select>
            </div>
        </div>
        <button class="tool-btn" onclick="updateBlockProps()" style="width:100%; margin-top:10px;">💾 Применить стили блока</button>
    `;

    // ===== ГЕНЕРАЦИЯ HTML ДЛЯ КАЖДОГО ТИПА =====
    if (blockType === 'text') {
        const textDiv = block.querySelector('.block-text');
        content.innerHTML = `
            <div class="property-group"><label>📝 Текст</label><textarea id="propText" rows="5">${safeEscape(textDiv.innerText)}</textarea></div>
            <div style="border-top:1px solid #334155; margin:15px 0; padding-top:10px;">
                <h4>🎨 Стилизация текста</h4>
                <div class="property-group"><label>🎨 Цвет текста</label><input type="color" id="propTextColor" value="${safeRgbToHex(textDiv.style.color) || '#cccccc'}"></div>
                <div class="property-group"><label>📏 Размер шрифта</label>
                    <select id="propTextSize">
                        <option value="0.8rem">Маленький</option>
                        <option value="1rem" selected>Обычный</option>
                        <option value="1.2rem">Средний</option>
                        <option value="1.5rem">Большой</option>
                        <option value="2rem">Очень большой</option>
                    </select>
                </div>
                <div class="property-group"><label>🔤 Шрифт</label>
                    <select id="propTextFont">
                        <option value="inherit">По умолчанию</option>
                        <option value="'Segoe UI', sans-serif">Segoe UI</option>
                        <option value="'Arial', sans-serif">Arial</option>
                        <option value="'Times New Roman', serif">Times New Roman</option>
                        <option value="'Courier New', monospace">Courier New</option>
                    </select>
                </div>
                <div class="property-group"><label>📍 Выравнивание</label>
                    <select id="propTextAlign">
                        <option value="left">Слева</option>
                        <option value="center">По центру</option>
                        <option value="right">Справа</option>
                    </select>
                </div>
            </div>
            <button class="tool-btn" onclick="updateTextProp()" style="width:100%; margin-top:10px; margin-bottom:15px;">💾 Применить текст</button>
            ${commonSettingsHtml}
        `;
    } 
    else if (blockType === 'heading') {
        const heading = block.querySelector('h2');
        content.innerHTML = `
            <div class="property-group"><label>📌 Заголовок</label><input type="text" id="propHeading" value="${safeEscape(heading?.innerText || '')}"></div>
            <div style="border-top:1px solid #334155; margin:15px 0; padding-top:10px;">
                <h4>🎨 Стилизация текста</h4>
                <div class="property-group"><label>🎨 Цвет заголовка</label><input type="color" id="propHeadingColor" value="${safeRgbToHex(heading?.style.color) || '#ffffff'}"></div>
                <div class="property-group"><label>📏 Размер заголовка</label>
                    <select id="propHeadingSize">
                        <option value="1rem">Маленький</option>
                        <option value="1.3rem">Средний</option>
                        <option value="1.8rem" selected>Обычный</option>
                        <option value="2.2rem">Большой</option>
                        <option value="2.8rem">Очень большой</option>
                    </select>
                </div>
                <div class="property-group"><label>🔤 Шрифт</label>
                    <select id="propHeadingFont">
                        <option value="inherit">По умолчанию</option>
                        <option value="'Segoe UI', sans-serif">Segoe UI</option>
                        <option value="'Arial', sans-serif">Arial</option>
                        <option value="'Times New Roman', serif">Times New Roman</option>
                    </select>
                </div>
                <div class="property-group"><label>📍 Выравнивание</label>
                    <select id="propHeadingAlign">
                        <option value="left">Слева</option>
                        <option value="center">По центру</option>
                        <option value="right">Справа</option>
                    </select>
                </div>
            </div>
            <button class="tool-btn" onclick="updateHeadingProp()" style="width:100%; margin-top:10px; margin-bottom:15px;">💾 Применить заголовок</button>
            ${commonSettingsHtml}
        `;
    }
    else if (blockType === 'image') {
        let img = block.querySelector('img');
        if (!img) {
            img = document.createElement('img');
            img.className = 'uploaded-image';
            img.src = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'400\' height=\'200\' viewBox=\'0 0 400 200\'%3E%3Crect width=\'400\' height=\'200\' fill=\'%23334155\'/%3E%3Ctext x=\'200\' y=\'100\' font-family=\'Arial\' font-size=\'16\' fill=\'%2394a3b8\' text-anchor=\'middle\'%3EВыберите изображение%3C/text%3E%3C/svg%3E';
            img.alt = 'Изображение';
            block.querySelector('.block-image').appendChild(img);
        }
        const currentImgWidth = img.style.width || '100%';
        const currentRadius = img.style.borderRadius || '8px';
        const currentAlt = img.alt || '';
        const isFromPC = img.src && img.src.startsWith('data:');
        content.innerHTML = `
            <div class="property-group"><label>📁 Источник</label>
                <select id="imageSourceSelect" style="width:100%; padding:8px; border-radius:8px; background:#0f172a; border:1px solid #334155; color:#fff;">
                    <option value="url" ${!isFromPC ? 'selected' : ''}>По URL</option>
                    <option value="pc" ${isFromPC ? 'selected' : ''}>Загрузить с ПК</option>
                </select>
            </div>
            <div id="urlGroup" style="${!isFromPC ? 'display:block' : 'display:none'}; margin-top:10px;">
                <div class="property-group"><label>🔗 URL изображения</label><input type="text" id="propImageUrl" value="${safeEscape(!isFromPC ? img.src : '')}" style="width:100%; padding:8px; border-radius:8px; background:#0f172a; border:1px solid #334155; color:#fff;"></div>
            </div>
            <div id="pcGroup" style="${isFromPC ? 'display:block' : 'display:none'}; margin-top:10px;">
                <div class="property-group"><label>📁 Выберите файл</label><input type="file" id="propImageFile" accept="image/*" style="width:100%; padding:8px; border-radius:8px; background:#0f172a; border:1px solid #334155; color:#fff;"></div>
            </div>
            <div class="property-group"><label>📝 Alt текст</label><input type="text" id="propImageAlt" value="${safeEscape(currentAlt)}" style="width:100%; padding:8px; border-radius:8px; background:#0f172a; border:1px solid #334155; color:#fff;"></div>
            <div class="property-group"><label>📏 Ширина изображения (%)</label>
                <div style="display:flex; align-items:center; gap:10px;">
                    <input type="range" id="propImageWidth" min="10" max="100" value="${parseInt(currentImgWidth)}" step="5" style="flex:1;">
                    <span style="min-width:45px;">${parseInt(currentImgWidth)}%</span>
                </div>
            </div>
            <div class="property-group"><label>🔄 Закругление (px)</label><input type="number" id="propImageRadius" value="${parseInt(currentRadius)}" min="0" max="50" style="width:100%; padding:8px; border-radius:8px; background:#0f172a; border:1px solid #334155; color:#fff;"></div>
            ${commonSettingsHtml}
        `;
        const select = document.getElementById('imageSourceSelect');
        if (select) select.onchange = () => {
            document.getElementById('urlGroup').style.display = select.value === 'url' ? 'block' : 'none';
            document.getElementById('pcGroup').style.display = select.value === 'pc' ? 'block' : 'none';
        };
        const fileInput = document.getElementById('propImageFile');
        if (fileInput) fileInput.onchange = (e) => {
            const file = e.target.files[0];
            if (!file || !file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = (ev) => { document.getElementById('propImageUrl').value = ev.target.result; updateImageProp(); };
            reader.readAsDataURL(file);
        };
    }
    else if (blockType === 'button') {
        const a = block.querySelector('a');
        content.innerHTML = `
            <div class="property-group"><label>🔘 Текст кнопки</label><input type="text" id="propButtonText" value="${safeEscape(a?.innerText || '')}"></div>
            <div class="property-group"><label>🔗 Ссылка</label><input type="text" id="propButtonLink" value="${safeEscape(a?.getAttribute('href') || '#')}"></div>
            <div class="property-group"><label>🎨 Цвет фона</label><input type="color" id="propButtonBg" value="${safeRgbToHex(a?.style.backgroundColor) || '#667eea'}"></div>
            <div class="property-group"><label>📏 Скругление (px)</label><input type="number" id="propButtonRadius" value="${parseInt(a?.style.borderRadius) || 40}" min="0" max="100"></div>
            <button class="tool-btn" onclick="updateButtonProp()" style="width:100%; margin-top:10px; margin-bottom:15px;">💾 Применить кнопку</button>
            ${commonSettingsHtml}
        `;
    }
    else if (blockType === 'html') {
        const htmlDiv = block.querySelector('.block-html');
        content.innerHTML = `
            <div class="property-group"><label>🔧 HTML код</label><textarea id="propHtml" rows="8" style="width:100%; padding:8px; border-radius:8px; background:#0f172a; border:1px solid #334155; color:#fff; font-family:monospace;">${safeEscape(htmlDiv?.innerHTML || '')}</textarea></div>
            ${commonSettingsHtml}
        `;
    }
    else if (blockType === 'feedback') {
        const feedbackBlock = block.querySelector('.block-feedback');
        const form = feedbackBlock?.querySelector('form');
        const titleElement = feedbackBlock?.querySelector('.feedback-title');
        const nameLabel = feedbackBlock?.querySelector('.feedback-name-label');
        const companyLabel = feedbackBlock?.querySelector('.feedback-company-label');
        const phoneLabel = feedbackBlock?.querySelector('.feedback-phone-label');
        const emailLabel = feedbackBlock?.querySelector('.feedback-email-label');
        const nameInput = form?.querySelector('.feedback-name');
        const companyInput = form?.querySelector('.feedback-company');
        const phoneInput = form?.querySelector('.feedback-phone');
        const emailInput = form?.querySelector('.feedback-email');
        const submitBtn = form?.querySelector('.feedback-submit');
        const currentTitle = titleElement?.innerText || '📝 Обратная связь';
        const currentNameLabel = nameLabel?.innerText || '👤 Имя';
        const currentCompanyLabel = companyLabel?.innerText || '🏢 Компания';
        const currentPhoneLabel = phoneLabel?.innerText || '📞 Телефон';
        const currentEmailLabel = emailLabel?.innerText || '📧 Email';
        const currentBtnText = submitBtn?.innerText || '📨 Отправить';
        const currentNamePlaceholder = nameInput?.placeholder || 'Введите ваше имя';
        const currentCompanyPlaceholder = companyInput?.placeholder || 'Введите название компании';
        const currentPhonePlaceholder = phoneInput?.placeholder || '+7 (___) ___-__-__';
        const currentEmailPlaceholder = emailInput?.placeholder || 'example@mail.ru';
        content.innerHTML = `
            <div class="property-group"><label>📌 Заголовок формы</label><input type="text" id="propFeedbackTitle" value="${safeEscape(currentTitle)}"></div>
            <div style="border-top:1px solid #334155; margin:15px 0; padding-top:10px;"><h4>📝 Текст меток</h4>
                <div class="property-group"><label>👤 Текст метки (Имя)</label><input type="text" id="propFeedbackNameLabel" value="${safeEscape(currentNameLabel)}"></div>
                <div class="property-group"><label>🏢 Текст метки (Компания)</label><input type="text" id="propFeedbackCompanyLabel" value="${safeEscape(currentCompanyLabel)}"></div>
                <div class="property-group"><label>📞 Текст метки (Телефон)</label><input type="text" id="propFeedbackPhoneLabel" value="${safeEscape(currentPhoneLabel)}"></div>
                <div class="property-group"><label>📧 Текст метки (Email)</label><input type="text" id="propFeedbackEmailLabel" value="${safeEscape(currentEmailLabel)}"></div>
            </div>
            <div style="border-top:1px solid #334155; margin:15px 0; padding-top:10px;"><h4>🔘 Кнопка</h4>
                <div class="property-group"><label>Текст кнопки</label><input type="text" id="propFeedbackBtnText" value="${safeEscape(currentBtnText)}"></div>
            </div>
            <div style="border-top:1px solid #334155; margin:15px 0; padding-top:10px;"><h4>📝 Placeholder'ы</h4>
                <div class="property-group"><label>👤 Placeholder (Имя)</label><input type="text" id="propFeedbackNamePlaceholder" value="${safeEscape(currentNamePlaceholder)}"></div>
                <div class="property-group"><label>🏢 Placeholder (Компания)</label><input type="text" id="propFeedbackCompanyPlaceholder" value="${safeEscape(currentCompanyPlaceholder)}"></div>
                <div class="property-group"><label>📞 Placeholder (Телефон)</label><input type="text" id="propFeedbackPhonePlaceholder" value="${safeEscape(currentPhonePlaceholder)}"></div>
                <div class="property-group"><label>📧 Placeholder (Email)</label><input type="text" id="propFeedbackEmailPlaceholder" value="${safeEscape(currentEmailPlaceholder)}"></div>
            </div>
            <button class="tool-btn" onclick="updateFeedbackProp()" style="width:100%; margin-top:10px; margin-bottom:15px;">✉️ Применить форму</button>
            ${commonSettingsHtml}
        `;
    }
    else if (blockType === 'separator') {
        const hr = block.querySelector('hr');
        const currentColor = hr?.style.backgroundColor || hr?.style.borderColor || '#667eea';
        const currentHeight = hr?.style.height || '2px';
        const currentWidth = hr?.style.width || '100%';
        const currentBorderRadius = hr?.style.borderRadius || '2px';
        const currentOpacity = hr?.style.opacity || '1';
        const currentGradient = hr?.style.background || 'none';
        const isGradient = currentGradient.includes('linear-gradient');
        content.innerHTML = `
            <div style="border-top:1px solid #334155; margin:15px 0; padding-top:10px;">
                <h4>🎨 Стилизация разделителя</h4>
                <div class="property-group"><label>🎨 Тип заливки</label>
                    <select id="sepFillType">
                        <option value="color" ${!isGradient ? 'selected' : ''}>Цвет</option>
                        <option value="gradient" ${isGradient ? 'selected' : ''}>Градиент</option>
                    </select>
                </div>
                <div id="sepColorGroup" style="${!isGradient ? 'display:block' : 'display:none'}">
                    <div class="property-group"><label>🎨 Цвет линии</label><input type="color" id="sepColor" value="${currentColor}"></div>
                </div>
                <div id="sepGradientGroup" style="${isGradient ? 'display:block' : 'display:none'}">
                    <div class="property-group"><label>🎨 Начальный цвет</label><input type="color" id="sepGradientStart" value="#667eea"></div>
                    <div class="property-group"><label>🎨 Конечный цвет</label><input type="color" id="sepGradientEnd" value="#764ba2"></div>
                    <div class="property-group"><label>📐 Угол (0-360)</label>
                        <input type="range" id="sepGradientAngle" min="0" max="360" value="90" step="5">
                        <span id="sepGradientAngleValue">90°</span>
                    </div>
                </div>
                <div class="property-group"><label>📏 Толщина (px)</label>
                    <input type="range" id="sepHeight" min="1" max="20" value="${parseInt(currentHeight)}" step="1">
                    <span id="sepHeightValue">${parseInt(currentHeight)}px</span>
                </div>
                <div class="property-group"><label>📐 Ширина (%)</label>
                    <input type="range" id="sepWidth" min="10" max="100" value="${parseInt(currentWidth)}" step="5">
                    <span id="sepWidthValue">${parseInt(currentWidth)}%</span>
                </div>
                <div class="property-group"><label>🔄 Закругление (px)</label>
                    <input type="range" id="sepBorderRadius" min="0" max="50" value="${parseInt(currentBorderRadius)}" step="2">
                    <span id="sepBorderRadiusValue">${parseInt(currentBorderRadius)}px</span>
                </div>
                <div class="property-group"><label>✨ Прозрачность линии</label>
                    <input type="range" id="sepOpacity" min="0" max="1" step="0.05" value="${parseFloat(currentOpacity)}">
                    <span id="sepOpacityValue">${parseFloat(currentOpacity)}</span>
                </div>
                <div class="property-group"><label>📏 Отступ сверху (px)</label>
                    <input type="range" id="sepMarginTop" min="0" max="100" value="20" step="5">
                    <span id="sepMarginTopValue">20px</span>
                </div>
                <div class="property-group"><label>📏 Отступ снизу (px)</label>
                    <input type="range" id="sepMarginBottom" min="0" max="100" value="20" step="5">
                    <span id="sepMarginBottomValue">20px</span>
                </div>
            </div>
            ${commonSettingsHtml}
            <button class="tool-btn" onclick="updateSeparatorProp()" style="width:100%; margin-top:15px;">💾 Применить разделитель</button>
        `;
    }
    else {
        content.innerHTML = '<p style="color: #888; text-align: center;">Редактирование этого блока пока не поддерживается</p>';
    }

    // ===== ОБРАБОТЧИКИ ДЛЯ ДИНАМИЧЕСКИХ ЭЛЕМЕНТОВ =====
    setTimeout(() => {
        // Ширина блока
        const widthSlider = document.getElementById('propBlockWidthSlider');
        const widthSpan = document.getElementById('propBlockWidthValue');
        if (widthSlider) widthSlider.oninput = () => { if (widthSpan) widthSpan.innerText = widthSlider.value + '%'; };

        // Высота блока
        const heightType = document.getElementById('propBlockHeightType');
        const heightFixedGroup = document.getElementById('propBlockHeightFixedGroup');
        const heightSlider = document.getElementById('propBlockHeightSlider');
        const heightSpan = document.getElementById('propBlockHeightValue');
        if (heightType) {
            heightType.onchange = () => {
                if (heightType.value === 'fixed') {
                    if (heightFixedGroup) heightFixedGroup.style.display = 'flex';
                } else {
                    if (heightFixedGroup) heightFixedGroup.style.display = 'none';
                    const blockEl = document.getElementById(selectedBlock);
                    if (blockEl) blockEl.style.height = 'auto';
                }
            };
        }
        if (heightSlider) heightSlider.oninput = () => { if (heightSpan) heightSpan.innerText = heightSlider.value + 'px'; };

        // Прозрачность блока
        const blockOpacitySlider = document.getElementById('propBlockOpacity');
        const blockOpacitySpan = document.getElementById('propBlockOpacityValue');
        if (blockOpacitySlider) {
            blockOpacitySlider.oninput = () => {
                const val = blockOpacitySlider.value;
                if (blockOpacitySpan) blockOpacitySpan.innerText = val;
                const blockEl = document.getElementById(selectedBlock);
                if (blockEl) {
                    let r = 255, g = 255, b = 255;
                    const currentBg = blockEl.style.backgroundColor;
                    if (currentBg && currentBg !== '') {
                        const match = currentBg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)/);
                        if (match) { r = match[1]; g = match[2]; b = match[3]; }
                    }
                    blockEl.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${val})`;
                    localStorage.setItem(`block_bg_opacity_${blockEl.id}`, val);
                }
            };
        }

        // Обработчики для разделителя
        const sepOpacitySlider = document.getElementById('sepOpacity');
        const sepOpacitySpan = document.getElementById('sepOpacityValue');
        if (sepOpacitySlider) sepOpacitySlider.oninput = () => { if (sepOpacitySpan) sepOpacitySpan.innerText = sepOpacitySlider.value; };
        const heightSepSlider = document.getElementById('sepHeight');
        const heightSepSpan = document.getElementById('sepHeightValue');
        if (heightSepSlider) heightSepSlider.oninput = () => { if (heightSepSpan) heightSepSpan.innerText = heightSepSlider.value + 'px'; };
        const widthSepSlider = document.getElementById('sepWidth');
        const widthSepSpan = document.getElementById('sepWidthValue');
        if (widthSepSlider) widthSepSlider.oninput = () => { if (widthSepSpan) widthSepSpan.innerText = widthSepSlider.value + '%'; };
        const radiusSepSlider = document.getElementById('sepBorderRadius');
        const radiusSepSpan = document.getElementById('sepBorderRadiusValue');
        if (radiusSepSlider) radiusSepSlider.oninput = () => { if (radiusSepSpan) radiusSepSpan.innerText = radiusSepSlider.value + 'px'; };
        const marginTopSlider = document.getElementById('sepMarginTop');
        const marginTopSpan = document.getElementById('sepMarginTopValue');
        if (marginTopSlider) marginTopSlider.oninput = () => { if (marginTopSpan) marginTopSpan.innerText = marginTopSlider.value + 'px'; };
        const marginBottomSlider = document.getElementById('sepMarginBottom');
        const marginBottomSpan = document.getElementById('sepMarginBottomValue');
        if (marginBottomSlider) marginBottomSlider.oninput = () => { if (marginBottomSpan) marginBottomSpan.innerText = marginBottomSlider.value + 'px'; };
        const angleSlider = document.getElementById('sepGradientAngle');
        const angleSpan = document.getElementById('sepGradientAngleValue');
        if (angleSlider) angleSlider.oninput = () => { if (angleSpan) angleSpan.innerText = angleSlider.value + '°'; };
        const fillType = document.getElementById('sepFillType');
        const colorGroup = document.getElementById('sepColorGroup');
        const gradientGroup = document.getElementById('sepGradientGroup');
        if (fillType) {
            fillType.onchange = () => {
                if (fillType.value === 'color') {
                    if (colorGroup) colorGroup.style.display = 'block';
                    if (gradientGroup) gradientGroup.style.display = 'none';
                } else {
                    if (colorGroup) colorGroup.style.display = 'none';
                    if (gradientGroup) gradientGroup.style.display = 'block';
                }
            };
        }
    }, 50);
}

// Открыть редактор виджета
// ===== РЕДАКТОР ВИДЖЕТОВ =====
function openWidgetEditor(block, type) {
    const panel = document.getElementById('propertiesPanel');
    const content = document.getElementById('panelContent');
    if (!panel || !content) return;
    panel.classList.add('open');

    if (type === 'map') {
        const iframe = block.querySelector('iframe');
        const addressDiv = block.querySelector('.widget-map > div:last-child');
        content.innerHTML = `
            <div><h3 style="color:#fff">🗺️ Настройки карты</h3></div>
            <div class="property-group"><label>📎 Ссылка на карту</label><input type="text" id="mapSrc" value="${escapeHtml(iframe?.src || '')}" style="width:100%"></div>
            <div class="property-group"><label>📍 Текст адреса</label><input type="text" id="mapAddress" value="${escapeHtml(addressDiv?.innerText.replace('📍 Адрес: ','') || '')}" style="width:100%"></div>
            <button class="tool-btn" onclick="updateWidget('${block.id}')">💾 Сохранить</button>
        `;
    } else if (type === 'payment') {
        const form = block.querySelector('form');
        const amountInput = form?.querySelector('input[name="amount"]');
        const button = block.querySelector('button');
        content.innerHTML = `
            <div><h3 style="color:#fff">💳 Настройки платежа</h3></div>
            <div class="property-group"><label>🔗 URL шлюза</label><input type="text" id="paymentAction" value="${escapeHtml(form?.action || '')}" style="width:100%"></div>
            <div class="property-group"><label>💰 Сумма</label><input type="number" id="paymentAmount" value="${escapeHtml(amountInput?.value || '1000')}" style="width:100%"></div>
            <div class="property-group"><label>🔘 Текст кнопки</label><input type="text" id="paymentBtnText" value="${escapeHtml(button?.innerText || 'Оплатить')}" style="width:100%"></div>
            <button class="tool-btn" onclick="updateWidget('${block.id}')">💾 Сохранить</button>
        `;
    } else if (type === 'chat') {
        const tg = block.querySelector('a[href*="t.me"]');
        const wa = block.querySelector('a[href*="wa.me"]');
        content.innerHTML = `
            <div><h3 style="color:#fff">💬 Настройки чата</h3></div>
            <div class="property-group"><label>📱 Telegram ссылка</label><input type="text" id="chatTelegramLink" value="${escapeHtml(tg?.href || '')}" style="width:100%"></div>
            <div class="property-group"><label>📱 Telegram текст</label><input type="text" id="chatTelegramText" value="${escapeHtml(tg?.innerText || 'Telegram')}" style="width:100%"></div>
            <div class="property-group"><label>💬 WhatsApp ссылка</label><input type="text" id="chatWhatsappLink" value="${escapeHtml(wa?.href || '')}" style="width:100%"></div>
            <div class="property-group"><label>💬 WhatsApp текст</label><input type="text" id="chatWhatsappText" value="${escapeHtml(wa?.innerText || 'WhatsApp')}" style="width:100%"></div>
            <button class="tool-btn" onclick="updateWidget('${block.id}')">💾 Сохранить</button>
        `;
    } else if (type === 'subscribe') {
        const input = block.querySelector('input[type="email"]');
        const button = block.querySelector('button');
        content.innerHTML = `
            <div><h3 style="color:#fff">📧 Настройки подписки</h3></div>
            <div class="property-group"><label>📝 Текст‑заполнитель</label><input type="text" id="subPlaceholder" value="${escapeHtml(input?.placeholder || 'Ваш email')}" style="width:100%"></div>
            <div class="property-group"><label>🔘 Текст кнопки</label><input type="text" id="subBtnText" value="${escapeHtml(button?.innerText || 'Подписаться')}" style="width:100%"></div>
            <button class="tool-btn" onclick="updateWidget('${block.id}')">💾 Сохранить</button>
        `;
    }
    window.currentWidgetBlock = block;
}

function updateWidget(blockId) {
    const block = document.getElementById(blockId);
    if (!block) return;
    if (block.classList.contains('widget-map')) {
        const iframe = block.querySelector('iframe');
        if (iframe) iframe.src = document.getElementById('mapSrc').value;
        const addressDiv = block.querySelector('.widget-map > div:last-child');
        if (addressDiv) addressDiv.innerText = '📍 Адрес: ' + document.getElementById('mapAddress').value;
    } else if (block.classList.contains('widget-payment')) {
        const form = block.querySelector('form');
        if (form) form.action = document.getElementById('paymentAction').value;
        const amountInput = form?.querySelector('input[name="amount"]');
        if (amountInput) amountInput.value = document.getElementById('paymentAmount').value;
        const button = block.querySelector('button');
        if (button) button.innerText = document.getElementById('paymentBtnText').value;
    } else if (block.classList.contains('widget-chat')) {
        const tg = block.querySelector('a[href*="t.me"]');
        if (tg) { tg.href = document.getElementById('chatTelegramLink').value; tg.innerText = document.getElementById('chatTelegramText').value; }
        const wa = block.querySelector('a[href*="wa.me"]');
        if (wa) { wa.href = document.getElementById('chatWhatsappLink').value; wa.innerText = document.getElementById('chatWhatsappText').value; }
    } else if (block.classList.contains('widget-subscribe')) {
        const input = block.querySelector('input[type="email"]');
        if (input) input.placeholder = document.getElementById('subPlaceholder').value;
        const button = block.querySelector('button');
        if (button) button.innerText = document.getElementById('subBtnText').value;
    }
    saveCurrentPageBlocks();
    savePages();
    if (typeof showToast === 'function') showToast('✅ Виджет обновлён', 'success');
    else alert('✅ Виджет обновлён');
    closeProperties();
}

function openWidgetSettings(block) {
    const panel = document.getElementById('propertiesPanel');
    const content = document.getElementById('panelContent');
    panel.classList.add('open');
    const iframe = block.querySelector('iframe');
    const currentSrc = iframe ? iframe.src : '';
    content.innerHTML = `
        <div class="property-group"><label>🌍 Ссылка на карту</label><input type="text" id="mapSrc" value="${currentSrc}" style="width:100%"></div>
        <button class="tool-btn" onclick="updateMapWidget('${block.id}')">Сохранить</button>
    `;
}
  
// Обновить виджет после редактирования
function updateWidget(blockId) {
    const block = document.getElementById(blockId);
    if (!block) return;

    if (block.classList.contains('widget-map')) {
        const iframe = block.querySelector('iframe');
        const addressDiv = block.querySelector('.widget-map > div:last-child');
        if (iframe) iframe.src = document.getElementById('mapSrc').value;
        if (addressDiv) addressDiv.innerText = '📍 Адрес: ' + document.getElementById('mapAddress').value;
    }
    else if (block.classList.contains('widget-payment')) {
        const form = block.querySelector('form');
        if (form) form.action = document.getElementById('paymentAction').value;
        const amountInput = form ? form.querySelector('input[name="amount"]') : null;
        if (amountInput) amountInput.value = document.getElementById('paymentAmount').value;
        const button = block.querySelector('button');
        if (button) button.innerText = document.getElementById('paymentBtnText').value;
    }
    else if (block.classList.contains('widget-chat')) {
        const telegramLink = block.querySelector('a[href*="t.me"]');
        const whatsappLink = block.querySelector('a[href*="wa.me"]');
        if (telegramLink) {
            telegramLink.href = document.getElementById('chatTelegramLink').value;
            telegramLink.innerText = document.getElementById('chatTelegramText').value;
        }
        if (whatsappLink) {
            whatsappLink.href = document.getElementById('chatWhatsappLink').value;
            whatsappLink.innerText = document.getElementById('chatWhatsappText').value;
        }
    }
    else if (block.classList.contains('widget-subscribe')) {
        const input = block.querySelector('input[type="email"]');
        const button = block.querySelector('button');
        if (input) input.placeholder = document.getElementById('subPlaceholder').value;
        if (button) button.innerText = document.getElementById('subBtnText').value;
    }

    saveCurrentPageBlocks();
    savePages();
    showToast('✅ Виджет обновлён', 'success');
    closeProperties();
}

function updateMapWidget(blockId) {
    const block = document.getElementById(blockId);
    const iframe = block.querySelector('iframe');
    if (iframe) {
        iframe.src = document.getElementById('mapSrc').value;
        saveCurrentPageBlocks();
        savePages();
    }
    closeProperties();
}
// ===== ОБНОВЛЕНИЕ РАЗДЕЛИТЕЛЯ =====
function updateSeparatorProp() {
    const block = document.getElementById(selectedBlock);
    if (!block) return;
    
    const hr = block.querySelector('hr');
    if (!hr) return;
    
    const fillType = document.getElementById('sepFillType')?.value;
    
    if (fillType === 'color') {
        const color = document.getElementById('sepColor')?.value;
        if (color) {
            hr.style.background = color;
            hr.style.backgroundColor = color;
        }
    } else {
        const gradientStart = document.getElementById('sepGradientStart')?.value || '#667eea';
        const gradientEnd = document.getElementById('sepGradientEnd')?.value || '#764ba2';
        const angle = document.getElementById('sepGradientAngle')?.value || 90;
        hr.style.background = `linear-gradient(${angle}deg, ${gradientStart}, ${gradientEnd})`;
        hr.style.backgroundColor = 'transparent';
    }
    
    const height = document.getElementById('sepHeight')?.value;
    if (height) hr.style.height = height + 'px';
    
    const width = document.getElementById('sepWidth')?.value;
    if (width) hr.style.width = width + '%';
    
    const radius = document.getElementById('sepBorderRadius')?.value;
    if (radius) hr.style.borderRadius = radius + 'px';
    
    const opacity = document.getElementById('sepOpacity')?.value;
    if (opacity) hr.style.opacity = opacity;
    
    const marginTop = document.getElementById('sepMarginTop')?.value;
    const marginBottom = document.getElementById('sepMarginBottom')?.value;
    if (marginTop || marginBottom) {
        hr.style.margin = `${marginTop || 20}px 0 ${marginBottom || 20}px 0`;
    }
    
    updateBlockProps();
    saveCurrentPageBlocks();
    savePages();
}

// ===== ОБНОВЛЕНИЕ СВОЙСТВ БЛОКА =====
 function updateBlockProps() {
    const block = document.getElementById(selectedBlock);
    if (!block) return;
    
    const radius = document.getElementById('propBlockRadius')?.value;
    let width = document.getElementById('propBlockWidthSlider')?.value;
    const align = document.getElementById('propBlockAlign')?.value;
    const heightType = document.getElementById('propBlockHeightType')?.value;
    let height = null;
    
    // Прозрачность фона
    const bgOpacity = document.getElementById('propBlockOpacity')?.value;
    
    // Цвет фона (может быть получен из другого поля)
    const bgColorInput = document.getElementById('propBlockBgColor');
    let r = 255, g = 255, b = 255;
    
    if (bgColorInput && bgColorInput.value) {
        const hex = bgColorInput.value;
        r = parseInt(hex.slice(1, 3), 16);
        g = parseInt(hex.slice(3, 5), 16);
        b = parseInt(hex.slice(5, 7), 16);
    }
    
    if (width) width = width + '%';
    if (heightType === 'fixed') {
        height = document.getElementById('propBlockHeightSlider')?.value;
        if (height) block.style.height = height + 'px';
    } else {
        block.style.height = 'auto';
    }
    
    // Применяем цвет фона с прозрачностью
    const finalOpacity = (bgOpacity !== undefined && bgOpacity !== null) ? bgOpacity : 1;
    block.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${finalOpacity})`;
    
    if (radius) block.style.borderRadius = radius + 'px';
    
    // Сохраняем прозрачность
    localStorage.setItem(`block_bg_opacity_${block.id}`, finalOpacity);
    
    applyBlockStyles(block, width, align, height ? height + 'px' : null);
    saveCurrentPageBlocks();
    savePages();
}

// ===== ОБНОВЛЕНИЕ ТЕКСТА =====
function updateTextProp() {
    const block = document.getElementById(selectedBlock);
    if (!block) return;
    const div = block.querySelector('.block-text');
    if (div) {
        div.innerText = document.getElementById('propText')?.value || div.innerText;
        if (document.getElementById('propTextColor')) div.style.color = document.getElementById('propTextColor').value;
        if (document.getElementById('propTextSize')) div.style.fontSize = document.getElementById('propTextSize').value;
        if (document.getElementById('propTextFont')) div.style.fontFamily = document.getElementById('propTextFont').value;
        if (document.getElementById('propTextAlign')) div.style.textAlign = document.getElementById('propTextAlign').value;
    }
    updateBlockProps();
}

// ===== ОБНОВЛЕНИЕ ЗАГОЛОВКА =====
function updateHeadingProp() {
    const block = document.getElementById(selectedBlock);
    if (!block) return;
    const h2 = block.querySelector('h2');
    if (!h2) return;
    
    const text = document.getElementById('propHeading')?.value;
    const color = document.getElementById('propHeadingColor')?.value;
    const size = document.getElementById('propHeadingSize')?.value;
    const font = document.getElementById('propHeadingFont')?.value;
    const align = document.getElementById('propHeadingAlign')?.value;
    const blockWidth = document.getElementById('propBlockWidthSlider')?.value;
    const blockAlign = document.getElementById('propBlockAlign')?.value;
    const blockBgColor = document.getElementById('propBlockBgColor')?.value;
    const blockRadius = document.getElementById('propBlockRadius')?.value;
    
    if (text && text.trim() !== '') h2.innerText = text;
    if (color && color.trim() !== '') h2.style.color = color;
    if (size && size.trim() !== '') h2.style.fontSize = size;
    if (font && font.trim() !== '') h2.style.fontFamily = font;
    if (align && align.trim() !== '') h2.style.textAlign = align;
    if (blockBgColor && blockBgColor.trim() !== '') block.style.backgroundColor = blockBgColor;
    if (blockRadius && !isNaN(blockRadius)) block.style.borderRadius = blockRadius + 'px';
    
    let width = blockWidth;
    if (width) width = width + '%';
    applyBlockStyles(block, width, blockAlign);
    
    saveCurrentPageBlocks();
    savePages();
}

// ===== ОБНОВЛЕНИЕ ИЗОБРАЖЕНИЯ =====
function updateImageProp() {
    const block = document.getElementById(selectedBlock);
    if (!block) return;
    const img = block.querySelector('.block-image img');
    if (!img) return;
    if (document.getElementById('propImageUrl')) img.src = document.getElementById('propImageUrl').value;
    if (document.getElementById('propImageAlt')) img.alt = document.getElementById('propImageAlt').value;
    if (document.getElementById('propImageWidth')) img.style.width = document.getElementById('propImageWidth').value + '%';
    if (document.getElementById('propImageRadius')) img.style.borderRadius = document.getElementById('propImageRadius').value + 'px';
    updateBlockProps();
}

// ===== ОБНОВЛЕНИЕ КНОПКИ =====
function updateButtonProp() {
    const block = document.getElementById(selectedBlock);
    if (!block) return;
    const a = block.querySelector('a');
    if (!a) return;
    
    const text = document.getElementById('propButtonText')?.value;
    const linkUrl = document.getElementById('propButtonLink')?.value;
    const bgColor = document.getElementById('propButtonBg')?.value;
    const radius = document.getElementById('propButtonRadius')?.value;
    const blockWidth = document.getElementById('propBlockWidthSlider')?.value;
    const blockAlign = document.getElementById('propBlockAlign')?.value;
    const blockBgColor = document.getElementById('propBlockBgColor')?.value;
    const blockRadius = document.getElementById('propBlockRadius')?.value;
    
    if (text && text.trim() !== '') a.innerText = text;
    if (linkUrl && linkUrl.trim() !== '') a.href = linkUrl;
    if (bgColor && bgColor.trim() !== '') { a.style.background = bgColor; a.style.backgroundImage = 'none'; }
    if (radius && !isNaN(radius)) a.style.borderRadius = radius + 'px';
    if (blockBgColor && blockBgColor.trim() !== '') block.style.backgroundColor = blockBgColor;
    if (blockRadius && !isNaN(blockRadius)) block.style.borderRadius = blockRadius + 'px';
    
    let width = blockWidth;
    if (width) width = width + '%';
    applyBlockStyles(block, width, blockAlign);
    
    saveCurrentPageBlocks();
    savePages();
}

// ===== ОБНОВЛЕНИЕ HTML =====
function updateHtmlProp() {
    const block = document.getElementById(selectedBlock);
    if (!block) return;
    const htmlDiv = block.querySelector('.block-html');
    if (htmlDiv && document.getElementById('propHtml')) htmlDiv.innerHTML = document.getElementById('propHtml').value;
    updateBlockProps();
}

// ===== ОБНОВЛЕНИЕ ОБРАТНОЙ СВЯЗИ =====
function updateFeedbackProp() {
    const block = document.getElementById(selectedBlock);
    if (!block) return;
    
    const feedbackBlock = block.querySelector('.block-feedback');
    if (!feedbackBlock) return;
    
    const form = feedbackBlock.querySelector('form');
    if (!form) return;
    
    const titleElement = feedbackBlock.querySelector('.feedback-title');
    const nameLabel = feedbackBlock.querySelector('.feedback-name-label');
    const companyLabel = feedbackBlock.querySelector('.feedback-company-label');
    const phoneLabel = feedbackBlock.querySelector('.feedback-phone-label');
    const emailLabel = feedbackBlock.querySelector('.feedback-email-label');
    
    const nameInput = form.querySelector('.feedback-name');
    const companyInput = form.querySelector('.feedback-company');
    const phoneInput = form.querySelector('.feedback-phone');
    const emailInput = form.querySelector('.feedback-email');
    const submitBtn = form.querySelector('.feedback-submit');
    
    const titleVal = document.getElementById('propFeedbackTitle')?.value;
    const nameLabelVal = document.getElementById('propFeedbackNameLabel')?.value;
    const companyLabelVal = document.getElementById('propFeedbackCompanyLabel')?.value;
    const phoneLabelVal = document.getElementById('propFeedbackPhoneLabel')?.value;
    const emailLabelVal = document.getElementById('propFeedbackEmailLabel')?.value;
    const btnText = document.getElementById('propFeedbackBtnText')?.value;
    const namePlaceholder = document.getElementById('propFeedbackNamePlaceholder')?.value;
    const companyPlaceholder = document.getElementById('propFeedbackCompanyPlaceholder')?.value;
    const phonePlaceholder = document.getElementById('propFeedbackPhonePlaceholder')?.value;
    const emailPlaceholder = document.getElementById('propFeedbackEmailPlaceholder')?.value;
    
    if (titleElement && titleVal && titleVal.trim() !== '') titleElement.innerText = titleVal;
    if (nameLabel && nameLabelVal && nameLabelVal.trim() !== '') nameLabel.innerText = nameLabelVal;
    if (companyLabel && companyLabelVal && companyLabelVal.trim() !== '') companyLabel.innerText = companyLabelVal;
    if (phoneLabel && phoneLabelVal && phoneLabelVal.trim() !== '') phoneLabel.innerText = phoneLabelVal;
    if (emailLabel && emailLabelVal && emailLabelVal.trim() !== '') emailLabel.innerText = emailLabelVal;
    if (submitBtn && btnText && btnText.trim() !== '') submitBtn.innerText = btnText;
    if (nameInput && namePlaceholder) nameInput.placeholder = namePlaceholder;
    if (companyInput && companyPlaceholder) companyInput.placeholder = companyPlaceholder;
    if (phoneInput && phonePlaceholder) phoneInput.placeholder = phonePlaceholder;
    if (emailInput && emailPlaceholder) emailInput.placeholder = emailPlaceholder;
    
    updateBlockProps();
    saveCurrentPageBlocks();
    savePages();
}

// ===== ЗАКРЫТИЕ ПАНЕЛИ =====
function closeProperties() {
    document.getElementById('propertiesPanel').classList.remove('open');
}

// ===== ПРИВЯЗКА СОБЫТИЙ =====
function attachBlockEvents() {
    document.querySelectorAll('.site-block').forEach(block => {
        block.addEventListener('click', (e) => {
            if (!e.target.closest('.block-controls')) selectBlock(block.id);
        });
        const editable = block.querySelector('[contenteditable="true"]');
        if (editable) {
            editable.addEventListener('blur', () => { saveCurrentPageBlocks(); savePages(); });
        }
    });
    initDragAndDrop();
    initFeedbackForms();
}

// ===== СОХРАНЕНИЕ ТЕКУЩИХ БЛОКОВ =====
function saveCurrentPageBlocks() {
    const contentContainer = document.getElementById('page-content-container');
    if (contentContainer && typeof savePages !== 'undefined') {
        const currentPage = pages.find(p => p.id === currentPageId);
        if (currentPage) {
            currentPage.blocks = contentContainer.innerHTML;
            savePages();
        }
    }
}

// ===== ИНИЦИАЛИЗАЦИЯ =====
document.addEventListener('DOMContentLoaded', () => { loadSite(); });

// ===== ФОРМА ОБРАТНОЙ СВЯЗИ =====
function initFeedbackForms() {
    document.querySelectorAll('.feedback-submit').forEach(btn => {
        btn.removeEventListener('click', handleFeedbackSubmit);
        btn.addEventListener('click', handleFeedbackSubmit);
    });
}

function handleFeedbackSubmit(e) {
    const c = e.target.closest('.block-feedback');
    const name = c.querySelector('.feedback-name')?.value;
    const email = c.querySelector('.feedback-email')?.value;
    const msg = c.querySelector('.feedback-message');
    if (!name || !email) { msg.innerHTML = '❌ Заполните имя и email'; msg.className = 'feedback-message error'; return; }
    msg.innerHTML = '✅ Отправлено!'; msg.className = 'feedback-message success';
    c.querySelectorAll('.feedback-name, .feedback-company, .feedback-phone, .feedback-email').forEach(i => i.value = '');
    setTimeout(() => msg.innerHTML = '', 3000);
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, m => m === '&' ? '&amp;' : (m === '<' ? '&lt;' : '&gt;'));
}

// ===== СОХРАНЕНИЕ ПРОЕКТА =====
// ===== СОХРАНЕНИЕ ПРОЕКТА =====
function saveProject() {
    if (typeof saveCurrentPageBlocks === 'function') saveCurrentPageBlocks();
    if (typeof savePages === 'function') savePages();
    if (typeof saveHeaderFooterSettings === 'function') saveHeaderFooterSettings();
    
    const canvas = document.getElementById('canvas');
    const canvasContent = canvas ? canvas.innerHTML : '';
    
    // Собираем все товары из всех блоков каталога
    let catalogProducts = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('mutilda_catalog_products_')) {
            const blockId = key.replace('mutilda_catalog_products_', '');
            catalogProducts[blockId] = JSON.parse(localStorage.getItem(key));
        }
    }
    
    // Собираем изображения из IndexedDB
    let images = {};
    if (window.imageDB) {
        // Асинхронный сбор изображений, но для простоты пока пропускаем
        // В реальном проекте нужно дождаться загрузки
    } else {
        const savedImages = localStorage.getItem('mutilda_images');
        if (savedImages) images = JSON.parse(savedImages);
    }
    
    const projectData = {
        version: '1.0',
        date: new Date().toISOString(),
        siteName: document.querySelector('.logo-text')?.innerText || 'MuTilda',
        pages: typeof window.pages !== 'undefined' ? window.pages : [],
        currentPageId: typeof window.currentPageId !== 'undefined' ? window.currentPageId : 'page_1',
        header: typeof window.headerConfig !== 'undefined' ? window.headerConfig : null,
        footer: typeof window.footerConfig !== 'undefined' ? window.footerConfig : null,
        pageConfig: typeof window.pageConfig !== 'undefined' ? window.pageConfig : null,
        catalogSettings: typeof window.catalogBlockSettings !== 'undefined' ? window.catalogBlockSettings : null,
        catalogProducts: catalogProducts,
        seoSettings: localStorage.getItem('mutilda_seo_settings') ? JSON.parse(localStorage.getItem('mutilda_seo_settings')) : null,
        orderSettings: localStorage.getItem('mutilda_order_settings') ? JSON.parse(localStorage.getItem('mutilda_order_settings')) : null,
        images: images,
        canvasContent: canvasContent
    };
    
    const jsonStr = JSON.stringify(projectData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `mutilda_project_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    alert('✅ Проект сохранён!');
}

// ===== ЭКСПОРТ В HTML =====
function exportToHtml() {
    if (typeof saveCurrentPageBlocks === 'function') saveCurrentPageBlocks();
    if (typeof savePages === 'function') savePages();
    if (typeof saveHeaderFooterSettings === 'function') saveHeaderFooterSettings();
    
    const fullHtml = generateFullHtmlWithHeaderFooter();
    const blob = new Blob([fullHtml], { type: 'text/html' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `mutilda_site_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.html`;
    link.click();
    URL.revokeObjectURL(url);
    alert('✅ HTML файл готов к скачиванию!');
}

// ===== ЗАГРУЗКА ПРОЕКТА =====
// ===== ЗАГРУЗКА ПРОЕКТА (БЕЗ ПЕРЕЗАГРУЗКИ) =====
function loadProject() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        if (!confirm('⚠️ Загрузка проекта заменит текущий сайт. Все несохранённые изменения будут потеряны. Продолжить?')) return;
        
        const reader = new FileReader();
        reader.onload = function(ev) {
            try {
                const projectData = JSON.parse(ev.target.result);
                if (!projectData.version) throw new Error('Неверный формат файла');
                
                // 1. Загружаем страницы
                if (projectData.pages) {
                    window.pages = projectData.pages;
                    localStorage.setItem('mutilda_pages', JSON.stringify(window.pages));
                    
                    const maxId = Math.max(...window.pages.map(p => parseInt(p.id.split('_')[1]) || 0), 0);
                    window.nextPageId = maxId + 1;
                }
                
                // 2. Загружаем текущую страницу
                if (projectData.currentPageId) {
                    window.currentPageId = projectData.currentPageId;
                    localStorage.setItem('mutilda_current_page', window.currentPageId);
                }
                
                // 3. Загружаем настройки шапки
                if (projectData.header) {
                    window.headerConfig = projectData.header;
                    localStorage.setItem('mutilda_header', JSON.stringify(window.headerConfig));
                }
                
                // 4. Загружаем настройки подвала
                if (projectData.footer) {
                    window.footerConfig = projectData.footer;
                    localStorage.setItem('mutilda_footer', JSON.stringify(window.footerConfig));
                }
                
                // 5. Загружаем настройки страницы
                if (projectData.pageConfig) {
                    window.pageConfig = projectData.pageConfig;
                    localStorage.setItem('mutilda_page_settings', JSON.stringify(window.pageConfig));
                    if (typeof applyPageSettings === 'function') applyPageSettings();
                }
                
                // 6. Загружаем настройки каталога товаров
                if (projectData.catalogSettings) {
                    if (typeof window.catalogBlockSettings !== 'undefined') {
                        window.catalogBlockSettings = projectData.catalogSettings;
                        localStorage.setItem('mutilda_catalog_settings', JSON.stringify(window.catalogBlockSettings));
                        if (typeof applyCatalogBlockStyles === 'function') applyCatalogBlockStyles();
                    }
                }
                
                // 7. Загружаем товары для каждого блока
                if (projectData.catalogProducts) {
                    for (const [blockId, products] of Object.entries(projectData.catalogProducts)) {
                        localStorage.setItem(`mutilda_catalog_products_${blockId}`, JSON.stringify(products));
                    }
                    // Обновляем отображение блоков каталога
                    if (typeof restoreCatalogBlocks === 'function') {
                        setTimeout(() => restoreCatalogBlocks(), 100);
                    }
                }
                
                // 8. Загружаем SEO настройки
                if (projectData.seoSettings) {
                    localStorage.setItem('mutilda_seo_settings', JSON.stringify(projectData.seoSettings));
                    if (typeof window.seoSettings !== 'undefined') window.seoSettings = projectData.seoSettings;
                }
                
                // 9. Загружаем настройки заказов
                if (projectData.orderSettings) {
                    localStorage.setItem('mutilda_order_settings', JSON.stringify(projectData.orderSettings));
                    if (typeof window.orderSettings !== 'undefined') window.orderSettings = projectData.orderSettings;
                }
                
                // 10. Загружаем содержимое canvas (блоки) - ОСНОВНОЕ
                if (projectData.canvasContent) {
                    localStorage.setItem('mutilda_site', projectData.canvasContent);
                    // Обновляем canvas без перезагрузки
                    const canvas = document.getElementById('canvas');
                    if (canvas) {
                        canvas.innerHTML = projectData.canvasContent;
                        document.getElementById('emptyMessage')?.remove();
                        // Перепривязываем события
                        if (typeof attachBlockEvents === 'function') attachBlockEvents();
                        if (typeof loadHeaderFooterSettings === 'function') loadHeaderFooterSettings();
                        if (typeof loadPages === 'function') loadPages();
                    }
                } else if (projectData.pages && projectData.pages.length > 0) {
                    const currentPage = projectData.pages.find(p => p.id === projectData.currentPageId);
                    if (currentPage && currentPage.blocks) {
                        localStorage.setItem('mutilda_site', currentPage.blocks);
                        const canvas = document.getElementById('canvas');
                        if (canvas) {
                            canvas.innerHTML = currentPage.blocks;
                            document.getElementById('emptyMessage')?.remove();
                            if (typeof attachBlockEvents === 'function') attachBlockEvents();
                            if (typeof loadHeaderFooterSettings === 'function') loadHeaderFooterSettings();
                            if (typeof loadPages === 'function') loadPages();
                        }
                    }
                }
                
                // 11. Восстанавливаем прозрачность блоков
                document.querySelectorAll('.site-block').forEach(block => {
                    const savedOpacity = localStorage.getItem(`block_bg_opacity_${block.id}`);
                    if (savedOpacity && savedOpacity !== '1') {
                        let r = 255, g = 255, b = 255;
                        let bgColor = block.style.backgroundColor;
                        if (!bgColor || bgColor === '') {
                            bgColor = window.getComputedStyle(block).backgroundColor;
                        }
                        const match = bgColor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)/);
                        if (match) {
                            r = match[1];
                            g = match[2];
                            b = match[3];
                        }
                        block.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${savedOpacity})`;
                    }
                });
                
                // 12. Обновляем SEO мета-теги в текущей странице (если функция есть)
                if (typeof generateMetaTags === 'function') {
                    const metaTags = generateMetaTags();
                    const head = document.querySelector('head');
                    // Удаляем старые мета-теги
                    document.querySelectorAll('meta[name="description"], meta[name="keywords"], meta[name="author"], meta[property^="og:"], meta[name^="twitter:"]').forEach(el => el.remove());
                    // Добавляем новые
                    if (head) head.insertAdjacentHTML('afterbegin', metaTags);
                }
                
                alert('✅ Проект успешно загружен! Все данные применены без перезагрузки.');
                
            } catch (error) {
                console.error(error);
                alert('❌ Ошибка при загрузке файла: ' + error.message);
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function generateFullHtmlWithHeaderFooter() {
    if (typeof saveCurrentPageBlocks === 'function') saveCurrentPageBlocks();
    
    const header = typeof headerConfig !== 'undefined' ? headerConfig : {
        enabled: true, logo: '', siteName: 'MuTilda',
        menu: ['Главная', 'О нас', 'Услуги', 'Контакты'],
        bgColor: '#1e2a4a', textColor: '#ffffff', fixed: false
    };
    
    const footer = typeof footerConfig !== 'undefined' ? footerConfig : {
        enabled: true, text: '© 2025 MuTilda. Все права защищены.',
        bgColor: '#1e2a4a', textColor: '#ffffff', showSocial: true,
        socialLinks: { telegram: '#', vk: '#', youtube: '#' }
    };
    
    const page = typeof pageConfig !== 'undefined' ? pageConfig : {
        bgType: 'color', bgColor: '#ffffff', gradientStart: '#667eea', gradientEnd: '#764ba2',
        gradientAngle: 135, bgImage: '', bgRepeat: 'no-repeat', bgSize: 'cover',
        bgPosition: 'center', borderRadius: '0px', padding: '40px', opacity: 1
    };
    
    const pagesList = typeof pages !== 'undefined' ? pages : [{ id: 'page_1', name: 'Главная', blocks: '' }];
    const currentPageIdGlobal = typeof currentPageId !== 'undefined' ? currentPageId : 'page_1';
    
    let pageBgStyle = '';
    if (page.bgType === 'color') pageBgStyle = `background: ${page.bgColor};`;
    else if (page.bgType === 'gradient') pageBgStyle = `background: linear-gradient(${page.gradientAngle}deg, ${page.gradientStart}, ${page.gradientEnd});`;
    else if (page.bgType === 'image' && page.bgImage) pageBgStyle = `background-image: url('${page.bgImage}'); background-repeat: ${page.bgRepeat}; background-size: ${page.bgSize}; background-position: ${page.bgPosition};`;
    
    let headerHtml = '';
    if (header.enabled) {
        let logoHtml = '';
        if (header.logo && header.logo.trim() !== '') logoHtml = `<span class="logo-icon">${escapeHtml(header.logo)}</span>`;
        let menuHtml = '';
        for (const p of pagesList) menuHtml += `<a href="#" onclick="showPage('${p.id}'); return false;" class="${p.id === currentPageIdGlobal ? 'active-page' : ''}">${escapeHtml(p.name)}</a>`;
        headerHtml = `<div class="site-header" style="background: ${header.bgColor}; color: ${header.textColor}; ${header.fixed ? 'position: sticky; top: 0; z-index: 100;' : ''}"><div class="site-header-logo">${logoHtml}<span class="logo-name">${escapeHtml(header.siteName)}</span></div><nav class="site-header-nav">${menuHtml}</nav></div>`;
    }
    
    let footerHtml = '';
    if (footer.enabled) {
        let socialHtml = '';
        if (footer.showSocial) socialHtml = `<div class="site-footer-social"><a href="${footer.socialLinks.telegram}">📱 Telegram</a><a href="${footer.socialLinks.vk}">📘 VK</a><a href="${footer.socialLinks.youtube}">▶️ YouTube</a></div>`;
        footerHtml = `<div class="site-footer" style="background: ${footer.bgColor}; color: ${footer.textColor}; margin-top: auto;"><div class="site-footer-text">${escapeHtml(footer.text)}</div>${socialHtml}</div>`;
    }
    
    function cleanBlockContent(html) {
        if (!html) return '<div class="empty-message" style="text-align:center; padding:40px; color:#aaa;">📄 Страница пуста</div>';
        const temp = document.createElement('div');
        temp.innerHTML = html;
        temp.querySelectorAll('.block-controls').forEach(el => el.remove());
        temp.querySelectorAll('[contenteditable="true"]').forEach(el => el.removeAttribute('contenteditable'));
        temp.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
        temp.querySelectorAll('.image-uploader').forEach(uploader => {
            const img = uploader.querySelector('.uploaded-image');
            const controls = uploader.querySelector('.image-controls');
            if (controls) controls.remove();
            if (img) {
                const newDiv = document.createElement('div');
                newDiv.className = 'block-image';
                newDiv.style.textAlign = img.style.textAlign || 'center';
                newDiv.appendChild(img.cloneNode(true));
                uploader.parentElement.replaceWith(newDiv);
            }
        });
        temp.querySelectorAll('.site-block').forEach(block => {
            if (block.style.opacity) {
                const oldOpacity = block.style.opacity;
                let bgColor = block.style.backgroundColor;
                if (bgColor && bgColor !== '') {
                    let r = 255, g = 255, b = 255;
                    const match = bgColor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)/);
                    if (match) {
                        r = match[1];
                        g = match[2];
                        b = match[3];
                    }
                    block.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${oldOpacity})`;
                }
                block.style.opacity = '';
            }
        });
        return temp.innerHTML;
    }
    
    let pagesHtml = '';
    for (const p of pagesList) pagesHtml += `<div class="page-content" id="page-${p.id}" style="display: ${p.id === currentPageIdGlobal ? 'block' : 'none'};">${cleanBlockContent(p.blocks)}</div>`;
    
    return `<!DOCTYPE html>
<html lang="ru">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(header.siteName)} - Сайт на MuTilda</title>
<style>
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Segoe UI',Arial,sans-serif;background:#f5f5f5;display:flex;flex-direction:column;min-height:100vh;}
.page-container{max-width:1000px;margin:0 auto;flex:1;width:100%;box-shadow:0 4px 20px rgba(0,0,0,0.05);border-radius:${page.borderRadius};padding:${page.padding};opacity:${page.opacity};${pageBgStyle}}
.site-header{width:100%;display:flex;justify-content:space-between;align-items:center;padding:15px 30px;flex-wrap:wrap;gap:15px;background:${header.bgColor};color:${header.textColor};${header.fixed ? 'position:sticky;top:0;z-index:100;' : ''}}
.site-footer{width:100%;text-align:center;padding:20px;margin-top:auto;background:${footer.bgColor};color:${footer.textColor};}
.site-header-logo{display:flex;align-items:center;gap:10px;font-size:1.3rem;font-weight:bold;}
.site-header-logo .logo-icon{font-size:1.8rem;}
.site-header-nav{display:flex;gap:20px;flex-wrap:wrap;}
.site-header-nav a{color:inherit;text-decoration:none;opacity:0.8;cursor:pointer;padding:5px 10px;border-radius:20px;}
.site-header-nav a:hover{opacity:1;text-decoration:underline;}
.site-header-nav a.active-page{opacity:1;text-decoration:underline;font-weight:bold;background:rgba(255,255,255,0.15);}
.site-footer-text{margin-bottom:15px;}
.site-footer-social{display:flex;justify-content:center;gap:20px;flex-wrap:wrap;}
.site-footer-social a{color:inherit;text-decoration:none;opacity:0.7;}
.site-footer-social a:hover{opacity:1;text-decoration:underline;}
.site-block{margin:20px 0;padding:20px;border:2px solid transparent;border-radius:20px;background:#fff;display:inline-block;width:auto;min-width:60px;vertical-align:top;}
.site-block.center-align{display:block!important;text-align:center;margin:25px auto!important;width:fit-content;clear:both;}
.site-block.left-align{float:left;margin:5px 24px 20px 0!important;}
.site-block.right-align{float:right;margin:5px 0 20px 24px!important;}
.page-container::after{content:"";display:table;clear:both;}
.block-text{font-size:1rem;line-height:1.6;color:#333;}
.block-heading h2{font-size:1.8rem;color:#1e2a4a;margin:0;font-weight:700;}
.block-image{margin:15px 0;}
.block-image img{max-width:100%;height:auto;border-radius:12px;}
.block-button{text-align:center;margin:15px 0;}
.block-button a{display:inline-block;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;padding:12px 32px;text-decoration:none;border-radius:40px;font-weight:600;cursor:pointer;border:none;}
.block-button a:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(102,126,234,0.35);}
.block-separator hr{margin:20px 0;border:none;height:2px;background:linear-gradient(90deg,#667eea,#764ba2,#667eea);}
.block-html{background:#f5f5f5;padding:15px;border-radius:12px;font-family:monospace;overflow-x:auto;}
.block-feedback{background:#fff;border-radius:20px;padding:20px;}
.block-feedback input,.block-feedback textarea{width:100%;padding:12px;border:1px solid #ddd;border-radius:8px;margin-bottom:15px;}
.block-feedback button{background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;border:none;padding:12px 24px;border-radius:40px;cursor:pointer;width:100%;}
.block-feedback .form-field{text-align:left!important}
.block-feedback label{text-align:left!important;display:block!important;margin-bottom:5px!important}
.empty-message{text-align:center;padding:40px;color:#aaa;}

/* Стили для карточек каталога (эффект при наведении) */
.catalog-product-card {
    transition: transform 0.2s ease, box-shadow 0.2s ease !important;
}
.catalog-product-card:hover {
    transform: translateY(-5px) !important;
    box-shadow: 0 10px 30px rgba(0,0,0,0.15) !important;
}

/* Эффекты для виджетов */
.widget-map, .widget-payment, .widget-chat, .widget-subscribe {
    transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.widget-map:hover, .widget-payment:hover, .widget-chat:hover, .widget-subscribe:hover {
    transform: translateY(-5px);
    box-shadow: 0 10px 30px rgba(0,0,0,0.15);
}
.widget-payment button:hover,
.widget-subscribe button:hover,
.widget-chat a:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    transition: all 0.2s;
}

@media (max-width:768px){.page-container{padding:20px;margin:10px;}.site-header{flex-direction:column;text-align:center;padding:15px;}.block-heading h2{font-size:1.4rem;}}
</style>
</head>
<body>${headerHtml}<div class="page-container">${pagesHtml}</div>${footerHtml}

<!-- Модальное окно оформления заказа -->
<div id="orderModal" style="display:none; position:fixed; z-index:100000; left:0; top:0; width:100%; height:100%; background:rgba(0,0,0,0.5);">
    <div style="background:#fff; margin:10% auto; padding:25px; border-radius:16px; width:90%; max-width:450px;">
        <span style="float:right; font-size:28px; cursor:pointer; color:#aaa;" onclick="document.getElementById('orderModal').style.display='none'">&times;</span>
        <h3 style="margin-top:0;">📝 Оформление заказа</h3>
        <form id="orderForm">
            <input type="hidden" id="productName" name="product">
            <input type="hidden" id="productPrice" name="price">
            <input type="text" id="customerName" placeholder="Ваше имя" required style="width:100%; padding:8px; margin:8px 0; border:1px solid #ddd; border-radius:8px; box-sizing:border-box;">
            <input type="tel" id="customerPhone" placeholder="Телефон" required style="width:100%; padding:8px; margin:8px 0; border:1px solid #ddd; border-radius:8px; box-sizing:border-box;">
            <input type="email" id="customerEmail" placeholder="Email" style="width:100%; padding:8px; margin:8px 0; border:1px solid #ddd; border-radius:8px; box-sizing:border-box;">
            <textarea id="customerComment" placeholder="Комментарий" rows="3" style="width:100%; padding:8px; margin:8px 0; border:1px solid #ddd; border-radius:8px; box-sizing:border-box;"></textarea>
            <button type="submit" style="background:linear-gradient(135deg,#667eea,#764ba2); color:#fff; border:none; padding:10px; border-radius:30px; cursor:pointer; width:100%; font-weight:bold;">Отправить заказ</button>
        </form>
    </div>
</div>

<script>
function showPage(pageId){document.querySelectorAll('.page-content').forEach(el=>el.style.display='none');const selected=document.getElementById('page-'+pageId);if(selected)selected.style.display='block';document.querySelectorAll('.site-header-nav a').forEach(link=>link.classList.remove('active-page'));const activeLink=Array.from(document.querySelectorAll('.site-header-nav a')).find(link=>link.getAttribute('onclick')?.includes(pageId));if(activeLink)activeLink.classList.add('active-page');}
document.querySelectorAll('[contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));

// ===== МОДАЛЬНОЕ ОКНО ЗАКАЗА =====
(function() {
    const modal = document.getElementById('orderModal');
    
    window.openOrderModal = function(productTitle, productPrice) {
        const nameInput = document.getElementById('productName');
        const priceInput = document.getElementById('productPrice');
        if (nameInput) nameInput.value = productTitle || '';
        if (priceInput) priceInput.value = productPrice || '';
        if (modal) modal.style.display = 'block';
    };
    
    // Закрытие по клику вне окна
    if (modal) {
        modal.onclick = function(e) { if (e.target === modal) this.style.display = 'none'; };
    }
    
    // Отправка формы
    const form = document.getElementById('orderForm');
    if (form) {
        form.onsubmit = function(e) {
            e.preventDefault();
            const product = document.getElementById('productName')?.value || '';
            const price = document.getElementById('productPrice')?.value || '';
            const name = document.getElementById('customerName')?.value || '';
            const phone = document.getElementById('customerPhone')?.value || '';
            const email = document.getElementById('customerEmail')?.value || '';
            alert('✅ Заявка отправлена!\\n\\nТовар: ' + product + '\\nЦена: ' + price + '\\nИмя: ' + name + '\\nТелефон: ' + phone + '\\nEmail: ' + email);
            modal.style.display = 'none';
            form.reset();
        };
    }
})();

// Перехватываем кнопки "Купить"
(function() {
    function handleBuyClick(e) {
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
            alert('Купить: ' + title + ' - ' + price);
        }
        return false;
    }
    
    function bindButtons() {
        document.querySelectorAll('.catalog-buy-btn').forEach(btn => {
            if (btn.hasAttribute('data-modal-bound')) return;
            btn.setAttribute('data-modal-bound', 'true');
            btn.onclick = handleBuyClick;
        });
    }
    
    bindButtons();
    new MutationObserver(bindButtons).observe(document.body, { childList: true, subtree: true });
})();
</script>
</body>
</html>`;
}
// ===== РАСШИРЕННОЕ РЕДАКТИРОВАНИЕ ШАБЛОНОВ =====

// Функция для добавления загрузчика изображений в карточки
function enhanceTemplateEditing() {
    // Добавляем возможность загрузки изображений во все блоки с фоновыми градиентами
    document.querySelectorAll('.site-block').forEach(block => {
        // Находим все контейнеры, которые выглядят как карточки с изображениями
        const imageContainers = block.querySelectorAll('[style*="height:"], [style*="background: linear-gradient"]');
        
        imageContainers.forEach(container => {
            // Пропускаем уже обработанные
            if (container.hasAttribute('data-image-enhanced')) return;
            
            // Проверяем, что это вероятный контейнер для изображения
            const hasGradient = container.style.background && container.style.background.includes('linear-gradient');
            const hasHeight = container.style.height && parseInt(container.style.height) > 50;
            
            if ((hasGradient || hasHeight) && container.children.length === 0) {
                container.setAttribute('data-image-enhanced', 'true');
                container.style.position = 'relative';
                container.style.cursor = 'pointer';
                container.style.backgroundSize = 'cover';
                container.style.backgroundPosition = 'center';
                
                // Добавляем кнопку загрузки изображения
                const uploadBtn = document.createElement('div');
                uploadBtn.innerHTML = '📷 Заменить изображение';
                uploadBtn.style.cssText = `
                    position: absolute;
                    bottom: 10px;
                    right: 10px;
                    background: rgba(0,0,0,0.7);
                    color: white;
                    padding: 5px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    cursor: pointer;
                    z-index: 10;
                    opacity: 0;
                    transition: opacity 0.3s;
                `;
                container.appendChild(uploadBtn);
                
                container.addEventListener('mouseenter', () => uploadBtn.style.opacity = '1');
                container.addEventListener('mouseleave', () => uploadBtn.style.opacity = '0');
                
                uploadBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    uploadImageToContainer(container);
                });
            }
        });
        
        // Добавляем редактирование текста во все карточки
        const cards = block.querySelectorAll('[style*="border-radius"], .template-card-style');
        cards.forEach(card => {
            if (card.hasAttribute('data-text-enhanced')) return;
            card.setAttribute('data-text-enhanced', 'true');
            
            // Находим все текстовые элементы в карточке
            const textElements = card.querySelectorAll('h3, p, span, .price');
            textElements.forEach(el => {
                if (el.hasAttribute('contenteditable')) return;
                el.setAttribute('contenteditable', 'true');
                el.style.cursor = 'text';
                el.style.outline = 'none';
                
                el.addEventListener('blur', () => {
                    saveCurrentPageBlocks();
                    savePages();
                });
                
                el.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        document.execCommand('insertLineBreak');
                    }
                });
            });
        });
    });
}
// Автосохранение каждые 30 секунд
let autosaveInterval = setInterval(function() {
    if (typeof saveCurrentPageBlocks === 'function') saveCurrentPageBlocks();
    if (typeof savePages === 'function') savePages();
    if (typeof saveHeaderFooterSettings === 'function') saveHeaderFooterSettings();
    if (typeof saveCatalogSettings === 'function') saveCatalogSettings();
    if (typeof saveProductsStore === 'function') saveProductsStore();
    console.log('🔄 Автосохранение выполнено', new Date().toLocaleTimeString());
}, 30000);

// Сообщение при закрытии страницы
window.addEventListener('beforeunload', function(e) {
    if (confirm('У вас есть несохранённые изменения. Вы уверены, что хотите покинуть страницу?')) {
        return;
    }
    e.preventDefault();
    e.returnValue = '';
});
// Функция загрузки изображения в контейнер
function uploadImageToContainer(container) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        if (!file.type.startsWith('image/')) {
            alert('Пожалуйста, выберите изображение');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) {
            alert('Изображение слишком большое (максимум 5MB)');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (ev) => {
            // Сохраняем оригинальный фон или градиент
            const originalBg = container.style.background;
            container.setAttribute('data-original-bg', originalBg);
            
            // Устанавливаем изображение как фон
            container.style.background = `url(${ev.target.result}) center/cover no-repeat`;
            container.style.backgroundColor = 'transparent';
            
            // Добавляем кнопку сброса
            let resetBtn = container.querySelector('.image-reset-btn');
            if (!resetBtn) {
                resetBtn = document.createElement('div');
                resetBtn.innerHTML = '↺ Сбросить';
                resetBtn.className = 'image-reset-btn';
                resetBtn.style.cssText = `
                    position: absolute;
                    bottom: 10px;
                    left: 10px;
                    background: rgba(0,0,0,0.7);
                    color: white;
                    padding: 5px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    cursor: pointer;
                    z-index: 10;
                    opacity: 0;
                    transition: opacity 0.3s;
                `;
                container.appendChild(resetBtn);
                
                container.addEventListener('mouseenter', () => {
                    const btns = container.querySelectorAll('[style*="position: absolute"]');
                    btns.forEach(btn => btn.style.opacity = '1');
                });
                container.addEventListener('mouseleave', () => {
                    const btns = container.querySelectorAll('[style*="position: absolute"]');
                    btns.forEach(btn => btn.style.opacity = '0');
                });
                
                resetBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const originalBg = container.getAttribute('data-original-bg');
                    if (originalBg) {
                        container.style.background = originalBg;
                    } else {
                        container.style.background = '';
                    }
                    resetBtn.remove();
                });
            }
            
            saveCurrentPageBlocks();
            savePages();
            showToast('✅ Изображение загружено!', 'success');
        };
        reader.readAsDataURL(file);
    };
    
    input.click();
}

// Функция для редактирования карточек товаров
function enhanceProductCards() {
    document.querySelectorAll('.site-block').forEach(block => {
        // Находим карточки товаров
        const productCards = block.querySelectorAll('[style*="border-radius"][style*="background: #fff"]');
        
        productCards.forEach(card => {
            if (card.hasAttribute('data-product-enhanced')) return;
            card.setAttribute('data-product-enhanced', 'true');
            card.style.position = 'relative';
            card.style.transition = 'transform 0.3s, box-shadow 0.3s';
            
            // Добавляем эффект при наведении
            card.addEventListener('mouseenter', () => {
                card.style.transform = 'translateY(-5px)';
                card.style.boxShadow = '0 10px 30px rgba(0,0,0,0.15)';
            });
            card.addEventListener('mouseleave', () => {
                card.style.transform = 'translateY(0)';
                card.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)';
            });
            
            // Добавляем кнопку редактирования карточки
            const editBtn = document.createElement('div');
            editBtn.innerHTML = '✏️ Редактировать карточку';
            editBtn.style.cssText = `
                position: absolute;
                top: 10px;
                right: 10px;
                background: #667eea;
                color: white;
                padding: 4px 8px;
                border-radius: 20px;
                font-size: 10px;
                cursor: pointer;
                z-index: 10;
                opacity: 0;
                transition: opacity 0.3s;
            `;
            card.appendChild(editBtn);
            
            card.addEventListener('mouseenter', () => editBtn.style.opacity = '1');
            card.addEventListener('mouseleave', () => editBtn.style.opacity = '0');
            
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openCardEditor(card);
            });
        });
    });
}

// Открыть редактор карточки
function openCardEditor(card) {
    const panel = document.getElementById('propertiesPanel');
    const content = document.getElementById('panelContent');
    panel.classList.add('open');
    
    // Получаем содержимое карточки
    const title = card.querySelector('h3')?.innerText || '';
    const description = card.querySelector('p')?.innerText || '';
    const price = card.querySelector('[style*="font-weight: bold"]')?.innerText || '';
    const buttonText = card.querySelector('.block-button a')?.innerText || '';
    
    content.innerHTML = `
        <div style="margin-bottom: 20px;">
            <h4>📝 Редактирование карточки</h4>
        </div>
        
        <div class="property-group">
            <label>🏷️ Название</label>
            <input type="text" id="cardTitle" value="${escapeHtml(title)}" style="width: 100%;">
        </div>
        
        <div class="property-group">
            <label>📄 Описание</label>
            <textarea id="cardDesc" rows="3" style="width: 100%;">${escapeHtml(description)}</textarea>
        </div>
        
        <div class="property-group">
            <label>💰 Цена</label>
            <input type="text" id="cardPrice" value="${escapeHtml(price)}" style="width: 100%;">
        </div>
        
        <div class="property-group">
            <label>🔘 Текст кнопки</label>
            <input type="text" id="cardBtnText" value="${escapeHtml(buttonText)}" style="width: 100%;">
        </div>
        
        <div class="property-group">
            <label>🖼️ Изображение карточки</label>
            <button class="tool-btn" onclick="uploadCardImage(this)" style="width: 100%;">📁 Выбрать изображение</button>
            <input type="file" id="cardImageInput" accept="image/*" style="display: none;" onchange="handleCardImageUpload(this)">
        </div>
        
        <div class="action-buttons-group" style="display: flex; gap: 10px; margin-top: 20px;">
            <button class="tool-btn" onclick="saveCardChanges(this.closest('.panel-content'))" style="flex: 1; background: #10b981;">💾 Сохранить</button>
            <button class="tool-btn" onclick="closeProperties()" style="flex: 1;">Отмена</button>
        </div>
    `;
    
    // Сохраняем ссылку на карточку
    window.currentEditingCard = card;
}

// Загрузить изображение для карточки
function uploadCardImage(btn) {
    const fileInput = document.getElementById('cardImageInput');
    if (fileInput) fileInput.click();
}

function handleCardImageUpload(input) {
    const file = input.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        // Находим контейнер изображения в карточке
        const card = window.currentEditingCard;
        if (card) {
            const imgContainer = card.querySelector('[style*="height:"]');
            if (imgContainer) {
                imgContainer.style.background = `url(${e.target.result}) center/cover no-repeat`;
                imgContainer.style.backgroundColor = 'transparent';
            }
        }
        showToast('✅ Изображение загружено!', 'success');
    };
    reader.readAsDataURL(file);
}

// Сохранить изменения карточки
function saveCardChanges(panel) {
    const card = window.currentEditingCard;
    if (!card) return;
    
    const newTitle = document.getElementById('cardTitle')?.value;
    const newDesc = document.getElementById('cardDesc')?.value;
    const newPrice = document.getElementById('cardPrice')?.value;
    const newBtnText = document.getElementById('cardBtnText')?.value;
    
    if (newTitle) {
        const titleEl = card.querySelector('h3');
        if (titleEl) titleEl.innerText = newTitle;
    }
    
    if (newDesc) {
        const descEl = card.querySelector('p:not([style*="font-weight"])');
        if (descEl) descEl.innerText = newDesc;
    }
    
    if (newPrice) {
        const priceEl = card.querySelector('[style*="font-weight: bold"]');
        if (priceEl) priceEl.innerText = newPrice;
    }
    
    if (newBtnText) {
        const btnEl = card.querySelector('.block-button a');
        if (btnEl) btnEl.innerText = newBtnText;
    }
    
    saveCurrentPageBlocks();
    savePages();
    showToast('✅ Карточка обновлена!', 'success');
    closeProperties();
}

// Функция для добавления новых карточек
function addProductCard() {
    const contentContainer = document.getElementById('page-content-container');
    if (!contentContainer) return;
    
    const blockId = `product_card_${Date.now()}`;
    const cardHtml = `
        <div class="site-block" id="${blockId}" style="margin: 20px 0; padding: 20px; border: 2px solid transparent; border-radius: 20px; background: #fff; display: inline-block; width: calc(33.333% - 20px); margin: 10px; vertical-align: top;">
            <div style="height: 200px; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 16px; position: relative; cursor: pointer;"></div>
            <div style="padding: 15px;">
                <h3 contenteditable="true" style="margin: 10px 0;">Новый товар</h3>
                <p contenteditable="true" style="color: #64748b;">Описание товара</p>
                <p contenteditable="true" style="color: #667eea; font-weight: bold; font-size: 1.2rem;">999 ₽</p>
                <div class="block-button" style="margin-top: 15px;">
                    <a href="#" contenteditable="true" style="background: linear-gradient(135deg, #667eea, #764ba2);">Купить</a>
                </div>
            </div>
            <div class="block-controls" style="position: absolute; top: -14px; right: 12px; display: none; gap: 6px;">
                <button class="move-up" onclick="moveBlockUp('${blockId}')">⬆️</button>
                <button class="move-down" onclick="moveBlockDown('${blockId}')">⬇️</button>
                <button class="delete" onclick="deleteBlock('${blockId}')">🗑️</button>
            </div>
        </div>
    `;
    
    // Вставляем новую карточку
    contentContainer.insertAdjacentHTML('beforeend', cardHtml);
    
    // Добавляем обработчики для загрузки изображения
    const newBlock = document.getElementById(blockId);
    const imgContainer = newBlock.querySelector('[style*="height: 200px"]');
    if (imgContainer) {
        imgContainer.style.position = 'relative';
        imgContainer.style.cursor = 'pointer';
        
        const uploadHint = document.createElement('div');
        uploadHint.innerHTML = '📷 Кликните для загрузки изображения';
        uploadHint.style.cssText = `
            position: absolute;
            bottom: 10px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.6);
            color: white;
            padding: 4px 8px;
            border-radius: 20px;
            font-size: 10px;
            white-space: nowrap;
        `;
        imgContainer.appendChild(uploadHint);
        
        imgContainer.addEventListener('click', () => uploadImageToContainer(imgContainer));
    }
    
    saveCurrentPageBlocks();
    savePages();
    showToast('✅ Новая карточка добавлена!', 'success');
}

// Переопределяем функцию applyTemplate для сохранения возможностей редактирования
const originalApplyTemplate = window.applyTemplate;
window.applyTemplate = function(templateId) {
    if (!confirm('⚠️ Применение шаблона заменит текущий сайт. Продолжить?')) return;
    
    const template = templatesLibrary[templateId];
    if (!template) return;
    
    try {
        // Применяем шаблон
        if (template.pages) {
            const newPages = template.pages.map((page, index) => ({
                id: `page_${index + 1}`,
                name: page.name,
                blocks: page.blocks || ''
            }));
            localStorage.setItem('mutilda_pages', JSON.stringify(newPages));
            localStorage.setItem('mutilda_current_page', newPages[0].id);
            if (typeof window.pages !== 'undefined') window.pages = newPages;
            if (typeof window.currentPageId !== 'undefined') window.currentPageId = newPages[0].id;
        }
        
        if (template.headerConfig) {
            localStorage.setItem('mutilda_header', JSON.stringify(template.headerConfig));
            if (typeof window.headerConfig !== 'undefined') window.headerConfig = template.headerConfig;
        }
        
        if (template.footerConfig) {
            localStorage.setItem('mutilda_footer', JSON.stringify(template.footerConfig));
            if (typeof window.footerConfig !== 'undefined') window.footerConfig = template.footerConfig;
        }
        
        if (template.pageConfig) {
            localStorage.setItem('mutilda_page_settings', JSON.stringify(template.pageConfig));
            if (typeof window.pageConfig !== 'undefined') window.pageConfig = template.pageConfig;
        }
        
        showTemplateToast(`✨ Шаблон "${template.name}" применён!`, 'success');
        
        // Перезагружаем и активируем расширенное редактирование
        setTimeout(() => {
            window.location.reload();
        }, 500);
        
    } catch (error) {
        console.error('Ошибка:', error);
        showTemplateToast('❌ Ошибка при применении шаблона', 'error');
    }
};

// Добавляем кнопку "Добавить карточку" в тулбар
function addProductCardButton() {
    const toolbar = document.querySelector('.toolbar-buttons');
    if (toolbar && !document.querySelector('.product-card-btn')) {
        const cardBtn = document.createElement('button');
        cardBtn.className = 'tool-btn product-card-btn';
        cardBtn.innerHTML = '<span>🃏</span> Карточка товара';
        cardBtn.onclick = addProductCard;
        toolbar.appendChild(cardBtn);
    }
}

// Инициализация расширенного редактирования после загрузки страницы
function initEnhancedEditing() {
    setTimeout(() => {
        enhanceTemplateEditing();
        enhanceProductCards();
        addProductCardButton();
        
        // Наблюдаем за изменениями DOM
        const observer = new MutationObserver(() => {
            enhanceTemplateEditing();
            enhanceProductCards();
        });
        
        const canvas = document.getElementById('canvas');
        if (canvas) {
            observer.observe(canvas, { childList: true, subtree: true });
        }
    }, 500);
}

// Запускаем после загрузки
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEnhancedEditing);
} else {
    initEnhancedEditing();
}

// Экспортируем новые функции
window.uploadImageToContainer = uploadImageToContainer;
window.openCardEditor = openCardEditor;
window.uploadCardImage = uploadCardImage;
window.handleCardImageUpload = handleCardImageUpload;
window.saveCardChanges = saveCardChanges;
window.addProductCard = addProductCard;
window.enhanceTemplateEditing = enhanceTemplateEditing;
window.enhanceProductCards = enhanceProductCards;


// Добавление виджета на текущую страницу
function addWidget(type) {
    const contentContainer = document.getElementById('page-content-container');
    if (!contentContainer) return;

    const blockId = `widget_${type}_${Date.now()}`;
    let widgetHtml = '';

    switch(type) {
        case 'map':
            widgetHtml = `
                <div class="widget-map" style="width:100%; height:300px; background:#e2e8f0; border-radius:16px; overflow:hidden;">
                    <iframe 
                        src="https://yandex.ru/map-widget/v1/?ll=37.617698,55.755864&z=12" 
                        width="100%" height="100%" frameborder="0" allowfullscreen>
                    </iframe>
                    <div style="padding:10px; text-align:center; font-size:12px; color:#64748b;">
                        📍 Адрес: г. Москва, ул. Тверская, 1
                    </div>
                </div>
            `;
            break;
        case 'payment':
            widgetHtml = `
                <div class="widget-payment" style="background:#f8fafc; border-radius:20px; padding:20px; text-align:center;">
                    <div style="font-size:2.5rem; margin-bottom:15px;">💳</div>
                    <h3 style="margin-bottom:10px;">Принять оплату</h3>
                    <p style="color:#64748b; margin-bottom:20px;">Безопасная оплата картой, СБП или электронными деньгами</p>
                    <button class="payment-demo-btn" style="background:linear-gradient(135deg,#10b981,#059669); color:#fff; border:none; padding:12px 32px; border-radius:40px; cursor:pointer; font-weight:600;">Оплатить 1000 ₽</button>
                    <div style="margin-top:15px; display:flex; justify-content:center; gap:15px; font-size:24px;">
                        <span>💳</span> <span>📱</span> <span>💸</span>
                    </div>
                </div>
            `;
            break;
        case 'chat':
            widgetHtml = `
                <div class="widget-chat" style="background:#f8fafc; border-radius:20px; padding:20px; text-align:center;">
                    <div style="font-size:2rem;">💬</div>
                    <h3>Чат с поддержкой</h3>
                    <p>Напишите нам в Telegram или WhatsApp</p>
                    <div style="display:flex; justify-content:center; gap:15px; margin-top:15px;">
                        <a href="https://t.me/your_bot" target="_blank" style="background:#0088cc; color:#fff; padding:8px 20px; border-radius:30px; text-decoration:none;">Telegram</a>
                        <a href="https://wa.me/71234567890" target="_blank" style="background:#25D366; color:#fff; padding:8px 20px; border-radius:30px; text-decoration:none;">WhatsApp</a>
                    </div>
                </div>
            `;
            break;
        case 'subscribe':
            widgetHtml = `
                <div class="widget-subscribe" style="background:linear-gradient(135deg,#667eea,#764ba2); border-radius:20px; padding:30px; text-align:center; color:#fff;">
                    <div style="font-size:2.5rem;">📧</div>
                    <h3>Подпишитесь на новости</h3>
                    <p style="margin-bottom:20px;">Будьте в курсе свежих предложений</p>
                    <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
                        <input type="email" placeholder="Ваш email" style="padding:12px; border-radius:40px; border:none; width:260px;">
                        <button style="background:#fff; color:#667eea; border:none; padding:12px 24px; border-radius:40px; font-weight:600;">Подписаться</button>
                    </div>
                </div>
            `;
            break;
        default: return;
    }

    const block = document.createElement('div');
    block.className = 'site-block widget-block';
    block.id = blockId;
    block.innerHTML = `
        ${widgetHtml}
        <div class="block-controls">
            <button class="move-up" onclick="moveBlockUp('${blockId}')">⬆️</button>
            <button class="move-down" onclick="moveBlockDown('${blockId}')">⬇️</button>
            <button class="delete" onclick="deleteBlock('${blockId}')">🗑️</button>
        </div>
    `;
    contentContainer.appendChild(block);
    saveCurrentPageBlocks();
    savePages();
    showToast(`✅ Виджет "${type}" добавлен`, 'success');
}