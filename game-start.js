/* 遊戲開始頁：判斷是手機（觸控）還是電腦，只顯示對應的操作說明。
   判斷方式和遊戲本身一致（觸控螢幕或窄螢幕就用手機的操作方式） */
(function () {
  var touch = window.matchMedia('(pointer: coarse)').matches
    || navigator.maxTouchPoints > 0
    || window.matchMedia('(max-width: 768px)').matches;
  document.documentElement.classList.toggle('pk-touch', touch);
})();
