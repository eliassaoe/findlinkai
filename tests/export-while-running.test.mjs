// Pins the 22 Dec 2026 fix: Export does nothing but explain while a list is running
// (docs/export-while-running.md).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const s = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
assert.ok(s.includes('id="bulkExportBtn"'), 'export button has an id');
const dl = s.slice(s.indexOf('async function downloadResults('));
const guard = dl.indexOf('if(isBulkProcessing && !isPreviewOnly)');
assert.ok(guard > 0 && guard < dl.indexOf('ensureSubscribedForExport()'), 'running guard comes before the paywall');
assert.ok(s.includes("bulk_export_clicked_while_running"), 'event tracked');
const pb = s.slice(s.indexOf('async function processBulk('));
assert.ok(pb.indexOf('lfSetExportRunning(true)') < pb.indexOf('lfSetExportRunning(false)'), 'disabled at start, restored at end');
console.log('export-while-running: ok');
