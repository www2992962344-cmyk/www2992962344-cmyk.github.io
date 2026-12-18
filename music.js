(() => {
  'use strict';
  const song = 'https://music.apple.com/cn/album/never-learn/1663699419?i=1663699421';
  const note = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M20.7 2.3a1 1 0 0 0-.85-.2L8.5 4.5a1.25 1.25 0 0 0-1 1.23v10.15c-.76-.18-1.65-.13-2.54.16-2.13.66-3.34 2.41-2.84 3.99.49 1.58 2.49 2.27 4.56 1.62 1.92-.6 2.86-1.83 2.86-3.63V9.06L19 7.03v6.46a5.4 5.4 0 0 0-2.58.15c-2.11.65-3.35 2.4-2.84 3.98.5 1.58 2.49 2.27 4.56 1.62C20 18.66 21 17.43 21 15.58V3.04a1 1 0 0 0-.3-.74Z"/></svg>';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'music-toggle';
  toggle.setAttribute('aria-controls', 'music-panel');
  toggle.setAttribute('aria-label', '音乐 · 林俊杰《学不会》');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.title = '音乐 · 林俊杰《学不会》';
  toggle.innerHTML = note + '<span>学不会</span>';

  // 播放器独立于各页正文，展开前不连接音乐服务。
  const panel = document.createElement('aside');
  panel.id = 'music-panel';
  panel.setAttribute('aria-label','音乐播放器');
  panel.inert = true;
  panel.setAttribute('inert','');
  panel.innerHTML = `
    <div class="music-heading">
      <div><strong>学不会</strong><span>　林俊杰</span></div>
      <div class="music-actions">
        <button type="button" title="收起播放器" aria-label="收起播放器" data-fold>
          <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg>
        </button>
        <button type="button" title="停止并关闭" aria-label="停止并关闭" data-stop>
          <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg>
        </button>
      </div>
    </div>
    <div class="music-embed"></div>
    <div class="music-bottom"><span>未登录可试听 30 秒</span>
      <a href="${song}" target="_blank" rel="noopener noreferrer">在 Apple Music 打开 <span aria-hidden="true">↗</span></a>
    </div>`;
  document.body.append(panel);
  const slot = panel.querySelector('.music-embed');
  const fold = panel.querySelector('[data-fold]');
  const isOpen = () => !panel.hasAttribute('inert');
  function show(open) {
    panel.toggleAttribute('inert',!open);
    toggle.setAttribute('aria-expanded',String(open));
    if (open && !slot.firstChild) {
      const player = document.createElement('iframe');
      player.title = 'Apple Music · 林俊杰《学不会》';
      player.allow = 'autoplay *; encrypted-media *; fullscreen *; clipboard-write';
      player.referrerPolicy = 'strict-origin-when-cross-origin';
      player.src = song.replace('music.apple.com','embed.music.apple.com') + '&l=zh-Hans-CN&theme=dark';
      slot.append(player);
    }
    toggle.classList.toggle('loaded',!!slot.firstChild);
  }
  toggle.onclick = () => {
    show(!isOpen());
    if (isOpen()) fold.focus({preventScroll:true});
  };
  fold.onclick = () => {show(false);toggle.focus({preventScroll:true})};
  panel.querySelector('[data-stop]').onclick = () => {slot.replaceChildren();fold.click()};
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && isOpen()) fold.click();
  });
  document.addEventListener('click',e => {
    if (isOpen() && !panel.contains(e.target) && !toggle.contains(e.target)) show(false);
  });

  let pageEvents, requested, currentPath = location.pathname;
  function mount() {
    pageEvents = new AbortController();
    const signal = pageEvents.signal;
    const listen = (target,type,fn,options) => target.addEventListener(type,fn,{...options,signal});
    const tools = document.querySelector('.bar .tools');
    if (tools) tools.prepend(toggle);
    else document.querySelector('.bar .git').before(toggle);
    if (document.querySelector('#items')) window.mountStudio(listen);
    if (document.querySelector('#passage')) window.mountReading(listen);
  }
  mount();
  if (new URLSearchParams(location.search).get('music') === '1') show(true);

  // 仅在已加载播放器时接管本站作品链接。外链、新标签页和普通阅读保留浏览器原有行为。
  const pagePath = /^\/(?:index\.html|read\/(?:index\.html|(?:alley|rewind|sunny|stage)\.html)?)?$/;
  async function visit(url, fromHistory, state) {
    requested?.abort();
    const request = requested = new AbortController();
    const timer = setTimeout(() => request.abort(), 9000);
    show(false);
    try {
      const response = await fetch(url.pathname, {signal:request.signal,mode:'same-origin'});
      if (!response.ok) throw Error('Page unavailable');
      const markup = await response.text();
      if (request !== requested) return;
      const doc = new DOMParser().parseFromString(markup,'text/html');
      const site = doc.getElementById('site');
      if (!site || !site.querySelector('header .bar')) throw Error('Full navigation required');
      if (!fromHistory) {
        history.replaceState({...history.state,scrollTop:scrollY},'',location.href);
        history.pushState({},'',url.href);
      }
      currentPath = url.pathname;
      pageEvents.abort();
      document.querySelector('dialog[open]')?.close();
      document.title = doc.title;
      const meta = 'meta[name="description"],meta[name="theme-color"],meta[property^="og:"],link[rel="canonical"]';
      document.head.querySelectorAll(meta).forEach(node=>node.remove());
      doc.head.querySelectorAll(meta).forEach(node=>document.head.append(document.importNode(node,true)));
      document.getElementById('reading-theme').media = doc.body.className ? 'all' : 'not all';
      document.body.className = doc.body.className;
      document.getElementById('site').replaceWith(document.importNode(site,true));
      mount();
      if (!document.querySelector('dialog[open]')) {
        const main = document.querySelector('main');
        main.tabIndex = -1;
        main.focus({preventScroll:true});
      }
      const anchor = document.getElementById(url.hash.slice(1));
      if (fromHistory && Number.isFinite(state?.scrollTop)) window.scrollTo({top:state.scrollTop,behavior:'instant'});
      else if (anchor) anchor.scrollIntoView({behavior:'instant'});
      else window.scrollTo({top:0,behavior:'instant'});
    } catch {
      if (request !== requested) return;
      if (fromHistory) location.reload();
      else location.assign(url.href);
    } finally {
      clearTimeout(timer);
      if (requested === request) requested = null;
    }
  }
  document.addEventListener('click',e => {
    if (!slot.firstChild || e.defaultPrevented || e.button || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey) return;
    const link = e.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !pagePath.test(url.pathname) || url.pathname === currentPath) return;
    e.preventDefault();
    visit(url,false);
  });
  window.addEventListener('popstate',e => {
    if (location.pathname !== currentPath) visit(new URL(location.href),true,e.state);
    else if (requested) {requested.abort();requested = null}
  });
})();
