(function () {
  try {
    var saved = window.localStorage.getItem('theme');
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    var root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.backgroundColor = '#030712';
      root.style.color = '#f1f5f9';
    } else {
      root.classList.remove('dark');
      root.style.backgroundColor = '#f8fafc';
      root.style.color = '#0f172a';
    }
  } catch {
    document.documentElement.classList.add('dark');
  }
})();
