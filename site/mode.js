(function () {
  var d = document.documentElement, m = null;
  try { m = localStorage.getItem('bb-mode'); } catch (e) { }
  if (m !== 'dark' && m !== 'light') m = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  d.setAttribute('data-mode', m);
})();
