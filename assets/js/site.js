(() => {
  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Private browsing */ }
  }

  const theme = $('#theme');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  let followSystem = true;
  try { followSystem = !localStorage.getItem('yz-theme'); } catch {}
  function labelTheme() {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    theme.title = 'Switch to ' + next + ' mode';
    theme.setAttribute('aria-label', theme.title);
  }
  labelTheme();
  systemTheme.addEventListener('change', event => {
    if (!followSystem) return;
    root.dataset.theme = event.matches ? 'dark' : 'light';
    labelTheme();
  });
  theme.addEventListener('click', () => {
    followSystem = false;
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    store('yz-theme', root.dataset.theme);
    labelTheme();
  });

  const menu = $('#menu');
  const nav = $('#nav');
  function setMenu(open) {
    nav.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', open);
    menu.querySelector('use').setAttribute('href', '/images/icons.svg#' + (open ? 'close' : 'open'));
  }
  menu.addEventListener('click', e => {
    const opening = !nav.classList.contains('expanded');
    setMenu(opening);
    if (opening && !e.detail) nav.querySelector('a').focus();
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && nav.classList.contains('expanded')) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('expanded')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (nav.classList.contains('expanded') && !nav.contains(e.target) && e.target !== menu) setMenu(false);
  });
  matchMedia('(max-width: 48.4375em)').addEventListener('change', () => setMenu(false));

  const address = $('#copy-email');
  if (address) {
    const link = address.previousElementSibling;
    const status = address.nextElementSibling;
    let reset;
    address.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(link.textContent);
        status.textContent = 'Copied';
      } catch {
        const range = new Range();
        range.selectNodeContents(link);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Select and copy';
      }
      clearTimeout(reset);
      reset = setTimeout(() => { status.textContent = ''; }, 2200);
    });
  }
})();
