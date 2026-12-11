let currentSheet = '';
let page = 1;
let isLoading = false;
let hasMore = true;
let selectedMonth = null;
let currentView = 'vault';
let deferredInstallPrompt = null;
let splashHidden = false;
const splashStartedAt = Date.now();

let loadedRecords = [];
let totalServerCount = 0;
let currentSort = 'default';
let activeTopicFilter = '';
let feedFontSize = 17.5;
let spotlightItem = null;
let spotlightIsSurprise = false;
let qotdDismissed = false;
let apiSupportsV2 = false;
let randomSortSeed = String(Date.now());
let loadedAdsClientId = '';
let settingsSource = 'demo';
let adsSource = 'demo';
let userPickedWorkspace = false;

const DEFAULT_DEMO_ADS = [
    {
        id: 'ad_img_1',
        active: 'true',
        type: 'image',
        title: 'QuoteVault Studio — Words Into Art',
        description: 'Design colorful quote cards with stickers & frames',
        image_url: 'icons/social/share-1200x630.png',
        link_url: 'https://dhiyakanani8.github.io/quote/',
        cta_text: 'Open Studio',
        html: '',
        badge: 'Featured Banner',
        weight: 1
    },
    {
        id: 'ad_sponsor_1',
        active: 'true',
        type: 'sponsor',
        title: 'Create Daily Gujarati Status Cards',
        description: 'Pick any quote, customize fonts, add sparkles & export 4x HD PNG images for WhatsApp and Instagram!',
        image_url: 'icons/logo-only/logo-128.png',
        link_url: 'https://dhiyakanani8.github.io/quote/',
        cta_text: 'Try Now',
        html: '',
        badge: 'Sponsored Post',
        weight: 1
    },
    {
        id: 'ad_html_1',
        active: 'true',
        type: 'html',
        title: 'Custom HTML Promo',
        description: '',
        image_url: '',
        link_url: 'https://dhiyakanani8.github.io/quote/',
        cta_text: '',
        html: '<div style="padding:14px;border-radius:16px;background:linear-gradient(135deg,#062A66,#E76800);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:12px;"><div><div style="font-size:11px;font-weight:800;color:#FFCB12;text-transform:uppercase;">Partner Spotlight</div><div style="font-size:14px;font-weight:800;margin-top:2px;">Share Inspiring Thoughts Every Day</div><div style="font-size:11.5px;opacity:0.9;margin-top:2px;">100% custom HTML ad slot from Google Sheets</div></div><a href="https://dhiyakanani8.github.io/quote/" target="_blank" rel="noopener noreferrer" style="background:#FFCB12;color:#062A66;padding:8px 12px;border-radius:10px;font-size:11.5px;font-weight:900;text-decoration:none;white-space:nowrap;">Explore</a></div>',
        badge: 'HTML Ad',
        weight: 1
    },
    {
        id: 'ad_google_1',
        active: 'true',
        type: 'google_ads',
        title: 'Google AdSense Demo Unit',
        description: 'Uses ads_client_id & ads_slot_id from Settings',
        image_url: '',
        link_url: '',
        cta_text: '',
        html: '',
        badge: 'Google Ad',
        weight: 1
    }
];

let remoteAdsList = [...DEFAULT_DEMO_ADS];

let remoteSettings = {
    ads_enabled: 'true',
    ads_interval: '5',
    ads_selection_mode: 'random',
    ads_client_id: 'ca-pub-3940256099942544',
    ads_slot_id: '6300978111',
    ads_format: 'fluid',
    ads_test_mode: 'true',
    ads_max_per_page: '6',
    app_notice: ''
};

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
    '': '#062A66',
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

function getMasterApiUrl() {
    return (window.QVConfig && window.QVConfig.MASTER_API_URL) ||
        'https://script.google.com/macros/s/AKfycbxC-GMDDE0ONl94SuEM4vPgaiFl8wccxj1wUTXQDt4GcJm0KWSAclYODS9E0JUAOh_WkQ/exec';
}

let activeSettingsApiUrl = '';

function getCustomLocalWorkspaces() {
    try {
        const key = (window.QVConfig && window.QVConfig.CUSTOM_WORKSPACES_KEY) || 'qv_custom_workspaces_v1';
        const raw = localStorage.getItem(key);
        const arr = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(arr)) return [];
        const cleaned = arr.filter(w => !(w && (w.title === 'My Extra Quotes' || String(w.url || '').includes('?extra=1'))));
        if (cleaned.length !== arr.length) {
            saveCustomLocalWorkspaces(cleaned);
        }
        return cleaned;
    } catch (e) {
        return [];
    }
}

function saveCustomLocalWorkspaces(list) {
    try {
        const key = (window.QVConfig && window.QVConfig.CUSTOM_WORKSPACES_KEY) || 'qv_custom_workspaces_v1';
        localStorage.setItem(key, JSON.stringify(list));
    } catch (e) { }
}

function getEffectiveWorkspaces() {
    const base = (window.QVConfig && window.QVConfig.defaultWorkspaces) || [];
    const custom = getCustomLocalWorkspaces();
    const seen = new Set();
    const merged = [];

    [...base, ...custom].forEach(ws => {
        if (!ws) return;
        const activeVal = ws.active === undefined || ws.active === '' ? 'true' : ws.active;
        if (!isSettingTrue(activeVal)) return;
        const title = String(ws.title || '').trim();
        const url = String(ws.url || '').trim();
        if (!title || !url || seen.has(url)) return;
        seen.add(url);
        merged.push({ ...ws, title, url });
    });

    return merged;
}

function renderWorkspacesDropdown(preferredUrl) {
    const sel = document.getElementById('api-url');
    if (!sel) return '';

    const list = getEffectiveWorkspaces();
    const prevValue = sel.value;
    sel.innerHTML = '';

    list.forEach(ws => {
        const opt = document.createElement('option');
        opt.value = ws.url;
        opt.textContent = ws.title;
        sel.appendChild(opt);
    });

    const target = preferredUrl || (userPickedWorkspace ? prevValue : '');
    if (target && list.some(ws => ws.url === target)) {
        sel.value = target;
    } else if (list.length > 0) {
        sel.value = list[0].url;
    }

    updateCustomWorkspacesUI();
    return sel.value;
}

function updateCustomWorkspacesUI() {
    const sel = document.getElementById('api-url');
    const delBtn = document.getElementById('delete-ws-btn');
    const chipBox = document.getElementById('custom-ws-list');
    const customList = getCustomLocalWorkspaces();
    const currentVal = sel ? sel.value : '';

    if (delBtn) {
        const isCurrentCustom = customList.some(w => String(w.url || '').trim() === currentVal);
        delBtn.style.display = isCurrentCustom ? 'inline-flex' : 'none';
    }

    if (chipBox) {
        chipBox.innerHTML = '';
        if (customList.length === 0) {
            chipBox.style.display = 'none';
        } else {
            chipBox.style.display = 'flex';
            customList.forEach(w => {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'mini-pill';
                chip.style.cssText = 'padding:4px 9px; font-size:11px; border-color:rgba(220,38,38,0.28);';
                chip.title = 'Delete custom workspace';
                chip.innerHTML = `<span></span> <i class="fa-solid fa-xmark" style="color:#dc2626;"></i>`;
                chip.querySelector('span').textContent = w.title;
                chip.addEventListener('click', () => deleteCustomWorkspace(w.url));
                chipBox.appendChild(chip);
            });
        }
    }
}

function deleteCustomWorkspace(targetUrl) {
    const sel = document.getElementById('api-url');
    const urlToRemove = String(targetUrl || (sel ? sel.value : '')).trim();
    if (!urlToRemove) return;

    const customList = getCustomLocalWorkspaces();
    const removed = customList.find(w => String(w.url || '').trim() === urlToRemove);
    if (!removed) {
        showToast('Default sheet workspaces cannot be deleted here', 'fa-circle-info');
        return;
    }

    const remaining = customList.filter(w => String(w.url || '').trim() !== urlToRemove);
    saveCustomLocalWorkspaces(remaining);

    const wasSelected = sel && sel.value === urlToRemove;
    if (wasSelected) {
        userPickedWorkspace = false;
    }

    renderWorkspacesDropdown(wasSelected ? '' : (sel ? sel.value : ''));
    savePreferences(userPickedWorkspace);
    showToast(`Deleted "${removed.title}" workspace`);

    if (wasSelected) {
        apiSupportsV2 = false;
        currentSheet = '';
        page = 1;
        hasMore = true;
        loadedRecords = [];
        activeTopicFilter = '';
        spotlightItem = null;
        spotlightIsSurprise = false;
        qotdDismissed = false;
        updateTopicChipUI();
        renderQotdBanner();
        document.getElementById('quotes-list').innerHTML = '';
        document.getElementById('counter').innerHTML = '<span class="dot"></span> 0 / 0';
        loadRemoteSettings().finally(() => loadSheets());
    }
}

function toggleAddWorkspaceBox(forceState) {
    const box = document.getElementById('add-workspace-box');
    if (!box) return;
    const nextOpen = typeof forceState === 'boolean' ? forceState : box.style.display === 'none';
    box.style.display = nextOpen ? 'block' : 'none';
    if (nextOpen) {
        document.getElementById('new-ws-title')?.focus();
    }
}

async function addWorkspaceFromUI() {
    const titleInp = document.getElementById('new-ws-title');
    const urlInp = document.getElementById('new-ws-url');
    const title = String(titleInp?.value || '').trim();
    const url = String(urlInp?.value || '').trim();

    if (!title) {
        showToast('Enter workspace title', 'fa-triangle-exclamation');
        return;
    }
    if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(url) && !/^https?:\/\//i.test(url)) {
        showToast('Enter a valid Web App https:// URL', 'fa-triangle-exclamation');
        return;
    }

    const custom = getCustomLocalWorkspaces().filter(w => w.url !== url);
    custom.push({
        id: 'ws_custom_' + Date.now(),
        active: 'true',
        title,
        url,
        is_default: 'false',
        isCustom: true
    });
    saveCustomLocalWorkspaces(custom);

    userPickedWorkspace = true;
    renderWorkspacesDropdown(url);
    savePreferences(true);

    if (titleInp) titleInp.value = '';
    if (urlInp) urlInp.value = '';
    toggleAddWorkspaceBox(false);
    showToast(`Workspace "${title}" added!`);

    onApiChange();
}

function savePreferences(markWorkspaceCustom) {
    if (markWorkspaceCustom === true) userPickedWorkspace = true;
    const prefs = {
        apiUrl: document.getElementById('api-url').value,
        apiUrlCustom: userPickedWorkspace,
        limit: document.getElementById('page-limit').value,
        theme: document.getElementById('theme-select').value,
        prefix: document.getElementById('prefix-name').value,
        appView: !!document.getElementById('app-view-toggle')?.checked,
        feedFontSize
    };
    localStorage.setItem(window.QVConfig.PREFS_KEY, JSON.stringify(prefs));
}

function applyFeedFontSize(size) {
    feedFontSize = Math.max(14, Math.min(24, Number(size) || 17.5));
    document.documentElement.style.setProperty('--feed-font-size', `${feedFontSize}px`);
}

function adjustFeedFontSize(delta) {
    applyFeedFontSize(feedFontSize + delta);
    savePreferences();
    showToast(`Text size: ${feedFontSize}px`, 'fa-text-height');
}

function loadPreferences() {
    renderWorkspacesDropdown();
    try {
        const raw = localStorage.getItem(window.QVConfig.PREFS_KEY);
        if (!raw) return;
        const prefs = JSON.parse(raw);
        userPickedWorkspace = !!prefs.apiUrlCustom;
        if (userPickedWorkspace && prefs.apiUrl) {
            const sel = document.getElementById('api-url');
            if ([...sel.options].some(o => o.value === prefs.apiUrl)) {
                sel.value = prefs.apiUrl;
            } else {
                userPickedWorkspace = false;
            }
        }
        updateCustomWorkspacesUI();
        if (prefs.limit) document.getElementById('page-limit').value = prefs.limit;
        const themeVal = prefs.theme !== undefined ? prefs.theme : '';
        document.getElementById('theme-select').value = themeVal;
        const appViewVal = !!prefs.appView;
        const appToggle = document.getElementById('app-view-toggle');
        if (appToggle) appToggle.checked = appViewVal;
        applyBodyClasses(themeVal, appViewVal);
        if (prefs.prefix !== undefined) document.getElementById('prefix-name').value = prefs.prefix;
        if (prefs.feedFontSize) applyFeedFontSize(prefs.feedFontSize);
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

function closeOverlays() {
    document.getElementById('setup-drawer')?.classList.remove('open');
    document.getElementById('filterDrawer')?.classList.remove('open');
    const o = document.getElementById('overlay');
    if (o) o.style.display = 'none';
}

function toggleSetup(forceState) {
    const drawer = document.getElementById('setup-drawer');
    const overlay = document.getElementById('overlay');
    if (!drawer) return;
    const nextOpen = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('open');
    if (nextOpen) {
        document.getElementById('filterDrawer')?.classList.remove('open');
        drawer.classList.add('open');
        drawer.scrollTop = 0;
        if (overlay) overlay.style.display = 'block';
    } else {
        drawer.classList.remove('open');
        if (overlay && !document.getElementById('filterDrawer')?.classList.contains('open')) {
            overlay.style.display = 'none';
        }
    }
}

function saveAndSync() {
    savePreferences();
    toggleSetup(false);
    loadRemoteSettings().finally(() => loadSheets());
    showToast('Workspace synced & saved');
}

function onApiChange() {
    savePreferences(true);
    updateCustomWorkspacesUI();
    apiSupportsV2 = false;
    currentSheet = '';
    page = 1;
    hasMore = true;
    loadedRecords = [];
    activeTopicFilter = '';
    spotlightItem = null;
    spotlightIsSurprise = false;
    qotdDismissed = false;
    updateTopicChipUI();
    renderQotdBanner();
    document.getElementById('quotes-list').innerHTML = '';
    document.getElementById('counter').innerHTML = '<span class="dot"></span> 0 / 0';
    loadRemoteSettings().finally(() => loadSheets());
}

function refreshFeed() {
    loadRemoteSettings();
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
        toggleSetup(false);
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
    if (currentView === 'vault') {
        if (apiSupportsV2) {
            page = 1;
            hasMore = true;
            loadData(false);
        } else {
            renderFeedFromLoaded();
        }
    }
}

function extractRecordTags(r) {
    const main = String(r['Main Category'] || r.mainCategory || r.category || '').trim();
    const subs = String(r.Subcategories || r.subcategories || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    const list = [];
    [main, ...subs].forEach(t => {
        if (t && !list.includes(t)) list.push(t);
    });
    if (!list.length && r.types) {
        const tp = String(r.types).trim();
        if (tp) list.push(tp);
    }
    return list;
}

function getDailySpotlight(pool) {
    if (!pool.length) return null;
    const today = new Date().toISOString().slice(0, 10);
    const idx = parseInt(hashString32(today + '|' + currentSheet), 36) % pool.length;
    return pool[idx];
}

function renderQotdBanner() {
    const banner = document.getElementById('qotd-banner');
    if (!banner) return;

    if (currentView !== 'vault' || qotdDismissed || !spotlightItem) {
        banner.classList.remove('visible');
        banner.innerHTML = '';
        return;
    }

    const prefix = document.getElementById('prefix-name').value;
    const displayTxt = prefix ? `${spotlightItem.rawText}\n\n${prefix}` : spotlightItem.rawText;
    window.quoteMap.set('__spotlight__', displayTxt);
    window.itemMap.set('__spotlight__', spotlightItem);

    banner.classList.add('visible');
    banner.innerHTML = `
        <div class="qotd-header">
            <span class="qotd-badge">
                <i class="fa-solid ${spotlightIsSurprise ? 'fa-shuffle' : 'fa-sun'}"></i>
                ${spotlightIsSurprise ? 'Surprise Quote' : 'Quote of the Day'}
            </span>
            <div class="qotd-head-actions">
                <button class="qotd-mini-btn" id="qotd-shuffle-btn" title="Pick another random quote">
                    <i class="fa-solid fa-dice"></i> Shuffle
                </button>
                <button class="qotd-mini-btn" id="qotd-close-btn" title="Hide banner">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        </div>
        <div class="qotd-text"></div>
        <div class="qotd-footer">
            <button class="qotd-action" id="qotd-copy-btn"><i class="fa-solid fa-copy"></i> Copy</button>
            <button class="qotd-action primary" id="qotd-studio-btn"><i class="fa-solid fa-palette"></i> Design in Studio</button>
        </div>
    `;
    banner.querySelector('.qotd-text').textContent = displayTxt;
    banner.querySelector('#qotd-shuffle-btn').addEventListener('click', pickSurpriseQuote);
    banner.querySelector('#qotd-close-btn').addEventListener('click', dismissQotd);
    const cBtn = banner.querySelector('#qotd-copy-btn');
    cBtn.addEventListener('click', () => copyQ(cBtn, '__spotlight__'));
    banner.querySelector('#qotd-studio-btn').addEventListener('click', () => openStudio('__spotlight__'));
}

function pickSurpriseQuote() {
    const hideDone = document.getElementById('hide-updated').checked;
    const hideDel = document.getElementById('hide-deleted').checked;
    const pool = loadedRecords.filter(it => !(hideDone && it.isDone) && !(hideDel && it.isRemoved));
    if (!pool.length) {
        showToast('Load quotes first!', 'fa-circle-info');
        return;
    }
    let next = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && spotlightItem && next.key === spotlightItem.key) {
        next = pool[(pool.indexOf(next) + 1) % pool.length];
    }
    spotlightItem = next;
    spotlightIsSurprise = true;
    qotdDismissed = false;
    if (currentView !== 'vault') switchView('vault');
    renderQotdBanner();
    scrollToTop();
    showToast('Surprise quote picked!', 'fa-wand-magic-sparkles');
}

function dismissQotd() {
    qotdDismissed = true;
    renderQotdBanner();
}

function setSortOrder(order) {
    currentSort = order || 'default';
    if (currentSort === 'random') {
        randomSortSeed = String(Date.now());
    }
    if (currentView === 'saved') {
        renderSavedQuotes();
        return;
    }
    if (apiSupportsV2) {
        page = 1;
        hasMore = true;
        loadData(false);
    } else {
        renderFeedFromLoaded();
    }
}

function filterByTopic(tag) {
    activeTopicFilter = activeTopicFilter === tag ? '' : tag;
    updateTopicChipUI();
    if (currentView === 'saved') {
        renderSavedQuotes();
    } else if (apiSupportsV2) {
        page = 1;
        hasMore = true;
        loadData(false);
    } else {
        renderFeedFromLoaded();
    }
}

function clearTopicFilter() {
    activeTopicFilter = '';
    updateTopicChipUI();
    if (currentView === 'saved') {
        renderSavedQuotes();
    } else if (apiSupportsV2) {
        page = 1;
        hasMore = true;
        loadData(false);
    } else {
        renderFeedFromLoaded();
    }
}

function updateTopicChipUI() {
    const chip = document.getElementById('topic-filter-chip');
    const txt = document.getElementById('topic-chip-txt');
    if (!chip || !txt) return;
    if (activeTopicFilter) {
        txt.textContent = activeTopicFilter;
        chip.style.display = 'inline-flex';
    } else {
        chip.style.display = 'none';
    }
}

function sortItemsArray(list) {
    const arr = [...list];
    if (currentSort === 'likes') {
        arr.sort((a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0));
    } else if (currentSort === 'views') {
        arr.sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0));
    } else if (currentSort === 'newest') {
        arr.sort((a, b) => new Date(b.datetime || 0) - new Date(a.datetime || 0));
    } else if (currentSort === 'oldest') {
        arr.sort((a, b) => new Date(a.datetime || 0) - new Date(b.datetime || 0));
    } else if (currentSort === 'random') {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }
    return arr;
}

function isSettingTrue(val) {
    const v = String(val || '').trim().toLowerCase();
    return v === 'true' || v === '1' || v === 'yes' || v === 'on';
}

function isLocalHostname() {
    const h = window.location.hostname;
    return h === '127.0.0.1' || h === 'localhost' || h === '';
}

function ensureAdSenseScript() {
    const client = String(remoteSettings.ads_client_id || '').trim();
    if (!isSettingTrue(remoteSettings.ads_enabled) || !client.startsWith('ca-pub-')) return;
    if (isLocalHostname() || loadedAdsClientId === client) return;

    loadedAdsClientId = client;
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
    document.head.appendChild(s);
}

function escapeAdText(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function safeAdUrl(url) {
    const val = String(url || '').trim();
    if (!val) return '';
    if (/^(https?:\/\/|\/|icons\/|\.?\/)/i.test(val)) return val;
    return '';
}

function getActiveAdsList() {
    return (Array.isArray(remoteAdsList) ? remoteAdsList : []).filter(ad => {
        if (!ad) return false;
        const activeFlag = ad.active === undefined || ad.active === '' ? 'true' : ad.active;
        return isSettingTrue(activeFlag);
    });
}

function pickAdForSlot(activeAds, slotIndex, lastPickedId) {
    if (!activeAds || activeAds.length === 0) return null;
    if (activeAds.length === 1) return activeAds[0];

    const mode = String(remoteSettings.ads_selection_mode || 'random').trim().toLowerCase();
    if (mode === 'sequential' || mode === 'ordered') {
        return activeAds[(slotIndex - 1) % activeAds.length];
    }

    const candidates = lastPickedId
        ? activeAds.filter(a => String(a.id || '') !== String(lastPickedId))
        : activeAds;
    const pool = candidates.length > 0 ? candidates : activeAds;

    const weights = pool.map(a => Math.max(1, parseFloat(a.weight) || 1));
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let r = Math.random() * totalWeight;
    for (let i = 0; i < pool.length; i++) {
        r -= weights[i];
        if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
}

function updateAdsSettingsUI() {
    const badge = document.getElementById('ads-source-badge');
    const summary = document.getElementById('ads-summary-txt');
    const noticeEl = document.getElementById('app-notice-banner');
    const noticeTxt = document.getElementById('app-notice-txt');

    const enabled = isSettingTrue(remoteSettings.ads_enabled);
    const interval = Math.max(0, parseInt(remoteSettings.ads_interval, 10) || 0);
    const testMode = isSettingTrue(remoteSettings.ads_test_mode);
    const mode = String(remoteSettings.ads_selection_mode || 'random').trim().toLowerCase() === 'sequential' ? 'Sequential' : 'Random';
    const activeAds = getActiveAdsList();

    const adsSettingsBox = document.getElementById('ads-settings-box');
    if (adsSettingsBox) {
        adsSettingsBox.style.display = testMode ? 'flex' : 'none';
    }

    if (badge) {
        const liveSheet = settingsSource === 'sheet' || adsSource === 'sheet';
        badge.textContent = liveSheet
            ? 'Sheet Live'
            : (settingsSource === 'api-default' ? 'API Default' : 'Demo Mode');
    }
    if (summary) {
        summary.textContent = enabled && interval > 0
            ? `Every ${interval} quotes · ${activeAds.length} active ad${activeAds.length === 1 ? '' : 's'} · ${mode}`
            : 'Ads paused';
    }

    const enabledCb = document.getElementById('adm-ads-enabled');
    const intervalInp = document.getElementById('adm-ads-interval');
    const modeSel = document.getElementById('adm-ads-mode');
    const clientInp = document.getElementById('adm-ads-client');
    const slotInp = document.getElementById('adm-ads-slot');
    const testCb = document.getElementById('adm-ads-test');

    if (enabledCb) enabledCb.checked = enabled;
    if (intervalInp) intervalInp.value = String(interval || 5);
    if (modeSel) modeSel.value = mode === 'Sequential' ? 'sequential' : 'random';
    if (clientInp) clientInp.value = remoteSettings.ads_client_id || '';
    if (slotInp) slotInp.value = remoteSettings.ads_slot_id || '';
    if (testCb) testCb.checked = testMode;

    const adminControls = document.getElementById('adm-ads-editor');
    if (adminControls) {
        adminControls.style.display = isAdmin ? 'block' : 'none';
    }

    const notice = String(remoteSettings.app_notice || '').trim();
    if (noticeEl && noticeTxt) {
        if (notice) {
            noticeTxt.textContent = notice;
            noticeEl.style.display = 'flex';
        } else {
            noticeEl.style.display = 'none';
        }
    }
}

async function loadRemoteSettings() {
    const activeApi = document.getElementById('api-url')?.value || '';
    const masterApi = getMasterApiUrl();
    const candidates = [...new Set([activeApi, masterApi].filter(Boolean))];

    let chosenRes = null;
    let chosenApi = '';

    for (const url of candidates) {
        try {
            const res = await fetch(url + '?action=settings').then(r => r.json());
            if (res && res.success && res.settings) {
                if (!chosenRes) {
                    chosenRes = res;
                    chosenApi = url;
                }
                if (res.fromSheet || res.adsFromSheet) {
                    chosenRes = res;
                    chosenApi = url;
                    break;
                }
            }
        } catch (e) { }
    }

    if (chosenRes) {
        activeSettingsApiUrl = chosenApi;
        remoteSettings = { ...remoteSettings, ...chosenRes.settings };
        settingsSource = chosenRes.fromSheet ? 'sheet' : 'api-default';

        if (Array.isArray(chosenRes.ads)) {
            if (chosenRes.adsFromSheet) {
                remoteAdsList = chosenRes.ads;
                adsSource = 'sheet';
            } else if (chosenRes.ads.length > 0) {
                remoteAdsList = chosenRes.ads;
                adsSource = 'api-default';
            } else {
                remoteAdsList = [...DEFAULT_DEMO_ADS];
                adsSource = 'demo';
            }
        } else {
            remoteAdsList = [...DEFAULT_DEMO_ADS];
            adsSource = 'demo';
        }

        ensureAdSenseScript();
        updateAdsSettingsUI();
        if (currentView === 'vault' && loadedRecords.length) {
            renderFeedFromLoaded();
        }
        return;
    }

    settingsSource = 'demo';
    adsSource = 'demo';
    remoteAdsList = [...DEFAULT_DEMO_ADS];
    updateAdsSettingsUI();
}

async function saveRemoteAdsSettings() {
    if (!isAdmin) return;
    const api = activeSettingsApiUrl || getMasterApiUrl();
    const modeSel = document.getElementById('adm-ads-mode');
    const payload = {
        ads_enabled: document.getElementById('adm-ads-enabled').checked ? 'true' : 'false',
        ads_interval: String(Math.max(1, parseInt(document.getElementById('adm-ads-interval').value, 10) || 5)),
        ads_selection_mode: modeSel ? modeSel.value : (remoteSettings.ads_selection_mode || 'random'),
        ads_client_id: document.getElementById('adm-ads-client').value.trim() || 'ca-pub-3940256099942544',
        ads_slot_id: document.getElementById('adm-ads-slot').value.trim() || '6300978111',
        ads_test_mode: document.getElementById('adm-ads-test').checked ? 'true' : 'false'
    };

    remoteSettings = { ...remoteSettings, ...payload };
    settingsSource = 'sheet';
    updateAdsSettingsUI();
    if (currentView === 'vault') renderFeedFromLoaded();

    try {
        await fetch(api, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                action: 'saveSettings',
                data: payload
            })
        });
        showToast('Saved Ads config to Settings sheet!');
    } catch (e) {
        showToast('Updated locally (check GAS deploy)', 'fa-triangle-exclamation');
    }
}

function previewLocalAdsInterval(val) {
    const n = Math.max(0, parseInt(val, 10) || 0);
    remoteSettings.ads_interval = String(n);
    updateAdsSettingsUI();
    if (currentView === 'vault') renderFeedFromLoaded();
    showToast(n > 0 ? `Ad interval preview: every ${n} posts` : 'Ads hidden in preview');
}

function reshuffleAds() {
    if (currentView === 'vault' && loadedRecords.length) {
        renderFeedFromLoaded();
        showToast('Rotated dynamic ads!');
    }
}

function buildAdCard(ad, slotIndex) {
    const item = ad || {};
    const rawType = String(item.type || '').trim().toLowerCase();
    const type = rawType || (item.html ? 'html' : (item.image_url && !item.description ? 'image' : 'sponsor'));
    const interval = parseInt(remoteSettings.ads_interval, 10) || 5;
    const modeLabel = String(remoteSettings.ads_selection_mode || 'random').trim().toLowerCase() === 'sequential' ? 'Sequential' : 'Random Pick';
    const testMode = isSettingTrue(remoteSettings.ads_test_mode);

    const badgeDefaults = {
        image: 'Featured Ad',
        sponsor: 'Sponsored Post',
        html: 'Partner HTML',
        google_ads: 'Google Ad',
        adsense: 'Google Ad'
    };
    const badgeLabel = escapeAdText(item.badge || badgeDefaults[type] || 'Sponsored');
    const title = escapeAdText(item.title || '');
    const description = escapeAdText(item.description || '');
    const ctaText = escapeAdText(item.cta_text || 'Learn More');
    const linkUrl = safeAdUrl(item.link_url);
    const imageUrl = safeAdUrl(item.image_url);

    const card = document.createElement('div');
    card.className = `ad-card ad-type-${type.replace(/[^a-z0-9_-]/g, '') || 'custom'}`;
    card.dataset.adIndex = String(slotIndex);
    card.dataset.adType = type;
    if (item.id) card.dataset.adId = String(item.id);

    const headHtml = `
        <div class="ad-card-head">
            <span class="ad-badge"><i class="fa-solid fa-rectangle-ad"></i> ${badgeLabel} #${slotIndex}</span>
            <span class="ad-meta-tag">Every ${interval} posts · ${modeLabel}</span>
        </div>
    `;

    if (type === 'image' && imageUrl) {
        const imgTag = `<img class="ad-image-banner" src="${escapeAdText(imageUrl)}" alt="${title || 'Sponsored banner'}" loading="lazy">`;
        const footerHtml = (title || description || item.cta_text) ? `
            <div class="ad-image-caption">
                <div class="ad-sponsor-body">
                    ${title ? `<div class="ad-sponsor-title">${title}</div>` : ''}
                    ${description ? `<div class="ad-sponsor-desc">${description}</div>` : ''}
                </div>
                ${item.cta_text ? `<span class="ad-sponsor-cta">${ctaText} <i class="fa-solid fa-arrow-up-right-from-square"></i></span>` : ''}
            </div>` : '';

        card.innerHTML = headHtml + (linkUrl
            ? `<a class="ad-image-link" href="${escapeAdText(linkUrl)}" target="_blank" rel="noopener noreferrer">${imgTag}${footerHtml}</a>`
            : `<div class="ad-image-link">${imgTag}${footerHtml}</div>`);
        return card;
    }

    if (type === 'html' || (item.html && type !== 'google_ads' && type !== 'adsense')) {
        card.innerHTML = headHtml + `<div class="ad-html-wrap"></div>`;
        const wrap = card.querySelector('.ad-html-wrap');
        wrap.innerHTML = String(item.html || '');
        wrap.querySelectorAll('script').forEach(oldScript => {
            const newScript = document.createElement('script');
            Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
            newScript.text = oldScript.text;
            oldScript.parentNode.replaceChild(newScript, oldScript);
        });
        return card;
    }

    if (type === 'google_ads' || type === 'adsense') {
        const client = escapeAdText(String(remoteSettings.ads_client_id || 'ca-pub-3940256099942544').trim());
        const slot = escapeAdText(String(remoteSettings.ads_slot_id || '6300978111').trim());
        const format = escapeAdText(String(remoteSettings.ads_format || 'fluid').trim() || 'fluid');
        const showDemo = testMode || isLocalHostname();

        card.innerHTML = headHtml + `
            <div class="ad-slot-wrap">
                <ins class="adsbygoogle"
                    style="display:block; width:100%;"
                    data-ad-client="${client}"
                    data-ad-slot="${slot}"
                    data-ad-format="${format}"
                    data-full-width-responsive="true"
                    ${testMode ? 'data-adtest="on"' : ''}></ins>
                ${showDemo ? `
                <div class="ad-demo-box">
                    <div class="ad-demo-icon"><i class="fa-brands fa-google"></i></div>
                    <div class="ad-demo-body">
                        <div class="ad-demo-title">${title || 'Google AdSense Demo Unit'} (${testMode ? 'Test ID' : 'Local Preview'})</div>
                        <div class="ad-demo-sub">Client: <code>${client}</code> · Slot: <code>${slot}</code></div>
                    </div>
                    <span class="ad-demo-cta">Ad</span>
                </div>` : ''}
            </div>
        `;

        if (!isLocalHostname()) {
            try {
                (window.adsbygoogle = window.adsbygoogle || []).push({});
            } catch (e) { }
        }
        return card;
    }

    // Default / 'sponsor' / custom structured post
    const thumbHtml = imageUrl
        ? `<img class="ad-sponsor-thumb" src="${escapeAdText(imageUrl)}" alt="${title || 'Sponsor'}" loading="lazy">`
        : `<div class="ad-demo-icon"><i class="fa-solid fa-bullhorn"></i></div>`;

    const actionHtml = linkUrl
        ? `<a class="ad-sponsor-cta" href="${escapeAdText(linkUrl)}" target="_blank" rel="noopener noreferrer">${ctaText} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>`
        : `<span class="ad-demo-cta">${ctaText}</span>`;

    card.innerHTML = headHtml + `
        <div class="ad-sponsor-card">
            ${thumbHtml}
            <div class="ad-sponsor-body">
                ${title ? `<div class="ad-sponsor-title">${title}</div>` : ''}
                ${description ? `<div class="ad-sponsor-desc">${description}</div>` : ''}
            </div>
            ${actionHtml}
        </div>
    `;
    return card;
}

function renderFeedFromLoaded() {
    const container = document.getElementById('quotes-list');
    container.innerHTML = '';

    const prefix = document.getElementById('prefix-name').value;
    const hideDone = document.getElementById('hide-updated').checked;
    const hideDel = document.getElementById('hide-deleted').checked;
    const savedMap = getSavedMap();

    let list = loadedRecords.filter(it => {
        if (hideDone && it.isDone) return false;
        if (hideDel && it.isRemoved) return false;
        if (activeTopicFilter) {
            const match = (it.tags || []).some(t => t.toLowerCase() === activeTopicFilter.toLowerCase());
            if (!match) return false;
        }
        return true;
    });

    if (!(apiSupportsV2 && currentSort === 'random')) {
        list = sortItemsArray(list);
    }

    const adsEnabled = isSettingTrue(remoteSettings.ads_enabled);
    const adsInterval = Math.max(0, parseInt(remoteSettings.ads_interval, 10) || 0);
    const maxAds = Math.max(1, parseInt(remoteSettings.ads_max_per_page, 10) || 6);
    const activeAds = getActiveAdsList();
    let adsRendered = 0;
    let lastAdId = null;

    list.forEach((it, idx) => {
        const text = prefix ? `${it.rawText}\n\n${prefix}` : it.rawText;
        window.quoteMap.set(it.rowNum, text);
        window.urlMap.set(it.rowNum, it.tweetURL || '');
        window.stateMap.set(it.rowNum, { isDone: it.isDone, isRemoved: it.isRemoved });
        window.itemMap.set(it.rowNum, {
            key: it.key,
            text: it.rawText,
            author: it.author || '',
            datetime: it.datetime,
            likes: it.likes,
            views: it.views,
            tweetURL: it.tweetURL || '',
            tags: it.tags || [],
            sheet: it.sheet
        });

        const card = buildQuoteCard({
            rowNum: it.rowNum,
            text,
            datetime: it.datetime,
            likes: it.likes,
            views: it.views,
            tags: it.tags || [],
            isDone: it.isDone,
            isRemoved: it.isRemoved,
            isSaved: !!savedMap[it.key],
            isSavedView: false
        });
        container.appendChild(card);

        if (adsEnabled && adsInterval > 0 && activeAds.length > 0 && ((idx + 1) % adsInterval === 0) && adsRendered < maxAds) {
            adsRendered++;
            const chosenAd = pickAdForSlot(activeAds, adsRendered, lastAdId);
            if (chosenAd) {
                lastAdId = chosenAd.id || String(adsRendered);
                container.appendChild(buildAdCard(chosenAd, adsRendered));
            }
        }
    });

    renderQotdBanner();

    const visibleCount = list.length;
    document.getElementById('counter').innerHTML = `<span class="dot"></span> ${visibleCount} / ${totalServerCount || visibleCount}`;

    if (visibleCount === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-face-smile-beam"></i>
                <h4>No Quotes Found</h4>
                <p>${activeTopicFilter ? `No loaded quotes matched topic "${activeTopicFilter}".` : 'Try clearing search keywords or resetting filters!'}</p>
                <button class="btn-primary" style="width:auto; padding:10px 22px; margin:0 auto;" onclick="${activeTopicFilter ? 'clearTopicFilter()' : 'resetFilters()'}">${activeTopicFilter ? 'Clear Topic Filter' : 'Reset Filters'}</button>
            </div>`;
    }
}

async function loadData(append = false) {
    if (currentView === 'saved' || !currentSheet || isLoading || (!hasMore && append)) return;
    isLoading = true;
    document.getElementById('loader').style.display = 'block';
    document.getElementById('load-more-wrap').style.display = 'none';

    const api = document.getElementById('api-url').value;
    const limit = parseInt(document.getElementById('page-limit').value, 10) || 24;
    const search = document.getElementById('search-input').value.trim();
    const searchAll = !!document.getElementById('search-all-toggle')?.checked;
    const from = document.getElementById('date-from').value;
    const to = document.getElementById('date-to').value;

    const hideDone = document.getElementById('hide-updated').checked;
    const hideDel = document.getElementById('hide-deleted').checked;

    let url = (search && searchAll)
        ? `${api}?searchAll=${encodeURIComponent(search)}&page=${page}&limit=${limit}`
        : `${api}?sheet=${encodeURIComponent(currentSheet)}&page=${page}&limit=${limit}`;

    if (search && !searchAll) url += `&contains=${encodeURIComponent(search)}`;
    if (selectedMonth) url += `&month=${selectedMonth}`;
    if (from && to) url += `&from=${from}&to=${to}`;
    if (!hideDel && isAdmin) url += '&includeRemoved=1';

    if (apiSupportsV2) {
        if (hideDone) url += '&hideDone=1';
        if (activeTopicFilter) url += `&topic=${encodeURIComponent(activeTopicFilter)}`;
        if (currentSort && currentSort !== 'default') {
            url += `&sort=${encodeURIComponent(currentSort)}`;
            if (currentSort === 'random') url += `&seed=${encodeURIComponent(randomSortSeed)}`;
        }
    }

    try {
        const res = await fetch(url).then(r => r.json());
        if (Number(res.apiVersion || 1) >= 2) {
            apiSupportsV2 = true;
        }
        const data = res.data || [];

        if (!append) {
            loadedRecords = [];
            window.quoteMap.clear();
            window.urlMap.clear();
            window.stateMap.clear();
            window.itemMap.clear();
        }

        const existingKeys = new Set(loadedRecords.map(x => x.key));

        data.forEach((r, idx) => {
            const rawText = r.content || r.quote || '';
            const rowNum = r._rowNumber ?? (page * 1000 + idx);
            const rowSheet = r._sheetName || currentSheet;
            const isDone = String(r.xupdate || '').trim().toUpperCase() === 'DONE';
            const isRemoved = String(r.Remove || r.remove || '').trim().toLowerCase() === 'remove';
            const itemKey = getQuoteKey(r.tweetURL, rowNum, rawText, rowSheet);
            if (existingKeys.has(itemKey)) return;
            existingKeys.add(itemKey);

            loadedRecords.push({
                key: itemKey,
                rowNum,
                rawText,
                author: r.author || '',
                datetime: r.datetime,
                likes: Number(r.likes) || 0,
                views: Number(r.views) || 0,
                tweetURL: r.tweetURL || '',
                tags: extractRecordTags(r),
                isDone,
                isRemoved,
                sheet: rowSheet
            });
        });

        totalServerCount = res.total || loadedRecords.length;

        if (!append && !spotlightIsSurprise) {
            const hideDone = document.getElementById('hide-updated').checked;
            const pool = loadedRecords.filter(it => !(hideDone && it.isDone) && !(hideDel && it.isRemoved));
            spotlightItem = getDailySpotlight(pool);
        }

        renderFeedFromLoaded();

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

function buildQuoteCard({ rowNum, text, datetime, likes, views, tags = [], isDone, isRemoved, isSaved, isSavedView, savedKey }) {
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
        <div class="quote-tags" style="display:none;"></div>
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

    const tagsBox = card.querySelector('.quote-tags');
    if (tags && tags.length) {
        tagsBox.style.display = 'flex';
        tags.slice(0, 4).forEach(t => {
            const tagBtn = document.createElement('button');
            tagBtn.className = 'topic-tag' + (activeTopicFilter.toLowerCase() === t.toLowerCase() ? ' active' : '');
            tagBtn.innerHTML = `<i class="fa-solid fa-tag" style="font-size:9px;"></i> `;
            tagBtn.appendChild(document.createTextNode(t));
            tagBtn.addEventListener('click', () => filterByTopic(t));
            tagsBox.appendChild(tagBtn);
        });
    }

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
    renderQotdBanner();
    const container = document.getElementById('quotes-list');
    container.innerHTML = '';
    const saved = getSavedMap();
    const prefix = document.getElementById('prefix-name').value;
    const search = document.getElementById('search-input').value.trim().toLowerCase();

    let items = Object.entries(saved).map(([key, item]) => ({ ...item, _savedKey: key }));
    if (search) {
        items = items.filter((item) => (item.text || '').toLowerCase().includes(search));
    }
    if (activeTopicFilter) {
        items = items.filter((item) => (item.tags || []).some(t => t.toLowerCase() === activeTopicFilter.toLowerCase()));
    }

    if (currentSort === 'default') {
        items.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    } else {
        items = sortItemsArray(items);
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

    if (items.length > 0) {
        const bar = document.createElement('div');
        bar.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; padding:0 4px; flex-wrap:wrap;';
        bar.innerHTML = `<span style="font-size:12px; font-weight:800; color:var(--text-dim);">⭐ ${items.length} Favorite Quotes</span>`;
        const rightBtns = document.createElement('div');
        rightBtns.style.cssText = 'display:flex; gap:6px; align-items:center;';
        const batchBtn = document.createElement('button');
        batchBtn.className = 'mini-pill';
        batchBtn.style.cssText = 'padding:5px 11px; font-size:11px; color:var(--blue);';
        batchBtn.innerHTML = '<i class="fa-solid fa-layer-group"></i> Batch Export';
        batchBtn.addEventListener('click', () => window.openBatchExport && window.openBatchExport('saved'));
        rightBtns.appendChild(batchBtn);
        if (items.length > 1) {
            const clr = document.createElement('button');
            clr.className = 'mini-pill';
            clr.style.cssText = 'padding:5px 11px; font-size:11px; color:var(--red);';
            clr.innerHTML = '<i class="fa-solid fa-trash"></i> Clear All';
            clr.addEventListener('click', clearAllSaved);
            rightBtns.appendChild(clr);
        }
        bar.appendChild(rightBtns);
        container.appendChild(bar);
    }

    items.forEach((item) => {
        const key = item._savedKey;
        const fullText = prefix ? `${item.text}\n\n${prefix}` : item.text;
        window.quoteMap.set(key, fullText);
        window.itemMap.set(key, item);
        const card = buildQuoteCard({
            rowNum: key,
            text: fullText,
            datetime: item.datetime,
            likes: item.likes || 0,
            views: item.views || 0,
            tags: item.tags || [],
            isDone: false,
            isRemoved: false,
            isSaved: true,
            isSavedView: true,
            savedKey: key
        });
        container.appendChild(card);
    });
}

function getBatchCandidates(source = 'feed') {
    const prefix = document.getElementById('prefix-name').value;
    if (source === 'saved') {
        const saved = getSavedMap();
        return Object.entries(saved)
            .sort((a, b) => (b[1].savedAt || 0) - (a[1].savedAt || 0))
            .map(([key, item]) => ({
                key,
                text: prefix ? `${item.text}\n\n${prefix}` : item.text,
                author: item.author || ''
            }));
    }
    const hideDone = document.getElementById('hide-updated').checked;
    const hideDel = document.getElementById('hide-deleted').checked;
    return loadedRecords
        .filter(it => !(hideDone && it.isDone) && !(hideDel && it.isRemoved))
        .map(it => ({
            key: it.key,
            text: prefix ? `${it.rawText}\n\n${prefix}` : it.rawText,
            author: it.author || ''
        }));
}

async function toggleState(btn, rowNumber, col, targetVal) {
    if (!isAdmin) return;
    const apiUrl = document.getElementById('api-url').value;
    const tweetURL = window.urlMap.get(rowNumber) || '';
    const itemInfo = window.itemMap.get(rowNumber);
    const targetSheet = (itemInfo && itemInfo.sheet) ? itemInfo.sheet : currentSheet;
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
                sheet: targetSheet,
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
    activeTopicFilter = '';
    currentSort = 'default';
    const sortSel = document.getElementById('sort-select');
    if (sortSel) sortSel.value = 'default';
    updateTopicChipUI();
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
    document.getElementById('setup-drawer')?.classList.remove('open');
    const isOpen = d.classList.toggle('open');
    o.style.display = isOpen ? 'block' : 'none';
}

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function initApp() {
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
    loadRemoteSettings();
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
window.setSortOrder = setSortOrder;
window.adjustFeedFontSize = adjustFeedFontSize;
window.pickSurpriseQuote = pickSurpriseQuote;
window.clearTopicFilter = clearTopicFilter;
window.getBatchCandidates = getBatchCandidates;
window.saveRemoteAdsSettings = saveRemoteAdsSettings;
window.previewLocalAdsInterval = previewLocalAdsInterval;
window.reshuffleAds = reshuffleAds;
window.loadRemoteSettings = loadRemoteSettings;
window.toggleAddWorkspaceBox = toggleAddWorkspaceBox;
window.addWorkspaceFromUI = addWorkspaceFromUI;
window.deleteCustomWorkspace = deleteCustomWorkspace;
window.closeOverlays = closeOverlays;
window.addEventListener('DOMContentLoaded', initApp);
