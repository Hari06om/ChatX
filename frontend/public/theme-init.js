// Apply the saved theme before first paint to avoid a flash (kept external for the CSP).
try {
  var saved = JSON.parse(localStorage.getItem('chatx:settings') || '{}').theme;
  document.documentElement.dataset.theme = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'chatx-dark' : 'chatx-light');
} catch (e) { /* ignore */ }
