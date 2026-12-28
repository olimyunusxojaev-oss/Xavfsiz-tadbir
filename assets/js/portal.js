/* Бош портал саҳифаси */
(function () {
  'use strict';
  const $ = HX.$;

  HX.ready(function () {
    HX.renderShell('portal');
    steps();
    quickCalc();
    zones();
    directions();
    checklist();
    banned();
    tips();
    sos();
    faq();
    document.dispatchEvent(new CustomEvent('hx:home'));
  });

  /* ---------- Биринчи экрандаги 6 босқич ---------- */
  function steps() {
    const S = [
      ['kabinet.html', 'Рўйхатдан ўтиш', 'СТИР / ЖШШИР ва телефон рақами орқали кириш'],
      ['kabinet.html', 'Тадбир маълумотлари', 'Тури, санаси, манзили, тоифаси, иштирокчилар'],
      ['xarita.html', 'Периметр ва майдон', 'Харитада чизиш ёки ўлчамларни киритиш'],
      ['#hisob', 'Автоматик ҳисоб', 'Ходимлар сони, техник воситалар, қиймат'],
      ['kabinet.html', 'Шартнома', 'Кўриб чиқиш, ЭРИ билан имзолаш, тўлов'],
      ['#zonalar', 'Хизмат кўрсатиш', 'Кучлар жойлаштирилади, мониторинг юритилади']
    ];
    $('#steps').innerHTML = '<div class="panel" aria-hidden="true"></div>' + S.map(function (s, i) {
      return '<li' + (i ? '' : ' class="on"') + '><a href="' + s[0] + '"><span class="no">' + (i + 1) + '-босқич</span><span class="ln"><i></i></span><h3>' + s[1] + '</h3><p>' + s[2] + '</p></a></li>';
    }).join('');
  }

  /* ---------- Айланувчи рақам ---------- */
  HX.roll = function (el, n) {
    const s = String(Math.round(+n || 0));
    let cols = HX.$$('.d', el);
    if (cols.length !== s.length) {
      const strip = '<span class="d"><span>' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (k) { return '<i>' + k + '</i>'; }).join('') + '</span></span>';
      el.innerHTML = s.replace(/./g, strip);
      cols = HX.$$('.d', el);
      void el.offsetWidth;
    }
    el.setAttribute('aria-label', s); el.setAttribute('role', 'text');
    cols.forEach(function (c, i) { c.firstChild.style.transform = 'translateY(-' + s[i] * 10 + '%)'; });
  };

  function quickCalc() {
    const tSel = $('#qcType'), vSel = $('#qcVenue');
    tSel.innerHTML = HXCalc.EVENT_TYPES.map(function (t) { return '<option value="' + t.id + '">' + t.label + '</option>'; }).join('');
    vSel.innerHTML = Object.values(HXCalc.VENUES).map(function (v) { return '<option value="' + v.id + '">' + v.label + '</option>'; }).join('');
    const ids = ['qcP', 'qcS', 'qcD', 'qcE'];
    let last = null;
    function run() {
      const meta = HXCalc.EVENT_TYPES.find(function (t) { return t.id === tSel.value; }) || {};
      const route = HXCalc.workMode(meta, { mode: meta.modes ? meta.modes[0] : meta.mode }) === 'route';
      const pLab = $('#qcP').closest('.range-row').querySelector('.label');
      const sRow = $('#qcS').closest('.range-row');
      const eRow = $('#qcE').closest('.range-row');
      if (pLab) pLab.textContent = route ? 'Йўналиш узунлиги' : 'Периметр';
      if (sRow) sRow.style.display = route ? 'none' : '';
      if (eRow) eRow.style.display = route ? 'none' : '';
      const inp = { type: tSel.value, mode: HXCalc.workMode(meta, {}), venue: vSel.value, category: '1', perimeter: +$('#qcP').value, area: route ? 0 : +$('#qcS').value, duration: +$('#qcD').value, entrances: route ? 0 : +$('#qcE').value, startTime: '17:00', factors: [], shape: route ? 'route' : 'area', crowd: route ? 'open' : 'limited', attendees: route ? 8000 : '' };
      $('#qcPv').textContent = HX.fmt(inp.perimeter) + ' м';
      $('#qcSv').textContent = route ? 'йўқ' : (HX.fmt(inp.area) + ' м²');
      $('#qcDv').textContent = inp.duration + ' соат';
      $('#qcEv').textContent = inp.entrances;
      const r = HXCalc.compute(inp);
      last = inp;
      HX.roll($('#qcTotal'), r.total);
      HX.countUp($('#qcCap'), r.capacity, { dur: 600 });
      HX.countUp($('#qcPH'), r.personHours, { dur: 600 });
      HX.countUp($('#qcCost'), r.cost / 1e6, { dur: 600, dec: 1 });
      $('#qcRisk').innerHTML = HX.riskBadge(r.risk.id);
      const max = Math.max.apply(null, r.parts.map(function (p) { return p.value; })) || 1;
      const bars = $('#qcBars');
      const sig = r.parts.map(function (p) { return p.label; }).join('|');
      if (bars.dataset.sig !== sig) { bars.dataset.sig = sig; bars.innerHTML = r.parts.map(function (p) { return '<div class="bar-row" data-id="' + p.id + '"><span>' + p.label + '</span><div class="track"><div class="fill"></div></div><b>0</b></div>'; }).join(''); }
      r.parts.forEach(function (p) {
        const row = bars.querySelector('[data-id="' + p.id + '"]');
        row.querySelector('.fill').style.transform = 'scaleX(' + p.value / max + ')';
        row.querySelector('b').textContent = HX.fmt(p.value);
        row.setAttribute('data-tip', '<b>' + p.label + '</b><br>' + HX.esc(p.formula));
      });
      $('#qcWarn').innerHTML = r.warnings.filter(function (w) { return w.level === 'critical'; }).map(function (w) { return '<div class="warn-item critical">' + HX.icon('alert') + '<span>' + w.text + '</span></div>'; }).join('');
    }
    ids.forEach(function (id) { $('#' + id).addEventListener('input', run); });
    tSel.addEventListener('change', run); vSel.addEventListener('change', run);
    $('#qcGo').addEventListener('click', function () {
      HX.store.set('hx.draft', { event: { type: last.type, venue: last.venue, duration: last.duration, entrances: last.entrances, crowd: last.crowd, attendees: last.attendees || '' }, geometry: { mode: 'map', kind: last.shape === 'route' ? 'route' : 'area', latlngs: [], perimeter: 0, area: 0 } });
    });
    run();
  }

  function zones() {
    const S = ['Тадбир хавфсизлигини таъминлаш', 'Савдо мажмуи ва бозор — ички патрул', 'Марафон — пост патрули', 'Назорат-ўтказиш пунктлари', 'Металлодетектор назорати', 'Патруль нарядлари', 'Йўл ҳаракатини тартибга солиш', 'Кинологик текширув', 'Видеокузатув', 'Алоқа ва бошқарув', 'Тўсиқлар билан ўраш'];
    const r = HX.sample();
    HX.zonesMosaic($('#zonesHome'), r,
      '<div class="zh deep k1 guil"><h2>Тадбир хавфсизлиги қандай ташкил этилади?</h2><div><p>Кучлар объектни ташқаридан ичкарига қараб олти зонага бўлиб қамраб олади. Ҳар бир зонада ким туради, нима қилади ва ходимлар сони қандай меъёр билан чиқади, қуйида ёзилган. Мисоллар юқоридаги стадион ҳисобидан олинган.</p><p>Меъёрлар платформа созламаларидан олинади: ваколатли орган уларни ўзгартирса, бу рақамлар ҳам ўзгаради. Суратлар milliygvardiya.uz сайтидан.</p></div></div>',
      '<div class="zs deep k4 guil"><h3>Хизмат таркиби</h3><p>Шартномага тадбир тури ва кўламига қараб қуйидаги хизматлар киритилади.</p><ul>' + S.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul></div>');
  }

  function directions() {
    const D = [
      ['shield', 'Оммавий тадбирларда фуқаролар хавфсизлиги', 'Миллий гвардия органларининг вазифаларидан бири — оммавий тадбирлар ўтказилаётганда фуқаролар хавфсизлигини ва жамоат тартибини таъминлаш. Биринчи тоифа объектларида — Миллий гвардия масъул.', ['ЎРҚ-647', 'ВМ-205, 15-банд']],
      ['handshake', 'Шартнома асосидаги пуллик хизмат', 'Ташкилотчи ҳудудий бўлинма билан шартнома тузади. 1 киши-соат қиймати — БҲМнинг 7 фоизи; маблағ бюджетдан ташқари махсус ҳисобварақга тушади.', ['ВМ-205, 15-1-банд']],
      ['users', 'Куч ва воситаларни асосли жалб этиш', 'Ходимлар сони тадбир кўлами, хусусияти ва иштирокчилар сонига қараб белгиланади — платформа буни периметр ва майдон бўйича автоматик ҳисоблайди.', ['ВМ-205, 69-банд']],
      ['gate', 'Периметр ва ўтказиш режими', 'Тадбир ҳудуди периметри белгиланади, рухсатнома билан ўтказиш, шахслар ва транспортни техник воситалар ёрдамида кўрикдан ўтказиш ташкил этилади.', ['ВМ-205, 69–70-бандлар']],
      ['doc', 'Ташкилотчи мажбуриятлари', 'Металлодетектор назорати ҳақида огоҳлантириш, тақиқланган буюмлар рўйхати, чипталар сонининг объект сиғимига мослиги, фарқловчи белгилар.', ['ВМ-205, 59, 61-бандлар']],
      ['calendar', 'Муддатлар назорати', 'Шартнома тадбир бошланишидан 10 иш куни олдин тузилади — платформа санани автоматик текширади ва огоҳлантиради.', ['ВМ-205, 15-1-банд']],
      ['cpu', 'Рақамлаштириш ва маълумотлар ҳимояси', 'Рухсатнома электрон тизим орқали берилади; давлат хизматлари электрон шаклда кўрсатилади, шахсга доир маълумотлар қонун асосида ҳимояланади.', ['ВМ-205, 5-банд', 'ЎРҚ-395', 'ЎРҚ-547']],
      ['handshake', 'Давлат-хусусий шериклик', 'Жамоат хавфсизлиги концепцияси давлат органлари ва жамият ҳамкорлигини, ДХШ тўғрисидаги қонун эса хусусий сектор билан шерикликнинг ҳуқуқий асосини белгилайди.', ['ПФ-27', 'ЎРҚ-537']],
      ['alert', '2026 йилги қонунчилик ўзгаришлари', 'Оммавий тартибсизликларга чек қўйиш вазифаси ва хизматчининг фуқарога ўзини таништириш мажбурияти (Сенат 10.09.2026 да маъқуллаган). Объектларни шартнома асосида қўриқлаш ИИВга ўтказилган (ПҚ-360).', ['ЎРҚ-647 ўзгартишлари', 'ПҚ-360']]
    ];
    $('#dirs').innerHTML = D.map(function (d) {
      return '<a href="qonunchilik.html"><h3>' + d[1] + '</h3><p>' + d[2] + '</p><div class="ref">' + d[3].map(function (r) { return '<span>' + r + '</span>'; }).join('') + '</div></a>';
    }).join('');
  }

  /* ---------- Чек-лист ---------- */
  const CHECK = [
    ['Объект рўйхатда эканини текширинг', 'Тадбирлар фақат тасдиқланган объектлар рўйхатидаги жойларда ўтказилади (4-банд)'],
    ['Рухсатнома олинг', 'Махсус электрон тизим орқали; рухсатномагача чипта сотилмайди ва реклама қилинмайди (5-банд)'],
    ['Хавфсизлик шартномасини тузинг', 'Тадбир бошланишидан камида 10 иш куни олдин (15-1-банд)'],
    ['Чипталар сонини сиғимга мослаштиринг', 'Сотилган чипталар объект сиғимидан ошмаслиги керак (61-банд)'],
    ['Иштирокчиларни огоҳлантиринг', 'Металлодетектор назорати ва тақиқланган буюмлар рўйхати чипталарда кўрсатилади (61-банд)'],
    ['Фарқловчи белгилар тайёрланг', 'Ташкилотчилар учун бейж ёки белбоғ (61-банд)'],
    ['Эвакуация йўлларини бўшатинг', 'Чиқишлар ва йўлаклар доим очиқ бўлиши шарт (70-банд)'],
    ['Спиртли ичимликлар савдосини назорат қилинг', 'Тадбирдан камида 2 соат олдин 500 м радиусда тўхтатилади (60-банд)']
  ];
  function checklist() {
    const st = HX.store.get('hx.checklist', []);
    const box = $('#checklist');
    box.innerHTML = CHECK.map(function (c, i) {
      const on = st.indexOf(i) > -1;
      return '<div class="ck' + (on ? ' on' : '') + '" data-i="' + i + '" role="checkbox" tabindex="0" aria-checked="' + on + '"><span class="box">' + HX.icon('check') + '</span><div><b>' + c[0] + '</b><span>' + c[1] + '</span></div></div>';
    }).join('');
    const paint = function () {
      $('#ckBar').style.transform = 'scaleX(' + st.length / CHECK.length + ')';
      $('#ckNum').textContent = st.length + ' / ' + CHECK.length;
    };
    box.querySelectorAll('.ck').forEach(function (el) {
      const tg = function () {
        const i = +el.dataset.i, k = st.indexOf(i);
        if (k > -1) st.splice(k, 1); else st.push(i);
        el.classList.toggle('on', k < 0); el.setAttribute('aria-checked', k < 0);
        HX.store.set('hx.checklist', st); paint();
        if (st.length === CHECK.length) HX.toast('Тайёргарлик якунланди', 'Барча бандлар бажарилди — энди ариза беришингиз мумкин.', 'ok');
      };
      el.onclick = tg; el.onkeydown = function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tg(); } };
    });
    paint();
  }

  /* ---------- Тақиқланган буюмлар (ВМ-205, 59 ва 61-бандлар матни асосида) ---------- */
  function banned() {
    const B = [
      ['Қурол ва ўқ-дорилар', 'Фуқаровий ва хизмат қуроли, уларнинг ўқ-дорилари. Спортчилар дастурда кўрсатилган спорт қуролидан фойдаланади.'],
      ['Қурол нусхалари', 'Қурол, ўқ-дори ва портловчи моддаларнинг муляжлари. Театр томошалари бундан мустасно.'],
      ['Пиротехника', 'Салют, петарда, машъала ва бошқа пиротехника буюмлари.'],
      ['Санчувчи ва кесувчи буюмлар', 'Пичоқ, қайчи, устара ва объект маъмурияти рўйхатидаги бошқа предметлар.'],
      ['Ёнувчи ва заҳарли моддалар', 'Осон алангаланадиган ва заҳарли моддалар, масалан бензин ёки эритувчи.'],
      ['Спиртли ичимликлар', 'Объектда ичишга йўл қўйилмайди. Маст ҳолатда келган одам киритилмайди.'],
      ['Ҳайвонлар', 'Дастурда назарда тутилмаган бўлса, тадбирга ҳайвон билан келиш мумкин эмас.'],
      ['Тақиқланган рамзлар', 'Рўйхатдан ўтмаган ташкилотлар байроқлари, уруш, зўравонлик ва адоватни тарғиб қилувчи плакатлар.'],
      ['Шиша идиш, лазер, дрон', 'Маъмурият бу буюмларни ҳам ўз рўйхатига киритиши мумкин. Рўйхат чиптанинг орқа томонида ёзилади.']
    ];
    $('#banGrid').innerHTML = B.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('');
  }

  /* ---------- Маслаҳатлар, фавқулодда рақамлар, саволлар ---------- */
  function tips() {
    const T = [
      ['clock', 'Эртароқ келинг', 'Кириш нуқталарида кўрик вақт олади'],
      ['doc', 'Ҳужжат ва чиптани олинг', 'Шахсни тасдиқловчи ҳужжат сўралиши мумкин'],
      ['users', 'Болаларни кузатинг', 'Адашиб қолсангиз — учрашув жойини олдиндан келишинг'],
      ['route', 'Чиқишларни эслаб қолинг', 'Энг яқин эвакуация йўналишини билиб олинг'],
      ['shieldCheck', 'Хизматчига мурожаат қилинг', 'У ўзини таништириши ва ёрдам бериши шарт'],
      ['alert', 'Шубҳали вазиятни хабар қилинг', 'Эгасиз буюм ёки хавфли ҳаракатни дарҳол айтинг']
    ];
    $('#tips').innerHTML = T.map(function (x) { return '<div><dt>' + x[1] + '</dt><dd>' + x[2] + '</dd></div>'; }).join('');
  }
  function sos() {
    const S = [['101', 'Ёнғин хавфсизлиги', 'var(--s2)'], ['102', 'Ички ишлар органлари', 'var(--s1)'], ['103', 'Тез тиббий ёрдам', 'var(--s8)'], ['104', 'Газ авария хизмати', 'var(--s4)']];
    $('#sos').innerHTML = S.map(function (s) { return '<a class="sos-n" href="tel:' + s[0] + '"><b>' + s[0] + '</b><span>' + s[1] + '</span></a>'; }).join('');
  }
  function faq() {
    const F = [
      ['Шартномани қачон тузиш керак?', 'Тадбир бошланишидан камида 10 иш куни олдин (ВМ-205, 15-1-банд). Платформа санани автоматик текширади ва муддат етарли бўлмаса огоҳлантиради.'],
      ['Хизмат қанча туради?', '1 киши-соат қиймати — БҲМнинг 7 фоизи, 2026 йил 1 сентябрдан 30 800 сўм. Жами қиймат = бир вақтда хизматдаги ходимлар × тадбир давомийлиги (соат) × 30 800 сўм.'],
      ['Ходимлар сони қандай аниқланади?', 'Периметр, майдон, сиғим, кириш нуқталари ва хавф омиллари асосида (ВМ-205, 69-банд). Ҳисоб формулалари «Ҳуқуқий база → Методика» бўлимида очиқ кўрсатилган.'],
      ['Қайси орган масъул бўлади?', 'Биринчи тоифадаги объектларда — Миллий гвардия ҳудудий бўлинмаси, алоҳида ва иккинчи тоифадагиларда — ички ишлар органлари (15-банд).'],
      ['Алоҳида тоифадаги тадбирлар учун тўлов борми?', 'Йўқ, алоҳида тоифадаги тадбирлар учун хизмат пуллик эмас (15-1-банд).'],
      ['НЎП қаерга қўйилади?', 'Йўллар ва пиёдалар йўлаклари периметрга етиб келадиган жойларга. Харитада уларни қўлда белгилаш ёки «Йўллар бўйича» тугмаси билан автоматик жойлаштириш мумкин.'],
      ['Қандай тўлов усуллари мавжуд?', 'Click, Payme ва Visa банк картаси. Тўловдан сўнг электрон чек шакллантирилади (прототипда демо режимда).']
    ];
    $('#faqList').innerHTML = F.map(function (q) { return '<details><summary>' + q[0] + '</summary><p>' + q[1] + '</p></details>'; }).join('');
    const wide = matchMedia('(min-width: 861px)'), all = HX.$$('#faqList details');
    const set = function () { all.forEach(function (d, i) { if (wide.matches) d.removeAttribute('name'); else d.name = 'faq'; d.open = wide.matches || !i; HX.$('summary', d).tabIndex = wide.matches ? -1 : 0; }); };
    all.forEach(function (d) { d.addEventListener('click', function (e) { if (wide.matches && e.target.tagName === 'SUMMARY') e.preventDefault(); }); });
    set(); wide.addEventListener('change', set);
  }
})();
