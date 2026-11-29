// The address is assembled here so it never sits in the HTML as plain text for scrapers.
(function () {
  var a = ['saadaslam.graphics', ['gmail', 'com'].join('.')].join('@');
  document.querySelectorAll('.js-email').forEach(function (el) { el.href = 'mailto:' + a; });
  document.querySelectorAll('.js-email-text').forEach(function (el) { el.textContent = a; });
  document.getElementById('year').textContent = new Date().getFullYear();
})();

// Floating buttons: on when the fact-box button is above the viewport and the contact band is not visible.
(function () {
  var floats = document.querySelectorAll('.btn-float'), float = floats[0];
  var anchor = document.querySelector('.spread .btn');
  var contact = document.getElementById('contact');
  if (!float || !anchor || !contact || !('IntersectionObserver' in window)) return;
  var anchorGone = false, contactSeen = false;
  function update() {
    var on = anchorGone && !contactSeen;
    floats.forEach(function (f) {
      f.classList.toggle('is-on', on);
      f.setAttribute('aria-hidden', on ? 'false' : 'true');
      f.tabIndex = on ? 0 : -1;
    });
  }
  new IntersectionObserver(function (es) {
    es.forEach(function (e) { anchorGone = !e.isIntersecting && e.boundingClientRect.top < 0; });
    update();
  }).observe(anchor);
  new IntersectionObserver(function (es) {
    es.forEach(function (e) { contactSeen = e.isIntersecting; });
    update();
  }).observe(contact);
})();

// Theme toggle: flips light/dark; picking the OS's own theme clears the stored choice so the page follows the OS again.
// With View Transitions the new theme wipes in from top left to bottom right; otherwise it switches at once.
(function () {
  var root = document.documentElement, btn = document.querySelector('.theme-toggle');
  if (!btn) return;
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  function isDark() { var t = root.dataset.theme; return t ? t === 'dark' : mq.matches; }
  function sync() {
    var d = isDark();
    btn.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode');
    btn.title = d ? 'Light mode' : 'Dark mode';
  }
  function apply(next) {
    try {
      if ((next === 'dark') === mq.matches) { delete root.dataset.theme; localStorage.removeItem('theme'); }
      else { root.dataset.theme = next; localStorage.setItem('theme', next); }
    } catch (e) { root.dataset.theme = next; }
    sync();
  }
  btn.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(next); return; }
    document.startViewTransition(function () { apply(next); });
  });
  if (mq.addEventListener) mq.addEventListener('change', sync);
  sync();
})();

// Gentle scroll motion: sections get "ruled" in as they come into view. Off without IntersectionObserver or with reduced motion,
// and nothing is hidden until this runs, so the page reads fine without JS.
(function () {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var targets = document.querySelectorAll('.band, .ledger article, .era, .tool, .role');
  document.querySelectorAll('.era').forEach(function (era) {
    era.querySelectorAll('li').forEach(function (li, i) { li.style.setProperty('--d', Math.min(0.12 + i * 0.05, 0.45) + 's'); });
  });
  document.querySelectorAll('.tool').forEach(function (t, i) { t.style.setProperty('--d', (i % 3) * 0.09 + 's'); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  targets.forEach(function (t) { io.observe(t); });
  document.documentElement.classList.add('m');
})();
