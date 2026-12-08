(function () {
  'use strict';

  const PIECE_SVG = {
    P: "<g fill='#fff' stroke='#242422' stroke-width='1.85' stroke-linecap='round' stroke-linejoin='round'><path d='M11.6 39.0Q10.8 39.0 10.8 38.4Q10.6 35.6 11.5 34.5C13.0 30.8 16.4 27.6 18.2 25.5C16.2 24.2 16.2 18.2 19.8 16.2A4.2 4.2 0 1 1 25.2 16.2C28.8 18.2 28.8 24.2 26.8 25.5C28.6 27.6 32.0 30.8 33.5 34.5Q34.4 35.6 34.2 38.4Q34.2 39.0 33.4 39.0Z'/></g>",
    p: "<g fill='#262624' stroke='#161614' stroke-width='1.55' stroke-linecap='round' stroke-linejoin='round'><path d='M11.6 39.0Q10.8 39.0 10.8 38.4Q10.6 35.6 11.5 34.5C13.0 30.8 16.4 27.6 18.2 25.5C16.2 24.2 16.2 18.2 19.8 16.2A4.2 4.2 0 1 1 25.2 16.2C28.8 18.2 28.8 24.2 26.8 25.5C28.6 27.6 32.0 30.8 33.5 34.5Q34.4 35.6 34.2 38.4Q34.2 39.0 33.4 39.0Z'/></g>",
    R: "<g fill='#fff' stroke='#242422' stroke-width='1.85' stroke-linecap='round' stroke-linejoin='round'><path d='M11.6 38.5L33.4 38.5Q34.0 38.5 34.0 37.8L34.0 35.8Q33.8 33.2 30.8 31.2L30.0 17.8Q32.8 16.5 32.8 15.0L32.8 9.2Q32.8 8.6 32.2 8.6L29.2 8.6Q28.6 8.6 28.6 9.2L28.6 11.8L25.2 11.8L25.2 9.2Q25.2 8.6 24.6 8.6L20.4 8.6Q19.8 8.6 19.8 9.2L19.8 11.8L16.4 11.8L16.4 9.2Q16.4 8.6 15.8 8.6L12.8 8.6Q12.2 8.6 12.2 9.2L12.2 15.0Q12.2 16.5 15.0 17.8L14.2 31.2Q11.2 33.2 11.0 35.8L11.0 37.8Q11.0 38.5 11.6 38.5Z'/><path fill='none' stroke-width='1.4' d='M15.0 17.8L30.0 17.8M14.2 31.2L30.8 31.2M12.2 35.4L32.8 35.4'/></g>",
    r: "<g fill='#262624' stroke='#161614' stroke-width='1.55' stroke-linecap='round' stroke-linejoin='round'><path d='M11.6 38.5L33.4 38.5Q34.0 38.5 34.0 37.8L34.0 35.8Q33.8 33.2 30.8 31.2L30.0 17.8Q32.8 16.5 32.8 15.0L32.8 9.2Q32.8 8.6 32.2 8.6L29.2 8.6Q28.6 8.6 28.6 9.2L28.6 11.8L25.2 11.8L25.2 9.2Q25.2 8.6 24.6 8.6L20.4 8.6Q19.8 8.6 19.8 9.2L19.8 11.8L16.4 11.8L16.4 9.2Q16.4 8.6 15.8 8.6L12.8 8.6Q12.2 8.6 12.2 9.2L12.2 15.0Q12.2 16.5 15.0 17.8L14.2 31.2Q11.2 33.2 11.0 35.8L11.0 37.8Q11.0 38.5 11.6 38.5Z'/><path fill='none' stroke='#ecece6' stroke-width='1.25' d='M15.4 17.8L29.6 17.8M14.6 31.2L30.4 31.2M12.6 35.4L32.4 35.4'/></g>",
    N: "<g fill='#fff' stroke='#242422' stroke-width='1.85' stroke-linecap='round' stroke-linejoin='round'><path d='M12.2 38.5L34.5 38.5C35.5 29.0 34.5 17.0 26.5 10.8C25.8 8.2 23.8 7.5 22.6 9.6C21.2 9.4 19.2 10.6 17.8 12.6C14.8 15.8 10.8 20.8 10.2 24.4C9.8 26.6 11.4 28.2 13.6 27.6C15.2 27.1 16.5 25.8 17.8 24.8C19.6 23.5 22.2 22.4 23.6 20.6C23.2 25.5 19.5 28.8 15.2 32.8C13.2 34.6 12.4 36.4 12.2 38.5Z'/><circle cx='17.2' cy='15.8' r='1.15' fill='#242422' stroke='none'/><path fill='none' stroke-width='1.4' d='M13.6 35.8L33.2 35.8'/></g>",
    n: "<g fill='#262624' stroke='#161614' stroke-width='1.55' stroke-linecap='round' stroke-linejoin='round'><path d='M12.2 38.5L34.5 38.5C35.5 29.0 34.5 17.0 26.5 10.8C25.8 8.2 23.8 7.5 22.6 9.6C21.2 9.4 19.2 10.6 17.8 12.6C14.8 15.8 10.8 20.8 10.2 24.4C9.8 26.6 11.4 28.2 13.6 27.6C15.2 27.1 16.5 25.8 17.8 24.8C19.6 23.5 22.2 22.4 23.6 20.6C23.2 25.5 19.5 28.8 15.2 32.8C13.2 34.6 12.4 36.4 12.2 38.5Z'/><circle cx='17.2' cy='15.8' r='1.2' fill='#ecece6' stroke='none'/><path fill='none' stroke='#ecece6' stroke-width='1.25' d='M27.6 13.4C32.0 18.4 33.2 26.8 32.4 34.2M14.0 35.8L32.8 35.8'/></g>",
    B: "<g fill='#fff' stroke='#242422' stroke-width='1.85' stroke-linecap='round' stroke-linejoin='round'><path d='M11.8 38.5L33.2 38.5C33.8 36.2 32.6 34.2 29.8 33.0C28.4 31.8 27.6 30.2 28.0 28.6C31.6 25.8 32.8 20.8 30.0 16.4C27.8 13.0 25.0 11.2 22.5 10.4C20.0 11.2 17.2 13.0 15.0 16.4C12.2 20.8 13.4 25.8 17.0 28.6C17.4 30.2 16.6 31.8 15.2 33.0C12.4 34.2 11.2 36.2 11.8 38.5Z'/><circle cx='22.5' cy='8.0' r='2.3'/><path fill='none' stroke-width='1.65' d='M19.8 22.2L26.0 16.0'/><path fill='none' stroke-width='1.4' d='M17.2 28.8Q22.5 27.6 27.8 28.8M15.0 33.4Q22.5 32.4 30.0 33.4'/></g>",
    b: "<g fill='#262624' stroke='#161614' stroke-width='1.55' stroke-linecap='round' stroke-linejoin='round'><path d='M11.8 38.5L33.2 38.5C33.8 36.2 32.6 34.2 29.8 33.0C28.4 31.8 27.6 30.2 28.0 28.6C31.6 25.8 32.8 20.8 30.0 16.4C27.8 13.0 25.0 11.2 22.5 10.4C20.0 11.2 17.2 13.0 15.0 16.4C12.2 20.8 13.4 25.8 17.0 28.6C17.4 30.2 16.6 31.8 15.2 33.0C12.4 34.2 11.2 36.2 11.8 38.5Z'/><circle cx='22.5' cy='8.0' r='2.3'/><path fill='none' stroke='#ecece6' stroke-width='1.5' d='M19.8 22.2L26.0 16.0'/><path fill='none' stroke='#ecece6' stroke-width='1.2' d='M17.4 28.8Q22.5 27.7 27.6 28.8M15.4 33.4Q22.5 32.5 29.6 33.4'/></g>",
    Q: "<g fill='#fff' stroke='#242422' stroke-width='1.85' stroke-linecap='round' stroke-linejoin='round'><path d='M12.0 38.5L33.0 38.5C33.5 36.2 32.6 34.0 30.8 32.0L37.0 16.6Q32.5 22.4 30.4 13.2Q26.2 22.4 22.5 11.8Q18.8 22.4 14.6 13.2Q12.5 22.4 8.0 16.6L14.2 32.0C12.4 34.0 11.5 36.2 12.0 38.5Z'/><circle cx='7.6' cy='14.6' r='2.0'/><circle cx='14.4' cy='11.2' r='2.0'/><circle cx='22.5' cy='9.6' r='2.1'/><circle cx='30.6' cy='11.2' r='2.0'/><circle cx='37.4' cy='14.6' r='2.0'/><path fill='none' stroke-width='1.4' d='M14.2 32.0Q22.5 30.4 30.8 32.0M12.6 35.2Q22.5 33.8 32.4 35.2'/></g>",
    q: "<g fill='#262624' stroke='#161614' stroke-width='1.55' stroke-linecap='round' stroke-linejoin='round'><path d='M12.0 38.5L33.0 38.5C33.5 36.2 32.6 34.0 30.8 32.0L37.0 16.6Q32.5 22.4 30.4 13.2Q26.2 22.4 22.5 11.8Q18.8 22.4 14.6 13.2Q12.5 22.4 8.0 16.6L14.2 32.0C12.4 34.0 11.5 36.2 12.0 38.5Z'/><circle cx='7.6' cy='14.6' r='2.0'/><circle cx='14.4' cy='11.2' r='2.0'/><circle cx='22.5' cy='9.6' r='2.1'/><circle cx='30.6' cy='11.2' r='2.0'/><circle cx='37.4' cy='14.6' r='2.0'/><path fill='none' stroke='#ecece6' stroke-width='1.25' d='M14.6 32.0Q22.5 30.5 30.4 32.0M13.0 35.2Q22.5 33.9 32.0 35.2'/></g>",
    K: "<g fill='#fff' stroke='#242422' stroke-width='1.85' stroke-linecap='round' stroke-linejoin='round'><path fill='none' stroke-width='2.3' d='M22.5 13.4L22.5 6.2M19.2 9.2L25.8 9.2'/><path d='M12.2 38.5L32.8 38.5C33.4 36.2 33.0 33.6 31.2 31.5C35.8 28.0 38.0 22.8 36.2 18.4C34.5 14.4 28.6 13.8 25.0 17.6C24.2 15.2 23.4 13.4 22.5 13.4C21.6 13.4 20.8 15.2 20.0 17.6C16.4 13.8 10.5 14.4 8.8 18.4C7.0 22.8 9.2 28.0 13.8 31.5C12.0 33.6 11.6 36.2 12.2 38.5Z'/><path fill='none' stroke-width='1.4' d='M20.0 17.6C19.6 21.8 20.6 26.2 22.5 29.0C24.4 26.2 25.4 21.8 25.0 17.6M13.8 31.5Q22.5 29.8 31.2 31.5M12.6 35.0Q22.5 33.6 32.4 35.0'/></g>",
    k: "<g fill='#262624' stroke='#161614' stroke-width='1.55' stroke-linecap='round' stroke-linejoin='round'><path fill='none' stroke='#161614' stroke-width='2.3' d='M22.5 13.4L22.5 6.2M19.2 9.2L25.8 9.2'/><path d='M12.2 38.5L32.8 38.5C33.4 36.2 33.0 33.6 31.2 31.5C35.8 28.0 38.0 22.8 36.2 18.4C34.5 14.4 28.6 13.8 25.0 17.6C24.2 15.2 23.4 13.4 22.5 13.4C21.6 13.4 20.8 15.2 20.0 17.6C16.4 13.8 10.5 14.4 8.8 18.4C7.0 22.8 9.2 28.0 13.8 31.5C12.0 33.6 11.6 36.2 12.2 38.5Z'/><path fill='none' stroke='#ecece6' stroke-width='1.25' d='M20.2 18.0C19.8 22.0 20.8 26.0 22.5 28.6C24.2 26.0 25.2 22.0 24.8 18.0M14.2 31.5Q22.5 29.9 30.8 31.5M13.0 35.0Q22.5 33.7 32.0 35.0'/></g>"
  };

  const PROMO_CHAR_MAP = { 5: 'Q', 4: 'R', 3: 'B', 2: 'N' };

  const engine = new window.HippoEngine.StockfishEngine();
  const trainer = new window.HippoTrainer.UnifiedTrainer(engine);

  let state = null;
  let pref = 'random';
  let sel = null;
  let busy = false;
  let redArr = null;
  let greenArr = null;
  let drag = null;
  let rightDrag = null;
  let arrowFrom = null;
  let userArrows = [];
  let lastTap = null;
  let pendingWrong = null;
  const LS_SOUND_KEY = 'hippo_pwa_sound_v1';
  let controlsOpen = false;
  let soundOn = true;
  try {
    soundOn = localStorage.getItem(LS_SOUND_KEY) !== '0';
  } catch (_) {}
  let audioCtx = null;
  let arrowAnimId = null;
  const DOUBLE_TAP_MS = 450;

  const el = (id) => document.getElementById(id);

  function unlockAudio() {
    if (!soundOn) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  }

  function playMoveSound() {
    if (!soundOn) return;
    try {
      unlockAudio();
      const ctx = audioCtx;
      if (!ctx) return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(185, t);
      osc.frequency.exponentialRampToValueAtTime(92, t + 0.036);

      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(680, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.044);

      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.048);

      const len = Math.floor(ctx.sampleRate * 0.014);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bpf = ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.setValueAtTime(1150, t);
      bpf.Q.setValueAtTime(2.0, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.06, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.014);
      noise.connect(bpf);
      bpf.connect(ng);
      ng.connect(ctx.destination);
      noise.start(t);
    } catch (_) {}
  }

  function playSoftHaptic() {
    if (navigator.vibrate) {
      try { navigator.vibrate(8); } catch (_) {}
    }
  }

  function setBusy(v) {
    busy = v;
    const sEl = el('strat-sel');
    if (sEl) sEl.disabled = v;
  }

  function setStatus(txt, cls) {
    const s = el('status');
    if (!txt) {
      s.textContent = '';
      s.className = 'status hidden';
      return;
    }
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

  function sqPos(sq) {
    const f = sq.charCodeAt(0) - 97;
    const r = parseInt(sq[1], 10) - 1;
    const fl = state.side === 'black';
    return [fl ? 7 - f : f, fl ? r : 7 - r];
  }

  function sqCenter(sq) {
    const [col, row] = sqPos(sq);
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

  function drawArrows(opts = {}) {
    if (arrowAnimId) {
      cancelAnimationFrame(arrowAnimId);
      arrowAnimId = null;
    }
    const svg = el('arrows');
    svg.innerHTML = `<defs>
      <marker id='ah-red' markerWidth='4' markerHeight='4' refX='2.5' refY='2' orient='auto'><polygon points='0 0, 4 2, 0 4' fill='rgba(185, 28, 28, 0.88)'/></marker>
      <marker id='ah-green' markerWidth='4' markerHeight='4' refX='2.5' refY='2' orient='auto'><polygon points='0 0, 4 2, 0 4' fill='rgba(22, 101, 52, 0.88)'/></marker>
      <marker id='ah-blue' markerWidth='4' markerHeight='4' refX='2.5' refY='2' orient='auto'><polygon points='0 0, 4 2, 0 4' fill='rgba(37, 99, 235, 0.88)'/></marker>
    </defs>`;
    const makeLine = (arr, color, id) => {
      if (!arr) return null;
      const [x1, y1] = sqCenter(arr[0]);
      const [x2, y2] = sqCenter(arr[1]);
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const ex = x2 - (dx / len) * 14;
      const ey = y2 - (dy / len) * 14;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', ex);
      line.setAttribute('y2', ey);
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '7');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('marker-end', `url(#${id})`);
      svg.appendChild(line);
      return { line, x1, y1, ex, ey };
    };
    for (const ua of userArrows) {
      makeLine([ua.from, ua.to], 'rgba(37, 99, 235, 0.78)', 'ah-blue');
    }
    const animItems = [];
    const rItem = makeLine(redArr, 'rgba(185, 28, 28, 0.82)', 'ah-red');
    const gItem = makeLine(greenArr, 'rgba(22, 101, 52, 0.82)', 'ah-green');
    if (opts && opts.animateAdvisor) {
      if (rItem) animItems.push(rItem);
      if (gItem) animItems.push(gItem);
    }
    if (animItems.length > 0) {
      const dur = 260;
      const start = performance.now();
      const setProgress = (p) => {
        const ease = 1 - Math.pow(1 - p, 3);
        const t = 0.08 + 0.92 * ease;
        const op = Math.min(1, p * 4);
        for (const it of animItems) {
          it.line.setAttribute('x2', (it.x1 + (it.ex - it.x1) * t).toFixed(2));
          it.line.setAttribute('y2', (it.y1 + (it.ey - it.y1) * t).toFixed(2));
          it.line.style.opacity = String(op);
        }
      };
      setProgress(0);
      const step = (now) => {
        const p = Math.min(1, (now - start) / dur);
        setProgress(p);
        if (p < 1) {
          arrowAnimId = requestAnimationFrame(step);
        } else {
          for (const it of animItems) it.line.style.opacity = '';
          arrowAnimId = null;
        }
      };
      arrowAnimId = requestAnimationFrame(step);
    }
  }

  function updateSettingsSummary() {
    el('settings-summary').textContent = 'Настройки';
  }

  function applyControlsCollapse() {
    const body = el('controls-body');
    const btn = el('btn-settings');
    if (!body || !btn) return;
    body.classList.toggle('collapsed', !controlsOpen);
    btn.setAttribute('aria-expanded', controlsOpen ? 'true' : 'false');
    const chev = btn.querySelector('.settings-chev');
    if (chev) chev.textContent = controlsOpen ? '▴' : '▾';
  }

  function renderCats() {
    const selEl = el('cat-sel');
    if (!state) return;
    const c = state.counts || { clean: 0, exceptions: 0 };
    const sig = `${c.clean}|${c.exceptions}`;
    if (selEl.dataset.sig !== sig) {
      const opts = [
        { id: 'CLEAN', label: `Без исключений (${c.clean})` },
        { id: 'EXCEPTIONS', label: `Только исключения (${c.exceptions})` },
        { id: 'FULL', label: 'Полноценная партия (с 1 хода)' }
      ];
      selEl.innerHTML = '';
      for (const o of opts) {
        const opt = document.createElement('option');
        opt.value = o.id;
        opt.textContent = o.label;
        selEl.appendChild(opt);
      }
      selEl.dataset.sig = sig;
    }
    selEl.value = state.cat || 'CLEAN';
  }

  function renderStrats() {
    const row = el('strat-row');
    const selEl = el('strat-sel');
    const metaEl = el('strat-meta');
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
        const shortName = String(p.label || p.id).split('|')[0].trim();
        const ordPrev = Array.isArray(p.order) && p.order.length ? p.order.slice(0, 6).join(' ') : '';
        const rCnt = p.rules ? Object.values(p.rules).filter(Boolean).length : 0;
        const tauTxt = p.tauCp >= 90000 ? 'L0' : `${(p.mode || 'L2').slice(0, 2)} τ=${(p.tauCp / 100).toFixed(2)}` + (typeof p.tauLossCp === 'number' ? `/L${(p.tauLossCp / 100).toFixed(2)}` : '');
        const rTxt = rCnt ? `, ${rCnt}R` : '';
        opt.textContent = ordPrev ? `${shortName} — ${ordPrev}… (${tauTxt}${rTxt})` : p.label;
        selEl.appendChild(opt);
      }
      selEl.dataset.sig = sig;
    }
    selEl.value = state.active_strategy_id || state.strategy_presets[0].id;
    if (metaEl) {
      const spec = state.formal_spec || {};
      const ordPairs = state.order_tokens || [];
      const ordLine = ordPairs.map((p) => p[0]).join(' → ');
      const ruleLabels = { recap: 'отыгрыш', lock_g: 'замок h/g', oo_open: '0-0', punish: 'сруб фигуры', trade_inv: 'размен 4-го ряда', anti_push: 'анти-e5/d5', f_guard: 'защита f7/f2' };
      const activeRules = Object.keys(ruleLabels).filter((k) => spec.rules && spec.rules[k]).map((k) => ruleLabels[k]);
      const rulesStr = activeRules.length ? ` • Правила: ${activeRules.join(', ')}` : ' • Без доп. правил';
      const sideLbl = state.side === 'black' ? 'Чёрными' : 'Белыми';
      metaEl.textContent = ordLine ? `${sideLbl}: ${ordLine}${rulesStr}` : '';
    }
  }

  function renderMoves() {
    const card = el('moves-card');
    const hasMoves = Array.isArray(state.history) && state.history.length > 0;
    if (card) card.classList.toggle('hidden', !hasMoves);
    const mvEl = el('moves');
    mvEl.innerHTML = '';
    const logMap = new Map();
    if (Array.isArray(state.move_log)) {
      for (const item of state.move_log) {
        logMap.set(item.histIdx, item);
      }
    }
    for (let i = 0; i < state.history.length; i++) {
      const span = document.createElement('span');
      span.className = 'mv-item';
      span.textContent = state.history[i];
      const item = logMap.get(i);
      if (item) {
        const tip = item.loss > 0.40 && item.bestSan
          ? `${item.label} (−${item.loss.toFixed(2)} п., лучше ${item.bestSan})`
          : `${item.label} (потеря ${item.loss.toFixed(2)} п.)`;
        span.title = tip;
        if (item.badge) {
          const b = document.createElement('span');
          b.className = 'mv-badge mv-b-' + item.grade;
          b.textContent = item.badge;
          span.appendChild(b);
        }
      }
      mvEl.appendChild(span);
    }
    mvEl.scrollTop = mvEl.scrollHeight;
  }

  function renderSummary() {
    const box = el('summary-box');
    const sm = state.summary;
    const show = Boolean(state.done && sm && sm.total > 0);
    box.classList.toggle('hidden', !show);
    if (!show) return;

    el('g-best').textContent = sm.counts.best || 0;
    el('g-good').textContent = sm.counts.good || 0;
    el('g-inacc').textContent = sm.counts.inaccuracy || 0;
    el('g-mistake').textContent = sm.counts.mistake || 0;
    const oldHead = box.querySelector('.summary-head');
    if (oldHead) oldHead.remove();
    el('g-blunder').textContent = sm.counts.blunder || 0;
    const accEl = el('g-acc');
    if (accEl) accEl.textContent = `${sm.accuracy}%`;
  }

  function renderCompass() {
    if (!state) return;
    const algoDetails = el('algo-details');
    const isSparring = state.phase === 'sparring';
    algoDetails.classList.toggle('hidden', isSparring);

    const modeBtn = el('mode-btn');
    modeBtn.textContent = state.strict ? 'Режим: Формула' : 'Режим: Свободно';
    modeBtn.classList.toggle('active', !!state.strict);
    modeBtn.disabled = isSparring;

    if (isSparring) return;

    const r = state.algo_rule || '';
    const ord = state.order_tokens || [];
    const played = new Set(state.played_ucis || []);
    const stepMatch = r.startsWith('R2_ORDER_') ? parseInt(r.split('_')[2], 10) : 0;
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
      const parts = [];
      if (tr.isRescue) {
        parts.push(`Спасение Stockfish: по формуле ${tr.algoSan} теряет ${tr.lossVsRescue.toFixed(2)} п. → выбран ${tr.chosenSan}`);
      } else if (tr.inCheck) {
        parts.push(`На доске ШАХ: лучший выход ${tr.chosenSan || tr.chosenUci}`);
      } else if (tr.mode === 'L0_BLIND') {
        parts.push(`Строгий порядок: следующий ход ${tr.chosenSan || tr.chosenUci}`);
      } else if (Array.isArray(tr.tested) && tr.tested.length > 0) {
        const items = tr.tested.map((t) => {
          if (tr.mode === 'L1_SELF_INVARIANT') {
            return t.delta <= 5
              ? `${t.tok} (материал цел ✓)`
              : `${t.tok} (${t.pass ? 'потеря' : 'теряет'} ${(t.delta / 100).toFixed(2)} п. ${t.pass ? '✓' : '✗'})`;
          }
          return t.delta <= 5
            ? `${t.tok} (не хуже лучшего ✓)`
            : `${t.tok} (хуже на ${(t.delta / 100).toFixed(2)} п. ${t.pass ? '✓' : '✗'})`;
        });
        parts.push('Проверка списка: ' + items.join(', '));
        if (tr.chosenSan) parts.push(`Выбран ход: ${tr.chosenSan}`);
      } else if (tr.allStepsDone) {
        parts.push(`Все ходы списка сделаны — лучший ход: ${tr.chosenSan || tr.chosenUci}`);
      }
      if (parts.length > 0) {
        trEl.textContent = parts.join(' | ');
        trEl.classList.remove('hidden');
      } else {
        trEl.textContent = '';
        trEl.classList.add('hidden');
      }
    } else {
      trEl.textContent = '';
      trEl.classList.add('hidden');
    }
  }

  function hidePromoPicker() {
    const ov = el('promo-overlay');
    ov.innerHTML = '';
    ov.classList.add('hidden');
  }

  function showPromoPicker(matches, animUser) {
    const ov = el('promo-overlay');
    ov.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'promo-box';
    const isWhite = state.side === 'white';
    const sorted = [5, 4, 3, 2].map((pt) => matches.find((m) => m.promo === pt)).filter(Boolean);
    for (const m of sorted) {
      const ch = PROMO_CHAR_MAP[m.promo] || 'Q';
      const pieceKey = isWhite ? ch : ch.toLowerCase();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'promo-btn';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 45 45');
      svg.innerHTML = PIECE_SVG[pieceKey];
      btn.appendChild(svg);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        hidePromoPicker();
        sendMoveUci(m.uci, animUser);
      });
      box.appendChild(btn);
    }
    ov.appendChild(box);
    ov.classList.remove('hidden');
  }

  function renderMetaOnly() {
    if (!state) return;
    const sideTxt = state.side === 'black' ? 'Чёрные' : 'Белые';
    const tInfo = state.phase === 'sparring'
      ? `Партия • Ход ${state.move_num}`
      : (state.task_total > 0 ? `Задача ${state.task_num}/${state.task_total}` : 'Свободный дебют');
    el('stats').textContent = `${tInfo} • ${sideTxt} vs ${state.elo} • Серия: ${state.streak}`;

    const ev = state.cur_eval || 0;
    const evalRow = el('eval-row');
    if (evalRow) {
      const barEl = evalRow.querySelector('.eval-bar');
      const fillEl = el('eval-fill');
      const valEl = el('eval-val');
      const pct = Math.abs(ev) >= 18 ? (ev > 0 ? 100 : 0) : Math.max(4, Math.min(96, 50 + 50 * Math.tanh(ev / 3.5)));
      barEl.classList.toggle('side-black', state.side === 'black');
      fillEl.style.width = pct.toFixed(1) + '%';
      valEl.textContent = Math.abs(ev) >= 18 ? (ev > 0 ? '+Мат' : '−Мат') : ((ev > 0 ? '+' : '') + ev.toFixed(2));
      valEl.className = 'eval-val' + (ev >= 0.40 ? ' pos' : (ev <= -0.80 ? ' neg' : ''));
    }

    renderMoves();
    renderSummary();

    el('btn-undo').disabled = !state.can_undo;
    el('btn-next').classList.toggle('primary', !!state.done);
    el('btn-hint').disabled = !!state.done;
    el('btn-play-on').classList.toggle('hidden', !state.can_play_on);

    const forceBtn = el('btn-force-move');
    if (forceBtn) {
      if (pendingWrong && !state.done) {
        forceBtn.textContent = `Сыграть мой ход (${pendingWrong.san})`;
        forceBtn.classList.remove('hidden');
      } else {
        forceBtn.classList.add('hidden');
      }
    }

    if (el('pref-sel')) {
      el('pref-sel').value = pref;
    }
    if (el('elo-sel') && state.elo_pref) {
      el('elo-sel').value = state.elo_pref;
    }
    renderStrats();
    renderCats();
    renderCompass();
    renderSoundBtn();
    updateSettingsSummary();
  }

  function renderSoundBtn() {
    const sb = el('sound-btn');
    if (!sb) return;
    sb.textContent = soundOn ? 'Звук: Вкл' : 'Звук: Выкл';
    sb.classList.toggle('active', soundOn);
  }

  function captureBoardSnapshot(fen, side) {
    if (!fen) return null;
    const board = parseFenPieces(fen);
    const fl = side === 'black';
    const items = [];
    for (const sq of Object.keys(board)) {
      const f = sq.charCodeAt(0) - 97;
      const r = parseInt(sq[1], 10) - 1;
      items.push({
        ch: board[sq],
        col: fl ? 7 - f : f,
        row: fl ? r : 7 - r
      });
    }
    return items;
  }

  function animateBoardMorph(prevSnap, board, grid, durMs) {
    if (!prevSnap || prevSnap.length === 0 || durMs <= 0) return;
    const rect = el('board-box').getBoundingClientRect();
    const sqSize = rect.width / 8;
    if (!sqSize) return;

    const newItems = [];
    for (const sq of Object.keys(board)) {
      const [col, row] = sqPos(sq);
      newItems.push({ ch: board[sq], sq, col, row });
    }

    const usedNew = new Set();
    const usedOld = new Set();
    const matchedFrom = new Map();

    for (let i = 0; i < newItems.length; i++) {
      for (let j = 0; j < prevSnap.length; j++) {
        if (usedOld.has(j)) continue;
        if (newItems[i].ch === prevSnap[j].ch && newItems[i].col === prevSnap[j].col && newItems[i].row === prevSnap[j].row) {
          usedNew.add(i);
          usedOld.add(j);
          matchedFrom.set(i, prevSnap[j]);
          break;
        }
      }
    }

    const cands = [];
    for (let i = 0; i < newItems.length; i++) {
      if (usedNew.has(i)) continue;
      for (let j = 0; j < prevSnap.length; j++) {
        if (usedOld.has(j)) continue;
        if (newItems[i].ch === prevSnap[j].ch) {
          const dx = prevSnap[j].col - newItems[i].col;
          const dy = prevSnap[j].row - newItems[i].row;
          cands.push([dx * dx + dy * dy, i, j]);
        }
      }
    }
    cands.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of cands) {
      if (usedNew.has(i) || usedOld.has(j)) continue;
      usedNew.add(i);
      usedOld.add(j);
      matchedFrom.set(i, prevSnap[j]);
    }

    const moveEls = [];
    const fadeInEls = [];
    for (let i = 0; i < newItems.length; i++) {
      const item = newItems[i];
      const pEl = grid.querySelector(`[data-sq="${item.sq}"] .piece`);
      if (!pEl) continue;
      const old = matchedFrom.get(i);
      if (old) {
        const dx = (old.col - item.col) * sqSize;
        const dy = (old.row - item.row) * sqSize;
        if (dx !== 0 || dy !== 0) {
          pEl.style.transition = 'none';
          pEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
          pEl.style.zIndex = '4';
          moveEls.push(pEl);
        }
      } else {
        pEl.style.transition = 'none';
        pEl.style.opacity = '0';
        pEl.style.transform = 'scale(0.55)';
        pEl.style.zIndex = '4';
        fadeInEls.push(pEl);
      }
    }

    const dragLayer = el('drag-layer');
    const fadeOutEls = [];
    for (let j = 0; j < prevSnap.length; j++) {
      if (usedOld.has(j)) continue;
      const old = prevSnap[j];
      const wrap = document.createElement('div');
      wrap.style.position = 'absolute';
      wrap.style.left = (old.col * sqSize) + 'px';
      wrap.style.top = (old.row * sqSize) + 'px';
      wrap.style.width = sqSize + 'px';
      wrap.style.height = sqSize + 'px';
      wrap.style.display = 'flex';
      wrap.style.alignItems = 'center';
      wrap.style.justifyContent = 'center';
      wrap.style.transition = 'none';
      wrap.style.opacity = '1';
      wrap.style.transform = 'scale(1)';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 45 45');
      svg.setAttribute('class', 'piece');
      svg.innerHTML = PIECE_SVG[old.ch];
      wrap.appendChild(svg);
      dragLayer.appendChild(wrap);
      fadeOutEls.push(wrap);
    }

    if (moveEls.length === 0 && fadeInEls.length === 0 && fadeOutEls.length === 0) return;

    void grid.offsetWidth;
    requestAnimationFrame(() => {
      for (const pEl of moveEls) {
        pEl.style.transition = `transform ${durMs}ms cubic-bezier(0.22, 1, 0.36, 1)`;
        pEl.style.transform = 'translate3d(0, 0, 0)';
      }
      for (const pEl of fadeInEls) {
        pEl.style.transition = `transform ${Math.min(280, durMs)}ms ease-out, opacity ${Math.min(260, durMs)}ms ease-out`;
        pEl.style.opacity = '1';
        pEl.style.transform = 'scale(1)';
      }
      for (const wEl of fadeOutEls) {
        wEl.style.transition = `transform ${Math.min(240, durMs)}ms ease-in, opacity ${Math.min(220, durMs)}ms ease-in`;
        wEl.style.opacity = '0';
        wEl.style.transform = 'scale(0.55)';
      }
    });
    setTimeout(() => {
      for (const pEl of moveEls) {
        if (pEl.isConnected) { pEl.style.zIndex = ''; pEl.style.transition = ''; pEl.style.transform = ''; }
      }
      for (const pEl of fadeInEls) {
        if (pEl.isConnected) { pEl.style.zIndex = ''; pEl.style.transition = ''; pEl.style.opacity = ''; pEl.style.transform = ''; }
      }
      for (const wEl of fadeOutEls) {
        if (wEl.isConnected) wEl.remove();
      }
    }, durMs + 50);
  }

  function animateBoardMove(board, grid, animMove, durMs) {
    if (!animMove || !animMove[0] || !animMove[1] || durMs <= 0) return;
    const [fromSq, toSq] = animMove;
    const pairs = [[fromSq, toSq]];
    const movedPiece = board[toSq];
    if (movedPiece === 'K' || movedPiece === 'k') {
      const ff = fromSq.charCodeAt(0) - 97;
      const tf = toSq.charCodeAt(0) - 97;
      if (Math.abs(ff - tf) === 2) {
        const rk = toSq[1];
        if (tf === 6) pairs.push(['h' + rk, 'f' + rk]);
        else if (tf === 2) pairs.push(['a' + rk, 'd' + rk]);
      }
    }

    const rect = el('board-box').getBoundingClientRect();
    const sqSize = rect.width / 8;
    if (!sqSize) return;

    const animEls = [];
    for (const [fSq, tSq] of pairs) {
      const pEl = grid.querySelector(`[data-sq="${tSq}"] .piece`);
      if (!pEl) continue;
      const [fc, fr] = sqPos(fSq);
      const [tc, tr] = sqPos(tSq);
      const dx = (fc - tc) * sqSize;
      const dy = (fr - tr) * sqSize;
      pEl.style.transition = 'none';
      pEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      pEl.style.zIndex = '4';
      animEls.push(pEl);
    }
    if (animEls.length === 0) return;

    void grid.offsetWidth;
    requestAnimationFrame(() => {
      for (const pEl of animEls) {
        pEl.style.transition = `transform ${durMs}ms cubic-bezier(0.22, 1, 0.36, 1)`;
        pEl.style.transform = 'translate3d(0, 0, 0)';
      }
    });
    setTimeout(() => {
      for (const pEl of animEls) {
        if (pEl.isConnected) {
          pEl.style.zIndex = '';
          pEl.style.transition = '';
        }
      }
    }, durMs + 40);
  }

  function render(opts = {}) {
    if (!state) return;
    hidePromoPicker();
    if (!drag) el('drag-layer').innerHTML = '';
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
    drawArrows({ animateAdvisor: !!(opts && opts.animateAdvisor) });
    if (opts && opts.morphFrom) {
      animateBoardMorph(opts.morphFrom, board, grid, opts.animDur || 380);
    } else if (opts && opts.animMove) {
      animateBoardMove(board, grid, opts.animMove, opts.animDur || 180);
    }
    renderMetaOnly();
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

  async function sendMoveUci(uci, animUser = false) {
    unlockAudio();
    setBusy(true);
    sel = null;
    arrowFrom = null;
    let stepped = false;
    const onStep = (quickState, animMove) => {
      stepped = true;
      redArr = null;
      greenArr = null;
      userArrows = [];
      lastTap = null;
      pendingWrong = null;
      state = quickState;
      playMoveSound();
      playSoftHaptic();
      render({ animMove, animDur: animMove ? (animMove[0] === uci.slice(0, 2) ? 120 : 185) : 0 });
    };
    const data = await trainer.submitMove(uci, false, onStep, animUser);
    setBusy(false);
    if (!data.ok) {
      redArr = data.red_arrow || null;
      greenArr = data.green_arrow || null;
      state.streak = data.streak;
      pendingWrong = data.rejected_uci ? { uci: data.rejected_uci, san: data.rejected_san } : null;
      setStatus(data.status, 'err');
      render({ animateAdvisor: true });
      return;
    }
    redArr = null;
    greenArr = null;
    userArrows = [];
    lastTap = null;
    pendingWrong = null;
    const sameBoard = stepped && state && state.fen === data.fen;
    state = data;
    setStatus(data.status, data.done ? 'ok' : '');
    if (sameBoard) renderMetaOnly();
    else render();
  }

  function tryMoveSquares(fromSq, toSq, animUser = false) {
    const matches = state.legal.filter((m) => m.from === fromSq && m.to === toSq);
    if (matches.length === 0) return;
    if (matches.length === 1) {
      sendMoveUci(matches[0].uci, animUser);
      return;
    }
    showPromoPicker(matches, animUser);
  }

  async function newGame(action, catOverride, bypassBusy = false) {
    if (busy && !bypassBusy) return;
    setBusy(true);
    const prevSnap = state ? captureBoardSnapshot(state.fen, state.side) : null;
    const morphMs = prevSnap ? 395 : 0;
    sel = null;
    arrowFrom = null;
    lastTap = null;
    pendingWrong = null;
    redArr = null;
    greenArr = null;
    userArrows = [];
    let stepped = false;
    const onStep = (quickState, animMove) => {
      const firstStep = !stepped;
      stepped = true;
      state = quickState;
      setStatus('', '');
      if (firstStep && prevSnap) {
        render({ morphFrom: prevSnap, animDur: 380 });
      } else {
        if (animMove) {
          playMoveSound();
          playSoftHaptic();
        }
        render({ animMove, animDur: 185 });
      }
    };
    const data = await trainer.newGame(pref, typeof catOverride === 'string' ? catOverride : (el('cat-sel').value || 'CLEAN'), action || 'next', onStep, morphMs, (msg) => setStatus(msg));
    setBusy(false);
    const sameBoard = stepped && state && state.fen === data.fen;
    state = data;
    setStatus(data.status, '');
    if (sameBoard) renderMetaOnly();
    else render();
  }

  function setupEvents() {
    const box = el('board-box');
    const promoOv = el('promo-overlay');

    promoOv.addEventListener('pointerdown', (e) => {
      if (e.target === promoOv) {
        e.stopPropagation();
        hidePromoPicker();
      }
    });

    box.addEventListener('contextmenu', (e) => e.preventDefault());

    box.addEventListener('pointerdown', (e) => {
      if (busy || !state || !promoOv.classList.contains('hidden')) return;
      const sq = sqFromClientPoint(e.clientX, e.clientY);
      if (!sq) return;

      if (e.button === 2) {
        e.preventDefault();
        rightDrag = { from: sq, pointerId: e.pointerId };
        try { box.setPointerCapture(e.pointerId); } catch (_) {}
        return;
      }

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
        tryMoveSquares(sel, sq, true);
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
      if (rightDrag && e.pointerId === rightDrag.pointerId) {
        const rd = rightDrag;
        rightDrag = null;
        if (e.type !== 'pointercancel') {
          const toSq = sqFromClientPoint(e.clientX, e.clientY);
          if (toSq && toSq !== rd.from) {
            toggleUserArrow(rd.from, toSq);
            drawArrows();
          }
        }
        return;
      }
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
          tryMoveSquares(curDrag.from, toSq, false);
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

    el('btn-settings').addEventListener('click', () => {
      controlsOpen = !controlsOpen;
      applyControlsCollapse();
    });

    el('pref-sel').addEventListener('change', (e) => {
      if (busy) return;
      pref = e.target.value || 'random';
      newGame('reset');
    });

    el('strat-sel').addEventListener('change', async (e) => {
      if (busy) return;
      setBusy(true);
      setStatus('Переключение стратегии...');
      const prevSnap = state ? captureBoardSnapshot(state.fen, state.side) : null;
      const morphMs = prevSnap ? 395 : 0;
      sel = null;
      arrowFrom = null;
      lastTap = null;
      pendingWrong = null;
      redArr = null;
      greenArr = null;
      userArrows = [];
      let stepped = false;
      const onStep = (quickState, animMove) => {
        const firstStep = !stepped;
        stepped = true;
        state = quickState;
        setStatus('', '');
        if (firstStep && prevSnap) {
          render({ morphFrom: prevSnap, animDur: 380 });
        } else {
          if (animMove) {
            playMoveSound();
            playSoftHaptic();
          }
          render({ animMove, animDur: 185 });
        }
      };
      const data = await trainer.setStrategy(e.target.value, onStep, morphMs, (msg) => setStatus(msg));
      setBusy(false);
      const sameBoard = stepped && state && state.fen === data.fen;
      state = data;
      setStatus(data.status, '');
      if (sameBoard) renderMetaOnly();
      else render();
    });

    el('cat-sel').addEventListener('change', (e) => {
      if (!busy) newGame('reset', e.target.value);
    });

    el('elo-sel').addEventListener('change', (e) => {
      if (!state) return;
      const res = trainer.setEloPref(e.target.value);
      state.elo = res.elo;
      state.elo_pref = res.elo_pref;
      updateSettingsSummary();
      const sideTxt = state.side === 'black' ? 'Чёрные' : 'Белые';
      const tInfo = state.phase === 'sparring'
        ? `Партия • Ход ${state.move_num}`
        : (state.task_total > 0 ? `Задача ${state.task_num}/${state.task_total}` : 'Свободный дебют');
      el('stats').textContent = `${tInfo} • ${sideTxt} vs ${state.elo} • Серия: ${state.streak}`;
    });

    document.addEventListener('pointerdown', unlockAudio, { passive: true });

    el('mode-btn').addEventListener('click', () => {
      if (busy || !state || state.phase === 'sparring') return;
      const res = trainer.setStrict(!state.strict);
      state.strict = res.strict;
      renderCompass();
      updateSettingsSummary();
    });

    el('sound-btn').addEventListener('click', () => {
      soundOn = !soundOn;
      try { localStorage.setItem(LS_SOUND_KEY, soundOn ? '1' : '0'); } catch (_) {}
      renderSoundBtn();
      if (soundOn) playMoveSound();
    });

    el('btn-replay').addEventListener('click', () => newGame('replay'));
    el('btn-next').addEventListener('click', () => newGame('next'));

    el('btn-undo').addEventListener('click', async () => {
      if (busy || !state || !state.can_undo) return;
      setBusy(true);
      const prevSnap = captureBoardSnapshot(state.fen, state.side);
      sel = null; arrowFrom = null; lastTap = null; pendingWrong = null; redArr = null; greenArr = null; userArrows = [];
      state = await trainer.undo();
      setBusy(false);
      setStatus(state.status, '');
      render({ morphFrom: prevSnap, animDur: 280 });
    });

    el('btn-hint').addEventListener('click', async () => {
      if (busy || !state || state.done) return;
      setBusy(true);
      const data = await trainer.getHint();
      setBusy(false);
      greenArr = data.green_arrow || null;
      setStatus(data.status, '');
      drawArrows({ animateAdvisor: true });
    });

    el('btn-play-on').addEventListener('click', async () => {
      if (busy || !state) return;
      unlockAudio();
      setBusy(true);
      sel = null; arrowFrom = null; lastTap = null; pendingWrong = null; redArr = null; greenArr = null; userArrows = [];
      let stepped = false;
      const onStep = (quickState, animMove) => {
        stepped = true;
        state = quickState;
        setStatus('', '');
        if (animMove) {
          playMoveSound();
          playSoftHaptic();
        }
        render({ animMove, animDur: 185 });
      };
      const data = await trainer.continueSparring(onStep);
      setBusy(false);
      const sameBoard = stepped && state && state.fen === data.fen;
      state = data;
      setStatus(data.status, data.done ? 'ok' : '');
      if (sameBoard) renderMetaOnly();
      else render();
    });

    el('btn-force-move').addEventListener('click', async () => {
      if (busy || !pendingWrong || !state || state.done) return;
      unlockAudio();
      const wrong = pendingWrong;
      pendingWrong = null;
      setBusy(true);
      sel = null;
      arrowFrom = null;
      let stepped = false;
      const onStep = (quickState, animMove) => {
        stepped = true;
        redArr = null;
        greenArr = null;
        userArrows = [];
        lastTap = null;
        state = quickState;
        setStatus('', '');
        playMoveSound();
        playSoftHaptic();
        render({ animMove, animDur: animMove ? (animMove[0] === wrong.uci.slice(0, 2) ? 120 : 185) : 0 });
      };
      const data = await trainer.forcePendingMove(onStep);
      setBusy(false);
      if (!data.ok) {
        pendingWrong = data.rejected_uci ? { uci: data.rejected_uci, san: data.rejected_san } : wrong;
        redArr = data.red_arrow || null;
        greenArr = data.green_arrow || null;
        setStatus(data.status, 'err');
        render({ animateAdvisor: true });
        return;
      }
      redArr = null;
      greenArr = null;
      userArrows = [];
      lastTap = null;
      const sameBoard = stepped && state && state.fen === data.fen;
      state = data;
      setStatus(data.status, data.done ? 'ok' : '');
      if (sameBoard) renderMetaOnly();
      else render();
    });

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
    renderSoundBtn();
    applyControlsCollapse();
    setupEvents();
    setBusy(true);
    try {
      setStatus('Запуск локального Stockfish...');
      await engine.init();
      await trainer.initData((msg) => setStatus(msg));
      await newGame('reset', 'CLEAN', true);
    } catch (err) {
      setBusy(false);
      setStatus('Не удалось запустить Stockfish: ' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  boot();
})();
