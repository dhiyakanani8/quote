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

const SYSTEM_SHEETS = new Set([
  "Master_Merged_Sheet", "Subscribers", "History",
  "AffiliateLinks", "Settings", "Index", "Config"
]);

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
