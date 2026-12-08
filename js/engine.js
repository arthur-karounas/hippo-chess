(function (global) {
  'use strict';

  const CDN_FALLBACKS = [
    'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js',
    'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js',
    'https://unpkg.com/stockfish.js@10.0.2/stockfish.js'
  ];

  class StockfishEngine {
    constructor() {
      this.worker = null;
      this.readyPromise = null;
      this.queue = Promise.resolve();
      this.options = new Map();
      this.hasUciElo = false;
      this.eloMin = 1350;
      this.eloMax = 2850;
      this.hasSkillLevel = false;
      this.lastMultiPv = null;
      this.lastEloCfg = '__init__';
      this._lineListeners = [];
    }

    init() {
      if (this.readyPromise) return this.readyPromise;
      this.readyPromise = this._boot();
      return this.readyPromise;
    }

    async _createWorker() {
      // 1. Проверяем локальный vendor/assets.json или vendor/stockfish.js
      try {
        const resp = await fetch('./vendor/assets.json');
        if (resp.ok) {
          const cfg = await resp.json();
          if (cfg && cfg.entry) {
            return new Worker(cfg.entry);
          }
        }
      } catch (_) {}

      try {
        const resp = await fetch('./vendor/stockfish.js');
        if (resp.ok) {
          const txt = await resp.text();
          if (txt.length > 50000) {
            return new Worker('./vendor/stockfish.js');
          }
        }
      } catch (_) {}

      // 2. Фоллбэк: скачиваем через fetch (попадает в кэш Service Worker) и запускаем как Blob Worker
      let lastErr = null;
      for (const url of CDN_FALLBACKS) {
        try {
          const resp = await fetch(url);
          if (!resp.ok) continue;
          const code = await resp.text();
          if (code.length < 50000) continue;
          const blob = new Blob([code], { type: 'application/javascript' });
          return new Worker(URL.createObjectURL(blob));
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr || new Error('Не удалось загрузить Stockfish');
    }

    _onLine(cb) {
      this._lineListeners.push(cb);
      return () => {
        const idx = this._lineListeners.indexOf(cb);
        if (idx >= 0) this._lineListeners.splice(idx, 1);
      };
    }

    _send(cmd) {
      this.worker.postMessage(cmd);
    }

    _waitFor(predicate) {
      return new Promise((resolve) => {
        const off = this._onLine((line) => {
          if (predicate(line)) {
            off();
            resolve(line);
          }
        });
      });
    }

    async _boot() {
      this.worker = await this._createWorker();
      this.worker.onmessage = (e) => {
        const raw = typeof e.data === 'string' ? e.data : String(e.data || '');
        const lines = raw.split(/\r?\n/);
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const listeners = this._lineListeners.slice();
          for (const fn of listeners) fn(trimmed);
        }
      };

      const uciWait = this._waitFor((l) => l === 'uciok');
      const offOpt = this._onLine((line) => {
        if (line.startsWith('option name ')) {
          const nameMatch = line.match(/^option name (.+?) type (\S+)(.*)$/);
          if (nameMatch) {
            const name = nameMatch[1];
            const rest = nameMatch[3] || '';
            const minM = rest.match(/min (-?\d+)/);
            const maxM = rest.match(/max (-?\d+)/);
            this.options.set(name, {
              type: nameMatch[2],
              min: minM ? parseInt(minM[1], 10) : null,
              max: maxM ? parseInt(maxM[1], 10) : null
            });
          }
        }
      });
      this._send('uci');
      await uciWait;
      offOpt();

      this.hasUciElo = this.options.has('UCI_LimitStrength') && this.options.has('UCI_Elo');
      if (this.hasUciElo) {
        const eo = this.options.get('UCI_Elo');
        if (eo.min !== null) this.eloMin = eo.min;
        if (eo.max !== null) this.eloMax = eo.max;
      }
      this.hasSkillLevel = this.options.has('Skill Level');

      if (this.options.has('Hash')) {
        this._send('setoption name Hash value 32');
      }
      const readyWait = this._waitFor((l) => l === 'readyok');
      this._send('isready');
      await readyWait;
    }

    enqueue(taskFn) {
      const run = this.queue.then(() => taskFn());
      this.queue = run.catch(() => {});
      return run;
    }

    async newGame() {
      await this.init();
      return this.enqueue(async () => {
        this._send('ucinewgame');
        const readyWait = this._waitFor((l) => l === 'readyok');
        this._send('isready');
        await readyWait;
      });
    }

    async _configure(elo, multipv) {
      const eloKey = elo === null ? 'full' : String(elo);
      if (eloKey !== this.lastEloCfg) {
        if (elo === null) {
          if (this.hasUciElo) this._send('setoption name UCI_LimitStrength value false');
          if (this.hasSkillLevel) this._send('setoption name Skill Level value 20');
        } else {
          if (this.hasUciElo) {
            const clamped = Math.max(this.eloMin, Math.min(this.eloMax, elo));
            this._send('setoption name UCI_LimitStrength value true');
            this._send('setoption name UCI_Elo value ' + clamped);
          } else if (this.hasSkillLevel) {
            const skill = elo <= 1500 ? 3 : (elo <= 1800 ? 7 : 11);
            this._send('setoption name Skill Level value ' + skill);
          }
        }
        this.lastEloCfg = eloKey;
      }
      if (this.lastMultiPv !== multipv && this.options.has('MultiPV')) {
        this._send('setoption name MultiPV value ' + multipv);
        this.lastMultiPv = multipv;
      }
    }

    async analyse(fen, opts = {}) {
      await this.init();
      const depth = opts.depth || null;
      const movetime = opts.movetime || null;
      const multipv = opts.multipv || 1;
      const searchmoves = opts.searchmoves || null;
      const elo = opts.elo !== undefined ? opts.elo : null;

      return this.enqueue(async () => {
        await this._configure(elo, multipv);
        const readyWait = this._waitFor((l) => l === 'readyok');
        this._send('isready');
        await readyWait;

        const pvMap = new Map();
        let bestmove = null;

        const bmWait = this._waitFor((line) => {
          if (line.startsWith('info ')) {
            const pvIdx = line.indexOf(' pv ');
            if (pvIdx === -1) return false;
            const dM = line.match(/\bdepth (\d+)/);
            const mpvM = line.match(/\bmultipv (\d+)/);
            const scM = line.match(/\bscore (cp|mate) (-?\d+)/);
            if (!scM) return false;

            const dVal = dM ? parseInt(dM[1], 10) : 0;
            const mpv = mpvM ? parseInt(mpvM[1], 10) : 1;
            const isBound = line.includes('upperbound') || line.includes('lowerbound');
            const prev = pvMap.get(mpv);
            if (prev && (prev.depth > dVal || (prev.depth === dVal && !prev.isBound && isBound))) {
              return false;
            }

            let scoreCp = 0;
            const rawNum = parseInt(scM[2], 10);
            if (scM[1] === 'cp') {
              scoreCp = rawNum;
            } else {
              scoreCp = rawNum > 0 ? (2000 - rawNum) : -(2000 + Math.abs(rawNum));
            }
            const pvStr = line.slice(pvIdx + 4).trim();
            const pv = pvStr ? pvStr.split(/\s+/) : [];
            pvMap.set(mpv, { depth: dVal, isBound, scoreCp, pv });
            return false;
          }
          if (line.startsWith('bestmove ')) {
            const parts = line.split(/\s+/);
            bestmove = (parts[1] && parts[1] !== '(none)') ? parts[1] : null;
            return true;
          }
          return false;
        });

        this._send('position fen ' + fen);
        let goCmd = 'go';
        if (depth) goCmd += ' depth ' + depth;
        if (movetime) goCmd += ' movetime ' + movetime;
        if (searchmoves && searchmoves.length > 0) {
          goCmd += ' searchmoves ' + searchmoves.join(' ');
        }
        this._send(goCmd);
        await bmWait;

        const infos = [];
        const keys = Array.from(pvMap.keys()).sort((a, b) => a - b);
        for (const k of keys) {
          const item = pvMap.get(k);
          infos.push({ pv: item.pv, scoreCpSideToMove: item.scoreCp });
        }
        if (infos.length === 0 && bestmove) {
          infos.push({ pv: [bestmove], scoreCpSideToMove: 0 });
        }
        return { bestmove, infos };
      });
    }
  }

  function evalCp(info, boardTurn, povColor) {
    if (!info) return 0;
    const raw = info.scoreCpSideToMove || 0;
    const pov = (boardTurn === povColor) ? raw : -raw;
    return Number((pov / 100.0).toFixed(2));
  }

  global.HippoEngine = {
    StockfishEngine,
    evalCp
  };
})(window);
