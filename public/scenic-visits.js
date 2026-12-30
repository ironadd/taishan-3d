// First-party page totals only. Local copies, forks and previews never report.
(() => {
  const project = document.currentScript?.dataset.scenic;
  if (!project || location.origin !== 'https://ironadd.github.io') return;
  const root = project === 'ironadd.github.io' ? '/' : '/' + project + '/';
  if (location.pathname !== root && location.pathname !== root + 'index.html') return;
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1' ||
      navigator.globalPrivacyControl || navigator.webdriver ||
      new URLSearchParams(location.search).get('stats') === 'off') return;

  // Count once after a second in the foreground, even when restored from bfcache.
  let pending;
  function ready() {
    clearTimeout(pending);
    if (document.visibilityState !== 'visible') return;
    pending = setTimeout(() => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', ready);
      fetch('https://118.190.159.37/v1/hit', {
        method: 'POST', body: project, mode: 'cors', credentials: 'omit',
        referrerPolicy: 'no-referrer', redirect: 'error', keepalive: true
      }).catch(() => {});
    }, 1000);
  }
  document.addEventListener('visibilitychange', ready);
  ready();
})();
