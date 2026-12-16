/**
 * SSP Slides Bank: teaching log (PHINMA accounts)
 * The app sends one record each time a teacher presents a module, using the
 * teacher's own PHINMA Google sign-in. Each record becomes a row in the
 * "Teaching log" tab of this Google Sheet.
 */
const SHEET_NAME = 'Teaching log';
const HEADERS = ['Logged at', 'Date', 'Start time', 'Teacher email', 'Campus', 'Course', 'Module',
  'Title', 'Minutes', 'Slides reached', 'Total slides', 'Finished module', 'Teacher Joy used',
  'Device', 'Session ID'];

function doGet(e) { return handle_(e); }
function doPost(e) { return handle_(e); }

function handle_(e) {
  let status = 'error', id = '';
  try {
    const raw = (e && e.parameter && e.parameter.payload) || (e && e.postData && e.postData.contents) || '';
    if (!raw) return reply_('ready', '');
    const d = JSON.parse(raw);
    id = String(d.id || '');
    status = save_(d);
  } catch (err) {
    status = 'error';
  }
  return reply_(status, id);
}

function save_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET_NAME);
    if (!sh) {
      sh = ss.insertSheet(SHEET_NAME);
      sh.appendRow(HEADERS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    }
    const last = sh.getLastRow();
    if (last > 1) {
      const ids = sh.getRange(2, HEADERS.length, last - 1, 1).getValues().flat();
      if (ids.indexOf(String(d.id)) >= 0) return 'duplicate';
    }
    const start = new Date(d.start);
    sh.appendRow([
      new Date(),
      Utilities.formatDate(start, 'Asia/Manila', 'yyyy-MM-dd'),
      Utilities.formatDate(start, 'Asia/Manila', 'h:mm a'),
      clean_(d.teacher), clean_(d.campus), clean_(d.course), clean_(d.code), clean_(d.title),
      Number(d.minutes) || 0, Number(d.reached) || 0, Number(d.total) || 0,
      d.finished ? 'Yes' : 'No', d.vt ? 'Yes' : 'No', clean_(d.device), clean_(d.id)
    ]);
    return 'ok';
  } finally {
    lock.releaseLock();
  }
}

// Tells the app whether the row was saved.
function reply_(status, id) {
  const msg = JSON.stringify({ ssp: 'teaching-log', status: status, id: id });
  return HtmlService.createHtmlOutput('<script>window.top.postMessage(' + msg + ', "*");</script>' + status)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Keeps text as plain text (no formulas) and short.
function clean_(v) {
  v = String(v == null ? '' : v).slice(0, 200);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
