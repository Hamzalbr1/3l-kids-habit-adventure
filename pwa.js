/* 3L Kids Habit Adventure — Installable web version (added by tools/build_web.mjs; not in the offline HTML file).
 * - Registers the service worker (sw.js) so the app keeps working with no internet.
 * - Asks the browser to keep the saved progress (persistent storage).
 * - Shows a small "Add to your Home Screen" hint on phones and tablets, until it is installed or dismissed.
 *   Why it matters: on iPhone/iPad, the Home Screen app keeps its OWN progress, separate from Safari.
 */
(function () {
  'use strict';
  var HINT_KEY = 'kha-install-hint-dismissed';
  var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';

  if ('serviceWorker' in navigator && secure) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* the app still works online */ });
    });
  }
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then(function (yes) { if (!yes) return navigator.storage.persist(); }).catch(function () {});
  }

  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (standalone) return;
  var ua = navigator.userAgent || '';
  var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var touch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ios || /Android/.test(ua);
  var deferred = null;

  function dismissed() { try { return localStorage.getItem(HINT_KEY) === '1'; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(HINT_KEY, '1'); } catch (e) { /* ignore */ } }

  var css = '.kha-install{position:fixed;z-index:300;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));max-width:520px;margin:0 auto;' +
    'background:#19344A;color:#fff;border-radius:20px;padding:14px 16px;box-shadow:0 18px 40px -16px rgba(25,52,74,.55);' +
    'font:600 15px/1.4 ui-rounded,"SF Pro Rounded",system-ui,-apple-system,Roboto,sans-serif;display:flex;gap:12px;align-items:flex-start}' +
    '.kha-install img{width:44px;height:44px;border-radius:11px;flex:none}' +
    '.kha-install b{display:block;font-size:16px;margin-bottom:2px}' +
    '.kha-install p{margin:0;opacity:.92}' +
    '.kha-install .kha-row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}' +
    '.kha-install button{font:800 15px ui-rounded,system-ui,sans-serif;border:0;border-radius:999px;padding:9px 16px;cursor:pointer}' +
    '.kha-install .kha-go{background:#FFD34E;color:#19344A}.kha-install .kha-no{background:rgba(255,255,255,.14);color:#fff}' +
    '.kha-share{display:inline-block;vertical-align:-3px;width:16px;height:18px}';

  var shareIcon = '<svg class="kha-share" viewBox="0 0 16 20" aria-label="Share" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V2M4.5 5.5 8 2l3.5 3.5M5 8.5H3v9.5h10V8.5h-2"/></svg>';

  function show() {
    if (dismissed() || document.querySelector('.kha-install')) return;
    var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
    var box = document.createElement('div');
    box.className = 'kha-install'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Install the app');
    var how = deferred
      ? '<p>Install it first, then always open it from its icon. Your progress stays on this device.</p>'
      : '<p>In Safari, tap ' + shareIcon + ' <b style="display:inline">Share</b>, then <b style="display:inline">Add to Home Screen</b>. Then always open it from its new icon: progress made here in the browser stays in the browser.</p>';
    box.innerHTML = '<img src="icons/icon-192.png" alt="">' +
      '<div><b>Add 3L Kids Habit Adventure to your Home Screen</b>' + how +
      '<div class="kha-row">' + (deferred ? '<button type="button" class="kha-go">Install</button>' : '') +
      '<button type="button" class="kha-no">' + (deferred ? 'Not now' : 'Got it') + '</button></div></div>';
    document.body.appendChild(box);
    var go = box.querySelector('.kha-go');
    if (go) go.addEventListener('click', function () {
      var p = deferred; deferred = null; box.remove();
      p.prompt();
      p.userChoice.then(function (c) { if (c && c.outcome === 'accepted') remember(); }).catch(function () {});
    });
    box.querySelector('.kha-no').addEventListener('click', function () { remember(); box.remove(); });
  }

  // Android / Chrome / Edge: the browser offers its own install prompt.
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var old = document.querySelector('.kha-install'); if (old) old.remove();
    if (touch) show();
  });
  window.addEventListener('appinstalled', function () { remember(); var b = document.querySelector('.kha-install'); if (b) b.remove(); });

  // iPhone / iPad: no install prompt exists, so explain the two taps.
  if (ios) window.addEventListener('load', function () { setTimeout(show, 1200); });
})();
