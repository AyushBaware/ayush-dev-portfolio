(function () {
  try {
    var saved = window.localStorage.getItem('theme');
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    var root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.backgroundColor = '#070b12';
      root.style.color = '#eef2f7';
    } else {
      root.classList.remove('dark');
      root.style.backgroundColor = '#e9edf2';
      root.style.color = '#0f172a';
    }

    // Discover only the active theme's hero poster before main JS bundles finish downloading.
    if (window.location.pathname === '/' && document.head) {
      var preload = document.createElement('link');
      preload.rel = 'preload';
      preload.as = 'image';
      preload.type = 'image/webp';
      var base = theme === 'dark' ? '/robot-poster-dark' : '/robot-poster-light';
      preload.href = base + '.webp';
      preload.setAttribute('imagesrcset', base + '-sm.webp 380w, ' + base + '.webp 560w');
      preload.setAttribute('imagesizes', '(max-width: 639px) 320px, (max-width: 1023px) 420px, 560px');
      preload.setAttribute('fetchpriority', 'high');
      document.head.appendChild(preload);
    }
  } catch {
    document.documentElement.classList.add('dark');
  }
})();
