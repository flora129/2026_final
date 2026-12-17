/* 首頁：好友傳來還沒讀的訊息 → 頭像右上角顯示紅點（未讀的判斷見 firebase-auth.js 的 watchUnread） */
(() => {
  'use strict';
  const link = document.querySelector('.account-hotspot');
  if (!link || !window.Auth?.user?.()?.email) return;

  const dot = document.createElement('span');
  dot.className = 'account-unread-dot';
  dot.hidden = true;
  dot.setAttribute('role', 'img');
  dot.setAttribute('aria-label', '有未讀訊息');
  link.appendChild(dot);

  // 紅點放在頭像圓圈的右上角：依頭像目前的大小定位
  const place = () => {
    const avatar = link.querySelector('.account-avatar');
    if (avatar?.offsetWidth) link.style.setProperty('--av-w', `${avatar.offsetWidth}px`);
  };
  window.addEventListener('resize', place);

  window.Auth.cloud()
    .then((fb) => fb.watchUnread((map) => {
      const any = Object.values(map).some(Boolean);
      dot.hidden = !any;
      if (any) place();
      const label = link.getAttribute('aria-label') || '';
      link.setAttribute('aria-label', any ? `${label.replace(/（有未讀訊息）$/, '')}（有未讀訊息）` : label.replace(/（有未讀訊息）$/, ''));
    }, (error) => console.warn('[PickooL] 未讀訊息讀取失敗：', error)))
    .catch((error) => console.warn('[PickooL] 未讀訊息無法啟動：', error));
})();
