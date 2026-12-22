// تسجيل عامل الخدمة وشريط تثبيت التطبيق (أندرويد وآيفون)
(function () {
  'use strict';

  // تسجيل عامل الخدمة بمسار نسبي حتى يعمل تحت مجلد فرعي في GitHub Pages
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* التثبيت اختياري */ });
    });
  }

  var DISMISS_KEY = 'alfarah_leave_install_dismissed';
  var DISMISS_DAYS = 30;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
           window.navigator.standalone === true;
  }
  function dismissedRecently() {
    try {
      var t = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return t > 0 && (Date.now() - t) < DISMISS_DAYS * 24 * 60 * 60 * 1000;
    } catch (e) { return false; }
  }
  function rememberDismiss() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
  }
  if (isStandalone() || dismissedRecently()) return;

  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/.test(ua) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);

  var bar = null;
  function showBar(html, onAction) {
    if (bar) return;
    var style = document.createElement('style');
    style.textContent =
      '#pwa-install{position:fixed;inset-inline:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;' +
      'background:#123f53;color:#fff;border-bottom:3px solid #d4b062;border-radius:12px;padding:12px 14px;' +
      'display:flex;align-items:center;gap:10px;font-family:inherit;box-shadow:0 8px 28px rgba(8,47,60,.35)}' +
      '#pwa-install .txt{flex:1;line-height:1.6;font-size:.95rem}' +
      '#pwa-install button{font:inherit;cursor:pointer;border-radius:9px;border:0;padding:9px 14px}' +
      '#pwa-install .go{background:#046c86;color:#fff;font-weight:700}' +
      '#pwa-install .x{background:transparent;color:#a5f3fc;padding:9px 6px}';
    document.head.appendChild(style);

    bar = document.createElement('div');
    bar.id = 'pwa-install';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'تثبيت التطبيق');
    bar.innerHTML = html;
    document.body.appendChild(bar);

    bar.querySelector('.x').addEventListener('click', function () {
      rememberDismiss();
      bar.remove(); bar = null;
    });
    var go = bar.querySelector('.go');
    if (go && onAction) go.addEventListener('click', onAction);
  }

  // أندرويد / Chrome: زر تثبيت حقيقي
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showBar(
      '<div class="txt">ثبّت تطبيق <strong>إجازات مجمع الفرح</strong> على جهازك</div>' +
      '<button type="button" class="go">تثبيت التطبيق</button>' +
      '<button type="button" class="x" aria-label="إغلاق">✕</button>',
      function () {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function (choice) {
          deferredPrompt = null;
          if (choice && choice.outcome === 'accepted') {
            if (bar) { bar.remove(); bar = null; }
          } else {
            rememberDismiss();
            if (bar) { bar.remove(); bar = null; }
          }
        }).catch(function () {});
      }
    );
  });
  window.addEventListener('appinstalled', function () {
    if (bar) { bar.remove(); bar = null; }
  });

  // آيفون Safari: لا زر تثبيت برمجي، نعرض الخطوات باختصار
  if (isIOS && isSafari) {
    var showIOS = function () {
      showBar(
        '<div class="txt">لإضافة التطبيق إلى شاشتك: اضغط زر <strong>مشاركة</strong> ' +
        'ثم <strong>إضافة إلى الشاشة الرئيسية</strong></div>' +
        '<button type="button" class="x" aria-label="إغلاق">✕</button>',
        null
      );
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', showIOS);
    } else {
      showIOS();
    }
  }
})();
