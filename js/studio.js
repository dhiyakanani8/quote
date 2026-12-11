(function () {
    const MAX_HISTORY = 40;

    function createDefaultState(initialText = 'તમારો વિચાર...') {
        return {
            text: initialText,
            fontFamily: 'Anek Gujarati',
            color: '#ffffff',
            fontSize: 21,
            fontWeight: 600,
            lineHeight: 1.5,
            letterSpacing: 0,
            textAlign: 'center',
            textEffect: 'soft',
            textBackdrop: 'none',
            textOutline: 'none',
            showQuoteMark: false,
            showWatermark: false,
            showAuthor: false,
            authorText: '— QuoteVault Kids',
            bgMode: 'grad',
            wallpaperId: '',
            solidColor: '#ff595e',
            gradC1: '#ff595e',
            gradC2: '#8b5cf6',
            gradAng: 135,
            customBgCss: 'linear-gradient(135deg, #ff595e, #ffca3a, #38bdf8)',
            bgImage: '',
            imgDim: 0.35,
            imgBlur: 0,
            pattern: 'none',
            patternOpacity: 0.2,
            frame: 'none',
            frameColor: '#ffffff',
            ratio: '1/1',
            padding: 32,
            borderRadius: 16,
            stickers: []
        };
    }

    let studioState = createDefaultState();
    let initialOpenedText = 'તમારો વિચાર...';
    let historyStack = [];
    let historyIndex = -1;
    let selectedStickerId = null;
    let rangeCommitTimer = null;
    let textCommitTimer = null;
    let stickerCounter = 1;

    function cloneState(st) {
        return JSON.parse(JSON.stringify(st));
    }

    function pushHistory() {
        const snap = cloneState(studioState);
        if (historyIndex >= 0 && JSON.stringify(historyStack[historyIndex]) === JSON.stringify(snap)) {
            updateHistoryButtons();
            return;
        }
        historyStack = historyStack.slice(0, historyIndex + 1);
        historyStack.push(snap);
        if (historyStack.length > MAX_HISTORY) {
            historyStack.shift();
        }
        historyIndex = historyStack.length - 1;
        updateHistoryButtons();
    }

    function scheduleHistoryPush() {
        clearTimeout(rangeCommitTimer);
        rangeCommitTimer = setTimeout(pushHistory, 260);
    }

    function updateHistoryButtons() {
        const undoBtn = document.getElementById('studio-undo-btn');
        const redoBtn = document.getElementById('studio-redo-btn');
        if (undoBtn) undoBtn.disabled = historyIndex <= 0;
        if (redoBtn) redoBtn.disabled = historyIndex >= historyStack.length - 1;
    }

    function undoStudio() {
        if (historyIndex <= 0) return;
        historyIndex--;
        studioState = cloneState(historyStack[historyIndex]);
        if (selectedStickerId && !studioState.stickers.some(s => s.id === selectedStickerId)) {
            selectedStickerId = null;
        }
        renderStudio();
        updateHistoryButtons();
        showToast('Undid change', 'fa-rotate-left');
    }

    function redoStudio() {
        if (historyIndex >= historyStack.length - 1) return;
        historyIndex++;
        studioState = cloneState(historyStack[historyIndex]);
        if (selectedStickerId && !studioState.stickers.some(s => s.id === selectedStickerId)) {
            selectedStickerId = null;
        }
        renderStudio();
        updateHistoryButtons();
        showToast('Redid change', 'fa-rotate-right');
    }

    function resetStudio() {
        const currentTxt = studioState.text || initialOpenedText;
        studioState = createDefaultState(currentTxt);
        selectedStickerId = null;
        renderStudio();
        pushHistory();
        showToast('Studio style & stickers reset', 'fa-arrows-rotate');
    }

    function getPatternCss(patternId) {
        switch (patternId) {
            case 'dots':
                return {
                    image: 'radial-gradient(rgba(255,255,255,0.9) 2px, transparent 2.5px)',
                    size: '18px 18px',
                    pos: '0 0'
                };
            case 'grid':
                return {
                    image: 'linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)',
                    size: '22px 22px',
                    pos: '0 0'
                };
            case 'stripes':
                return {
                    image: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.65) 0 2px, transparent 2px 18px)',
                    size: 'auto',
                    pos: '0 0'
                };
            case 'diagonal':
                return {
                    image: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.6) 0 3px, transparent 3px 16px)',
                    size: 'auto',
                    pos: '0 0'
                };
            case 'stars':
                return {
                    image: 'radial-gradient(circle, rgba(255,255,255,0.95) 1.5px, transparent 2px), radial-gradient(circle, rgba(255,255,255,0.7) 1px, transparent 1.5px)',
                    size: '28px 28px',
                    pos: '0 0, 14px 14px'
                };
            case 'checker':
                return {
                    image: 'linear-gradient(45deg, rgba(255,255,255,0.45) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.45) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.45) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.45) 75%)',
                    size: '24px 24px',
                    pos: '0 0, 0 12px, 12px -12px, -12px 0'
                };
            default:
                return { image: 'none', size: 'auto', pos: '0 0' };
        }
    }

    function applyFrameLayer(frameEl) {
        const f = studioState.frame;
        const c = studioState.frameColor || '#ffffff';

        frameEl.style.display = f === 'none' ? 'none' : 'block';
        frameEl.style.inset = '12px';
        frameEl.style.borderRadius = `${Math.max(4, studioState.borderRadius - 4)}px`;
        frameEl.style.border = 'none';
        frameEl.style.boxShadow = 'none';

        if (f === 'classic') {
            frameEl.style.border = `3px solid ${c}`;
        } else if (f === 'double') {
            frameEl.style.border = `6px double ${c}`;
        } else if (f === 'dashed') {
            frameEl.style.border = `3px dashed ${c}`;
        } else if (f === 'rounded') {
            frameEl.style.border = `4px solid ${c}`;
            frameEl.style.borderRadius = '28px';
            frameEl.style.boxShadow = 'inset 0 0 18px rgba(255,255,255,0.22)';
        } else if (f === 'gold') {
            frameEl.style.border = '3px solid #fde047';
            frameEl.style.boxShadow = '0 0 18px rgba(250, 204, 21, 0.55), inset 0 0 12px rgba(250, 204, 21, 0.25)';
        } else if (f === 'polaroid') {
            frameEl.style.inset = '0';
            frameEl.style.borderRadius = `${studioState.borderRadius}px`;
            frameEl.style.border = `10px solid ${c}`;
            frameEl.style.borderBottomWidth = '32px';
        }
    }

    function applyTextEffect(txtEl) {
        const eff = studioState.textEffect;
        const parts = [];

        const outline = (window.QVConfig.textOutlines || []).find(o => o.id === studioState.textOutline);
        if (outline && outline.width > 0) {
            const w = outline.width;
            const c = outline.color;
            parts.push(
                `${-w}px ${-w}px 0 ${c}`,
                `0 ${-w}px 0 ${c}`,
                `${w}px ${-w}px 0 ${c}`,
                `${-w}px 0 0 ${c}`,
                `${w}px 0 0 ${c}`,
                `${-w}px ${w}px 0 ${c}`,
                `0 ${w}px 0 ${c}`,
                `${w}px ${w}px 0 ${c}`
            );
        }

        if (eff === 'soft') {
            parts.push('0 2px 12px rgba(0, 0, 0, 0.35)');
        } else if (eff === 'glow') {
            parts.push('0 4px 20px rgba(0,0,0,0.85)', '0 0 18px rgba(255,255,255,0.45)');
        } else if (eff === 'pop') {
            parts.push('2px 2px 0 rgba(15,23,42,0.75)', '4px 4px 10px rgba(0,0,0,0.35)');
        }

        txtEl.style.textShadow = parts.length ? parts.join(', ') : 'none';
    }

    function renderStickersLayer() {
        const layer = document.getElementById('canvas-stickers-layer');
        if (!layer) return;
        layer.innerHTML = '';

        studioState.stickers.forEach(stk => {
            const el = document.createElement('div');
            el.className = 'sticker-item' + (stk.id === selectedStickerId ? ' selected' : '');
            el.textContent = stk.emoji;
            el.style.left = `${stk.x}%`;
            el.style.top = `${stk.y}%`;
            el.style.fontSize = `${stk.size}px`;
            el.style.transform = `translate(-50%, -50%) rotate(${stk.rotate}deg)`;

            el.addEventListener('pointerdown', (e) => startStickerDrag(e, stk.id));
            layer.appendChild(el);
        });

        syncStickerInspector();
    }

    function syncStickerInspector() {
        const insp = document.getElementById('sticker-inspector');
        const clearBtn = document.getElementById('btn-clear-stickers');
        if (clearBtn) clearBtn.style.display = studioState.stickers.length ? 'inline-flex' : 'none';
        if (!insp) return;

        const active = studioState.stickers.find(s => s.id === selectedStickerId);
        if (!active) {
            insp.classList.remove('active');
            return;
        }
        insp.classList.add('active');
        document.getElementById('stk-active-emoji').textContent = active.emoji;
        document.getElementById('stk-size').value = active.size;
        document.getElementById('stk-rotate').value = active.rotate;
    }

    function startStickerDrag(e, stickerId) {
        e.stopPropagation();
        selectedStickerId = stickerId;
        renderStickersLayer();

        const canvas = document.getElementById('canvas');
        const rect = canvas.getBoundingClientRect();
        const stk = studioState.stickers.find(s => s.id === stickerId);
        if (!stk || !rect.width || !rect.height) return;

        const target = e.currentTarget;
        if (target.setPointerCapture) {
            try { target.setPointerCapture(e.pointerId); } catch (err) { }
        }

        let moved = false;

        const onMove = (ev) => {
            moved = true;
            const px = ((ev.clientX - rect.left) / rect.width) * 100;
            const py = ((ev.clientY - rect.top) / rect.height) * 100;
            stk.x = Math.round(Math.max(6, Math.min(94, px)) * 10) / 10;
            stk.y = Math.round(Math.max(6, Math.min(94, py)) * 10) / 10;
            target.style.left = `${stk.x}%`;
            target.style.top = `${stk.y}%`;
        };

        const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            if (moved) pushHistory();
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
    }

    function addSticker(emoji) {
        const offsets = [
            [20, 20], [80, 20], [20, 80], [80, 80], [50, 18], [50, 82]
        ];
        const spot = offsets[studioState.stickers.length % offsets.length];
        const id = `stk_${Date.now()}_${stickerCounter++}`;
        studioState.stickers.push({
            id,
            emoji,
            x: spot[0],
            y: spot[1],
            size: 38,
            rotate: 0
        });
        selectedStickerId = id;
        renderStickersLayer();
        pushHistory();
        showToast(`Added ${emoji} sticker — drag to move!`);
    }

    function updateSelectedSticker(prop, val) {
        const stk = studioState.stickers.find(s => s.id === selectedStickerId);
        if (!stk) return;
        stk[prop] = Number(val);
        renderStickersLayer();
        scheduleHistoryPush();
    }

    function duplicateSelectedSticker() {
        const stk = studioState.stickers.find(s => s.id === selectedStickerId);
        if (!stk) return;
        const copy = {
            ...stk,
            id: `stk_${Date.now()}_${stickerCounter++}`,
            x: Math.min(90, stk.x + 8),
            y: Math.min(90, stk.y + 8)
        };
        studioState.stickers.push(copy);
        selectedStickerId = copy.id;
        renderStickersLayer();
        pushHistory();
    }

    function deleteSelectedSticker() {
        if (!selectedStickerId) return;
        studioState.stickers = studioState.stickers.filter(s => s.id !== selectedStickerId);
        selectedStickerId = null;
        renderStickersLayer();
        pushHistory();
    }

    function clearAllStickers() {
        if (!studioState.stickers.length) return;
        studioState.stickers = [];
        selectedStickerId = null;
        renderStickersLayer();
        pushHistory();
        showToast('All stickers cleared');
    }

    function renderStudio() {
        const cv = document.getElementById('canvas');
        const bgLayer = document.getElementById('canvas-bg-layer');
        const patLayer = document.getElementById('canvas-pattern-layer');
        const overlay = document.getElementById('canvas-overlay');
        const frameLayer = document.getElementById('canvas-frame-layer');
        const qm = document.getElementById('canvas-quote-mark');
        const txt = document.getElementById('canvas-text');
        const authorEl = document.getElementById('canvas-author');
        const wm = document.getElementById('canvas-watermark');

        if (!cv || !txt) return;

        // Aspect Ratio & Layout
        cv.style.aspectRatio = studioState.ratio;
        if (studioState.ratio === '9/16') cv.style.width = '185px';
        else if (studioState.ratio === '4/5') cv.style.width = '250px';
        else if (studioState.ratio === '16/9') cv.style.width = '330px';
        else cv.style.width = '310px';
        cv.style.padding = `${studioState.padding}px`;
        cv.style.borderRadius = `${studioState.borderRadius}px`;

        // Background
        if (studioState.bgMode === 'image' && studioState.bgImage) {
            bgLayer.style.backgroundImage = `url('${studioState.bgImage}')`;
            bgLayer.style.filter = `blur(${studioState.imgBlur}px)`;
            overlay.style.background = `rgba(0, 0, 0, ${studioState.imgDim})`;
            document.getElementById('ctrl-img-fx').style.display = 'block';
        } else {
            bgLayer.style.backgroundImage = 'none';
            bgLayer.style.filter = 'none';
            overlay.style.background = 'rgba(0, 0, 0, 0)';
            document.getElementById('ctrl-img-fx').style.display = 'none';

            if (studioState.bgMode === 'solid') {
                cv.style.background = studioState.solidColor;
            } else if (studioState.customBgCss) {
                cv.style.background = studioState.customBgCss;
            } else {
                cv.style.background = `linear-gradient(${studioState.gradAng}deg, ${studioState.gradC1}, ${studioState.gradC2})`;
            }
        }

        // Pattern Overlay
        const pat = getPatternCss(studioState.pattern);
        patLayer.style.backgroundImage = pat.image;
        patLayer.style.backgroundSize = pat.size;
        patLayer.style.backgroundPosition = pat.pos;
        patLayer.style.opacity = studioState.pattern === 'none' ? '0' : String(studioState.patternOpacity);

        // Frame Overlay
        applyFrameLayer(frameLayer);

        // Text Styles
        if (document.activeElement !== txt && txt.innerText !== studioState.text) {
            txt.innerText = studioState.text;
        }
        txt.style.fontFamily = studioState.fontFamily;
        txt.style.color = studioState.color;
        txt.style.fontSize = `${studioState.fontSize}px`;
        txt.style.fontWeight = String(studioState.fontWeight);
        txt.style.lineHeight = String(studioState.lineHeight);
        txt.style.letterSpacing = `${studioState.letterSpacing}px`;
        txt.style.textAlign = studioState.textAlign;
        applyTextEffect(txt);

        const backdrop = (window.QVConfig.textBackdrops || []).find(b => b.id === studioState.textBackdrop);
        const hasBackdrop = backdrop && backdrop.id !== 'none';
        txt.classList.toggle('has-backdrop', !!hasBackdrop);
        txt.style.background = hasBackdrop ? backdrop.bg : 'transparent';

        // Quote Mark, Author, Watermark
        qm.style.display = studioState.showQuoteMark ? 'block' : 'none';
        qm.style.color = studioState.color;
        qm.style.opacity = '0.58';

        authorEl.style.display = studioState.showAuthor ? 'inline-block' : 'none';
        authorEl.style.color = studioState.color;
        authorEl.style.fontFamily = studioState.fontFamily;
        if (document.activeElement !== authorEl && authorEl.innerText !== studioState.authorText) {
            authorEl.innerText = studioState.authorText;
        }

        const prefix = document.getElementById('prefix-name')?.value?.trim();
        wm.innerText = prefix || '@QuoteVault';
        wm.style.display = studioState.showWatermark ? 'block' : 'none';
        wm.style.color = studioState.color;

        // Sync Controls UI
        syncControlsUI();
        renderStickersLayer();
    }

    function normalizeHex(val, fallback = '#ffffff') {
        if (!val || typeof val !== 'string') return fallback;
        const v = val.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
        if (/^#[0-9a-fA-F]{3}$/.test(v)) {
            return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toLowerCase();
        }
        return fallback;
    }

    function syncColorControl(inputId, previewId, colorVal) {
        const hex = normalizeHex(colorVal);
        const inp = document.getElementById(inputId);
        const prev = document.getElementById(previewId);
        if (prev) prev.style.backgroundColor = hex;
        if (inp && document.activeElement !== inp && inp.value.toLowerCase() !== hex) {
            inp.value = hex;
        }
    }

    function syncControlsUI() {
        document.getElementById('btn-qmark')?.classList.toggle('active', studioState.showQuoteMark);
        document.getElementById('btn-wmark')?.classList.toggle('active', studioState.showWatermark);
        document.getElementById('btn-author')?.classList.toggle('active', studioState.showAuthor);
        document.getElementById('btn-shadow')?.classList.toggle('active', studioState.textEffect === 'glow');

        const authorWrap = document.getElementById('author-input-wrap');
        if (authorWrap) authorWrap.style.display = studioState.showAuthor ? 'block' : 'none';
        const authorInput = document.getElementById('studio-author-input');
        if (authorInput && document.activeElement !== authorInput) {
            authorInput.value = studioState.authorText;
        }

        syncColorControl('pick-txt-color', 'prev-txt-color', studioState.color);
        document.getElementById('rng-font-size').value = studioState.fontSize;
        document.getElementById('rng-font-weight').value = studioState.fontWeight;
        document.getElementById('rng-line-height').value = studioState.lineHeight;
        document.getElementById('rng-letter-spacing').value = studioState.letterSpacing;

        syncColorControl('pick-solid', 'prev-solid', studioState.solidColor);
        syncColorControl('pick-g1', 'prev-g1', studioState.gradC1);
        syncColorControl('pick-g2', 'prev-g2', studioState.gradC2);
        document.getElementById('pick-ang').value = studioState.gradAng;
        document.getElementById('img-dim').value = studioState.imgDim;
        document.getElementById('img-blur').value = studioState.imgBlur;
        document.getElementById('rng-pattern-opacity').value = studioState.patternOpacity;
        syncColorControl('pick-frame-color', 'prev-frame-color', studioState.frameColor);
        document.getElementById('rng-padding').value = studioState.padding;
        document.getElementById('rng-radius').value = studioState.borderRadius;

        document.getElementById('ctrl-solid').style.display = studioState.bgMode === 'solid' ? 'flex' : 'none';
        document.getElementById('ctrl-grad').style.display = studioState.bgMode === 'grad' ? 'block' : 'none';
        const wpCtrl = document.getElementById('ctrl-wallpaper');
        if (wpCtrl) wpCtrl.style.display = studioState.bgMode === 'wallpaper' ? 'block' : 'none';
        document.getElementById('mode-solid').classList.toggle('active', studioState.bgMode === 'solid');
        document.getElementById('mode-grad').classList.toggle('active', studioState.bgMode === 'grad');
        document.getElementById('mode-wallpaper')?.classList.toggle('active', studioState.bgMode === 'wallpaper');

        document.querySelectorAll('#wallpaper-list .wallpaper-card').forEach(w => {
            w.classList.toggle('active', studioState.bgMode === 'wallpaper' && w.dataset.wp === studioState.wallpaperId);
        });
        document.querySelectorAll('#backdrop-row .mini-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.backdrop === studioState.textBackdrop);
        });
        document.querySelectorAll('#outline-row .mini-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.outline === studioState.textOutline);
        });

        document.querySelectorAll('#font-list .font-card').forEach(c => {
            c.classList.toggle('active', c.dataset.font === studioState.fontFamily);
        });
        document.querySelectorAll('#align-row .mini-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.align === studioState.textAlign);
        });
        document.querySelectorAll('#effect-row .mini-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.effect === studioState.textEffect);
        });
        document.querySelectorAll('#pattern-list .month-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.pattern === studioState.pattern);
        });
        document.querySelectorAll('#frame-list .month-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.frame === studioState.frame);
        });
        document.querySelectorAll('#ratio-list .month-pill').forEach(b => {
            b.classList.toggle('active', b.dataset.ratio === studioState.ratio);
        });
    }

    function openStudio(rowNumOrText) {
        document.getElementById('studio').style.display = 'flex';
        const prefix = document.getElementById('prefix-name').value;
        let text = '';
        let author = '';

        if (typeof rowNumOrText === 'number' || window.quoteMap.has(rowNumOrText)) {
            text = window.quoteMap.get(rowNumOrText) || '';
            const item = window.itemMap.get(rowNumOrText);
            if (item && item.author) author = item.author;
        } else {
            text = rowNumOrText || '';
        }

        const resolvedText = text || (prefix ? `તમારો વિચાર...\n\n${prefix}` : 'તમારો વિચાર...');
        initialOpenedText = resolvedText;
        studioState = createDefaultState(resolvedText);

        if (author) {
            studioState.showAuthor = true;
            studioState.authorText = author.startsWith('—') ? author : `— ${author}`;
        }

        selectedStickerId = null;
        historyStack = [];
        historyIndex = -1;
        document.getElementById('canvas-text').innerText = resolvedText;
        renderStudio();
        pushHistory();
        document.body.style.overflow = 'hidden';
    }

    function closeStudio() {
        document.getElementById('studio').style.display = 'none';
        document.body.style.overflow = '';
    }

    function switchPane(id, btn) {
        document.querySelectorAll('.pane').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.c-tab').forEach(t => t.classList.remove('active'));
        document.getElementById(id).classList.add('active');
        btn.classList.add('active');
    }

    function applyStudioTemplate(t) {
        studioState.bgMode = t.bgType || 'grad';
        studioState.wallpaperId = t.wallpaperId || '';
        studioState.bgImage = '';
        studioState.customBgCss = t.bg || '';
        if (t.solid) studioState.solidColor = t.solid;
        if (t.c1) studioState.gradC1 = t.c1;
        if (t.c2) studioState.gradC2 = t.c2;
        if (t.angle !== undefined) studioState.gradAng = t.angle;
        studioState.color = t.color || '#ffffff';
        if (t.fontFamily) studioState.fontFamily = t.fontFamily;
        if (t.textEffect) studioState.textEffect = t.textEffect;
        if (t.textBackdrop) studioState.textBackdrop = t.textBackdrop;
        if (t.textOutline) studioState.textOutline = t.textOutline;
        studioState.showQuoteMark = !!t.qm;
        if (t.showAuthor !== undefined) studioState.showAuthor = !!t.showAuthor;
        if (t.showWatermark !== undefined) studioState.showWatermark = !!t.showWatermark;
        studioState.pattern = t.pattern || 'none';
        studioState.patternOpacity = t.patternOpacity ?? 0.2;
        studioState.frame = t.frame || 'none';
        if (t.frameColor) studioState.frameColor = t.frameColor;
        if (t.padding !== undefined) studioState.padding = t.padding;
        if (t.borderRadius !== undefined) studioState.borderRadius = t.borderRadius;

        renderStudio();
        pushHistory();
        showToast(`Applied ${t.name} template!`);
    }

    function getCustomTemplates() {
        try {
            const raw = localStorage.getItem(window.QVConfig.CUSTOM_TEMPLATES_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function renderCustomTemplates() {
        const wrap = document.getElementById('custom-tpl-section');
        const box = document.getElementById('custom-template-list');
        if (!wrap || !box) return;
        const list = getCustomTemplates();
        wrap.style.display = list.length ? 'block' : 'none';
        box.innerHTML = '';

        list.forEach(t => {
            const holder = document.createElement('div');
            holder.className = 'template-card-wrap';

            const card = document.createElement('div');
            card.className = 'template-card';
            card.style.background = t.previewBg || t.bg || '#062A66';
            card.style.color = t.color || '#ffffff';
            card.innerText = t.name;
            card.onclick = () => applyStudioTemplate(t);

            const del = document.createElement('button');
            del.className = 'tpl-delete-btn';
            del.title = 'Delete template';
            del.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            del.onclick = (e) => {
                e.stopPropagation();
                deleteCustomTemplate(t.id);
            };

            holder.appendChild(card);
            holder.appendChild(del);
            box.appendChild(holder);
        });
    }

    function saveCustomTemplate() {
        const list = getCustomTemplates();
        const nameInput = document.getElementById('custom-tpl-name');
        const rawName = (nameInput?.value || '').trim();
        const name = rawName || `My Style ${list.length + 1}`;
        const previewBg = studioState.bgMode === 'solid'
            ? studioState.solidColor
            : (studioState.customBgCss || `linear-gradient(${studioState.gradAng}deg, ${studioState.gradC1}, ${studioState.gradC2})`);

        const tpl = {
            id: `ctpl_${Date.now()}`,
            name,
            bgType: studioState.bgMode === 'image' ? 'grad' : studioState.bgMode,
            wallpaperId: studioState.wallpaperId,
            bg: studioState.customBgCss || previewBg,
            previewBg,
            solid: studioState.solidColor,
            c1: studioState.gradC1,
            c2: studioState.gradC2,
            angle: studioState.gradAng,
            color: studioState.color,
            fontFamily: studioState.fontFamily,
            textEffect: studioState.textEffect,
            textBackdrop: studioState.textBackdrop,
            textOutline: studioState.textOutline,
            qm: studioState.showQuoteMark,
            showAuthor: studioState.showAuthor,
            showWatermark: studioState.showWatermark,
            pattern: studioState.pattern,
            patternOpacity: studioState.patternOpacity,
            frame: studioState.frame,
            frameColor: studioState.frameColor,
            padding: studioState.padding,
            borderRadius: studioState.borderRadius
        };

        list.unshift(tpl);
        localStorage.setItem(window.QVConfig.CUSTOM_TEMPLATES_KEY, JSON.stringify(list.slice(0, 20)));
        if (nameInput) nameInput.value = '';
        renderCustomTemplates();
        showToast(`Saved "${name}" template!`);
    }

    function deleteCustomTemplate(id) {
        const next = getCustomTemplates().filter(t => t.id !== id);
        localStorage.setItem(window.QVConfig.CUSTOM_TEMPLATES_KEY, JSON.stringify(next));
        renderCustomTemplates();
        showToast('Custom template deleted');
    }

    function setTextBackdrop(backdropId) {
        studioState.textBackdrop = backdropId;
        renderStudio();
        pushHistory();
    }

    function setTextOutline(outlineId) {
        studioState.textOutline = outlineId;
        renderStudio();
        pushHistory();
    }

    function applyWallpaper(wpId) {
        const wp = (window.QVConfig.wallpapers || []).find(w => w.id === wpId);
        if (!wp) return;
        studioState.bgMode = 'wallpaper';
        studioState.wallpaperId = wp.id;
        studioState.customBgCss = wp.bg;
        studioState.bgImage = '';
        renderStudio();
        pushHistory();
        showToast(`Applied ${wp.name} wallpaper`);
    }

    function toggleQuoteMark() {
        studioState.showQuoteMark = !studioState.showQuoteMark;
        renderStudio();
        pushHistory();
    }

    function toggleTextShadow() {
        studioState.textEffect = studioState.textEffect === 'glow' ? 'soft' : 'glow';
        renderStudio();
        pushHistory();
    }

    function setTextEffect(effect) {
        studioState.textEffect = effect;
        renderStudio();
        pushHistory();
    }

    function toggleWatermark() {
        studioState.showWatermark = !studioState.showWatermark;
        renderStudio();
        pushHistory();
    }

    function toggleAuthorTag() {
        studioState.showAuthor = !studioState.showAuthor;
        renderStudio();
        pushHistory();
    }

    function updateAuthorText(val) {
        studioState.authorText = val;
        const authorEl = document.getElementById('canvas-author');
        if (authorEl && document.activeElement !== authorEl) {
            authorEl.innerText = val;
        }
        scheduleHistoryPush();
    }

    function updateStyle(prop, val, isNumeric = false) {
        studioState[prop] = isNumeric ? Number(val) : val;
        renderStudio();
        scheduleHistoryPush();
    }

    function setTextAlign(align) {
        studioState.textAlign = align;
        renderStudio();
        pushHistory();
    }

    function setBgMode(mode) {
        studioState.bgMode = mode;
        studioState.wallpaperId = '';
        if (mode !== 'wallpaper') studioState.customBgCss = '';
        studioState.bgImage = '';
        if (mode === 'wallpaper' && !studioState.wallpaperId) {
            const firstWp = (window.QVConfig.wallpapers || [])[0];
            if (firstWp) {
                studioState.wallpaperId = firstWp.id;
                studioState.customBgCss = firstWp.bg;
            }
        }
        renderStudio();
        pushHistory();
    }

    function refreshBg(commitNow = false, forcedMode = null) {
        if (forcedMode) studioState.bgMode = forcedMode;
        studioState.customBgCss = '';
        studioState.bgImage = '';
        studioState.solidColor = document.getElementById('pick-solid').value;
        studioState.gradC1 = document.getElementById('pick-g1').value;
        studioState.gradC2 = document.getElementById('pick-g2').value;
        studioState.gradAng = Number(document.getElementById('pick-ang').value);
        renderStudio();
        if (commitNow) pushHistory();
        else scheduleHistoryPush();
    }

    function bindColorPicker(inputId, onColor) {
        const el = document.getElementById(inputId);
        if (!el) return;
        el.addEventListener('input', (e) => onColor(e.target.value, false));
        el.addEventListener('change', (e) => onColor(e.target.value, true));
    }

    function uploadImage(input) {
        if (!input.files || !input.files[0]) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            studioState.bgMode = 'image';
            studioState.bgImage = e.target.result;
            renderStudio();
            pushHistory();
            showToast('Background image loaded!');
        };
        reader.readAsDataURL(input.files[0]);
        input.value = '';
    }

    function updateBgEffects() {
        studioState.imgDim = Number(document.getElementById('img-dim').value);
        studioState.imgBlur = Number(document.getElementById('img-blur').value);
        renderStudio();
        scheduleHistoryPush();
    }

    function setPattern(patternId) {
        studioState.pattern = patternId;
        renderStudio();
        pushHistory();
    }

    function setFrame(frameId) {
        studioState.frame = frameId;
        renderStudio();
        pushHistory();
    }

    function setRatio(ratio) {
        studioState.ratio = ratio;
        renderStudio();
        pushHistory();
    }

    async function exportImage() {
        const btn = document.getElementById('expBtn');
        const oldHtml = btn.innerHTML;
        const cv = document.getElementById('canvas');
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        cv.classList.add('exporting');
        try {
            const canvas = await html2canvas(cv, {
                scale: 4,
                useCORS: true,
                scrollX: 0,
                scrollY: 0,
                backgroundColor: null
            });
            const link = document.createElement('a');
            link.download = `QuoteVault_${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            showToast('HD image exported!');
        } finally {
            cv.classList.remove('exporting');
            btn.innerHTML = oldHtml;
        }
    }

    async function shareStudioImage() {
        const btn = document.getElementById('shareImgBtn');
        const cv = document.getElementById('canvas');
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        cv.classList.add('exporting');
        try {
            const canvas = await html2canvas(cv, {
                scale: 3,
                useCORS: true,
                scrollX: 0,
                scrollY: 0,
                backgroundColor: null
            });
            canvas.toBlob(async (blob) => {
                const file = new File([blob], `QuoteVault_${Date.now()}.png`, { type: 'image/png' });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], title: 'QuoteVault Post' });
                } else {
                    exportImage();
                }
            });
        } catch (e) {
            exportImage();
        } finally {
            cv.classList.remove('exporting');
            btn.innerHTML = '<i class="fa-solid fa-share-nodes"></i>';
        }
    }

    function initStudio() {
        const cfg = window.QVConfig;

        // Templates
        renderCustomTemplates();
        const tplBox = document.getElementById('template-list');
        if (tplBox) {
            tplBox.innerHTML = '';
            cfg.studioTemplates.forEach(t => {
                const el = document.createElement('div');
                el.className = 'template-card';
                el.style.background = t.bg;
                el.style.color = t.color;
                el.innerText = t.name;
                el.onclick = () => applyStudioTemplate(t);
                tplBox.appendChild(el);
            });
        }

        // Wallpapers
        const wpBox = document.getElementById('wallpaper-list');
        if (wpBox) {
            wpBox.innerHTML = '';
            (cfg.wallpapers || []).forEach(wp => {
                const el = document.createElement('div');
                el.className = 'wallpaper-card';
                el.dataset.wp = wp.id;
                el.style.background = wp.bg;
                el.innerText = wp.name;
                el.onclick = () => applyWallpaper(wp.id);
                wpBox.appendChild(el);
            });
        }

        // Text Backdrops & Outlines
        const bdRow = document.getElementById('backdrop-row');
        if (bdRow) {
            bdRow.innerHTML = '';
            (cfg.textBackdrops || []).forEach(bd => {
                const b = document.createElement('button');
                b.className = 'mini-pill' + (bd.id === 'none' ? ' active' : '');
                b.dataset.backdrop = bd.id;
                b.innerText = bd.label;
                b.onclick = () => setTextBackdrop(bd.id);
                bdRow.appendChild(b);
            });
        }

        const outRow = document.getElementById('outline-row');
        if (outRow) {
            outRow.innerHTML = '';
            (cfg.textOutlines || []).forEach(ol => {
                const b = document.createElement('button');
                b.className = 'mini-pill' + (ol.id === 'none' ? ' active' : '');
                b.dataset.outline = ol.id;
                b.innerText = ol.label;
                b.onclick = () => setTextOutline(ol.id);
                outRow.appendChild(b);
            });
        }

        // Fonts
        const fBox = document.getElementById('font-list');
        if (fBox) {
            fBox.innerHTML = '';
            cfg.fonts.forEach((f, idx) => {
                const d = document.createElement('div');
                d.className = 'font-card' + (idx === 0 ? ' active' : '');
                d.dataset.font = f;
                d.style.fontFamily = f;
                d.innerText = f;
                d.onclick = () => {
                    studioState.fontFamily = f;
                    renderStudio();
                    pushHistory();
                };
                fBox.appendChild(d);
            });
        }

        // Solid Colors
        const sBox = document.getElementById('presets-s');
        if (sBox) {
            sBox.innerHTML = '';
            cfg.solidColors.forEach(c => {
                const d = document.createElement('div');
                d.className = 'color-dot';
                d.style.background = c;
                d.onclick = () => {
                    document.getElementById('pick-solid').value = c;
                    refreshBg(true, 'solid');
                };
                sBox.appendChild(d);
            });
        }

        // Gradient Colors
        const gBox = document.getElementById('presets-g');
        if (gBox) {
            gBox.innerHTML = '';
            cfg.gradientColors.forEach(g => {
                const d = document.createElement('div');
                d.className = 'color-dot';
                d.style.background = `linear-gradient(135deg, ${g.c1}, ${g.c2})`;
                d.onclick = () => {
                    document.getElementById('pick-g1').value = g.c1;
                    document.getElementById('pick-g2').value = g.c2;
                    refreshBg(true, 'grad');
                };
                gBox.appendChild(d);
            });
        }

        // Text Color Presets
        const tColorBox = document.getElementById('presets-txt');
        if (tColorBox) {
            tColorBox.innerHTML = '';
            cfg.textColors.forEach(c => {
                const d = document.createElement('div');
                d.className = 'color-dot';
                d.style.background = c;
                d.onclick = () => {
                    studioState.color = c;
                    renderStudio();
                    pushHistory();
                };
                tColorBox.appendChild(d);
            });
        }

        // Frame Color Presets
        const fColorBox = document.getElementById('presets-frame');
        if (fColorBox) {
            fColorBox.innerHTML = '';
            cfg.frameColors.forEach(c => {
                const d = document.createElement('div');
                d.className = 'color-dot';
                d.style.background = c;
                d.onclick = () => {
                    studioState.frameColor = c;
                    if (studioState.frame === 'none') studioState.frame = 'classic';
                    renderStudio();
                    pushHistory();
                };
                fColorBox.appendChild(d);
            });
        }

        // Bind cross-browser Color Pickers (input + change for mobile & desktop)
        bindColorPicker('pick-txt-color', (val, commit) => {
            studioState.color = val;
            renderStudio();
            if (commit) pushHistory();
            else scheduleHistoryPush();
        });
        bindColorPicker('pick-solid', (val, commit) => {
            studioState.solidColor = val;
            refreshBg(commit, 'solid');
        });
        bindColorPicker('pick-g1', (val, commit) => {
            studioState.gradC1 = val;
            refreshBg(commit, 'grad');
        });
        bindColorPicker('pick-g2', (val, commit) => {
            studioState.gradC2 = val;
            refreshBg(commit, 'grad');
        });
        bindColorPicker('pick-frame-color', (val, commit) => {
            studioState.frameColor = val;
            if (studioState.frame === 'none') studioState.frame = 'classic';
            renderStudio();
            if (commit) pushHistory();
            else scheduleHistoryPush();
        });

        // Patterns
        const patBox = document.getElementById('pattern-list');
        if (patBox) {
            patBox.innerHTML = '';
            cfg.patterns.forEach(p => {
                const b = document.createElement('button');
                b.className = 'month-pill' + (p.id === 'none' ? ' active' : '');
                b.dataset.pattern = p.id;
                b.innerText = p.label;
                b.onclick = () => setPattern(p.id);
                patBox.appendChild(b);
            });
        }

        // Frames
        const frameBox = document.getElementById('frame-list');
        if (frameBox) {
            frameBox.innerHTML = '';
            cfg.frames.forEach(fr => {
                const b = document.createElement('button');
                b.className = 'month-pill' + (fr.id === 'none' ? ' active' : '');
                b.dataset.frame = fr.id;
                b.innerText = fr.label;
                b.onclick = () => setFrame(fr.id);
                frameBox.appendChild(b);
            });
        }

        // Stickers Grid
        const stkBox = document.getElementById('sticker-grid');
        if (stkBox) {
            stkBox.innerHTML = '';
            cfg.stickers.forEach(emoji => {
                const b = document.createElement('button');
                b.className = 'sticker-btn';
                b.innerText = emoji;
                b.onclick = () => addSticker(emoji);
                stkBox.appendChild(b);
            });
        }

        // Inline editing listeners
        const txtEl = document.getElementById('canvas-text');
        if (txtEl) {
            txtEl.addEventListener('input', () => {
                studioState.text = txtEl.innerText;
                clearTimeout(textCommitTimer);
                textCommitTimer = setTimeout(pushHistory, 400);
            });
        }

        const authorEl = document.getElementById('canvas-author');
        if (authorEl) {
            authorEl.addEventListener('input', () => {
                studioState.authorText = authorEl.innerText;
                const inp = document.getElementById('studio-author-input');
                if (inp) inp.value = studioState.authorText;
                clearTimeout(textCommitTimer);
                textCommitTimer = setTimeout(pushHistory, 400);
            });
        }

        // Tap canvas background to deselect active sticker
        const cv = document.getElementById('canvas');
        if (cv) {
            cv.addEventListener('pointerdown', (e) => {
                if (!e.target.closest('.sticker-item') && selectedStickerId) {
                    selectedStickerId = null;
                    renderStickersLayer();
                }
            });
        }
    }

    let batchSource = 'feed';
    let batchRunning = false;

    function openBatchExport(preferredSource = 'feed') {
        batchSource = preferredSource;
        const modal = document.getElementById('batch-modal');
        if (!modal) return;
        modal.classList.add('open');
        switchBatchSource(preferredSource);
    }

    function closeBatchExport() {
        if (batchRunning) return;
        document.getElementById('batch-modal')?.classList.remove('open');
    }

    function switchBatchSource(src) {
        batchSource = src;
        document.getElementById('batch-src-feed')?.classList.toggle('active', src === 'feed');
        document.getElementById('batch-src-saved')?.classList.toggle('active', src === 'saved');

        const listEl = document.getElementById('batch-list');
        const items = typeof window.getBatchCandidates === 'function' ? window.getBatchCandidates(src) : [];
        listEl.innerHTML = '';

        if (!items.length) {
            listEl.innerHTML = `<div style="text-align:center; padding:24px; color:var(--text-dim); font-size:13px; font-weight:700;">No ${src === 'saved' ? 'saved favorites' : 'loaded quotes'} available yet.</div>`;
            updateBatchSelectedCount();
            return;
        }

        items.slice(0, 30).forEach((item, idx) => {
            const row = document.createElement('label');
            row.className = 'batch-item';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = idx < 3;
            cb.dataset.batchText = item.text;
            cb.dataset.batchAuthor = item.author || '';
            cb.addEventListener('change', updateBatchSelectedCount);
            const span = document.createElement('span');
            span.textContent = item.text.length > 110 ? item.text.slice(0, 110) + '...' : item.text;
            row.appendChild(cb);
            row.appendChild(span);
            listEl.appendChild(row);
        });
        updateBatchSelectedCount();
    }

    function toggleBatchSelectAll(checked) {
        const boxes = document.querySelectorAll('#batch-list input[type="checkbox"]');
        let count = 0;
        boxes.forEach(cb => {
            if (checked && count >= 10) {
                cb.checked = false;
                return;
            }
            cb.checked = checked;
            if (checked) count++;
        });
        if (checked && boxes.length > 10) {
            showToast('Selected top 10 cards per batch', 'fa-layer-group');
        }
        updateBatchSelectedCount();
    }

    function updateBatchSelectedCount() {
        const checked = document.querySelectorAll('#batch-list input[type="checkbox"]:checked').length;
        const btn = document.getElementById('batch-run-btn');
        if (btn) {
            btn.disabled = checked === 0 || batchRunning;
            btn.innerHTML = `<i class="fa-solid fa-download"></i> Export Selected (${checked})`;
        }
    }

    async function runBatchExport() {
        if (batchRunning) return;
        const selected = [...document.querySelectorAll('#batch-list input[type="checkbox"]:checked')].slice(0, 10);
        if (!selected.length) {
            showToast('Select at least 1 quote', 'fa-circle-info');
            return;
        }

        batchRunning = true;
        updateBatchSelectedCount();
        const progWrap = document.getElementById('batch-progress-wrap');
        const progFill = document.getElementById('batch-progress-fill');
        const progTxt = document.getElementById('batch-progress-txt');
        progWrap.style.display = 'flex';

        const studioEl = document.getElementById('studio');
        const wasStudioClosed = studioEl.style.display !== 'flex';
        const prevText = studioState.text;
        const prevAuthor = studioState.authorText;
        const cv = document.getElementById('canvas');

        if (wasStudioClosed) {
            studioEl.style.display = 'flex';
            renderStudio();
        }
        cv.classList.add('exporting');

        try {
            for (let i = 0; i < selected.length; i++) {
                const cb = selected[i];
                studioState.text = cb.dataset.batchText || '';
                if (cb.dataset.batchAuthor) {
                    studioState.authorText = cb.dataset.batchAuthor.startsWith('—') ? cb.dataset.batchAuthor : `— ${cb.dataset.batchAuthor}`;
                }
                document.getElementById('canvas-text').innerText = studioState.text;
                renderStudio();

                progTxt.textContent = `Exporting ${i + 1} of ${selected.length}...`;
                progFill.style.width = `${Math.round(((i + 1) / selected.length) * 100)}%`;

                await new Promise(r => setTimeout(r, 80));
                const canvas = await html2canvas(cv, {
                    scale: 3,
                    useCORS: true,
                    scrollX: 0,
                    scrollY: 0,
                    backgroundColor: null
                });
                const link = document.createElement('a');
                link.download = `QuoteVault_Batch_${i + 1}_${Date.now()}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
                await new Promise(r => setTimeout(r, 220));
            }
            showToast(`Exported ${selected.length} quote cards!`);
        } finally {
            cv.classList.remove('exporting');
            studioState.text = prevText;
            studioState.authorText = prevAuthor;
            renderStudio();
            if (wasStudioClosed) studioEl.style.display = 'none';
            batchRunning = false;
            progWrap.style.display = 'none';
            progFill.style.width = '0%';
            updateBatchSelectedCount();
            closeBatchExport();
        }
    }

    // Expose globals for HTML event handlers & app.js
    window.initStudio = initStudio;
    window.openStudio = openStudio;
    window.closeStudio = closeStudio;
    window.undoStudio = undoStudio;
    window.redoStudio = redoStudio;
    window.resetStudio = resetStudio;
    window.switchPane = switchPane;
    window.applyStudioTemplate = applyStudioTemplate;
    window.saveCustomTemplate = saveCustomTemplate;
    window.setTextBackdrop = setTextBackdrop;
    window.setTextOutline = setTextOutline;
    window.applyWallpaper = applyWallpaper;
    window.openBatchExport = openBatchExport;
    window.closeBatchExport = closeBatchExport;
    window.switchBatchSource = switchBatchSource;
    window.toggleBatchSelectAll = toggleBatchSelectAll;
    window.runBatchExport = runBatchExport;
    window.toggleQuoteMark = toggleQuoteMark;
    window.toggleTextShadow = toggleTextShadow;
    window.setTextEffect = setTextEffect;
    window.toggleWatermark = toggleWatermark;
    window.toggleAuthorTag = toggleAuthorTag;
    window.updateAuthorText = updateAuthorText;
    window.updateStyle = updateStyle;
    window.setTextAlign = setTextAlign;
    window.setBgMode = setBgMode;
    window.refreshBg = refreshBg;
    window.uploadImage = uploadImage;
    window.updateBgEffects = updateBgEffects;
    window.setPattern = setPattern;
    window.setFrame = setFrame;
    window.setRatio = setRatio;
    window.addSticker = addSticker;
    window.updateSelectedSticker = updateSelectedSticker;
    window.duplicateSelectedSticker = duplicateSelectedSticker;
    window.deleteSelectedSticker = deleteSelectedSticker;
    window.clearAllStickers = clearAllStickers;
    window.exportImage = exportImage;
    window.shareStudioImage = shareStudioImage;
})();
