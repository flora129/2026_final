(() => {
  'use strict';

  const frame = document.getElementById('appContent');
  const musicToggle = document.createElement('button');
  musicToggle.className = 'music-toggle';
  musicToggle.id = 'musicToggle';
  musicToggle.type = 'button';
  musicToggle.setAttribute('aria-label', '關閉音樂');
  musicToggle.setAttribute('aria-pressed', 'true');
  musicToggle.title = '關閉音樂';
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
  let musicEnabled = window.localStorage.getItem(MUSIC_STORAGE_KEY) !== 'false';

  const isHomePage = () => {
    try {
      return HOME_PAGE_PATH.test(frame.contentWindow.location.pathname);
    } catch (error) {
      console.warn('Unable to determine the embedded page; disabling site music.', error);
      return false;
    }
  };

  const stopSiteMusic = () => {
    dayMusic.pause();
    nightMusic.pause();
    musicToggle.remove();
    if (musicStatus) musicStatus.textContent = '';
  };

  const getIsNight = () => {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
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
    musicToggle.title = label;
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

  const updateTheme = () => {
    const nextMusic = getIsNight() ? nightMusic : dayMusic;
    document.body.classList.toggle('is-night', nextMusic === nightMusic);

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
      window.localStorage.setItem(MUSIC_STORAGE_KEY, 'false');
      activeMusic.pause();
      if (musicStatus) musicStatus.textContent = '音樂已關閉。';
      updateMusicControl();
      return;
    }

    musicEnabled = true;
    window.localStorage.setItem(MUSIC_STORAGE_KEY, 'true');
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
    updateTheme();

    try {
      const embeddedDocument = frame.contentDocument;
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