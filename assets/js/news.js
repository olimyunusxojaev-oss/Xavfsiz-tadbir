/* Расмий сайт янгиликлари.
   Манба: assets/data/news.json — уни scripts/fetch-news.mjs milliygvardiya.uz дан
   тўрт тилда йиғади (GitHub Actions, ҳар 3 соатда). */
(function () {
  'use strict';
  const SITE = 'https://milliygvardiya.uz';
  const PREFIX = { 'uz-cyrl': 'uz', 'uz-latn': 'oz', ru: 'ru', en: 'en' };
  const MONTHS = {
    'uz-cyrl': ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
    'uz-latn': ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
    ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  };
  const lang = window.HXI18N ? HXI18N.lang() : 'uz-cyrl';
  const esc = HX.esc;

  function day(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? +m[3] + ' ' + MONTHS[lang][+m[2] - 1] + ' ' + m[1] : '';
  }
  function link(u) { return /^https:\/\/milliygvardiya\.uz\//.test(u || '') ? u : SITE; }
  function pic(n, w, h, lazy) {
    return n.img ? '<img src="' + esc(n.img) + '" alt="" width="' + w + '" height="' + h + '"' + (lazy ? ' loading="lazy"' : '') + ' decoding="async">' : '';
  }
  function time(n) { return n.date ? '<time datetime="' + esc(n.date) + '">' + day(n.date) + '</time>' : ''; }

  function draw(items) {
    const box = HX.$('#news');
    const a = items[0], rest = items.slice(1, 6);
    box.innerHTML =
      '<a class="lead-news" href="' + esc(link(a.href)) + '" target="_blank" rel="noopener"><div class="ph">' + pic(a, 1120, 700, true) + '</div>' + time(a) + '<h3>' + esc(a.title) + '</h3><p>' + esc(a.text) + '</p></a>' +
      '<div class="news-list">' + rest.map(function (n) {
        return '<a href="' + esc(link(n.href)) + '" target="_blank" rel="noopener"><div>' + time(n) + '<h4>' + esc(n.title) + '</h4></div><div class="ph">' + pic(n, 280, 175, true) + '</div></a>';
      }).join('') + '</div>';
    // тик расм (инфографика, эълон) сарлавҳаси кесилмаслиги учун юқоридан кўрсатилади
    HX.$$('img', box).forEach(function (im) {
      const fit = function () { if (im.naturalHeight > im.naturalWidth * 0.8) im.style.objectPosition = '50% 0'; };
      if (im.complete) fit(); else im.onload = fit;
      im.onerror = function () { im.remove(); };
    });
    document.dispatchEvent(new CustomEvent('hx:news'));
  }
  function fail() {
    const box = HX.$('#news');
    const t = window.HXI18N ? HXI18N.t : function (s) { return s; };
    box.innerHTML = '<p class="news-empty">' + t('Янгиликлар ҳозир юкланмади. Уларни расмий сайтда ўқишингиз мумкин.') + '</p>';
  }

  HX.ready(function () {
    if (!HX.$('#news')) return;
    HX.$('#newsAll').href = SITE + '/' + PREFIX[lang] + '/news';
    fetch('assets/data/news.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('news');
      return r.json();
    }).then(function (j) {
      const items = (j.items && j.items[lang]) || [];
      if (!items.length) throw new Error('empty');
      draw(items);
      HX.$('#newsStatus').textContent = 'Янгиланди: ' + HX.dateTime(j.updated);
    }).catch(fail);
  });
})();
