(() => {
  'use strict';

  const frame = document.getElementById('appContent');
  const DEFAULT_PAGE = 'home.html';
  const PAGE_PARAM = 'page';
  const shellBase = new URL('.', window.location.href);

  // Only pages that live next to index.html (same origin, same folder or below) may be restored.
  const resolveInnerPage = (value) => {
    if (!value) return null;
    try {
      const target = new URL(value, shellBase);
      if (target.protocol !== shellBase.protocol || target.host !== shellBase.host) return null;
      if (!target.pathname.startsWith(shellBase.pathname)) return null;
      if (!/\.html$/i.test(target.pathname)) return null;
      if (/(?:^|\/)index\.html$/i.test(target.pathname.slice(shellBase.pathname.length))) return null;
      return target;
    } catch (error) {
      return null;
    }
  };

  const toShellRelative = (url) => `${url.pathname.slice(shellBase.pathname.length)}${url.search}${url.hash}`;

  // Open the page the address bar points at, so a browser reload stays on the same page.
  const requestedPage = resolveInnerPage(new URLSearchParams(window.location.search).get(PAGE_PARAM));
  const initialSrc = requestedPage ? toShellRelative(requestedPage) : DEFAULT_PAGE;
  // 播放開場動畫時，等開場畫面準備好才開始載入首頁（opening-loader.js 負責），避免兩邊搶資源讓開場卡頓
  if (window.__pickoolOpening) window.__pickoolOpeningSrc = initialSrc;
  else frame.src = initialSrc;

  // Last page reported by the iframe. Pages opened from file:// count as another origin,
  // so the shell cannot read the iframe's location: each page reports it via page-sync.js.
  let lastInnerHref = null;

  const syncAddressBar = (reportedHref, reportedTitle) => {
    let href = reportedHref;
    let title = reportedTitle;
    if (!href) {
      try {
        href = frame.contentWindow.location.href;
        title = frame.contentDocument && frame.contentDocument.title;
      } catch (error) {
        return;
      }
    }
    const inner = resolveInnerPage(href);
    if (!inner) return;
    lastInnerHref = inner.href;

    const relative = toShellRelative(inner);
    const shellUrl = new URL(window.location.href);
    if (relative === DEFAULT_PAGE) shellUrl.searchParams.delete(PAGE_PARAM);
    else shellUrl.searchParams.set(PAGE_PARAM, relative);
    shellUrl.hash = '';
    if (shellUrl.href !== window.location.href) {
      try {
        window.history.replaceState(window.history.state, '', shellUrl.href);
      } catch (error) {
        console.warn('Unable to remember the current page in the address bar.', error);
      }
    }
    if (title) document.title = title;
  };

  window.addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow) return;
    const data = event.data;
    if (!data || data.type !== 'pickme:page' || typeof data.href !== 'string') return;
    syncAddressBar(data.href, typeof data.title === 'string' ? data.title : '');
    updateTheme();
  });
  const musicToggle = document.createElement('button');
  musicToggle.className = 'music-toggle';
  musicToggle.id = 'musicToggle';
  musicToggle.type = 'button';
  musicToggle.setAttribute('aria-label', '關閉音樂');
  musicToggle.setAttribute('aria-pressed', 'true');
  musicToggle.hidden = true;
  const musicIcon = document.createElement('span');
  musicIcon.setAttribute('aria-hidden', 'true');
  musicIcon.textContent = '♫';
  musicToggle.appendChild(musicIcon);
  const musicToggleParent = document.body;
  const dayMusic = document.getElementById('dayMusic');
  const nightMusic = document.getElementById('nightMusic');
  const musicStatus = document.getElementById('musicStatus');
  const THEME_STORAGE_KEY = 'pickme_theme';
  const MUSIC_STORAGE_KEY = 'pickme_music_enabled';
  const HOME_PAGE_PATH = /(?:^|\/)home\.html$/i;
  let activeMusic = null;
  let musicEnabled = true;
  try {
    const savedMusicPreference = window.localStorage.getItem(MUSIC_STORAGE_KEY);
    if (savedMusicPreference === null) {
      window.localStorage.setItem(MUSIC_STORAGE_KEY, 'true');
      musicEnabled = true;
    } else {
      musicEnabled = savedMusicPreference !== 'false';
    }
  } catch (error) {
    console.warn('Unable to read the music preference.', error);
  }

  /* ---------- 全站音樂（36 個工具遊戲頁面不播） ----------
     - 進入工具遊戲頁：換頁的 loading 期間慢慢淡出
     - 回到一般頁面：慢慢淡入
     - 日夜切換：兩首音樂交叉淡化，不會一下子切斷
     音樂開關按鈕只放在首頁（和日夜切換鈕並排），設定全站共用 */
  const GAME_PAGE_PATH = /\/(?:tool|food|travel|draw|gift|outfit|challenge)\/[^/]+\.html$/i;
  const MAX_VOLUME = 0.85;
  const FADE_NAV = 900;      // 進入工具遊戲頁時淡出（loading 期間）
  const FADE_IN = 1400;      // 淡入
  const FADE_THEME = 1600;   // 日夜交叉淡化

  const currentPath = () => {
    let path = '';
    try {
      path = frame.contentWindow.location.pathname;
    } catch (error) {
      path = lastInnerHref ? new URL(lastInnerHref).pathname : '';
    }
    // 內容頁還沒載入（about:blank）時，用即將載入的頁面判斷
    if (!path || path === 'blank') {
      const pending = frame.getAttribute('src') || window.__pickoolOpeningSrc || DEFAULT_PAGE;
      try { path = new URL(pending, shellBase).pathname; } catch (error) { path = ''; }
    }
    return path;
  };
  const isHomePage = () => HOME_PAGE_PATH.test(currentPath());
  const isMusicPath = (path) => !GAME_PAGE_PATH.test(path || '');
  let heading = null;   // 正要前往的頁面（換頁 loading 期間）

  // 音量漸變（用計時器，分頁在背景時也能完成）
  const fades = new Map();
  const fade = (audio, to, ms, done) => {
    clearInterval(fades.get(audio));
    const from = audio.volume, start = performance.now();
    if (ms <= 0 || Math.abs(from - to) < .01) { audio.volume = to; done?.(); return; }
    fades.set(audio, setInterval(() => {
      const k = Math.min(1, (performance.now() - start) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * (k * k * (3 - 2 * k))));
      if (k >= 1) { clearInterval(fades.get(audio)); fades.delete(audio); done?.(); }
    }, 30));
  };
  const fadeOutAndPause = (audio, ms) => {
    if (!audio || audio.paused) return;
    fade(audio, 0, ms, () => audio.pause());
  };

  const getIsNight = () => {
    let savedTheme = null;
    try {
      savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    } catch (error) {
      console.warn('Unable to read the theme preference.', error);
    }
    if (savedTheme === 'day' || savedTheme === 'night') return savedTheme === 'night';
    try {
      return frame.contentDocument.body.classList.contains('is-night');
    } catch (error) {
      // 讀不到內容頁時依時間
    }
    const hour = new Date().getHours();
    return hour >= 18 || hour < 6;
  };

  const updateMusicControl = () => {
    if (!isHomePage()) {
      musicToggle.remove();
      return;
    }
    if (!activeMusic) return;
    if (!musicToggle.isConnected) musicToggleParent.appendChild(musicToggle);
    const isPlaying = musicEnabled && !activeMusic.paused;
    const label = isPlaying ? '關閉音樂' : '播放音樂';
    musicToggle.classList.toggle('is-playing', isPlaying);
    musicToggle.setAttribute('aria-pressed', String(isPlaying));
    musicToggle.setAttribute('aria-label', label);
    musicToggle.hidden = false;
  };

  // 依目前狀態決定：哪一首要（淡入）播放、哪一首要淡出
  const shouldPlay = () => musicEnabled && isMusicPath(heading || currentPath());
  const sync = (ms = FADE_IN) => {
    if (!dayMusic || !nightMusic) return;
    [dayMusic, nightMusic].forEach((audio) => {
      if (audio === activeMusic && shouldPlay()) {
        if (audio.paused) {
          audio.volume = 0;
          audio.play().then(() => {
            if (musicStatus) musicStatus.textContent = '';
            fade(audio, MAX_VOLUME, ms);
            updateMusicControl();
          }).catch((error) => {
            updateMusicControl();
            if (error.name === 'NotAllowedError') {
              if (musicStatus) musicStatus.textContent = '瀏覽器阻止自動播放，請按音符按鈕播放音樂。';
              return;
            }
            if (musicStatus) musicStatus.textContent = '音樂播放失敗，請稍後再試。';
            console.error('Unable to play site music.', error);
          });
        } else {
          fade(audio, MAX_VOLUME, ms);
        }
      } else {
        fadeOutAndPause(audio, ms);
      }
    });
    updateMusicControl();
  };

  const tryPlayAfterUserGesture = () => {
    if (shouldPlay() && activeMusic && activeMusic.paused) sync();
  };
  window.addEventListener('pointerdown', tryPlayAfterUserGesture, { once: true });
  window.addEventListener('keydown', tryPlayAfterUserGesture, { once: true });

  const updateTheme = () => {
    if (!dayMusic || !nightMusic) {
      if (musicStatus) musicStatus.textContent = '音樂元件載入失敗。';
      return;
    }
    const nextMusic = getIsNight() ? nightMusic : dayMusic;
    const isNight = nextMusic === nightMusic;
    document.documentElement.classList.toggle('is-night', isNight);
    document.body.classList.toggle('is-night', isNight);
    const switched = activeMusic && activeMusic !== nextMusic;
    activeMusic = nextMusic;
    // 日夜切換：交叉淡化（新的一首從同樣的節奏感開始淡入，舊的一首淡出）
    sync(switched ? FADE_THEME : FADE_IN);
  };

  // 準備前往某一頁（由換頁 loader 或點連結通知）：要去工具遊戲頁就在 loading 期間淡出
  let headingTimer = 0;
  const headTo = (href) => {
    try {
      const path = new URL(href, frame.contentWindow?.location.href || location.href).pathname;
      if (isMusicPath(path)) return;
      heading = path;
      sync(FADE_NAV);
      // 換頁被取消（例如拖曳時的點擊）就恢復音樂
      clearTimeout(headingTimer);
      headingTimer = setTimeout(() => { if (heading) { heading = null; sync(); } }, 6000);
    } catch (error) {
      // 無法解析就不處理
    }
  };
  window.addEventListener('pickool:navigate', (event) => headTo(event.detail?.href));

  musicToggle.addEventListener('click', () => {
    if (!activeMusic) return;
    musicEnabled = !(musicEnabled && !activeMusic.paused);
    try {
      window.localStorage.setItem(MUSIC_STORAGE_KEY, String(musicEnabled));
    } catch (error) {
      console.warn('Unable to save the music preference.', error);
    }
    if (musicStatus) musicStatus.textContent = musicEnabled ? '' : '音樂已關閉。';
    sync(500);
  });

  [dayMusic, nightMusic].forEach((music) => {
    music.addEventListener('play', updateMusicControl);
    music.addEventListener('pause', updateMusicControl);
    music.addEventListener('error', () => {
      if (music !== activeMusic) return;
      if (musicStatus) musicStatus.textContent = '音樂檔案載入失敗。';
      console.error('Unable to load site music.', music.error);
    });
  });

  frame.addEventListener('load', () => {
    heading = null;
    clearTimeout(headingTimer);
    syncAddressBar();
    try {
      frame.contentWindow.addEventListener('hashchange', syncAddressBar);
    } catch (error) {
      // Cross-origin pages cannot be observed.
    }
    updateTheme();

    try {
      const embeddedDocument = frame.contentDocument;
      if (!embeddedDocument) return;

      embeddedDocument.addEventListener('pointerdown', tryPlayAfterUserGesture, { once: true });
      embeddedDocument.addEventListener('keydown', tryPlayAfterUserGesture, { once: true });

      const themeToggle = embeddedDocument.getElementById('themeToggle');
      if (themeToggle) themeToggle.addEventListener('click', () => window.setTimeout(updateTheme, 0));
      // 點連結前往工具遊戲頁：馬上開始淡出（有些頁面用自己的換場動畫，不經過換頁 loader）
      embeddedDocument.addEventListener('click', (event) => {
        const Element = frame.contentWindow.Element;
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        if (link && link.target !== '_blank') headTo(link.href);
      });
    } catch (error) {
      console.warn('Unable to observe the embedded page.', error);
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) updateTheme();
  });

  updateTheme();
})();
