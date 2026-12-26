/* Страницы: план, лекции, поиск, прогресс. */
(function () {
  'use strict';
  const C = window.CIFRA;
  const { TICKETS, EXTRAS, QUIZ, CARDS, FORMULAS, state, esc, md, plural, fmtNum, fmtDate,
    ticketById, moduleName, ticketStatus, getProgress, save, toast, highlight, stripMd } = C;

  /* ==================== ПЛАН НА 2 ДНЯ ==================== */
  function planStats() {
    let total = 0, done = 0;
    (EXTRAS.plan || []).forEach((day, d) => {
      (day.blocks || []).forEach((b, i) => {
        total++;
        if (state.plan[d + '-' + i]) done++;
      });
    });
    return { total, done, pct: total ? Math.round(done / total * 100) : 0 };
  }

  function planRootHtml() {
    const st = planStats();
    const days = EXTRAS.plan || [];
    return '' +
      '<div class="card tight" style="margin-bottom:20px">' +
        '<div class="row between" style="margin-bottom:8px"><strong>Прогресс по плану</strong><span class="tag green">' + st.done + ' из ' + st.total + ' шагов</span></div>' +
        '<div class="bar"><i style="width:' + st.pct + '%"></i></div>' +
        '<p class="small muted" style="margin:8px 0 0">Отмечай пройденные шаги — план сохраняется в браузере. Если выбился из графика, просто продолжай с текущего шага.</p>' +
      '</div>' +
      days.map((day, d) => {
        const blocks = day.blocks || [];
        const doneCount = blocks.filter((b, i) => state.plan[d + '-' + i]).length;
        return '<div class="plan-day">' +
          '<div class="plan-day-head">' +
            '<div><div class="eyebrow">' + esc(day.day) + '</div><h2>' + esc(day.title) + '</h2><p>' + esc(day.total || '') + '</p></div>' +
            '<span class="tag ' + (doneCount === blocks.length ? 'green' : '') + '">' + doneCount + ' / ' + blocks.length + '</span>' +
          '</div>' +
          '<div class="plan-blocks">' + blocks.map((b, i) => {
            const key = d + '-' + i;
            const done = !!state.plan[key];
            return '<div class="plan-block' + (done ? ' done' : '') + '">' +
              '<button class="plan-check" type="button" data-action="plan-toggle" data-key="' + key + '" aria-label="Отметить шаг">' + (done ? '✓' : '') + '</button>' +
              '<div class="plan-content">' +
                '<div class="plan-meta"><span class="plan-time">' + esc(b.time) + '</span><span class="plan-title">' + esc(b.title) + '</span></div>' +
                '<p class="plan-text">' + esc(b.text) + '</p>' +
                ((b.tickets && b.tickets.length)
                  ? '<div class="plan-tickets">' + b.tickets.map(id => '<a href="#/tickets/' + id + '">Билет ' + id + '</a>').join('') + '</div>'
                  : '') +
              '</div>' +
            '</div>';
          }).join('') + '</div>' +
        '</div>';
      }).join('');
  }

  function viewPlan() {
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Маршрут до экзамена</div><h1>План на 2 дня</h1>' +
        '<p class="lead">Не нужно читать всё подряд. Два дня разбиты на понятные блоки: база и теория → повторение, практика и mock-экзамен. Следуй по шагам и отмечай пройденное.</p></div>' +
      '</div>' +
      '<div id="planRoot">' + planRootHtml() + '</div>';
  }

  function togglePlan(key) {
    state.plan[key] = !state.plan[key];
    save();
    const root = document.getElementById('planRoot');
    if (root) root.innerHTML = planRootHtml();
    C.syncChrome();
  }

  /* ==================== ЛЕКЦИИ ==================== */
  function viewLectures() {
    const lectures = EXTRAS.lectures || [];
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Конспект курса</div><h1>Лекции</h1>' +
        '<p class="lead">7 лекций в сжатом виде: только то, что помогает отвечать на билеты и кейсы. В конце каждой — ссылки на связанные билеты.</p></div>' +
      '</div>' +
      '<div class="stack">' + lectures.map((l, i) =>
        '<details class="lecture-card"' + (i === 0 ? ' open' : '') + '>' +
          '<summary>' +
            '<span class="ln">' + (i + 1) + '</span>' +
            '<div><h3>' + esc(l.title) + '</h3><p>' + esc(l.summary) + '</p></div>' +
            '<span class="chev">▾</span>' +
          '</summary>' +
          '<div class="lecture-body">' +
            '<ul class="bullets">' + (l.bullets || []).map(x => '<li>' + md(x) + '</li>').join('') + '</ul>' +
            ((l.tickets && l.tickets.length)
              ? '<div class="cram-links" style="margin-top:12px">' + l.tickets.map(id => '<a class="btn xs soft" href="#/tickets/' + id + '">Билет ' + id + '</a>').join('') + '</div>'
              : '') +
          '</div>' +
        '</details>'
      ).join('') + '</div>';
  }

  /* ==================== ПОИСК ==================== */
  let searchIndex = null;
  let searchQuery = '';

  function buildSearchIndex() {
    const items = [];
    TICKETS.forEach(t => {
      items.push({
        type: 'ticket', badge: 'Б', typeLabel: 'Билет',
        title: 'Билет ' + t.id + '. ' + t.title,
        text: [
          t.theoryQuestion, t.oneLiner, (t.mustKnow || []).join(' '), t.memory,
          (t.tags || []).join(' '), C.blocksText(t.theory), C.blocksText(t.case),
          (t.theorySkeleton || []).join(' '), (t.caseSkeleton || []).join(' '), (t.pitfalls || []).join(' ')
        ].join(' '),
        links: [
          { label: 'Теория', href: '#/tickets/' + t.id },
          { label: 'Кейс', href: '#/tickets/' + t.id + '?tab=case' },
          { label: 'План ответа', href: '#/tickets/' + t.id + '?tab=plan' },
          { label: 'Шпаргалка', href: '#/tickets/' + t.id + '?tab=cram' }
        ]
      });
    });
    (EXTRAS.lectures || []).forEach(l => {
      items.push({
        type: 'lecture', badge: 'Л', typeLabel: 'Лекция',
        title: l.title,
        text: [l.summary, (l.bullets || []).join(' ')].join(' '),
        links: [{ label: 'Открыть лекции', href: '#/lectures' }].concat((l.tickets || []).slice(0, 4).map(id => ({ label: 'Билет ' + id, href: '#/tickets/' + id })))
      });
    });
    FORMULAS.forEach(f => {
      items.push({
        type: 'formula', badge: 'Ф', typeLabel: 'Формула',
        title: f.name + ': ' + f.formula,
        text: [f.name, f.formula, f.desc].join(' '),
        links: [{ label: 'К формулам', href: '#/formulas' }, { label: 'Билет ' + f.ticket, href: '#/tickets/' + f.ticket }]
      });
    });
    CARDS.forEach(c => {
      items.push({
        type: 'card', badge: 'К', typeLabel: 'Карточка',
        title: c.front,
        text: [c.front, c.back].join(' '),
        links: [{ label: 'К карточкам', href: '#/cards' }, { label: 'Билет ' + c.t, href: '#/tickets/' + c.t }]
      });
    });
    return items;
  }

  function searchItems(query) {
    if (!searchIndex) searchIndex = buildSearchIndex();
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const typeOrder = { ticket: 0, formula: 1, card: 2, lecture: 3 };
    const found = [];
    searchIndex.forEach(item => {
      const hay = (item.title + ' ' + item.text).toLowerCase();
      if (!tokens.every(tok => hay.includes(tok))) return;
      const titleHay = item.title.toLowerCase();
      const titleHits = tokens.filter(tok => titleHay.includes(tok)).length;
      const fullTitle = titleHay.includes(q) ? 1 : 0;
      found.push({ item: item, score: fullTitle * 100 + titleHits * 10 - (typeOrder[item.type] || 0) });
    });
    found.sort((a, b) => b.score - a.score);
    return found.slice(0, 40).map(x => x.item);
  }

  function makeSnippet(text, tokens) {
    const clean = stripMd(text);
    const lower = clean.toLowerCase();
    let idx = -1;
    tokens.forEach(tok => {
      const p = lower.indexOf(tok);
      if (p !== -1 && (idx === -1 || p < idx)) idx = p;
    });
    if (idx === -1) idx = 0;
    let start = Math.max(0, idx - 70);
    let end = Math.min(clean.length, start + 240);
    if (end - start < 240) start = Math.max(0, end - 240);
    return (start > 0 ? '…' : '') + clean.slice(start, end) + (end < clean.length ? '…' : '');
  }

  function searchResultsHtml() {
    const q = searchQuery.trim();
    if (q.length < 2) {
      const suggestions = ['ROMI', 'CJM', 'BANT', 'ОРД', 'лид-магнит', 'SERM', 'LTV', 'ROPO', 'УТП', 'Котлер'];
      return '' +
        '<div class="card">' +
          '<div class="eyebrow">Что искать</div>' +
          '<h2 style="font-family:var(--display);font-size:clamp(20px,2.4vw,26px);margin-bottom:8px">Термин, формула, билет или кейс</h2>' +
          '<p class="lead">Поиск идёт по всем 20 билетам, 7 лекциям, формулам и карточкам. Попробуй один из популярных запросов:</p>' +
          '<div class="row" style="margin-top:14px">' + suggestions.map(s =>
            '<button class="chip" type="button" data-action="search-suggest" data-q="' + esc(s) + '">' + esc(s) + '</button>'
          ).join('') + '</div>' +
        '</div>';
    }
    const results = searchItems(q);
    if (!results.length) {
      return '<div class="empty">По запросу «' + esc(q) + '» ничего не нашлось. Попробуй короче: например, «ROMI» или «маркировка».</div>';
    }
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    return '' +
      '<div class="row between" style="margin-bottom:10px"><span class="tag accent">Найдено: ' + results.length + '</span><span class="small muted">по билетам, лекциям, формулам и карточкам</span></div>' +
      '<div class="search-results">' + results.map(item =>
        '<div class="search-result">' +
          '<span class="sn" title="' + esc(item.typeLabel) + '">' + item.badge + '</span>' +
          '<div class="sc">' +
            '<h3>' + highlight(item.title, q) + '</h3>' +
            '<p>' + highlight(makeSnippet(item.text, tokens), q) + '</p>' +
            '<div class="links">' + item.links.map(l => '<a class="btn xs soft" href="' + l.href + '">' + esc(l.label) + '</a>').join('') + '</div>' +
          '</div>' +
        '</div>'
      ).join('') + '</div>';
  }

  function viewSearch() {
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Быстрый доступ к знаниям</div><h1>Поиск</h1>' +
        '<p class="lead">Введи термин, фамилию автора, формулу или фрагмент вопроса — найдём в билетах, лекциях, формулах и карточках.</p></div>' +
      '</div>' +
      '<div class="search-hero"><input class="input" id="searchInput" type="search" placeholder="Например: ROMI, CJM, ОРД, BANT, лид-магнит…" value="' + esc(searchQuery) + '" autocomplete="off" aria-label="Поиск по материалам"></div>' +
      '<div id="searchResults">' + searchResultsHtml() + '</div>';
  }

  function bindSearch() {
    const input = document.getElementById('searchInput');
    if (!input) return;
    input.addEventListener('input', () => {
      searchQuery = input.value;
      const res = document.getElementById('searchResults');
      if (res) res.innerHTML = searchResultsHtml();
    });
  }

  function searchSuggest(q) {
    searchQuery = q;
    const input = document.getElementById('searchInput');
    if (input) { input.value = q; input.focus(); }
    const res = document.getElementById('searchResults');
    if (res) res.innerHTML = searchResultsHtml();
  }

  /* ==================== ПРОГРЕСС ==================== */
  function nextStepText(p) {
    if (p.tickets.read < p.tickets.total) {
      const next = TICKETS.find(t => ticketStatus(t.id) !== 'done');
      return 'Следующий шаг: открой билет ' + (next ? next.id : 1) + ' и отметь теорию и кейс.';
    }
    if (p.cards.mastered < p.cards.total) return 'Следующий шаг: закрепи карточки — осталось ' + (p.cards.total - p.cards.mastered) + '.';
    if (p.quiz.unique < p.quiz.total) return 'Следующий шаг: пройди тест и закрой оставшиеся ' + (p.quiz.total - p.quiz.unique) + ' вопросов.';
    if (p.formulas.solved < p.formulas.total) return 'Следующий шаг: реши задачи на оставшиеся формулы (' + (p.formulas.total - p.formulas.solved) + ').';
    if (p.exam.count < 3) return 'Следующий шаг: пройди ещё ' + (3 - p.exam.count) + ' mock-экзамен(а) для уверенности.';
    return 'Ты готов к экзамену. Перед сном пролистай шпаргалки и выспись.';
  }

  function breakdownRow(label, detail, score, max) {
    const pct = max ? Math.round(score / max * 100) : 0;
    return '<div class="breakdown-row">' +
      '<div><strong>' + esc(label) + '</strong><div class="small muted" style="font-weight:500;line-height:1.3;margin-top:2px">' + esc(detail) + '</div></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<b>' + Math.round(score) + '/' + max + '</b>' +
    '</div>';
  }

  function viewProgress() {
    const p = getProgress();
    const mini = TICKETS.map(t => {
      const st = ticketStatus(t.id);
      const lucky = t.id === 13 && st === 'new' ? ' lucky' : '';
      return '<a class="mini-ticket ' + st + lucky + '" href="#/tickets/' + t.id + '" title="' + esc(t.menuTitle) + '">' + t.id + '</a>';
    }).join('');
    const history = state.exam.history || [];
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Диагностика подготовки</div><h1>Прогресс</h1>' +
        '<p class="lead">Готовность складывается из пяти составляющих. Она не заменяет реальные знания, но помогает понять, куда вложить оставшееся время.</p></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="ready-hero">' +
          '<div class="ready-big">' + p.total + '<small>%</small></div>' +
          '<div>' +
            '<h2 style="font-family:var(--display);font-size:clamp(19px,2.2vw,25px);margin-bottom:6px">' + esc(C.progressHint(p.total)) + '</h2>' +
            '<p class="lead" style="margin-bottom:10px">' + esc(nextStepText(p)) + '</p>' +
            '<div class="bar"><i style="width:' + p.total + '%"></i></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="progress-grid">' +
        '<div class="card">' +
          '<h2 style="font-family:var(--display);font-size:20px;margin-bottom:14px">Из чего складывается готовность</h2>' +
          '<div class="breakdown">' +
            breakdownRow('Билеты и кейсы', p.tickets.read + ' из ' + p.tickets.total + ' билетов полностью · теорий: ' + p.tickets.theory + ', кейсов: ' + p.tickets.case, p.tickets.score, p.tickets.max) +
            breakdownRow('Карточки', p.cards.mastered + ' закреплено · ' + p.cards.learning + ' в обучении · ' + p.cards.due + ' к повторению', p.cards.score, p.cards.max) +
            breakdownRow('Тест', p.quiz.unique + ' из ' + p.quiz.total + ' вопросов верно хотя бы раз · точность ' + Math.round(p.quiz.accuracy * 100) + '%', p.quiz.score, p.quiz.max) +
            breakdownRow('Формулы', p.formulas.solved + ' из ' + p.formulas.total + ' формул решено верно', p.formulas.score, p.formulas.max) +
            breakdownRow('Mock-экзамен', p.exam.count + ' ' + plural(p.exam.count, 'попытка', 'попытки', 'попыток') + ' · средний балл ' + fmtNum(p.exam.avg, 1), p.exam.score, p.exam.max) +
          '</div>' +
          '<p class="small muted" style="margin-top:14px">Веса: билеты — 40%, карточки — 20%, тест — 15%, формулы — 15%, mock-экзамен — 10%.</p>' +
        '</div>' +
        '<div class="card">' +
          '<h2 style="font-family:var(--display);font-size:20px;margin-bottom:4px">Карта билетов</h2>' +
          '<p class="small muted" style="margin-bottom:0">Зелёный — изучен, синий — начат, лаймовый — счастливый билет 13.</p>' +
          '<div class="mini-ticket-grid">' + mini + '</div>' +
          '<div class="legend"><span><i></i>не изучен</span><span><i class="p"></i>в процессе</span><span><i class="d"></i>изучен</span></div>' +
          '<div class="hr"></div>' +
          '<div class="kpi-list">' +
            '<div class="kpi-item"><span>Билетов изучено полностью</span><b>' + p.tickets.read + ' / ' + p.tickets.total + '</b></div>' +
            '<div class="kpi-item"><span>Карточек закреплено</span><b>' + p.cards.mastered + ' / ' + p.cards.total + '</b></div>' +
            '<div class="kpi-item"><span>Вопросов теста верно хотя бы раз</span><b>' + p.quiz.unique + ' / ' + p.quiz.total + '</b></div>' +
            '<div class="kpi-item"><span>Формул освоено</span><b>' + p.formulas.solved + ' / ' + p.formulas.total + '</b></div>' +
            '<div class="kpi-item"><span>Mock-экзаменов пройдено</span><b>' + history.length + '</b></div>' +
            '<div class="kpi-item"><span>Средний балл mock-экзамена</span><b>' + (history.length ? fmtNum(p.exam.avg, 1) + ' / 5' : '—') + '</b></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card tight" style="margin-top:16px">' +
        '<div class="row between">' +
          '<div><strong>Сбросить прогресс</strong><div class="small muted">Пригодится, если хочешь пройти весь курс заново с чистого листа.</div></div>' +
          '<button class="btn danger sm" type="button" data-action="reset-progress">Сбросить всё</button>' +
        '</div>' +
      '</div>';
  }

  function resetProgress() {
    if (!window.confirm('Точно сбросить весь прогресс? Отметки билетов, карточки, тест, формулы, план и история экзаменов будут удалены.')) return;
    C.resetState();
    C.applyTheme();
    toast('Прогресс сброшен — начинаем заново');
    if (C.rerender) C.rerender();
  }

  Object.assign(C, {
    viewPlan, togglePlan, viewLectures, viewSearch, bindSearch, searchSuggest,
    viewProgress, resetProgress
  });
})();
