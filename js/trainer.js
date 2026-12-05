(function (global) {
  'use strict';

  const C = global.HippoChess;
  const R = global.HippoRules;
  const E = global.HippoEngine;

  const OPEN_CFG = {
    JUDGE_DEPTH: 9,
    SPAR_TIME_MS: 50,
    TARGET_MOVES: 10,
    MAX_LOSS_VS_ALGO: 0.65,
    MAX_LOSS_VS_BEST: 0.85
  };

  const MID_CFG = {
    JUDGE_DEPTH: 8,
    SPAR_TIME_MS: 40,
    START_MOVE: 11,
    TARGET_END_MOVE: 22,
    EARLY_WIN_CP: 3.50,
    BOA_TOLERANCE_CP: 0.35,
    MAX_LOSS_STRICT: 0.50,
    MAX_LOSS_FREE: 0.80
  };

  const LS_STREAK_KEY = 'hippo_pwa_streak_v1';
  const LS_CACHE_KEY = 'hippo_pwa_clusters_v1';

  class UnifiedTrainer {
    constructor(engine) {
      this.engine = engine;
      this.stage = 'opening';
      this.board = new C.Board();
      this.side = 'black';
      this.elo = 1700;
      this.queue = [];
      this.playedUcis = new Set();
      this.history = [];
      this.lastMove = null;
      this.undoStack = [];
      this.cleanGame = true;
      this.userMoves = 0;
      this.done = false;
      this.eval10 = 0.0;
      this.curEval = 0.0;
      this.oppSafeMob = 30;
      this.suffocation = -10;
      this.strict = true;
      this.cat = 'ALL';
      this.sidePref = 'random';
      this.taskIdx = 0;
      this.taskTotal = 0;
      this.streak = this._loadStreak();

      this.openCache = new Map();
      this.midCache = new Map();

      this.openingClusters = [];
      this.midPositions = [];
      this.midClusters = [];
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

    async initData(onProgress) {
      const pre = global.HIPPO_PREBAKED_DATA;
      if (
        pre &&
        Array.isArray(pre.openingClusters) && pre.openingClusters.length > 0 &&
        Array.isArray(pre.midPositions) && pre.midPositions.length > 0 &&
        Array.isArray(pre.midClusters) && pre.midClusters.length > 0
      ) {
        this.openingClusters = pre.openingClusters;
        this.midPositions = pre.midPositions;
        this.midClusters = pre.midClusters;
        return;
      }

      try {
        const raw = localStorage.getItem(LS_CACHE_KEY);
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached && cached.openingClusters && cached.midPositions && cached.midClusters) {
            this.openingClusters = cached.openingClusters;
            this.midPositions = cached.midPositions;
            this.midClusters = cached.midClusters;
            return;
          }
        }
      } catch (_) {}

      await this._buildClustersInBrowser(onProgress);
    }

    async _buildClustersInBrowser(onProgress) {
      const openRecords = [];
      const midRecords = [];
      const total = R.SETUPS_BLACK.length + R.SETUPS_WHITE.length;
      let doneCnt = 0;

      for (const [side, pool] of [['black', R.SETUPS_BLACK], ['white', R.SETUPS_WHITE]]) {
        const scol = side === 'black' ? C.BLACK : C.WHITE;
        const oppCol = !scol;
        const isBlack = side === 'black';

        for (const ucis of pool) {
          doneCnt++;
          if (onProgress) onProgress(`Первичная подготовка позиций (${doneCnt}/${total})...`);

          const b = new C.Board();
          const played = new Set();
          const q = ucis.slice();
          const rules = [];
          const hist = [];
          let lastM = null;

          for (let ply = 1; ply <= 20; ply++) {
            if (b.isGameOver(true)) break;
            const fm = Math.floor((ply + 1) / 2);
            if (b.turn === scol) {
              const [m, rid] = R.HippoOpeningRef.chooseMove(b, side, played);
              rules.push(rid);
              hist.push(isBlack ? `${fm}...${b.san(m)}` : `${fm}.${b.san(m)}`);
              lastM = [C.squareName(m.from), C.squareName(m.to)];
              b.push(m);
              played.add(C.moveUci(m));
            } else {
              const legal = b.legalMoves();
              const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
              let om = null;
              while (q.length > 0) {
                const u = q.shift();
                if (lmap.has(u)) { om = lmap.get(u); break; }
              }
              if (!om) {
                const r = await this.engine.analyse(b.fen(), { depth: 5, elo: 1800 });
                const bm = r.infos[0] && r.infos[0].pv[0];
                om = (bm && lmap.get(bm)) || legal[0];
              }
              hist.push(isBlack ? `${fm}.${b.san(om)}` : `${fm}...${b.san(om)}`);
              lastM = [C.squareName(om.from), C.squareName(om.to)];
              b.push(om);
            }
          }

          const fChk = rules.filter((r) => r.startsWith('1_')).length / 2.0;
          const fGift = Math.min(1.0, rules.filter((r) => r.startsWith('2_')).length / 2.0);
          const fSave = Math.min(1.0, rules.filter((r) => r.startsWith('3_')).length / 2.0);
          const fHline = Math.min(1.0, rules.filter((r) => r.startsWith('4_')).length / 2.0);
          const fXray = rules.includes('5_SAVE_RA8') ? 1.0 : 0.0;
          const fCenterP = b.pieces(C.PAWN, oppCol).filter((sq) => [3, 4].includes(C.squareFile(sq)) && [4, 5].includes(R.relRank(sq, isBlack))).length / 2.0;
          const fFlankH = b.pieces(C.PAWN, oppCol).some((sq) => [6, 7].includes(C.squareFile(sq)) && R.relRank(sq, isBlack) <= 5) ? 1.0 : 0.0;
          const fFlankCf = b.pieces(C.PAWN, oppCol).some((sq) => [2, 5].includes(C.squareFile(sq)) && R.relRank(sq, isBlack) <= 5) ? 1.0 : 0.0;
          const fQOut = b.pieces(C.QUEEN, oppCol).some((sq) => R.relRank(sq, isBlack) <= 6) ? 1.0 : 0.0;
          const centerPawns = b.pieces(C.PAWN, C.WHITE).concat(b.pieces(C.PAWN, C.BLACK)).filter((sq) => [3, 4].includes(C.squareFile(sq))).length;
          const fOpen = centerPawns < 4 ? 1.0 : 0.0;

          openRecords.push({
            side,
            ucis,
            vec: [fChk, fGift, fSave, fHline, fXray, fCenterP, fFlankH, fFlankCf, fQOut, fOpen]
          });

          if (b.turn !== scol && !b.isGameOver(true)) {
            const r11 = await this.engine.analyse(b.fen(), { depth: 5, elo: 1800 });
            const legal11 = b.legalMoves();
            const lmap11 = new Map(legal11.map((m) => [C.moveUci(m), m]));
            const bm11 = r11.infos[0] && r11.infos[0].pv[0];
            const om11 = (bm11 && lmap11.get(bm11)) || legal11[0];
            hist.push(`11.${b.san(om11)}`);
            lastM = [C.squareName(om11.from), C.squareName(om11.to)];
            b.push(om11);
          }

          const ok = b.king(oppCol);
          const okF = ok !== -1 ? C.squareFile(ok) : 4;
          const fOo = okF >= 5 ? 1.0 : 0.0;
          const fOoo = okF <= 2 ? 1.0 : 0.0;
          const fKc = (okF >= 3 && okF <= 4) ? 1.0 : 0.0;
          const allP = b.pieces(C.PAWN, C.WHITE).concat(b.pieces(C.PAWN, C.BLACK));
          const dP = allP.filter((sq) => C.squareFile(sq) === 3).length;
          const eP = allP.filter((sq) => C.squareFile(sq) === 4).length;
          const fClosed = (dP >= 2 && eP >= 2) ? 1.0 : 0.0;
          const fKs = b.pieces(C.PAWN, oppCol).some((sq) => R.relRank(sq, isBlack) <= 5 && [5, 6, 7].includes(C.squareFile(sq))) ? 1.0 : 0.0;
          const fQs = b.pieces(C.PAWN, oppCol).some((sq) => R.relRank(sq, isBlack) <= 5 && [0, 1].includes(C.squareFile(sq))) ? 1.0 : 0.0;

          midRecords.push({
            side,
            fen: b.fen(),
            history: hist,
            last_move: lastM,
            vec: [fOo, fOoo, fKc, fClosed, 1.0 - fClosed, fKs, fQs]
          });
        }
      }

      const openKm = R.runKMeans(openRecords.map((x) => x.vec), 4, 30);
      const openFeatNames = ['шахи', 'висячие цели', 'фигура под боем', 'линия h', 'рентген', 'центр d/e', 'фланг h/g', 'фланг c/f', 'выпад ферзя', 'открытый центр'];
      this.openingClusters = [];
      for (let ci = 0; ci < 4; ci++) {
        const items = openRecords.filter((_, idx) => openKm.assigns[idx] === ci);
        if (items.length === 0) continue;
        const c = openKm.cents[ci];
        const topF = Array.from({ length: c.length }, (_, j) => j)
          .sort((a, b) => c[b] - c[a])
          .filter((j) => c[j] >= 0.25)
          .slice(0, 2)
          .map((j) => openFeatNames[j]);
        const lblBody = topF.length ? topF.join(' + ') : 'спокойное развитие';
        this.openingClusters.push({
          id: `C_${ci}`,
          label: `Кластер ${this.openingClusters.length + 1} (${items.length}): ${lblBody}`,
          black: items.filter((x) => x.side === 'black').map((x) => x.ucis),
          white: items.filter((x) => x.side === 'white').map((x) => x.ucis)
        });
      }

      const midKm = R.runKMeans(midRecords.map((x) => x.vec), 4, 30);
      const midFeatNames = ['враг 0-0', 'враг 0-0-0', 'король врага в центре', 'закрытый центр', 'открытый центр', 'штурм корол. фланга', 'штурм ферз. фланга'];
      this.midClusters = [];
      for (let ci = 0; ci < 4; ci++) {
        const items = midRecords.filter((_, idx) => midKm.assigns[idx] === ci);
        if (items.length === 0) continue;
        const c = midKm.cents[ci];
        const topF = Array.from({ length: c.length }, (_, j) => j)
          .sort((a, b) => c[b] - c[a])
          .filter((j) => c[j] >= 0.25)
          .slice(0, 2)
          .map((j) => midFeatNames[j]);
        const lbl = topF.length ? topF.join(' + ') : 'классический миттельшпиль';
        this.midClusters.push({
          id: `C_${ci}`,
          label: `Кластер ${this.midClusters.length + 1} (${items.length}): ${lbl}`,
          black: items.filter((x) => x.side === 'black'),
          white: items.filter((x) => x.side === 'white')
        });
      }
      this.midPositions = midRecords;

      try {
        localStorage.setItem(LS_CACHE_KEY, JSON.stringify({
          openingClusters: this.openingClusters,
          midPositions: this.midPositions,
          midClusters: this.midClusters
        }));
      } catch (_) {}
    }

    _getOpeningTasks() {
      if (this.cat === 'FREE') return [];
      if (this.cat.startsWith('C_')) {
        const cl = this.openingClusters.find((c) => c.id === this.cat);
        if (!cl) return [];
        if (this.sidePref === 'black') {
          return cl.black.length ? cl.black.map((u) => ['black', u]) : cl.white.map((u) => ['white', u]);
        }
        if (this.sidePref === 'white') {
          return cl.white.length ? cl.white.map((u) => ['white', u]) : cl.black.map((u) => ['black', u]);
        }
        return cl.black.map((u) => ['black', u]).concat(cl.white.map((u) => ['white', u]));
      }
      if (this.sidePref === 'black') return R.SETUPS_BLACK.map((u) => ['black', u]);
      if (this.sidePref === 'white') return R.SETUPS_WHITE.map((u) => ['white', u]);
      const out = [];
      const mx = Math.max(R.SETUPS_BLACK.length, R.SETUPS_WHITE.length);
      for (let i = 0; i < mx; i++) {
        if (i < R.SETUPS_BLACK.length) out.push(['black', R.SETUPS_BLACK[i]]);
        if (i < R.SETUPS_WHITE.length) out.push(['white', R.SETUPS_WHITE[i]]);
      }
      return out;
    }

    _getMidTasks() {
      if (this.cat.startsWith('C_')) {
        const cl = this.midClusters.find((c) => c.id === this.cat);
        if (!cl) return this.midPositions.slice();
        if (this.sidePref === 'black') return cl.black.length ? cl.black : cl.white;
        if (this.sidePref === 'white') return cl.white.length ? cl.white : cl.black;
        return cl.black.concat(cl.white);
      }
      if (this.sidePref === 'black') return this.midPositions.filter((p) => p.side === 'black');
      if (this.sidePref === 'white') return this.midPositions.filter((p) => p.side === 'white');
      const bl = this.midPositions.filter((p) => p.side === 'black');
      const wh = this.midPositions.filter((p) => p.side === 'white');
      const out = [];
      const mx = Math.max(bl.length, wh.length);
      for (let i = 0; i < mx; i++) {
        if (i < bl.length) out.push(bl[i]);
        if (i < wh.length) out.push(wh[i]);
      }
      return out;
    }

    async _pickOpeningOppMove() {
      const legal = this.board.legalMoves();
      const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
      const oppC = !this._sideColor();

      while (this.queue.length > 0) {
        const u = this.queue.shift();
        if (lmap.has(u)) {
          const cand = lmap.get(u);
          const resBest = await this.engine.analyse(this.board.fen(), { depth: 5 });
          const resQ = await this.engine.analyse(this.board.fen(), { depth: 5, searchmoves: [u] });
          const bestCp = E.evalCp(resBest.infos[0], this.board.turn, oppC);
          const qCp = E.evalCp(resQ.infos[0], this.board.turn, oppC);
          if (bestCp - qCp <= 1.8) return cand;
          this.queue = [];
          break;
        }
      }

      if (this.board.fullmove <= 6 && Math.random() < 0.35) {
        const resM = await this.engine.analyse(this.board.fen(), { depth: 5, multipv: 3, elo: this.elo });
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

    async _pickMidOppMove() {
      const legal = this.board.legalMoves();
      const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
      const oppC = !this._sideColor();

      if (this.board.fullmove <= 14 && Math.random() < 0.30) {
        const resM = await this.engine.analyse(this.board.fen(), { depth: 5, multipv: 2, elo: this.elo });
        if (resM.infos.length > 1 && resM.infos[1].pv && resM.infos[1].pv[0]) {
          const c0 = E.evalCp(resM.infos[0], this.board.turn, oppC);
          const c1 = E.evalCp(resM.infos[1], this.board.turn, oppC);
          if (c0 - c1 <= 0.35 && lmap.has(resM.infos[1].pv[0])) {
            return lmap.get(resM.infos[1].pv[0]);
          }
        }
      }

      const res = await this.engine.analyse(this.board.fen(), { movetime: MID_CFG.SPAR_TIME_MS, elo: this.elo });
      const bm = res.bestmove || (res.infos[0] && res.infos[0].pv[0]);
      return (bm && lmap.get(bm)) || legal[0];
    }

    async _resolveOpenExpected() {
      const scol = this._sideColor();
      const fen = this.board.fen();
      const spec = R.PureFormalOpening.getSpec();
      const key = spec.id + '|' + spec.mode + '|' + spec.tauCp + '|' + spec.order.join(',') + '|' + fen + '|' + this.side + '|' + Array.from(this.playedUcis).sort().join(',');
      if (this.openCache.has(key)) return this.openCache.get(key);

      const dec = R.PureFormalOpening.decide(this.board, this.side, this.playedUcis);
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
        const algoRes = await this.engine.analyse(fen, { depth: OPEN_CFG.JUDGE_DEPTH, searchmoves: [algoUci] });
        algoCp = E.evalCp(algoRes.infos[0], this.board.turn, scol);
      }

      const out = {
        expM: algoM,
        expRid: algoRid,
        formalReason: dec.formalReason,
        trace: dec.trace,
        algoM,
        algoRid,
        algoCp,
        bestM,
        bestCp
      };
      this.openCache.set(key, out);
      return out;
    }

    async _resolveMidExpected() {
      const scol = this._sideColor();
      const isBlack = this.side === 'black';
      const fen = this.board.fen();
      const mspec = R.PureFormalOpening.getSpec('middlegame');
      const key = mspec.id + '|' + mspec.mode + '|' + mspec.tauCp + '|' + (mspec.order || []).join(',') + '|' + fen + '|' + this.side + '|' + Array.from(this.playedUcis).sort().join(',');
      if (this.midCache.has(key)) return this.midCache.get(key);

      if (mspec.mode !== 'BOA_SF') {
        const dec = R.PureFormalOpening.decideMid(this.board, this.side, this.playedUcis);
        const boaM = dec.move;
        const boaUci = C.moveUci(boaM);
        const legal = this.board.legalMoves();
        const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
        const bestRes = await this.engine.analyse(fen, { depth: MID_CFG.JUDGE_DEPTH });
        const bestInfo = bestRes.infos[0];
        const bestUci = (bestInfo && bestInfo.pv[0]) || bestRes.bestmove || boaUci;
        const bestM = lmap.get(bestUci) || boaM;
        const bestCp = E.evalCp(bestInfo, this.board.turn, scol);
        let boaCp = bestCp;
        if (boaUci !== C.moveUci(bestM)) {
          const bRes = await this.engine.analyse(fen, { depth: MID_CFG.JUDGE_DEPTH, searchmoves: [boaUci] });
          boaCp = E.evalCp(bRes.infos[0], this.board.turn, scol);
        }
        const out = {
          boaM,
          boaCp,
          bestM,
          bestCp,
          rule: dec.ruleId,
          planToken: dec.planToken || null,
          formalReason: dec.formalReason,
          trace: dec.trace
        };
        this.midCache.set(key, out);
        return out;
      }

      const legal = this.board.legalMoves();
      const lmap = new Map(legal.map((m) => [C.moveUci(m), m]));
      const res = await this.engine.analyse(fen, { depth: MID_CFG.JUDGE_DEPTH, multipv: 4 });
      const cands = res.infos.filter((inf) => inf.pv && inf.pv[0] && lmap.has(inf.pv[0]));

      if (cands.length === 0) {
        const m = legal[0];
        return { boaM: m, boaCp: 0, bestM: m, bestCp: 0, rule: '5_BOA_SQUEEZE' };
      }

      const bestM = lmap.get(cands[0].pv[0]);
      const bestCp = E.evalCp(cands[0], this.board.turn, scol);
      const secondCp = cands.length > 1 ? E.evalCp(cands[1], this.board.turn, scol) : bestCp;
      const urgency = Number((bestCp - secondCp).toFixed(2));

      let bestBscore = -9999;
      let boaM = bestM;
      let boaCp = bestCp;
      for (const inf of cands) {
        const m = lmap.get(inf.pv[0]);
        const cp = E.evalCp(inf, this.board.turn, scol);
        if (bestCp - cp > MID_CFG.BOA_TOLERANCE_CP && cands.length > 1) continue;
        const tmp = this.board.copy();
        tmp.push(m);
        const bm = R.computeBoaMetrics(tmp, scol, isBlack);
        const bscore = cp + 0.04 * bm.suffocation - 0.08 * bm.enemy_infiltrated + 0.10 * bm.shell_intact;
        if (bscore > bestBscore) {
          bestBscore = bscore;
          boaM = m;
          boaCp = cp;
        }
      }

      const rule = R.classifyBoaRule(this.board, boaM, scol, isBlack, urgency);
      const out = { boaM, boaCp, bestM, bestCp, rule };
      this.midCache.set(key, out);
      return out;
    }

    async _updateMidMetrics() {
      const scol = this._sideColor();
      const isBlack = this.side === 'black';
      const met = R.computeBoaMetrics(this.board, scol, isBlack);
      this.oppSafeMob = met.opp_safe_mob;
      this.suffocation = met.suffocation;
      if (!this.board.isGameOver(false)) {
        const exp = await this._resolveMidExpected();
        this.curEval = exp.bestCp;
      }
    }

    async _buildPayload(extra = {}) {
      const scol = this._sideColor();
      const legal = [];
      let algoRule = '';
      let formalTrace = null;
      if (!this.done && !this.board.isGameOver(false)) {
        for (const m of this.board.legalMoves()) {
          legal.push({
            uci: C.moveUci(m),
            from: C.squareName(m.from),
            to: C.squareName(m.to),
            promo: m.promotion
          });
        }
        if (this.board.turn === scol) {
          if (this.stage === 'opening') {
            const oexp = await this._resolveOpenExpected();
            algoRule = oexp.expRid;
            formalTrace = oexp.trace;
          } else {
            const mexp = await this._resolveMidExpected();
            algoRule = mexp.rule;
            formalTrace = mexp.trace || null;
          }
        }
      }

      const isOpen = this.stage === 'opening';
      const clusters = isOpen ? this.openingClusters : this.midClusters;
      return Object.assign({
        stage: this.stage,
        fen: this.board.fen(),
        side: this.side,
        elo: this.elo,
        streak: this.streak,
        user_moves: this.userMoves,
        target_moves: OPEN_CFG.TARGET_MOVES,
        move_num: this.board.fullmove,
        target_move: MID_CFG.TARGET_END_MOVE,
        history: this.history.slice(),
        last_move: this.lastMove ? this.lastMove.slice() : null,
        legal,
        done: this.done,
        can_continue_to_mid: isOpen && this.done && !this.board.isGameOver(true),
        eval_10: this.eval10,
        cur_eval: this.curEval,
        opp_safe_mob: this.oppSafeMob,
        suffocation: this.suffocation,
        algo_rule: algoRule,
        active_strategy_id: R.PureFormalOpening.getActiveId(this.stage),
        strategy_presets: R.PureFormalOpening.getPresets(this.stage),
        formal_spec: R.PureFormalOpening.getSpec(this.stage),
        formal_spec_lines: isOpen ? R.PureFormalOpening.getSpecSummaryLines(this.side) : R.PureFormalOpening.getMidSpecSummaryLines(this.side),
        formal_rules: isOpen ? R.PureFormalOpening.getFormalRules(this.side) : R.PureFormalOpening.getMidFormalRules(this.side),
        order_tokens: isOpen ? R.PureFormalOpening.getOrderPairs(this.side) : R.PureFormalOpening.getMidOrderPairs(this.side),
        formal_trace: formalTrace,
        played_ucis: Array.from(this.playedUcis),
        strict: this.strict,
        can_undo: this.undoStack.length > 0,
        cat: this.cat,
        task_num: this.taskTotal > 0 ? (this.taskIdx + 1) : 0,
        task_total: this.taskTotal,
        clusters: clusters.map((c) => ({ id: c.id, label: c.label }))
      }, extra);
    }

    async setStage(stage) {
      this.stage = stage === 'middlegame' ? 'middlegame' : 'opening';
      this.cat = 'ALL';
      this.taskIdx = 0;
      return this.newGame(this.sidePref, 'ALL', 'reset');
    }

    async setStrategy(stratId) {
      R.PureFormalOpening.setActiveId(stratId, this.stage);
      this.openCache.clear();
      this.midCache.clear();
      this.undoStack = [];
      return this.newGame(this.sidePref, this.cat, 'reset');
    }

    async continueToMiddlegame() {
      if (this.stage !== 'opening' || !this.done || this.board.isGameOver(true)) {
        return this.newGame(this.sidePref, 'ALL', 'reset');
      }
      this.stage = 'middlegame';
      this.cat = 'ALL';
      this.undoStack = [];
      this.done = false;
      this.cleanGame = true;
      this.queue = [];

      if (this.board.turn !== this._sideColor() && !this.board.isGameOver(true)) {
        const om = await this._pickMidOppMove();
        const sanO = this.board.san(om);
        this.history.push(`${this.board.fullmove}.${sanO}`);
        this.lastMove = [C.squareName(om.from), C.squareName(om.to)];
        this.board.push(om);
      }
      await this._updateMidMetrics();
      return this._buildPayload({
        ok: true,
        status: `Миттельшпиль из твоей партии. Твой ход (${this.board.fullmove}/${MID_CFG.TARGET_END_MOVE})`
      });
    }

    async newGame(sidePref, cat, action = 'next') {
      if (typeof cat === 'string') this.cat = cat;
      if (typeof sidePref === 'string') this.sidePref = sidePref;

      const elos = [1400, 1600, 1750, 1900, 2000];
      this.elo = elos[Math.floor(Math.random() * elos.length)];
      this.undoStack = [];
      this.cleanGame = true;
      this.done = false;

      if (this.stage === 'opening') {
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

        if (this.side === 'black') {
          const om = await this._pickOpeningOppMove();
          this.history.push(`1.${this.board.san(om)}`);
          this.lastMove = [C.squareName(om.from), C.squareName(om.to)];
          this.board.push(om);
        }
        return this._buildPayload({ status: `Твой ход (1/${OPEN_CFG.TARGET_MOVES})` });
      }

      const tasks = this._getMidTasks();
      this.taskTotal = tasks.length;
      if (action === 'reset') this.taskIdx = 0;
      else if (action === 'next') this.taskIdx = (this.taskIdx + 1) % Math.max(1, this.taskTotal);
      else this.taskIdx = this.taskIdx % Math.max(1, this.taskTotal);

      const item = tasks[this.taskIdx];
      this.side = item.side;
      this.board = new C.Board(item.fen);
      this.playedUcis = new Set();
      this.history = item.history.slice();
      this.lastMove = item.last_move ? item.last_move.slice() : null;
      await this._updateMidMetrics();
      return this._buildPayload({ status: `Миттельшпиль с 11 хода. Твой ход (${this.board.fullmove}/${MID_CFG.TARGET_END_MOVE})` });
    }

    async submitMove(uci) {
      if (this.done || this.board.isGameOver(false)) {
        return this._buildPayload({ ok: true });
      }
      const legal = this.board.legalMoves();
      const move = legal.find((m) => C.moveUci(m) === uci);
      if (!move) {
        return this._buildPayload({ ok: false, status: 'Нелегальный ход.' });
      }

      if (this.stage === 'opening') {
        return this._submitOpeningMove(move, uci);
      }
      return this._submitMidMove(move, uci);
    }

    async _submitOpeningMove(move, uci) {
      const scol = this._sideColor();
      const exp = await this._resolveOpenExpected();
      const expUci = C.moveUci(exp.expM);
      const bestUci = C.moveUci(exp.bestM);
      const expCp = expUci === bestUci ? exp.bestCp : exp.algoCp;

      let userCp = exp.bestCp;
      if (uci !== bestUci) {
        const rU = await this.engine.analyse(this.board.fen(), { depth: OPEN_CFG.JUDGE_DEPTH, searchmoves: [uci] });
        userCp = E.evalCp(rU.infos[0], this.board.turn, scol);
      }

      const lossVsAlgo = Number((expCp - userCp).toFixed(2));
      const lossVsBest = Number((exp.bestCp - userCp).toFixed(2));
      const isSound = (uci === expUci) || (lossVsAlgo <= OPEN_CFG.MAX_LOSS_VS_ALGO && lossVsBest <= OPEN_CFG.MAX_LOSS_VS_BEST);
      const isPatternMatch = (uci === expUci) || (exp.expRid === 'R3_FALLBACK' && isSound);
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

        if (isSound && this.strict) {
          return this._buildPayload({
            ok: false,
            status: `Ход ${userSan} допустим по оценке, но формула требует ${recSan} [${reason}].`,
            red_arrow: null,
            green_arrow: greenArrow
          });
        }

        const tmp = this.board.copy();
        tmp.push(move);
        let redArrow = null;
        let refTxt = '';
        if (!tmp.isGameOver(false)) {
          const refInf = await this.engine.analyse(tmp.fen(), { depth: OPEN_CFG.JUDGE_DEPTH });
          const rmUci = (refInf.infos[0] && refInf.infos[0].pv[0]) || refInf.bestmove;
          const rm = tmp.legalMoves().find((m) => C.moveUci(m) === rmUci);
          if (rm) {
            redArrow = [C.squareName(rm.from), C.squareName(rm.to)];
            refTxt = ` Враг бьёт ${tmp.san(rm)}.`;
          }
        } else if (tmp.isCheckmate()) {
          refTxt = ' Получаешь мат.';
        }

        const lossMax = Math.max(lossVsAlgo, lossVsBest).toFixed(2);
        return this._buildPayload({
          ok: false,
          status: `Ошибка на ${userSan} (потеря ${lossMax} п.).${refTxt} По формуле: ${recSan} [${reason}].`,
          red_arrow: redArrow,
          green_arrow: greenArrow
        });
      }

      this.undoStack.push({
        fen: this.board.fen(),
        playedUcis: Array.from(this.playedUcis),
        history: this.history.slice(),
        lastMove: this.lastMove ? this.lastMove.slice() : null,
        userMoves: this.userMoves,
        done: this.done,
        eval10: this.eval10,
        cleanGame: this.cleanGame,
        queue: this.queue.slice()
      });

      const fm = this.board.fullmove;
      const sanU = this.board.san(move);
      this.history.push(this.side === 'black' ? `${fm}...${sanU}` : `${fm}.${sanU}`);
      this.lastMove = [C.squareName(move.from), C.squareName(move.to)];
      this.board.push(move);
      this.playedUcis.add(uci);
      this.userMoves += 1;

      if (this.userMoves >= OPEN_CFG.TARGET_MOVES || this.board.isGameOver(true)) {
        this.done = true;
        if (this.board.isCheckmate()) {
          this.eval10 = this.board.turn !== scol ? 20.0 : -20.0;
        } else if (this.board.isGameOver(true)) {
          this.eval10 = 0.0;
        } else {
          const evInf = await this.engine.analyse(this.board.fen(), { depth: OPEN_CFG.JUDGE_DEPTH });
          this.eval10 = E.evalCp(evInf.infos[0], this.board.turn, scol);
        }
        if (this.cleanGame) {
          this.streak += 1;
          this._saveStreak();
        }
        const sign = this.eval10 > 0 ? '+' : '';
        let stMsg = `Дебют завершён (10 ходов). Оценка позиции: ${sign}${this.eval10.toFixed(2)} п.`;
        if (!this.cleanGame) stMsg += ' (были поправки по ходу)';
        return this._buildPayload({ ok: true, status: stMsg });
      }

      const om = await this._pickOpeningOppMove();
      const fmO = this.board.fullmove;
      const sanO = this.board.san(om);
      this.history.push(this.side === 'white' ? `${fm}...${sanO}` : `${fmO}.${sanO}`);
      this.lastMove = [C.squareName(om.from), C.squareName(om.to)];
      this.board.push(om);

      if (this.board.isGameOver(true)) {
        this.done = true;
        this.eval10 = this.board.isCheckmate() ? -20.0 : 0.0;
        return this._buildPayload({ ok: true, status: 'Партия закончилась досрочно.' });
      }

      return this._buildPayload({ ok: true, status: `Твой ход (${this.userMoves + 1}/${OPEN_CFG.TARGET_MOVES})` });
    }

    async _submitMidMove(move, uci) {
      const scol = this._sideColor();
      const isBlack = this.side === 'black';
      const exp = await this._resolveMidExpected();
      const boaUci = C.moveUci(exp.boaM);
      const bestUci = C.moveUci(exp.bestM);

      let userCp = exp.bestCp;
      if (uci === bestUci) {
        userCp = exp.bestCp;
      } else if (uci === boaUci) {
        userCp = exp.boaCp;
      } else {
        const rU = await this.engine.analyse(this.board.fen(), { depth: MID_CFG.JUDGE_DEPTH, searchmoves: [uci] });
        userCp = E.evalCp(rU.infos[0], this.board.turn, scol);
      }

      const lossVsBoa = Number((exp.boaCp - userCp).toFixed(2));
      const lossVsBest = Number((exp.bestCp - userCp).toFixed(2));
      const tol = this.strict ? MID_CFG.MAX_LOSS_STRICT : MID_CFG.MAX_LOSS_FREE;
      const isGood = (uci === boaUci || uci === bestUci) || (lossVsBoa <= tol && lossVsBest <= MID_CFG.MAX_LOSS_FREE);

      if (!isGood) {
        this.cleanGame = false;
        this.streak = 0;
        this._saveStreak();
        const recM = exp.boaCp >= exp.bestCp - 0.50 ? exp.boaM : exp.bestM;
        const recSan = this.board.san(recM);
        const userSan = this.board.san(move);
        const reason = exp.formalReason || R.MID_RULE_REASONS[exp.rule] || 'план миттельшпиля';

        const tmp = this.board.copy();
        tmp.push(move);
        let redArrow = null;
        let chainTxt = '';
        if (!tmp.isGameOver(false)) {
          const refInf = await this.engine.analyse(tmp.fen(), { depth: MID_CFG.JUDGE_DEPTH });
          const pv = (refInf.infos[0] && refInf.infos[0].pv) || [];
          if (pv.length > 0) {
            const rm = tmp.legalMoves().find((m) => C.moveUci(m) === pv[0]);
            if (rm) redArrow = [C.squareName(rm.from), C.squareName(rm.to)];
            const pvSans = [];
            const tPv = tmp.copy();
            for (const pUci of pv.slice(0, 3)) {
              const pm = tPv.legalMoves().find((m) => C.moveUci(m) === pUci);
              if (!pm) break;
              pvSans.push(tPv.san(pm));
              tPv.push(pm);
            }
            if (pvSans.length > 0) {
              chainTxt = ` Цепочка врага (2 хода): ${pvSans.join(' → ')}.`;
            }
          }
        } else if (tmp.isCheckmate()) {
          chainTxt = ' Получаешь мат.';
        }

        const lossMax = Math.max(lossVsBoa, lossVsBest).toFixed(2);
        return this._buildPayload({
          ok: false,
          status: `Ошибка на ${userSan} (потеря ${lossMax} п.).${chainTxt} Лучше ${recSan} (${reason}).`,
          red_arrow: redArrow,
          green_arrow: [C.squareName(recM.from), C.squareName(recM.to)]
        });
      }

      this.undoStack.push({
        fen: this.board.fen(),
        playedUcis: Array.from(this.playedUcis),
        history: this.history.slice(),
        lastMove: this.lastMove ? this.lastMove.slice() : null,
        done: this.done,
        cleanGame: this.cleanGame
      });

      const fm = this.board.fullmove;
      const sanU = this.board.san(move);
      this.history.push(isBlack ? `${fm}...${sanU}` : `${fm}.${sanU}`);
      this.lastMove = [C.squareName(move.from), C.squareName(move.to)];
      this.board.push(move);
      if (exp.planToken && uci === boaUci) this.playedUcis.add(exp.planToken);
      this.playedUcis.add(sanU.replace(/[+#]/g, ''));
      this.curEval = userCp;

      const metAfter = R.computeBoaMetrics(this.board, scol, isBlack);
      this.oppSafeMob = metAfter.opp_safe_mob;
      this.suffocation = metAfter.suffocation;

      const earlyCrush = fm >= 15 && userCp >= MID_CFG.EARLY_WIN_CP;
      if (fm >= MID_CFG.TARGET_END_MOVE || earlyCrush || this.board.isGameOver(true)) {
        this.done = true;
        if (this.cleanGame) {
          this.streak += 1;
          this._saveStreak();
        }
        const sgn = this.curEval > 0 ? '+' : '';
        const why = earlyCrush ? 'Разгром врага досрочно!' : `Миттельшпиль пройден (${fm} ходов).`;
        return this._buildPayload({
          ok: true,
          status: `${why} Оценка: ${sgn}${this.curEval.toFixed(2)} п. | Ходов у врага осталось: ${this.oppSafeMob}`
        });
      }

      const om = await this._pickMidOppMove();
      const fmO = this.board.fullmove;
      const sanO = this.board.san(om);
      this.history.push(!isBlack ? `${fm}...${sanO}` : `${fmO}.${sanO}`);
      this.lastMove = [C.squareName(om.from), C.squareName(om.to)];
      this.board.push(om);
      await this._updateMidMetrics();

      if (this.board.isGameOver(true)) {
        this.done = true;
        if (this.cleanGame) {
          this.streak += 1;
          this._saveStreak();
        }
        return this._buildPayload({ ok: true, status: 'Партия завершилась.' });
      }

      return this._buildPayload({ ok: true, status: `Твой ход (${this.board.fullmove}/${MID_CFG.TARGET_END_MOVE})` });
    }

    async undo() {
      if (this.undoStack.length === 0) {
        return this._buildPayload({ status: 'Нечего откатывать.' });
      }
      const snap = this.undoStack.pop();
      this.board = new C.Board(snap.fen);
      this.history = snap.history.slice();
      this.lastMove = snap.lastMove;
      this.done = snap.done;
      this.cleanGame = snap.cleanGame;

      if (this.stage === 'opening') {
        this.playedUcis = new Set(snap.playedUcis);
        this.userMoves = snap.userMoves;
        this.eval10 = snap.eval10;
        this.queue = snap.queue.slice();
        return this._buildPayload({ ok: true, status: `Ход откачен. Твой ход (${this.userMoves + 1}/${OPEN_CFG.TARGET_MOVES})` });
      }

      if (snap.playedUcis) this.playedUcis = new Set(snap.playedUcis);
      await this._updateMidMetrics();
      return this._buildPayload({ ok: true, status: `Ход откачен. Твой ход (${this.board.fullmove}/${MID_CFG.TARGET_END_MOVE})` });
    }

    async getHint() {
      if (this.done || this.board.isGameOver(false)) {
        return { green_arrow: null, status: 'Партия уже закончена.' };
      }
      if (this.stage === 'opening') {
        const exp = await this._resolveOpenExpected();
        const m = exp.expM;
        return {
          green_arrow: [C.squareName(m.from), C.squareName(m.to)],
          status: `Подсказка: ${this.board.san(m)} [${exp.formalReason}].`
        };
      }
      const exp = await this._resolveMidExpected();
      const m = exp.boaM;
      const reason = exp.formalReason || R.MID_RULE_REASONS[exp.rule] || 'план Удава';
      return {
        green_arrow: [C.squareName(m.from), C.squareName(m.to)],
        status: `Подсказка: ${this.board.san(m)} [${reason}].`
      };
    }

    setStrict(val) {
      this.strict = Boolean(val);
      return { strict: this.strict };
    }
  }

  global.HippoTrainer = { UnifiedTrainer };
})(window);
