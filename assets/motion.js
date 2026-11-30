/* Shared motion for aidanstengel.com: scroll reveals and the top bar shadow. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bar = document.querySelector('.topbar');
  if (bar) {
    var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 8); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  }
  if (reduce || !('IntersectionObserver' in window)) return;
  // Reveal sections and the cards inside them as they scroll into view, a few at a time.
  var sel = 'main > section > h2, main > section > .prose, main > section > p, main > section > table, main > section > figure, ' +
    '.svc > div, .proof > a, .work-item, .versions > li, .life > div, .path tr, .steps tr, .posts li, .gallery figure, ' +
    '.cs-meta, .diagram, .dyno, .faq details, .req, .cta, .chips, .spec, .stages li, .rows-list .row, .stat';
  var els = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) {
    var r = el.getBoundingClientRect(); return r.top > window.innerHeight * .9; // only things below the fold
  });
  var io = new IntersectionObserver(function (entries) {
    var batch = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.style.setProperty('--rv-d', Math.min(batch++ * 70, 280) + 'ms');
      e.target.classList.add('in'); io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el) { el.classList.add('rv'); io.observe(el); });
})();
