/***** CONFIG *****/
const LOG_SHEET    = 'AGENT-ACTIVITY-LOG';
const TEST_SHEET   = 'TEST-LOG';            // the app writes here while you try it
const STATUS_SHEET = 'AGENT-ACTIVITY-STATUS';
const EVENTS_SHEET = 'EVENTS_LOG';
const DEBUG_SHEET  = 'DEBUG_LOG';
const DEBUG        = false;                 // true = write a DEBUG_LOG line for every edit
const UK_TZ        = 'Europe/London';
const TS_FORMAT    = 'dd-MM-yyyy HH:mm:ss';

const HEADERS = [
  'AGNT_CODE','INCOMING','OUTGOING','FILE_NAME','TASK_AT_HAND',
  'CALL_STATUS','TASK_STATUS','NOTE',
  'TASK_ID','TIMESTAMP (AG)','TIMESTAMP (COP)','TIMESTAMP (CD)','TIMESTAMP (TOP)','TIMESTAMP (TD)',
  'CALL_TIME','WORK_TIME'
];
const OPTIONAL = ['INCOMING','OUTGOING','CALL_TIME','WORK_TIME'];   // filled only if the tab has these columns (CALL_TIME / WORK_TIME are added by the app's first write)
const DUR_COLS = ['CALL_TIME','WORK_TIME'];   // seconds from the app, stored as sheet durations
const DUR_FORMAT = '[h]:mm:ss';
const STATUS_DONE = /\b(done|complete|finished|closed|resolved|completed)\b/i;

/* ---------- Menu ---------- */
function onOpen(){
  SpreadsheetApp.getUi()
    .createMenu('CRM Automation')
    .addItem('Build / refresh dashboard', 'buildDashboard')
    .addItem('Create TEST-LOG tab', 'createTestLog')
    .addItem('Create agent tab', 'createAgentTab')
    .addItem('Show app secret', 'showAppSecret')
    .addItem('Remove duplicate onEdit trigger', 'removeInstalledOnEditTriggers')
    .addToUi();
  try { if (SpreadsheetApp.getActive().getSheetByName(DASH_SHEET)) refreshDashboard_(false); } catch (e) {}
}

/* Your old setup ran onEdit (simple trigger) AND an installed trigger, so every
   edit was handled twice. The simple onEdit below is enough: this removes the extra one. */
function removeInstalledOnEditTriggers(){
  let n = 0;
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'onEditHandler_')
    .forEach(t => { ScriptApp.deleteTrigger(t); n++; });
  SpreadsheetApp.getUi().alert(n ? `Removed ${n} duplicate trigger(s).` : 'No duplicate trigger found.');
}

function showAppSecret(){
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('APP_SECRET');
  if (!s) { s = Utilities.getUuid().replace(/-/g,'').slice(0,16); p.setProperty('APP_SECRET', s); }
  SpreadsheetApp.getUi().alert('Paste this into the app settings as the secret:\n\n' + s);
}

function createTestLog(){ createLogTab_(TEST_SHEET); }

/* Team sheet: one tab per agent (spec 008). Asks for the tab name, e.g. the agent's code. */
function createAgentTab(){
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Create agent tab', "Tab name for the agent (for example their agent code, like AB123):", ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const name = r.getResponseText().trim();
  if (!name) { ui.alert('No name given: nothing was created.'); return; }
  createLogTab_(name);
}

function createLogTab_(name){
  const ss = SpreadsheetApp.getActive();
  if (ss.getSheetByName(name)) { SpreadsheetApp.getUi().alert(name + ' already exists.'); return; }
  const src = ss.getSheetByName(LOG_SHEET);
  if (!src) { SpreadsheetApp.getUi().alert('No ' + LOG_SHEET + ' tab to copy the headers and dropdowns from.'); return; }
  const t = ss.insertSheet(name);
  const lc = src.getLastColumn();
  src.getRange(1,1,1,lc).copyTo(t.getRange(1,1,1,lc));
  src.getRange(2,1,1,lc).copyTo(t.getRange(2,1,300,lc), SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
  src.getRange(2,1,1,lc).copyTo(t.getRange(2,1,300,lc), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  t.setFrozenRows(1);
  SpreadsheetApp.getUi().alert(name + ' created with the same headers and dropdowns. In the agent\'s app, set Settings → Tab to: ' + name);
}

/* ---------- App endpoint (Deploy > Web app) ---------- */
function doPost(e){
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let lock;
  try {
    const b = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('APP_SECRET');
    if (!secret || b.secret !== secret) return out({ok:false, error:'Wrong secret'});
    // any tab that has the log's headers (one tab per agent on a team sheet, spec 008); never the dashboard
    const name = String(b.sheet || TEST_SHEET).trim();
    if (name === DASH_SHEET) return out({ok:false, error:'Pick a log tab, not ' + DASH_SHEET});
    const sh = SpreadsheetApp.getActive().getSheetByName(name);
    if (!sh) return out({ok:false, error:'No tab called ' + name});
    let map = getHeaderMap_(sh);
    if (!map.OK) return out({ok:false, error:'Missing headers on ' + name + ': ' + map.missing.join(', ')});
    if (b.ping) return out({ok:true, sheet:name, lists:{ TASK_AT_HAND: dropdown_(sh, map, 'TASK_AT_HAND'), TASK_STATUS: dropdown_(sh, map, 'TASK_STATUS'), CALL_STATUS: dropdown_(sh, map, 'CALL_STATUS') }});

    lock = LockService.getScriptLock(); lock.waitLock(20000);
    // duration columns (total talk time, work time): add each header after the last column, once per tab
    for (const h of DUR_COLS) {
      if (b.row && b.row[h] !== undefined && map[h] < 0) {
        const col = sh.getLastColumn() + 1;
        sh.getRange(1, col - 1).copyTo(sh.getRange(1, col), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
        sh.getRange(1, col).setValue(h);
        map = getHeaderMap_(sh);
      }
    }
    const lc = sh.getLastColumn(), last = sh.getLastRow();

    // delete one row: a call linked onto another job, or an entry the agent discarded
    if (b.del) {
      if (!b.key || last < 2) return out({ok:true, deleted:false});
      const ids = sh.getRange(2, map['TASK_ID']+1, last-1, 1).getValues().flat().map(String);
      const i = ids.lastIndexOf(String(b.key));
      if (i < 0) return out({ok:true, deleted:false});
      const r = i + 2, v = sh.getRange(r,1,1,lc).getValues()[0];
      sh.deleteRow(r);
      logEvent_(String(b.key), String(v[map['AGNT_CODE']]||''), String(v[map['FILE_NAME']]||''), 'ROW', 'exists', 'deleted (' + (b.reason ? String(b.reason) : 'call linked to ' + (b.into||'another job')) + ')', '', 'App');
      updateAvailability_(sh, String(v[map['AGNT_CODE']]||''), map);
      return out({ok:true, deleted:true});
    }

    // find the row this entry already has (by the TASK_ID the app last sent)
    let row = -1;
    if (b.key && last > 1){
      const ids = sh.getRange(2, map['TASK_ID']+1, last-1, 1).getValues().flat().map(String);
      const i = ids.lastIndexOf(String(b.key));
      if (i > -1) row = i + 2;
    }
    if (row < 0) row = firstEmptyRow_(sh, map);
    const prev = row <= last ? sh.getRange(row,1,1,lc).getValues()[0] : new Array(lc).fill('');
    const vals = prev.slice();

    Object.keys(b.row).forEach(h => {
      if (map[h] === undefined || map[h] < 0) return;
      let v = b.row[h];
      if (h.indexOf('TIMESTAMP') === 0) v = v ? toUk_(v) : '';
      if (h === 'FILE_NAME' && v) v = toTitleCaseWords_(v);
      if (DUR_COLS.indexOf(h) >= 0) v = (v === '' || v === null) ? '' : Number(v) / 86400;   // seconds -> sheet duration
      vals[map[h]] = v;
    });
    // values the sheet's dropdowns would refuse: keep them in NOTE instead of losing the row
    const taskList = dropdown_(sh, map, 'TASK_AT_HAND'), statusList = dropdown_(sh, map, 'TASK_STATUS');
    const tv = String(vals[map['TASK_AT_HAND']] || '');
    if (tv && taskList && taskList.indexOf(tv) < 0) {
      vals[map['TASK_AT_HAND']] = '';
      const nv = String(vals[map['NOTE']] || '');
      if (nv.indexOf('[task: ' + tv + ']') < 0) vals[map['NOTE']] = ('[task: ' + tv + '] ' + nv).trim();
    }
    const sv = String(vals[map['TASK_STATUS']] || '');
    if (sv && statusList && statusList.indexOf(sv) < 0 && sv === 'Waiting') vals[map['TASK_STATUS']] = 'On Process';
    try {
      sh.getRange(row,1,1,lc).setValues([vals]);
    } catch (err) {
      // the TASK_STATUS dropdown may not have "Waiting" yet: fall back to On Process
      if (String(vals[map['TASK_STATUS']]) !== 'Waiting') throw err;
      vals[map['TASK_STATUS']] = 'On Process';
      sh.getRange(row,1,1,lc).setValues([vals]);
    }
    HEADERS.filter(h => h.indexOf('TIMESTAMP') === 0)
      .forEach(h => sh.getRange(row, map[h]+1).setNumberFormat(TS_FORMAT));
    DUR_COLS.forEach(h => { if (map[h] >= 0) sh.getRange(row, map[h]+1).setNumberFormat(DUR_FORMAT); });

    // events for status changes, same as a manual edit
    const g = (arr,h) => String(arr[map[h]] ?? '').trim();
    ['CALL','TASK'].forEach(k => {
      const h = k + '_STATUS', from = g(prev,h), to = g(vals,h);
      if (to && to !== from) logEvent_(g(vals,'TASK_ID'), g(vals,'AGNT_CODE'), g(vals,'FILE_NAME'), k, from || '(blank)', to, g(vals,'NOTE'), 'App');
    });
    updateAvailability_(sh, g(vals,'AGNT_CODE'), map);
    lock.releaseLock(); lock = null;
    // no dashboard rebuild here: it made the app wait too long (curl timeout). The dashboard
    // refreshes when the sheet opens, when row 3 changes, or from the CRM Automation menu.
    return out({ok:true, row:row});
  } catch (err) {
    return out({ok:false, error:String(err && err.message || err)});
  } finally {
    if (lock) try { lock.releaseLock(); } catch(e){}
  }
}

/* Reads (never changes) the dropdown values of one column, from its first rows. */
function dropdown_(sh, map, h){
  if (map[h] === undefined || map[h] < 0) return null;
  const rows = [2, 3, Math.max(2, sh.getLastRow())];
  for (const r of rows){
    const rule = sh.getRange(r, map[h]+1).getDataValidation();
    if (!rule) continue;
    const type = rule.getCriteriaType(), v = rule.getCriteriaValues();
    if (type === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) return v[0].map(String);
    if (type === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE) return v[0].getValues().flat().map(String).filter(String);
  }
  return null;
}

function firstEmptyRow_(sh, map){
  const last = sh.getLastRow();
  if (last < 2) return 2;
  const n = last - 1;
  const a = sh.getRange(2, map['AGNT_CODE']+1, n, 1).getValues().flat();
  const f = sh.getRange(2, map['FILE_NAME']+1, n, 1).getValues().flat();
  const t = sh.getRange(2, map['TASK_ID']+1, n, 1).getValues().flat();
  for (let i = n-1; i >= 0; i--) if (a[i] !== '' || f[i] !== '' || t[i] !== '') return i + 3;
  return 2;
}

function doGet(){
  return ContentService.createTextOutput('MRi324 Call Logger: link is working.');
}

/* ---------- Simple trigger (manual edits in the sheet) ---------- */
function onEdit(e){ onEditHandler_(e); }

function onEditHandler_(e){
  if (!e) return;
  const sh = e.range.getSheet();
  if (sh.getName() === DASH_SHEET) { if (e.range.getRow() === 3) refreshDashboard_(false); return; }
  if (sh.getName() !== LOG_SHEET && sh.getName() !== TEST_SHEET) return;
  const row = e.range.getRow();
  if (row === 1) return;
  const headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String);
  const editedHeader = headers[e.range.getColumn()-1] || '';
  const oldValue = e.oldValue ? String(e.oldValue).trim() : '';
  const newValue = e.value    ? String(e.value).trim()    : '';
  logDebug_(`Row ${row}, Edited: ${editedHeader}, Old: "${oldValue}", New: "${newValue}"`);
  applyAutomationToRow_(sh, row, editedHeader, oldValue, newValue);
}

/* ---------- Automation core (unchanged logic) ---------- */
function applyAutomationToRow_(sh, row, editedHeader, oldValue, newValue){
  const map = getHeaderMap_(sh);
  if (!map.OK) { logDebug_('Header map invalid.'); return; }
  const vals = sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0];
  const get  = (h) => String(vals[map[h]] ?? '').trim();

  const agent = get('AGNT_CODE'), incoming = get('INCOMING'), outgoing = get('OUTGOING');
  let file = get('FILE_NAME');
  const task = get('TASK_AT_HAND'), cStat = get('CALL_STATUS'), tStat = get('TASK_STATUS');
  const note = get('NOTE'), taskId = get('TASK_ID');
  const tsAG = vals[map['TIMESTAMP (AG)']], tsCOP = vals[map['TIMESTAMP (COP)']], tsTOP = vals[map['TIMESTAMP (TOP)']];

  const writes = [];
  const now = ukNow_();

  if (file) { const c = toTitleCaseWords_(file); if (c !== file) { writes.push(['FILE_NAME', c]); file = c; } }
  if (agent && !tsAG) writes.push(['TIMESTAMP (AG)', now]);

  if ((editedHeader === 'INCOMING' || editedHeader === 'OUTGOING') && (incoming || outgoing) && !cStat) {
    writes.push(['CALL_STATUS', 'On Process']); writes.push(['TIMESTAMP (COP)', now]);
  }
  if (editedHeader === 'TASK_AT_HAND' && task && !tStat) {
    writes.push(['TASK_STATUS', 'On Process']); writes.push(['TIMESTAMP (TOP)', now]);
  }
  if (editedHeader === 'CALL_STATUS' && newValue && newValue !== (oldValue || '')) {
    logEvent_(taskId, agent, file, 'CALL', oldValue || '(blank)', newValue, note);
    if (/on process/i.test(newValue)) writes.push(['TIMESTAMP (COP)', now]);
    if (STATUS_DONE.test(newValue))   writes.push(['TIMESTAMP (CD)',  now]);
  }
  if (editedHeader === 'TASK_STATUS' && newValue && newValue !== (oldValue || '')) {
    logEvent_(taskId, agent, file, 'TASK', oldValue || '(blank)', newValue, note);
    if (/on process/i.test(newValue)) writes.push(['TIMESTAMP (TOP)', now]);
    if (STATUS_DONE.test(newValue))   writes.push(['TIMESTAMP (TD)',  now]);
  }
  if (!tsCOP && /on process/i.test(cStat)) writes.push(['TIMESTAMP (COP)', now]);
  if (!tsTOP && /on process/i.test(tStat)) writes.push(['TIMESTAMP (TOP)', now]);
  if (!taskId && agent && task && file) writes.push(['TASK_ID', makeTaskId_(agent, task, file)]);

  writes.forEach(([h,v]) => {
    const c = map[h] + 1;
    sh.getRange(row, c).setValue(v);
    if (h.includes('TIMESTAMP')) sh.getRange(row, c).setNumberFormat(TS_FORMAT);
  });
  if (agent) updateAvailability_(sh, agent, map);
}

/* ---------- Loggers ---------- */
function logDebug_(msg){
  if (!DEBUG) return;
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(DEBUG_SHEET) || ss.insertSheet(DEBUG_SHEET);
  if (sh.getLastRow() === 0) sh.appendRow(['TIMESTAMP','MESSAGE']);
  sh.appendRow([ukNow_(), msg]);
}

function logEvent_(taskId, agent, file, eventType, fromStatus, toStatus, note, source='SheetEdit'){
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(EVENTS_SHEET) || ss.insertSheet(EVENTS_SHEET);
  if (sh.getLastRow() === 0){
    sh.appendRow(['EVENT_ID','TASK_ID','AGNT_CODE','FILE_NAME','EVENT_TYPE','FROM_STATUS','TO_STATUS','TIMESTAMP','NOTE','SOURCE']);
  }
  const eventId = 'EV-' + Utilities.formatDate(new Date(), UK_TZ, 'yyyyMMdd-HHmmss') + '-' +
                  Math.floor(Math.random()*1e5).toString().padStart(5,'0');
  sh.appendRow([eventId, taskId, agent, file, eventType, fromStatus, toStatus, ukNow_(), note, source]);
}

/* ---------- Helpers ---------- */
function getHeaderMap_(sh){
  const headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(s => String(s).trim().toUpperCase());
  const map = {}, missing = [];
  HEADERS.forEach(h => {
    const idx = headers.indexOf(h.trim().toUpperCase());
    if (idx === -1 && OPTIONAL.indexOf(h) === -1) { missing.push(h); logDebug_('Header missing: ' + h); }
    map[h] = idx;
  });
  map.OK = missing.length === 0;
  map.missing = missing;
  return map;
}

function ukNow_(){ return toUk_(Date.now()); }
function toUk_(ms){ return new Date(Utilities.formatDate(new Date(Number(ms)), UK_TZ, "yyyy-MM-dd'T'HH:mm:ss")); }
function toTitleCaseWords_(s){ return String(s).replace(/\s+/g,' ').trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); }
function makeTaskId_(agent, task, file){
  const datePart = Utilities.formatDate(new Date(), UK_TZ, 'ddMMyyyy');
  const t4 = String(task).replace(/[^A-Za-z0-9]/g,'').substring(0,4).toUpperCase();
  const f4 = String(file).replace(/[^A-Za-z0-9]/g,'').substring(0,4).toUpperCase();
  const r6 = Math.floor(Math.random()*1e6).toString().padStart(6,'0');
  return `${agent}-${t4}-${f4}-${datePart}-${r6}`;
}

function updateAvailability_(logSheet, agent, map){
  if (!agent) return;
  const data = logSheet.getDataRange().getValues();
  let busyCall = false, busyTask = false;
  for (let r=1; r<data.length; r++){
    const row = data[r];
    if (String(row[map['AGNT_CODE']]||'').trim() !== agent) continue;
    if (/on process/i.test(String(row[map['CALL_STATUS']]||''))) busyCall = true;
    if (/on process/i.test(String(row[map['TASK_STATUS']]||''))) busyTask = true;
  }
  const ss = SpreadsheetApp.getActive();
  const st = ss.getSheetByName(STATUS_SHEET) || ss.insertSheet(STATUS_SHEET);
  if (st.getLastRow() === 0) st.appendRow(['AGENT','CALL_AVAILABILITY','TASK_AVAILABILITY','LAST_UPDATE']);
  const last = st.getLastRow();
  const agents = last > 1 ? st.getRange(2,1,last-1,1).getValues().flat() : [];
  let row = agents.findIndex(x => String(x).trim() === agent) + 2;
  if (row < 2) row = last + 1;
  st.getRange(row,1,1,4).setValues([[agent, busyCall ? 'Busy 🔴' : 'Available 🟢', busyTask ? 'Busy 🔴' : 'Available 🟢', ukNow_()]]);
}

/* =====================================================================
   DASHBOARD tab (spec 004): performance numbers for any dates.
   Reads the log tab, writes only the DASHBOARD tab.
   ===================================================================== */
const DASH_SHEET = 'DASHBOARD';
const DASH_BLUE  = '#3d74d6';

function buildDashboard(){
  refreshDashboard_(true);
  SpreadsheetApp.getUi().alert('Dashboard ready: see the DASHBOARD tab. Change the dates in row 3 to see another period.');
}

/* After the app writes a row: refresh at most once a minute. */
function maybeRefreshDashboard_(tabName){
  try {
    const ss = SpreadsheetApp.getActive(), d = ss.getSheetByName(DASH_SHEET);
    if (!d || String(d.getRange('H3').getValue()) !== tabName) return;
    const cache = CacheService.getScriptCache();
    if (cache.get('dashRefreshed')) return;
    cache.put('dashRefreshed', '1', 60);
    refreshDashboard_(false);
  } catch (e) { logDebug_('Dashboard refresh failed: ' + e); }
}

function refreshDashboard_(build){
  // one refresh at a time: a second one waits (up to 20 s) instead of clashing with the first
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(20000)) return;
  try { refreshDashboardLocked_(build); } finally { lock.releaseLock(); }
}
function refreshDashboardLocked_(build){
  const ss = SpreadsheetApp.getActive();
  let d = ss.getSheetByName(DASH_SHEET);
  if (!d) { d = ss.insertSheet(DASH_SHEET, 0); build = true; }
  setupDashboard_(d);
  const s = readDashSettings_(d);
  const src = ss.getSheetByName(s.tab);
  clearDashOutput_(d);
  if (!src) { d.getRange('A5').setValue('No tab called ' + s.tab); return; }
  const map = getHeaderMap_(src);
  const values = src.getDataRange().getValues();
  const st = computeStats_(values.slice(1), map, s, new Date());
  writeDashboard_(d, st, s);
  d.getRange('J3').setValue('Updated ' + Utilities.formatDate(new Date(), UK_TZ, 'dd-MM-yyyy HH:mm'));
}

function setupDashboard_(d){
  if (d.getRange('A1').getValue() !== '') return;          // keep the user's settings
  d.getRange('A1').setValue('Performance dashboard').setFontSize(18).setFontWeight('bold');
  d.getRange('A2').setValue('Change the dates in row 3 to see another period.').setFontColor('#5f6b80');
  const today = new Date(); today.setHours(0,0,0,0);
  const from = new Date(today); from.setDate(from.getDate() - 6);
  d.getRange('A3:H3').setValues([['From', from, 'To', today, 'Agent', 'MRi324', 'Tab', TEST_SHEET]]);
  d.getRange('B3').setNumberFormat('dd-MM-yyyy'); d.getRange('D3').setNumberFormat('dd-MM-yyyy');
  ['A3','C3','E3','G3'].forEach(a => d.getRange(a).setFontWeight('bold').setHorizontalAlignment('right'));
  ['B3','D3','F3','H3'].forEach(a => d.getRange(a).setBackground('#fff8dc').setBorder(true,true,true,true,false,false,'#c9c9c9',SpreadsheetApp.BorderStyle.SOLID));
  d.getRange('B3').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().build());
  d.getRange('D3').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().build());
  d.getRange('H3').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([TEST_SHEET, LOG_SHEET], true).build());
  d.getRange('J3').setFontColor('#5f6b80');
  d.setFrozenRows(3);
  d.setColumnWidth(1, 190);
  for (let c = 2; c <= 11; c++) d.setColumnWidth(c, 104);
}

function readDashSettings_(d){
  const v = d.getRange('A3:H3').getValues()[0];
  const day = x => { const t = x instanceof Date ? new Date(x) : new Date(); t.setHours(0,0,0,0); return t; };
  const from = day(v[1]), to = day(v[3]); to.setDate(to.getDate() + 1);   // "to" includes that whole day
  return { from: from, to: to, agent: String(v[5] || 'MRi324').trim(), tab: String(v[7] || TEST_SHEET).trim() };
}

function clearDashOutput_(d){
  // two refreshes at once (sheet opening + an edit) can both try to remove the same chart: ignore a chart that is already gone
  d.getCharts().forEach(c => { try { d.removeChart(c); } catch (e) {} });
  const rows = d.getMaxRows() - 4;
  if (rows > 0) d.getRange(5, 1, rows, d.getMaxColumns()).breakApart().clear().clearDataValidations();
}

/* Calls written into NOTE by the app, in either format:
   new  "14:30 out · no answer · 42s" / "10:51 in · 10m 49s" / "16:05 out · reached · 1h 02m"
   old  "14:30 out no answer 0:42" / "10:51 in reached 10:49"                                  */
function parseCalls_(note){
  const out = [], heads = [], re = /(\d{1,2}):(\d{2}) (in|out)\b/g; let m;
  while ((m = re.exec(note))) heads.push({ i: m.index, end: re.lastIndex, hh: +m[1], mm: +m[2], dir: m[3] });
  heads.forEach((h, k) => {
    const body = note.slice(h.end, k + 1 < heads.length ? heads[k + 1].i : note.length);
    let res = '', sec = 0, x;
    if ((x = body.match(/^\s*(?:·\s*)?(reached|no answer|ended|call)\b/))) res = x[1];
    const rest = x ? body.slice(x[0].length) : body;
    if ((x = rest.match(/^\s*·?\s*(?:(\d+)h\s*(\d+)m|(\d+)m\s*(\d+)s|(\d+)m\b|(\d+)s\b)/))) {
      sec = x[1] ? (+x[1])*3600 + (+x[2])*60 : x[3] ? (+x[3])*60 + (+x[4]) : x[5] ? (+x[5])*60 : +x[6];
    } else if ((x = rest.match(/^\s*(\d+):(\d{2})(?::(\d{2}))?(?!\d)/))) {
      sec = x[3] ? (+x[1])*3600 + (+x[2])*60 + (+x[3]) : (+x[1])*60 + (+x[2]);
    }
    out.push({ hh: h.hh, mm: h.mm, dir: h.dir, res: res === 'call' ? '' : res, sec: sec });
  });
  return out;
}

/* A duration cell (0:07:47) comes back from getValues() as a Date on 30 Dec 1899, or as a fraction of a day: both to seconds. */
function durCell_(v){
  if (typeof v === 'number') return v > 0 ? Math.round(v * 86400) : 0;
  if (v instanceof Date && !isNaN(v)) {
    const days = Math.round((Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()) - Date.UTC(1899, 11, 30)) / 86400000);
    return days * 86400 + v.getHours() * 3600 + v.getMinutes() * 60 + v.getSeconds();
  }
  return 0;
}

/* ---------- the numbers (pure: no sheet access, so it can be tested) ---------- */
function computeStats_(rows, map, s, now){
  const col = h => (map[h] === undefined ? -1 : map[h]);
  const get = (r, h) => col(h) >= 0 ? r[col(h)] : '';
  const str = (r, h) => String(get(r, h) == null ? '' : get(r, h)).trim();
  const asDate = v => v instanceof Date ? v : (v ? new Date(v) : null);
  const inRange = t => t && t >= s.from && t < s.to;
  const DAY = 86400000;
  const durSec = t => { if (!t) return 0; const p = t.split(':').map(Number); return p.length === 3 ? p[0]*3600 + p[1]*60 + p[2] : p[0]*60 + p[1]; };
  const dayKey = t => Utilities.formatDate(t, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const agent = s.agent.toLowerCase();

  const jobs = [];
  for (const r of rows) {
    if (str(r, 'AGNT_CODE').toLowerCase() !== agent) continue;
    const note = str(r, 'NOTE');
    if (/\(discarded\)\s*$/.test(note)) continue;
    const ag = asDate(get(r, 'TIMESTAMP (AG)'));
    if (!ag || isNaN(ag)) continue;
    const td = asDate(get(r, 'TIMESTAMP (TD)')), cop = asDate(get(r, 'TIMESTAMP (COP)')), cd = asDate(get(r, 'TIMESTAMP (CD)'));
    const status = str(r, 'TASK_STATUS');
    const tagged = note.match(/\[task: ([^\]]+)\]/);
    const task = str(r, 'TASK_AT_HAND') || (tagged ? tagged[1] : '') || '(no task)';
    const name = str(r, 'FILE_NAME') || '(no name)';
    const inc = str(r, 'INCOMING'), out = str(r, 'OUTGOING');
    // calls written by the app. New: "14:30 out · no answer · 42s", "10:51 in · 10m 49s".  Old: "14:30 out no answer 0:42".
    let base = cop || ag, prevMin = -1, dayOff = 0;
    const stamp = (hh, mm) => { const mins = hh*60 + mm; if (prevMin >= 0 && mins < prevMin) dayOff++; prevMin = mins;
      const t = new Date(base); t.setHours(hh, mm, 0, 0); return new Date(t.getTime() + dayOff*DAY); };
    const calls = parseCalls_(note).map(c => ({ at: stamp(c.hh, c.mm), dir: c.dir, res: c.dir === 'in' ? 'reached' : c.res, sec: c.sec }));
    let m;
    if (!calls.length) {   // older rows: "10:00 reached" with the direction from INCOMING / OUTGOING
      const re2 = /(\d{1,2}):(\d{2}) (reached|no answer|call)\b/g;
      while ((m = re2.exec(note))) calls.push({ at: stamp(+m[1], +m[2]), dir: inc ? 'in' : 'out', res: inc ? 'reached' : (m[3] === 'call' ? '' : m[3]), sec: 0 });
    }
    if (!calls.length && (inc || out || str(r, 'CALL_STATUS'))) {
      calls.push({ at: cop || ag, dir: inc ? 'in' : 'out', res: inc ? 'reached' : '', sec: cop && cd ? Math.max(0, Math.round((cd - cop) / 1000)) : 0 });
    }
    const wt = durCell_(get(r, 'WORK_TIME'));
    const work = wt > 0 ? wt : null;
    const ct = durCell_(get(r, 'CALL_TIME'));
    const talk = ct > 0 ? ct : calls.reduce((t, c) => t + c.sec, 0);
    const done = /^done$/i.test(status) && td && !isNaN(td);
    const waiting = /^waiting$/i.test(status) || /waiting: [^·]*(·\s*remind[^·]*)?$/.test(note);
    jobs.push({ name: name, task: task, ag: ag, td: done ? td : null, done: done, open: !done, waiting: !done && waiting,
                sale: task === 'Sale', calls: calls, talk: talk, work: work });
  }

  // days in the period
  const days = [], dayIx = {};
  for (let t = new Date(s.from); t < s.to && days.length < 400; t = new Date(t.getTime() + DAY)) {
    dayIx[dayKey(t)] = days.length;
    days.push({ day: new Date(t), calls: 0, done: 0, sales: 0, started: 0, inc: 0, out: 0, reached: 0, noAnswer: 0, talk: 0, work: 0 });
  }
  const tot = { started: 0, done: 0, sales: 0, calls: 0, inc: 0, out: 0, reached: 0, noAnswer: 0, other: 0, talk: 0, callSecs: 0, timedCalls: 0, toDone: 0, doneTimed: 0,
               work: 0, workTalk: 0, workJobs: 0, doneWork: 0, doneWorkJobs: 0 };
  const byTask = {}, byCust = {};
  const T = k => byTask[k] || (byTask[k] = { task: k, done: 0, started: 0, toDone: 0, calls: 0, talk: 0, work: 0, workJobs: 0, doneWork: 0, doneWorkJobs: 0, talkJobs: 0 });
  const C = k => byCust[k] || (byCust[k] = { name: k, jobs: 0, done: 0, open: 0, sales: 0, calls: 0, talk: 0, work: 0, last: null, lastTask: '' });
  const touch = (c, t, task) => { if (!c.last || t > c.last) { c.last = t; c.lastTask = task; } };

  // one sale per customer per day: extra "Sale" rows for the same customer that day are
  // calls about the same sale, not new sales (owner, 17 Dec)
  const saleSeen = {};
  for (const j of jobs) if (j.sale && j.done && j.td) {
    const k = String(j.name || '').trim().toLowerCase() + '|' + dayKey(j.td);
    if (!k.startsWith('|') && saleSeen[k]) j.sale = false; else saleSeen[k] = true;
  }
  for (const j of jobs) {
    let active = false;
    if (inRange(j.ag)) { active = true; tot.started++; T(j.task).started++; const di = dayIx[dayKey(j.ag)]; if (di !== undefined) days[di].started++; }
    if (j.done && inRange(j.td)) {
      active = true; tot.done++; T(j.task).done++;
      const secs = (j.td - j.ag) / 1000; tot.toDone += secs; tot.doneTimed++; T(j.task).toDone += secs;
      const di = dayIx[dayKey(j.td)]; if (di !== undefined) { days[di].done++; if (j.sale) days[di].sales++; if (j.work != null) days[di].work += j.work; }
      if (j.work != null) { tot.doneWork += j.work; tot.doneWorkJobs++; T(j.task).doneWork += j.work; T(j.task).doneWorkJobs++; }
      if (j.sale) tot.sales++;
    }
    let callsIn = 0, talkIn = 0;
    for (const c of j.calls) {
      if (!inRange(c.at)) continue;
      active = true; callsIn++; tot.calls++;
      if (c.dir === 'in') tot.inc++; else tot.out++;
      if (c.res === 'reached') tot.reached++; else if (c.res === 'no answer') tot.noAnswer++; else tot.other++;
      if (c.sec > 0) { tot.callSecs += c.sec; tot.timedCalls++; }
      const di = dayIx[dayKey(c.at)];
      if (di !== undefined) { const d = days[di]; d.calls++; if (c.dir === 'in') d.inc++; else d.out++;
        if (c.res === 'reached') d.reached++; else if (c.res === 'no answer') d.noAnswer++; d.talk += c.sec; }
    }
    if (callsIn) {
      // talk time in the period: the job's own total when all its calls fall in it, else the timed calls
      const allIn = j.calls.every(c => inRange(c.at));
      talkIn = allIn ? j.talk : j.calls.filter(c => inRange(c.at)).reduce((t, c) => t + c.sec, 0);
      tot.talk += talkIn; T(j.task).calls += callsIn; T(j.task).talk += talkIn;
    }
    if (active && j.work != null) {   // work time of every job active in these dates (a job's work is not split by day)
      tot.work += j.work; tot.workJobs++; tot.workTalk += j.talk; T(j.task).work += j.work; T(j.task).workJobs++;
    }
    if (callsIn) T(j.task).talkJobs++;
    if (active) {
      const c = C(j.name); if (j.work != null) c.work += j.work; c.jobs++; if (j.done && inRange(j.td)) c.done++; if (j.open) c.open++; if (j.sale && j.done && inRange(j.td)) c.sales++;
      c.calls += callsIn; c.talk += talkIn;
      touch(c, j.ag, j.task); if (j.td) touch(c, j.td, j.task); j.calls.forEach(x => touch(c, x.at, j.task));
    }
  }
  const openNow = jobs.filter(j => j.open);
  const lastOf = j => [j.ag].concat(j.calls.map(c => c.at)).reduce((a, b) => (b > a ? b : a));
  return {
    tot: tot,
    customers: Object.keys(byCust).length,
    openCount: openNow.length,
    waitingCount: openNow.filter(j => j.waiting).length,
    days: days,
    tasks: Object.values(byTask).filter(t => t.done || t.started || t.calls).sort((a, b) => b.done - a.done || b.started - a.started),
    custs: Object.values(byCust).sort((a, b) => b.last - a.last),
    open: openNow.sort((a, b) => a.ag - b.ag).slice(0, 60).map(j => ({ name: j.name, task: j.task, status: j.waiting ? 'Waiting' : 'On Process',
      started: j.ag, days: Math.floor((now - j.ag) / DAY), calls: j.calls.length, last: lastOf(j) }))
  };
}

/* ---------- writing it: 5 big cards, a calls box, a jobs box, one chart ---------- */
const WORK_SINCE = '14 Dec';   // the app started recording work time on this day
function writeDashboard_(d, st, s){
  const t = st.tot;
  const words = sec => { sec = Math.round(sec || 0); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60;
    return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m ? m + 'm ' + String(x).padStart(2, '0') + 's' : x + 's'; };
  const fmt = x => Utilities.formatDate(x, Session.getScriptTimeZone(), 'd MMM');
  const last = new Date(s.to.getTime() - 86400000);
  const period = fmt(s.from) === fmt(last) ? fmt(last) : fmt(s.from) + ' – ' + fmt(last);
  const tried = t.reached + t.noAnswer;
  const avgCall = t.timedCalls ? words(t.callSecs / t.timedCalls) : '—';
  const hasWork = t.workJobs > 0;

  for (let c = 1; c <= 10; c++) d.setColumnWidth(c, 112);
  d.getRange('A5').setValue(period).setFontColor('#5f6b80').setFontWeight('bold');

  // 5 big cards, two columns each: label / number / small line
  const cards = [
    ['Calls',     t.calls,                                   'avg ' + avgCall,                              '#eaf1fc'],
    ['Reached',   tried ? Math.round(100 * t.reached / tried) + '%' : '—', tried ? 'of outgoing (' + t.reached + ' of ' + tried + ')' : 'no outgoing calls', '#e8f5ec'],
    ['Jobs done', t.done,                                    st.openCount + ' open now',                    '#eaf1fc'],
    ['Sales',     t.sales,                                   t.sales ? Math.round(t.calls / t.sales) + ' calls per sale' : 'none yet', '#fdf3e1'],
    ['Work time', hasWork ? words(t.work) : '—',             hasWork ? words(t.workTalk) + ' on calls' : 'tracking started ' + WORK_SINCE, '#f1ecfb']
  ];
  cards.forEach((c, k) => {
    const col = 1 + 2 * k;
    d.getRange(6, col, 3, 2).setBackground(c[3]);
    d.getRange(6, col, 1, 2).merge().setValue(c[0]).setFontSize(10).setFontColor('#5f6b80');
    d.getRange(7, col, 1, 2).merge().setValue(c[1]).setFontSize(24).setFontWeight('bold').setHorizontalAlignment('left').setNumberFormat('@');
    d.getRange(8, col, 1, 2).merge().setValue(c[2]).setFontSize(9).setFontColor('#5f6b80');
  });
  d.setRowHeight(7, 44);

  // two small breakdown boxes
  const box = (col, title, lines) => {
    d.getRange(10, col, 1, 4).merge().setValue(title).setFontWeight('bold').setFontColor(DASH_BLUE);
    lines.forEach((x, k) => {
      d.getRange(11 + k, col, 1, 2).merge().setValue(x[0]).setFontColor('#5f6b80');
      d.getRange(11 + k, col + 2, 1, 2).merge().setValue(x[1]).setFontWeight('bold').setHorizontalAlignment('right').setNumberFormat('@').setWrap(true);
    });
    d.getRange(10, col, lines.length + 1, 4).setBorder(true, true, true, true, false, false, '#d5dbe6', SpreadsheetApp.BorderStyle.SOLID);
  };
  box(1, 'Calls breakdown', [
    ['Incoming / outgoing', t.inc + ' / ' + t.out],
    ['Reached / no answer', t.reached + ' / ' + t.noAnswer],
    ['Total talk time',     t.talk ? words(t.talk) : '—'],
    ['Average call',        avgCall]]);
  box(6, 'Jobs breakdown', [
    ['Done / open / waiting',   t.done + ' / ' + st.openCount + ' / ' + st.waitingCount],
    ['Average work per job',    t.doneWorkJobs ? words(t.doneWork / t.doneWorkJobs) : '—'],
    ['Time on files (not calls)', hasWork ? words(Math.max(0, t.work - t.workTalk)) : '—']]);

  // task breakdown: one row per task, most time first
  const tk = st.tasks.slice().sort((a, b) => b.work - a.work || b.done - a.done || b.calls - a.calls);
  d.getRange(16, 1, 1, 7).merge().setValue('Task breakdown').setFontWeight('bold').setFontColor(DASH_BLUE);
  const head = ['Task', '', 'Jobs done', 'Total time', 'Avg per job', 'Calls', 'Talk time'];
  const body = tk.map(x => [x.task || '(no task)', '', x.done, x.work ? words(x.work) : '—', x.workJobs ? words(x.work / x.workJobs) : '—', x.calls, x.talk ? words(x.talk) : '—']);
  const sum = (f) => tk.reduce((a, x) => a + (x[f] || 0), 0);
  const wJobs = sum('workJobs'), wAll = sum('work'), talkAll = sum('talk');
  const all = [head].concat(body.length ? body : [['No tasks in these dates', '', '', '', '', '', '']])
    .concat(body.length ? [['Total', '', sum('done'), wAll ? words(wAll) : '—', wJobs ? words(wAll / wJobs) : '—', sum('calls'), talkAll ? words(talkAll) : '—']] : []);
  const tr = d.getRange(17, 1, all.length, 7);
  tr.setNumberFormat('@').setValues(all.map(r => r.map(String)));
  for (let k = 0; k < all.length; k++) d.getRange(17 + k, 1, 1, 2).merge();
  d.getRange(17, 3, all.length, 5).setHorizontalAlignment('right');
  d.getRange(17, 1, 1, 7).setFontWeight('bold').setFontColor('#5f6b80').setBackground('#eef2f8');
  if (body.length) d.getRange(17 + all.length - 1, 1, 1, 7).setFontWeight('bold').setBackground('#f5f7fb');
  tr.setBorder(true, true, true, true, false, true, '#d5dbe6', SpreadsheetApp.BorderStyle.SOLID);
  const chartRow = 17 + all.length + 2;

  // chart data, out of the way in X:Z
  const rows = st.days.map(x => [x.day, x.calls, x.done]);
  d.getRange(5, 24, 1, 3).setValues([['Day', 'Calls', 'Jobs done']]).setFontColor('#9aa4b6');
  if (rows.length) {
    d.getRange(6, 24, rows.length, 3).setValues(rows).setFontColor('#9aa4b6');
    d.getRange(6, 24, rows.length, 1).setNumberFormat('ddd d');
    d.insertChart(d.newChart().setChartType(Charts.ChartType.COLUMN).addRange(d.getRange(5, 24, rows.length + 1, 3))
      .setNumHeaders(1).setOption('title', 'Calls and jobs done per day').setOption('legend', {position: 'bottom'})
      .setOption('colors', [DASH_BLUE, '#16803a']).setPosition(chartRow, 1, 0, 0).setOption('width', 1100).setOption('height', 300).build());
  }
}
