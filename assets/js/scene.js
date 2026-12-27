/* =========================================================
   Саҳна: стадион мисолида ҳисоб қандай чиқиши.
   Кундузги ва тунги кадрлар битта 3D моделдан олинган: «a» — бўш объект,
   «b» — кучлар жойлашган ҳолат. Чизиқ айланиб борган сари «b» очилади,
   ёзувлар ва ҳисоб варағидаги қаторлар ўз навбатида чиқади.
   GEO — нуқталарнинг кадрдаги ўрни (эни ва бўйидан улушларда).
   ========================================================= */
(function () {
  'use strict';
  const $ = HX.$, $$ = HX.$$;
  const GEO = {
    d: { ar: 2, c: [.5, .4363],
      per: [[.39226, .81068], [.34543, .77991], [.24233, .43584], [.27773, .34268], [.53546, .17699], [.63538, .19966], [.75764, .44541], [.74983, .5292]],
      gates: [[.32509, .70777, 4], [.24752, .41574, 3], [.42133, .24505, 3], [.64389, .2111, 3], [.75011, .52398, 3], [.48482, .73243, 5]],
      posts: [[.33948, .75796], [.27214, .5334], [.28105, .3379], [.44253, .23419], [.5576, .17951], [.67373, .27395], [.75655, .45687], [.65209, .60367], [.51432, .71202]],
      road: [[.49559, .90173], [.83193, .65675], [.44953, .11276], [.74571, .15371], [.19478, .78502], [.18587, .27375]],
      hq: [.6826, .6345], stand: [.548, .335], park: [.66, .915] },
    m: { ar: 1, c: [.499, .4459],
      per: [[.32078, .7584], [.24243, .73322], [.06203, .44547], [.12014, .36557], [.56119, .22128], [.73332, .24119], [.93769, .45363], [.92236, .52468]],
      gates: [[.20751, .67372, 4], [.07059, .42834, 3], [.36484, .28101, 3], [.74769, .25135, 3], [.9227, .52027, 3], [.47465, .69406, 5]],
      posts: [[.23225, .71514], [.11499, .52822], [.1258, .36148], [.40118, .27147], [.59937, .22357], [.79803, .30611], [.93542, .4634], [.75594, .58723], [.52395, .67729]],
      road: [[.4927, .83231], [.92451, .20086], [.41259, .16467]],
      hq: [.806, .612], stand: [.585, .362], park: [.76, .89] }
  };
  const SIDES = [35, 196, 59, 232, 85, 174, 47, 288], CUM = SIDES.reduce(function (a, v) { a.push(a[a.length - 1] + v); return a; }, [0]), TOTAL = CUM[8];
  // вақт ўқи: босқичлар қачон бошланади
  const T = { slide: 1, draw: [1.05, 4.05], gate: 4.3, post: 5.7, last: 7.7, end: 9.3 };
  const clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  const ease = function (v) { return v < .5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2; };
  const out3 = function (v) { return 1 - Math.pow(1 - v, 3); };

  let R, pin, view, world, layerB, tags, lead, line, tip, steps, calc, panel, sumEl, lenEl;
  let G, box = { x: 0, y: 0, w: 0, h: 0 }, cover = { s: 1, x: 0, y: 0 }, items = [], rows = [], wide = false, live = false, P = 0, arc = 0, stage = -1, shown = -1;
  const sum = { v: 0 };

  HX.sample = function () {
    return HXCalc.compute({ category: '1', type: 'sport', venue: 'indoor', perimeter: 1116, area: 86140, entrances: 6, duration: 4, startTime: '18:00', factors: ['fans', 'traffic'] });
  };

  /* ---------- Матн ва ҳисоб варағи ---------- */
  function build() {
    R = HX.sample();
    const f = HX.fmt, n = R.norms, K = HX.fmtDec(R.K, 2), v = {};
    R.parts.forEach(function (p) { v[p.id] = p; });
    const S = [
      ['Чегарани чизасиз', 'Харитада объектни айланиб чиқасиз, нуқталар чизиққа уланади. Чизиқ ёпилиши билан узунлик ва майдон чиқади: ' + f(R.perimeter) + ' метр, ' + f(R.area) + ' м².'],
      ['Киришлар белгиланади', 'Одамлар оқими келадиган жойларга назорат-ўтказиш пунктлари (НЎП) қўйилади. ' + f(R.attendees) + ' томошабин ' + n.arrivalWindow + ' соат ичида кириб улгуриши учун ' + R.entrances + ' та НЎПда ' + R.frames + ' та металлодетектор рамкаси керак.'],
      ['Постлар ва патруллар жойлашади', 'Периметрда ҳар ' + R.spacing + ' метрга битта пост, ичкарида ' + n.patrolSize + ' кишилик нарядлар, яқин кўчаларда йўл ҳаракати постлари туради. Хавф омиллари туфайли ходимлар сони ' + K + ' баробар оширилади.'],
      ['Захира, раҳбарият ва нарх қўшилади', 'Устига ' + Math.round(n.reserveShare * 100) + ' фоиз тезкор захира, ' + R.k9 + ' нафар кинолог ва ҳар ' + n.commanderRatio + ' ходимга битта командир қўшилади. Жами ' + f(R.total) + ' нафар ходим, ' + R.duration + ' соатлик хизмат ' + HX.mln(R.cost) + '.']
    ];
    steps.innerHTML = '<li class="panel" aria-hidden="true"></li>' + S.map(function (s) { return '<li class="st"><h3>' + s[0] + '</h3><p>' + s[1] + '</p></li>'; }).join('');
    const row = function (s, t, val, note, key) { return '<div class="r" data-s="' + s + '"' + (key ? ' data-v="' + val + '"' : '') + '><dt>' + t + '</dt><dd>' + (key ? f(val) : val) + '</dd><dd class="n">' + note + '</dd></div>'; };
    const note = {
      checkpoint: R.frames + ' та рамка, ' + R.entrances + ' та НЎПда ' + n.entranceSupervisor + ' нафардан масъул',
      perimeter: 'ҳар ' + R.spacing + ' метрга 1 та пост, хавф коэффициенти ' + K,
      internal: 'ҳар ' + R.type.crowdPer + ' томошабинга 1 нафар, ' + n.patrolSize + ' кишилик нарядлар',
      traffic: 'ҳар ' + n.trafficSpacing + ' метрга 1 та пост ва қўшимча 2 та',
      reserve: f(R.operational) + ' нафар ходимнинг ' + Math.round(n.reserveShare * 100) + ' фоизи',
      k9: f(n.k9Threshold) + ' дан ортиқ иштирокчи бўлганда',
      command: 'ҳар ' + n.commanderRatio + ' ходимга 1 командир ва 1 нафар масъул раҳбар'
    };
    const at = { checkpoint: 1, perimeter: 2, internal: 2, traffic: 2, reserve: 3, k9: 3, command: 3 };
    calc.innerHTML = '<h3>Ҳисоб варағи</h3><p>Намуна: спорт мусобақаси, ' + f(R.attendees) + ' томошабин, соат 18:00 дан бошлаб ' + R.duration + ' соат</p><dl>' +
      row(0, 'Периметр узунлиги', '<span id="scLen">' + f(R.perimeter) + '</span> <span>м</span>', 'чизиқ бўйича ўлчанади') +
      row(0, 'Ҳудуд майдони', f(R.area) + ' м²', 'чизиқ ёпилганда чиқади') +
      ['checkpoint', 'perimeter', 'internal', 'traffic', 'reserve', 'k9', 'command'].map(function (k) { return v[k] && v[k].value ? row(at[k], v[k].label, v[k].value, note[k], 1) : ''; }).join('') +
      '</dl><div class="tot"><b id="scSum" data-no-i18n>' + f(R.total) + '</b><div><strong>нафар ходим</strong><strong class="c">' + HX.mln(R.cost) + '</strong><span>' + f(R.personHours) + ' киши-соат, ҳар бири ' + f(R.rate) + ' сўм</span></div></div>' +
      '<a class="btn btn-primary" href="xarita.html">Ўз ҳудудимни чизиш</a>';
    panel = $('.panel', steps); sumEl = $('#scSum'); lenEl = $('#scLen'); rows = $$('.r', calc);
  }

  /* ---------- Кадрдаги ёзувлар ---------- */
  function labels() {
    const L = [], add = function (t, cls, html, p, dirs) { L.push({ t: t, cls: cls, html: html, p: p, dirs: dirs }); };
    add(T.last, 'hq', '<b>Штаб ва тезкор захира</b>', G.hq, ['dr', 'd', 'r', 'dl', 'ur']);
    G.gates.forEach(function (g, i) { add(T.gate + i * .16, 'gate', '<b>НЎП-' + (i + 1) + '</b> <span>рамка: ' + g[2] + '</span>', g, 'out'); });
    add(T.post + .9, 'in', 'Ичкаридаги патруль: ' + HX.fmt((R.parts.find(function (p) { return p.id === 'internal'; }) || {}).value || 0) + ' нафар', G.stand, ['d2', 'd', 'u', 'dl', 'dr']);
    G.road.forEach(function (p, i) { add(T.post + 1 + i * .1, 'road', 'Йўл ҳаракати пости', p, ['u', 'd', 'r', 'l', 'ur', 'ul']); });
    G.posts.forEach(function (p, i) { add(T.post + i * .1, 'post', (i + 1) + '-пост', p, 'in'); });
    add(T.gate + 1, 'park', 'Автотураргоҳ', G.park, ['u', 'c']);
    tags.innerHTML = ''; lead.innerHTML = '';
    items = L.map(function (o) {
      const el = document.createElement('div'); el.className = 'tag ' + o.cls; el.innerHTML = o.html; tags.appendChild(el);
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); lead.appendChild(ln);
      return Object.assign(o, { el: el, ln: ln, ok: true });
    });
    // томонлар узунлиги чизиқ бўйлаб ёзилади
    SIDES.forEach(function (l, i) {
      if (l < 80) return;
      const el = document.createElement('div'); el.className = 'tag len'; el.innerHTML = '<span>' + l + ' м</span>'; tags.appendChild(el);
      items.push({ t: 0, side: i, el: el, ok: true });
    });
    tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('data-no-i18n', ''); tags.appendChild(tip);
  }

  const DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0], ul: [-.72, -.72], ur: [.72, -.72], dl: [-.72, .72], dr: [.72, .72], d2: [0, 2.6], c: [0, 0] };
  const byAngle = function (dx, dy) { // йўналишлар берилган томонга яқинлиги бўйича
    return ['u', 'd', 'l', 'r', 'ul', 'ur', 'dl', 'dr'].sort(function (a, b) { return (DIR[b][0] * dx + DIR[b][1] * dy) - (DIR[a][0] * dx + DIR[a][1] * dy); }).slice(0, 5);
  };

  /* Чап устун: ҳамма матн сиғса, бўш жой тенг бўлинади; сиғмаса, фақат жорий босқич очиқ туради */
  let cells = null;
  function layoutSteps() {
    const st = $$('.st', steps); steps.classList.remove('tight'); steps.style.gridTemplateRows = ''; cells = null;
    if (!wide) return;
    const H = steps.clientHeight, size = function () { steps.style.gridTemplateRows = 'repeat(4, max-content)'; return st.map(function (x) { return x.offsetHeight; }); };
    const h = size(), need = h.reduce(function (a, v) { return a + v; }, 0);
    if (need <= H) { const row = h.map(function (v) { return v + (H - need) / 4; }); cells = [row, row, row, row]; }
    else {
      steps.classList.add('tight');
      const ps = $$('p', steps); ps.forEach(function (p) { p.style.display = 'none'; });
      const c = Math.max.apply(0, size()); ps.forEach(function (p) { p.style.display = ''; });
      cells = [0, 1, 2, 3].map(function (k) { return [0, 1, 2, 3].map(function (i) { return i === k ? H - c * 3 : c; }); });
    }
    stage = -1;
  }
  function setStage(i) {
    stage = i; pin.dataset.st = i; $$('.st', steps).forEach(function (x, k) { x.classList.toggle('on', k === i); });
    if (!cells) return;
    steps.style.gridTemplateRows = cells[i].map(function (v) { return v + 'px'; }).join(' ');
    panel.style.height = cells[i][i] + 'px'; panel.style.transform = 'translateY(' + cells[i].slice(0, i).reduce(function (a, v) { return a + v; }, 0) + 'px)';
  }

  /* ---------- Ўлчам: периметр очиқ қолган жойга сиғади, ёзувлар бир-бирига тегмайди ---------- */
  function fit() {
    const vw = view.clientWidth, vh = view.clientHeight;
    wide = getComputedStyle(steps).position === 'absolute';
    const L = wide ? steps.offsetWidth : 0, Q = wide ? calc.offsetWidth : 0, cw = vw - L - Q;
    // кенг кадрда периметр ўртадаги бўш жойга ёзувлари билан сиғмаса, квадрат кадр олинади
    const g = Math.max(vh * 2, cw) * .5153 > cw - 112 ? 'm' : 'd';
    if (G !== GEO[g]) { G = GEO[g]; pin.dataset.g = g; labels(); }
    layoutSteps();
    calc.classList.remove('tight'); if (wide && calc.scrollHeight > calc.clientHeight + 1) calc.classList.add('tight');
    const xs = G.per.map(function (p) { return p[0]; }), ys = G.per.map(function (p) { return p[1]; });
    const x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    const mx = g === 'm' ? 14 : Math.min(96, cw * .085), my = g === 'm' ? 10 : 58;
    let w = Math.min((cw - mx * 2) / (x1 - x0), (vh - my * 2) / (y1 - y0) * G.ar);
    w = Math.max(w, vh * G.ar, cw);
    const h = w / G.ar;
    let x = L + cw / 2 - (x0 + x1) / 2 * w, y = vh / 2 - (y0 + y1) / 2 * h;
    x = Math.min(L, Math.max(vw - Q - w, x)); y = Math.min(0, Math.max(vh - h, y));
    box = { x: x, y: y, w: w, h: h };
    world.style.width = w + 'px'; world.style.height = h + 'px';
    // бошланғич ҳолат: кадр бутун экранни эгаллайди
    const W = Math.max(vw, vh * G.ar) * 1.04; cover = { s: W / w, x: (vw - W) / 2, y: (vh - W / G.ar) / 2 };
    tags.classList.toggle('sm', w * (x1 - x0) > cw - 200);
    lead.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    place(L + 10, vw - Q - 10, 10, vh - 10);
    shown = -1; frame(P);
  }
  function place(l, r, t, b) {
    const used = [], C = [box.x + G.c[0] * box.w, box.y + G.c[1] * box.h], small = box.w < 1150, D = small ? 20 : 30;
    const hit = function (a, c, m) { return a[0] < c[2] + m && a[2] > c[0] - m && a[1] < c[3] + m && a[3] > c[1] - m; };
    const pts = items.filter(function (o) { return o.p && (o.cls === 'gate' || o.cls === 'hq'); }).map(function (o) { const x = box.x + o.p[0] * box.w, y = box.y + o.p[1] * box.h; return [x - 9, y - 7, x + 9, y + 7]; });
    items.forEach(function (o) {
      const w = o.el.offsetWidth, h = o.el.offsetHeight; let ok = false;
      if (o.side != null) {
        const a = G.per[o.side], c = G.per[(o.side + 1) % 8], ax = a[0] * box.w, ay = a[1] * box.h, cx = c[0] * box.w, cy = c[1] * box.h;
        let an = Math.atan2(cy - ay, cx - ax); if (an > Math.PI / 2) an -= Math.PI; if (an < -Math.PI / 2) an += Math.PI;
        const s = Math.hypot(cx - ax, cy - ay), rad = [h / 2 + 7, -(h / 2 + 7)];
        for (let q = 0; q < 10 && !ok; q++) {
          const f = [.5, .36, .64, .26, .74][q % 5], nx = -(cy - ay) / s, ny = (cx - ax) / s; let mx = box.x + ax + (cx - ax) * f, my = box.y + ay + (cy - ay) * f;
          const o1 = (mx - C[0]) * nx + (my - C[1]) * ny > 0 ? 1 : -1, k = rad[q / 5 | 0] * o1; mx += nx * k; my += ny * k;
          const bw = Math.abs(Math.cos(an)) * w / 2 + Math.abs(Math.sin(an)) * h / 2, bh = Math.abs(Math.sin(an)) * w / 2 + Math.abs(Math.cos(an)) * h / 2, B = [mx - bw, my - bh, mx + bw, my + bh];
          if (B[0] < l || B[2] > r || B[1] < t || B[3] > b || used.some(function (u) { return hit(B, u, 4); }) || pts.some(function (u) { return hit(B, u, 2); })) continue;
          ok = true; used.push(B); o.el.style.transform = 'translate(' + (mx - w / 2) + 'px,' + (my - h / 2) + 'px) rotate(' + an + 'rad)';
        }
        o.ok = ok; o.el.classList.toggle('off', !ok); return;
      }
      const x = box.x + o.p[0] * box.w, y = box.y + o.p[1] * box.h, dirs = o.dirs === 'out' ? byAngle(x - C[0], (y - C[1]) * 1.5) : o.dirs === 'in' ? byAngle(x - C[0], (y - C[1]) * 1.5).concat(byAngle(C[0] - x, C[1] - y)) : o.dirs;
      if (x > l && x < r && y > t && y < b) for (let k = 0; k < 3 && !ok; k++) for (let i = 0; i < dirs.length && !ok; i++) {
        const d = DIR[dirs[i]], len = D * (1 + k * .7), ex = x + d[0] * len, ey = y + d[1] * len;
        // юқори ва пастдаги ёзув четга тақалса, ён томонга сурилади, чизиқ барибир унга тегиб туради
        const bx = Math.abs(d[0]) < .1 ? Math.max(Math.min(ex - w / 2, Math.max(r - w, x - w + 6)), Math.min(l, x - 6)) : d[0] > 0 ? ex - (d[1] ? 10 : 0) : ex - w + (d[1] ? 10 : 0), by = Math.abs(d[1]) < .1 ? ey - h / 2 : d[1] > 0 ? ey : ey - h, B = [bx, by, bx + w, by + h];
        if (B[0] < l || B[2] > r || B[1] < t || B[3] > b || used.some(function (u) { return hit(B, u, 5); }) || pts.some(function (u) { return hit(B, u, 2); })) continue;
        ok = true; used.push(B); o.el.style.transform = 'translate(' + bx + 'px,' + by + 'px)';
        o.ln.setAttribute('x1', x); o.ln.setAttribute('y1', y); o.ln.setAttribute('x2', ex); o.ln.setAttribute('y2', ey);
      }
      o.ok = ok; o.el.classList.toggle('off', !ok); o.ln.classList.toggle('off', !ok);
    });
  }

  /* ---------- Битта кадр: p — вақт ўқидаги ўрин ---------- */
  function pointAt(t) {
    const d = t * TOTAL; let i = 0; while (i < 7 && CUM[i + 1] < d) i++;
    const k = clamp((d - CUM[i]) / SIDES[i]), a = G.per[i], b = G.per[(i + 1) % 8];
    return { i: i, x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, d: d };
  }
  function draw(t) {
    const q = pointAt(t), pc = function (p) { return (p[0] * 100).toFixed(2) + '% ' + (p[1] * 100).toFixed(2) + '%'; };
    if (t >= 1) layerB.style.clipPath = 'none';
    else {
      const far = function (p) { return pc([G.c[0] + (p[0] - G.c[0]) * 5, G.c[1] + (p[1] - G.c[1]) * 5]); };
      layerB.style.clipPath = t <= 0 ? 'inset(0 100% 0 0)' : 'polygon(' + pc(G.c) + ',' + G.per.slice(0, q.i + 1).map(far).join(',') + ',' + far([q.x, q.y]) + ')';
    }
    line.setAttribute('d', t <= 0 ? '' : 'M' + G.per.slice(0, q.i + 1).concat([[q.x, q.y]]).map(function (p) { return (p[0] * 1000).toFixed(1) + ' ' + (p[1] * 1000).toFixed(1); }).join('L') + (t >= 1 ? 'Z' : ''));
    const m = Math.round(q.d), on = t > 0 && t < 1;
    tip.classList.toggle('on', on);
    if (on) { tip.textContent = HX.fmt(m) + (/cyrl|ru/.test(HXI18N.lang()) ? ' м' : ' m'); const right = q.x > G.c[0]; tip.style.transform = 'translate(' + (box.x + q.x * box.w) + 'px,' + (box.y + q.y * box.h) + 'px) translate(' + (right ? '14px' : 'calc(-100% - 14px)') + ',-50%)'; }
    if (live) lenEl.textContent = HX.fmt(t >= 1 ? R.perimeter : m);
    return q.d;
  }
  function frame(p) {
    P = p;
    const a = wide && live ? 1 - out3(clamp(p / T.slide)) : 0, z = 1 + arc * .16;
    if (wide && live) { steps.style.transform = a ? 'translateX(' + -101 * a + '%)' : ''; calc.style.transform = a ? 'translateX(' + 101 * a + '%)' : ''; }
    const k = Math.max(a, arc ? 1 : 0), s = 1 + (cover.s * z - 1) * k;
    if (k) { const cx = view.clientWidth / 2, tx = cx + (cover.x - cx) * z, ty = cover.y * z; world.style.transform = 'translate(' + (box.x + (tx - box.x) * k) + 'px,' + (box.y + (ty - box.y) * k) + 'px) scale(' + s + ')'; }
    else world.style.transform = 'translate(' + box.x + 'px,' + box.y + 'px)';
    const t = ease(clamp((p - T.draw[0]) / (T.draw[1] - T.draw[0]))), d = draw(t);
    items.forEach(function (o) { const on = o.side != null ? t > 0 && d >= CUM[o.side] + SIDES[o.side] * .72 : p >= o.t; o.el.classList.toggle('on', on && o.ok); if (o.ln) o.ln.classList.toggle('on', on && o.ok); });
    const st = p < T.gate - .15 ? 0 : p < T.post - .15 ? 1 : p < T.last - .15 ? 2 : 3;
    if (st !== stage) setStage(st);
    // ҳисоб варағи: қатор ўз босқичида тўлади, жами шунга қараб ортади
    let total = 0, idx = [0, 0, 0, 0], key = 0;
    rows.forEach(function (x, i) { const g = +x.dataset.s, on = !live || p >= [T.draw[0], T.gate + .5, T.post + .3, T.last][g] + idx[g]++ * .32 && (g || i === 0 || t >= 1); x.classList.toggle('on', on); if (on) { key++; total += +x.dataset.v || 0; } });
    if (key !== shown) {
      const jump = shown < 0; shown = key;
      if (!live || jump || !window.gsap) { sum.v = total; sumEl.textContent = HX.fmt(total); }
      else gsap.to(sum, { v: total, duration: .55, ease: 'power2.out', overwrite: true, onUpdate: function () { sumEl.textContent = HX.fmt(sum.v); } });
      calc.classList.toggle('full', key === rows.length);
    }
  }
  function setArc(v) { arc = v; pin.style.setProperty('--arc', v.toFixed(4)); frame(P); }

  /* ---------- Ишга тушириш ---------- */
  HX.scene = function () {
    pin = $('#scPin'); if (!pin) return;
    view = $('#scView'); world = $('#scWorld'); layerB = $('#scB'); tags = $('#scTags'); lead = $('#scLead'); line = $('#scLine'); steps = $('#scSteps'); calc = $('#scCalc');
    build();
    // кадрлар экранга яқинлашганда юкланади
    new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { pin.classList.add('near'); o.disconnect(); } }, { rootMargin: '1400px 0px' }).observe(pin);
    P = T.end; fit();
    let tm = 0; const refit = function () { clearTimeout(tm); tm = setTimeout(fit, 120); };
    addEventListener('resize', refit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    requestAnimationFrame(refit);
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(), drive = function (cfg) {
      const o = { p: cfg.from };
      return gsap.to(o, { p: T.end, ease: 'none', onUpdate: function () { frame(o.p); }, scrollTrigger: Object.assign({ scrub: .6, onRefresh: function () { frame(o.p); } }, cfg.st) });
    };
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1181px) and (min-height: 600px)', function () {
      live = true; pin.classList.add('live'); shown = -1; fit(); frame(0);
      const bar = function () { return innerHeight - pin.offsetHeight; };
      drive({ from: 0, st: { trigger: pin, start: function () { return 'top ' + bar(); }, end: '+=330%', pin: true, anticipatePin: 1, invalidateOnRefresh: true } });
      ScrollTrigger.create({ trigger: pin, start: 'top bottom', end: function () { return 'top ' + bar(); }, onUpdate: function (s) { setArc(Math.pow(1 - s.progress, 1.4)); }, onRefresh: function (s) { setArc(s.progress >= 1 ? 0 : Math.pow(1 - s.progress, 1.4)); } });
      return function () { live = false; arc = 0; pin.classList.remove('live'); pin.style.setProperty('--arc', 0); steps.style.transform = calc.style.transform = ''; shown = -1; P = T.end; fit(); };
    });
    mm.add('(prefers-reduced-motion: no-preference) and (max-width: 1180px), (prefers-reduced-motion: no-preference) and (max-height: 599px)', function () {
      drive({ from: T.draw[0], st: { trigger: view, start: 'top 72%', end: 'bottom 55%' } });
      return function () { P = T.end; fit(); };
    });
  };
})();
