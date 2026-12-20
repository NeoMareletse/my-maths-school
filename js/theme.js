const toggle = document.querySelector('button');
let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
try {
  theme = localStorage.getItem('theme') || theme;
} catch {
  // Storage may be disabled.
}

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  toggle.textContent = dark ? '☀' : '☾';
  toggle.setAttribute('aria-label', dark ? 'Use light mode' : 'Use dark mode');
}

toggle.onclick = () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Keep the selection for this page.
  }
};
applyTheme();
