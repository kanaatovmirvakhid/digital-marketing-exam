/* Практика: mock-экзамен и тренажёр формул. */
(function () {
  'use strict';
  const C = window.CIFRA;
  const { TICKETS, FORMULAS, state, esc, md, fmtNum, fmtDate, ticketById, moduleName, save, toast, getProgress } = C;

  /* ==================== MOCK-ЭКЗАМЕН ==================== */
  let examSession = {
    active: false, ticketId: null, timeLeft: 0, timerId: null,
    revealed: false, finished: false, score: null, lucky: false,
    startedAt: 0, notes: '', historyId: null
  };

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function clearExamTimer() {
    if (examSession.timerId) {
      clearInterval(examSession.timerId);
      examSession.timerId = null;
    }
  }

  function updateExamTimerDom() {
    const el = document.getElementById('examTimer');
    if (!el) return;
    el.textContent = '⏱ ' + fmtTime(examSession.timeLeft);
    el.classList.toggle('warn', examSession.timeLeft <= 300);
  }

  function startExamTimer() {
    clearExamTimer();
    examSession.timerId = setInterval(() => {
      if (!examSession.active || examSession.revealed || examSession.finished) {
        clearExamTimer();
        return;
      }
      examSession.timeLeft--;
      if (examSession.timeLeft <= 0) {
        examSession.timeLeft = 0;
        examSession.revealed = true;
        clearExamTimer();
        renderExamRoot();
        toast('Время вышло — смотри эталон и оцени себя.');
        return;
      }
      updateExamTimerDom();
    }, 1000);
  }

  function viewExam() {
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Проверка перед настоящим экзаменом</div><h1>Mock-экзамен</h1>' +
        '<p class="lead">Случайный билет, 20 минут на план ответа, затем эталон и самооценка. Так ты тренируешь не только знание, но и структуру ответа.</p></div>' +
      '</div>' +
      '<div id="examRoot">' + examHtml() + '</div>';
  }

  function examHtml() {
    if (!examSession.active) return examStartHtml();
    if (examSession.lucky) return examLuckyHtml();
    return examPaperHtml();
  }

  function examHistoryHtml() {
    const history = (state.exam.history || []).slice().sort((a, b) => (b.date || 0) - (a.date || 0));
    if (!history.length) {
      return '<div class="exam-history"><div class="section-head"><h2>История попыток</h2></div><div class="empty">Пока нет завершённых mock-экзаменов. Вытяни первый билет — даже 3 балла лучше, чем не попробовать.</div></div>';
    }
    return '<div class="exam-history"><div class="section-head"><h2>История попыток</h2><span class="tag">' + history.length + ' ' + C.plural(history.length, 'попытка', 'попытки', 'попыток') + '</span></div>' +
      '<div class="stack" style="gap:8px">' + history.slice(0, 8).map(h => {
        const t = ticketById(h.ticket);
        return '<div class="history-row">' +
          '<span class="tag">' + esc(fmtDate(h.date)) + '</span>' +
          '<span><strong>Билет ' + h.ticket + '</strong>' + (t ? ' · ' + esc(t.menuTitle) : '') + (h.lucky ? ' · счастливый' : '') + '</span>' +
          '<span class="hs">' + h.score + ' / 5</span>' +
        '</div>';
      }).join('') + '</div></div>';
  }

  function examStartHtml() {
    const history = state.exam.history || [];
    const avg = history.length ? history.reduce((s, h) => s + (Number(h.score) || 0), 0) / history.length : 0;
    const best = history.length ? Math.max.apply(null, history.map(h => Number(h.score) || 0)) : 0;
    return '' +
      '<div class="exam-shell">' +
        '<div class="card">' +
          '<div class="eyebrow">20 билетов · 20 минут</div>' +
          '<h2 style="font-family:var(--display);font-size:clamp(23px,3vw,34px);font-weight:800;letter-spacing:-.03em;margin-bottom:10px">Вытяни билет и ответь по структуре</h2>' +
          '<p class="lead" style="max-width:720px">Не подглядывай в теорию сразу. Сначала вспомни определение, 4–6 тезисов и разбор кейса, запиши план в черновик — и только потом сверься с эталоном.</p>' +
          '<div class="grid cols-3" style="margin:18px 0">' +
            '<div class="shelf"><h3><span>1</span>Вытяни билет</h3><p class="small muted" style="margin:0">Случайный билет из 20. Билет 13 — счастливый: автоматическая пятёрка.</p></div>' +
            '<div class="shelf"><h3><span>2</span>20 минут</h3><p class="small muted" style="margin:0">Пиши план ответа: теория + 3 задачи кейса. Таймер идёт, пока ты не откроешь эталон.</p></div>' +
            '<div class="shelf"><h3><span>3</span>Сверь и оцени</h3><p class="small muted" style="margin:0">Сравни с эталоном, поставь себе 2–5 баллов. Оценка попадёт в историю и прогресс.</p></div>' +
          '</div>' +
          '<div class="row">' +
            '<button class="btn primary" type="button" data-action="exam-draw">Вытянуть случайный билет →</button>' +
            '<span class="tag">' + (history.length ? 'Попыток: ' + history.length + ' · средний балл ' + fmtNum(avg, 1) + ' · лучший ' + best : 'Попыток пока нет') + '</span>' +
          '</div>' +
        '</div>' +
        examHistoryHtml() +
      '</div>';
  }

  function examLuckyHtml() {
    return '' +
      '<div class="exam-shell">' +
        '<div class="exam-paper lucky-box">' +
          '<div class="eyebrow" style="justify-content:center">Счастливый билет</div>' +
          '<div class="big">5</div>' +
          '<h2>Билет 13 — счастливый!</h2>' +
          '<p class="lead" style="max-width:560px;margin:0 auto 6px">Автоматическая пятёрка. Но если преподаватель задаст устный вопрос, пригодятся базовые понятия курса: ИМК, эволюция Котлера, ёмкость рынка, воронка и CJM.</p>' +
          '<div class="result-actions">' +
            '<a class="btn primary" href="#/tickets/13?tab=cram">Повторить шпаргалку 13</a>' +
            '<button class="btn soft" type="button" data-action="exam-draw">Вытянуть ещё билет</button>' +
            '<button class="btn ghost" type="button" data-action="exam-exit">К экзамену</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function examPaperHtml() {
    const t = ticketById(examSession.ticketId);
    if (!t) return examStartHtml();
    const timerCls = examSession.timeLeft <= 300 ? ' warn' : '';
    return '' +
      '<div class="exam-shell">' +
        '<div class="exam-paper">' +
          '<div class="exam-meta">' +
            '<div class="ticket-kicker" style="margin:0"><span class="no">Билет ' + t.id + '</span><span class="tag">' + esc(moduleName(t.module)) + '</span></div>' +
            (examSession.revealed
              ? '<span class="tag green">Эталон открыт</span>'
              : '<div class="timer' + timerCls + '" id="examTimer">⏱ ' + fmtTime(examSession.timeLeft) + '</div>') +
          '</div>' +
          '<h2>' + esc(t.title) + '</h2>' +
          '<div class="exam-section-label">Вопрос по теории</div>' +
          '<div class="question-box" style="margin-bottom:14px">' + esc(t.theoryQuestion) + '</div>' +
          '<div class="exam-section-label">Кейс: ' + esc(t.caseTitle) + '</div>' +
          '<p class="rich" style="margin-bottom:8px">' + esc(t.caseIntro) + '</p>' +
          '<ul class="exam-tasks">' + (t.caseTasks || []).map((task, i) =>
            '<li><b>' + (i + 1) + '</b><span>' + esc(task) + '</span></li>'
          ).join('') + '</ul>' +
          '<div class="exam-section-label">Твой план ответа (черновик)</div>' +
          '<textarea class="notes-area" id="examNotes" placeholder="Определение → 4–6 тезисов → структура кейса по задачам → KPI и вывод…">' + esc(examSession.notes || '') + '</textarea>' +
          '<div class="exam-actions">' +
            (!examSession.revealed
              ? '<button class="btn primary" type="button" data-action="exam-reveal">Показать эталон и остановить таймер</button>'
              : '') +
            '<button class="btn ghost" type="button" data-action="exam-exit">Прервать</button>' +
          '</div>' +
          (examSession.revealed ? examReferenceHtml(t) : '') +
        '</div>' +
      '</div>';
  }

  function examReferenceHtml(t) {
    return '' +
      '<div class="exam-result-box">' +
        '<div class="callout tip" style="margin-bottom:12px"><div class="callout-title">◆ Эталон · суть</div><div>' + md(t.oneLiner) + '</div></div>' +
        '<div class="plan-grid">' +
          '<div class="shelf"><h3><span>Т</span>План: теория</h3><ol>' + (t.theorySkeleton || []).map(x => '<li>' + md(x) + '</li>').join('') + '</ol></div>' +
          '<div class="shelf"><h3><span>К</span>План: кейс</h3><ol>' + (t.caseSkeleton || []).map(x => '<li>' + md(x) + '</li>').join('') + '</ol></div>' +
        '</div>' +
        '<div class="memory-box" style="margin-top:12px"><small>Фраза-якорь</small>' + md(t.memory) + '</div>' +
        '<div class="row" style="margin-top:12px">' +
          '<a class="btn sm soft" href="#/tickets/' + t.id + '">Открыть билет целиком</a>' +
          '<a class="btn sm ghost" href="#/tickets/' + t.id + '?tab=case">Разбор кейса</a>' +
          '<a class="btn sm ghost" href="#/tickets/' + t.id + '?tab=cram">Шпаргалка</a>' +
        '</div>' +
        '<div class="exam-section-label">Оцени себя по 5-балльной шкале</div>' +
        '<div class="score-row">' + [2, 3, 4, 5].map(n =>
          '<button class="score-btn' + (examSession.score === n ? ' active' : '') + '" type="button" data-action="exam-score" data-score="' + n + '">' + n + '</button>'
        ).join('') + '</div>' +
        '<p class="small muted" style="margin:0">2 — не ответил; 3 — знаю основу, но плаваю в деталях; 4 — уверенный ответ с мелкими пробелами; 5 — полный ответ по плану.</p>' +
        (examSession.finished
          ? '<div class="result-actions" style="justify-content:flex-start;margin-top:14px">' +
              '<button class="btn primary" type="button" data-action="exam-draw">Вытянуть новый билет →</button>' +
              '<button class="btn ghost" type="button" data-action="exam-exit">К экзамену</button>' +
            '</div>'
          : '') +
      '</div>';
  }

  function renderExamRoot() {
    const root = document.getElementById('examRoot');
    if (root) root.innerHTML = examHtml();
    bindExamNotes();
    C.syncChrome();
  }

  function bindExamNotes() {
    const ta = document.getElementById('examNotes');
    if (!ta) return;
    ta.addEventListener('input', () => { examSession.notes = ta.value; });
  }

  function drawExam() {
    clearExamTimer();
    let pool = TICKETS.slice();
    if (examSession.ticketId && pool.length > 1) pool = pool.filter(t => t.id !== examSession.ticketId);
    const t = pool[Math.floor(Math.random() * pool.length)];
    if (!t) return;
    if (t.id === 13) {
      const entry = { id: Date.now(), ticket: 13, score: 5, date: Date.now(), lucky: true };
      state.exam.history.push(entry);
      save();
      examSession = {
        active: true, ticketId: 13, timeLeft: 0, timerId: null,
        revealed: true, finished: true, score: 5, lucky: true,
        startedAt: Date.now(), notes: '', historyId: entry.id
      };
      renderExamRoot();
      toast('Счастливый билет! 5 автоматом 🎉');
      return;
    }
    examSession = {
      active: true, ticketId: t.id, timeLeft: 20 * 60, timerId: null,
      revealed: false, finished: false, score: null, lucky: false,
      startedAt: Date.now(), notes: '', historyId: null
    };
    renderExamRoot();
    startExamTimer();
  }

  function revealExam() {
    if (!examSession.active || examSession.revealed) return;
    examSession.revealed = true;
    clearExamTimer();
    renderExamRoot();
  }

  function scoreExam(score) {
    if (!examSession.active || !examSession.revealed) return;
    const n = Number(score);
    if (!(n >= 2 && n <= 5)) return;
    examSession.score = n;
    examSession.finished = true;
    const history = state.exam.history;
    if (examSession.historyId) {
      const entry = history.find(h => h.id === examSession.historyId);
      if (entry) { entry.score = n; entry.date = Date.now(); }
    } else {
      const entry = { id: Date.now(), ticket: examSession.ticketId, score: n, date: Date.now(), lucky: false };
      history.push(entry);
      examSession.historyId = entry.id;
    }
    save();
    renderExamRoot();
    toast('Оценка ' + n + ' / 5 сохранена');
  }

  function exitExam() {
    clearExamTimer();
    examSession.active = false;
    examSession.timerId = null;
    renderExamRoot();
  }

  function cleanupExam() {
    clearExamTimer();
  }

  /* ==================== ФОРМУЛЫ ==================== */
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  const DRILLS = {
    ctr: () => {
      const pct = pick([2, 3, 4, 5, 6, 8]);
      const impressions = randInt(20, 120) * 1000;
      const clicks = impressions * pct / 100;
      return {
        formulaId: 'ctr',
        text: 'Объявление показали ' + fmtNum(impressions) + ' раз, по нему кликнули ' + fmtNum(clicks) + ' раз. Посчитай CTR (в %).',
        answer: pct, unit: '%',
        explanation: 'CTR = клики / показы × 100% = ' + fmtNum(clicks) + ' / ' + fmtNum(impressions) + ' × 100% = ' + pct + '%.'
      };
    },
    cpc: () => {
      const cpc = randInt(8, 90);
      const clicks = randInt(2, 30) * 100;
      const spend = cpc * clicks;
      return {
        formulaId: 'cpc',
        text: 'На контекстную рекламу потратили ' + fmtNum(spend) + ' ₽ и получили ' + fmtNum(clicks) + ' кликов. Найди CPC.',
        answer: cpc, unit: '₽',
        explanation: 'CPC = затраты / клики = ' + fmtNum(spend) + ' / ' + fmtNum(clicks) + ' = ' + fmtNum(cpc) + ' ₽.'
      };
    },
    cpm: () => {
      const cpm = randInt(80, 700);
      const impressions = randInt(20, 150) * 1000;
      const spend = cpm * impressions / 1000;
      return {
        formulaId: 'cpm',
        text: 'Медийная кампания стоила ' + fmtNum(spend) + ' ₽ и набрала ' + fmtNum(impressions) + ' показов. Посчитай CPM.',
        answer: cpm, unit: '₽',
        explanation: 'CPM = затраты / показы × 1000 = ' + fmtNum(spend) + ' / ' + fmtNum(impressions) + ' × 1000 = ' + fmtNum(cpm) + ' ₽.'
      };
    },
    cpl: () => {
      const cpl = randInt(150, 2500);
      const leads = randInt(10, 80);
      const spend = cpl * leads;
      return {
        formulaId: 'cpl',
        text: 'Лид-форма принесла ' + leads + ' заявок, а рекламный бюджет составил ' + fmtNum(spend) + ' ₽. Найди CPL.',
        answer: cpl, unit: '₽',
        explanation: 'CPL = затраты / лиды = ' + fmtNum(spend) + ' / ' + leads + ' = ' + fmtNum(cpl) + ' ₽.'
      };
    },
    cpa: () => {
      const cpa = randInt(300, 4000);
      const actions = randInt(10, 90);
      const spend = cpa * actions;
      return {
        formulaId: 'cpa',
        text: 'Кампания принесла ' + actions + ' целевых действий при расходах ' + fmtNum(spend) + ' ₽. Посчитай CPA.',
        answer: cpa, unit: '₽',
        explanation: 'CPA = затраты / целевые действия = ' + fmtNum(spend) + ' / ' + actions + ' = ' + fmtNum(cpa) + ' ₽.'
      };
    },
    cpo: () => {
      const cpo = randInt(800, 8000);
      const orders = randInt(5, 50);
      const spend = cpo * orders;
      return {
        formulaId: 'cpo',
        text: 'Интернет-магазин получил ' + orders + ' оплаченных заказов, потратив на рекламу ' + fmtNum(spend) + ' ₽. Найди CPO.',
        answer: cpo, unit: '₽',
        explanation: 'CPO = затраты / заказы = ' + fmtNum(spend) + ' / ' + orders + ' = ' + fmtNum(cpo) + ' ₽.'
      };
    },
    cr: () => {
      const pct = pick([2, 3, 4, 5, 6, 8, 10, 12, 15]);
      const visits = randInt(10, 80) * 1000;
      const actions = visits * pct / 100;
      return {
        formulaId: 'cr',
        text: 'На лендинг зашли ' + fmtNum(visits) + ' человек, из них ' + fmtNum(actions) + ' оставили заявку. Посчитай конверсию CR (в %).',
        answer: pct, unit: '%',
        explanation: 'CR = целевые действия / визиты × 100% = ' + fmtNum(actions) + ' / ' + fmtNum(visits) + ' × 100% = ' + pct + '%.'
      };
    },
    cac: () => {
      const cac = randInt(1000, 12000);
      const clients = randInt(5, 60);
      const spend = cac * clients;
      return {
        formulaId: 'cac',
        text: 'Маркетинг за месяц стоил ' + fmtNum(spend) + ' ₽ и привлёк ' + clients + ' новых клиентов. Найди CAC.',
        answer: cac, unit: '₽',
        explanation: 'CAC = затраты на привлечение / новые клиенты = ' + fmtNum(spend) + ' / ' + clients + ' = ' + fmtNum(cac) + ' ₽.'
      };
    },
    drr: () => {
      const revenue = randInt(20, 200) * 10000;
      const pct = pick([5, 8, 10, 12, 15, 18, 20, 25, 30, 35]);
      const spend = revenue * pct / 100;
      return {
        formulaId: 'drr',
        text: 'Рекламные расходы составили ' + fmtNum(spend) + ' ₽, а выручка от рекламы — ' + fmtNum(revenue) + ' ₽. Посчитай ДРР (в %).',
        answer: pct, unit: '%',
        explanation: 'ДРР = рекламные расходы / выручка × 100% = ' + fmtNum(spend) + ' / ' + fmtNum(revenue) + ' × 100% = ' + pct + '%.'
      };
    },
    romi: () => {
      const spend = randInt(4, 40) * 5000;
      const romi = pick([20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300]);
      const revenue = spend * (1 + romi / 100);
      return {
        formulaId: 'romi',
        text: 'Маркетинговые расходы — ' + fmtNum(spend) + ' ₽, выручка от маркетинга — ' + fmtNum(revenue) + ' ₽. Посчитай ROMI (в %).',
        answer: romi, unit: '%',
        explanation: 'ROMI = (выручка − расходы) / расходы × 100% = (' + fmtNum(revenue) + ' − ' + fmtNum(spend) + ') / ' + fmtNum(spend) + ' × 100% = ' + romi + '%.'
      };
    },
    roas: () => {
      const spend = randInt(4, 40) * 5000;
      const roas = pick([1.5, 2, 2.5, 3, 3.5, 4, 5]);
      const revenue = spend * roas;
      return {
        formulaId: 'roas',
        text: 'Рекламный бюджет — ' + fmtNum(spend) + ' ₽, выручка — ' + fmtNum(revenue) + ' ₽. Посчитай ROAS (коэффициент, не процент).',
        answer: roas, unit: '×',
        explanation: 'ROAS = выручка / расходы = ' + fmtNum(revenue) + ' / ' + fmtNum(spend) + ' = ' + fmtNum(roas, 2) + '×.'
      };
    },
    aov: () => {
      const orders = randInt(30, 300);
      const aov = randInt(5, 50) * 100;
      const revenue = orders * aov;
      return {
        formulaId: 'aov',
        text: 'Магазин выполнил ' + orders + ' ' + C.plural(orders, 'заказ', 'заказа', 'заказов') + ' на сумму ' + fmtNum(revenue) + ' ₽. Найди средний чек AOV.',
        answer: aov, unit: '₽',
        explanation: 'AOV = выручка / количество заказов = ' + fmtNum(revenue) + ' / ' + orders + ' = ' + fmtNum(aov) + ' ₽.'
      };
    },
    revenue: () => {
      const leads = pick([200, 300, 400, 500, 600, 800, 1000]);
      const cr = pick([5, 10, 15, 20]);
      const aov = pick([1000, 1500, 2000, 2500, 3000, 4000, 5000]);
      const rpr = pick([1, 1.5, 2]);
      const answer = leads * cr / 100 * aov * rpr;
      return {
        formulaId: 'revenue',
        text: 'Воронка принесла ' + fmtNum(leads) + ' лидов, конверсия в покупку — ' + cr + '%, средний чек — ' + fmtNum(aov) + ' ₽, коэффициент повторных покупок — ' + fmtNum(rpr, 2) + '. Посчитай выручку по формуле клиента.',
        answer: answer, unit: '₽',
        explanation: 'Выручка = лиды × CR × AOV × RPR = ' + fmtNum(leads) + ' × ' + (cr / 100) + ' × ' + fmtNum(aov) + ' × ' + fmtNum(rpr, 2) + ' = ' + fmtNum(answer) + ' ₽.'
      };
    },
    profit: () => {
      const revenue = randInt(80, 300) * 10000;
      const margin = pick([25, 30, 35, 40, 50]);
      const gross = revenue * margin / 100;
      const maxCosts = Math.max(10, Math.floor(gross / 10000) - 5);
      const costs = randInt(10, maxCosts) * 10000;
      const answer = gross - costs;
      return {
        formulaId: 'profit',
        text: 'Выручка — ' + fmtNum(revenue) + ' ₽, маржинальность — ' + margin + '%, маркетинговые и операционные затраты — ' + fmtNum(costs) + ' ₽. Посчитай прибыль.',
        answer: answer, unit: '₽',
        explanation: 'Прибыль = выручка × маржинальность − затраты = ' + fmtNum(revenue) + ' × ' + margin + '% − ' + fmtNum(costs) + ' = ' + fmtNum(answer) + ' ₽.'
      };
    },
    repeat: () => {
      const total = randInt(20, 200) * 20;
      const pct = pick([10, 15, 20, 25, 30, 35, 40, 45, 50, 60]);
      const repeat = total * pct / 100;
      return {
        formulaId: 'repeat',
        text: 'Из ' + fmtNum(total) + ' покупателей ' + fmtNum(repeat) + ' совершили повторную покупку. Посчитай долю повторных покупок RPR (в %).',
        answer: pct, unit: '%',
        explanation: 'RPR = повторные покупки / все покупатели × 100% = ' + fmtNum(repeat) + ' / ' + fmtNum(total) + ' × 100% = ' + pct + '%.'
      };
    },
    ltv: () => {
      const aov = randInt(5, 50) * 100;
      const freq = randInt(2, 12);
      const lifetime = randInt(1, 5);
      const margin = pick([20, 25, 30, 35, 40, 50]);
      const answer = aov * freq * lifetime * margin / 100;
      return {
        formulaId: 'ltv',
        text: 'Средний чек — ' + fmtNum(aov) + ' ₽, клиент покупает ' + freq + ' ' + C.plural(freq, 'раз', 'раза', 'раз') + ' в год в течение ' + lifetime + ' ' + C.plural(lifetime, 'года', 'лет', 'лет') + ', маржинальность — ' + margin + '%. Посчитай LTV.',
        answer: answer, unit: '₽',
        explanation: 'LTV = AOV × частота × срок жизни × маржинальность = ' + fmtNum(aov) + ' × ' + freq + ' × ' + lifetime + ' × ' + margin + '% = ' + fmtNum(answer) + ' ₽.'
      };
    },
    er: () => {
      const reach = randInt(10, 100) * 1000;
      const er = pick([2, 3, 4, 5, 6, 8, 10, 12, 15]);
      const actions = reach * er / 100;
      return {
        formulaId: 'er',
        text: 'Пост увидели ' + fmtNum(reach) + ' человек, суммарно реакции, комментарии, репосты и сохранения составили ' + fmtNum(actions) + '. Посчитай ERR (вовлечённость по охвату, в %).',
        answer: er, unit: '%',
        explanation: 'ERR = действия / охват × 100% = ' + fmtNum(actions) + ' / ' + fmtNum(reach) + ' × 100% = ' + er + '%.'
      };
    }
  };

  let currentDrill = null;

  function generateDrill(formulaId) {
    const ids = Object.keys(DRILLS);
    let id = formulaId && DRILLS[formulaId] ? formulaId : pick(ids);
    if (!formulaId && currentDrill && ids.length > 1) {
      let guard = 0;
      while (id === currentDrill.formulaId && guard < 8) { id = pick(ids); guard++; }
    }
    const d = DRILLS[id]();
    const f = FORMULAS.find(x => x.id === id) || { id: id, name: id, formula: '', desc: '', ticket: '' };
    currentDrill = Object.assign({}, d, {
      formula: f, answered: false, correct: null, userAnswer: ''
    });
  }

  function parseAnswer(raw) {
    const s = String(raw == null ? '' : raw).trim()
      .replace(/\s+/g, '').replace(/,/g, '.').replace(/%/g, '').replace(/₽/g, '')
      .replace(/руб\.?/gi, '').replace(/раз/gi, '').replace(/[хx×]/gi, '');
    if (!s) return NaN;
    if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
    return Number(s);
  }

  function drillFeedbackHtml() {
    const d = currentDrill;
    if (!d) return '';
    const f = d.formula;
    if (!d.answered) {
      return 'Введи число и нажми «Проверить». Можно использовать запятую или точку. Формула: <code>' + esc(f.formula) + '</code>';
    }
    const ans = fmtNum(d.answer, Math.abs(d.answer % 1) > 0.0001 ? 2 : 0) + (d.unit === '%' ? '%' : d.unit === '₽' ? ' ₽' : d.unit === '×' ? '×' : '');
    if (d.correct) {
      return '<strong>Верно!</strong> ' + esc(d.explanation) + ' <code>' + esc(f.formula) + '</code>';
    }
    return '<strong>Неверно.</strong> Правильный ответ: <strong>' + esc(ans) + '</strong>. ' + esc(d.explanation) + ' <code>' + esc(f.formula) + '</code>';
  }

  function drillHtml() {
    if (!currentDrill) generateDrill();
    const d = currentDrill;
    const f = d.formula;
    const p = getProgress();
    const acc = state.formulas.attempts ? Math.round(state.formulas.correct / state.formulas.attempts * 100) : 0;
    return '' +
      '<div class="drill-card" id="drillCard">' +
        '<div class="eyebrow">Тренажёр формул</div>' +
        '<h2>' + esc(f.name) + '</h2>' +
        '<div class="drill-q">' + esc(d.text) + '</div>' +
        '<div class="drill-form">' +
          '<input class="drill-input" id="drillInput" type="text" inputmode="decimal" placeholder="Ответ' + (d.unit === '%' ? ' в %' : d.unit === '₽' ? ' в ₽' : '') + '" value="' + esc(d.userAnswer || '') + '"' + (d.answered ? ' disabled' : '') + ' autocomplete="off" aria-label="Ответ">' +
          (d.answered
            ? '<button class="btn lime" type="button" data-action="drill-next">Следующая задача →</button>'
            : '<button class="btn lime" type="button" data-action="drill-check">Проверить</button>') +
          '<button class="btn ghost" type="button" style="color:#f8f5ee;border-color:rgba(255,255,255,.25)" data-action="drill-next">Другая формула</button>' +
        '</div>' +
        '<div class="drill-feedback' + (d.answered ? (d.correct ? ' ok' : ' bad') : '') + '" id="drillFeedback">' + drillFeedbackHtml() + '</div>' +
        '<div class="drill-stats">' +
          '<span>Освоено формул: <b>' + p.formulas.solved + ' / ' + p.formulas.total + '</b></span>' +
          '<span>Серия: <b>' + state.formulas.streak + '</b></span>' +
          '<span>Лучшая серия: <b>' + state.formulas.bestStreak + '</b></span>' +
          '<span>Точность: <b>' + acc + '%</b></span>' +
        '</div>' +
      '</div>';
  }

  function formulaGridHtml() {
    return '' +
      '<div class="section-head"><h2>Все формулы</h2><span class="tag">' + FORMULAS.length + ' метрик</span></div>' +
      '<div class="formula-grid">' + FORMULAS.map(f =>
        '<div class="formula-card">' +
          '<div class="fn"><span>' + esc(f.name) + '</span><button class="btn xs soft" type="button" data-action="drill-formula" data-id="' + esc(f.id) + '">Тренировать</button></div>' +
          '<div class="formula-code">' + esc(f.formula) + '</div>' +
          '<p>' + esc(f.desc) + '</p>' +
          '<span class="tag" style="align-self:flex-start">Билет ' + f.ticket + '</span>' +
        '</div>'
      ).join('') + '</div>';
  }

  function viewFormulas() {
    if (!currentDrill) generateDrill();
    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Метрики и расчёты</div><h1>Формулы</h1>' +
        '<p class="lead">Сначала потренируйся на числах, затем проверь себя по справочнику. На экзамене формулы нужно не только знать, но и уметь считать.</p></div>' +
      '</div>' +
      '<div id="formulasRoot">' + drillHtml() + formulaGridHtml() + '</div>';
  }

  function renderFormulasRoot() {
    const root = document.getElementById('formulasRoot');
    if (root) root.innerHTML = drillHtml() + formulaGridHtml();
    bindFormulaInput();
    C.syncChrome();
  }

  function bindFormulaInput() {
    const input = document.getElementById('drillInput');
    if (!input) return;
    input.addEventListener('input', () => { if (currentDrill) currentDrill.userAnswer = input.value; });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (currentDrill && currentDrill.answered) nextDrill(); else checkDrill();
      }
    });
  }

  function checkDrill() {
    if (!currentDrill || currentDrill.answered) return;
    const input = document.getElementById('drillInput');
    const raw = input ? input.value : currentDrill.userAnswer;
    currentDrill.userAnswer = raw;
    const val = parseAnswer(raw);
    if (!isFinite(val)) {
      toast('Введи число — например, 25 или 12,5');
      if (input) input.focus();
      return;
    }
    const answer = currentDrill.answer;
    const tol = Math.max(0.011, Math.abs(answer) * 0.005);
    const correct = Math.abs(val - answer) <= tol;
    state.formulas.attempts++;
    if (correct) {
      state.formulas.correct++;
      state.formulas.streak++;
      if (state.formulas.streak > state.formulas.bestStreak) state.formulas.bestStreak = state.formulas.streak;
      state.formulas.solved[currentDrill.formulaId] = true;
    } else {
      state.formulas.streak = 0;
    }
    currentDrill.correct = correct;
    currentDrill.answered = true;
    save();
    renderFormulasRoot();
    toast(correct ? 'Верно! Формула засчитана ✓' : 'Пока неверно — смотри разбор');
  }

  function nextDrill() {
    generateDrill();
    renderFormulasRoot();
    const input = document.getElementById('drillInput');
    if (input) { input.focus(); input.select(); }
  }

  function drillFormula(id) {
    if (!DRILLS[id]) return;
    generateDrill(id);
    renderFormulasRoot();
    const card = document.getElementById('drillCard');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const input = document.getElementById('drillInput');
    if (input) setTimeout(() => input.focus(), 250);
  }

  function resumeExamTimer() {
    if (examSession.active && !examSession.revealed && !examSession.finished) startExamTimer();
  }

  Object.assign(C, {
    viewExam, bindExamNotes, drawExam, revealExam, scoreExam, exitExam, cleanupExam, resumeExamTimer,
    viewFormulas, bindFormulaInput, checkDrill, nextDrill, drillFormula
  });
})();
