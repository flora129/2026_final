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

  const isHomePage = () => {
    try {
      const pathname = frame.contentWindow.location.pathname;
      return HOME_PAGE_PATH.test(pathname);
    } catch (error) {
      if (lastInnerHref) return HOME_PAGE_PATH.test(new URL(lastInnerHref).pathname);
      console.warn('Unable to determine the embedded page; disabling site music.', error);
      return false;
    }
  };

  const stopSiteMusic = () => {
    if (dayMusic) dayMusic.pause();
    if (nightMusic) nightMusic.pause();
    activeMusic = null;
    musicToggle.remove();
    if (musicStatus) musicStatus.textContent = '';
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
      console.warn('Unable to read the embedded page theme; using the local time.', error);
    }

    const hour = new Date().getHours();
    return hour >= 18 || hour < 6;
  };

  const updateMusicControl = () => {
    if (!musicToggle) return;
    if (!isHomePage()) {
      musicToggle.remove();
      return;
    }
    if (!activeMusic) return;

    if (!musicToggle.isConnected) musicToggleParent.appendChild(musicToggle);
    const isPlaying = !activeMusic.paused;
    const label = isPlaying ? '關閉音樂' : '播放音樂';
    musicToggle.classList.toggle('is-playing', isPlaying);
    musicToggle.setAttribute('aria-pressed', String(isPlaying));
    musicToggle.setAttribute('aria-label', label);
    musicToggle.hidden = false;
  };

  const playActiveMusic = async () => {
    if (!activeMusic || !musicEnabled || !isHomePage()) return;

    try {
      await activeMusic.play();
      if (!isHomePage()) {
        activeMusic.pause();
        return;
      }
      if (musicStatus) musicStatus.textContent = '';
    } catch (error) {
      updateMusicControl();
      if (error.name === 'NotAllowedError') {
        if (musicStatus) musicStatus.textContent = '瀏覽器阻止自動播放，請按音符按鈕播放音樂。';
        return;
      }

      if (musicStatus) musicStatus.textContent = '音樂播放失敗，請稍後再試。';
      console.error('Unable to play site music.', error);
    }
  };

  const tryPlayAfterUserGesture = () => {
    if (musicEnabled && activeMusic && activeMusic.paused) playActiveMusic();
  };

  window.addEventListener('pointerdown', tryPlayAfterUserGesture, { once: true });
  window.addEventListener('keydown', tryPlayAfterUserGesture, { once: true });

  const updateTheme = () => {
    if (!dayMusic || !nightMusic) {
      stopSiteMusic();
      if (musicStatus) musicStatus.textContent = '音樂元件載入失敗。';
      return;
    }

    const nextMusic = getIsNight() ? nightMusic : dayMusic;
    const isNight = nextMusic === nightMusic;
    document.documentElement.classList.toggle('is-night', isNight);
    document.body.classList.toggle('is-night', isNight);

    if (activeMusic !== nextMusic) {
      if (activeMusic) activeMusic.pause();
      activeMusic = nextMusic;
    }

    if (!isHomePage()) {
      stopSiteMusic();
      return;
    }

    updateMusicControl();
    if (musicEnabled && activeMusic.paused) playActiveMusic();
  };

  musicToggle.addEventListener('click', () => {
    if (!activeMusic || !isHomePage()) return;

    if (!activeMusic.paused) {
      musicEnabled = false;
      try {
        window.localStorage.setItem(MUSIC_STORAGE_KEY, 'false');
      } catch (error) {
        console.warn('Unable to save the music preference.', error);
      }
      activeMusic.pause();
      if (musicStatus) musicStatus.textContent = '音樂已關閉。';
      updateMusicControl();
      return;
    }

    musicEnabled = true;
    try {
      window.localStorage.setItem(MUSIC_STORAGE_KEY, 'true');
    } catch (error) {
      console.warn('Unable to save the music preference.', error);
    }
    playActiveMusic();
    updateMusicControl();
  });

  [dayMusic, nightMusic].forEach((music) => {
    music.addEventListener('play', () => {
      if (!isHomePage()) {
        music.pause();
        return;
      }

      updateMusicControl();
    });
    music.addEventListener('pause', updateMusicControl);
    music.addEventListener('error', () => {
      if (music !== activeMusic) return;

      if (musicStatus) musicStatus.textContent = '音樂檔案載入失敗。';
      console.error('Unable to load site music.', music.error);
    });
  });

  frame.addEventListener('load', () => {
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
      embeddedDocument.addEventListener('click', (event) => {
        const Element = frame.contentWindow.Element;
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        if (!link) return;

        const destination = new URL(link.href, embeddedDocument.location.href);
        if (!HOME_PAGE_PATH.test(destination.pathname)) stopSiteMusic();
      }, true);
    } catch (error) {
      console.warn('Unable to observe the embedded page.', error);
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) updateTheme();
  });

  updateTheme();
})();