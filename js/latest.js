window.addEventListener('pageshow', () => {
  const latest = document.querySelector('#latest');
  try {
    const result = JSON.parse(localStorage.getItem('latestDiagnostic'));
    latest.textContent = result ? result.score + ' / ' + result.total : '—';
  } catch {
    latest.textContent = 'Unavailable';
  }
});
