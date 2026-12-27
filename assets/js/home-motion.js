/* Бош саҳифа ҳаракатлари (GSAP + ScrollTrigger + SplitText).
   Қоида: ҳар бир ҳаракат маънога эга — босқичлар кетма-кетлиги, периметр чизилиши,
   ҳисоб натижаси. Ҳаракат ўчирилган қурилмада ҳаммаси тайёр ҳолатда кўринади. */
(function () {
  'use strict';
  const $ = HX.$, $$ = HX.$$;
  /* ---------- Қизил панель босқичдан босқичга сирпанади ---------- */
  function stepper(animated) {
    const box = $('#steps'), li = $$('li', box), panel = $('.panel', box);
    let cur = 0, tw = null, laps = 0, seen = true;
    const DUR = 4.2;
    const go = function (i, quick) {
      if (tw) { tw.kill(); tw = null; }
      gsap.set($('.ln i', li[cur]), { scaleX: 0 });
      li[cur].classList.remove('on'); cur = i; li[i].classList.add('on');
      gsap.to(panel, { xPercent: 100 * i, duration: animated ? (quick ? 0.45 : 0.8) : 0, ease: quick ? 'power3.out' : 'expo.inOut', overwrite: true });
    };
    const run = function () {
      if (!animated || !seen || laps > 1 || document.hidden) return;
      tw = gsap.fromTo($('.ln i', li[cur]), { scaleX: 0 }, { scaleX: 1, duration: DUR, ease: 'none', onComplete: function () {
        const nx = (cur + 1) % li.length; if (!nx) laps++;
        go(nx); run();
      } });
    };
    const stop = function () { if (tw) { tw.kill(); tw = null; } };
    li.forEach(function (x, i) {
      const pick = function () { if (i === cur) { stop(); return; } go(i, true); };
      x.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(); });
      x.addEventListener('focusin', pick);
    });
    box.addEventListener('pointerleave', function () { stop(); run(); });
    document.addEventListener('visibilitychange', function () { stop(); run(); });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; stop(); run(); }, { threshold: 0.2 }).observe(box);
    // телефонда бармоқ билан сурилганда кўринган босқич фаоллашади
    box.addEventListener('scroll', function () {
      stop(); laps = 9;
      const x = box.scrollLeft + box.clientWidth * 0.3;
      const i = li.findIndex(function (q) { return q.offsetLeft + q.offsetWidth > x; });
      if (i > -1 && i !== cur) go(i, true);
    }, { passive: true });
    return run;
  }

  function init() {
    HX.scene();
    const has = window.gsap && window.ScrollTrigger;
    if (!has) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: reduce)', function () { stepper(false); });

    mm.add('(prefers-reduced-motion: no-preference)', function () {
      const startSteps = stepper(true);

      /* Кириш: сурат ўрнига тушади, сарлавҳа қаторма-қатор кўтарилади, қизил панель пастдан чиқади */
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: startSteps });
      const ttl = $('#heroTitle');
      if (window.SplitText) {
        ttl.setAttribute('data-no-i18n', '');
        gsap.registerPlugin(SplitText);
        SplitText.create(ttl, { type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true, onSplit: function (s) {
          return gsap.from(s.lines, { yPercent: 110, duration: 1.1, stagger: 0.1, ease: 'expo.out', delay: 0.1 });
        } });
      }
      tl.from('.hero-photo', { scale: 1.12, duration: 1.9, ease: 'power3.out' }, 0)
        .from('.hero-lead', { opacity: 0, y: 18, duration: 0.8 }, 0.45)
        .from('.hero-cta', { opacity: 0, y: 12, duration: 0.7 }, 0.55)
        .from('.steps .panel', { yPercent: 101, duration: 1 }, 0.5)
        .from('.steps .ln', { scaleX: 0, duration: 0.9, stagger: { each: 0.07, ease: 'power1.in' } }, 0.55)
        .from('.steps .no, .steps h3, .steps p', { opacity: 0, duration: 0.6 }, 0.8);

      if (matchMedia('(min-width: 861px)').matches) gsap.to('.hero-photo', { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });

      /* Расмлар қия кесим билан очилади */
      const wipe = function () {
        const ph = $('.lead-news .ph'); if (!ph) return;
        gsap.fromTo(ph, { clipPath: 'polygon(0% 0%, 0% 0%, -20% 100%, -20% 100%)' }, { clipPath: 'polygon(0% 0%, 120% 0%, 100% 100%, -20% 100%)', duration: 1.1, ease: 'expo.inOut', scrollTrigger: { trigger: ph, start: 'top 78%', once: true } });
        ScrollTrigger.refresh();
      };
      if ($('.lead-news')) wipe(); else document.addEventListener('hx:news', wipe, { once: true });
      ScrollTrigger.batch('.zm .ph', { start: 'top 86%', once: true, onEnter: function (b) {
        gsap.fromTo(b.map(function (x) { return x.firstChild; }), { clipPath: 'polygon(0% 0%, 0% 0%, -20% 100%, -20% 100%)', scale: 1.14 }, { clipPath: 'polygon(0% 0%, 120% 0%, 100% 100%, -20% 100%)', scale: 1, duration: 1.1, ease: 'expo.inOut', stagger: 0.12, clearProps: 'clipPath,transform' });
      } });
      gsap.from('.mg img', { rotation: -40, scale: 0.86, ease: 'none', scrollTrigger: { trigger: '.mg', start: 'top 95%', end: 'center 55%', scrub: 0.6 } });
    });

    /* ScrollTrigger ҳисоблаш пайтида саҳифани бошига қайтаради, шунда «index.html#faq» каби ҳавола ишламай қолади.
       Ҳисоб тугагач керакли бўлимга ўтамиз, фойдаланувчи ўзи айлантирган бўлса, тегмаймиз. */
    const goal = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
    let touched = !goal;
    if (goal) ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { window.addEventListener(n, function () { touched = true; }, { once: true, passive: true }); });
    const land = function () { if (!touched) goal.scrollIntoView({ behavior: 'instant', block: 'start' }); };
    const loaded = new Promise(function (ok) { if (document.readyState === 'complete') ok(); else window.addEventListener('load', ok, { once: true }); });
    Promise.all([loaded, document.fonts && document.fonts.ready]).then(function () { ScrollTrigger.refresh(); requestAnimationFrame(land); });
    if (goal) document.addEventListener('hx:news', function () { setTimeout(land, 80); }, { once: true });
  }
  if ($('#steps li')) init(); else document.addEventListener('hx:home', init, { once: true });
})();
