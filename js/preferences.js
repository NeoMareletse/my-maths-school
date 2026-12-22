const key = 'mms.v1';

export function readStore() {
  return JSON.parse(localStorage.getItem(key) || '{"schemaVersion":1}');
}

export let preferences = {};
try {
  preferences = readStore().settings || {};
} catch {
  // Use calendar defaults when browser storage is unavailable.
}

export function savePreferences(values) {
  const store = readStore();
  if (values.placementStart !== preferences.placementStart) delete store.placement?.moves;
  store.settings = { ...store.settings, ...values };
  writeStore(store);
}

function showBanner() {
  document.querySelector('#debug-banner')?.remove();
  if (!preferences.debug) return;
  const banner = document.createElement('a');
  banner.id = 'debug-banner';
  banner.href = 'settings.html';
  banner.textContent = 'Debug date active · ' + preferences.debug + ' · Edit settings';
  document.querySelector('header').after(banner);
}
showBanner();

// A restored page may still show dates from before the last settings change.
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});

export function today(zone) {
  return preferences.debug || new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(new Date());
}

// Calendar arithmetic uses noon in Johannesburg, which has no daylight saving.
export const noon = day => new Date(day + 'T12:00:00+02:00');
export const daysBetween = (from, to) => (noon(to) - noon(from)) / 86400000;
export const shift = (day, days) => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Africa/Johannesburg'
}).format(noon(day).getTime() + days * 86400000);

export function writeStore(store) {
  localStorage.setItem(key, JSON.stringify(store));
  preferences = store.settings || {};
  showBanner();
}
