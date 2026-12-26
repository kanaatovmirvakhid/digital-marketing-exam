/* Экраны: главная, билеты, шпаргалки, карточки, тест. */
(function () {
  'use strict';
  const C = window.CIFRA;
  const { TICKETS, CARDS, QUIZ, state, esc, md, plural, fmtNum, ticketById, moduleName,
    ticketStatus, getProgress, save, toast, icon, renderBlocks, cardState, shuffle } = C;

  /* ==================== ГЛАВНАЯ ==================== */
  function viewHome() {
    const p = getProgress();
    const last = state.lastTicket ? ticketById(state.lastTicket) : null;
    const nextTicket = (last && ticketStatus(last.id) !== 'done')
      ? last
      : (TICKETS.find(t => ticketStatus(t.id) !== 'done') || TICKETS[0]);
    const continueLabel = p.total === 0 ? 'Начать с билета 1' : 'Продолжить: билет ' + nextTicket.id;

    const weak = TICKETS
      .filter(t => ticketStatus(t.id) !== 'done')
      .sort((a, b) => {
        const order = { new: 0, part: 1, done: 2 };
        return order[ticketStatus(a.id)] - order[ticketStatus(b.id)] || a.id - b.id;
      })
      .slice(0, 5);

    const routes = [
      { n: 1, title: 'Билеты и кейсы', text: '20 билетов: теория, разбор кейса, план ответа и компактная шпаргалка.', meta: 'Открыть билеты →', href: '#/tickets' },
      { n: 2, title: 'Карточки', text: CARDS.length + ' карточек с интервальным повторением: вопрос → ответ → оценка памяти.', meta: 'Тренировать память →', href: '#/cards' },
      { n: 3, title: 'Тест', text: QUIZ.length + ' вопросов с мгновенными объяснениями и разбором ошибок по билетам.', meta: 'Проверить знания →', href: '#/quiz' },
      { n: 4, title: 'Mock-экзамен', text: 'Случайный билет, 20 минут на план ответа, эталон и честная самооценка.', meta: 'Вытянуть билет →', href: '#/exam' },
      { n: 5, title: 'Формулы', text: C.FORMULAS.length + ' метрик и живой тренажёр: считай CTR, ДРР, ROMI, LTV и другие.', meta: 'Решать задачи →', href: '#/formulas' },
      { n: 6, title: 'План на 2 дня', text: 'Готовый маршрут: что читать, когда повторять и сколько времени на всё уйдёт.', meta: 'Открыть план →', href: '#/plan' }
    ];

    const ticketChips = TICKETS.map(t => {
      const st = ticketStatus(t.id);
      const lucky = t.id === 13 && st === 'new' ? ' lucky' : '';
      return '<a class="ticket-chip ' + st + lucky + '" href="#/tickets/' + t.id + '">' +
        '<span class="num">' + t.id + '</span>' +
        '<span class="ttl">' + esc(t.menuTitle || t.title) + '</span>' +
        '<span class="dot"></span></a>';
    }).join('');

    const weakHtml = weak.length
      ? weak.map(t => {
          const st = ticketStatus(t.id);
          return '<a class="weak-item" href="#/tickets/' + t.id + '"><b>' + String(t.id).padStart(2, '0') + '</b><span>' + esc(t.menuTitle) + '</span>' +
            '<span class="tag ' + (st === 'part' ? 'blue' : '') + '" style="margin-left:auto">' + (st === 'part' ? 'начат' : 'не изучен') + '</span></a>';
        }).join('')
      : '<div class="empty">Все 20 билетов изучены. Закрепи результат mock-экзаменом и шпаргалками.</div>';

    return '' +
      '<section class="hero">' +
        '<div>' +
          '<div class="eyebrow">Электронный / цифровой маркетинг</div>' +
          '<h1>Экзамен через 2 дня.<br><em>Учим по делу.</em></h1>' +
          '<p class="hero-lead">20 билетов, 20 кейсов, теория из лекций и ответы — в одном тренажёре. Читай, повторяй карточками, проверяй себя тестом и mock-экзаменом.</p>' +
          '<div class="hero-actions">' +
            '<a class="btn primary" href="#/tickets/' + nextTicket.id + '">' + esc(continueLabel) + ' →</a>' +
            '<a class="btn ghost" href="#/plan">План на 2 дня</a>' +
            '<a class="btn dark" href="#/exam">Mock-экзамен</a>' +
          '</div>' +
        '</div>' +
        '<div class="hero-art">' +
          '<div class="ring" style="--p:' + p.total + '">' +
            '<div class="ring-in"><strong>' + p.total + '%</strong><span>готовность</span></div>' +
          '</div>' +
          '<div>' +
            '<p>Прогресс сохраняется в этом браузере — можно закрыть и вернуться.</p>' +
            '<div class="hero-tags" style="margin-top:10px">' +
              '<span>20 билетов</span><span>' + CARDS.length + ' карточек</span><span>' + QUIZ.length + ' вопросов</span><span>' + C.FORMULAS.length + ' формул</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="stat-row">' +
        statCard(p.tickets.read + '<small> / ' + p.tickets.total + '</small>', 'билетов изучено полностью', p.tickets.score / p.tickets.max * 100) +
        statCard(p.cards.mastered + '<small> / ' + p.cards.total + '</small>', 'карточек закреплено', p.cards.score / p.cards.max * 100) +
        statCard(p.quiz.unique + '<small> / ' + p.quiz.total + '</small>', 'вопросов теста верно', p.quiz.score / p.quiz.max * 100) +
        statCard(p.formulas.solved + '<small> / ' + p.formulas.total + '</small>', 'формул освоено на практике', p.formulas.score / p.formulas.max * 100) +
      '</div>' +

      '<div class="section-head"><h2>С чего продолжить</h2><a class="link" href="#/progress">Весь прогресс →</a></div>' +
      '<div class="route-grid">' +
        routes.map(r =>
          '<a class="route-card" href="' + r.href + '">' +
            '<span class="route-num">' + r.n + '</span>' +
            '<h3>' + esc(r.title) + '</h3>' +
            '<p>' + esc(r.text) + '</p>' +
            '<span class="route-meta">' + esc(r.meta) + '</span>' +
          '</a>'
        ).join('') +
      '</div>' +

      '<div class="section-head"><h2>Все 20 билетов</h2><a class="link" href="#/tickets">Открыть список →</a></div>' +
      '<div class="ticket-grid">' + ticketChips + '</div>' +

      '<div class="two-col" style="margin-top:22px">' +
        '<div class="card">' +
          '<div class="section-head" style="margin:0 0 12px"><h2>Слабые места</h2><span class="tag accent">' + weak.length + ' в фокусе</span></div>' +
          '<div class="weak-list">' + weakHtml + '</div>' +
        '</div>' +
        '<div class="stack">' +
          '<div class="quote-mini">Структура ответа на экзамене: <strong>определение → 4–6 тезисов → пример из кейса → KPI и вывод</strong>. Даже если деталь забылась, структура вытянет ответ.</div>' +
          '<div class="card tight">' +
            '<div class="row between" style="margin-bottom:10px"><strong>Быстрый старт</strong><span class="tag">за 2 минуты</span></div>' +
            '<div class="row">' +
              '<a class="btn sm soft" href="#/cram">Шпаргалки</a>' +
              '<a class="btn sm soft" href="#/formulas">Формулы</a>' +
              '<a class="btn sm soft" href="#/lectures">Лекции</a>' +
              '<a class="btn sm soft" href="#/search">Поиск</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function statCard(numHtml, label, pct) {
    return '<div class="stat-card"><div class="stat-num">' + numHtml + '</div><div class="stat-label">' + esc(label) + '</div>' +
      '<div class="stat-bar"><i style="width:' + Math.round(Math.max(0, Math.min(100, pct))) + '%"></i></div></div>';
  }

  /* ==================== БИЛЕТЫ ==================== */
  C.ticketTab = 'theory';

  function ticketListHtml(activeId) {
    return TICKETS.map(t => {
      const st = ticketStatus(t.id);
      const lucky = t.id === 13 && st === 'new' ? ' lucky' : '';
      const mark = st === 'done' ? '✓' : st === 'part' ? '•' : '';
      return '<a class="ticket-item ' + st + lucky + (t.id === activeId ? ' active' : '') + '" href="#/tickets/' + t.id + '">' +
        '<span class="n">' + t.id + '</span>' +
        '<span class="t">' + esc(t.menuTitle || t.title) + '</span>' +
        '<span class="mark">' + mark + '</span></a>';
    }).join('');
  }

  function theoryTabHtml(t) {
    return '' +
      '<div class="one-liner"><small>Суть за 30 секунд</small>' + md(t.oneLiner) + '</div>' +
      '<div class="content-card"><h2>Минимум, который нужно знать</h2><ul class="must-know">' +
        (t.mustKnow || []).map(x => '<li>' + md(x) + '</li>').join('') +
      '</ul></div>' +
      '<div class="content-card"><h2>Теория</h2><div class="blocks">' + renderBlocks(t.theory) + '</div></div>';
  }

  function caseTabHtml(t) {
    return '' +
      '<div class="case-top">' +
        '<small>Кейс к билету</small>' +
        '<h3>' + esc(t.caseTitle) + '</h3>' +
        '<p>' + esc(t.caseIntro) + '</p>' +
        '<div class="case-tasks">' + (t.caseTasks || []).map((task, i) =>
          '<div class="case-task"><b>' + (i + 1) + '</b><span>' + esc(task) + '</span></div>'
        ).join('') + '</div>' +
      '</div>' +
      '<div class="content-card"><h2>Разбор кейса</h2><div class="blocks">' + renderBlocks(t.case) + '</div></div>';
  }

  function planTabHtml(t) {
    return '' +
      '<div class="plan-grid">' +
        '<div class="shelf"><h3><span>Т</span>План ответа: теория</h3><ol>' +
          (t.theorySkeleton || []).map(x => '<li>' + md(x) + '</li>').join('') +
        '</ol></div>' +
        '<div class="shelf"><h3><span>К</span>План ответа: кейс</h3><ol>' +
          (t.caseSkeleton || []).map(x => '<li>' + md(x) + '</li>').join('') +
        '</ol></div>' +
      '</div>' +
      '<div class="memory-box"><small>Фраза-якорь</small>' + md(t.memory) + '</div>' +
      '<div class="content-card"><h2>Частые ошибки</h2><ul class="pitfalls">' +
        (t.pitfalls || []).map(x => '<li>' + md(x) + '</li>').join('') +
      '</ul></div>';
  }

  function cramTabHtml(t) {
    return '' +
      '<div class="cram-lead">' + md(t.oneLiner) + '</div>' +
      '<div class="cram-memory">' + md(t.memory) + '</div>' +
      '<div class="content-card tight"><h2>Минимум</h2><ul class="must-know">' +
        (t.mustKnow || []).map(x => '<li>' + md(x) + '</li>').join('') +
      '</ul></div>' +
      '<div class="plan-grid">' +
        '<div class="shelf"><h3><span>Т</span>План: теория</h3><ol>' +
          (t.theorySkeleton || []).map(x => '<li>' + md(x) + '</li>').join('') +
        '</ol></div>' +
        '<div class="shelf"><h3><span>К</span>План: кейс</h3><ol>' +
          (t.caseSkeleton || []).map(x => '<li>' + md(x) + '</li>').join('') +
        '</ol></div>' +
      '</div>' +
      '<div class="content-card tight"><h2>Частые ошибки</h2><ul class="pitfalls">' +
        (t.pitfalls || []).map(x => '<li>' + md(x) + '</li>').join('') +
      '</ul></div>';
  }

  function ticketBodyHtml(t, tab) {
    if (tab === 'case') return caseTabHtml(t);
    if (tab === 'plan') return planTabHtml(t);
    if (tab === 'cram') return cramTabHtml(t);
    return theoryTabHtml(t);
  }

  function ticketMainHtml(t) {
    const r = state.read[t.id] || {};
    const st = ticketStatus(t.id);
    const tab = C.ticketTab || 'theory';
    const tabs = [
      { id: 'theory', label: 'Теория' },
      { id: 'case', label: 'Кейс' },
      { id: 'plan', label: 'План ответа' },
      { id: 'cram', label: 'Шпаргалка' }
    ];
    const prev = t.id > 1 ? t.id - 1 : null;
    const next = t.id < TICKETS.length ? t.id + 1 : null;

    return '' +
      '<div class="ticket-head">' +
        '<div class="ticket-kicker">' +
          '<span class="no">Билет ' + t.id + '</span>' +
          '<span class="tag">' + esc(moduleName(t.module)) + '</span>' +
          (t.id === 13 ? '<span class="tag green">Счастливый билет</span>' : '') +
          (st === 'done' ? '<span class="tag green">Изучен</span>' : st === 'part' ? '<span class="tag blue">В процессе</span>' : '<span class="tag">Не изучен</span>') +
        '</div>' +
        '<h1>' + esc(t.title) + '</h1>' +
        '<div class="question-box"><small>Вопрос в билете</small>' + esc(t.theoryQuestion) + '</div>' +
        '<div class="tags-row">' + (t.tags || []).map(x => '<span class="tag">' + esc(x) + '</span>').join('') + '</div>' +
        '<div class="read-row">' +
          '<button class="read-btn' + (r.theory ? ' done' : '') + '" type="button" data-action="toggle-read" data-ticket="' + t.id + '" data-kind="theory">' +
            '<span class="box">' + (r.theory ? '✓' : '') + '</span>Теория изучена</button>' +
          '<button class="read-btn' + (r.case ? ' done' : '') + '" type="button" data-action="toggle-read" data-ticket="' + t.id + '" data-kind="case">' +
            '<span class="box">' + (r.case ? '✓' : '') + '</span>Кейс разобран</button>' +
        '</div>' +
      '</div>' +
      '<div class="ticket-tabs" role="tablist" aria-label="Разделы билета">' +
        tabs.map(x => '<button class="tab-btn' + (tab === x.id ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (tab === x.id) + '" data-action="ticket-tab" data-tab="' + x.id + '">' + x.label + '</button>').join('') +
      '</div>' +
      '<div class="ticket-body">' + ticketBodyHtml(t, tab) + '</div>' +
      '<div class="next-prev">' +
        (prev ? '<a class="btn ghost" href="#/tickets/' + prev + '">← Билет ' + prev + '</a>' : '<span></span>') +
        (next ? '<a class="btn dark" href="#/tickets/' + next + '">Билет ' + next + ' →</a>' : '<a class="btn dark" href="#/exam">К mock-экзамену →</a>') +
      '</div>';
  }

  function viewTickets(param) {
    let id = Number(param);
    if (!ticketById(id)) id = Number(state.lastTicket) || 1;
    if (!ticketById(id)) id = 1;
    if (state.lastTicket !== id) { state.lastTicket = id; save(); }
    const t = ticketById(id);
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">20 билетов</div><h1>Билеты и кейсы</h1>' +
        '<p class="lead">Читай теорию, разбирай кейс, затем проверяй себя по плану ответа и шпаргалке. Отмечай «Теория» и «Кейс» — это двигает готовность.</p></div>' +
        '<div class="row"><a class="btn soft sm" href="#/cram">Все шпаргалки</a><a class="btn soft sm" href="#/exam">Mock-экзамен</a></div>' +
      '</div>' +
      '<div class="ticket-layout">' +
        '<div class="ticket-list-wrap"><div class="ticket-list" aria-label="Список билетов">' + ticketListHtml(id) + '</div></div>' +
        '<div class="ticket-main" id="ticketMain">' + ticketMainHtml(t) + '</div>' +
      '</div>';
  }

  function renderTicketMain(id) {
    const t = ticketById(id);
    const host = document.getElementById('ticketMain');
    if (!t || !host) return;
    host.innerHTML = ticketMainHtml(t);
    syncTicketList(id);
    C.syncChrome();
  }

  function syncTicketList(activeId) {
    const list = document.querySelector('.ticket-list');
    if (!list) return;
    list.querySelectorAll('.ticket-item').forEach(el => {
      const href = el.getAttribute('href') || '';
      const id = Number(href.split('/').pop());
      el.classList.toggle('active', id === activeId);
    });
  }

  function setTicketTab(tab) {
    C.ticketTab = tab;
    const id = Number(state.lastTicket) || 1;
    try { history.replaceState(null, '', '#/tickets/' + id + (tab !== 'theory' ? '?tab=' + tab : '')); } catch (e) { /* ignore */ }
    renderTicketMain(id);
  }

  function toggleRead(ticketId, kind) {
    const id = Number(ticketId);
    if (!ticketById(id) || (kind !== 'theory' && kind !== 'case')) return;
    const cur = state.read[id] || {};
    cur[kind] = !cur[kind];
    state.read[id] = cur;
    save();
    renderTicketMain(id);
    const t = ticketById(id);
    if (cur.theory && cur.case) toast('Билет ' + id + ' изучен полностью ✓');
    else if (cur[kind]) toast(kind === 'theory' ? 'Теория отмечена' : 'Кейс отмечен');
    else toast('Отметка снята');
    if (t && cur.theory && cur.case) { /* можно было бы авто-перейти, но не будем */ }
  }

  /* ==================== ШПАРГАЛКИ ==================== */
  let cramOpen = new Set([1]);
  let cramQuery = '';

  function cramFiltered() {
    const q = cramQuery.trim().toLowerCase();
    if (!q) return TICKETS;
    return TICKETS.filter(t => {
      const hay = [
        t.id, t.title, t.menuTitle, t.theoryQuestion, t.caseTitle, t.oneLiner, t.memory,
        (t.tags || []).join(' '), (t.mustKnow || []).join(' '),
        (t.theorySkeleton || []).join(' '), (t.caseSkeleton || []).join(' '),
        (t.pitfalls || []).join(' ')
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function cramListHtml() {
    const list = cramFiltered();
    if (!list.length) return '<div class="empty">Ничего не нашлось. Попробуй другой запрос или открой все билеты.</div>';
    return list.map(t => {
      const st = ticketStatus(t.id);
      const stLabel = st === 'done' ? 'изучен' : st === 'part' ? 'в процессе' : 'не изучен';
      return '<details class="cram-card" data-cram="' + t.id + '"' + (cramOpen.has(t.id) ? ' open' : '') + '>' +
        '<summary>' +
          '<span class="cn">' + t.id + '</span>' +
          '<span class="ct"><strong>' + esc(t.menuTitle || t.title) + '</strong><span>' + esc(moduleName(t.module)) + ' · ' + stLabel + '</span></span>' +
          '<span class="chev">▾</span>' +
        '</summary>' +
        '<div class="cram-body">' +
          '<div class="cram-lead">' + md(t.oneLiner) + '</div>' +
          '<div class="cram-memory">' + md(t.memory) + '</div>' +
          '<div><div class="block-h" style="font-size:15px;margin-bottom:7px">Минимум</div><ul class="must-know">' +
            (t.mustKnow || []).map(x => '<li>' + md(x) + '</li>').join('') +
          '</ul></div>' +
          '<div class="plan-grid">' +
            '<div class="shelf"><h3><span>Т</span>План: теория</h3><ol>' + (t.theorySkeleton || []).map(x => '<li>' + md(x) + '</li>').join('') + '</ol></div>' +
            '<div class="shelf"><h3><span>К</span>План: кейс</h3><ol>' + (t.caseSkeleton || []).map(x => '<li>' + md(x) + '</li>').join('') + '</ol></div>' +
          '</div>' +
          '<div><div class="block-h" style="font-size:15px;margin-bottom:7px">Частые ошибки</div><ul class="pitfalls">' +
            (t.pitfalls || []).map(x => '<li>' + md(x) + '</li>').join('') +
          '</ul></div>' +
          '<div class="cram-links">' +
            '<a class="btn sm soft" href="#/tickets/' + t.id + '">Билет целиком</a>' +
            '<a class="btn sm ghost" href="#/tickets/' + t.id + '?tab=case">Кейс</a>' +
            '<a class="btn sm ghost" href="#/tickets/' + t.id + '?tab=plan">План ответа</a>' +
          '</div>' +
        '</div>' +
      '</details>';
    }).join('');
  }

  function viewCram() {
    const list = cramFiltered();
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Повторение перед экзаменом</div><h1>Шпаргалки</h1>' +
        '<p class="lead">Каждый билет в одном компактном блоке: суть, фраза-якорь, минимум, план ответа и частые ошибки. Раскрывай и проговаривай вслух.</p></div>' +
      '</div>' +
      '<div class="cram-toolbar">' +
        '<input class="input" id="cramSearch" type="search" placeholder="Найти билет или термин…" value="' + esc(cramQuery) + '" autocomplete="off">' +
        '<button class="btn soft sm" type="button" data-action="cram-open-all">Раскрыть все</button>' +
        '<button class="btn ghost sm" type="button" data-action="cram-close-all">Свернуть все</button>' +
        '<span class="tag" id="cramCount">' + list.length + ' из ' + TICKETS.length + '</span>' +
      '</div>' +
      '<div class="cram-list" id="cramList">' + cramListHtml() + '</div>';
  }

  function bindCram() {
    const input = document.getElementById('cramSearch');
    const list = document.getElementById('cramList');
    if (input) {
      input.addEventListener('input', () => {
        cramQuery = input.value;
        if (list) list.innerHTML = cramListHtml();
        const count = document.getElementById('cramCount');
        if (count) count.textContent = cramFiltered().length + ' из ' + TICKETS.length;
      });
    }
    if (list) {
      list.addEventListener('toggle', e => {
        const el = e.target;
        if (!el || !el.matches || !el.matches('details[data-cram]')) return;
        const id = Number(el.getAttribute('data-cram'));
        if (el.open) cramOpen.add(id); else cramOpen.delete(id);
      }, true);
    }
  }

  function cramOpenAll(open) {
    const ids = cramFiltered().map(t => t.id);
    if (open) ids.forEach(id => cramOpen.add(id)); else ids.forEach(id => cramOpen.delete(id));
    const list = document.getElementById('cramList');
    if (list) list.innerHTML = cramListHtml();
  }

  /* ==================== КАРТОЧКИ ==================== */
  let cardSession = { active: false, queue: [], idx: 0, flipped: false, reviewed: 0, again: 0, mode: 'smart' };
  const DAY = 24 * 60 * 60 * 1000;

  function cardModeLabel(mode) {
    if (mode === 'all') return 'Все карточки';
    if (mode === 'weak') return 'Сложные и новые';
    if (mode === 'due') return 'К повторению';
    return 'Умное повторение';
  }

  function cardCounts() {
    const now = Date.now();
    let fresh = 0, learning = 0, mastered = 0, due = 0;
    CARDS.forEach(c => {
      const s = cardState(c.id);
      if (s.box === 0) fresh++;
      else if (s.box === 1) learning++;
      else mastered++;
      if (s.box > 0 && s.due <= now) due++;
    });
    return { fresh, learning, mastered, due };
  }

  function viewCards() {
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Память и повторение</div><h1>Карточки</h1>' +
        '<p class="lead">Вспомни ответ до того, как перевернёшь карточку. Оцени себя честно: «Не знаю» вернёт вопрос в этом же подходе, «Знаю» увеличит интервал.</p></div>' +
      '</div>' +
      '<div id="cardsRoot">' + (cardSession.active ? cardSessionHtml() : cardOverviewHtml()) + '</div>';
  }

  function cardOverviewHtml() {
    const c = cardCounts();
    const modes = [
      { id: 'smart', title: 'Умное повторение', desc: 'Сначала карточки, срок повторения которых уже наступил, затем новые — до 20 за подход.', count: c.due + c.fresh, tag: 'рекомендуется' },
      { id: 'weak', title: 'Сложные и новые', desc: 'Только карточки, которые ещё не закреплены: новые и те, что в обучении.', count: c.fresh + c.learning, tag: '' },
      { id: 'due', title: 'Только к повторению', desc: 'Карточки, у которых наступил срок повторения. Быстрый подход на 5–10 минут.', count: c.due, tag: '' },
      { id: 'all', title: 'Все карточки', desc: 'Полный проход по всем ' + CARDS.length + ' карточкам в случайном порядке.', count: CARDS.length, tag: '' }
    ];
    return '' +
      '<div class="stat-row" style="margin-bottom:18px">' +
        statCard(String(c.fresh), 'новых карточек', c.fresh / CARDS.length * 100) +
        statCard(String(c.learning), 'в обучении', c.learning / CARDS.length * 100) +
        statCard(String(c.mastered), 'закреплено', c.mastered / CARDS.length * 100) +
        statCard(String(c.due), 'пора повторить', c.due / CARDS.length * 100) +
      '</div>' +
      '<div class="quiz-start-grid" style="margin-top:0">' +
        modes.map(m =>
          '<button class="quiz-mode" type="button" data-action="cards-start" data-mode="' + m.id + '"' + (m.count === 0 ? ' disabled' : '') + '>' +
            '<strong>' + esc(m.title) + '</strong>' +
            '<span>' + esc(m.desc) + '</span>' +
            '<span class="tag ' + (m.tag ? 'accent' : '') + '">' + m.count + ' ' + plural(m.count, 'карточка', 'карточки', 'карточек') + (m.tag ? ' · ' + m.tag : '') + '</span>' +
          '</button>'
        ).join('') +
      '</div>' +
      '<div class="card" style="margin-top:18px">' +
        '<h2 style="font-family:var(--display);font-size:20px;margin-bottom:10px">Как это работает</h2>' +
        '<div class="grid cols-3">' +
          '<div><span class="tag accent">Не знаю</span><p class="small muted" style="margin-top:8px">Карточка вернётся в этом же подходе через несколько вопросов — пока не вспомнишь.</p></div>' +
          '<div><span class="tag amber">Трудно</span><p class="small muted" style="margin-top:8px">Карточка останется в обучении и вернётся завтра. Закрепление не засчитывается.</p></div>' +
          '<div><span class="tag green">Знаю</span><p class="small muted" style="margin-top:8px">Карточка растёт в коробке: через 1 → 3 → 7 дней. После второго «Знаю» она закреплена.</p></div>' +
        '</div>' +
      '</div>';
  }

  function cardSessionHtml() {
    if (cardSession.idx >= cardSession.queue.length) {
      const c = cardCounts();
      return '<div class="flash-stage"><div class="done-panel">' +
        '<span class="done-emoji">🎉</span>' +
        '<h2>Подход завершён</h2>' +
        '<p class="lead">Повторено карточек: <strong>' + cardSession.reviewed + '</strong>. Возвратов «Не знаю»: <strong>' + cardSession.again + '</strong>. Закреплено всего: <strong>' + c.mastered + ' из ' + CARDS.length + '</strong>.</p>' +
        '<div class="result-actions">' +
          '<button class="btn primary" type="button" data-action="cards-start" data-mode="smart">Продолжить умное повторение</button>' +
          '<button class="btn soft" type="button" data-action="cards-start" data-mode="weak">Сложные и новые</button>' +
          '<button class="btn ghost" type="button" data-action="cards-exit">К карточкам</button>' +
        '</div>' +
      '</div></div>';
    }
    const id = cardSession.queue[cardSession.idx];
    const card = CARDS.find(c => c.id === id);
    if (!card) { cardSession.idx++; return cardSessionHtml(); }
    const pct = Math.round(cardSession.idx / cardSession.queue.length * 100);
    return '' +
      '<div class="deck-top">' +
        '<div class="deck-progress">' +
          '<div class="row between small muted" style="margin-bottom:6px"><span>' + esc(cardModeLabel(cardSession.mode)) + '</span><span>' + (cardSession.idx + 1) + ' / ' + cardSession.queue.length + '</span></div>' +
          '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
        '<button class="btn ghost sm" type="button" data-action="cards-exit">Выйти</button>' +
      '</div>' +
      '<div class="flash-stage">' +
        '<div class="flash-card' + (cardSession.flipped ? ' flipped' : '') + '" data-action="cards-flip" role="button" tabindex="0" aria-label="Перевернуть карточку">' +
          '<div class="flash-inner">' +
            '<div class="flash-face flash-front">' +
              '<span class="flash-tag">Билет ' + card.t + '</span>' +
              '<div class="flash-q">' + esc(card.front) + '</div>' +
              '<div class="flash-hint">Нажми, чтобы увидеть ответ</div>' +
            '</div>' +
            '<div class="flash-face flash-back">' +
              '<span class="flash-tag">Ответ</span>' +
              '<div class="flash-a">' + esc(card.back) + '</div>' +
              '<div class="flash-hint">Оцени, насколько уверенно вспомнил</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rate-row">' +
          '<button class="rate-btn again" type="button" data-action="cards-rate" data-rate="again"' + (cardSession.flipped ? '' : ' disabled') + '><span>Не знаю</span><small>вернётся сейчас</small></button>' +
          '<button class="rate-btn hard" type="button" data-action="cards-rate" data-rate="hard"' + (cardSession.flipped ? '' : ' disabled') + '><span>Трудно</span><small>вернётся завтра</small></button>' +
          '<button class="rate-btn good" type="button" data-action="cards-rate" data-rate="good"' + (cardSession.flipped ? '' : ' disabled') + '><span>Знаю</span><small>интервал вырастет</small></button>' +
        '</div>' +
        '<p class="small muted" style="text-align:center;margin:0">Клавиши: <strong>Пробел</strong> — перевернуть, <strong>1 / 2 / 3</strong> — оценка</p>' +
      '</div>';
  }

  function renderCardsRoot() {
    const root = document.getElementById('cardsRoot');
    if (root) root.innerHTML = cardSession.active ? cardSessionHtml() : cardOverviewHtml();
    C.syncChrome();
  }

  function startCardSession(mode) {
    const now = Date.now();
    let ids = [];
    if (mode === 'all') {
      ids = shuffle(CARDS.map(c => c.id));
    } else if (mode === 'weak') {
      ids = shuffle(CARDS.filter(c => cardState(c.id).box < 2).map(c => c.id));
    } else if (mode === 'due') {
      ids = shuffle(CARDS.filter(c => { const s = cardState(c.id); return s.box > 0 && s.due <= now; }).map(c => c.id));
    } else {
      mode = 'smart';
      const due = shuffle(CARDS.filter(c => { const s = cardState(c.id); return s.box > 0 && s.due <= now; }).map(c => c.id));
      const fresh = shuffle(CARDS.filter(c => cardState(c.id).box === 0).map(c => c.id));
      ids = due.concat(fresh).slice(0, 20);
    }
    if (!ids.length) {
      toast(mode === 'smart' || mode === 'due' ? 'На сегодня всё повторено. Попробуй «Сложные и новые» или «Все карточки».' : 'Нет карточек для этого режима.');
      return;
    }
    cardSession = { active: true, queue: ids, idx: 0, flipped: false, reviewed: 0, again: 0, mode: mode };
    renderCardsRoot();
  }

  function flipCard() {
    if (!cardSession.active || cardSession.idx >= cardSession.queue.length) return;
    cardSession.flipped = !cardSession.flipped;
    const el = document.querySelector('.flash-card');
    if (el) el.classList.toggle('flipped', cardSession.flipped);
    document.querySelectorAll('.rate-btn').forEach(b => { b.disabled = !cardSession.flipped; });
  }

  function rateCard(rate) {
    if (!cardSession.active || !cardSession.flipped) return;
    if (cardSession.idx >= cardSession.queue.length) return;
    const id = cardSession.queue[cardSession.idx];
    const cs = cardState(id);
    const now = Date.now();
    const next = { box: cs.box, due: cs.due, seen: cs.seen + 1, lapses: cs.lapses };
    if (rate === 'again') {
      next.box = 0;
      next.due = now + 5 * 60 * 1000;
      next.lapses = cs.lapses + 1;
      cardSession.again++;
      const insertAt = Math.min(cardSession.idx + 4, cardSession.queue.length);
      cardSession.queue.splice(insertAt, 0, id);
    } else if (rate === 'hard') {
      next.box = Math.max(1, cs.box);
      next.due = now + DAY;
    } else {
      next.box = Math.min(3, cs.box + 1);
      const days = [0, 1, 3, 7][next.box] || 7;
      next.due = now + days * DAY;
    }
    state.cards[id] = next;
    save();
    cardSession.reviewed++;
    cardSession.idx++;
    cardSession.flipped = false;
    renderCardsRoot();
  }

  function exitCards() {
    cardSession.active = false;
    renderCardsRoot();
  }

  /* ==================== ТЕСТ ==================== */
  let quizSession = { active: false, questions: [], idx: 0, selected: null, locked: false, answers: [], mode: 'quick' };
  let quizFilter = 'all';

  function quizPool() {
    return QUIZ.map((q, i) => ({ q, i })).filter(x => quizFilter === 'all' || String(x.q.t) === String(quizFilter));
  }

  function quizTicketOptions() {
    const counts = {};
    QUIZ.forEach(q => { counts[q.t] = (counts[q.t] || 0) + 1; });
    return '<option value="all"' + (quizFilter === 'all' ? ' selected' : '') + '>Все билеты (' + QUIZ.length + ' вопросов)</option>' +
      TICKETS.filter(t => counts[t.id]).map(t =>
        '<option value="' + t.id + '"' + (String(quizFilter) === String(t.id) ? ' selected' : '') + '>Билет ' + t.id + ' · ' + esc(t.menuTitle) + ' (' + counts[t.id] + ')</option>'
      ).join('');
  }

  function viewQuiz() {
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Проверка знаний</div><h1>Тест</h1>' +
        '<p class="lead">' + QUIZ.length + ' вопросов по всем билетам. После каждого ответа — объяснение, в конце — разбор ошибок со ссылками на темы.</p></div>' +
      '</div>' +
      '<div class="quiz-shell" id="quizRoot">' + (quizSession.active ? quizSessionHtml() : quizStartHtml()) + '</div>';
  }

  function quizStartHtml() {
    const pool = quizPool();
    const wrong = pool.filter(x => state.quiz.byQ[x.i] && state.quiz.byQ[x.i].lastCorrect === false);
    const p = getProgress();
    const quickCount = Math.min(10, pool.length);
    return '' +
      '<div class="stat-row" style="margin-bottom:18px">' +
        statCard(p.quiz.unique + '<small> / ' + QUIZ.length + '</small>', 'вопросов отвечено верно хотя бы раз', p.quiz.unique / QUIZ.length * 100) +
        statCard(Math.round(p.quiz.accuracy * 100) + '<small>%</small>', 'точность всех ответов', p.quiz.accuracy * 100) +
        statCard(String(wrong.length), 'ошибок в выбранном фильтре', wrong.length ? 100 : 0) +
      '</div>' +
      '<div class="card">' +
        '<div class="row between" style="margin-bottom:14px">' +
          '<div><strong>Выбери объём</strong><div class="small muted">Фильтр по билетам помогает точечно проверить слабую тему.</div></div>' +
          '<select class="input" id="quizTicketFilter" style="max-width:360px" aria-label="Фильтр по билетам">' + quizTicketOptions() + '</select>' +
        '</div>' +
        '<div class="quiz-start-grid" style="margin-top:0">' +
          '<button class="quiz-mode" type="button" data-action="quiz-start" data-mode="quick"' + (pool.length ? '' : ' disabled') + '>' +
            '<strong>Быстрый тест</strong><span>Случайные ' + quickCount + ' вопросов из выбранных билетов. Оптимально для разминки и повторения.</span>' +
            '<span class="tag accent">' + quickCount + ' ' + plural(quickCount, 'вопрос', 'вопроса', 'вопросов') + '</span></button>' +
          '<button class="quiz-mode" type="button" data-action="quiz-start" data-mode="all"' + (pool.length ? '' : ' disabled') + '>' +
            '<strong>Все вопросы</strong><span>Полный проход по выбранным билетам. В конце покажем все ошибки и объяснения.</span>' +
            '<span class="tag">' + pool.length + ' ' + plural(pool.length, 'вопрос', 'вопроса', 'вопросов') + '</span></button>' +
          '<button class="quiz-mode" type="button" data-action="quiz-start" data-mode="mistakes"' + (wrong.length ? '' : ' disabled') + '>' +
            '<strong>Работа над ошибками</strong><span>Только вопросы, где последний ответ был неверным. Повторяй, пока ошибок не останется.</span>' +
            '<span class="tag ' + (wrong.length ? 'accent' : '') + '">' + wrong.length + ' ' + plural(wrong.length, 'ошибка', 'ошибки', 'ошибок') + '</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="card tight" style="margin-top:14px"><p class="small muted" style="margin:0">Совет: сначала пройди быстрый тест, разбери ошибки, затем закрепи их в разделе «Работа над ошибками». Верные ответы двигают готовность в разделе «Прогресс».</p></div>';
  }

  function quizSessionHtml() {
    if (quizSession.idx >= quizSession.questions.length) return quizResultHtml();
    const qIndex = quizSession.questions[quizSession.idx];
    const q = QUIZ[qIndex];
    const total = quizSession.questions.length;
    const pct = Math.round(quizSession.idx / total * 100);
    const letters = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];
    const opts = q.o.map((opt, i) => {
      let cls = 'option';
      if (quizSession.locked) {
        cls += ' locked';
        if (i === q.a) cls += ' correct';
        else if (i === quizSession.selected) cls += ' wrong';
        else cls += ' dim';
      }
      return '<button class="' + cls + '" type="button" data-action="quiz-option" data-i="' + i + '"' + (quizSession.locked ? ' aria-disabled="true"' : '') + '>' +
        '<span class="letter">' + letters[i] + '</span><span>' + esc(opt) + '</span></button>';
    }).join('');
    const isLast = quizSession.idx + 1 === total;
    const correct = quizSession.locked && quizSession.selected === q.a;
    return '' +
      '<div class="quiz-top">' +
        '<span class="tag">Вопрос ' + (quizSession.idx + 1) + ' из ' + total + '</span>' +
        '<span class="tag blue">Билет ' + q.t + '</span>' +
      '</div>' +
      '<div class="quiz-progress"><i style="width:' + pct + '%"></i></div>' +
      '<div class="card">' +
        '<div class="quiz-q">' + esc(q.q) + '</div>' +
        '<div class="quiz-options">' + opts + '</div>' +
        (quizSession.locked
          ? '<div class="explain"><strong>' + (correct ? 'Верно! ' : 'Неверно. ') + '</strong>' + esc(q.e) +
            ' <a href="#/tickets/' + q.t + '" style="color:var(--accent-dark);font-weight:700">Открыть билет ' + q.t + ' →</a></div>'
          : '') +
        '<div class="quiz-nav">' +
          '<button class="btn ghost sm" type="button" data-action="quiz-exit">Прервать</button>' +
          (quizSession.locked
            ? '<button class="btn primary" type="button" data-action="quiz-next">' + (isLast ? 'Показать результат →' : 'Следующий вопрос →') + '</button>'
            : '<span class="small muted">Выбери один вариант ответа</span>') +
        '</div>' +
      '</div>';
  }

  function quizResultHtml() {
    const total = quizSession.questions.length;
    const correctCount = quizSession.answers.filter(a => a.correct).length;
    const pct = total ? Math.round(correctCount / total * 100) : 0;
    let title = 'Есть над чем поработать';
    let msg = 'Пока рано ставить точку: вернись к теории слабых билетов и карточкам, затем пройди тест ещё раз.';
    if (pct >= 90) { title = 'Отлично!'; msg = 'Тема закрыта. Можно переходить к mock-экзамену и шпаргалкам.'; }
    else if (pct >= 75) { title = 'Хорошо!'; msg = 'База уверенная. Осталось подчистить ошибки — разбери их ниже и пройди ещё раз.'; }
    else if (pct >= 60) { title = 'Нормально'; msg = 'Основу помнишь, но слабые места ещё есть. Разбери ошибки и вернись к билетам.'; }
    const wrong = quizSession.answers.filter(a => !a.correct);
    const wrongHtml = wrong.length
      ? '<div class="card" style="margin-top:16px;text-align:left"><h2 style="font-family:var(--display);font-size:20px;margin-bottom:12px">Разбор ошибок</h2><div class="stack">' +
        wrong.map(a => {
          const q = QUIZ[a.qIndex];
          return '<div class="explain" style="margin:0"><div class="row" style="margin-bottom:6px"><span class="tag blue">Билет ' + q.t + '</span><span class="tag accent">' + esc(q.q) + '</span></div>' +
            '<div><strong>Верно:</strong> ' + esc(q.o[q.a]) + '</div>' +
            '<div style="margin-top:4px">' + esc(q.e) + '</div>' +
            '<div style="margin-top:8px"><a href="#/tickets/' + q.t + '" style="color:var(--accent-dark);font-weight:700">Повторить билет ' + q.t + ' →</a></div></div>';
        }).join('') +
        '</div></div>'
      : '';
    return '' +
      '<div class="card quiz-result">' +
        '<div class="score-big">' + pct + '%</div>' +
        '<h2 style="margin-top:10px">' + title + '</h2>' +
        '<p class="lead">' + msg + '</p>' +
        '<div class="row" style="justify-content:center;margin-top:12px">' +
          '<span class="tag green">Верно: ' + correctCount + '</span>' +
          '<span class="tag accent">Ошибок: ' + wrong.length + '</span>' +
          '<span class="tag">Всего: ' + total + '</span>' +
        '</div>' +
        '<div class="result-actions">' +
          '<button class="btn primary" type="button" data-action="quiz-restart">Пройти ещё раз</button>' +
          (wrong.length ? '<button class="btn soft" type="button" data-action="quiz-start" data-mode="mistakes">Прорешать ошибки</button>' : '') +
          '<button class="btn ghost" type="button" data-action="quiz-exit">К тесту</button>' +
        '</div>' +
      '</div>' + wrongHtml;
  }

  function renderQuizRoot() {
    const root = document.getElementById('quizRoot');
    if (root) root.innerHTML = quizSession.active ? quizSessionHtml() : quizStartHtml();
    bindQuizFilter();
    C.syncChrome();
  }

  function bindQuizFilter() {
    const sel = document.getElementById('quizTicketFilter');
    if (!sel) return;
    sel.addEventListener('change', () => {
      quizFilter = sel.value;
      renderQuizRoot();
    });
  }

  function startQuiz(mode) {
    let pool = quizPool().map(x => x.i);
    if (mode === 'mistakes') {
      pool = pool.filter(i => state.quiz.byQ[i] && state.quiz.byQ[i].lastCorrect === false);
    }
    if (mode === 'quick') pool = shuffle(pool).slice(0, 10);
    else pool = shuffle(pool);
    if (!pool.length) {
      toast(mode === 'mistakes' ? 'В выбранном фильтре нет ошибок — отличная работа!' : 'Нет вопросов для выбранного фильтра.');
      return;
    }
    quizSession = { active: true, questions: pool, idx: 0, selected: null, locked: false, answers: [], mode: mode };
    renderQuizRoot();
  }

  function answerQuiz(i) {
    if (!quizSession.active || quizSession.locked) return;
    const qIndex = quizSession.questions[quizSession.idx];
    const q = QUIZ[qIndex];
    if (i < 0 || i >= q.o.length) return;
    const correct = i === q.a;
    quizSession.selected = i;
    quizSession.locked = true;
    quizSession.answers.push({ qIndex: qIndex, selected: i, correct: correct });
    const prev = state.quiz.byQ[qIndex] || { attempts: 0, correctCount: 0 };
    state.quiz.byQ[qIndex] = {
      lastCorrect: correct,
      attempts: (Number(prev.attempts) || 0) + 1,
      correctCount: (Number(prev.correctCount) || 0) + (correct ? 1 : 0)
    };
    state.quiz.total = (Number(state.quiz.total) || 0) + 1;
    if (correct) state.quiz.correct = (Number(state.quiz.correct) || 0) + 1;
    save();
    renderQuizRoot();
  }

  function nextQuiz() {
    if (!quizSession.active || !quizSession.locked) return;
    quizSession.idx++;
    quizSession.selected = null;
    quizSession.locked = false;
    renderQuizRoot();
    const shell = document.getElementById('quizRoot');
    if (shell && quizSession.idx < quizSession.questions.length) {
      const top = shell.getBoundingClientRect().top + window.scrollY - 120;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }

  function exitQuiz() {
    quizSession.active = false;
    renderQuizRoot();
  }

  function restartQuiz() {
    startQuiz(quizSession.mode || 'quick');
  }

  Object.assign(C, {
    viewHome, viewTickets, renderTicketMain, setTicketTab, toggleRead,
    viewCram, bindCram, cramOpenAll,
    viewCards, startCardSession, flipCard, rateCard, exitCards,
    viewQuiz, bindQuizFilter, startQuiz, answerQuiz, nextQuiz, exitQuiz, restartQuiz,
    getCardSession: () => cardSession,
    getQuizSession: () => quizSession
  });
})();
