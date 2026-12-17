(() => {
  'use strict';

  const scriptUrl = document.currentScript.src;
  const assetUrl = (path) => new URL(path, scriptUrl).href;

  function initializeSharedEffects() {
    if (!document.body.classList.contains('topics-page') && !document.querySelector('.pickme-tool-nav')) {
      const nav = document.createElement('header');
      nav.className = 'pickme-tool-nav';
      nav.setAttribute('aria-label', 'PickooL 導覽');

      const logoLink = document.createElement('a');
      logoLink.className = 'pickme-tool-logo';
      logoLink.href = assetUrl('index.html');
      logoLink.setAttribute('aria-label', 'PickooL 首頁');

      const logo = document.createElement('img');
      logo.src = assetUrl('images/pickme-logo.webp');
      logo.alt = 'PickooL!';
      logo.draggable = false;
      logoLink.appendChild(logo);

      nav.append(logoLink);
      document.body.prepend(nav);
    }

    if (!window.PickMeCursorLoaded && !document.querySelector('script[data-pickme-cursor]')) {
      const cursorScript = document.createElement('script');
      cursorScript.src = assetUrl('cursor.js');
      cursorScript.dataset.pickmeCursor = '';
      document.body.appendChild(cursorScript);
    }

    const result = document.querySelector('#game-machine #result');
    if (!result) return;

    const overlay = document.createElement('div');
    overlay.className = 'pickme-result-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'presentation');

    const box = document.createElement('section');
    box.className = 'pickme-result-box';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'pickme-result-title');
    box.tabIndex = -1;

    const title = document.createElement('div');
    title.className = 'pickme-result-title';
    title.id = 'pickme-result-title';
    title.textContent = '✦ 結果揭曉 ✦';

    const text = document.createElement('div');
    text.className = 'pickme-result-text';

    box.append(title, text);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    let previousFocus = null;
    let resultTimer = 0;
    const closeResult = () => {
      if (overlay.hidden) return;
      overlay.hidden = true;
      previousFocus?.focus();
    };
    const showResult = (message) => {
      text.textContent = message;
      result.textContent = '';
      overlay.hidden = true;
      window.clearTimeout(resultTimer);
      // Let the notebook replace the built-in result before revealing the dialog.
      resultTimer = window.setTimeout(() => {
        if (!text.textContent.trim()) return;
        previousFocus = document.activeElement;
        overlay.hidden = false;
        box.focus();
      }, 240);
    };

    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) closeResult();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeResult();
    });

    new MutationObserver(() => {
      const message = result.textContent.trim();
      if (!message) return;
      if (/正在|來看看會夾到什麼|抓娃娃來決定|重新開始！抓一隻娃娃吧|娃娃已重新排列/.test(message)) {
        window.clearTimeout(resultTimer);
        return;
      }
      showResult(message);
    }).observe(result, { childList: true, characterData: true, subtree: true });
  }

  function initializeTopicNotebook() {
    const match = location.pathname.match(
      /\/(travel|food|draw|challenge|outfit)\/\1-(card|claw|gacha|slot|wheel)\.html$|\/gift\/gift-wheel\.html$/
    );
    if (!match) return;

    const loadNotebook = () => {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = assetUrl('topic-notebook.css?v=nb4');
      stylesheet.addEventListener('error', () => {
        console.error('無法載入主題自訂筆記本樣式。');
      }, { once: true });
      document.head.appendChild(stylesheet);

      const script = document.createElement('script');
      script.src = assetUrl('topic-notebook.js?v=nb4');
      script.addEventListener('error', () => {
        console.error('無法載入主題自訂筆記本功能。');
      }, { once: true });
      document.body.appendChild(script);
    };

    if (window.Auth) {
      loadNotebook();
      return;
    }

    const authScript = document.createElement('script');
    authScript.src = assetUrl('auth.js');
    authScript.addEventListener('load', loadNotebook, { once: true });
    authScript.addEventListener('error', () => {
      console.error('無法載入登入狀態，主題自訂筆記本未啟用。');
    }, { once: true });
    document.body.appendChild(authScript);
  }

  function initializeToolIntroNotebook() {
    if (!/\/tool\/(gacha|slot|claw|wheel|card)\.html$/.test(location.pathname)) return;

    const loadNotebook = () => {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = assetUrl('tool-intro-notebook.css?v=nb4');
      stylesheet.addEventListener('error', () => {
        console.error('無法載入工具介紹自訂筆記本樣式。');
      }, { once: true });
      document.head.appendChild(stylesheet);

      const script = document.createElement('script');
      script.src = assetUrl('tool-intro-notebook.js?v=nb4');
      script.addEventListener('error', () => {
        console.error('無法載入工具介紹自訂筆記本功能。');
      }, { once: true });
      document.body.appendChild(script);
    };

    if (window.Auth) {
      loadNotebook();
      return;
    }

    const authScript = document.createElement('script');
    authScript.src = assetUrl('auth.js');
    authScript.addEventListener('load', loadNotebook, { once: true });
    authScript.addEventListener('error', () => {
      console.error('無法載入登入狀態，工具介紹自訂筆記本未啟用。');
    }, { once: true });
    document.body.appendChild(authScript);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initializeSharedEffects();
      initializeTopicNotebook();
      initializeToolIntroNotebook();
    }, { once: true });
  } else {
    initializeSharedEffects();
    initializeTopicNotebook();
    initializeToolIntroNotebook();
  }

  // 換頁的抵達動畫（含舊的 ?curtain=open 網址）改由 page-loader.js 統一處理
})();
