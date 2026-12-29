// Runs before the page is drawn, so dark mode does not flash white.
(function () {
  var theme;
  try { theme = localStorage.getItem('ch-theme'); } catch (e) {}
  if (!theme) theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.add('js');
})();
