(function (global) {
  'use strict';

  const C = global.HippoChess;
  const R = global.HippoRules;
  const E = global.HippoEngine;

  const OPEN_CFG = {
    JUDGE_DEPTH: 8,
    SEARCH_DEPTH: 7,
    SPAR_TIME_MS: 35,
    TARGET_MOVES: 10,
    MAX_LOSS_VS_ALGO: 0.65,
    MAX_LOSS_VS_BEST: 0.85,
    RESCUE_GAP: 1.50,
    RESCUE_SCAN_DEPTH: 5
  };

  const PLAY_CFG = {
    JUDGE_DEPTH: 7,
    OPP_TIME_MS: 45,
    FULL_TIME_MS: 95
  };

  const LS_STREAK_KEY = 'hippo_pwa_streak_v1';
  const LS_SCAN_KEY = 'hippo_pwa_scans_v1';

  function sleep(ms) {
    return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
  }

  function classifyMove(uci, bestUci, bestCp, userCp) {
    const rawLoss = Math.max(0, Number((bestCp - userCp).toFixed(2)));
    let effLoss = rawLoss;
    if (bestCp >= 10 && userCp >= 6) {
      effLoss = Math.min(rawLoss, 0.45);
    } else if (bestCp <= -10 && userCp <= -10) {
      effLoss = Math.min(rawLoss, 0.45);
    }
    if (uci === bestUci || effLoss <= 0.10) {
      return { grade: 'best', label: 'Лучший', badge: '!', loss: effLoss, rawLoss };
    }
    if (effLoss <= 0.40) {
      return { grade: 'good', label: 'Хороший', badge: '', loss: effLoss, rawLoss };
    }
    if (effLoss <= 0.90) {
      return { grade: 'inaccuracy', label: 'Неточность', badge: '?!', loss: effLoss, rawLoss };
    }
    if (effLoss <= 2.00) {
      return { grade: 'mistake', label: 'Ошибка', badge: '?', loss: effLoss, rawLoss };
    }
    return { grade: 'blunder', label: 'Зевок', badge: '??', loss: effLoss, rawLoss };
  }

  class UnifiedTrainer {
    constructor(engine) {
      this.engine = engine;
      this.phase = 'opening';
      this.board = new C.Board();
      this.side = 'black';
      this.eloPref = 'random';
      this.elo = 1700;
      this.queue = [];
      this.playedUcis = new Set();
      this.history = [];
      this.moveLog = [];
      this.lastMove = null;
      this.undoStack = [];
      this.cleanGame = true;
      this.userDeviation = false;
      this.userMoves = 0;
      this.done = false;
      this.eval10 = 0.0;
      this.curEval = 0.0;
      this.strict = true;
      this.cat = 'CLEAN';
      this.sidePref = 'random';
      this.taskIdx = 0;
      this.taskTotal = 0;
      this.streak = this._loadStreak();
      this.pendingWrong = null;
      this.lastOppCapSq = null;
      this.useAltOrder = false;

      this.openCache = new Map();
      this.sparCache = new Map();
      this.scanCache = new Map();
    }

    _loadStreak() {
      try {
        return parseInt(localStorage.getItem(LS_STREAK_KEY) || '0', 10) || 0;
      } catch (_) {
        return 0;
      }
    }

    _saveStreak() {
      try {
        localStorage.setItem(LS_STREAK_KEY, String(this.streak));
      } catch (_) {}
    }

    _sideColor() {
      return this.side === 'black' ? C.BLACK : C.WHITE;
    }

    _pickElo() {
      if (this.eloPref === 'full') return null;
      if (this.eloPref !== 'random') {
        const parsed = parseInt(this.eloPref, 10);
        if (!Number.isNaN(parsed)) return parsed;
      }
      const elos = [1400, 1600, 1750, 1900, 2000];
      return elos[Math.floor(Math.random() * elos.length)];
    }

    _specScanKey() {
      const spec = R.PureFormalOpening.getSpec('opening');
      return spec.id + '|' + spec.mode + '|' + spec.tauCp + '|' + (spec.tauEarlyCp ?? spec.tauCp) + '|' + (spec.tauLossCp ?? 'N') + '|' + spec.qDepth + '|' + JSON.stringify(spec.rules || {}) + '|' + JSON.stringify(spec.altOrder || []) + '|' + spec.order.join(',') + '|v5';
    }

    _loadScanStore() {
      try {
        return JSON.parse(localStorage.getItem(LS_SCAN_KEY) || '{}') || {};
      } catch (_) {
        return {};
      }
    }

    _saveScanStore(store) {
      try {
        const keys = Object.keys(store);
        if (keys.length > 8) {
          for (const k of keys.slice(0, keys.length - 8)) delete store[k];
        }
        localStorage.setItem(LS_SCAN_KEY, JSON.stringify(store));
      } catch (_) {}
    }

    async _simulateOpeningGame(side, seedSetup, elo, altBranch) {
      const scol = side === 'black' ? C.BLACK : C.WHITE;
      const oppCol = !scol;
      const b = new C.Board();
      const played = new Set();
      const q = seedSetup.slice();
      const oppScript = [];
      const exList = [];
      let branched = false;
      let myMoves = 0;
      let lastCapSq = null;
      let useAltOrder = false;
      const hasAlt = Array.isArray(R.PureFormalOpening.getSpec('opening').altOrder);

      for (let ply = 1; ply <= 20; ply++) {
        if (b.isGameOver(true)) break;
        if (b.turn === scol) {
          const dec = R.PureFormalOpening.decide(b, side, played, lastCapSq, useAltOrder);
          let chosenM = dec.move;
          const rid = dec.ruleId || '';
          if (rid.startsWith('R1') || rid.startsWith('R3')) {
            exList.push({ fen: b.fen(), uci: C.moveUci(chosenM), rid });
          } else if (myMoves >= 2 && rid.startsWith('R2')) {
            const fen = b.fen();
            const algoUci = C.moveUci(chosenM);
            const bestRes = await this.engine.analyse(fen, { depth: OPEN_CFG.RESCUE_SCAN_DEPTH });
            const bInf = bestRes.infos && bestRes.infos[0];
            const bestUci = (bInf && bInf.pv && bInf.pv[0]) || bestRes.bestmove;
            if (bestUci && bestUci !== algoUci) {
              const bestCp = E.evalCp(bInf, b.turn, scol);
              const aRes = await this.engine.analyse(fen, { depth: OPEN_CFG.RESCUE_SCAN_DEPTH - 1, searchmoves: [algoUci] });
              const algoCp = E.evalCp(aRes.infos[0], b.turn, scol);
              if (bestCp - algoCp >= OPEN_CFG.RESCUE_GAP) {
                const mpvRes = await this.engine.analyse(fen, { depth: OPEN_CFG.RESCUE_SCAN_DEPTH, multipv: 3 });
                const picked = this._pickHippoRescueMove(b, side, mpvRes.infos, played);
                if (C.moveUci(picked.move) !== algoUci && picked.cp - algoCp >= OPEN_CFG.RESCUE_GAP) {
                  chosenM = picked.move;
                  exList.push({ fen, uci: C.moveUci(chosenM), rid: 'R0_SF_RESCUE' });
                }
              }
            }
          }
          b.push(chosenM);
          played.add(C.moveUci(chosenM));
          myMoves += 1;
          lastCapSq = null;
        } else {
          const legal = b.legalMoves();
          const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
          let om = null;
          while (q.length > 0) {
            const u = q.shift();
            if (lmap.has(u)) {
              const resBest = await this.engine.analyse(b.fen(), { depth: 3 });
              const resQ = await this.engine.analyse(b.fen(), { depth: 3, searchmoves: [u] });
              const bestCp = E.evalCp(resBest.infos[0], b.turn, oppCol);
              const qCp = E.evalCp(resQ.infos[0], b.turn, oppCol);
              if (bestCp - qCp <= 1.8) {
                om = lmap.get(u);
                break;
              }
              q.length = 0;
              break;
            }
          }
          if (!om) {
            if (altBranch && !branched) {
              const resM = await this.engine.analyse(b.fen(), { depth: 3, multipv: 2, elo });
              if (resM.infos.length > 1 && resM.infos[1].pv && resM.infos[1].pv[0] && lmap.has(resM.infos[1].pv[0])) {
                const c0 = E.evalCp(resM.infos[0], b.turn, oppCol);
                const c1 = E.evalCp(resM.infos[1], b.turn, oppCol);
                if (c0 - c1 <= 0.45) {
                  om = lmap.get(resM.infos[1].pv[0]);
                  branched = true;
                }
              }
              if (!om) {
                const bm0 = (resM.infos[0] && resM.infos[0].pv[0]) || resM.bestmove;
                om = (bm0 && lmap.get(bm0)) || legal[0];
              }
            } else {
              const r = await this.engine.analyse(b.fen(), { depth: 3, elo });
              const bm = (r.infos[0] && r.infos[0].pv[0]) || r.bestmove;
              om = (bm && lmap.get(bm)) || legal[0];
            }
          }
          const omUci = C.moveUci(om);
          if (hasAlt && side === 'black' && oppScript.length === 0 && omUci === 'e2e4') useAltOrder = true;
          oppScript.push(omUci);
          lastCapSq = b.isCapture(om) ? om.to : null;
          b.push(om);
        }
      }
      return { side, oppScript, exList };
    }

    async _ensureStrategyScan(onProgress = null) {
      const key = this._specScanKey();
      if (this.scanCache.has(key)) return this.scanCache.get(key);

      const store = this._loadScanStore();
      if (store[key] && Array.isArray(store[key].clean) && Array.isArray(store[key].exceptions)) {
        this.scanCache.set(key, store[key]);
        return store[key];
      }

      await this.engine.newGame();
      const runs = [];
      for (const [side, pool] of [['black', R.SETUPS_BLACK], ['white', R.SETUPS_WHITE]]) {
        for (const seed of pool) {
          runs.push({ side, seed, elo: 1800, alt: false });
        }
      }
      for (const [side, pool] of [['black', R.SETUPS_BLACK], ['white', R.SETUPS_WHITE]]) {
        for (const seed of pool) {
          runs.push({ side, seed, elo: null, alt: true });
        }
      }

      const clean = [];
      const exceptions = [];
      const seenClean = new Set();
      const seenExKey = new Set();
      const seenExScript = new Set();

      for (let i = 0; i < runs.length; i++) {
        if (onProgress) onProgress(`Поиск исключений стратегии (${i + 1}/${runs.length})...`);
        const r = runs[i];
        const sim = await this._simulateOpeningGame(r.side, r.seed, r.elo, r.alt);
        const scriptSig = sim.side + '|' + sim.oppScript.join(',');
        if (sim.exList.length === 0) {
          if (!seenClean.has(scriptSig)) {
            seenClean.add(scriptSig);
            clean.push({ side: sim.side, oppScript: sim.oppScript });
          }
        } else {
          const firstNewEx = sim.exList.find((e) => !seenExKey.has(sim.side + '|' + e.fen + '|' + e.uci));
          if (firstNewEx && !seenExScript.has(scriptSig)) {
            seenExScript.add(scriptSig);
            for (const e of sim.exList) seenExKey.add(sim.side + '|' + e.fen + '|' + e.uci);
            exceptions.push({ side: sim.side, oppScript: sim.oppScript });
          }
        }
      }

      const result = { clean, exceptions };
      this.scanCache.set(key, result);
      store[key] = result;
      this._saveScanStore(store);
      return result;
    }

    _pickHippoRescueMove(board, side, infos, playedUcis) {
      const scol = side === 'black' ? C.BLACK : C.WHITE;
      const isBlack = side === 'black';
      const legal = board.legalMoves();
      const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
      const valid = (infos || []).filter((inf) => inf && inf.pv && inf.pv[0] && lmap.has(inf.pv[0]));
      if (valid.length === 0) return { move: legal[0], cp: 0 };

      const bestCp = E.evalCp(valid[0], board.turn, scol);
      const spec = R.PureFormalOpening.getSpec('opening');
      const orderUcis = new Set(spec.order.map((tok) => R.tokenToUci(tok, isBlack)).filter((u) => u && !playedUcis.has(u)));
      const lockUcis = new Set(isBlack ? ['g6g5', 'h7h5', 'e8g8'] : ['g3g4', 'h2h4', 'e1g1']);

      let chosen = { move: lmap.get(valid[0].pv[0]), cp: bestCp, prio: -1 };
      for (const inf of valid) {
        const u = inf.pv[0];
        const cp = E.evalCp(inf, board.turn, scol);
        if (bestCp - cp > 0.25) continue;
        const m = lmap.get(u);
        let prio = 0;
        if (orderUcis.has(u)) prio = 3;
        else if (lockUcis.has(u) || board.isCapture(m)) prio = 2;
        else if (cp === bestCp) prio = 1;
        if (prio > chosen.prio) {
          chosen = { move: m, cp, prio };
        }
      }
      return { move: chosen.move, cp: chosen.cp };
    }

    async initData(onProgress) {
      await this._ensureStrategyScan(onProgress);
    }

    _interleaveBySide(list) {
      const bl = list.filter((x) => x.side === 'black');
      const wh = list.filter((x) => x.side === 'white');
      const out = [];
      const mx = Math.max(bl.length, wh.length);
      for (let i = 0; i < mx; i++) {
        if (i < bl.length) out.push(bl[i]);
        if (i < wh.length) out.push(wh[i]);
      }
      return out;
    }

    _filterBySidePref(list) {
      if (this.sidePref === 'black') return list.filter((x) => x.side === 'black');
      if (this.sidePref === 'white') return list.filter((x) => x.side === 'white');
      return this._interleaveBySide(list);
    }

    _getCounts() {
      const scan = this.scanCache.get(this._specScanKey());
      if (!scan) return { clean: 0, exceptions: 0 };
      return {
        clean: this._filterBySidePref(scan.clean).length,
        exceptions: this._filterBySidePref(scan.exceptions).length
      };
    }

    _getOpeningTasks() {
      if (this.cat === 'FULL') return [];
      const scan = this.scanCache.get(this._specScanKey());
      if (!scan) return [];
      const pool = this.cat === 'EXCEPTIONS' ? scan.exceptions : scan.clean;
      return this._filterBySidePref(pool).map((t) => [t.side, t.oppScript]);
    }

    _formatSanMove(move) {
      const fm = this.board.fullmove;
      const san = this.board.san(move);
      return this.board.turn === C.WHITE ? `${fm}.${san}` : `${fm}...${san}`;
    }

    _endGameStatus() {
      const scol = this._sideColor();
      if (this.board.isCheckmate()) {
        return this.board.turn !== scol ? 'Мат! Ты победил!' : 'Мат. Победил Stockfish.';
      }
      if (this.board.isStalemate()) return 'Пат — ничья.';
      if (this.board.isThreefoldRepetition()) return 'Троекратное повторение позиции — ничья.';
      if (this.board.isInsufficientMaterial()) return 'Недостаточно материала — ничья.';
      return 'Ничья по правилу 50 ходов.';
    }

    _computeAccuracySummary() {
      const counts = { best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
      if (this.moveLog.length === 0) {
        return { total: 0, accuracy: 100, counts };
      }
      let accSum = 0;
      for (const item of this.moveLog) {
        counts[item.grade] = (counts[item.grade] || 0) + 1;
        accSum += 100 * Math.exp(-0.45 * item.loss);
      }
      return {
        total: this.moveLog.length,
        accuracy: Math.round(accSum / this.moveLog.length),
        counts
      };
    }

    async _pickOpeningOppMove() {
      const legal = this.board.legalMoves();
      const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
      const oppC = !this._sideColor();

      while (this.queue.length > 0) {
        const u = this.queue.shift();
        if (lmap.has(u)) {
          const cand = lmap.get(u);
          if (!this.userDeviation && this.cleanGame) {
            return cand;
          }
          const resBest = await this.engine.analyse(this.board.fen(), { depth: 4 });
          const resQ = await this.engine.analyse(this.board.fen(), { depth: 4, searchmoves: [u] });
          const bestCp = E.evalCp(resBest.infos[0], this.board.turn, oppC);
          const qCp = E.evalCp(resQ.infos[0], this.board.turn, oppC);
          if (bestCp - qCp <= 1.8) return cand;
          this.queue = [];
          break;
        }
      }

      if (this.board.fullmove <= 6 && Math.random() < 0.35) {
        const resM = await this.engine.analyse(this.board.fen(), { depth: 4, multipv: 2, elo: this.elo });
        if (resM.infos.length > 0) {
          const bCp = E.evalCp(resM.infos[0], this.board.turn, oppC);
          const ok = resM.infos.filter((c) => c.pv && c.pv[0] && (bCp - E.evalCp(c, this.board.turn, oppC) <= 0.35));
          if (ok.length > 0) {
            const pick = ok[Math.floor(Math.random() * ok.length)].pv[0];
            if (lmap.has(pick)) return lmap.get(pick);
          }
        }
      }

      const res = await this.engine.analyse(this.board.fen(), { movetime: OPEN_CFG.SPAR_TIME_MS, elo: this.elo });
      const bm = res.bestmove || (res.infos[0] && res.infos[0].pv[0]);
      return (bm && lmap.get(bm)) || legal[0];
    }

    async _pickSparringOppMove() {
      const legal = this.board.legalMoves();
      const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
      const mt = this.elo === null ? PLAY_CFG.FULL_TIME_MS : PLAY_CFG.OPP_TIME_MS;
      const res = await this.engine.analyse(this.board.fen(), { movetime: mt, elo: this.elo });
      const bm = res.bestmove || (res.infos[0] && res.infos[0].pv[0]);
      return (bm && lmap.get(bm)) || legal[0];
    }

    async _resolveOpenExpected() {
      const scol = this._sideColor();
      const fen = this.board.fen();
      const spec = R.PureFormalOpening.getSpec();
      const useRescue = this.userMoves >= 2;
      const lastCapKey = this.lastOppCapSq !== null ? this.lastOppCapSq : -1;
      const key = spec.id + '|' + spec.mode + '|' + spec.tauCp + '|' + (spec.tauEarlyCp ?? spec.tauCp) + '|' + (spec.tauLossCp ?? 'N') + '|' + spec.qDepth + '|' + JSON.stringify(spec.rules || {}) + '|' + JSON.stringify(spec.altOrder || []) + '|' + (this.useAltOrder ? 'A1' : 'A0') + '|' + spec.order.join(',') + '|' + (useRescue ? 'U2' : 'U0') + '|' + lastCapKey + '|' + fen + '|' + this.side + '|' + Array.from(this.playedUcis).sort().join(',');
      if (this.openCache.has(key)) return this.openCache.get(key);

      const dec = R.PureFormalOpening.decide(this.board, this.side, this.playedUcis, this.lastOppCapSq, this.useAltOrder);
      const algoM = dec.move;
      const algoRid = dec.ruleId;
      const algoUci = C.moveUci(algoM);
      const legal = this.board.legalMoves();
      const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));

      const bestRes = await this.engine.analyse(fen, { depth: OPEN_CFG.JUDGE_DEPTH });
      const bestInfo = bestRes.infos[0];
      const bestUci = (bestInfo && bestInfo.pv[0]) || bestRes.bestmove || algoUci;
      const bestM = lmap.get(bestUci) || algoM;
      const bestCp = E.evalCp(bestInfo, this.board.turn, scol);

      let algoCp = bestCp;
      if (C.moveUci(algoM) !== C.moveUci(bestM)) {
        const algoRes = await this.engine.analyse(fen, { depth: OPEN_CFG.SEARCH_DEPTH, searchmoves: [algoUci] });
        algoCp = E.evalCp(algoRes.infos[0], this.board.turn, scol);
      }

      let expM = algoM;
      let expRid = algoRid;
      let expCp = algoCp;
      let formalReason = dec.formalReason;
      let trace = dec.trace;

      if (useRescue && algoRid.startsWith('R2') && (bestCp - algoCp) >= OPEN_CFG.RESCUE_GAP) {
        const mpvRes = await this.engine.analyse(fen, { depth: OPEN_CFG.SEARCH_DEPTH, multipv: 3 });
        const picked = this._pickHippoRescueMove(this.board, this.side, mpvRes.infos, this.playedUcis);
        const rescueUci = C.moveUci(picked.move);
        const diff = Number((picked.cp - algoCp).toFixed(2));
        if (rescueUci !== algoUci && diff >= OPEN_CFG.RESCUE_GAP) {
          const algoSan = this.board.san(algoM);
          const rescueSan = this.board.san(picked.move);
          expM = picked.move;
          expRid = 'R0_SF_RESCUE';
          expCp = picked.cp;
          formalReason = `спасение SF: ход формулы ${algoSan} теряет ${diff.toFixed(2)} п.`;
          trace = {
            activeRule: 'R0',
            isRescue: true,
            algoSan,
            chosenSan: rescueSan,
            chosenUci: rescueUci,
            lossVsRescue: diff,
            mode: spec.mode,
            tauCp: spec.tauCp,
            tested: []
          };
        }
      }

      const out = {
        expM,
        expRid,
        expCp,
        formalReason,
        trace,
        algoM,
        algoRid,
        algoCp,
        bestM,
        bestCp
      };
      this.openCache.set(key, out);
      return out;
    }

    async _resolveSparringBest() {
      const scol = this._sideColor();
      const fen = this.board.fen();
      const key = fen + '|' + this.side;
      if (this.sparCache.has(key)) return this.sparCache.get(key);

      const legal = this.board.legalMoves();
      const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
      const bestRes = await this.engine.analyse(fen, { depth: PLAY_CFG.JUDGE_DEPTH });
      const bestInfo = bestRes.infos[0];
      const bestUci = (bestInfo && bestInfo.pv[0]) || bestRes.bestmove || C.moveUci(legal[0]);
      const bestM = lmap.get(bestUci) || legal[0];
      const bestCp = E.evalCp(bestInfo, this.board.turn, scol);

      const out = { bestM, bestCp };
      this.sparCache.set(key, out);
      return out;
    }

    _buildQuickState(extra = {}) {
      const legal = [];
      if (!this.done && !this.board.isGameOver(false)) {
        for (const m of this.board.legalMoves()) {
          legal.push({
            uci: C.moveUci(m),
            from: C.squareName(m.from),
            to: C.squareName(m.to),
            promo: m.promotion
          });
        }
      }
      return Object.assign({
        phase: this.phase,
        fen: this.board.fen(),
        side: this.side,
        elo: this.elo === null ? 'Макс' : this.elo,
        elo_pref: this.eloPref,
        streak: this.streak,
        user_moves: this.userMoves,
        target_moves: OPEN_CFG.TARGET_MOVES,
        move_num: this.board.fullmove,
        history: this.history.slice(),
        move_log: this.moveLog.slice(),
        summary: this._computeAccuracySummary(),
        last_move: this.lastMove ? this.lastMove.slice() : null,
        legal,
        done: this.done,
        can_play_on: this.phase === 'opening' && this.done && !this.board.isGameOver(true),
        eval_10: this.eval10,
        cur_eval: this.curEval,
        algo_rule: '',
        active_strategy_id: R.PureFormalOpening.getActiveId('opening'),
        strategy_presets: R.PureFormalOpening.getPresets('opening'),
        formal_spec: R.PureFormalOpening.getSpec('opening'),
        formal_spec_lines: R.PureFormalOpening.getSpecSummaryLines(this.side),
        formal_rules: R.PureFormalOpening.getFormalRules(this.side),
        order_tokens: R.PureFormalOpening.getOrderPairs(this.side, this.useAltOrder),
        formal_trace: null,
        played_ucis: Array.from(this.playedUcis),
        strict: this.strict,
        can_undo: this.undoStack.length > 0,
        cat: this.cat,
        task_num: this.taskTotal > 0 ? (this.taskIdx + 1) : 0,
        task_total: this.taskTotal,
        counts: this._getCounts()
      }, extra);
    }

    async _buildPayload(extra = {}) {
      const scol = this._sideColor();
      let algoRule = '';
      let formalTrace = null;

      if (!this.done && !this.board.isGameOver(false)) {
        if (this.board.turn === scol) {
          if (this.phase === 'opening') {
            const oexp = await this._resolveOpenExpected();
            algoRule = oexp.expRid;
            formalTrace = oexp.trace;
            this.curEval = oexp.bestCp;
          } else {
            const sp = await this._resolveSparringBest();
            this.curEval = sp.bestCp;
          }
        }
      } else if (this.phase === 'opening' && this.done) {
        this.curEval = this.eval10;
      }

      return this._buildQuickState(Object.assign({
        algo_rule: algoRule,
        formal_trace: formalTrace
      }, extra));
    }

    async setStrategy(stratId, onUpdate = null, morphMs = 0, onProgress = null) {
      R.PureFormalOpening.setActiveId(stratId, 'opening');
      this.openCache.clear();
      this.undoStack = [];
      this.pendingWrong = null;
      await this._ensureStrategyScan(onProgress);
      return this.newGame(this.sidePref, this.cat, 'reset', onUpdate, morphMs, onProgress);
    }

    setEloPref(eloPref) {
      this.eloPref = eloPref || 'random';
      this.elo = this._pickElo();
      return { elo: this.elo === null ? 'Макс' : this.elo, elo_pref: this.eloPref };
    }

    async continueSparring(onUpdate = null) {
      if (this.phase !== 'opening' || !this.done || this.board.isGameOver(true)) {
        return this.newGame(this.sidePref, 'FULL', 'reset', onUpdate);
      }
      this.phase = 'sparring';
      this.undoStack = [];
      this.done = false;
      this.pendingWrong = null;

      if (this.board.turn !== this._sideColor() && !this.board.isGameOver(true)) {
        const om = await this._pickSparringOppMove();
        const animOpp = [C.squareName(om.from), C.squareName(om.to)];
        this.history.push(this._formatSanMove(om));
        this.lastMove = animOpp.slice();
        this.board.push(om);
        if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animOpp);
      }

      if (this.board.isGameOver(true)) {
        this.done = true;
        this.curEval = this.board.isCheckmate() ? (this.board.turn !== this._sideColor() ? 20.0 : -20.0) : 0.0;
        return this._buildPayload({ ok: true, status: this._endGameStatus() });
      }

      return this._buildPayload({ ok: true, status: '' });
    }

    async newGame(sidePref, cat, action = 'next', onUpdate = null, morphMs = 0, onProgress = null) {
      if (typeof cat === 'string') this.cat = cat;
      if (typeof sidePref === 'string') this.sidePref = sidePref;

      await this.engine.newGame();
      if (this.cat !== 'FULL') {
        await this._ensureStrategyScan(onProgress);
      }
      this.elo = this._pickElo();
      this.undoStack = [];
      this.cleanGame = true;
      this.userDeviation = false;
      this.done = false;
      this.pendingWrong = null;
      this.lastOppCapSq = null;
      this.useAltOrder = false;
      this.moveLog = [];
      this.phase = this.cat === 'FULL' ? 'sparring' : 'opening';

      const tasks = this._getOpeningTasks();
      this.taskTotal = tasks.length;
      if (this.taskTotal > 0) {
        if (action === 'reset') this.taskIdx = 0;
        else if (action === 'next') this.taskIdx = (this.taskIdx + 1) % this.taskTotal;
        else this.taskIdx = this.taskIdx % this.taskTotal;
        const [s, ucis] = tasks[this.taskIdx];
        this.side = s;
        this.queue = ucis.slice();
      } else {
        this.taskIdx = 0;
        this.side = (this.sidePref === 'black' || this.sidePref === 'white') ? this.sidePref : (Math.random() < 0.5 ? 'black' : 'white');
        this.queue = [];
      }

      this.board = new C.Board();
      this.playedUcis = new Set();
      this.history = [];
      this.lastMove = null;
      this.userMoves = 0;
      this.eval10 = 0.0;
      this.curEval = 0.0;

      if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), null);
      if (this.side === 'black') {
        const [om] = await Promise.all([
          this.phase === 'sparring' ? this._pickSparringOppMove() : this._pickOpeningOppMove(),
          sleep(onUpdate ? morphMs : 0)
        ]);
        const animOpp = [C.squareName(om.from), C.squareName(om.to)];
        this.history.push(this._formatSanMove(om));
        const specNow = R.PureFormalOpening.getSpec('opening');
        if (C.moveUci(om) === 'e2e4' && Array.isArray(specNow.altOrder)) this.useAltOrder = true;
        this.lastMove = animOpp.slice();
        this.lastOppCapSq = this.board.isCapture(om) ? om.to : null;
        this.board.push(om);
        if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animOpp);
      }

      const emptyNote = (this.phase === 'opening' && this.taskTotal === 0 && this.cat === 'EXCEPTIONS')
        ? 'Для этой стратегии исключений не найдено.'
        : '';
      return this._buildPayload({ status: emptyNote });
    }

    async submitMove(uci, force = false, onUpdate = null, animUser = false) {
      if (this.done || this.board.isGameOver(false)) {
        return this._buildPayload({ ok: true });
      }
      const legal = this.board.legalMoves();
      const move = legal.find((m) => C.moveUci(m) === uci);
      if (!move) {
        return this._buildPayload({ ok: false, status: 'Нелегальный ход.' });
      }

      if (this.phase === 'opening') {
        return this._submitOpeningMove(move, uci, force, onUpdate, animUser);
      }
      return this._submitSparringMove(move, uci, onUpdate, animUser);
    }

    async forcePendingMove(onUpdate = null) {
      if (!this.pendingWrong || this.pendingWrong.fen !== this.board.fen()) {
        return this._buildPayload({ ok: false, status: 'Нет отклонённого хода для продолжения.' });
      }
      const uci = this.pendingWrong.uci;
      return this.submitMove(uci, true, onUpdate, true);
    }

    async _submitOpeningMove(move, uci, force = false, onUpdate = null, animUser = false) {
      const scol = this._sideColor();
      const exp = await this._resolveOpenExpected();
      const expUci = C.moveUci(exp.expM);
      const bestUci = C.moveUci(exp.bestM);
      const expCp = typeof exp.expCp === 'number' ? exp.expCp : (expUci === bestUci ? exp.bestCp : exp.algoCp);

      let userCp = exp.bestCp;
      if (force && this.pendingWrong && this.pendingWrong.fen === this.board.fen() && this.pendingWrong.uci === uci && typeof this.pendingWrong.userCp === 'number') {
        userCp = this.pendingWrong.userCp;
      } else if (uci !== bestUci) {
        const rU = await this.engine.analyse(this.board.fen(), { depth: OPEN_CFG.SEARCH_DEPTH, searchmoves: [uci] });
        userCp = E.evalCp(rU.infos[0], this.board.turn, scol);
      }

      if (!force) {
        const lossVsAlgo = Number((expCp - userCp).toFixed(2));
        const lossVsBest = Number((exp.bestCp - userCp).toFixed(2));
        const isSound = (uci === expUci) || (lossVsAlgo <= OPEN_CFG.MAX_LOSS_VS_ALGO && lossVsBest <= OPEN_CFG.MAX_LOSS_VS_BEST);
        const isPatternMatch = (uci === expUci) || (exp.expRid === 'R3_FALLBACK' && isSound) || (exp.expRid === 'R0_SF_RESCUE' && lossVsBest <= 0.35);
        const isGood = this.strict ? isPatternMatch : isSound;

        if (!isGood) {
          this.cleanGame = false;
          this.streak = 0;
          this._saveStreak();
          const recM = exp.expM;
          const recSan = this.board.san(recM);
          const userSan = this.board.san(move);
          const reason = exp.formalReason || exp.expRid;
          const greenArrow = [C.squareName(recM.from), C.squareName(recM.to)];
          this.pendingWrong = { fen: this.board.fen(), uci, userCp };

          if (isSound && this.strict) {
            return this._buildPayload({
              ok: false,
              status: `По формуле сейчас ${recSan} (${reason}).`,
              red_arrow: null,
              green_arrow: greenArrow,
              rejected_uci: uci,
              rejected_san: userSan
            });
          }

          const tmp = this.board.copy();
          tmp.push(move);
          let redArrow = null;
          let refTxt = '';
          if (!tmp.isGameOver(false)) {
            const refInf = await this.engine.analyse(tmp.fen(), { depth: OPEN_CFG.SEARCH_DEPTH });
            const rmUci = (refInf.infos[0] && refInf.infos[0].pv[0]) || refInf.bestmove;
            const rm = tmp.legalMoves().find((m) => C.moveUci(m) === rmUci);
            if (rm) {
              redArrow = [C.squareName(rm.from), C.squareName(rm.to)];
              refTxt = ` • Ответ: ${tmp.san(rm)}`;
            }
          } else if (tmp.isCheckmate()) {
            refTxt = ' • Мат';
          }

          const lossMax = Math.max(lossVsAlgo, lossVsBest).toFixed(2);
          return this._buildPayload({
            ok: false,
            status: `Ошибка: ${userSan} (−${lossMax} п.)${refTxt} • Лучше ${recSan}`,
            red_arrow: redArrow,
            green_arrow: greenArrow,
            rejected_uci: uci,
            rejected_san: userSan
          });
        }
      } else {
        this.cleanGame = false;
        this.streak = 0;
        this._saveStreak();
      }
      this.pendingWrong = null;

      this.undoStack.push({
        phase: this.phase,
        fen: this.board.fen(),
        playedUcis: Array.from(this.playedUcis),
        history: this.history.slice(),
        moveLog: this.moveLog.slice(),
        lastMove: this.lastMove ? this.lastMove.slice() : null,
        userMoves: this.userMoves,
        done: this.done,
        eval10: this.eval10,
        cleanGame: this.cleanGame,
        userDeviation: this.userDeviation,
        queue: this.queue.slice(),
        lastOppCapSq: this.lastOppCapSq,
        useAltOrder: this.useAltOrder
      });
      if (force || uci !== expUci) {
        this.userDeviation = true;
      }

      const sanU = this.board.san(move);
      const bestSan = this.board.san(exp.bestM);
      const cls = classifyMove(uci, bestUci, exp.bestCp, userCp);
      const histIdx = this.history.length;
      const animUserPair = [C.squareName(move.from), C.squareName(move.to)];

      this.history.push(this._formatSanMove(move));
      this.moveLog.push({
        histIdx,
        san: sanU,
        uci,
        bestSan,
        loss: cls.loss,
        grade: cls.grade,
        label: cls.label,
        badge: cls.badge,
        forced: Boolean(force)
      });
      this.lastMove = animUserPair.slice();
      this.board.push(move);
      this.playedUcis.add(uci);
      this.userMoves += 1;
      this.lastOppCapSq = null;

      if (this.userMoves >= OPEN_CFG.TARGET_MOVES || this.board.isGameOver(true)) {
        if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animUser ? animUserPair : null);
        this.done = true;
        if (this.board.isCheckmate()) {
          this.eval10 = this.board.turn !== scol ? 20.0 : -20.0;
        } else if (this.board.isGameOver(true)) {
          this.eval10 = 0.0;
        } else {
          const evInf = await this.engine.analyse(this.board.fen(), { depth: OPEN_CFG.JUDGE_DEPTH });
          this.eval10 = E.evalCp(evInf.infos[0], this.board.turn, scol);
        }
        this.curEval = this.eval10;
        if (this.cleanGame) {
          this.streak += 1;
          this._saveStreak();
        }
        const sign = this.eval10 > 0 ? '+' : '';
        const stMsg = this.board.isGameOver(true)
          ? this._endGameStatus()
          : `Дебют пройден • ${sign}${this.eval10.toFixed(2)} п.`;
        return this._buildPayload({ ok: true, status: stMsg });
      }

      if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animUser ? animUserPair : null);
      const [om] = await Promise.all([
        this._pickOpeningOppMove(),
        sleep(animUser && onUpdate ? 125 : 0)
      ]);
      const animOppPair = [C.squareName(om.from), C.squareName(om.to)];
      this.history.push(this._formatSanMove(om));
      this.lastMove = animOppPair.slice();
      this.lastOppCapSq = this.board.isCapture(om) ? om.to : null;
      this.board.push(om);

      if (this.board.isGameOver(true)) {
        if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animOppPair);
        this.done = true;
        this.eval10 = this.board.isCheckmate() ? -20.0 : 0.0;
        this.curEval = this.eval10;
        return this._buildPayload({ ok: true, status: this._endGameStatus() });
      }

      if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animOppPair);
      return this._buildPayload({ ok: true, status: '' });
    }

    async _submitSparringMove(move, uci, onUpdate = null, animUser = false) {
      const scol = this._sideColor();
      const sp = await this._resolveSparringBest();
      const bestUci = C.moveUci(sp.bestM);

      this.undoStack.push({
        phase: this.phase,
        fen: this.board.fen(),
        playedUcis: Array.from(this.playedUcis),
        history: this.history.slice(),
        moveLog: this.moveLog.slice(),
        lastMove: this.lastMove ? this.lastMove.slice() : null,
        userMoves: this.userMoves,
        done: this.done,
        eval10: this.eval10,
        cleanGame: this.cleanGame,
        queue: this.queue.slice()
      });

      const prevFen = this.board.fen();
      const prevTurn = this.board.turn;
      const sanU = this.board.san(move);
      const bestSan = this.board.san(sp.bestM);
      const histIdx = this.history.length;
      const animUserPair = [C.squareName(move.from), C.squareName(move.to)];

      this.history.push(this._formatSanMove(move));
      this.lastMove = animUserPair.slice();
      this.board.push(move);
      this.userMoves += 1;

      if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animUser ? animUserPair : null);

      let userCp = sp.bestCp;
      if (uci !== bestUci) {
        const rU = await this.engine.analyse(prevFen, { depth: PLAY_CFG.JUDGE_DEPTH, searchmoves: [uci] });
        userCp = E.evalCp(rU.infos[0], prevTurn, scol);
      }
      const cls = classifyMove(uci, bestUci, sp.bestCp, userCp);
      this.moveLog.push({
        histIdx,
        san: sanU,
        uci,
        bestSan,
        loss: cls.loss,
        grade: cls.grade,
        label: cls.label,
        badge: cls.badge,
        forced: false
      });

      if (this.board.isGameOver(true)) {
        this.done = true;
        this.curEval = this.board.isCheckmate() ? 20.0 : 0.0;
        return this._buildPayload({ ok: true, status: this._endGameStatus() });
      }

      const [om] = await Promise.all([
        this._pickSparringOppMove(),
        sleep(animUser && onUpdate ? 125 : 0)
      ]);
      const animOppPair = [C.squareName(om.from), C.squareName(om.to)];
      this.history.push(this._formatSanMove(om));
      this.lastMove = animOppPair.slice();
      this.board.push(om);

      if (this.board.isGameOver(true)) {
        if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animOppPair);
        this.done = true;
        this.curEval = this.board.isCheckmate() ? -20.0 : 0.0;
        return this._buildPayload({ ok: true, status: this._endGameStatus() });
      }

      if (onUpdate) onUpdate(this._buildQuickState({ status: '' }), animOppPair);

      const moveNote = (cls.grade === 'mistake' || cls.grade === 'blunder')
        ? `${cls.label}: ${sanU} (−${cls.loss.toFixed(2)} п.) • Лучше ${bestSan}`
        : '';

      return this._buildPayload({
        ok: true,
        status: moveNote
      });
    }

    async undo() {
      if (this.undoStack.length === 0) {
        return this._buildPayload({ status: 'Нечего откатывать.' });
      }
      this.pendingWrong = null;
      const snap = this.undoStack.pop();
      this.phase = snap.phase || 'opening';
      this.board = new C.Board(snap.fen);
      this.playedUcis = new Set(snap.playedUcis || []);
      this.history = snap.history.slice();
      this.moveLog = (snap.moveLog || []).slice();
      this.lastMove = snap.lastMove;
      this.userMoves = snap.userMoves;
      this.done = snap.done;
      this.eval10 = snap.eval10;
      this.cleanGame = snap.cleanGame;
      this.userDeviation = Boolean(snap.userDeviation);
      this.queue = (snap.queue || []).slice();
      this.lastOppCapSq = typeof snap.lastOppCapSq === 'number' ? snap.lastOppCapSq : null;
      this.useAltOrder = Boolean(snap.useAltOrder);

      return this._buildPayload({ ok: true, status: '' });
    }

    async getHint() {
      if (this.done || this.board.isGameOver(false)) {
        return { green_arrow: null, status: '' };
      }
      if (this.phase === 'opening') {
        const exp = await this._resolveOpenExpected();
        const m = exp.expM;
        const note = exp.expRid === 'R0_SF_RESCUE'
          ? `Подсказка (спасение SF): ${this.board.san(m)} (${exp.formalReason})`
          : `Подсказка: ${this.board.san(m)}`;
        return {
          green_arrow: [C.squareName(m.from), C.squareName(m.to)],
          status: note
        };
      }
      const sp = await this._resolveSparringBest();
      const m = sp.bestM;
      return {
        green_arrow: [C.squareName(m.from), C.squareName(m.to)],
        status: `Подсказка: ${this.board.san(m)}`
      };
    }

    setStrict(val) {
      this.strict = Boolean(val);
      return { strict: this.strict };
    }
  }

  global.HippoTrainer = { UnifiedTrainer };
})(window);
