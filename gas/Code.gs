/**
 * =================================================================
 *  QuoteVault Google Apps Script API (v2)
 *  Supports:
 *   - Server-side Sorting: sort=newest|oldest|likes|views|random|<col> & order=asc|desc
 *   - Smart Filters: contains, topic, hideDone=1, includeRemoved=1, month, year, from, to
 *   - Global Search across all sheets: searchAll=...
 *   - Extra Endpoints: action=sheets|columns|categories|topics|qotd|stats
 *   - Full CRUD: doPost (update, delete, insert), doPut, doDelete
 * =================================================================
 */

const API_VERSION = 2;
const SETTINGS_SHEET_NAME = "Settings";
const ADS_SHEET_NAME = "Ads";

const SYSTEM_SHEETS = new Set([
  "Master_Merged_Sheet", "Subscribers", "History",
  "AffiliateLinks", "Settings", "Ads", "Index", "Config"
]);

const DEFAULT_SETTINGS_ROWS = [
  ["ads_enabled", "true", "Show dynamic ads between quotes (true / false)"],
  ["ads_interval", "5", "Show 1 ad after every N quote posts (e.g. 5 or 10)"],
  ["ads_selection_mode", "random", "Pick order across active Ads: random or sequential"],
  ["ads_client_id", "ca-pub-3940256099942544", "Demo Test Google AdSense Publisher ID (ca-pub-XXXXXXXXXXXXXXXX)"],
  ["ads_slot_id", "6300978111", "Demo Test Google AdSense Slot ID"],
  ["ads_format", "fluid", "AdSense format (fluid / auto / rectangle)"],
  ["ads_test_mode", "true", "Enable data-adtest=on & local demo preview (set false in production)"],
  ["ads_max_per_page", "6", "Maximum number of ads displayed in the feed at once"],
  ["app_notice", "", "Optional announcement banner shown at top of feed"]
];

const ADS_HEADERS = [
  "id", "active", "type", "title", "description",
  "image_url", "link_url", "cta_text", "html", "badge", "weight"
];

const DEFAULT_ADS_ROWS = [
  [
    "ad_img_1", "true", "image",
    "QuoteVault Studio — Words Into Art",
    "Design colorful quote cards with stickers & frames",
    "icons/social/share-1200x630.png",
    "https://dhiyakanani8.github.io/quote/",
    "Open Studio",
    "",
    "Featured Banner",
    1
  ],
  [
    "ad_sponsor_1", "true", "sponsor",
    "Create Daily Gujarati Status Cards",
    "Pick any quote, customize fonts, add sparkles & export 4x HD PNG images for WhatsApp and Instagram!",
    "icons/logo-only/logo-128.png",
    "https://dhiyakanani8.github.io/quote/",
    "Try Now",
    "",
    "Sponsored Post",
    1
  ],
  [
    "ad_html_1", "true", "html",
    "Custom HTML Promo",
    "",
    "",
    "https://dhiyakanani8.github.io/quote/",
    "",
    "<div style=\"padding:14px;border-radius:16px;background:linear-gradient(135deg,#062A66,#E76800);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:12px;\"><div><div style=\"font-size:11px;font-weight:800;color:#FFCB12;text-transform:uppercase;\">Partner Spotlight</div><div style=\"font-size:14px;font-weight:800;margin-top:2px;\">Share Inspiring Thoughts Every Day</div><div style=\"font-size:11.5px;opacity:0.9;margin-top:2px;\">100% custom HTML ad slot from Google Sheets</div></div><a href=\"https://dhiyakanani8.github.io/quote/\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"background:#FFCB12;color:#062A66;padding:8px 12px;border-radius:10px;font-size:11.5px;font-weight:900;text-decoration:none;white-space:nowrap;\">Explore</a></div>",
    "HTML Ad",
    1
  ],
  [
    "ad_google_1", "true", "google_ads",
    "Google AdSense Demo Unit",
    "Uses ads_client_id & ads_slot_id from Settings (or override in html/link_url)",
    "",
    "",
    "",
    "",
    "Google Ad",
    1
  ]
];

/**
 * Optimized GET: Handle Data Retrieval, Filters, Sorting, Pagination, Global Search & Metadata
 */
function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const params = (e && e.parameter) ? e.parameter : {};

    // Quick Sheet List for Website Tabs
    if (params.action === "sheets") {
      const publicSheets = ss.getSheets()
        .map(s => s.getName())
        .filter(name => !SYSTEM_SHEETS.has(name));
      return jsonResponse_(publicSheets);
    }

    // Read App Settings + Dynamic Ads List from "Settings" and "Ads" Sheets
    if (params.action === "settings") {
      return jsonResponse_(readSettingsPayload_(ss));
    }

    // Read only active Ads list from "Ads" Sheet
    if (params.action === "ads") {
      return jsonResponse_(readAdsPayload_(ss));
    }

    // Initialize "Settings" & "Ads" Sheets with Demo Config if missing
    if (params.action === "initSettings") {
      ensureSettingsSheet_(ss);
      ensureAdsSheet_(ss);
      return jsonResponse_(readSettingsPayload_(ss));
    }

    // --- 1. GLOBAL SEARCH ACROSS ALL PUBLIC SHEETS ---
    if (params.searchAll) {
      const query = String(params.searchAll).trim().toLowerCase();
      const sheets = ss.getSheets();
      let globalResults = [];

      sheets.forEach(sheet => {
        const sheetName = sheet.getName();
        if (SYSTEM_SHEETS.has(sheetName)) return;

        const data = sheet.getDataRange().getValues();
        if (data.length < 2) return;

        const headers = data[0];
        const rows = extractRecords_(data, headers, {
          includeRemoved: params.includeRemoved === "1" || params.includeRemoved === "true",
          hideDone: params.hideDone === "1" || params.hideDone === "true",
          contains: query,
          sheetName: sheetName
        });

        globalResults = globalResults.concat(rows);
      });

      globalResults = applyFiltersAndSort_(globalResults, params);
      return paginateAndSend_(globalResults, params);
    }

    // --- 2. RESOLVE SHEET ---
    let sheetName = params.sheet;
    if (!sheetName && (params.action === "qotd" || params.action === "stats" || params.action === "topics")) {
      const firstPublic = ss.getSheets().find(s => !SYSTEM_SHEETS.has(s.getName()));
      if (firstPublic) sheetName = firstPublic.getName();
    }

    if (!sheetName) {
      return jsonResponse_({ success: false, apiVersion: API_VERSION, message: "sheet parameter required" });
    }

    if (SYSTEM_SHEETS.has(sheetName)) {
      return jsonResponse_({ success: false, apiVersion: API_VERSION, message: "Access denied" });
    }

    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      return jsonResponse_({ success: false, apiVersion: API_VERSION, message: "Sheet not found" });
    }

    const fullData = sheet.getDataRange().getValues();
    if (fullData.length < 2) {
      return jsonResponse_({ success: true, apiVersion: API_VERSION, total: 0, page: 1, limit: 12, data: [] });
    }

    const headers = fullData[0];

    // Metadata: Columns
    if (params.action === "columns") {
      return jsonResponse_(headers);
    }

    const includeRemoved = (params.includeRemoved === "1" || params.includeRemoved === "true");
    const hideDone = (params.hideDone === "1" || params.hideDone === "true");

    // Extract active/filtered rows
    let records = extractRecords_(fullData, headers, {
      includeRemoved: includeRemoved,
      hideDone: hideDone,
      contains: params.contains ? String(params.contains).trim().toLowerCase() : "",
      sheetName: ""
    });

    // Metadata: Categories / Topics
    if (params.action === "categories" || params.action === "topics") {
      const topicCounts = {};
      records.forEach(r => {
        getRecordTopics_(r).forEach(t => {
          topicCounts[t] = (topicCounts[t] || 0) + 1;
        });
      });
      if (params.action === "categories") {
        return jsonResponse_(Object.keys(topicCounts).sort());
      }
      const topics = Object.keys(topicCounts)
        .map(name => ({ name: name, count: topicCounts[name] }))
        .sort((a, b) => b.count - a.count);
      return jsonResponse_({ success: true, apiVersion: API_VERSION, sheet: sheetName, topics: topics });
    }

    // Service: Quote of the Day (Deterministic per date + sheet)
    if (params.action === "qotd") {
      const activeOnly = records.filter(r => String(r.xupdate || "").trim().toUpperCase() !== "DONE");
      const pool = activeOnly.length ? activeOnly : records;
      if (!pool.length) {
        return jsonResponse_({ success: true, apiVersion: API_VERSION, data: null });
      }
      const today = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), "yyyy-MM-dd");
      const idx = seededHash_(today + "|" + sheetName) % pool.length;
      return jsonResponse_({
        success: true,
        apiVersion: API_VERSION,
        date: today,
        sheet: sheetName,
        data: pool[idx]
      });
    }

    // Service: Sheet Statistics
    if (params.action === "stats") {
      const allRows = extractRecords_(fullData, headers, {
        includeRemoved: true,
        hideDone: false,
        contains: "",
        sheetName: ""
      });
      const removeColIdx = findHeaderIdx_(headers, "remove");
      let doneCount = 0;
      let removedCount = 0;
      const topicSet = new Set();

      allRows.forEach(r => {
        const remVal = removeColIdx > -1 ? String(r[headers[removeColIdx]] || "").trim().toLowerCase() : "";
        const isRem = remVal === "remove" || remVal === "removed" || remVal === "yes" || remVal === "deleted";
        if (isRem) removedCount++;
        if (String(r.xupdate || "").trim().toUpperCase() === "DONE") doneCount++;
        getRecordTopics_(r).forEach(t => topicSet.add(t));
      });

      return jsonResponse_({
        success: true,
        apiVersion: API_VERSION,
        sheet: sheetName,
        total: allRows.length,
        active: allRows.length - removedCount,
        done: doneCount,
        removed: removedCount,
        topicsCount: topicSet.size
      });
    }

    // Apply Date Filters, Topic Filters, Column Filters & Sorting
    records = applyFiltersAndSort_(records, params);

    return paginateAndSend_(records, params);

  } catch (err) {
    return jsonResponse_({ success: false, apiVersion: API_VERSION, error: err.toString() });
  }
}

/**
 * POST: Handles Instant Update, Delete, and Insert
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ success: false, apiVersion: API_VERSION, message: "No post data received" });
    }

    const body = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // SAVE SETTINGS ACTION (writes key/value pairs to "Settings" sheet)
    if (body.action === "saveSettings") {
      const settingsSheet = ensureSettingsSheet_(ss);
      const updates = body.data || {};
      const existing = settingsSheet.getDataRange().getValues();
      const keyMap = new Map();
      for (let r = 1; r < existing.length; r++) {
        const k = String(existing[r][0] || "").trim();
        if (k) keyMap.set(k, r + 1);
      }

      Object.keys(updates).forEach(k => {
        const val = updates[k] === undefined || updates[k] === null ? "" : String(updates[k]);
        if (keyMap.has(k)) {
          settingsSheet.getRange(keyMap.get(k), 2).setValue(val);
        } else {
          settingsSheet.appendRow([k, val, "Custom setting"]);
        }
      });

      return jsonResponse_({
        success: true,
        apiVersion: API_VERSION,
        message: "Settings updated",
        settings: readSettingsPayload_(ss).settings
      });
    }

    const sheet = ss.getSheetByName(body.sheet);

    if (!sheet) return jsonResponse_({ success: false, apiVersion: API_VERSION, message: "Sheet not found" });

    const values = sheet.getDataRange().getValues();
    const headers = values[0];

    const getColIndex = (colName) => findHeaderIdx_(headers, colName);

    const resolveTargetRow = () => {
      if (body.rowNumber && Number(body.rowNumber) > 1 && Number(body.rowNumber) <= values.length) {
        return Number(body.rowNumber);
      }
      if (body.where) {
        const whereKey = Object.keys(body.where)[0];
        const whereValue = String(body.where[whereKey] || "").trim();
        const searchColIdx = getColIndex(whereKey);
        if (searchColIdx > -1 && whereValue) {
          for (let r = 1; r < values.length; r++) {
            if (String(values[r][searchColIdx]).trim() === whereValue) {
              return r + 1;
            }
          }
        }
      }
      return -1;
    };

    // UPDATE ACTION
    if (body.action === "update") {
      const targetRowIndex = resolveTargetRow();
      if (targetRowIndex === -1) {
        return jsonResponse_({ success: false, apiVersion: API_VERSION, message: "Record not found to update" });
      }

      Object.keys(body.data || {}).forEach(key => {
        const hIndex = getColIndex(key);
        if (hIndex > -1) {
          sheet.getRange(targetRowIndex, hIndex + 1).setValue(body.data[key]);
        }
      });

      return jsonResponse_({ success: true, apiVersion: API_VERSION, message: `Row ${targetRowIndex} updated successfully` });
    }

    // DELETE ACTION
    if (body.action === "delete") {
      const targetRowIndex = resolveTargetRow();
      if (targetRowIndex > -1) {
        sheet.deleteRow(targetRowIndex);
        return jsonResponse_({ success: true, apiVersion: API_VERSION, message: `Row ${targetRowIndex} deleted successfully` });
      }
      return jsonResponse_({ success: false, apiVersion: API_VERSION, message: "Record not found to delete" });
    }

    // INSERT ACTION
    const row = headers.map(h => (body.data && body.data[h] !== undefined) ? body.data[h] : "");
    sheet.appendRow(row);
    return jsonResponse_({ success: true, apiVersion: API_VERSION, message: "Record inserted" });

  } catch (err) {
    return jsonResponse_({ success: false, apiVersion: API_VERSION, error: err.toString() });
  }
}

function doPut(e) {
  return doPost(e);
}

function doDelete(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    body.action = "delete";
    e.postData.contents = JSON.stringify(body);
    return doPost(e);
  } catch (err) {
    return jsonResponse_({ success: false, apiVersion: API_VERSION, error: err.toString() });
  }
}

/**
 * =================================================================
 *                 2. PRIVATE API HELPER FUNCTIONS
 * =================================================================
 */

function findHeaderIdx_(headers, colName) {
  const target = String(colName || "").trim().toLowerCase();
  return headers.findIndex(h => String(h).trim().toLowerCase() === target);
}

function isRowRemoved_(row, removeColIdx) {
  if (removeColIdx === -1) return false;
  const val = String(row[removeColIdx] || "").trim().toLowerCase();
  return val === "remove" || val === "removed" || val === "yes" || val === "deleted";
}

function extractRecords_(fullData, headers, opts) {
  const removeColIdx = findHeaderIdx_(headers, "remove");
  const xupdateColIdx = findHeaderIdx_(headers, "xupdate");
  const records = [];

  for (let r = 1; r < fullData.length; r++) {
    const row = fullData[r];

    if (!opts.includeRemoved && isRowRemoved_(row, removeColIdx)) {
      continue;
    }

    if (opts.hideDone && xupdateColIdx > -1) {
      if (String(row[xupdateColIdx] || "").trim().toUpperCase() === "DONE") {
        continue;
      }
    }

    if (opts.contains) {
      const isMatch = row.some(cell => String(cell).toLowerCase().includes(opts.contains));
      if (!isMatch) continue;
    }

    const obj = { _rowNumber: r + 1 };
    if (opts.sheetName) obj._sheetName = opts.sheetName;
    headers.forEach((header, i) => { obj[header] = row[i]; });
    records.push(obj);
  }

  return records;
}

function getRecordTopics_(r) {
  const list = [];
  const main = String(r["Main Category"] || r.mainCategory || r.category || "").trim();
  const subs = String(r.Subcategories || r.subcategories || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);

  [main, ...subs].forEach(t => {
    if (t && !list.includes(t)) list.push(t);
  });

  if (!list.length && r.types) {
    const tp = String(r.types).trim();
    if (tp) list.push(tp);
  }
  return list;
}

function applyFiltersAndSort_(records, params) {
  let list = records;

  // Date Filters
  if (params.month || params.year || (params.from && params.to)) {
    const start = params.from ? new Date(params.from + "T00:00:00") : null;
    const end = params.to ? new Date(params.to + "T23:59:59.999") : null;

    list = list.filter(r => {
      const d = new Date(r.datetime);
      if (isNaN(d.getTime())) return false;
      if (params.month && (d.getMonth() + 1) !== Number(params.month)) return false;
      if (params.year && d.getFullYear() !== Number(params.year)) return false;
      if (start && end && (d < start || d > end)) return false;
      return true;
    });
  }

  // Topic / Category Filter
  if (params.topic) {
    const targetTopic = String(params.topic).trim().toLowerCase();
    list = list.filter(r => getRecordTopics_(r).some(t => t.toLowerCase() === targetTopic));
  }

  // Dynamic Column Filters
  const skip = new Set([
    "sheet", "page", "limit", "sort", "order", "contains",
    "month", "year", "from", "to", "random", "latest",
    "action", "searchAll", "includeRemoved", "hideDone",
    "topic", "seed"
  ]);
  const filterKeys = Object.keys(params).filter(k => !skip.has(k));
  if (filterKeys.length > 0) {
    list = list.filter(record =>
      filterKeys.every(key => String(record[key]) === String(params[key]))
    );
  }

  // Sorting & Randomization
  const sortMode = String(params.sort || "").trim().toLowerCase();
  const orderMode = String(params.order || "").trim().toLowerCase();

  if (params.latest) {
    list.sort((a, b) => getTimeSafe_(b.datetime, -Infinity) - getTimeSafe_(a.datetime, -Infinity));
    list = list.slice(0, Number(params.latest));
  } else if (sortMode === "newest" || sortMode === "latest") {
    list.sort((a, b) => getTimeSafe_(b.datetime, -Infinity) - getTimeSafe_(a.datetime, -Infinity));
  } else if (sortMode === "oldest") {
    list.sort((a, b) => getTimeSafe_(a.datetime, Infinity) - getTimeSafe_(b.datetime, Infinity));
  } else if (sortMode === "likes" || sortMode === "views" || sortMode === "reposts") {
    const dir = orderMode === "asc" ? 1 : -1;
    list.sort((a, b) => dir * ((Number(a[sortMode]) || 0) - (Number(b[sortMode]) || 0)));
  } else if (sortMode === "random") {
    list = shuffle_(list, params.seed);
  } else if (params.sort) {
    const col = params.sort;
    const dir = orderMode === "desc" ? -1 : 1;
    list.sort((a, b) => compareValues_(a[col], b[col]) * dir);
  }

  if (params.random && sortMode !== "random") {
    list = shuffle_(list, params.seed);
    const n = Number(params.random);
    if (!isNaN(n) && n > 0 && params.random !== "true") {
      list = list.slice(0, n);
    }
  }

  return list;
}

function getTimeSafe_(val, fallback) {
  if (!val) return fallback;
  const t = new Date(val).getTime();
  return isNaN(t) ? fallback : t;
}

function compareValues_(a, b) {
  if (a === b) return 0;
  if (a === undefined || a === null || a === "") return 1;
  if (b === undefined || b === null || b === "") return -1;

  const numA = Number(a);
  const numB = Number(b);
  if (!isNaN(numA) && !isNaN(numB)) {
    return numA - numB;
  }

  const timeA = (a instanceof Date) ? a.getTime() : NaN;
  const timeB = (b instanceof Date) ? b.getTime() : NaN;
  if (!isNaN(timeA) && !isNaN(timeB)) {
    return timeA - timeB;
  }

  return String(a).localeCompare(String(b));
}

function seededHash_(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function paginateAndSend_(data, params) {
  const page = Math.max(1, Number(params.page || 1));
  const limit = Math.max(1, Number(params.limit || data.length || 12));
  const start = (page - 1) * limit;

  return jsonResponse_({
    success: true,
    apiVersion: API_VERSION,
    total: data.length,
    page: page,
    limit: limit,
    data: data.slice(start, start + limit)
  });
}

function shuffle_(array, seed) {
  const arr = array.slice();
  if (seed !== undefined && seed !== null && String(seed) !== "") {
    let s = seededHash_(String(seed)) || 1;
    const nextRand = () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * =================================================================
 *               3. ADMIN MAINTENANCE & CLEANING TOOLS
 * =================================================================
 */

function getDefaultSettingsMap_() {
  const map = {};
  DEFAULT_SETTINGS_ROWS.forEach(([k, v]) => { map[k] = v; });
  return map;
}

function getDefaultAdsList_() {
  return DEFAULT_ADS_ROWS.map(row => {
    const obj = {};
    ADS_HEADERS.forEach((h, i) => { obj[h] = row[i]; });
    return obj;
  });
}

function readAdsPayload_(ss) {
  const sheet = ss.getSheetByName(ADS_SHEET_NAME);
  if (!sheet) {
    return {
      success: true,
      apiVersion: API_VERSION,
      fromSheet: false,
      ads: getDefaultAdsList_()
    };
  }

  const values = sheet.getDataRange().getValues();
  if (values.length < 2) {
    return {
      success: true,
      apiVersion: API_VERSION,
      fromSheet: true,
      ads: []
    };
  }

  const headers = values[0].map(h => String(h || "").trim().toLowerCase());
  const ads = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const obj = {};
    headers.forEach((h, i) => {
      if (h) obj[h] = row[i] === undefined || row[i] === null ? "" : row[i];
    });
    const activeVal = String(obj.active !== undefined ? obj.active : "true").trim().toLowerCase();
    if (activeVal === "false" || activeVal === "0" || activeVal === "no" || activeVal === "off") {
      continue;
    }
    if (!obj.type && !obj.html && !obj.image_url && !obj.title) continue;
    ads.push(obj);
  }

  return {
    success: true,
    apiVersion: API_VERSION,
    fromSheet: true,
    ads: ads
  };
}

function readSettingsPayload_(ss) {
  const defaults = getDefaultSettingsMap_();
  const adsPayload = readAdsPayload_(ss);
  const sheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
  if (!sheet) {
    return {
      success: true,
      apiVersion: API_VERSION,
      fromSheet: false,
      settings: defaults,
      adsFromSheet: adsPayload.fromSheet,
      ads: adsPayload.ads
    };
  }

  const values = sheet.getDataRange().getValues();
  const settings = Object.assign({}, defaults);
  for (let r = 1; r < values.length; r++) {
    const k = String(values[r][0] || "").trim();
    if (!k) continue;
    settings[k] = values[r][1] === undefined || values[r][1] === null ? "" : String(values[r][1]).trim();
  }

  return {
    success: true,
    apiVersion: API_VERSION,
    fromSheet: true,
    settings: settings,
    adsFromSheet: adsPayload.fromSheet,
    ads: adsPayload.ads
  };
}

function ensureAdsSheet_(ss) {
  let sheet = ss.getSheetByName(ADS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ADS_SHEET_NAME);
    sheet.getRange(1, 1, 1, ADS_HEADERS.length).setValues([ADS_HEADERS]);
    sheet.getRange(1, 1, 1, ADS_HEADERS.length).setFontWeight("bold").setBackground("#E76800").setFontColor("#FFFFFF");
    sheet.getRange(2, 1, DEFAULT_ADS_ROWS.length, ADS_HEADERS.length).setValues(DEFAULT_ADS_ROWS);
    sheet.setFrozenRows(1);
    return sheet;
  }
  return sheet;
}

function ensureSettingsSheet_(ss) {
  let sheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SETTINGS_SHEET_NAME);
    sheet.getRange(1, 1, 1, 3).setValues([["key", "value", "description"]]);
    sheet.getRange(1, 1, 1, 3).setFontWeight("bold").setBackground("#062A66").setFontColor("#FFFFFF");
    sheet.getRange(2, 1, DEFAULT_SETTINGS_ROWS.length, 3).setValues(DEFAULT_SETTINGS_ROWS);
    sheet.setFrozenRows(1);
    return sheet;
  }

  const values = sheet.getDataRange().getValues();
  if (values.length === 0) {
    sheet.getRange(1, 1, 1, 3).setValues([["key", "value", "description"]]);
    sheet.getRange(2, 1, DEFAULT_SETTINGS_ROWS.length, 3).setValues(DEFAULT_SETTINGS_ROWS);
    return sheet;
  }

  const existingKeys = new Set();
  for (let r = 1; r < values.length; r++) {
    const k = String(values[r][0] || "").trim();
    if (k) existingKeys.add(k);
  }

  DEFAULT_SETTINGS_ROWS.forEach(([k, v, desc]) => {
    if (!existingKeys.has(k)) {
      sheet.appendRow([k, v, desc]);
    }
  });
  return sheet;
}

/**
 * Run this once in Google Apps Script editor to create BOTH "Settings" and "Ads" tabs
 * with dynamic post-interval config and demo HTML / Image / Sponsor / Google Ads rows.
 */
function setupSettingsSheetWithDemoAds() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSettingsSheet_(ss);
  ensureAdsSheet_(ss);
  Logger.log('Settings and Ads sheets are ready with dynamic demo ads!');
}

/**
 * Inserts 'xupdate' and 'Remove' headers immediately after 'datetime'
 */
function addXupdateAndRemoveHeaders() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const EXCLUDED_SHEETS = ['Master_Merged_Sheet', 'Subscribers', 'History', 'AffiliateLinks', 'Settings', 'Index'];

  let updatedCount = 0;

  sheets.forEach(sheet => {
    const sheetName = sheet.getName();
    if (EXCLUDED_SHEETS.includes(sheetName)) return;

    const lastCol = sheet.getLastColumn();
    if (lastCol === 0) return;

    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];

    let datetimeColIdx = -1;
    for (let i = 0; i < headers.length; i++) {
      if (String(headers[i]).trim().toLowerCase() === "datetime") {
        datetimeColIdx = i + 1;
        break;
      }
    }

    if (datetimeColIdx === -1) return;

    const nextCol1 = headers[datetimeColIdx] ? String(headers[datetimeColIdx]).trim().toLowerCase() : "";
    const nextCol2 = headers[datetimeColIdx + 1] ? String(headers[datetimeColIdx + 1]).trim().toLowerCase() : "";

    if (nextCol1 === "xupdate" && nextCol2 === "remove") return;

    sheet.insertColumnsAfter(datetimeColIdx, 2);

    const targetRange = sheet.getRange(1, datetimeColIdx + 1, 1, 2);
    targetRange.setValues([["xupdate", "Remove"]]);
    targetRange.setFontWeight("bold");

    updatedCount++;
  });

  Logger.log(`Updated ${updatedCount} sheets with 'xupdate' & 'Remove' headers!`);
}

/**
 * Removes duplicate content across sheets
 */
function removeDuplicateContentAcrossSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const seen = new Map();
  const rowsToDelete = [];

  sheets.forEach(sheet => {
    const sheetName = sheet.getName();
    if (['Subscribers', 'History', 'AffiliateLinks'].includes(sheetName)) return;

    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return;

    const headers = data[0];
    const contentCol = headers.indexOf("content");
    if (contentCol === -1) return;

    for (let r = 1; r < data.length; r++) {
      const content = String(data[r][contentCol] || "").trim().toLowerCase();
      if (!content) continue;

      if (seen.has(content)) {
        const original = seen.get(content);
        rowsToDelete.push({
          targetSheet: sheet,
          targetRow: r + 1,
          originalSheetName: original.sheetName
        });
      } else {
        seen.set(content, { sheetName: sheetName, row: r + 1 });
      }
    }
  });

  rowsToDelete.sort((a, b) => b.targetRow - a.targetRow);
  rowsToDelete.forEach(item => {
    item.targetSheet.deleteRow(item.targetRow);
  });

  Logger.log(`${rowsToDelete.length} duplicate rows removed across all sheets!`);
}
