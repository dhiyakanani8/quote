let currentSheet = '';
let page = 1;
let isLoading = false;
let hasMore = true;
let selectedMonth = null;
let currentView = 'vault';
let deferredInstallPrompt = null;
let splashHidden = false;
const splashStartedAt = Date.now();

const isAdmin = (new URLSearchParams(window.location.search).get('role') || '').toLowerCase() === 'admin';
const isStandaloneApp = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

window.quoteMap = new Map();
window.urlMap = new Map();
window.stateMap = new Map();
window.itemMap = new Map();

function showToast(msg, icon = 'fa-circle-check') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.innerHTML = `<i class="fa-solid ${icon}" style="color:#ffca3a"></i> <span>${msg}</span>`;
    toast.classList.add('show');
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

const THEME_META_COLORS = {
    '': '#6418CE',
    'theme-candy': '#ec4899',
    'theme-dark': '#050507',
    'theme-ocean': '#0ea5e9',
    'theme-emerald': '#10b981'
};

function applyBodyClasses(themeVal, appViewVal) {
    const classes = [];
    if (themeVal) classes.push(themeVal);
    if (appViewVal) classes.push('app-view-mode');
    document.body.className = classes.join(' ');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', THEME_META_COLORS[themeVal] || '#6418CE');
    }
}

function savePreferences() {
    const prefs = {
        apiUrl: document.getElementById('api-url').value,
        limit: document.getElementById('page-limit').value,
        theme: document.getElementById('theme-select').value,
        prefix: document.getElementById('prefix-name').value,
        appView: !!document.getElementById('app-view-toggle')?.checked
    };
    localStorage.setItem(window.QVConfig.PREFS_KEY, JSON.stringify(prefs));
}

function loadPreferences() {
    try {
        const raw = localStorage.getItem(window.QVConfig.PREFS_KEY);
        if (!raw) return;
        const prefs = JSON.parse(raw);
        if (prefs.apiUrl) {
            const sel = document.getElementById('api-url');
            if ([...sel.options].some(o => o.value === prefs.apiUrl)) sel.value = prefs.apiUrl;
        }
        if (prefs.limit) document.getElementById('page-limit').value = prefs.limit;
        const themeVal = prefs.theme !== undefined ? prefs.theme : '';
        document.getElementById('theme-select').value = themeVal;
        const appViewVal = !!prefs.appView;
        const appToggle = document.getElementById('app-view-toggle');
        if (appToggle) appToggle.checked = appViewVal;
        applyBodyClasses(themeVal, appViewVal);
        if (prefs.prefix !== undefined) document.getElementById('prefix-name').value = prefs.prefix;
    } catch (e) { }
}

function applyTheme(val) {
    const appView = !!document.getElementById('app-view-toggle')?.checked;
    applyBodyClasses(val, appView);
    savePreferences();
}

function toggleAppView(enabled) {
    const themeVal = document.getElementById('theme-select').value;
    applyBodyClasses(themeVal, !!enabled);
    savePreferences();
    showToast(enabled ? 'Mobile App View enabled' : 'Full Responsive View enabled');
}

function hideSplashScreen() {
    if (splashHidden) return;
    splashHidden = true;
    const splash = document.getElementById('splash-screen');
    if (!splash) return;
    const elapsed = Date.now() - splashStartedAt;
    const wait = Math.max(0, 850 - elapsed);
    setTimeout(() => {
        splash.classList.add('hide');
        setTimeout(() => { splash.style.display = 'none'; }, 480);
    }, wait);
}

async function installPWA() {
    if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
            showToast('Installing QuoteVault App!');
            document.getElementById('installAppBtn')?.classList.remove('show');
        }
        deferredInstallPrompt = null;
        return;
    }

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIOS) {
        showToast('iOS: Tap Share ⬆ then "Add to Home Screen"', 'fa-mobile-screen');
    } else if (isStandaloneApp) {
        showToast('Already running in App View!');
    } else {
        showToast('Browser menu ⋮ → "Install app" / "Add to Home screen"', 'fa-mobile-screen');
    }
}

function registerServiceWorker() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')) {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
            console.log('SW registration skipped:', err);
        });
    }
}

function toggleSetup() {
    document.getElementById('setup-drawer').classList.toggle('open');
}

function saveAndSync() {
    savePreferences();
    toggleSetup();
    loadSheets();
    showToast('Workspace synced & saved');
}

function onApiChange() {
    savePreferences();
    currentSheet = '';
    page = 1;
    hasMore = true;
    document.getElementById('quotes-list').innerHTML = '';
    document.getElementById('counter').innerHTML = '<span class="dot"></span> 0 / 0';
    loadSheets();
}

function refreshFeed() {
    if (currentView === 'saved') {
        renderSavedQuotes();
        showToast('Saved list refreshed');
    } else if (!currentSheet) {
        loadSheets();
    } else {
        page = 1;
        hasMore = true;
        loadData(false);
        showToast('Feed refreshed');
    }
}

async function loadSheets() {
    const api = document.getElementById('api-url').value;
    const loader = document.getElementById('loader');
    loader.style.display = 'block';
    try {
        const res = await fetch(api + '?action=sheets').then(r => r.json());
        const box = document.getElementById('tabs');
        box.innerHTML = '';
        res.forEach((s, i) => {
            const btn = document.createElement('div');
            btn.className = 'tab-pill';
            btn.innerText = s;
            btn.onclick = () => {
                currentSheet = s;
                document.querySelectorAll('.tab-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                if (currentView !== 'vault') switchView('vault');
                else applyFilters();
            };
            box.appendChild(btn);
            if (i === 0) btn.click();
        });
        document.getElementById('setup-drawer').classList.remove('open');
    } catch (e) {
        console.log('Check API Connection', e);
        showToast('API connection failed', 'fa-triangle-exclamation');
    } finally {
        loader.style.display = 'none';
    }
}

function handleCheckboxToggle(checkboxId, labelId) {
    const cb = document.getElementById(checkboxId);
    const lbl = document.getElementById(labelId);
    lbl.classList.toggle('active-chip', cb.checked);
    if (currentView === 'vault') applyFilters();
}

async function loadData(append = false) {
    if (currentView === 'saved' || !currentSheet || isLoading || (!hasMore && append)) return;
    isLoading = true;
    document.getElementById('loader').style.display = 'block';
    document.getElementById('load-more-wrap').style.display = 'none';

    const api = document.getElementById('api-url').value;
    const limit = parseInt(document.getElementById('page-limit').value, 10) || 24;
    const prefix = document.getElementById('prefix-name').value;
    const search = document.getElementById('search-input').value.trim();
    const from = document.getElementById('date-from').value;
    const to = document.getElementById('date-to').value;

    const hideDone = document.getElementById('hide-updated').checked;
    const hideDel = document.getElementById('hide-deleted').checked;

    let url = `${api}?sheet=${encodeURIComponent(currentSheet)}&page=${page}&limit=${limit}`;
    if (search) url += `&contains=${encodeURIComponent(search)}`;
    if (selectedMonth) url += `&month=${selectedMonth}`;
    if (from && to) url += `&from=${from}&to=${to}`;
    if (!hideDel && isAdmin) url += '&includeRemoved=1';

    try {
        const res = await fetch(url).then(r => r.json());
        const data = res.data || [];

        const container = document.getElementById('quotes-list');
        if (!append) {
            container.innerHTML = '';
            window.quoteMap.clear();
            window.urlMap.clear();
            window.stateMap.clear();
            window.itemMap.clear();
        }

        const savedMap = getSavedMap();

        data.forEach((r, idx) => {
            const rawText = r.content || r.quote || '';
            const text = prefix ? `${rawText}\n\n${prefix}` : rawText;

            const rowNum = r._rowNumber ?? (page * 1000 + idx);
            const isDone = String(r.xupdate || '').trim().toUpperCase() === 'DONE';
            const isRemoved = String(r.Remove || r.remove || '').trim().toLowerCase() === 'remove';
            const itemKey = getQuoteKey(r.tweetURL, rowNum, rawText);

            window.quoteMap.set(rowNum, text);
            window.urlMap.set(rowNum, r.tweetURL || '');
            window.stateMap.set(rowNum, { isDone, isRemoved });
            window.itemMap.set(rowNum, {
                key: itemKey,
                text: rawText,
                author: r.author || '',
                datetime: r.datetime,
                likes: r.likes || 0,
                views: r.views || 0,
                tweetURL: r.tweetURL || '',
                sheet: currentSheet
            });

            if (hideDone && isDone) return;
            if (hideDel && isRemoved) return;

            const card = buildQuoteCard({
                rowNum,
                text,
                datetime: r.datetime,
                likes: r.likes || 0,
                views: r.views || 0,
                isDone,
                isRemoved,
                isSaved: !!savedMap[itemKey],
                isSavedView: false
            });
            container.appendChild(card);
        });

        const visibleCount = document.querySelectorAll('.quote-card').length;
        document.getElementById('counter').innerHTML = `<span class="dot"></span> ${visibleCount} / ${res.total || visibleCount}`;

        if (visibleCount === 0 && !append) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fa-regular fa-face-smile-beam"></i>
                    <h4>No Quotes Found</h4>
                    <p>Try clearing search keywords or resetting filters!</p>
                    <button class="btn-primary" style="width:auto; padding:10px 22px; margin:0 auto;" onclick="resetFilters()">Reset Filters</button>
                </div>`;
        }

        hasMore = data.length >= limit;
        page++;
    } catch (e) {
        showToast('Failed to load quotes', 'fa-triangle-exclamation');
    } finally {
        isLoading = false;
        document.getElementById('loader').style.display = 'none';
        document.getElementById('load-more-wrap').style.display = hasMore ? 'block' : 'none';
    }
}

function buildQuoteCard({ rowNum, text, datetime, likes, views, isDone, isRemoved, isSaved, isSavedView, savedKey }) {
    const dateVal = datetime ? new Date(datetime).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A';

    let badgeHtml = '';
    let cardClasses = 'quote-card';
    if (isDone) {
        badgeHtml += '<span class="status-badge badge-done">Done</span>';
        cardClasses += ' is-done-card';
    }
    if (isRemoved) {
        badgeHtml += '<span class="status-badge badge-del">Deleted</span>';
        cardClasses += ' is-del-card';
    }

    const doneBtnStyle = isDone ? 'btn-state-done' : 'btn-done-def';
    const delBtnStyle = isRemoved ? 'btn-state-del' : 'btn-del-def';

    const card = document.createElement('div');
    card.className = cardClasses;
    card.id = isSavedView ? `saved-card-${savedKey}` : `card-row-${rowNum}`;

    const showAdminBtns = !isSavedView && isAdmin;
    const itemKey = isSavedView ? savedKey : rowNum;

    card.innerHTML = `
        <div class="quote-meta">
            <div class="meta-item"><i class="fa-regular fa-calendar"></i> ${dateVal}</div>
            <div class="meta-group">
                ${badgeHtml}
                <div class="meta-item"><i class="fa-regular fa-heart"></i> ${likes}</div>
                <div class="meta-item"><i class="fa-regular fa-eye"></i> ${views}</div>
                <button class="bookmark-btn ${isSaved ? 'saved' : ''}" title="${isSavedView ? 'Remove from Saved' : 'Save Quote'}">
                    <i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-star"></i>
                </button>
            </div>
        </div>
        <div class="quote-content"></div>
        <div class="action-row" style="${!showAdminBtns ? 'grid-template-columns: repeat(3, 1fr);' : ''}">
            <button class="action-btn btn-copy"><i class="fa-solid fa-copy"></i>Copy</button>
            <button class="action-btn btn-studio"><i class="fa-solid fa-palette"></i>Studio</button>
            <button class="action-btn btn-share"><i class="fa-solid fa-share-nodes"></i>Share</button>
            ${showAdminBtns ? `
            <button class="action-btn ${doneBtnStyle}" id="btn-done-${rowNum}"><i class="fa-solid fa-check"></i>Done</button>
            <button class="action-btn ${delBtnStyle}" id="btn-del-${rowNum}"><i class="fa-solid fa-trash"></i>Del</button>
            ` : ''}
        </div>`;

    card.querySelector('.quote-content').textContent = text;

    const bookmarkBtn = card.querySelector('.bookmark-btn');
    bookmarkBtn.addEventListener('click', () => {
        if (isSavedView) removeSavedItem(savedKey);
        else toggleBookmark(bookmarkBtn, rowNum);
    });

    const copyBtn = card.querySelector('.btn-copy');
    copyBtn.addEventListener('click', () => copyQ(copyBtn, itemKey));
    card.querySelector('.btn-studio').addEventListener('click', () => openStudio(itemKey));
    card.querySelector('.btn-share').addEventListener('click', () => shareQ(itemKey));

    if (showAdminBtns) {
        const doneBtn = card.querySelector(`#btn-done-${rowNum}`);
        const delBtn = card.querySelector(`#btn-del-${rowNum}`);
        doneBtn?.addEventListener('click', () => toggleState(doneBtn, rowNum, 'xupdate', 'DONE'));
        delBtn?.addEventListener('click', () => toggleState(delBtn, rowNum, 'Remove', 'remove'));
    }

    return card;
}

function hashString32(str, seed = 2166136261) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
}

function getQuoteKey(tweetURL, rowNum, text, sheetName = currentSheet) {
    const cleanUrl = (tweetURL || '').trim();
    const cleanText = (text || '').trim();
    const raw = cleanUrl
        ? `url:${cleanUrl}|${cleanText}`
        : `row:${sheetName}|${rowNum}|${cleanText}`;
    const h1 = hashString32(raw, 2166136261);
    const h2 = hashString32(raw.split('').reverse().join(''), 5381);
    return `qv_${h1}_${h2}_${raw.length.toString(36)}`;
}

function migrateSavedMap() {
    try {
        const raw = localStorage.getItem(window.QVConfig.SAVED_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return;
        let changed = false;
        const migrated = {};
        Object.entries(parsed).forEach(([k, item]) => {
            if (!item || typeof item !== 'object') {
                changed = true;
                return;
            }
            if (!k.startsWith('qv_')) {
                const newKey = getQuoteKey(item.tweetURL, k, item.text, item.sheet || '');
                item.key = newKey;
                migrated[newKey] = item;
                changed = true;
            } else {
                migrated[k] = item;
            }
        });
        if (changed) {
            localStorage.setItem(window.QVConfig.SAVED_KEY, JSON.stringify(migrated));
        }
    } catch (e) { }
}

function getSavedMap() {
    try { return JSON.parse(localStorage.getItem(window.QVConfig.SAVED_KEY) || '{}'); }
    catch (e) { return {}; }
}

function updateSavedCounter() {
    const count = Object.keys(getSavedMap()).length;
    document.getElementById('saved-chip-txt').innerText = `Saved (${count})`;
}

function toggleBookmark(btn, rowNum) {
    const item = window.itemMap.get(rowNum);
    if (!item) return;
    const saved = getSavedMap();
    const icon = btn.querySelector('i');
    if (saved[item.key]) {
        delete saved[item.key];
        btn.classList.remove('saved');
        icon.className = 'fa-regular fa-star';
        showToast('Removed from Saved');
    } else {
        saved[item.key] = { ...item, savedAt: Date.now() };
        btn.classList.add('saved');
        icon.className = 'fa-solid fa-star';
        showToast('Starred to Favorites!');
    }
    localStorage.setItem(window.QVConfig.SAVED_KEY, JSON.stringify(saved));
    updateSavedCounter();
}

function removeSavedItem(key) {
    const saved = getSavedMap();
    delete saved[key];
    localStorage.setItem(window.QVConfig.SAVED_KEY, JSON.stringify(saved));
    updateSavedCounter();
    renderSavedQuotes();
    showToast('Removed from Saved');
}

function clearAllSaved() {
    localStorage.removeItem(window.QVConfig.SAVED_KEY);
    updateSavedCounter();
    renderSavedQuotes();
    showToast('Cleared all saved quotes');
}

function switchView(view) {
    currentView = view;
    document.getElementById('nav-vault').classList.toggle('active', view === 'vault');
    document.getElementById('nav-saved').classList.toggle('active', view === 'saved');
    document.getElementById('saved-count-chip').classList.toggle('active-chip', view === 'saved');

    if (view === 'saved') {
        document.getElementById('load-more-wrap').style.display = 'none';
        renderSavedQuotes();
    } else {
        page = 1;
        hasMore = true;
        loadData(false);
    }
    scrollToTop();
}

function renderSavedQuotes() {
    const container = document.getElementById('quotes-list');
    container.innerHTML = '';
    const saved = getSavedMap();
    const prefix = document.getElementById('prefix-name').value;
    const search = document.getElementById('search-input').value.trim().toLowerCase();

    let items = Object.entries(saved);
    if (search) {
        items = items.filter(([, item]) => (item.text || '').toLowerCase().includes(search));
    }

    document.getElementById('counter').innerHTML = `<span class="dot"></span> ${items.length} Saved`;

    if (items.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-star"></i>
                <h4>No Starred Quotes Yet</h4>
                <p>Tap the star icon on any colorful card to save your favorites here!</p>
                <button class="btn-primary" style="width:auto; padding:10px 22px; margin:0 auto;" onclick="switchView('vault')">Browse Vault</button>
            </div>`;
        return;
    }

    if (items.length > 1) {
        const bar = document.createElement('div');
        bar.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; padding:0 4px;';
        bar.innerHTML = `<span style="font-size:12px; font-weight:800; color:var(--text-dim);">⭐ ${items.length} Favorite Quotes</span>`;
        const clr = document.createElement('button');
        clr.className = 'mini-pill';
        clr.style.cssText = 'padding:5px 11px; font-size:11px; color:var(--red);';
        clr.innerHTML = '<i class="fa-solid fa-trash"></i> Clear All';
        clr.addEventListener('click', clearAllSaved);
        bar.appendChild(clr);
        container.appendChild(bar);
    }

    items.sort((a, b) => (b[1].savedAt || 0) - (a[1].savedAt || 0));
    items.forEach(([key, item]) => {
        const fullText = prefix ? `${item.text}\n\n${prefix}` : item.text;
        window.quoteMap.set(key, fullText);
        window.itemMap.set(key, item);
        const card = buildQuoteCard({
            rowNum: key,
            text: fullText,
            datetime: item.datetime,
            likes: item.likes || 0,
            views: item.views || 0,
            isDone: false,
            isRemoved: false,
            isSaved: true,
            isSavedView: true,
            savedKey: key
        });
        container.appendChild(card);
    });
}

async function toggleState(btn, rowNumber, col, targetVal) {
    if (!isAdmin) return;
    const apiUrl = document.getElementById('api-url').value;
    const tweetURL = window.urlMap.get(rowNumber) || '';
    const currentState = window.stateMap.get(rowNumber) || {};

    const isDoneAction = col === 'xupdate';
    const isCurrentlyActive = isDoneAction ? currentState.isDone : currentState.isRemoved;
    const sendVal = isCurrentlyActive ? '' : targetVal;

    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';

    try {
        await fetch(apiUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                action: 'update',
                sheet: currentSheet,
                rowNumber: rowNumber,
                where: { tweetURL },
                data: { [col]: sendVal }
            })
        });

        if (isDoneAction) currentState.isDone = !isCurrentlyActive;
        else currentState.isRemoved = !isCurrentlyActive;
        window.stateMap.set(rowNumber, currentState);

        const hideDone = document.getElementById('hide-updated').checked;
        const hideDel = document.getElementById('hide-deleted').checked;
        const card = document.getElementById(`card-row-${rowNumber}`);

        showToast(isDoneAction
            ? (currentState.isDone ? 'Marked as Done!' : 'Unmarked Done')
            : (currentState.isRemoved ? 'Moved to Deleted' : 'Restored quote'));

        if ((isDoneAction && hideDone && currentState.isDone) ||
            (!isDoneAction && hideDel && currentState.isRemoved)) {
            if (card) {
                card.style.opacity = '0';
                card.style.transform = 'scale(0.95)';
                setTimeout(() => card.remove(), 260);
            }
        } else {
            if (isDoneAction) {
                btn.className = currentState.isDone ? 'action-btn btn-state-done' : 'action-btn btn-done-def';
                btn.innerHTML = '<i class="fa-solid fa-check"></i>Done';
            } else {
                btn.className = currentState.isRemoved ? 'action-btn btn-state-del' : 'action-btn btn-del-def';
                btn.innerHTML = '<i class="fa-solid fa-trash"></i>Del';
            }
        }
    } catch (err) {
        console.error('Action failed:', err);
        btn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
        showToast('Update failed', 'fa-triangle-exclamation');
    }
}

function copyQ(btn, key) {
    const txt = window.quoteMap.get(key) || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(() => fallbackCopy(txt));
    } else {
        fallbackCopy(txt);
    }
    const old = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-check"></i>Copied';
    showToast('Copied to clipboard!');
    setTimeout(() => { btn.innerHTML = old; }, 1400);
}

function fallbackCopy(txt) {
    const ta = document.createElement('textarea');
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
}

async function shareQ(key) {
    const txt = window.quoteMap.get(key) || '';
    if (navigator.share) {
        try {
            await navigator.share({ text: txt });
        } catch (e) { }
    } else {
        if (navigator.clipboard) navigator.clipboard.writeText(txt);
        showToast('Quote copied for sharing');
    }
}

function onQuickSearch() {
    const val = document.getElementById('search-input').value;
    document.getElementById('search-clear').style.display = val ? 'flex' : 'none';
    debounceFilter();
}

function clearQuickSearch() {
    document.getElementById('search-input').value = '';
    document.getElementById('search-clear').style.display = 'none';
    applyFilters();
}

function updateFilterIndicator() {
    const jump = parseInt(document.getElementById('jump-page').value, 10) || 1;
    const from = document.getElementById('date-from').value;
    const to = document.getElementById('date-to').value;
    const hasActive = selectedMonth !== null || jump > 1 || (from && to);
    document.getElementById('filter-dot').style.display = hasActive ? 'block' : 'none';
}

function setMonth(m, el) {
    document.querySelectorAll('#filterDrawer .month-pill').forEach(b => b.classList.remove('active'));
    if (selectedMonth === m) {
        selectedMonth = null;
    } else {
        selectedMonth = m;
        el.classList.add('active');
    }
}

function applyFilters() {
    updateFilterIndicator();
    if (currentView === 'saved') {
        renderSavedQuotes();
    } else {
        const jumpTo = parseInt(document.getElementById('jump-page').value, 10) || 1;
        page = jumpTo;
        hasMore = true;
        loadData(false);
    }
    document.getElementById('filterDrawer').classList.remove('open');
    document.getElementById('overlay').style.display = 'none';
}

function resetFilters() {
    document.getElementById('search-input').value = '';
    document.getElementById('search-clear').style.display = 'none';
    document.getElementById('date-from').value = '';
    document.getElementById('date-to').value = '';
    document.getElementById('jump-page').value = '1';
    selectedMonth = null;
    document.querySelectorAll('#filterDrawer .month-pill').forEach(b => b.classList.remove('active'));
    applyFilters();
    showToast('Filters reset');
}

function debounceFilter() {
    clearTimeout(window.dt);
    window.dt = setTimeout(applyFilters, 420);
}

function toggleFilter() {
    const d = document.getElementById('filterDrawer');
    const o = document.getElementById('overlay');
    const isOpen = d.classList.toggle('open');
    o.style.display = isOpen ? 'block' : 'none';
}

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function initApp() {
    loadPreferences();
    migrateSavedMap();
    updateSavedCounter();
    registerServiceWorker();

    const modeStatus = document.getElementById('app-mode-status');
    if (modeStatus) {
        modeStatus.textContent = isStandaloneApp ? 'Running in Installed App Mode' : 'Browser Mode (Installable PWA)';
    }

    if (isAdmin) {
        document.getElementById('admin-badge').style.display = 'inline-block';
    } else {
        document.getElementById('lbl-hide-done').style.display = 'none';
        document.getElementById('lbl-hide-del').style.display = 'none';
    }

    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', refreshFeed);

    if (typeof window.initStudio === 'function') {
        window.initStudio();
    }

    setTimeout(hideSplashScreen, 1600);
    loadSheets().finally(hideSplashScreen);
}

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (!isStandaloneApp) {
        document.getElementById('installAppBtn')?.classList.add('show');
    }
});

window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    document.getElementById('installAppBtn')?.classList.remove('show');
    showToast('QuoteVault App installed!');
});

window.addEventListener('scroll', () => {
    const topBtn = document.getElementById('scrollTopBtn');
    const scrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    if (topBtn) topBtn.style.display = scrollY > 400 ? 'flex' : 'none';

    const docHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    if (currentView === 'vault' && (window.innerHeight + scrollY) >= docHeight - 700) {
        loadData(true);
    }
}, { passive: true });

window.refreshFeed = refreshFeed;
window.toggleAppView = toggleAppView;
window.installPWA = installPWA;
window.addEventListener('DOMContentLoaded', initApp);
