/* Точка входа: роутер, отрисовка, события. */
(function () {
  'use strict';
  const C = window.CIFRA;
  const view = document.getElementById('view');
  let cleanupFns = [];

  function parseHash() {
    const raw = String(location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('?');
    const segs = parts[0].split('/').filter(Boolean);
    const name = segs[0] || 'home';
    const param = segs[1] || null;
    const query = new URLSearchParams(parts[1] || '');
    return { name: name, param: param, query: query };
  }

  const ROUTES = {
    home: () => C.viewHome(),
    tickets: r => C.viewTickets(r.param),
    cram: () => C.viewCram(),
    cards: () => C.viewCards(),
    quiz: () => C.viewQuiz(),
    exam: () => C.viewExam(),
    formulas: () => C.viewFormulas(),
    plan: () => C.viewPlan(),
    lectures: () => C.viewLectures(),
    search: () => C.viewSearch(),
    progress: () => C.viewProgress()
  };

  const TITLES = {
    home: 'ЦИФРА — экзамен по digital-маркетингу',
    tickets: 'Билеты — ЦИФРА',
    cram: 'Шпаргалки — ЦИФРА',
    cards: 'Карточки — ЦИФРА',
    quiz: 'Тест — ЦИФРА',
    exam: 'Mock-экзамен — ЦИФРА',
    formulas: 'Формулы — ЦИФРА',
    plan: 'План на 2 дня — ЦИФРА',
    lectures: 'Лекции — ЦИФРА',
    search: 'Поиск — ЦИФРА',
    progress: 'Прогресс — ЦИФРА'
  };

  function runCleanups() {
    cleanupFns.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } });
    cleanupFns = [];
  }

  function afterRender(route) {
    if (route.name === 'cram') C.bindCram();
    if (route.name === 'quiz') C.bindQuizFilter();
    if (route.name === 'exam') {
      C.bindExamNotes();
      if (C.resumeExamTimer) C.resumeExamTimer();
    }
    if (route.name === 'formulas') C.bindFormulaInput();
    if (route.name === 'search') C.bindSearch();
  }

  function render() {
    runCleanups();
    let route = parseHash();
    if (!ROUTES[route.name]) {
      route = { name: 'home', param: null, query: new URLSearchParams() };
    }
    if (route.name === 'tickets') {
      const tab = route.query.get('tab');
      C.ticketTab = (tab === 'case' || tab === 'plan' || tab === 'cram') ? tab : 'theory';
    }
    if (route.name === 'exam') cleanupFns.push(C.cleanupExam);

    C.renderNav(route.name);
    const html = ROUTES[route.name](route);
    view.innerHTML = html;
    document.title = TITLES[route.name] || TITLES.home;
    afterRender(route);
    C.syncChrome();
    window.scrollTo(0, 0);
  }

  C.rerender = render;

  /* ---------- Делегирование кликов ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    const action = el.getAttribute('data-action');
    switch (action) {
      case 'theme': C.toggleTheme(); break;
      case 'toggle-read': C.toggleRead(el.getAttribute('data-ticket'), el.getAttribute('data-kind')); break;
      case 'ticket-tab': C.setTicketTab(el.getAttribute('data-tab')); break;
      case 'cram-open-all': C.cramOpenAll(true); break;
      case 'cram-close-all': C.cramOpenAll(false); break;
      case 'cards-start': C.startCardSession(el.getAttribute('data-mode')); break;
      case 'cards-flip': C.flipCard(); break;
      case 'cards-rate': C.rateCard(el.getAttribute('data-rate')); break;
      case 'cards-exit': C.exitCards(); break;
      case 'quiz-start': C.startQuiz(el.getAttribute('data-mode')); break;
      case 'quiz-option': C.answerQuiz(Number(el.getAttribute('data-i'))); break;
      case 'quiz-next': C.nextQuiz(); break;
      case 'quiz-restart': C.restartQuiz(); break;
      case 'quiz-exit': C.exitQuiz(); break;
      case 'exam-draw': C.drawExam(); break;
      case 'exam-reveal': C.revealExam(); break;
      case 'exam-score': C.scoreExam(Number(el.getAttribute('data-score'))); break;
      case 'exam-exit': C.exitExam(); break;
      case 'drill-check': C.checkDrill(); break;
      case 'drill-next': C.nextDrill(); break;
      case 'drill-formula': C.drillFormula(el.getAttribute('data-id')); break;
      case 'plan-toggle': C.togglePlan(el.getAttribute('data-key')); break;
      case 'search-suggest': C.searchSuggest(el.getAttribute('data-q')); break;
      case 'reset-progress': C.resetProgress(); break;
      default: break;
    }
  });

  /* ---------- Клавиатура в тренажёрах ---------- */
  document.addEventListener('keydown', e => {
    const t = e.target || {};
    const tag = String(t.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || !!t.isContentEditable;
    const control = typing || tag === 'button' || tag === 'a';
    const route = parseHash().name;

    if (route === 'cards') {
      const s = C.getCardSession();
      if (!s.active) return;
      if (e.code === 'Space' && !control) {
        e.preventDefault();
        C.flipCard();
      } else if (s.flipped && !typing && (e.key === '1' || e.key === '2' || e.key === '3')) {
        e.preventDefault();
        C.rateCard(e.key === '1' ? 'again' : e.key === '2' ? 'hard' : 'good');
      }
    }

    if (route === 'quiz') {
      const s = C.getQuizSession();
      if (!s.active) return;
      if (!s.locked && !typing && (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')) {
        e.preventDefault();
        C.answerQuiz(Number(e.key) - 1);
      } else if (s.locked && e.key === 'Enter' && !control) {
        e.preventDefault();
        C.nextQuiz();
      }
    }
  });

  /* ---------- Старт ---------- */
  function init() {
    if (!location.hash) {
      try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
    }
    C.applyTheme();
    window.addEventListener('hashchange', render);
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
