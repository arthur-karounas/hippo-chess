(function () {
  'use strict';

  const PIECE_SVG = {
    P: "<g fill='#fff' stroke='#1f1f1f' stroke-width='2' stroke-linejoin='round'><path d='M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z'/></g>",
    p: "<g fill='#222' stroke='#111' stroke-width='1.5' stroke-linejoin='round'><path d='M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z'/></g>",
    R: "<g fill='#fff' stroke='#1f1f1f' stroke-width='2' stroke-linejoin='round'><path d='M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5'/><path d='M34 14l-3 3H14l-3-3'/><path d='M31 17v12.5H14V17'/><path d='M31 29.5l1.5 2.5h-20l1.5-2.5'/></g>",
    r: "<g fill='#222' stroke='#111' stroke-width='1.5' stroke-linejoin='round'><path d='M9 39h27v-3H9v3zM12 36v-4h21v4H12zM14 29.5v-13h17v13H14zM14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z'/></g>",
    N: "<g fill='#fff' stroke='#1f1f1f' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21'/><path d='M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3'/></g>",
    n: "<g fill='#222' stroke='#111' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21'/><path d='M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3'/><path fill='#fff' d='M15 15.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z'/></g>",
    B: "<g fill='#fff' stroke='#1f1f1f' stroke-width='2' stroke-linejoin='round'><path d='M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z'/><path d='M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z'/><circle cx='22.5' cy='8' r='2.5'/></g>",
    b: "<g fill='#222' stroke='#111' stroke-width='1.5' stroke-linejoin='round'><path d='M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z'/><path d='M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z'/><circle cx='22.5' cy='8' r='2.5'/><path stroke='#fff' d='M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5'/></g>",
    Q: "<g fill='#fff' stroke='#1f1f1f' stroke-width='2' stroke-linejoin='round'><circle cx='6' cy='12' r='2.5'/><circle cx='14' cy='9' r='2.5'/><circle cx='22.5' cy='8' r='2.5'/><circle cx='31' cy='9' r='2.5'/><circle cx='39' cy='12' r='2.5'/><path d='M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z'/><path d='M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z'/></g>",
    q: "<g fill='#222' stroke='#111' stroke-width='1.5' stroke-linejoin='round'><circle cx='6' cy='12' r='2.5'/><circle cx='14' cy='9' r='2.5'/><circle cx='22.5' cy='8' r='2.5'/><circle cx='31' cy='9' r='2.5'/><circle cx='39' cy='12' r='2.5'/><path d='M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z'/><path d='M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z'/></g>",
    K: "<g fill='#fff' stroke='#1f1f1f' stroke-width='2' stroke-linejoin='round'><path d='M22.5 11.63V6M20 8h5'/><path d='M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5'/><path d='M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z'/></g>",
    k: "<g fill='#222' stroke='#111' stroke-width='1.5' stroke-linejoin='round'><path d='M22.5 11.63V6M20 8h5'/><path d='M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5'/><path d='M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z'/><path stroke='#fff' d='M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0'/></g>"
  };


  const engine = new window.HippoEngine.StockfishEngine();
  const trainer = new window.HippoTrainer.UnifiedTrainer(engine);

  let state = null;
  let pref = 'random';
  let sel = null;
  let busy = false;
  let redArr = null;
  let greenArr = null;
  let lastCatStage = null;
  let drag = null;
  let arrowFrom = null;
  let userArrows = [];
  let lastTap = null;
  const DOUBLE_TAP_MS = 450;

  const el = (id) => document.getElementById(id);

  function setBadge(text, cls) {
    const b = el('offline-badge');
    b.textContent = text;
    b.className = 'badge' + (cls ? ' ' + cls : '');
  }

  function setBusy(v) {
    busy = v;
    if (v) setBadge('Думаю...', 'busy');
    else setBadge(navigator.onLine ? 'Готов' : 'Офлайн', 'ready');
  }

  function setStatus(txt, cls) {
    const s = el('status');
    s.textContent = txt;
    s.className = 'status' + (cls ? ' ' + cls : '');
  }

  function parseFenPieces(fen) {
    const rows = fen.split(' ')[0].split('/');
    const out = {};
    for (let r = 0; r < 8; r++) {
      let c = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') c += parseInt(ch, 10);
        else { out[String.fromCharCode(97 + c) + (8 - r)] = ch; c++; }
      }
    }
    return out;
  }

  function isMine(pieceChar) {
    if (!pieceChar || !state) return false;
    return state.side === 'white' ? (pieceChar === pieceChar.toUpperCase()) : (pieceChar === pieceChar.toLowerCase());
  }

  function sqCenter(sq) {
    const f = sq.charCodeAt(0) - 97;
    const r = parseInt(sq[1], 10) - 1;
    const fl = state.side === 'black';
    const col = fl ? 7 - f : f;
    const row = fl ? r : 7 - r;
    return [col * 60 + 30, row * 60 + 30];
  }

  function sqFromClientPoint(clientX, clientY) {
    if (!state) return null;
    const rect = el('board-box').getBoundingClientRect();
    if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom) return null;
    const col = Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8)));
    const row = Math.min(7, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8)));
    const fl = state.side === 'black';
    const f = fl ? 7 - col : col;
    const rk = fl ? row + 1 : 8 - row;
    return String.fromCharCode(97 + f) + rk;
  }

  function toggleUserArrow(fromSq, toSq) {
    const idx = userArrows.findIndex(
      (a) => (a.from === fromSq && a.to === toSq) || (a.from === toSq && a.to === fromSq)
    );
    if (idx !== -1) userArrows.splice(idx, 1);
    else userArrows.push({ from: fromSq, to: toSq });
  }

  function drawArrows() {
    const svg = el('arrows');
    svg.innerHTML = `<defs>
      <marker id='ah-red' markerWidth='4' markerHeight='4' refX='2.5' refY='2' orient='auto'><polygon points='0 0, 4 2, 0 4' fill='rgba(185, 28, 28, 0.88)'/></marker>
      <marker id='ah-green' markerWidth='4' markerHeight='4' refX='2.5' refY='2' orient='auto'><polygon points='0 0, 4 2, 0 4' fill='rgba(22, 101, 52, 0.88)'/></marker>
      <marker id='ah-blue' markerWidth='4' markerHeight='4' refX='2.5' refY='2' orient='auto'><polygon points='0 0, 4 2, 0 4' fill='rgba(37, 99, 235, 0.88)'/></marker>
    </defs>`;
    const add = (arr, color, id) => {
      if (!arr) return;
      const [x1, y1] = sqCenter(arr[0]);
      const [x2, y2] = sqCenter(arr[1]);
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const ex = x2 - (dx / len) * 14;
      const ey = y2 - (dy / len) * 14;
      svg.innerHTML += `<line x1='${x1}' y1='${y1}' x2='${ex}' y2='${ey}' stroke='${color}' stroke-width='7' stroke-linecap='round' marker-end='url(#${id})'/>`;
    };
    for (const ua of userArrows) {
      add([ua.from, ua.to], 'rgba(37, 99, 235, 0.78)', 'ah-blue');
    }
    add(redArr, 'rgba(185, 28, 28, 0.82)', 'ah-red');
    add(greenArr, 'rgba(22, 101, 52, 0.82)', 'ah-green');
  }

  function renderCats() {
    const selEl = el('cat-sel');
    if (!state || !state.clusters) return;
    if (lastCatStage !== state.stage || selEl.options.length === 0) {
      const opts = [{ id: 'ALL', label: state.stage === 'opening' ? 'Все категории' : 'Все категории (32)' }];
      state.clusters.forEach((c) => opts.push({ id: c.id, label: c.label }));
      if (state.stage === 'opening') opts.push({ id: 'FREE', label: 'Свободная игра (без сценария)' });
      selEl.innerHTML = opts.map((o) => `<option value='${o.id}'>${o.label}</option>`).join('');
      lastCatStage = state.stage;
    }
    selEl.value = state.cat || 'ALL';
  }

  function renderStrats() {
    const row = el('strat-row');
    const selEl = el('strat-sel');
    if (!state || !row || !selEl) return;
    const show = Array.isArray(state.strategy_presets) && state.strategy_presets.length > 0;
    row.classList.toggle('hidden', !show);
    if (!show) return;
    const sig = state.strategy_presets.map((p) => p.id + ':' + p.label).join('|');
    if (selEl.dataset.sig !== sig) {
      selEl.innerHTML = '';
      for (const p of state.strategy_presets) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.label;
        selEl.appendChild(opt);
      }
      selEl.dataset.sig = sig;
    }
    selEl.value = state.active_strategy_id || state.strategy_presets[0].id;
  }

  function renderCompass() {
    if (!state) return;
    const isOpen = state.stage === 'opening';
    const isFormalMid = !isOpen && state.formal_spec && state.formal_spec.mode !== 'BOA_SF';
    const useFormalView = isOpen || isFormalMid;
    el('opening-compass').classList.toggle('hidden', !useFormalView);
    el('mid-compass').classList.toggle('hidden', useFormalView);

    const r = state.algo_rule || '';
    const prefChar = r ? r[0] : '';

    if (useFormalView) {
      const ord = state.order_tokens || [];
      const played = new Set(state.played_ucis || []);
      const stepMatch = (r.startsWith('R2_ORDER_') || r.startsWith('R4_PLAN_')) ? parseInt(r.split('_')[2], 10) : 0;
      const specLines = state.formal_spec_lines || [];
      const specBox = el('open-algo-spec');
      specBox.innerHTML = '';
      for (const ln of specLines) {
        const d = document.createElement('div');
        d.className = 'spec-line';
        d.textContent = ln;
        specBox.appendChild(d);
      }

      const chunkBounds = ord.length === 10 ? [[0, 2], [2, 5], [5, 8], [8, 10]] : [[0, ord.length]];
      const ordHtml = chunkBounds.map(([a, b]) => {
        const slice = ord.slice(a, b);
        const toks = slice.map((p, k) => {
          const idx = a + k;
          const cls = played.has(p[1]) ? 'done' : (stepMatch === idx + 1 ? 'cur' : '');
          return `<span class='step-tok ${cls}'>${idx + 1}.${p[0]}</span>`;
        }).join(' → ');
        return `<span class='ord-chunk'>[${a + 1}–${b}] ${toks}</span>`;
      }).join('<span class="ord-sep"> | </span>');
      el('open-algo-ord').innerHTML = '<b>Порядок (4 блока):</b> ' + ordHtml;

      const activeId = r.slice(0, 2);
      const rules = state.formal_rules || [];
      const rulesBox = el('open-algo-rules');
      rulesBox.innerHTML = '';
      for (const rule of rules) {
        const isOn = !state.done && activeId === rule.id;
        const row = document.createElement('div');
        row.className = 'rule-row' + (isOn ? ' on' : '');
        const ttl = document.createElement('div');
        ttl.className = 'rule-title';
        ttl.textContent = rule.title || rule.id;
        const body = document.createElement('div');
        body.className = 'rule-body';
        body.textContent = rule.expr;
        row.appendChild(ttl);
        row.appendChild(body);
        rulesBox.appendChild(row);
      }

      const tr = state.formal_trace;
      const trEl = el('open-algo-trace');
      if (tr && !state.done) {
        const fmtP = (cp) => (cp > 0 ? '+' : '') + (cp / 100).toFixed(2) + ' п.';
        const parts = [];
        if (tr.inCheck) {
          parts.push(`На доске ШАХ: лучший исход ${fmtP(tr.bestV2)}`);
        } else if (tr.bestV2 !== undefined) {
          const refLabel = tr.mode === 'L1_SELF_INVARIANT' ? 'Текущий материал' : 'Лучший тактический исход';
          parts.push(`${refLabel}: ${fmtP(tr.bestV2)}`);
        }
        if (Array.isArray(tr.tested) && tr.tested.length > 0) {
          const diffName = tr.mode === 'L1_SELF_INVARIANT' ? 'потеря' : 'разница';
          const items = tr.tested.map((t) => `${t.tok} (исход ${fmtP(t.v2)}, ${diffName} ${(t.delta / 100).toFixed(2)} ${t.pass ? '✓' : '✗'})`);
          parts.push('Проверено: ' + items.join(', '));
        }
        if (tr.chosenUci) parts.push(`Выбран ход: ${tr.chosenUci}`);
        trEl.textContent = parts.join(' | ');
        trEl.classList.remove('hidden');
      } else {
        trEl.textContent = '';
        trEl.classList.add('hidden');
      }
      el('mode-btn').textContent = state.strict ? 'Режим: Формула' : 'Режим: Свободно';
    } else {
      const isB = state.side === 'black';
      el('mid-algo-ord').innerHTML = isB
        ? '<b>Маршруты Чёрных:</b> Ф d8→c7/e7/b6 | К d7→f6/c5/e5, e7→c6/f5 | Л a8→b8/c8, f8→e8 | <b>Рычаги:</b> c5, b5, e5, d5'
        : '<b>Маршруты Белых:</b> Ф d1→c2/e2/b3 | К d2→f3/c4/e4, e2→c3/f4 | Л a1→b1/c1, f1→e1 | <b>Рычаги:</b> c4, b4, e4, d4';
      ['1', '2', '3', '4', '5'].forEach((n) => {
        el('mr-' + n).classList.toggle('on', prefChar === n && !state.done);
      });
      el('mode-btn').textContent = state.strict ? 'Режим: Удав' : 'Режим: Свободно';
    }
    el('mode-btn').classList.toggle('active', !!state.strict);
  }

  function render() {
    if (!state) return;
    const grid = el('grid');
    grid.innerHTML = '';
    const board = parseFenPieces(state.fen);
    const fl = state.side === 'black';
    const targets = new Set((sel ? state.legal.filter((m) => m.from === sel) : []).map((m) => m.to));

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const f = fl ? 7 - c : c;
        const rk = fl ? r + 1 : 8 - r;
        const sq = String.fromCharCode(97 + f) + rk;
        const isLight = (f + (rk - 1)) % 2 === 1;
        const d = document.createElement('div');
        d.className = 'sq ' + (isLight ? 'light' : 'dark');
        d.dataset.sq = sq;
        if (state.last_move && (state.last_move[0] === sq || state.last_move[1] === sq)) d.classList.add('last');
        if (sel === sq) d.classList.add('sel');
        if (arrowFrom === sq) d.classList.add('arrow-src');
        if (drag && drag.active && drag.from === sq) d.classList.add('drag-origin');
        if (c === 0) { const s = document.createElement('span'); s.className = 'coord-r'; s.textContent = rk; d.appendChild(s); }
        if (r === 7) { const s = document.createElement('span'); s.className = 'coord-f'; s.textContent = String.fromCharCode(97 + f); d.appendChild(s); }

        const p = board[sq];
        if (p) {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', '0 0 45 45');
          svg.setAttribute('class', 'piece');
          svg.innerHTML = PIECE_SVG[p];
          d.appendChild(svg);
        }
        if (targets.has(sq)) {
          const dot = document.createElement('div');
          dot.className = p ? 'dot cap' : 'dot';
          d.appendChild(dot);
        }
        grid.appendChild(d);
      }
    }
    drawArrows();

    el('stage-opening').classList.toggle('active', state.stage === 'opening');
    el('stage-middlegame').classList.toggle('active', state.stage === 'middlegame');

    const sideTxt = state.side === 'black' ? 'Чёрные' : 'Белые';
    const tInfo = state.task_total > 0 ? `Задача ${state.task_num}/${state.task_total}` : 'Свободно';
    el('stats').textContent = `${tInfo} • ${sideTxt} vs ${state.elo} • Серия: ${state.streak}`;

    const isMid = state.stage === 'middlegame';
    el('metrics-box').classList.toggle('hidden', !isMid);
    if (isMid) {
      const ev = state.cur_eval || 0;
      el('m-eval').textContent = (ev > 0 ? '+' : '') + ev.toFixed(2);
      el('m-mob').textContent = state.opp_safe_mob;
      const sf = state.suffocation || 0;
      el('m-suff').textContent = (sf > 0 ? '+' : '') + sf;
    }

    const mvEl = el('moves');
    mvEl.textContent = state.history.join('  ');
    mvEl.scrollTop = mvEl.scrollHeight;

    el('btn-undo').disabled = !state.can_undo;
    el('btn-next').classList.toggle('primary', !!state.done);
    el('btn-hint').disabled = !!state.done;
    el('btn-to-mid').classList.toggle('hidden', !state.can_continue_to_mid);

    renderStrats();
    renderCats();
    renderCompass();
  }

  function clearDragGhost() {
    el('drag-layer').innerHTML = '';
  }

  function clearDragHover() {
    const prev = el('grid').querySelector('.drag-hover');
    if (prev) prev.classList.remove('drag-hover');
  }

  function updateDragGhost(clientX, clientY, pieceChar, fromSq) {
    const rect = el('board-box').getBoundingClientRect();
    const sqSize = rect.width / 8;
    const layer = el('drag-layer');
    let ghost = layer.firstElementChild;
    if (!ghost) {
      ghost = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      ghost.setAttribute('viewBox', '0 0 45 45');
      ghost.setAttribute('class', 'drag-ghost');
      ghost.innerHTML = PIECE_SVG[pieceChar];
      layer.appendChild(ghost);
      const originEl = el('grid').querySelector(`[data-sq="${fromSq}"]`);
      if (originEl) originEl.classList.add('drag-origin');
    }
    ghost.style.width = sqSize + 'px';
    ghost.style.height = sqSize + 'px';
    ghost.style.left = (clientX - rect.left - sqSize / 2) + 'px';
    ghost.style.top = (clientY - rect.top - sqSize / 2) + 'px';

    clearDragHover();
    const hoverSq = sqFromClientPoint(clientX, clientY);
    if (hoverSq && hoverSq !== fromSq && state.legal.some((m) => m.from === fromSq && m.to === hoverSq)) {
      const hoverEl = el('grid').querySelector(`[data-sq="${hoverSq}"]`);
      if (hoverEl) hoverEl.classList.add('drag-hover');
    }
  }

  async function sendMove(fromSq, toSq) {
    const cand = state.legal.find((m) => m.from === fromSq && m.to === toSq && (!m.promo || m.promo === 5));
    if (!cand) return;
    setBusy(true);
    sel = null;
    arrowFrom = null;
    const data = await trainer.submitMove(cand.uci);
    setBusy(false);
    if (!data.ok) {
      redArr = data.red_arrow || null;
      greenArr = data.green_arrow || null;
      state.streak = data.streak;
      setStatus(data.status, 'err');
      render();
      return;
    }
    redArr = null;
    greenArr = null;
    userArrows = [];
    lastTap = null;
    state = data;
    setStatus(data.status, data.done ? 'ok' : '');
    render();
  }

  async function newGame(action, catOverride) {
    if (busy) return;
    setBusy(true);
    sel = null;
    arrowFrom = null;
    lastTap = null;
    redArr = null;
    greenArr = null;
    userArrows = [];
    const catVal = typeof catOverride === 'string' ? catOverride : (el('cat-sel').value || 'ALL');
    state = await trainer.newGame(pref, catVal, action || 'next');
    setBusy(false);
    setStatus(state.status, '');
    render();
  }

  async function switchStage(stage) {
    if (busy || (state && state.stage === stage)) return;
    setBusy(true);
    sel = null;
    arrowFrom = null;
    lastTap = null;
    redArr = null;
    greenArr = null;
    userArrows = [];
    lastCatStage = null;
    state = await trainer.setStage(stage);
    setBusy(false);
    setStatus(state.status, '');
    render();
  }

  function setupEvents() {
    const box = el('board-box');

    box.addEventListener('pointerdown', (e) => {
      if (busy || !state) return;
      const sq = sqFromClientPoint(e.clientX, e.clientY);
      if (!sq) return;

      if (arrowFrom) {
        e.preventDefault();
        if (sq !== arrowFrom) {
          toggleUserArrow(arrowFrom, sq);
        }
        arrowFrom = null;
        sel = null;
        lastTap = null;
        drag = null;
        render();
        return;
      }

      if (!state.done && sel && state.legal.some((m) => m.from === sel && m.to === sq)) {
        e.preventDefault();
        lastTap = null;
        drag = null;
        sendMove(sel, sq);
        return;
      }

      const board = parseFenPieces(state.fen);
      const p = board[sq];
      if (!state.done && isMine(p)) {
        e.preventDefault();
        sel = sq;
        drag = {
          from: sq,
          pieceChar: p,
          startX: e.clientX,
          startY: e.clientY,
          active: false,
          canMove: true,
          pointerId: e.pointerId
        };
        try { box.setPointerCapture(e.pointerId); } catch (_) {}
        render();
      } else {
        e.preventDefault();
        sel = null;
        drag = {
          from: sq,
          pieceChar: null,
          startX: e.clientX,
          startY: e.clientY,
          active: false,
          canMove: false,
          pointerId: e.pointerId
        };
        try { box.setPointerCapture(e.pointerId); } catch (_) {}
        render();
      }
    });

    box.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.pointerId || !drag.canMove) return;
      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (dist > 6) {
        drag.active = true;
        lastTap = null;
        updateDragGhost(e.clientX, e.clientY, drag.pieceChar, drag.from);
      }
    });

    const finishDrag = (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const curDrag = drag;
      drag = null;
      clearDragGhost();
      clearDragHover();

      if (e.type === 'pointercancel') {
        render();
        return;
      }

      if (curDrag.active && curDrag.canMove) {
        const toSq = sqFromClientPoint(e.clientX, e.clientY);
        if (toSq && toSq !== curDrag.from && state.legal.some((m) => m.from === curDrag.from && m.to === toSq)) {
          lastTap = null;
          sendMove(curDrag.from, toSq);
          return;
        }
        render();
        return;
      }

      const tapSq = sqFromClientPoint(e.clientX, e.clientY) || curDrag.from;
      const now = Date.now();
      if (lastTap && lastTap.sq === tapSq && (now - lastTap.time) <= DOUBLE_TAP_MS) {
        arrowFrom = tapSq;
        sel = null;
        lastTap = null;
        render();
      } else {
        lastTap = { sq: tapSq, time: now };
      }
    };

    box.addEventListener('pointerup', finishDrag);
    box.addEventListener('pointercancel', finishDrag);

    el('stage-opening').addEventListener('click', () => switchStage('opening'));
    el('stage-middlegame').addEventListener('click', () => switchStage('middlegame'));

    ['random', 'black', 'white'].forEach((k) => {
      el('pref-' + k).addEventListener('click', () => {
        if (busy) return;
        pref = k;
        ['random', 'black', 'white'].forEach((p) => el('pref-' + p).classList.toggle('active', p === k));
        newGame('reset');
      });
    });

    el('strat-sel').addEventListener('change', async (e) => {
      if (busy) return;
      setBusy(true);
      sel = null;
      arrowFrom = null;
      lastTap = null;
      redArr = null;
      greenArr = null;
      userArrows = [];
      state = await trainer.setStrategy(e.target.value);
      setBusy(false);
      setStatus(state.status, '');
      render();
    });

    el('cat-sel').addEventListener('change', (e) => {
      if (!busy) newGame('reset', e.target.value);
    });

    el('mode-btn').addEventListener('click', () => {
      if (busy || !state) return;
      const res = trainer.setStrict(!state.strict);
      state.strict = res.strict;
      renderCompass();
    });

    el('btn-replay').addEventListener('click', () => newGame('replay'));
    el('btn-next').addEventListener('click', () => newGame('next'));

    el('btn-undo').addEventListener('click', async () => {
      if (busy || !state || !state.can_undo) return;
      setBusy(true);
      sel = null; arrowFrom = null; lastTap = null; redArr = null; greenArr = null; userArrows = [];
      state = await trainer.undo();
      setBusy(false);
      setStatus(state.status, '');
      render();
    });

    el('btn-hint').addEventListener('click', async () => {
      if (busy || !state || state.done) return;
      setBusy(true);
      const data = await trainer.getHint();
      setBusy(false);
      greenArr = data.green_arrow || null;
      setStatus(data.status, '');
      drawArrows();
    });

    el('btn-to-mid').addEventListener('click', async () => {
      if (busy || !state) return;
      setBusy(true);
      sel = null; arrowFrom = null; lastTap = null; redArr = null; greenArr = null; userArrows = [];
      lastCatStage = null;
      state = await trainer.continueToMiddlegame();
      setBusy(false);
      setStatus(state.status, '');
      render();
    });

    window.addEventListener('online', () => { if (!busy) setBadge('Готов', 'ready'); });
    window.addEventListener('offline', () => { if (!busy) setBadge('Офлайн', 'ready'); });

    document.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && state && state.done) {
        e.preventDefault();
        newGame('next');
      }
    });
  }

  async function boot() {
    if ('serviceWorker' in navigator) {
      const hadCtrl = Boolean(navigator.serviceWorker.controller);
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadCtrl && !reloading) {
          reloading = true;
          window.location.reload();
        }
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => { reg.update().catch(() => {}); })
        .catch(() => {});
    }
    setupEvents();
    setBusy(true);
    try {
      setStatus('Запуск локального Stockfish...');
      await engine.init();
      await trainer.initData((msg) => setStatus(msg));
      state = await trainer.newGame(pref, 'ALL', 'reset');
      setBusy(false);
      setStatus(state.status, '');
      render();
    } catch (err) {
      setBadge('Ошибка', '');
      setStatus('Не удалось запустить Stockfish: ' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  boot();
})();
