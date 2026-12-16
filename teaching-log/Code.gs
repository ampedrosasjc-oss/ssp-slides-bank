/**
 * SSP Slides Bank: teaching log
 * Receives one record each time a teacher presents a module, and adds it
 * as a row in the "Teaching log" tab of this Google Sheet.
 */
const SHEET_NAME = 'Teaching log';
const HEADERS = ['Logged at', 'Date', 'Start time', 'Teacher', 'Campus', 'Course', 'Module',
  'Title', 'Minutes', 'Slides reached', 'Total slides', 'Finished module', 'Teacher Joy used',
  'Device', 'Session ID'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET_NAME);
    if (!sh) {
      sh = ss.insertSheet(SHEET_NAME);
      sh.appendRow(HEADERS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    }
    // Skip a record that was already saved (the app can resend after a weak connection).
    const last = sh.getLastRow();
    if (last > 1) {
      const ids = sh.getRange(2, HEADERS.length, last - 1, 1).getValues().flat();
      if (ids.indexOf(String(d.id)) >= 0) return ContentService.createTextOutput('duplicate');
    }
    const start = new Date(d.start);
    sh.appendRow([
      new Date(),
      Utilities.formatDate(start, 'Asia/Manila', 'yyyy-MM-dd'),
      Utilities.formatDate(start, 'Asia/Manila', 'h:mm a'),
      clean(d.teacher), clean(d.campus), clean(d.course), clean(d.code), clean(d.title),
      Number(d.minutes) || 0, Number(d.reached) || 0, Number(d.total) || 0,
      d.finished ? 'Yes' : 'No', d.vt ? 'Yes' : 'No', clean(d.device), clean(d.id)
    ]);
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('error');
  } finally {
    lock.releaseLock();
  }
}

// Keeps text as plain text (no formulas) and short.
function clean(v) {
  v = String(v == null ? '' : v).slice(0, 200);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
