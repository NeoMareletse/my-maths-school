import { readStore, writeStore, daysBetween } from './preferences.js';
import { categories, parseBackup, previewMerge } from './backup-merge.js';

const find = id => document.getElementById(id);
const timeZone = 'Africa/Johannesburg';
const date = stamp => new Date(stamp).toLocaleDateString('sv-SE', { timeZone });
const display = stamp => stamp ? new Date(stamp).toLocaleString('en-GB', {
  timeZone, dateStyle: 'medium', timeStyle: 'short'
}) + ' SAST' : 'Never';

function status() {
  try {
    const store = readStore();
    const meta = store.backup ??= {};
    if (!meta.firstVisit && !meta.lastExported) {
      meta.firstVisit = new Date().toISOString();
      writeStore(store);
    }
    find('exported').textContent = 'Last exported · ' + display(meta.lastExported);
    find('imported').textContent = 'Last imported · ' + display(meta.lastImported);
    find('reminder').hidden = daysBetween(date(meta.lastExported || meta.firstVisit), date(Date.now())) < 3;
  } catch {
    find('exported').textContent = 'Backup history is unavailable. Check browser storage.';
  }
}

function settingsBackup() {
  const message = find('message');
  const device = find('device');
  const preview = find('preview');
  const picker = find('file');
  let pending;
  let selection = 0;

  function reset(text) {
    selection++;
    pending = null;
    preview.hidden = true;
    picker.value = '';
    message.textContent = text;
  }

  try {
    device.value = readStore().backup?.deviceLabel || '';
  } catch {
    reset('Couldn’t read this device’s progress. Check browser storage.');
  }

  find('export').onclick = () => {
    try {
      const { backup, ...progress } = readStore();
      if (progress.schemaVersion !== 1) throw Error('Unsupported schemaVersion on this device.');
      const now = new Date();
      const exportedAt = now.toISOString();
      const deviceLabel = device.value.trim() || 'My device';
      const file = { ...progress, settings: progress.settings || {}, exportedAt, deviceLabel };
      const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      const hhmm = now.toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).replace(':', '');
      link.download = 'my-maths-school-backup-' + date(now) + '-' + hhmm + '.json';
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      writeStore({ ...progress, backup: {
        ...backup, deviceLabel, lastExported: exportedAt, settingsExportedAt: exportedAt
      } });
      device.value = deviceLabel;
      reset('Download started. Check your downloads for ' + link.download);
    } catch (error) {
      reset('Couldn’t finish exporting. ' + error.message);
    }
  };

  picker.onchange = async () => {
    const file = picker.files[0];
    const token = ++selection;
    pending = null;
    preview.hidden = true;
    if (!file) return reset('No file selected.');
    message.textContent = 'Checking backup…';
    try {
      const data = parseBackup(await file.text());
      const response = await fetch('./data/content/placement.json');
      if (!response.ok) throw Error('Couldn’t load placement data. Please try again.');
      const source = await response.json();
      if (token !== selection) return;
      const local = readStore();
      const result = previewMerge(local, data, source);
      const body = preview.querySelector('tbody');
      body.replaceChildren();
      for (const [key, label] of Object.entries(categories)) {
        const row = body.insertRow();
        for (const value of [label, result.incoming[key], result.before[key], result.added[key]]) {
          row.insertCell().textContent = value;
        }
      }
      find('origin').textContent = data.deviceLabel + ' · Exported ' + display(data.exportedAt);
      find('policy').textContent = result.takeSettings
        ? 'This file is newer. Its settings, exam dates and placement schedule will apply.'
        : 'This device keeps its settings, exam dates and placement schedule.';
      message.textContent = 'Review the counts before confirming. Nothing has changed yet.';
      pending = { snapshot: JSON.stringify(local), ...result };
      preview.hidden = false;
    } catch (error) {
      if (token === selection) reset('Import stopped. ' + error.message);
    }
  };

  find('cancel').onclick = () => reset('Import cancelled. Nothing changed.');
  find('confirm').onclick = () => {
    if (!pending) return;
    try {
      if (JSON.stringify(readStore()) !== pending.snapshot) {
        return reset('Progress changed since the preview. Choose the file again to review updated counts.');
      }
      const { merged, added, takeSettings } = pending;
      merged.backup.lastImported = new Date().toISOString();
      writeStore(merged);
      const summary = Object.entries(categories).filter(([key]) => added[key])
        .map(([key, label]) => label + ' +' + added[key]);
      reset('Merge complete. ' + (summary.join(' · ') || 'No new records.') +
        (takeSettings ? ' File settings applied.' : ' Device settings kept.'));
      window.dispatchEvent(new Event('backup-merged'));
    } catch {
      reset('Couldn’t save the merge. Check available browser storage and try again.');
    }
  };
}

if (find('backup')) settingsBackup();
if (find('backup-status')) {
  status();
  window.addEventListener('storage', status);
}
