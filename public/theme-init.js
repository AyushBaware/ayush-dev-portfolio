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
  } catch {
    document.documentElement.classList.add('dark');
  }
})();
