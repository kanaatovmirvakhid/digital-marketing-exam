/* Ядро приложения: данные, состояние, прогресс, общие помощники. */
(function () {
  'use strict';

  const TICKETS = [];
  for (let i = 1; i <= 20; i++) {
    const t = window['TICKET_' + String(i).padStart(2, '0')];
    if (t) TICKETS.push(t);
  }
  TICKETS.sort((a, b) => a.id - b.id);

  const EXTRAS = window.EXTRAS || { modules: {}, formulas: [], lectures: [], plan: [], cards: [] };
  const QUIZ = window.QUIZ || [];
  const CARDS = EXTRAS.cards || [];
  const FORMULAS = EXTRAS.formulas || [];
  const MODULES = EXTRAS.modules || {};
  const STORAGE_KEY = 'cifra_exam_v1';

  function defaultState() {
    return {
      theme: null,
      read: {},
      cards: {},
      quiz: { byQ: {}, total: 0, correct: 0 },
      exam: { history: [] },
      formulas: { solved: {}, attempts: 0, correct: 0, streak: 0, bestStreak: 0 },
      plan: {},
      lastTicket: null
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return base;
      base.theme = s.theme === 'dark' || s.theme === 'light' ? s.theme : null;
      base.read = s.read && typeof s.read === 'object' ? s.read : {};
      base.cards = s.cards && typeof s.cards === 'object' ? s.cards : {};
      base.quiz = {
        byQ: s.quiz && s.quiz.byQ && typeof s.quiz.byQ === 'object' ? s.quiz.byQ : {},
        total: Number(s.quiz && s.quiz.total) || 0,
        correct: Number(s.quiz && s.quiz.correct) || 0
      };
      base.exam = { history: s.exam && Array.isArray(s.exam.history) ? s.exam.history : [] };
      base.formulas = {
        solved: s.formulas && s.formulas.solved && typeof s.formulas.solved === 'object' ? s.formulas.solved : {},
        attempts: Number(s.formulas && s.formulas.attempts) || 0,
        correct: Number(s.formulas && s.formulas.correct) || 0,
        streak: Number(s.formulas && s.formulas.streak) || 0,
        bestStreak: Number(s.formulas && s.formulas.bestStreak) || 0
      };
      base.plan = s.plan && typeof s.plan === 'object' ? s.plan : {};
      base.lastTicket = Number(s.lastTicket) || null;
      return base;
    } catch (e) {
      return base;
    }
  }

  const state = loadState();

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* приватный режим */ }
  }

  function resetState() {
    const fresh = defaultState();
    fresh.theme = state.theme;
    Object.keys(state).forEach(k => { delete state[k]; });
    Object.assign(state, fresh);
    save();
  }

  /* ---------- Строки и форматирование ---------- */
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function md(value) {
    return esc(value).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function stripMd(value) {
    return String(value == null ? '' : value).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  }

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlight(text, query) {
    const safe = esc(text);
    const tokens = String(query || '').trim().split(/\s+/).filter(Boolean).map(esc).map(escapeRegExp);
    if (!tokens.length) return safe;
    try {
      return safe.replace(new RegExp('(' + tokens.join('|') + ')', 'ig'), '<mark>$1</mark>');
    } catch (e) {
      return safe;
    }
  }

  function plural(n, one, few, many) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  function fmtNum(n, digits) {
    const d = digits == null ? 0 : digits;
    return Number(n).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  }

  function fmtDate(ts) {
    try {
      return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    } catch (e) { return ''; }
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  function ticketById(id) {
    return TICKETS.find(t => Number(t.id) === Number(id)) || null;
  }

  function moduleName(key) {
    return MODULES[key] || key || '';
  }

  /* ---------- Иконки ---------- */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    ticket: '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M14 6v2M14 11v2M14 16v2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    cards: '<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-.9.6-1.5 1.1-1.5 2.2"/><circle cx="12" cy="17" r=".7" fill="currentColor"/>',
    exam: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/>',
    formula: '<path d="M18 5H6l6 7-6 7h12"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
  };

  function icon(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------- Навигация ---------- */
  const NAV = [
    { id: 'home', label: 'Главная', icon: 'home' },
    { id: 'tickets', label: 'Билеты', icon: 'ticket', count: 'tickets' },
    { id: 'cram', label: 'Шпаргалки', icon: 'bolt' },
    { id: 'cards', label: 'Карточки', icon: 'cards', count: 'cards' },
    { id: 'quiz', label: 'Тест', icon: 'quiz', count: 'quiz' },
    { id: 'exam', label: 'Mock-экзамен', icon: 'exam', count: 'exam' },
    { id: 'formulas', label: 'Формулы', icon: 'formula', count: 'formulas' },
    { id: 'plan', label: 'План на 2 дня', icon: 'calendar' },
    { id: 'lectures', label: 'Лекции', icon: 'book' },
    { id: 'search', label: 'Поиск', icon: 'search' },
    { id: 'progress', label: 'Прогресс', icon: 'chart' }
  ];

  function renderNav(active) {
    const side = document.getElementById('sideNav');
    const mob = document.getElementById('mobileNav');
    if (side) {
      side.innerHTML = NAV.map(item =>
        '<a class="nav-link' + (item.id === active ? ' active' : '') + '" href="#/' + item.id + '">' +
          '<span class="nav-ico">' + icon(item.icon) + '</span>' +
          '<span>' + esc(item.label) + '</span>' +
          (item.count ? '<span class="nav-count" data-count="' + item.count + '"></span>' : '') +
        '</a>'
      ).join('');
    }
    if (mob) {
      mob.innerHTML = NAV.map(item =>
        '<a class="tab-link' + (item.id === active ? ' active' : '') + '" href="#/' + item.id + '">' +
          icon(item.icon) + '<span>' + esc(item.label) + '</span>' +
        '</a>'
      ).join('');
    }
    syncChrome();
  }

  /* ---------- Тема ---------- */
  function applyTheme() {
    const theme = state.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#101216' : '#f6f3ec');
    document.querySelectorAll('.theme-icon').forEach(el => { el.textContent = theme === 'dark' ? '☀' : '◐'; });
    document.querySelectorAll('.theme-label').forEach(el => { el.textContent = theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'; });
  }

  function toggleTheme() {
    state.theme = (state.theme === 'dark') ? 'light' : 'dark';
    save();
    applyTheme();
  }

  /* ---------- Прогресс ---------- */
  function cardState(id) {
    const c = state.cards[id];
    if (!c) return { box: 0, due: 0, seen: 0, lapses: 0 };
    return { box: Number(c.box) || 0, due: Number(c.due) || 0, seen: Number(c.seen) || 0, lapses: Number(c.lapses) || 0 };
  }

  function ticketStatus(id) {
    const r = state.read[id] || {};
    if (r.theory && r.case) return 'done';
    if (r.theory || r.case) return 'part';
    return 'new';
  }

  function getProgress() {
    const totalTickets = TICKETS.length || 20;
    let theory = 0, caseR = 0, read = 0;
    TICKETS.forEach(t => {
      const r = state.read[t.id] || {};
      if (r.theory) theory++;
      if (r.case) caseR++;
      if (r.theory && r.case) read++;
    });
    const ticketScore = (theory + caseR) / (totalTickets * 2) * 40;

    let cardScoreSum = 0, mastered = 0, learning = 0, due = 0;
    const now = Date.now();
    CARDS.forEach(c => {
      const cs = cardState(c.id);
      if (cs.box >= 2) { cardScoreSum += 1; mastered++; }
      else if (cs.box === 1) { cardScoreSum += 0.5; learning++; }
      if (cs.box > 0 && cs.due <= now) due++;
    });
    const cardsScore = CARDS.length ? cardScoreSum / CARDS.length * 20 : 0;

    let quizUnique = 0;
    QUIZ.forEach((q, i) => {
      const a = state.quiz.byQ[i];
      if (a && a.lastCorrect) quizUnique++;
    });
    const quizScore = QUIZ.length ? quizUnique / QUIZ.length * 15 : 0;

    let formulasSolved = 0;
    FORMULAS.forEach(f => { if (state.formulas.solved[f.id]) formulasSolved++; });
    const formulaScore = FORMULAS.length ? formulasSolved / FORMULAS.length * 15 : 0;

    const history = state.exam.history || [];
    const examCount = history.length;
    const examAvg = examCount ? history.reduce((s, h) => s + (Number(h.score) || 0), 0) / examCount : 0;
    const examScore = Math.min(examCount, 3) / 3 * 10;

    const total = clamp(Math.round(ticketScore + cardsScore + quizScore + formulaScore + examScore), 0, 100);
    return {
      total,
      tickets: { score: ticketScore, max: 40, theory, case: caseR, read, total: totalTickets },
      cards: { score: cardsScore, max: 20, mastered, learning, due, total: CARDS.length },
      quiz: {
        score: quizScore, max: 15, unique: quizUnique, total: QUIZ.length,
        accuracy: state.quiz.total ? state.quiz.correct / state.quiz.total : 0,
        answered: state.quiz.total, correct: state.quiz.correct
      },
      formulas: { score: formulaScore, max: 15, solved: formulasSolved, total: FORMULAS.length },
      exam: { score: examScore, max: 10, count: examCount, avg: examAvg }
    };
  }

  function progressHint(total) {
    if (total <= 0) return 'Начни с билета 1 — дальше легче.';
    if (total < 25) return 'Разогрев: читай билеты и отмечай изученное.';
    if (total < 50) return 'База есть: добавь карточки и тест.';
    if (total < 75) return 'Хороший темп: добивай слабые билеты и формулы.';
    if (total < 95) return 'Почти готово: mock-экзамен и шпаргалки.';
    return 'Ты готов! Перед экзаменом — план ответа и сон.';
  }

  function syncChrome() {
    const p = getProgress();
    const sideReady = document.getElementById('sideReady');
    const sideBar = document.getElementById('sideBar');
    const sideHint = document.getElementById('sideHint');
    const mobileReady = document.getElementById('mobileReady');
    if (sideReady) sideReady.textContent = p.total + '%';
    if (sideBar) sideBar.style.width = p.total + '%';
    if (sideHint) sideHint.textContent = progressHint(p.total);
    if (mobileReady) mobileReady.textContent = p.total + '%';
    const counts = {
      tickets: p.tickets.read + '/' + p.tickets.total,
      cards: p.cards.mastered + '/' + p.cards.total,
      quiz: p.quiz.unique + '/' + p.quiz.total,
      formulas: p.formulas.solved + '/' + p.formulas.total,
      exam: String(p.exam.count)
    };
    document.querySelectorAll('[data-count]').forEach(el => {
      const key = el.getAttribute('data-count');
      if (key in counts) el.textContent = counts[key];
    });
  }

  /* ---------- Тосты ---------- */
  let toastTimer = null;
  function toast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  }

  /* ---------- Рендер блоков контента ---------- */
  function calloutIcon(tone) {
    if (tone === 'exam') return '★';
    if (tone === 'warn') return '▲';
    return '◆';
  }

  function renderBlocks(blocks) {
    if (!Array.isArray(blocks)) return '';
    return blocks.map(b => {
      if (!b || !b.t) return '';
      switch (b.t) {
        case 'p':
          return '<p class="rich">' + md(b.x) + '</p>';
        case 'h':
          return '<h3 class="block-h">' + md(b.x) + '</h3>';
        case 'list':
          return '<ul class="bullets">' + (b.items || []).map(i => '<li>' + md(i) + '</li>').join('') + '</ul>';
        case 'steps':
          return '<ol class="steps">' + (b.items || []).map(i => '<li>' + md(i) + '</li>').join('') + '</ol>';
        case 'table':
          return '<div class="table-wrap"><table><thead><tr>' +
            (b.head || []).map(h => '<th>' + md(h) + '</th>').join('') +
            '</tr></thead><tbody>' +
            (b.rows || []).map(r => '<tr>' + r.map(c => '<td>' + md(c) + '</td>').join('') + '</tr>').join('') +
            '</tbody></table></div>';
        case 'callout':
          return '<div class="callout ' + esc(b.tone || 'tip') + '"><div class="callout-title">' +
            calloutIcon(b.tone) + ' ' + esc(b.title || '') + '</div><div>' + md(b.x) + '</div></div>';
        case 'quote':
          return '<blockquote class="quote"><p>' + md(b.x) + '</p>' +
            (b.by ? '<span class="by">' + esc(b.by) + '</span>' : '') + '</blockquote>';
        default:
          return '';
      }
    }).join('');
  }

  function blocksText(blocks) {
    if (!Array.isArray(blocks)) return '';
    const out = [];
    blocks.forEach(b => {
      if (!b) return;
      if (b.x) out.push(stripMd(b.x));
      if (Array.isArray(b.items)) out.push(b.items.map(stripMd).join(' '));
      if (Array.isArray(b.head)) out.push(b.head.map(stripMd).join(' '));
      if (Array.isArray(b.rows)) b.rows.forEach(r => out.push(r.map(stripMd).join(' ')));
    });
    return out.join(' ');
  }

  window.CIFRA = {
    TICKETS, EXTRAS, QUIZ, CARDS, FORMULAS, MODULES, NAV, STORAGE_KEY,
    state, save, resetState, defaultState,
    esc, md, stripMd, highlight, plural, fmtNum, fmtDate, shuffle, clamp,
    ticketById, moduleName, cardState, ticketStatus, getProgress, progressHint, syncChrome,
    applyTheme, toggleTheme, renderNav, icon, toast, renderBlocks, blocksText
  };
})();
