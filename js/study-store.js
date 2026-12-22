import { readStore, writeStore } from './preferences.js';

export function records(group) {
  try {
    return readStore().study?.[group] ?? [];
  } catch {
    return [];
  }
}

export function save(group, entry, message) {
  try {
    const store = readStore();
    store.study ??= {};
    const list = store.study[group] ??= [];
    list.push({ ...entry, timestamp: new Date().toISOString() });
    writeStore(store);
    return true;
  } catch {
    message.textContent = 'Couldn’t save this change. Check your browser storage and try again.';
    return false;
  }
}
