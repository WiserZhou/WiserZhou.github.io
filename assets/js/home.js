(() => {
  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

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
    drawSurface();
  });

  const menu = $('#menu');
  const nav = $('#nav');
  function setMenu(open) {
    nav.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', open);
    menu.querySelector('use').setAttribute('href', 'images/icons.svg#' + (open ? 'close' : 'open'));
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

  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(a => $(a.hash));
  function markSection() {
    const cutoff = $('.mast').offsetHeight + 90;
    const bottom = window.scrollY + window.innerHeight + 2 >= root.scrollHeight;
    let index = sections.reduce((current, section, i) =>
      section.getBoundingClientRect().top <= cutoff ? i : current, 0);
    if (bottom) {
      // Near the footer, more than one anchor can end at the same scroll offset.
      const selected = links.findIndex(a => a.hash === location.hash);
      index = selected >= 0 && sections[selected].getBoundingClientRect().top >= 0 ? selected : links.length - 1;
    }
    if (links[index].hasAttribute('aria-current')) return;
    links.forEach(a => a.removeAttribute('aria-current'));
    links[index].setAttribute('aria-current', 'location');
  }
  markSection();
  addEventListener('scroll', markSection, { passive: true });
  addEventListener('resize', markSection);
  addEventListener('hashchange', markSection);

  const layouts = document.querySelectorAll('[data-view]');
  function setLayout(layout) {
    $('.papers').dataset.layout = layout;
    layouts.forEach(button => button.setAttribute('aria-pressed', layout === button.dataset.view));
  }
  try { if (localStorage.getItem('yz-layout') === 'grid') setLayout('grid'); } catch {}
  layouts.forEach(button => button.addEventListener('click', () => {
    setLayout(button.dataset.view);
    store('yz-layout', button.dataset.view);
  }));

  // Fetch a citation only when requested. The same file is a plain link without JS.
  const dialog = $('#citation');
  const code = dialog.querySelector('code');
  const copy = $('#copy');
  const status = copy.querySelector('span');
  let timer;
  if (dialog.showModal) document.querySelectorAll('.cite').forEach(link => {
    link.addEventListener('click', async e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      dialog.querySelector('a').href = link.href;
      code.textContent = 'Loading citation…';
      copy.disabled = true;
      clearTimeout(timer);
      status.textContent = 'Copy';
      dialog.showModal();
      const controller = new AbortController();
      dialog.addEventListener('close', () => controller.abort(), { once: true });
      try {
        const response = await fetch(link.href, {signal: controller.signal});
        if (!response.ok) throw new Error(response.status);
        code.textContent = (await response.text()).trim();
        copy.disabled = false;
      } catch (error) {
        if (!controller.signal.aborted) code.textContent = 'Could not load the citation. Try the download link below.';
      }
    });
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Copied';
    } catch {
      window.getSelection().selectAllChildren(code);
      status.textContent = 'Select and copy';
    }
    clearTimeout(timer);
    timer = setTimeout(() => status.textContent = 'Copy', 2200);
  });

  // Each preview starts on its own still. Keep videos off the network until visible.
  const clips = [...document.querySelectorAll('.preview video')];
  const toggle = $('#motion-toggle');
  if ('IntersectionObserver' in window && clips[0]?.canPlayType('video/mp4')) {
    const visible = new Set();
    const loading = new WeakSet();
    const connection = navigator.connection;
    let saveData = connection?.saveData;
    function preferStills() {
      if (motion.matches || saveData) return true;
      try { return localStorage.getItem('yz-paused') === 'true'; } catch { return false; }
    }
    let paused = preferStills();
    // Keep each small video in memory after first use. Native looping in WebKit
    // can restart a streamed MP4 early and request its byte range on every pass.
    async function loadClip(clip) {
      loading.add(clip);
      const url = clip.dataset.src;
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Preview unavailable');
        clip.src = URL.createObjectURL(await response.blob());
      } catch {
        clip.src = url;
      }
      loading.delete(clip);
      sync(clip);
    }
    function sync(clip) {
      if (paused || document.hidden || !visible.has(clip)) {
        clip.pause();
        return;
      }
      if (!clip.src) {
        if (!loading.has(clip)) loadClip(clip);
        return;
      }
      if (clip.ended) clip.currentTime = 0;
      clip.play().catch(error => {
        // Some mobile power-saving modes require an explicit play gesture.
        if (error.name === 'NotAllowedError') setPaused(true);
      });
    }
    function setPaused(value) {
      paused = value;
      toggle.dataset.paused = value;
      toggle.title = (value ? 'Play' : 'Pause') + ' publication animations';
      toggle.setAttribute('aria-label', toggle.title);
      clips.forEach(sync);
    }
    setPaused(paused);
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      setPaused(!paused);
      store('yz-paused', paused);
    });
    const threshold = 0.1;
    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio >= threshold) visible.add(target);
        else visible.delete(target);
        sync(target);
      }
    }, { threshold, rootMargin: '-60px 0px 0px' });
    clips.forEach(clip => {
      clip.muted = true;
      clip.addEventListener('ended', () => sync(clip));
      clip.addEventListener('playing', () => clip.classList.add('ready'));
      clip.addEventListener('error', () => clip.classList.remove('ready'));
      observer.observe(clip);
    });
    document.addEventListener('visibilitychange', () => clips.forEach(sync));
    motion.addEventListener('change', () => setPaused(preferStills()));
    connection?.addEventListener('change', () => {
      if (saveData === connection.saveData) return;
      saveData = connection.saveData;
      setPaused(preferStills());
    });
  }

  // A sampled surface behind the portrait, drawn once at the actual display resolution.
  const canvas = $('#points');
  function drawSurface() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const ctx = canvas.getContext('2d');
    if (!ctx || !width || !height) return;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.scale(ratio, ratio);
    const dark = root.dataset.theme === 'dark';
    const mobile = width < 300;
    const rows = mobile ? 28 : 52;
    const columns = Math.round(width / (mobile ? 3.2 : 5.8));
    for (let i = 0; i <= columns; i++) {
      const t = i / columns;
      const bend = (t - .5) * Math.PI * 2;
      const fade = Math.sin(Math.PI * t) ** 1.45;
      const wave = .5 - .21 * Math.sin(bend * 1.12 - .28);
      for (let j = 0; j <= rows; j++) {
        const v = j / rows - .5;
        const z = Math.sin(bend * 1.4 + v * 3.5);
        const x = t + .075 * v * Math.sin(bend);
        const y = wave + v * .45 * Math.cos(bend + .38) + .16 * z;
        ctx.fillStyle = dark ? '#80afff' : '#2c67ea';
        ctx.globalAlpha = fade * (.46 + z * .14) * (.95 - v * .85);
        ctx.beginPath();
        ctx.arc(x * width, y * height, (mobile ? .69 : 1.04) * (1 + z * .19), 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }
  drawSurface();
  new ResizeObserver(drawSurface).observe(canvas);
})();
