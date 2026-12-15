(() => {
  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Private browsing */ }
  }

  const theme = $('#theme');
  function labelTheme() {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    theme.title = 'Switch to ' + next + ' mode';
    theme.setAttribute('aria-label', theme.title);
  }
  labelTheme();
  theme.addEventListener('click', () => {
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
  nav.addEventListener('focusout', e => {
    if (!nav.contains(e.relatedTarget) && e.relatedTarget !== menu) setMenu(false);
  });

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
