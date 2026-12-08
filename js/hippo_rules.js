(function (global) {
  'use strict';

  const C = global.HippoChess;
  const S = C.SQUARES;

  const PIECE_VAL = {
    [C.PAWN]: 1,
    [C.KNIGHT]: 3,
    [C.BISHOP]: 3,
    [C.ROOK]: 5,
    [C.QUEEN]: 9,
    [C.KING]: 100
  };

  const V7_ORDER_TOKENS = ['g3', 'Bg2', 'e3', 'd3', 'Nd2', 'Ne2', 'h3', 'a3', 'b3', 'Bb2'];

  const OPENING_RULE_REASONS = {
    '0_TACTIC': 'скрытая 2-ходовая тактика — бери лучший ход по позиции',
    '1_CHECK_CAP': 'шах королю — забери шахующую фигуру',
    '1_CHECK_BLK': 'шах королю — закройся',
    '1_CHECK_EVADE': 'шах королю — уведи короля',
    '2_FREE_GIFT': 'у врага висит фигура или центральная пешка',
    '3_SAVE_CAPTURE': 'фигура под боем — забери нападающего',
    '3_SAVE_Q_BLK': 'напали на ферзя — закройся конём',
    '3_SAVE_Q_MOVE': 'напали на ферзя — уведи на безопасную клетку',
    '3_SAVE_RETREAT': 'фигура под боем — уведи на свои 1-3 ряды',
    '3_SAVE_BLOCK': 'фигура под боем без отступа — перекрой линию удара',
    '3_GUARD_F': 'ослаблено поле f7/f2 — защити',
    '3_GUARD_CENTER': 'центральная пешка d6/e6 (d3/e3) под двойным ударом — сбей или защити',
    '4_H_BLOCK': 'крайняя пешка или батарея на угол — ставь блок h6/h3',
    '4_G_LOCK': 'пешка дошла до угла — запри g5/g4',
    '4_TAKE_F': 'пешка f4/f5 под твоим замком — руби',
    '5_SAVE_RA8': 'ход пешкой открывает ладью — сначала убери ладью на b8/b1',
    '5_FALLBACK_OO': 'спрячь короля в 0-0'
  };

  const MID_RULE_REASONS = {
    '1_TACTIC_WIN': 'тактика / срыв врага — забирай материал или ставь удар',
    '1_TACTIC_DEF': 'прямая 2-ходовая угроза врага — точная защита',
    '2_BOA_TRADE': 'размен активной фигуры врага (лишаем его контригры)',
    '3_KING_PARKING': 'парковка/защита короля (0-0 при ферзях или уход в угол)',
    '4_LEVER_C': 'рычаг C (c4/c5) — главный подрыв при закрытом центре или после 0-0',
    '4_LEVER_B': 'рычаг B (b4/b5) — фланговый зажим и контригра против атак на короля',
    '4_LEVER_DE': 'рычаг в центре (d4/e4 или d5/e5) при целом панцире и ферзях',
    '5_BOA_SQUEEZE': 'тихое удушение — перевод фигуры на эталонное поле и сжатие ходов врага'
  };

  const SETUPS_BLACK = [
    ['e2e4', 'd2d4', 'b1c3', 'g1f3'],
    ['e2e4', 'd2d4', 'e4e5'],
    ['d2d4', 'e2e4', 'd4d5'],
    ['e2e4', 'd2d4', 'f2f4'],
    ['d2d4', 'e2e4', 'c1e3', 'd1d2'],
    ['e2e4', 'f1c4', 'g1f3', 'f3g5'],
    ['e2e4', 'f1c4', 'd1f3'],
    ['e2e4', 'd1h5', 'f1c4'],
    ['e2e4', 'd2d4', 'h2h4'],
    ['d2d4', 'e2e4', 'g1f3', 'c1g5'],
    ['d2d4', 'c1f4', 'g1f3', 'e2e3'],
    ['d2d4', 'c2c4', 'b1c3', 'd4d5'],
    ['c2c4', 'g2g3', 'b1c3', 'f1g2'],
    ['b2b3', 'c1b2', 'e2e3', 'g1f3'],
    ['d2d4', 'c2c4', 'd1a4', 'b1c3'],
    ['e2e4', 'f2f4', 'g1f3']
  ];

  const SETUPS_WHITE = [
    ['e7e5', 'd7d5', 'c7c5', 'b8c6'],
    ['e7e5', 'd7d5', 'e5e4'],
    ['d7d5', 'e7e5', 'd5d4'],
    ['e7e5', 'd7d5', 'f7f5', 'g8f6'],
    ['d7d5', 'e7e5', 'c8e6', 'd8d7'],
    ['e7e5', 'f8c5', 'g8f6', 'f6g4'],
    ['e7e5', 'f8c5', 'd8f6'],
    ['e7e5', 'd8h4', 'f8c5'],
    ['e7e5', 'd7d5', 'h7h5'],
    ['d7d5', 'e7e5', 'g8f6', 'c8g4'],
    ['c7c5', 'b8c6', 'd7d5', 'c8f5'],
    ['d7d5', 'c7c5', 'b8c6', 'd5d4'],
    ['c7c5', 'g7g6', 'b8c6', 'f8g7'],
    ['b7b6', 'c8b7', 'e7e6', 'g8f6'],
    ['d7d5', 'c7c5', 'd8a5', 'b8c6'],
    ['e7e5', 'f7f5', 'g8f6']
  ];

  function relRank(sq, isBlack) {
    const r = C.squareRank(sq);
    return isBlack ? (8 - r) : (r + 1);
  }

  function fileChar(sq) {
    return C.FILES[C.squareFile(sq)];
  }

  function tokenToUci(tok, isBlack) {
    const whiteMap = {
      a3: 'a2a3', b3: 'b2b3', c3: 'c2c3', d3: 'd2d3', e3: 'e2e3', f3: 'f2f3', g3: 'g2g3', h3: 'h2h3',
      a4: 'a2a4', b4: 'b2b4', c4: 'c2c4', d4: 'd2d4', e4: 'e2e4', f4: 'f2f4', g4: 'g2g4', h4: 'h2h4',
      Nd2: 'b1d2', Nc3: 'b1c3', Na3: 'b1a3',
      Ne2: 'g1e2', Nf3: 'g1f3', Nh3: 'g1h3',
      Bb2: 'c1b2', Bd2: 'c1d2', Be3: 'c1e3', Bf4: 'c1f4', Bg5: 'c1g5', Ba3: 'c1a3',
      Bg2: 'f1g2', Be2: 'f1e2', Bd3: 'f1d3', Bc4: 'f1c4', Bb5: 'f1b5',
      Qc2: 'd1c2', Qd2: 'd1d2', Qe2: 'd1e2', Qb3: 'd1b3', Qa4: 'd1a4', Qf3: 'd1f3', Qg4: 'd1g4', Qh5: 'd1h5',
      Rb1: 'a1b1', Rc1: 'a1c1', Rd1: 'a1d1', Rg1: 'h1g1', Ra3: 'a1a3', Rh3: 'h1h3',
      'O-O': 'e1g1', 'O-O-O': 'e1c1'
    };
    const u = whiteMap[tok] || (/^[a-h][1-8][a-h][1-8]$/.test(tok) ? tok : undefined);
    if (!u || !isBlack) return u;
    return u[0] + (9 - parseInt(u[1], 10)) + u[2] + (9 - parseInt(u[3], 10));
  }

  function realDefs(board, sideColor, sq) {
    const atts = board.attackers(sideColor, sq);
    let cnt = 0;
    for (let i = 0; i < atts.length; i++) {
      if (!board.isPinned(sideColor, atts[i])) cnt++;
    }
    return cnt;
  }

  function sqInMinus(board, sq, ownerColor) {
    const oppColor = !ownerColor;
    const atts = board.attackers(oppColor, sq);
    if (atts.length === 0) return false;
    const defs = realDefs(board, ownerColor, sq);
    if (atts.length > defs) return true;
    const p = board.pieceAt(sq);
    if (p) {
      let minAtt = 999;
      for (let i = 0; i < atts.length; i++) {
        const ap = board.pieceAt(atts[i]);
        if (ap && PIECE_VAL[ap.type] < minAtt) minAtt = PIECE_VAL[ap.type];
      }
      if (PIECE_VAL[p.type] > minAtt) return true;
    }
    return false;
  }

  function pieceEq(p, pt, col) {
    return p !== null && p.type === pt && p.color === col;
  }

  function computeBoaMetrics(boardAfter, sideColor, isBlack) {
    const oppColor = !sideColor;
    const enemyPawnCtrl = new Set();
    for (const pSq of boardAfter.pieces(C.PAWN, oppColor)) {
      for (const t of boardAfter.attacks(pSq)) enemyPawnCtrl.add(t);
    }

    let ourMob = 0;
    for (const pt of [C.KNIGHT, C.BISHOP, C.ROOK, C.QUEEN]) {
      for (const pSq of boardAfter.pieces(pt, sideColor)) {
        for (const tSq of boardAfter.attacks(pSq)) {
          if (!enemyPawnCtrl.has(tSq)) {
            const occ = boardAfter.pieceAt(tSq);
            if (!occ || occ.color === oppColor) ourMob += 1;
          }
        }
      }
    }

    const ourPawnCtrl = new Set();
    for (const pSq of boardAfter.pieces(C.PAWN, sideColor)) {
      for (const t of boardAfter.attacks(pSq)) ourPawnCtrl.add(t);
    }

    let oppSafeMob = 0;
    if (boardAfter.turn === oppColor && !boardAfter.isGameOver(false)) {
      for (const m of boardAfter.legalMoves()) {
        const attP = boardAfter.pieceAt(m.from);
        if (!attP) continue;
        if (attP.type > C.PAWN && ourPawnCtrl.has(m.to)) continue;
        if (
          boardAfter.attackers(sideColor, m.to).length > boardAfter.attackers(oppColor, m.to).length &&
          !boardAfter.isCapture(m)
        ) {
          continue;
        }
        oppSafeMob += 1;
      }
    }

    let enemyInf = 0;
    for (const pt of [C.PAWN, C.KNIGHT, C.BISHOP, C.ROOK, C.QUEEN]) {
      for (const pSq of boardAfter.pieces(pt, oppColor)) {
        if (relRank(pSq, isBlack) <= 4) enemyInf += 1;
      }
    }

    const gSh = isBlack ? S.G6 : S.G3;
    const bSh = isBlack ? S.B6 : S.B3;
    const shOk =
      (pieceEq(boardAfter.pieceAt(gSh), C.PAWN, sideColor) ? 1 : 0) +
      (pieceEq(boardAfter.pieceAt(bSh), C.PAWN, sideColor) ? 1 : 0);

    return {
      our_mob: ourMob,
      opp_safe_mob: oppSafeMob,
      suffocation: ourMob - oppSafeMob,
      enemy_infiltrated: enemyInf,
      shell_intact: shOk
    };
  }

  const HippoOpeningRef = {
    afterMoveSafe(board, move, sideColor, isBlack, allowEqualTrade = false) {
      const oppColor = !sideColor;
      const wasCap = board.isCapture(move);
      let capP = board.pieceAt(move.to);
      if (board.isEnPassant(move)) capP = { type: C.PAWN, color: oppColor };
      const capVal = (wasCap && capP) ? PIECE_VAL[capP.type] : 0;

      const tmp = board.copy();
      tmp.push(move);
      if (tmp.isGameOver(false)) return !tmp.isCheckmate();

      for (const r of tmp.legalMoves()) {
        if (tmp.givesCheck(r)) {
          const t2 = tmp.copy();
          t2.push(r);
          if (t2.isCheckmate()) return false;
          if (tmp.isCapture(r) && t2.isAttackedBy(oppColor, r.to)) {
            let nk = 0;
            for (const a of tmp.attackers(sideColor, r.to)) {
              const ap = tmp.pieceAt(a);
              if (ap && ap.type !== C.KING && !tmp.isPinned(sideColor, a)) nk++;
            }
            if (nk === 0) return false;
          }
        }
        const attR = tmp.pieceAt(r.from);
        if (attR && attR.type === C.KNIGHT && !tmp.isAttackedBy(sideColor, r.to)) {
          const t2 = tmp.copy();
          t2.push(r);
          let forkedHeavy = 0;
          for (const sq of t2.attacks(r.to)) {
            const sp = t2.pieceAt(sq);
            if (sp && sp.color === sideColor && (sp.type === C.QUEEN || sp.type === C.ROOK || sp.type === C.KING)) {
              forkedHeavy++;
            }
          }
          if (forkedHeavy >= 2) return false;
        }
      }

      for (const pt of [C.QUEEN, C.ROOK, C.BISHOP, C.KNIGHT]) {
        for (const sq of tmp.pieces(pt, sideColor)) {
          if (sqInMinus(tmp, sq, sideColor)) {
            if (allowEqualTrade && sq === move.to && capVal >= PIECE_VAL[pt]) continue;
            if (sq !== move.to && sqInMinus(board, sq, sideColor)) continue;
            return false;
          }
        }
      }

      const fHome = isBlack ? S.F7 : S.F2;
      if (tmp.attackers(oppColor, fHome).length > realDefs(tmp, sideColor, fHome)) {
        if (board.attackers(oppColor, fHome).length <= realDefs(board, sideColor, fHome)) return false;
      }

      const fPawnSq = isBlack ? S.F7 : S.F2;
      const gPawnSq = isBlack ? S.G6 : S.G3;
      for (const csq of (isBlack ? [S.D6, S.E6] : [S.D3, S.E3])) {
        if (pieceEq(tmp.pieceAt(csq), C.PAWN, sideColor)) {
          const tAtts = tmp.attackers(oppColor, csq).length;
          const tDefs = realDefs(tmp, sideColor, csq);
          let nonF = 0;
          for (const a of tmp.attackers(sideColor, csq)) {
            if (a !== fPawnSq && !tmp.isPinned(sideColor, a)) nonF++;
          }
          const fPinT = (
            (csq === S.E6 || csq === S.E3) &&
            tAtts > 0 &&
            nonF === 0 &&
            pieceEq(tmp.pieceAt(fPawnSq), C.PAWN, sideColor) &&
            pieceEq(tmp.pieceAt(gPawnSq), C.PAWN, sideColor) &&
            tmp.isAttackedBy(oppColor, gPawnSq) &&
            tmp.attackers(sideColor, gPawnSq).length <= 1
          );
          if (allowEqualTrade && wasCap && capVal >= 1 && move.to === csq) continue;
          if (tAtts > tDefs || fPinT) {
            const wasOver = (
              pieceEq(board.pieceAt(csq), C.PAWN, sideColor) &&
              board.attackers(oppColor, csq).length > realDefs(board, sideColor, csq)
            );
            if (!wasOver || move.to === csq || board.attackers(sideColor, csq).includes(move.from)) {
              return false;
            }
          }
        }
      }

      if (!(allowEqualTrade && capVal >= 2)) {
        for (const sq of [S.H6, S.H3, S.G6, S.G3, S.G5, S.G4]) {
          if (allowEqualTrade && wasCap && capVal >= 1 && sq === move.to) continue;
          if (pieceEq(tmp.pieceAt(sq), C.PAWN, sideColor)) {
            if (tmp.attackers(oppColor, sq).length > realDefs(tmp, sideColor, sq)) {
              if (sq === move.to || !board.isAttackedBy(oppColor, sq)) return false;
            }
          }
        }
      }

      return true;
    },

    chooseMove(board, side, playedUcis) {
      const sideColor = side === 'black' ? C.BLACK : C.WHITE;
      const oppColor = !sideColor;
      const isBlack = side === 'black';
      const order = V7_ORDER_TOKENS.map((t) => tokenToUci(t, isBlack));
      const legalMoves = board.legalMoves();
      const legalMap = new Map();
      for (const m of legalMoves) legalMap.set(C.moveUci(m), m);

      const tryUci = (u, allowEqual = false) => {
        const m = legalMap.get(u);
        if (m && this.afterMoveSafe(board, m, sideColor, isBlack, allowEqual)) return m;
        return null;
      };

      if (board.isCheck()) {
        const caps = [];
        for (const m of legalMoves) {
          if (board.isCapture(m)) {
            const att = board.pieceAt(m.from);
            let tgt = board.pieceAt(m.to);
            if (board.isEnPassant(m)) tgt = { type: C.PAWN, color: oppColor };
            if (att && tgt) {
              const safe = this.afterMoveSafe(board, m, sideColor, isBlack, true);
              if (att.type !== C.KING || safe) {
                caps.push([(safe ? 1000 : 0) + PIECE_VAL[tgt.type] * 20 - PIECE_VAL[att.type], m]);
              }
            }
          }
        }
        if (caps.length > 0) {
          caps.sort((a, b) => b[0] - a[0]);
          return [caps[0][1], '1_CHECK_CAP'];
        }
        const blkList = isBlack ? ['c7c6', 'b8d7', 'c8d7', 'g8e7'] : ['c2c3', 'b1d2', 'c1d2', 'g1e2'];
        for (const u of blkList) {
          const mv = tryUci(u);
          if (mv) return [mv, '1_CHECK_BLK'];
        }
        for (const m of legalMoves) {
          if (this.afterMoveSafe(board, m, sideColor, isBlack)) return [m, '1_CHECK_EVADE'];
        }
        return [legalMoves[0], '1_CHECK_EVADE'];
      }

      const homeBg = isBlack ? S.G7 : S.G2;
      let ourHeavyMinus = 0;
      for (const pt of [C.QUEEN, C.ROOK]) {
        for (const sq of board.pieces(pt, sideColor)) {
          if (sqInMinus(board, sq, sideColor) && PIECE_VAL[pt] > ourHeavyMinus) {
            ourHeavyMinus = PIECE_VAL[pt];
          }
        }
      }
      const snipeSqs = new Set([S.D4, S.E4, S.D5, S.E5, S.E6, S.D6, S.E3, S.D3, S.G6, S.G3, S.G5, S.G4, S.B6, S.B3]);
      let bestG = null;
      let bestSc = 0;
      for (const m of legalMoves) {
        if (board.isCapture(m)) {
          const tgt = board.pieceAt(m.to);
          const att = board.pieceAt(m.from);
          if (!tgt || !att) continue;
          if (tgt.type === C.PAWN && m.from === homeBg && att.type === C.BISHOP) continue;
          const oppDef = board.isAttackedBy(oppColor, m.to);
          if (tgt.type >= C.KNIGHT) {
            const gain = !oppDef ? PIECE_VAL[tgt.type] : (PIECE_VAL[tgt.type] - PIECE_VAL[att.type]);
            if (gain >= 2 && gain >= ourHeavyMinus && this.afterMoveSafe(board, m, sideColor, isBlack, true)) {
              const sc = gain * 100 - PIECE_VAL[att.type];
              if (sc > bestSc) { bestSc = sc; bestG = m; }
            }
          } else if (tgt.type === C.PAWN && snipeSqs.has(m.to) && !oppDef) {
            if (1 >= ourHeavyMinus && this.afterMoveSafe(board, m, sideColor, isBlack)) {
              let sc = 120 - PIECE_VAL[att.type];
              if ((m.from === S.F7 || m.from === S.F2) && (m.to === S.E6 || m.to === S.E3)) sc -= 5;
              if (sc > bestSc) { bestSc = sc; bestG = m; }
            }
          }
        }
      }
      if (bestG) return [bestG, '2_FREE_GIFT'];

      const inMinus = [];
      for (const pt of [C.QUEEN, C.ROOK, C.BISHOP, C.KNIGHT]) {
        for (const sq of board.pieces(pt, sideColor)) {
          if (sqInMinus(board, sq, sideColor)) inMinus.push([PIECE_VAL[pt], sq]);
        }
      }
      inMinus.sort((a, b) => b[0] - a[0]);
      for (const [, sq] of inMinus) {
        const atts = board.attackers(oppColor, sq);
        for (const aSq of atts) {
          for (const m of legalMoves) {
            if (m.to === aSq && this.afterMoveSafe(board, m, sideColor, isBlack, true)) {
              return [m, '3_SAVE_CAPTURE'];
            }
          }
        }
        const qHome = isBlack ? S.D8 : S.D1;
        if (board.pieceAt(sq).type === C.QUEEN && sq === qHome) {
          const attByKnight = atts.some((a) => { const p = board.pieceAt(a); return p && p.type === C.KNIGHT; });
          if (!attByKnight) {
            const mv = tryUci(isBlack ? 'g8e7' : 'g1e2') || tryUci(isBlack ? 'g8f6' : 'g1f3');
            if (mv) return [mv, '3_SAVE_Q_BLK'];
          }
          const qMoves = isBlack ? ['d8c7', 'd8f6', 'd8e7'] : ['d1c2', 'd1f3', 'd1e2'];
          for (const qu of qMoves) {
            const mv = tryUci(qu);
            if (mv) return [mv, '3_SAVE_Q_MOVE'];
          }
        }
        const retreats = [];
        const ptM = board.pieceAt(sq).type;
        for (const m of legalMoves) {
          if (m.from === sq && this.afterMoveSafe(board, m, sideColor, isBlack, true)) {
            const toRr = relRank(m.to, isBlack);
            let sc = toRr <= 3 ? 200 : ((toRr >= 6 && ptM === C.QUEEN) ? -400 : 0);
            if (!board.isAttackedBy(oppColor, m.to)) sc += 50;
            retreats.push([sc, m]);
          }
        }
        if (retreats.length > 0) {
          retreats.sort((a, b) => b[0] - a[0]);
          return [retreats[0][1], '3_SAVE_RETREAT'];
        }
        const blockCands = [];
        for (const m of legalMoves) {
          if (this.afterMoveSafe(board, m, sideColor, isBlack, true)) {
            const tBlk = board.copy();
            tBlk.push(m);
            if (!sqInMinus(tBlk, sq, sideColor)) {
              const pM = board.pieceAt(m.from);
              let scB = (pM && pM.type === C.KNIGHT) ? 100 : ((pM && pM.type === C.BISHOP) ? 60 : 10);
              if (pM && pM.type === C.PAWN && C.squareFile(m.from) === 5) scB -= 50;
              blockCands.push([scB, m]);
            }
          }
        }
        if (blockCands.length > 0) {
          blockCands.sort((a, b) => b[0] - a[0]);
          return [blockCands[0][1], '3_SAVE_BLOCK'];
        }
      }

      const fHome = isBlack ? S.F7 : S.F2;
      if (board.attackers(oppColor, fHome).length > realDefs(board, sideColor, fHome)) {
        const fGuards = isBlack ? ['e7e6', 'e8g8', 'g8e7', 'g8h6', 'd8e7'] : ['e2e3', 'e1g1', 'g1e2', 'g1h3', 'd1e2'];
        for (const u of fGuards) {
          const mv = tryUci(u);
          if (mv) return [mv, '3_GUARD_F'];
        }
      }

      const fPawnSq = isBlack ? S.F7 : S.F2;
      const gPawnSq = isBlack ? S.G6 : S.G3;
      for (const csq of (isBlack ? [S.D6, S.E6] : [S.D3, S.E3])) {
        if (pieceEq(board.pieceAt(csq), C.PAWN, sideColor)) {
          const atts = board.attackers(oppColor, csq);
          let nonF = 0;
          for (const a of board.attackers(sideColor, csq)) {
            if (a !== fPawnSq && !board.isPinned(sideColor, a)) nonF++;
          }
          const fPinnedToG = (
            (csq === S.E6 || csq === S.E3) &&
            atts.length > 0 &&
            nonF === 0 &&
            pieceEq(board.pieceAt(fPawnSq), C.PAWN, sideColor) &&
            pieceEq(board.pieceAt(gPawnSq), C.PAWN, sideColor) &&
            board.isAttackedBy(oppColor, gPawnSq) &&
            board.attackers(sideColor, gPawnSq).length <= 1
          );
          if (atts.length > realDefs(board, sideColor, csq) || fPinnedToG) {
            for (const aSq of atts) {
              for (const m of legalMoves) {
                if (m.from === csq && m.to === aSq && this.afterMoveSafe(board, m, sideColor, isBlack, true)) {
                  return [m, '3_GUARD_CENTER'];
                }
              }
            }
            for (const aSq of atts) {
              for (const m of legalMoves) {
                if (m.from === homeBg) {
                  const tp = board.pieceAt(m.to);
                  if (tp && tp.type === C.KNIGHT && board.isAttackedBy(oppColor, m.to)) continue;
                }
                if (m.to === aSq && this.afterMoveSafe(board, m, sideColor, isBlack, true)) {
                  return [m, '3_GUARD_CENTER'];
                }
              }
            }
            for (const m of legalMoves) {
              if (this.afterMoveSafe(board, m, sideColor, isBlack, true)) {
                const tC = board.copy();
                tC.push(m);
                if (
                  !pieceEq(tC.pieceAt(csq), C.PAWN, sideColor) ||
                  tC.attackers(oppColor, csq).length <= realDefs(tC, sideColor, csq)
                ) {
                  if (m.from === csq || C.squareFile(m.from) !== 5) {
                    return [m, '3_GUARD_CENTER'];
                  }
                }
              }
            }
          }
        }
      }

      const hUci = isBlack ? 'h7h6' : 'h2h3';
      const enemyFDeep = pieceEq(board.pieceAt(isBlack ? S.F5 : S.F4), C.PAWN, oppColor);
      const enemyFReady = pieceEq(board.pieceAt(isBlack ? S.F4 : S.F5), C.PAWN, oppColor);
      const hasBattery = (
        (pieceEq(board.pieceAt(isBlack ? S.E3 : S.E6), C.BISHOP, oppColor) &&
          pieceEq(board.pieceAt(isBlack ? S.D2 : S.D7), C.QUEEN, oppColor)) ||
        (pieceEq(board.pieceAt(isBlack ? S.G5 : S.G4), C.BISHOP, oppColor) &&
          pieceEq(board.pieceAt(isBlack ? S.D2 : S.D7), C.QUEEN, oppColor))
      );
      if (
        !playedUcis.has(hUci) &&
        !enemyFDeep &&
        !(enemyFReady && pieceEq(board.pieceAt(isBlack ? S.H4 : S.H5), C.PAWN, oppColor))
      ) {
        if (pieceEq(board.pieceAt(isBlack ? S.H4 : S.H5), C.PAWN, oppColor) || hasBattery) {
          const mv = tryUci(hUci);
          if (mv) return [mv, '4_H_BLOCK'];
        }
      }
      if (
        pieceEq(board.pieceAt(isBlack ? S.H5 : S.H4), C.PAWN, oppColor) &&
        pieceEq(board.pieceAt(isBlack ? S.H6 : S.H3), C.PAWN, sideColor) &&
        !pieceEq(board.pieceAt(isBlack ? S.F4 : S.F5), C.PAWN, oppColor)
      ) {
        const mv = tryUci(isBlack ? 'g6g5' : 'g3g4');
        if (mv) return [mv, '4_G_LOCK'];
      }

      const oppQh = isBlack ? S.H6 : S.H3;
      if (pieceEq(board.pieceAt(oppQh), C.QUEEN, oppColor)) {
        for (const u of (isBlack ? ['e7g8', 'h8g8'] : ['e2g1', 'h1g1'])) {
          const mv = tryUci(u);
          if (mv) return [mv, '3_SAVE_BLOCK'];
        }
      }

      const edReady =
        pieceEq(board.pieceAt(isBlack ? S.E6 : S.E3), C.PAWN, sideColor) &&
        pieceEq(board.pieceAt(isBlack ? S.D6 : S.D3), C.PAWN, sideColor);
      if (
        edReady &&
        pieceEq(board.pieceAt(isBlack ? S.G5 : S.G4), C.PAWN, sideColor) &&
        pieceEq(board.pieceAt(isBlack ? S.F4 : S.F5), C.PAWN, oppColor)
      ) {
        const mv = tryUci(isBlack ? 'g5f4' : 'g4f5', true);
        if (mv) return [mv, '4_TAKE_F'];
      }

      if (
        pieceEq(board.pieceAt(isBlack ? S.H5 : S.H4), C.PAWN, oppColor) &&
        pieceEq(board.pieceAt(isBlack ? S.G4 : S.G5), C.PAWN, oppColor)
      ) {
        const mv = tryUci(isBlack ? 'g6h5' : 'g3h4', true);
        if (mv) return [mv, '4_TAKE_F'];
      }

      if (edReady) {
        for (const cu of (isBlack ? ['d6e5', 'e6d5'] : ['e3d4', 'd3e4'])) {
          const lm = legalMap.get(cu);
          if (lm && board.isCapture(lm)) {
            const mv = tryUci(cu, true);
            if (mv) return [mv, '4_TAKE_F'];
          }
        }
      }

      const bUci = isBlack ? 'b7b6' : 'b2b3';
      const rbUci = isBlack ? 'a8b8' : 'a1b1';
      const ePushSq = isBlack ? S.E5 : S.E4;
      const rASq = isBlack ? S.A8 : S.A1;
      const oppQXray =
        pieceEq(board.pieceAt(isBlack ? S.F3 : S.F6), C.QUEEN, oppColor) &&
        !board.isAttackedBy(sideColor, rASq) &&
        board.pieceAt(ePushSq) === null;

      for (let idx = 1; idx <= order.length; idx++) {
        const uci = order[idx - 1];
        if (!playedUcis.has(uci) && legalMap.has(uci)) {
          if (uci === hUci && (enemyFDeep || enemyFReady)) continue;
          if (uci === bUci && oppQXray) continue;
          const mv = legalMap.get(uci);
          if (this.afterMoveSafe(board, mv, sideColor, isBlack)) {
            return [mv, '5_STEP_' + idx];
          }
          if (uci === bUci) {
            const mvRb = tryUci(rbUci);
            if (mvRb) return [mvRb, '5_SAVE_RA8'];
          }
        }
      }

      const mvOo = tryUci(isBlack ? 'e8g8' : 'e1g1');
      if (mvOo) return [mvOo, '5_FALLBACK_OO'];
      for (const m of legalMoves) {
        if (m.from !== homeBg && this.afterMoveSafe(board, m, sideColor, isBlack)) {
          return [m, '5_FALLBACK_SAFE'];
        }
      }
      return [legalMoves[0], '5_FORCED'];
    }
  };

  const DEFAULT_FORMAL_SPEC = {
    version: 1,
    source: 'default_pure_formal_v1',
    mode: 'L2_UNIFIED_2PLY',
    order: ['g3', 'Bg2', 'e3', 'd3', 'h3', 'Nd2', 'Ne2', 'a3', 'b3', 'Bb2'],
    tauCp: 95,
    pieceValues: { P: 100, N: 315, B: 330, R: 500, Q: 900, K: 0 },
    qDepth: 2
  };

  function pValCp(pt, pv) {
    if (pt === C.PAWN) return pv.P;
    if (pt === C.KNIGHT) return pv.N;
    if (pt === C.BISHOP) return pv.B;
    if (pt === C.ROOK) return pv.R;
    if (pt === C.QUEEN) return pv.Q;
    return 0;
  }

  function evalMaterial(board, pv) {
    const turn = board.turn;
    let score = 0;
    for (let sq = 0; sq < 64; sq++) {
      const v = board.cells[sq];
      if (v === 0) continue;
      const val = pValCp(Math.abs(v), pv);
      score += ((v > 0) === turn) ? val : -val;
    }
    return score;
  }

  function qSearchMaterial(board, alpha, beta, qd, allowChecks, pv) {
    const inChk = board.isCheck();
    if (!inChk) {
      const stand = evalMaterial(board, pv);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (qd <= 0) return alpha;
      const cands = [];
      const seen = new Set();
      const caps = board.legalCapturesFast();
      for (let i = 0; i < caps.length; i++) {
        const m = caps[i];
        seen.add((m.from << 10) | (m.to << 4) | (m.promotion || 0));
        const av = Math.abs(board.cells[m.from]);
        const tv = Math.abs(board.cells[m.to]) || C.PAWN;
        let prio = pValCp(tv, pv) * 10 - pValCp(av, pv);
        if (m.promotion) prio += 8000;
        cands.push([prio, m]);
      }
      if (allowChecks) {
        const ek = board.king(!board.turn);
        const ekf = ek !== -1 ? (ek & 7) : 4;
        const ekr = ek !== -1 ? (ek >> 3) : 4;
        const allM = board.legalMoves();
        for (let i = 0; i < allM.length; i++) {
          const m = allM[i];
          const key = (m.from << 10) | (m.to << 4) | (m.promotion || 0);
          if (seen.has(key)) continue;
          const tf = m.to & 7, tr = m.to >> 3;
          const ff = m.from & 7, fr = m.from >> 3;
          const near = (
            tf === ekf || tr === ekr || Math.abs(tf - ekf) === Math.abs(tr - ekr)
            || (Math.abs(tf - ekf) + Math.abs(tr - ekr) === 3)
            || ff === ekf || fr === ekr || Math.abs(ff - ekf) === Math.abs(fr - ekr)
          );
          if (near && board.givesCheck(m)) cands.push([500, m]);
        }
      }
      cands.sort((a, b) => b[0] - a[0]);
      for (let i = 0; i < cands.length; i++) {
        const nxt = board.copyFast();
        nxt.pushFast(cands[i][1]);
        const val = -qSearchMaterial(nxt, -beta, -alpha, qd - 1, false, pv);
        if (val >= beta) return beta;
        if (val > alpha) alpha = val;
      }
      return alpha;
    } else {
      const evasions = board.legalMoves();
      if (evasions.length === 0) return -20000 - qd;
      if (qd <= -2) return evalMaterial(board, pv);
      evasions.sort((a, b) => (board.isCapture(b) ? 1 : 0) - (board.isCapture(a) ? 1 : 0));
      for (let i = 0; i < evasions.length; i++) {
        const nxt = board.copyFast();
        nxt.pushFast(evasions[i]);
        const val = -qSearchMaterial(nxt, -beta, -alpha, qd - 1, qd >= 3, pv);
        if (val >= beta) return beta;
        if (val > alpha) alpha = val;
      }
      return alpha;
    }
  }

  function oppReplySearch(board, alpha, beta, qd, pv) {
    const replies = board.legalMoves();
    if (replies.length === 0) return board.isCheck() ? -20000 : 0;
    if (board.isInsufficientMaterial()) return 0;
    const ourK = board.king(!board.turn);
    const kf = ourK !== -1 ? (ourK & 7) : 4;
    const kr = ourK !== -1 ? (ourK >> 3) : 0;
    const ordered = [];
    for (let i = 0; i < replies.length; i++) {
      const r = replies[i];
      let prio = 0;
      if (board.isCapture(r)) {
        const av = Math.abs(board.cells[r.from]);
        const tv = Math.abs(board.cells[r.to]) || C.PAWN;
        prio += 2000 + pValCp(tv, pv) * 2 - pValCp(av, pv);
      }
      if (r.promotion) prio += 4000;
      const tf = r.to & 7, tr = r.to >> 3;
      if (tf === kf || tr === kr || Math.abs(tf - kf) === Math.abs(tr - kr) || Math.max(Math.abs(tf - kf), Math.abs(tr - kr)) <= 2) {
        prio += 300;
      }
      ordered.push([prio, r]);
    }
    ordered.sort((a, b) => b[0] - a[0]);
    for (let i = 0; i < ordered.length; i++) {
      const nxt = board.copyFast();
      nxt.pushFast(ordered[i][1]);
      if (nxt.isCheck() && nxt.legalMoves().length === 0) return 19995;
      const val = -qSearchMaterial(nxt, -beta, -alpha, qd, nxt.isCheck(), pv);
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    }
    return alpha;
  }

  function evalV2(board, move, minCutoff, qd, pv) {
    const nxt = board.copyFast();
    nxt.pushFast(move);
    const nxtLegal = nxt.legalMoves();
    if (nxtLegal.length === 0) return nxt.isCheck() ? 20000 : 0;
    if (nxt.isInsufficientMaterial()) return 0;
    const betaOpp = minCutoff <= -29000 ? 30000 : (-minCutoff + 1);
    return -oppReplySearch(nxt, -30000, betaOpp, qd, pv);
  }

  function midEvalLeaf(board, pv, checkThreats = true) {
    const t = board.turn;
    const o = !t;
    const cells = board.cells;
    let mat = 0;
    let wPos = 0;
    let wbCnt = 0;
    let bbCnt = 0;
    let wHasQ = false;
    let bHasQ = false;
    let wkSq = -1;
    let bkSq = -1;
    const wPFiles = [0, 0, 0, 0, 0, 0, 0, 0];
    const bPFiles = [0, 0, 0, 0, 0, 0, 0, 0];
    const wRooks = [];
    const bRooks = [];
    const ourMajMin = [];

    for (let sq = 0; sq < 64; sq++) {
      const v = cells[sq];
      if (v === 0) continue;
      const pt = Math.abs(v);
      const col = v > 0;
      const f = sq & 7;
      const r = sq >> 3;
      const inC4 = (f === 3 || f === 4) && (r === 3 || r === 4);
      const inC16 = f >= 2 && f <= 5 && r >= 2 && r <= 5;
      const cp = pValCp(pt, pv);
      mat += (col === t) ? cp : -cp;
      if (col === t && pt >= C.KNIGHT && pt <= C.QUEEN) ourMajMin.push(sq);

      if (pt === C.PAWN) {
        if (col) {
          wPFiles[f]++;
          if (inC4) wPos += 12;
          if (inC16) wPos += 6;
          if (r >= 5) wPos += 14;
        } else {
          bPFiles[f]++;
          if (inC4) wPos -= 12;
          if (inC16) wPos -= 6;
          if (r <= 2) wPos -= 14;
        }
      } else if (pt === C.KNIGHT) {
        let d = (inC16 ? 14 : 0) + (inC4 ? 10 : 0) - ((f === 0 || f === 7) ? 14 : 0);
        if (col) { if (r === 0) d -= 12; wPos += d; } else { if (r === 7) d -= 12; wPos -= d; }
      } else if (pt === C.BISHOP) {
        let d = inC16 ? 8 : 0;
        if (col) { wbCnt++; if (r === 0) d -= 10; wPos += d; } else { bbCnt++; if (r === 7) d -= 10; wPos -= d; }
      } else if (pt === C.ROOK) {
        const cd = (f >= 2 && f <= 4) ? 10 : 0;
        if (col) { wPos += cd + (r === 6 ? 15 : 0); wRooks.push(f); } else { wPos -= cd + (r === 1 ? 15 : 0); bRooks.push(f); }
      } else if (pt === C.QUEEN) {
        if (col) { wHasQ = true; if (r === 1 || r === 2) wPos += 8; } else { bHasQ = true; if (r === 6 || r === 5) wPos -= 8; }
      } else if (pt === C.KING) {
        if (col) wkSq = sq; else bkSq = sq;
      }
    }

    if (wbCnt >= 2) wPos += 15;
    if (bbCnt >= 2) wPos -= 15;
    for (const f of wRooks) { if (wPFiles[f] === 0) wPos += (bPFiles[f] === 0 ? 18 : 11); }
    for (const f of bRooks) { if (bPFiles[f] === 0) wPos -= (wPFiles[f] === 0 ? 18 : 11); }
    for (let f = 0; f < 8; f++) { if (wPFiles[f] >= 2) wPos -= 10; if (bPFiles[f] >= 2) wPos += 10; }

    if (bHasQ && wkSq !== -1) {
      if (cells[9] === C.BISHOP) wPos += 20;
      if (cells[14] === C.BISHOP) wPos += 20;
      if (cells[9] === C.BISHOP && cells[18] === C.KNIGHT && cells[10] === C.PAWN) wPos -= 18;
      const wf = wkSq & 7, wr = wkSq >> 3;
      if (wf >= 6 && (wr === 0 || (wr === 1 && wf === 7))) {
        let sh = 0;
        for (const s of [13, 14, 15, 21, 22, 23]) { if (cells[s] === C.PAWN) sh++; }
        wPos += sh >= 3 ? 16 : -18;
        if (cells[15] !== C.PAWN && cells[23] !== C.PAWN) wPos -= 42;
        if (cells[14] !== C.PAWN && cells[22] !== C.PAWN) wPos -= 38;
        if (checkThreats) {
          for (const kAdj of board.attacks(wkSq)) {
            if (cells[kAdj] === -C.QUEEN) wPos -= 65;
            const ba = board.attackers(C.BLACK, kAdj);
            if (ba.length >= 2 && ba.some((a) => cells[a] === -C.QUEEN) && board.attackers(C.WHITE, kAdj).length <= 1) {
              wPos -= 290; break;
            }
          }
        }
      } else if (wr === 0 && wf >= 3 && wf <= 5) { wPos -= 24; }
    }
    if (wHasQ && bkSq !== -1) {
      if (cells[49] === -C.BISHOP) wPos -= 20;
      if (cells[54] === -C.BISHOP) wPos -= 20;
      if (cells[49] === -C.BISHOP && cells[42] === -C.KNIGHT && cells[50] === -C.PAWN) wPos += 18;
      const bf = bkSq & 7, br = bkSq >> 3;
      if (bf >= 6 && (br === 7 || (br === 6 && bf === 7))) {
        let sh = 0;
        for (const s of [53, 54, 55, 45, 46, 47]) { if (cells[s] === -C.PAWN) sh++; }
        wPos -= sh >= 3 ? 16 : -18;
        if (cells[55] !== -C.PAWN && cells[47] !== -C.PAWN) wPos += 42;
        if (cells[54] !== -C.PAWN && cells[46] !== -C.PAWN) wPos += 38;
        if (checkThreats) {
          for (const kAdj of board.attacks(bkSq)) {
            if (cells[kAdj] === C.QUEEN) wPos += 65;
            const wa = board.attackers(C.WHITE, kAdj);
            if (wa.length >= 2 && wa.some((a) => cells[a] === C.QUEEN) && board.attackers(C.BLACK, kAdj).length <= 1) {
              wPos += 290; break;
            }
          }
        }
      } else if (br === 7 && bf >= 3 && bf <= 5) { wPos += 24; }
    }

    const posStm = t === C.WHITE ? wPos : -wPos;
    let threatPen = 0;
    if (checkThreats) {
      const hot = [];
      let pawnHit = 0;
      for (const sq of ourMajMin) {
        const val = pValCp(Math.abs(cells[sq]), pv);
        const oa = board.attackers(o, sq);
        if (oa.length === 0) continue;
        let minA = 1000;
        for (const aSq of oa) { const av = pValCp(Math.abs(cells[aSq]), pv); if (av < minA) minA = av; }
        if (val > minA) { hot.push(val - minA); if (minA === pv.P) pawnHit++; }
        else {
          const od = board.attackers(t, sq);
          if (od.length === 0 || oa.length > od.length) hot.push(val);
        }
      }
      if (hot.length >= 2) { hot.sort((a, b) => b - a); threatPen = Math.floor(hot[1] * 0.85); }
      else if (hot.length === 1) { threatPen = pawnHit > 0 ? 36 : 18; }
      let hangP = 0;
      for (const psq of board.pieces(C.PAWN, t)) {
        const pf = psq & 7;
        if (pf >= 2 && pf <= 5) {
          const poa = board.attackers(o, psq);
          if (poa.length > 0) {
            const pod = board.attackers(t, psq);
            if (pod.length === 0 || poa.length > pod.length) hangP++;
          }
        }
      }
      if (hangP > 0) threatPen += hangP === 1 ? 40 : 75;
    }
    return mat + posStm - threatPen;
  }

  function midQSearch(board, alpha, beta, qd, pv) {
    const inChk = board.isCheck();
    if (!inChk) {
      const stand = midEvalLeaf(board, pv, qd === 2);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (qd <= 0) return alpha;
      const caps = board.legalCapturesFast();
      const cands = [];
      for (let i = 0; i < caps.length; i++) {
        const m = caps[i];
        const av = Math.abs(board.cells[m.from]);
        const tv = Math.abs(board.cells[m.to]) || C.PAWN;
        if (!m.promotion && stand + pValCp(tv, pv) + 190 <= alpha) continue;
        cands.push([pValCp(tv, pv) * 10 - pValCp(av, pv) + (m.promotion ? 8000 : 0), m]);
      }
      cands.sort((a, b) => b[0] - a[0]);
      for (let i = 0; i < cands.length; i++) {
        const nxt = board.copyFast();
        nxt.pushFast(cands[i][1]);
        const val = -midQSearch(nxt, -beta, -alpha, qd - 1, pv);
        if (val >= beta) return beta;
        if (val > alpha) alpha = val;
      }
      return alpha;
    } else {
      const evasions = board.legalMoves();
      if (evasions.length === 0) return -20000 - qd;
      if (qd <= -2) return midEvalLeaf(board, pv);
      evasions.sort((a, b) => (board.isCapture(b) ? 1 : 0) - (board.isCapture(a) ? 1 : 0));
      for (let i = 0; i < evasions.length; i++) {
        const nxt = board.copyFast();
        nxt.pushFast(evasions[i]);
        const val = -midQSearch(nxt, -beta, -alpha, qd - 1, pv);
        if (val >= beta) return beta;
        if (val > alpha) alpha = val;
      }
      return alpha;
    }
  }

  function midOppReply(board, alpha, beta, qd, pv) {
    const replies = board.legalMoves();
    if (replies.length === 0) return board.isCheck() ? -20000 : 0;
    if (board.isInsufficientMaterial()) return 0;
    const ordered = [];
    for (let i = 0; i < replies.length; i++) {
      const r = replies[i];
      let prio = 0;
      if (board.isCapture(r)) {
        const av = Math.abs(board.cells[r.from]);
        const tv = Math.abs(board.cells[r.to]) || C.PAWN;
        prio = (tv >= av ? 5000 : 1500) + pValCp(tv, pv) - pValCp(av, pv);
      } else if (r.promotion) { prio = 6500; } else if (board.givesCheck(r)) { prio = 4200; }
      ordered.push([prio, r]);
    }
    ordered.sort((a, b) => b[0] - a[0]);
    for (let i = 0; i < ordered.length; i++) {
      const nxt = board.copyFast();
      nxt.pushFast(ordered[i][1]);
      const val = -midQSearch(nxt, -beta, -alpha, qd, pv);
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    }
    return alpha;
  }

  function evalV2Mid(board, move, minCutoff, qd, pv) {
    const nxt = board.copyFast();
    nxt.pushFast(move);
    if (nxt.isInsufficientMaterial()) return 0;
    const betaOpp = minCutoff <= -29000 ? 30000 : (-minCutoff + 1);
    const vNws = midOppReply(nxt, betaOpp - 1, betaOpp, qd, pv);
    if (vNws >= betaOpp || minCutoff <= -29000) return -vNws;
    return -midOppReply(nxt, -30000, betaOpp, qd, pv);
  }

  const STRAT_SYNC_KEY = 'hippo_pwa_strat_sync_v2';

  function normalizePresetItem(src, fallbackId, fallbackLabel) {
    const order = Array.isArray(src.order) && src.order.length ? src.order.slice() : DEFAULT_FORMAL_SPEC.order.slice();
    const mode = src.mode || DEFAULT_FORMAL_SPEC.mode;
    const tauCp = typeof src.tauCp === 'number' ? src.tauCp : DEFAULT_FORMAL_SPEC.tauCp;
    const id = src.id || fallbackId;
    const stage = src.stage || (src.midCfg ? 'MIDDLEGAME' : 'OPENING');
    const tauStr = tauCp >= 90000 ? '∞' : String(tauCp);
    const label = src.label || fallbackLabel || `${mode.slice(0, 2)} τ=${tauStr} | ${order.slice(0, 4).join(' ')}...`;
    return {
      id,
      label,
      stage,
      midCfg: src.midCfg || null,
      rules: src.rules ? Object.assign({}, src.rules) : null,
      version: src.version || DEFAULT_FORMAL_SPEC.version,
      source: src.source || DEFAULT_FORMAL_SPEC.source,
      mode,
      order,
      tauCp,
      tauEarlyCp: typeof src.tauEarlyCp === 'number' ? src.tauEarlyCp : tauCp,
      tauLossCp: typeof src.tauLossCp === 'number' ? src.tauLossCp : null,
      altOrder: Array.isArray(src.altOrder) && src.altOrder.length ? src.altOrder.slice() : null,
      pieceValues: Object.assign({}, DEFAULT_FORMAL_SPEC.pieceValues, src.pieceValues || {}),
      qDepth: typeof src.qDepth === 'number' ? src.qDepth : DEFAULT_FORMAL_SPEC.qDepth,
      stats: src.stats || null
    };
  }

  function midTokenToMove(board, tok, isBlack) {
    const legal = board.legalMoves();
    if (tok === 'O-O' || tok === 'O-O-O') {
      const u = tok === 'O-O' ? (isBlack ? 'e8g8' : 'e1g1') : (isBlack ? 'e8c8' : 'e1c1');
      return legal.find((m) => C.moveUci(m) === u) || null;
    }
    const mirrorRank = (rCh) => isBlack ? String(9 - parseInt(rCh, 10)) : rCh;
    if (tok.length === 4 && tok[0] >= 'a' && tok[0] <= 'h' && tok[2] >= 'a' && tok[2] <= 'h') {
      const u = isBlack ? (tok[0] + mirrorRank(tok[1]) + tok[2] + mirrorRank(tok[3])) : tok;
      const exact = legal.find((m) => C.moveUci(m) === u);
      if (exact) return exact;
      const targetSq = u.slice(2, 4);
      const srcW = tok.slice(0, 2);
      if (tok[0] === tok[2]) {
        return legal.find((m) => {
          const p = board.pieceAt(m.from);
          return p && p.type === C.PAWN && !board.isCapture(m) && C.squareName(m.to) === targetSq;
        }) || null;
      }
      const expPt = srcW === 'd1' ? C.QUEEN : (['a1', 'f1', 'h1'].includes(srcW) ? C.ROOK : (['b1', 'g1', 'd2', 'e2', 'c3', 'f3'].includes(srcW) ? C.KNIGHT : (['c1', 'f1', 'b2', 'g2'].includes(srcW) ? C.BISHOP : 0)));
      if (expPt) {
        return legal.find((m) => {
          const p = board.pieceAt(m.from);
          return p && p.type === expPt && C.squareName(m.to) === targetSq;
        }) || null;
      }
      return null;
    }
    if (tok.length === 2 && tok[0] >= 'a' && tok[0] <= 'h') {
      const targetSq = tok[0] + mirrorRank(tok[1]);
      for (const m of legal) {
        const p = board.pieceAt(m.from);
        if (p && p.type === C.PAWN && !board.isCapture(m) && C.squareName(m.to) === targetSq) return m;
      }
      return null;
    }
    const pMap = { Q: C.QUEEN, N: C.KNIGHT, R: C.ROOK, B: C.BISHOP, K: C.KING };
    const pt = pMap[tok[0]];
    if (!pt || tok.length < 3) return null;
    const targetSq = tok[1] + mirrorRank(tok[2]);
    for (const m of legal) {
      const p = board.pieceAt(m.from);
      if (p && p.type === pt && C.squareName(m.to) === targetSq) return m;
    }
    return null;
  }

  const PureFormalOpening = {
    _activeOpenId: null,
    _activeMidId: null,

    _getStore(stage = 'opening') {
      const isMid = stage === 'middlegame';
      const raw = global.HIPPO_FORMAL_OPENING || {};
      let all = [];
      if (Array.isArray(raw.presets) && raw.presets.length > 0) {
        all = raw.presets.map((p, idx) => normalizePresetItem(p, 'STRAT_' + idx));
      } else if (Array.isArray(raw.order) && raw.order.length > 0) {
        all = [normalizePresetItem(raw, raw.id || 'SAVED_MAIN', raw.label || `Сохранённая (${raw.order.slice(0, 4).join(' ')})`)];
      }
      let presets = all.filter((p) => (isMid ? p.stage === 'MIDDLEGAME' : p.stage !== 'MIDDLEGAME'));
      if (!isMid && presets.length === 0) {
        presets = [normalizePresetItem(DEFAULT_FORMAL_SPEC, 'DEFAULT', 'Базовая формула (τ=95)')];
      }
      if (isMid) {
        presets.push({
          id: 'BOA_DEFAULT',
          label: 'Удав Stockfish (классический оракул)',
          stage: 'MIDDLEGAME',
          mode: 'BOA_SF',
          order: [],
          tauCp: 35,
          midCfg: null,
          pieceValues: DEFAULT_FORMAL_SPEC.pieceValues,
          qDepth: 4
        });
      }
      const rawFileId = isMid ? raw.activeMidId : raw.activeId;
      const fileActiveId = (rawFileId && presets.some((p) => p.id === rawFileId)) ? rawFileId : presets[0].id;
      const lsKey = STRAT_SYNC_KEY + '_' + (isMid ? 'MID' : 'OPEN');
      let activeId = isMid ? this._activeMidId : this._activeOpenId;
      if (!activeId || !presets.some((p) => p.id === activeId)) {
        activeId = fileActiveId;
        try {
          const saved = JSON.parse(global.localStorage.getItem(lsKey) || 'null');
          if (saved && saved.fileActiveId === fileActiveId && saved.userSelectedId && presets.some((p) => p.id === saved.userSelectedId)) {
            activeId = saved.userSelectedId;
          } else {
            global.localStorage.setItem(lsKey, JSON.stringify({ fileActiveId, userSelectedId: fileActiveId }));
          }
        } catch (_) {}
        if (isMid) this._activeMidId = activeId;
        else this._activeOpenId = activeId;
      }
      return { presets, fileActiveId, activeId, lsKey };
    },

    getPresets(stage = 'opening') {
      return this._getStore(stage).presets.map((p) => ({
        id: p.id,
        label: p.label,
        stage: p.stage,
        mode: p.mode,
        tauCp: p.tauCp,
        tauEarlyCp: typeof p.tauEarlyCp === 'number' ? p.tauEarlyCp : p.tauCp,
        tauLossCp: typeof p.tauLossCp === 'number' ? p.tauLossCp : null,
        altOrder: p.altOrder ? p.altOrder.slice() : null,
        rules: p.rules || null,
        order: p.order.slice()
      }));
    },

    getActiveId(stage = 'opening') {
      return this._getStore(stage).activeId;
    },

    setActiveId(id, stage = 'opening') {
      const isMid = stage === 'middlegame';
      const store = this._getStore(stage);
      const hit = store.presets.find((p) => p.id === id);
      if (!hit) return this.getSpec(stage);
      if (isMid) this._activeMidId = hit.id;
      else this._activeOpenId = hit.id;
      try {
        global.localStorage.setItem(store.lsKey, JSON.stringify({ fileActiveId: store.fileActiveId, userSelectedId: hit.id }));
      } catch (_) {}
      return hit;
    },

    getSpec(stage = 'opening') {
      const store = this._getStore(stage);
      return store.presets.find((p) => p.id === store.activeId) || store.presets[0];
    },

    tokenDisplay(tok, isBlack) {
      let out = tok;
      if (isBlack && tok !== 'O-O' && tok !== 'O-O-O') {
        out = tok.replace(/[1-8]/g, (d) => String(9 - parseInt(d, 10)));
      }
      if (/^[a-h][1-8][a-h][1-8]$/.test(out)) {
        return out.slice(0, 2) + '→' + out.slice(2, 4);
      }
      return out;
    },

    getOrderPairs(side, useAltOrder = false) {
      const spec = this.getSpec();
      const isBlack = side === 'black';
      const ordList = (isBlack && useAltOrder && Array.isArray(spec.altOrder)) ? spec.altOrder : spec.order;
      return ordList.map((tok) => [this.tokenDisplay(tok, isBlack), tokenToUci(tok, isBlack)]);
    },

    getSpecSummaryLines(side) {
      const spec = this.getSpec();
      const pv = spec.pieceValues;
      const pStr = (v) => (v / 100).toFixed(2);
      const tauP = pStr(spec.tauCp);
      const lines = [
        `Стоимость фигур: Пешка=${pStr(pv.P)}, Конь=${pStr(pv.N)}, Слон=${pStr(pv.B)}, Ладья=${pStr(pv.R)}, Ферзь=${pStr(pv.Q)}.`,
        `Проверка каждого хода: смотрит, не теряется ли материал после лучшего ответа соперника и взятий (${spec.qDepth} полухода вперёд).`
      ];
      if (spec.mode === 'L0_BLIND') {
        lines.push('Режим порядка (L0): если нет шаха, шаги списка делаются строго по очереди без проверки потерь.');
      } else if (spec.mode === 'L1_SELF_INVARIANT') {
        lines.push(`Допуск по материалу (L1, порог ${tauP} п.): шаг списка выполняется, если не проигрывает больше ${tauP} п. своего материала.`);
      } else {
        lines.push(`Допуск от лучшего хода (L2, порог ${tauP} п.): шаг списка выполняется, если не уступает сильнейшему тактическому ходу больше чем на ${tauP} п.`);
      }
      const rl = spec.rules || {};
      const ruleNames = [];
      if (rl.punish) ruleNames.push('сруб висячей фигуры (≥2 п.)');
      if (rl.recap) ruleNames.push('отыгрыш на клетке взятия');
      if (rl.lock_g) ruleNames.push('замок h6/g5 против линии h');
      if (rl.oo_open) ruleNames.push('0-0 при вскрытии центра');
      if (rl.trade_inv) ruleNames.push('размен вторгшейся фигуры на 4-м ряду');
      if (rl.anti_push) ruleNames.push('анти-таран центра e5/d5');
      if (rl.f_guard) ruleNames.push('защита f7/f2 при двойном ударе');
      if (typeof spec.tauLossCp === 'number' && spec.mode === 'L2_UNIFIED_2PLY') {
        lines.push(`Асимметричная защита: свой материал не теряется (> ${pStr(spec.tauLossCp)} п.), отвлечение от списка только при упущении > ${tauP} п.`);
      }
      if (typeof spec.tauEarlyCp === 'number' && spec.tauEarlyCp !== spec.tauCp && spec.mode !== 'L0_BLIND') {
        lines.push(`Первые 4 хода порог строже: ${pStr(spec.tauEarlyCp)} п., далее ${tauP} п.`);
      }
      if (Array.isArray(spec.altOrder) && spec.altOrder.length > 0) {
        lines.push('За Чёрных против 1.e4 используется отдельная ветка порядка.');
      }
      if (ruleNames.length > 0) {
        lines.push('Микро-правила перед списком: ' + ruleNames.join('; ') + '.');
      }
      return lines;
    },

    getFormalRules(side) {
      const spec = this.getSpec();
      const tauP = (spec.tauCp / 100).toFixed(2);
      const rl = spec.rules || {};
      const ruleNames = [];
      if (rl.punish) ruleNames.push('сруб бесплатной фигуры');
      if (rl.recap) ruleNames.push('отыгрыш на клетке взятия');
      if (rl.lock_g) ruleNames.push('замок линии h');
      if (rl.oo_open) ruleNames.push('0-0 при вскрытии центра');
      if (rl.trade_inv) ruleNames.push('размен вторжения на 4-м ряду');
      if (rl.anti_push) ruleNames.push('анти-таран центра e5/d5');
      if (rl.f_guard) ruleNames.push('защита f7/f2');
      let r2 = '';
      if (spec.mode === 'L0_BLIND') {
        r2 = 'Возьми первый несыгранный и легальный ход из списка порядка.';
      } else if (spec.mode === 'L1_SELF_INVARIANT') {
        r2 = `Иди по списку слева направо и бери первый ход, после которого ты теряешь не больше ${tauP} п. материала. Если потеря больше — пропускай его и проверяй следующий.`;
      } else if (typeof spec.tauLossCp === 'number') {
        const tlP = (spec.tauLossCp / 100).toFixed(2);
        r2 = `Иди по списку слева направо и бери первый ход, где ты теряешь не больше ${tlP} п. своего материала и уступаешь лучшему шансу не больше ${tauP} п.`;
      } else {
        r2 = `Иди по списку слева направо и бери первый ход, который уступает лучшему тактическому ходу на доске не больше чем на ${tauP} п. Если разница больше — пропускай и проверяй следующий.`;
      }
      if (ruleNames.length > 0) {
        r2 = 'Сначала проверь микро-правила (' + ruleNames.join(', ') + '). Иначе: ' + r2;
      }
      const tieTxt = 'При равенстве приоритет: 1) рокировка 0-0; 2) ход из списка; 3) фигура/пешка на 1–3 рядах; 4) прочие ходы не королём; 5) ход королём.';
      return [
        { id: 'R1', title: '1. Шах твоему королю', expr: 'Выбери защиту от шаха с лучшим сохранением материала. ' + tieTxt },
        { id: 'R2', title: '2. Шаха нет — ход по списку', expr: r2 },
        { id: 'R3', title: '3. Список закончен или шаги опасны', expr: 'Выбери сильнейший тактический ход на доске. ' + tieTxt }
      ];
    },

    decide(board, side, playedUcis, lastCapSq = null, useAltOrder = false) {
      const spec = this.getSpec();
      const isBlack = side === 'black';
      const pv = spec.pieceValues;
      const qd = spec.qDepth;
      const effOrder = (isBlack && useAltOrder && Array.isArray(spec.altOrder)) ? spec.altOrder : spec.order;
      const tau = (typeof spec.tauEarlyCp === 'number' && (!playedUcis || playedUcis.size < 4)) ? spec.tauEarlyCp : spec.tauCp;
      const legal = board.legalMoves();
      const legalMap = new Map();
      for (const m of legal) legalMap.set(C.moveUci(m), m);

      const nextSteps = [];
      const nextRank = new Map();
      effOrder.forEach((tok, i) => {
        const uci = tokenToUci(tok, isBlack);
        if (!playedUcis.has(uci) && legalMap.has(uci)) {
          nextSteps.push({
            step: i + 1,
            tok: this.tokenDisplay(tok, isBlack),
            uci,
            move: legalMap.get(uci)
          });
          nextRank.set(uci, i + 1);
        }
      });

      const hasCastle = isBlack ? ((board.castling & 12) !== 0) : ((board.castling & 3) !== 0);
      const tiePrio = (m) => {
        const u = C.moveUci(m);
        if (board.isCastling(m) && C.squareFile(m.to) === 6) return 60;
        if (nextRank.has(u)) return 50 - nextRank.get(u);
        const p = board.pieceAt(m.from);
        if (!p || p.type === C.KING) return 0;
        const frRr = relRank(m.from, isBlack);
        const toRr = relRank(m.to, isBlack);
        const tf = C.squareFile(m.to);
        const ff = C.squareFile(m.from);
        if (board.isCapture(m)) return (tf >= 2 && tf <= 5) ? 34 : 28;
        if (p.type === C.KNIGHT || p.type === C.BISHOP) {
          if (frRr >= 2 && toRr === 1) return 4;
          if (frRr === 1 && toRr >= 2 && toRr <= 4 && tf >= 1 && tf <= 6) return 30;
          if (toRr >= 2 && toRr <= 4 && tf >= 1 && tf <= 6) return 24;
          return 12;
        }
        if (p.type === C.PAWN) {
          if (ff === 5 && hasCastle) return 3;
          if (toRr <= 4) return (tf >= 2 && tf <= 5) ? 24 : 20;
          return 12;
        }
        return 10;
      };

      if (board.isCheck()) {
        const sorted = legal.slice().sort((a, b) => tiePrio(b) - tiePrio(a));
        let bestM = sorted[0], bestV2 = -30000, bestTie = -1;
        for (const m of sorted) {
          const v = evalV2(board, m, -30000, qd, pv);
          const tp = tiePrio(m);
          if (v > bestV2 || (v === bestV2 && tp > bestTie)) {
            bestV2 = v; bestM = m; bestTie = tp;
          }
        }
        const chUci = C.moveUci(bestM);
        const chSan = board.san(bestM);
        return {
          move: bestM,
          ruleId: 'R1_CHECK',
          formalReason: `шах королю — лучший выход ${chSan}`,
          trace: { activeRule: 'R1', inCheck: true, chosenSan: chSan, chosenUci: chUci, mode: spec.mode, tauCp: tau, tested: [] }
        };
      }

      const scol = isBlack ? C.BLACK : C.WHITE;
      const oppCol = !scol;
      const rules = spec.rules || {};
      const curMat = evalMaterial(board, pv);

      if (rules.punish) {
        let bestPm = null;
        let bestPv = curMat + 189;
        for (const m of board.legalCapturesFast()) {
          const tv = Math.abs(board.cells[m.to]);
          if (tv >= C.KNIGHT) {
            const v = evalV2(board, m, bestPv + 1, qd, pv);
            if (v > bestPv) { bestPv = v; bestPm = m; }
          }
        }
        if (bestPm) {
          const chSan = board.san(bestPm);
          return {
            move: bestPm,
            ruleId: 'R2_PUNISH',
            formalReason: `микро-правило (бесплатная фигура): ${chSan}`,
            trace: { activeRule: 'R2', inCheck: false, chosenSan: chSan, chosenUci: C.moveUci(bestPm), mode: spec.mode, tauCp: tau, tested: [{ tok: chSan, v2: bestPv, delta: 0, pass: true }] }
          };
        }
      }

      if (rules.recap && lastCapSq !== null && lastCapSq !== undefined && lastCapSq >= 0) {
        const recaps = legal.filter((m) => m.to === lastCapSq);
        if (recaps.length > 0) {
          recaps.sort((a, b) => pValCp(Math.abs(board.cells[a.from]), pv) - pValCp(Math.abs(board.cells[b.from]), pv));
          let bestRm = null;
          let bestRv = curMat + 39;
          for (const m of recaps) {
            if (
              Math.abs(board.cells[m.from]) === C.QUEEN &&
              Math.abs(board.cells[lastCapSq]) === C.PAWN &&
              relRank(lastCapSq, isBlack) >= 4 &&
              board.fullmove <= 4
            ) continue;
            const v = evalV2(board, m, bestRv + 1, qd, pv);
            if (v > bestRv) { bestRv = v; bestRm = m; }
          }
          if (bestRm) {
            const chSan = board.san(bestRm);
            return {
              move: bestRm,
              ruleId: 'R2_RECAP',
              formalReason: `микро-правило (отыгрыш на клетке взятия): ${chSan}`,
              trace: { activeRule: 'R2', inCheck: false, chosenSan: chSan, chosenUci: C.moveUci(bestRm), mode: spec.mode, tauCp: tau, tested: [{ tok: chSan, v2: bestRv, delta: 0, pass: true }] }
            };
          }
        }
      }

      if (rules.lock_g) {
        const hAtt = isBlack ? S.H5 : S.H4;
        const hPre = isBlack ? S.H4 : S.H5;
        const hOwn = isBlack ? S.H6 : S.H3;
        const gOwn = isBlack ? S.G6 : S.G3;
        const fOpp = isBlack ? S.F4 : S.F5;
        const lockU = isBlack ? 'g6g5' : 'g3g4';
        const blkU = isBlack ? 'h7h6' : 'h2h3';
        if (
          legalMap.has(lockU) &&
          pieceEq(board.pieceAt(hAtt), C.PAWN, oppCol) &&
          pieceEq(board.pieceAt(hOwn), C.PAWN, scol) &&
          pieceEq(board.pieceAt(gOwn), C.PAWN, scol) &&
          !pieceEq(board.pieceAt(fOpp), C.PAWN, oppCol)
        ) {
          const mvL = legalMap.get(lockU);
          const vL = evalV2(board, mvL, curMat - 40, qd, pv);
          if (vL >= curMat - 40) {
            const chSan = board.san(mvL);
            return {
              move: mvL,
              ruleId: 'R2_LOCK_G',
              formalReason: `микро-правило (замок линии h): ${chSan}`,
              trace: { activeRule: 'R2', inCheck: false, chosenSan: chSan, chosenUci: lockU, mode: spec.mode, tauCp: tau, tested: [{ tok: chSan, v2: vL, delta: 0, pass: true }] }
            };
          }
        }
        if (
          legalMap.has(blkU) &&
          !playedUcis.has(blkU) &&
          pieceEq(board.pieceAt(hPre), C.PAWN, oppCol) &&
          !pieceEq(board.pieceAt(fOpp), C.PAWN, oppCol)
        ) {
          const mvB = legalMap.get(blkU);
          const vB = evalV2(board, mvB, curMat - 40, qd, pv);
          if (vB >= curMat - 40) {
            const chSan = board.san(mvB);
            return {
              move: mvB,
              ruleId: 'R2_LOCK_G',
              formalReason: `микро-правило (блок линии h): ${chSan}`,
              trace: { activeRule: 'R2', inCheck: false, chosenSan: chSan, chosenUci: blkU, mode: spec.mode, tauCp: tau, tested: [{ tok: chSan, v2: vB, delta: 0, pass: true }] }
            };
          }
        }
      }

      if (rules.oo_open) {
        const ooU = isBlack ? 'e8g8' : 'e1g1';
        if (legalMap.has(ooU)) {
          const allP = board.pieces(C.PAWN, C.WHITE).concat(board.pieces(C.PAWN, C.BLACK));
          const centerP = allP.filter((sq) => { const f = C.squareFile(sq); return f === 3 || f === 4; }).length;
          const fHome = isBlack ? S.F7 : S.F2;
          const fHot = board.attackers(oppCol, fHome).length >= 2;
          if (centerP <= 3 || fHot) {
            const mvOo = legalMap.get(ooU);
            const vOo = evalV2(board, mvOo, curMat - 40, qd, pv);
            if (vOo >= curMat - 40) {
              const chSan = board.san(mvOo);
              return {
                move: mvOo,
                ruleId: 'R2_OO_OPEN',
                formalReason: `микро-правило (0-0 при вскрытии центра): ${chSan}`,
                trace: { activeRule: 'R2', inCheck: false, chosenSan: chSan, chosenUci: ooU, mode: spec.mode, tauCp: tau, tested: [{ tok: chSan, v2: vOo, delta: 0, pass: true }] }
              };
            }
          }
        }
      }

      if (rules.trade_inv) {
        let bestTm = null;
        let bestTv = curMat - 25;
        for (const m of board.legalCapturesFast()) {
          const av = Math.abs(board.cells[m.from]);
          const tv = Math.abs(board.cells[m.to]);
          if (tv >= C.KNIGHT && av >= C.PAWN && relRank(m.to, isBlack) <= 4 && av <= tv) {
            const v = evalV2(board, m, bestTv + 1, qd, pv);
            if (v >= bestTv) { bestTv = v; bestTm = m; }
          }
        }
        if (bestTm) {
          const chSan = board.san(bestTm);
          return {
            move: bestTm,
            ruleId: 'R2_TRADE_INV',
            formalReason: `микро-правило (размен вторжения): ${chSan}`,
            trace: { activeRule: 'R2', inCheck: false, chosenSan: chSan, chosenUci: C.moveUci(bestTm), mode: spec.mode, tauCp: tau, tested: [{ tok: chSan, v2: bestTv, delta: 0, pass: true }] }
          };
        }
      }

      if (rules.anti_push) {
        const pushSqs = isBlack ? [S.D5, S.E5] : [S.D4, S.E4];
        for (const psq of pushSqs) {
          if (pieceEq(board.pieceAt(psq), C.PAWN, oppCol)) {
            const hitMinor = new Set();
            for (const tsq of board.attacks(psq)) {
              const tp = board.pieceAt(tsq);
              if (tp && tp.color === scol && (tp.type === C.KNIGHT || tp.type === C.BISHOP)) {
                hitMinor.add(tsq);
              }
            }
            if (hitMinor.size > 0) {
              const apCands = [];
              for (const m of legal) {
                if (m.to === psq) {
                  apCands.push([80, m]);
                } else if (hitMinor.has(m.from)) {
                  const toRr = relRank(m.to, isBlack);
                  const tf = C.squareFile(m.to);
                  let scR = (toRr >= 2 && toRr <= 5 && tf >= 2 && tf <= 5) ? 50 : (toRr <= 4 ? 25 : 10);
                  if (board.isCapture(m)) scR += 15;
                  apCands.push([scR, m]);
                }
              }
              if (apCands.length > 0) {
                apCands.sort((a, b) => b[0] - a[0]);
                let bestAm = null;
                let bestAv = curMat - 45;
                for (const [, mAp] of apCands.slice(0, 6)) {
                  const v = evalV2(board, mAp, bestAv + 1, qd, pv);
                  if (v > bestAv) { bestAv = v; bestAm = mAp; }
                }
                if (bestAm) {
                  const chSan = board.san(bestAm);
                  return {
                    move: bestAm,
                    ruleId: 'R2_ANTI_PUSH',
                    formalReason: `микро-правило (анти-таран центра): ${chSan}`,
                    trace: { activeRule: 'R2', inCheck: false, chosenSan: chSan, chosenUci: C.moveUci(bestAm), mode: spec.mode, tauCp: tau, tested: [{ tok: chSan, v2: bestAv, delta: 0, pass: true }] }
                  };
                }
              }
            }
          }
        }
      }

      if (rules.f_guard) {
        const fHome = isBlack ? S.F7 : S.F2;
        if (board.attackers(oppCol, fHome).length >= 2) {
          const fgUcis = isBlack ? ['e7e6', 'e8g8', 'g8e7', 'g8h6', 'd8e7', 'd7d5'] : ['e2e3', 'e1g1', 'g1e2', 'g1h3', 'd1e2', 'd2d4'];
          for (const uFg of fgUcis) {
            const mvFg = legalMap.get(uFg);
            if (mvFg) {
              const vFg = evalV2(board, mvFg, curMat - 40, qd, pv);
              if (vFg >= curMat - 40) {
                const chSan = board.san(mvFg);
                return {
                  move: mvFg,
                  ruleId: 'R2_F_GUARD',
                  formalReason: `микро-правило (защита f7/f2): ${chSan}`,
                  trace: { activeRule: 'R2', inCheck: false, chosenSan: chSan, chosenUci: uFg, mode: spec.mode, tauCp: tau, tested: [{ tok: chSan, v2: vFg, delta: 0, pass: true }] }
                };
              }
            }
          }
        }
      }

      const tauP = (tau / 100).toFixed(2);

      if (spec.mode === 'L0_BLIND') {
        if (nextSteps.length > 0) {
          const s = nextSteps[0];
          return {
            move: s.move,
            ruleId: 'R2_ORDER_' + s.step,
            formalReason: `шаг ${s.step}/${effOrder.length} по списку: ${s.tok} (строго по порядку)`,
            trace: { activeRule: 'R2', inCheck: false, chosenSan: s.tok, chosenUci: s.uci, mode: spec.mode, tauCp: tau, tested: [{ tok: s.tok, v2: 0, delta: 0, pass: true }] }
          };
        }
        const sorted = legal.slice().sort((a, b) => tiePrio(b) - tiePrio(a));
        let bestM = sorted[0], bestV2 = -30000, bestTie = -1;
        for (const m of sorted) {
          const v = evalV2(board, m, -30000, qd, pv);
          const tp = tiePrio(m);
          if (v > bestV2 || (v === bestV2 && tp > bestTie)) {
            bestV2 = v; bestM = m; bestTie = tp;
          }
        }
        const chSan = board.san(bestM);
        return {
          move: bestM,
          ruleId: 'R3_FALLBACK',
          formalReason: `все ходы списка уже сделаны — сильнейший ход ${chSan}`,
          trace: { activeRule: 'R3', inCheck: false, allStepsDone: true, chosenSan: chSan, chosenUci: C.moveUci(bestM), mode: spec.mode, tauCp: tau, tested: [] }
        };
      }

      if (spec.mode === 'L1_SELF_INVARIANT') {
        const refCp = evalMaterial(board, pv);
        const minOk = refCp - tau;
        const tested = [];
        for (const s of nextSteps) {
          const v2 = evalV2(board, s.move, minOk, qd, pv);
          const delta = Math.max(0, refCp - v2);
          const pass = v2 >= minOk;
          tested.push({ tok: s.tok, v2, delta, pass });
          if (pass) {
            const reasonTxt = delta <= 5
              ? `шаг ${s.step}/${effOrder.length} по списку: ${s.tok} (материал не теряется)`
              : `шаг ${s.step}/${effOrder.length} по списку: ${s.tok} (теряется ${(delta / 100).toFixed(2)} п., в допуске ≤ ${tauP} п.)`;
            return {
              move: s.move,
              ruleId: 'R2_ORDER_' + s.step,
              formalReason: reasonTxt,
              trace: { activeRule: 'R2', inCheck: false, chosenSan: s.tok, chosenUci: s.uci, mode: spec.mode, tauCp: tau, tested }
            };
          }
        }
        const sorted = legal.slice().sort((a, b) => tiePrio(b) - tiePrio(a));
        let bestM = sorted[0], bestV2 = -30000, bestTie = -1;
        for (const m of sorted) {
          const cutoff = bestV2 <= -29000 ? -30000 : bestV2;
          const v = evalV2(board, m, cutoff, qd, pv);
          const tp = tiePrio(m);
          if (v > bestV2 || (v === bestV2 && tp > bestTie)) {
            bestV2 = v; bestM = m; bestTie = tp;
          }
        }
        const chSan = board.san(bestM);
        const reasonTxt = nextSteps.length === 0
          ? `все ходы списка уже сделаны — бери лучший ход ${chSan}`
          : `следующие шаги списка сейчас теряют > ${tauP} п. — бери лучший ход ${chSan}`;
        return {
          move: bestM,
          ruleId: 'R3_FALLBACK',
          formalReason: reasonTxt,
          trace: { activeRule: 'R3', inCheck: false, allStepsDone: nextSteps.length === 0, chosenSan: chSan, chosenUci: C.moveUci(bestM), mode: spec.mode, tauCp: tau, tested }
        };
      }

      const orderedAll = legal.slice().sort((a, b) => {
        const pa = (board.isCapture(a) ? 1000 : 0) + (a.promotion ? 500 : 0) + tiePrio(a);
        const pb = (board.isCapture(b) ? 1000 : 0) + (b.promotion ? 500 : 0) + tiePrio(b);
        return pb - pa;
      });
      let bestV2 = -30000;
      let bestM = orderedAll[0];
      for (const m of orderedAll) {
        const cutoff = bestV2 <= -29000 ? -30000 : (bestV2 + 1);
        const v = evalV2(board, m, cutoff, qd, pv);
        if (v > bestV2) {
          bestV2 = v;
          bestM = m;
        }
      }
      const tauLoss = typeof spec.tauLossCp === 'number' ? spec.tauLossCp : null;
      const minOk = tauLoss !== null ? Math.max(bestV2 - tau, curMat - tauLoss) : (bestV2 - tau);
      const tested = [];
      for (const s of nextSteps) {
        const v2 = evalV2(board, s.move, minOk, qd, pv);
        const delta = Math.max(0, bestV2 - v2);
        const pass = v2 >= minOk;
        tested.push({ tok: s.tok, v2, delta, pass });
        if (pass) {
          const reasonTxt = delta <= 5
            ? `шаг ${s.step}/${effOrder.length} по списку: ${s.tok} (не хуже лучшего хода)`
            : `шаг ${s.step}/${effOrder.length} по списку: ${s.tok} (уступает лучшему на ${(delta / 100).toFixed(2)} п., допуск ≤ ${tauP} п.)`;
          return {
            move: s.move,
            ruleId: 'R2_ORDER_' + s.step,
            formalReason: reasonTxt,
            trace: { activeRule: 'R2', inCheck: false, chosenSan: s.tok, chosenUci: s.uci, mode: spec.mode, tauCp: tau, tested }
          };
        }
      }
      const chSan = board.san(bestM);
      const reasonTxt = nextSteps.length === 0
        ? `все ходы списка уже сделаны — бери лучший ход ${chSan}`
        : `шаги списка уступают лучшему > ${tauP} п. — бери лучший ход ${chSan}`;
      return {
        move: bestM,
        ruleId: 'R3_FALLBACK',
        formalReason: reasonTxt,
        trace: { activeRule: 'R3', inCheck: false, allStepsDone: nextSteps.length === 0, chosenSan: chSan, chosenUci: C.moveUci(bestM), mode: spec.mode, tauCp: tau, tested }
      };
    },

    chooseMove(board, side, playedUcis, lastCapSq = null, useAltOrder = false) {
      const res = this.decide(board, side, playedUcis, lastCapSq, useAltOrder);
      return [res.move, res.ruleId];
    },

    getMidOrderPairs(side) {
      const spec = this.getSpec('middlegame');
      const isBlack = side === 'black';
      return (spec.order || []).map((tok) => [this.tokenDisplay(tok, isBlack), this.tokenDisplay(tok, isBlack)]);
    },

    getMidSpecSummaryLines(side) {
      const spec = this.getSpec('middlegame');
      if (spec.mode === 'BOA_SF') return [];
      const mc = spec.midCfg || {};
      const tauP = (spec.tauCp / 100).toFixed(2);
      const alwaysOo = mc.king_rule === 'ALWAYS_OO' || mc.king_rule === 'OO_ALWAYS';
      const tradeOwn = mc.trade_rule === 'OWN_HALF' || mc.trade_rule === 'TRADE_ACTIVE';
      const tradeAny = mc.trade_rule === 'ANY_EQUAL' || mc.trade_rule === 'TRADE_ALL_EQUAL';
      return [
        `Режим миттельшпиля: ${spec.mode} | Допустимый порог τ = ${tauP} п. | Проверка тактики: 2 хода + взятия.`,
        `Король: ${mc.king_rule === 'OO_IF_QUEENS' ? '0-0 при ферзях (без штурма фланга)' : (alwaysOo ? '0-0 при первой возможности' : 'остаётся на месте')} | Размены: ${tradeOwn ? 'равные фигуры на 1–4 рядах' : (tradeAny ? 'любые равные фигуры' : 'только с выигрышем материала')}.`
      ];
    },

    getMidFormalRules(side) {
      const spec = this.getSpec('middlegame');
      if (spec.mode === 'BOA_SF') return [];
      const mc = spec.midCfg || {};
      const alwaysOo = mc.king_rule === 'ALWAYS_OO' || mc.king_rule === 'OO_ALWAYS';
      const tradeOwn = mc.trade_rule === 'OWN_HALF' || mc.trade_rule === 'TRADE_ACTIVE';
      const tradeAny = mc.trade_rule === 'ANY_EQUAL' || mc.trade_rule === 'TRADE_ALL_EQUAL';
      const tauP = spec.tauCp >= 90000 ? '∞' : (spec.tauCp / 100).toFixed(2);
      return [
        { id: 'R1', title: '1. Шах королю', expr: 'Выбери легальный выход из шаха с лучшим 2-ходовым материальным исходом.' },
        { id: 'R2', title: '2. Парковка короля', expr: mc.king_rule === 'OO_IF_QUEENS' ? `Если есть оба ферзя, нет штурма пешек на королевском фланге и 0-0 укладывается в порог ≤ ${tauP} п. — сделай 0-0.` : (alwaysOo ? `Если легальна 0-0 (в пределах порога ≤ ${tauP} п.) — сделай 0-0.` : 'Рокировка по правилу отключена — переходи к пункту 3.') },
        { id: 'R3', title: '3. Размены фигур', expr: tradeOwn ? `Если есть размен равной/старшей фигуры врага (К/С/Л/Ф) на своих 1–4 рядах в пределах порога — бей.` : (tradeAny ? `Если есть размен любой равной/старшей фигуры врага в пределах порога — бей.` : 'Равные размены специально не ищутся — переходи к пункту 4.') },
        { id: 'R4', title: '4. Маршруты фигур и рычаги по списку', expr: `Проверяй список манёвров и подрывов слева направо. Сделай первый несыгранный легальный ход списка с потерей/разницей ≤ ${tauP} п.` },
        { id: 'R5', title: '5. Резерв', expr: `Выбери лучший 2-ходовый ход${mc.boa_tie ? ' (при равенстве до 0.20 п. — ход с максимальным сжатием ходов соперника)' : ''}.` }
      ];
    },

    decideMid(board, side, playedTokens) {
      const spec = this.getSpec('middlegame');
      const isBlack = side === 'black';
      const scol = isBlack ? C.BLACK : C.WHITE;
      const pv = spec.pieceValues;
      const qd = spec.qDepth || 3;
      const tau = spec.tauCp;
      const tauP = (tau / 100).toFixed(2);
      const mc = spec.midCfg || { king_rule: 'OO_IF_QUEENS', trade_rule: 'OWN_HALF', lever_rule: 'CLOSED_C_ELSE_B', boa_tie: true };
      const fmtP = (cp) => (cp > 0 ? '+' : '') + (cp / 100).toFixed(2);
      const legal = board.legalMoves();
      const qdMid = 2;
      const mkSq = board.king(scol);
      const mkFile = mkSq !== -1 ? C.squareFile(mkSq) : 4;
      const okSq = board.king(!scol);
      const oppOoo = okSq !== -1 && C.squareFile(okSq) <= 2;
      const ksStorm = board.pieces(C.PAWN, !scol).some((sq) => relRank(sq, isBlack) <= 5 && C.squareFile(sq) >= 6);
      const queensOn = board.pieces(C.QUEEN, scol).length > 0 && board.pieces(C.QUEEN, !scol).length > 0;

      const planRank = new Map();
      for (let i = 0; i < spec.order.length; i++) {
        const mvP = midTokenToMove(board, spec.order[i], isBlack);
        if (mvP) {
          const u = C.moveUci(mvP);
          const disp = this.tokenDisplay(spec.order[i], isBlack);
          if ((!playedTokens || (!playedTokens.has(disp) && !playedTokens.has(u))) && !planRank.has(u)) {
            planRank.set(u, i + 1);
          }
        }
      }

      const tiePrio = (m) => {
        const u = C.moveUci(m);
        let sc = 0;
        if (board.isCastling(m) && C.squareFile(m.to) === 6) sc += 55;
        if (planRank.has(u)) sc += 45 - planRank.get(u);
        const p = board.pieceAt(m.from);
        const rr = relRank(m.to, isBlack);
        const f = C.squareFile(m.to);
        if (p && (p.type === C.KNIGHT || p.type === C.ROOK || p.type === C.QUEEN) && rr >= 2 && rr <= 5 && f >= 2 && f <= 5) sc += 22;
        else if (p && p.type <= C.BISHOP && rr <= 3) sc += 15;
        if (p && p.type === C.PAWN && mkFile >= 5 && f >= 5 && queensOn) sc -= 20;
        if (p && p.type === C.KING && !board.isCastling(m) && queensOn) sc -= 15;
        return sc;
      };

      if (board.isCheck()) {
        const sorted = legal.slice().sort((a, b) => tiePrio(b) - tiePrio(a));
        let bestM = sorted[0], bestV2 = -30000, bestTie = -999;
        for (const m of sorted) {
          const v = evalV2Mid(board, m, -30000, qdMid, pv);
          const tp = tiePrio(m);
          if (v > bestV2 || (v === bestV2 && tp > bestTie)) { bestV2 = v; bestM = m; bestTie = tp; }
        }
        return {
          move: bestM,
          ruleId: 'R1_CHECK',
          formalReason: `Пункт 1 (Шах): ${board.san(bestM)} — исход ${fmtP(bestV2)} п.`,
          trace: { activeRule: 'R1', inCheck: true, bestV2, chosenUci: C.moveUci(bestM), mode: spec.mode, tauCp: tau, tested: [] }
        };
      }

      let refCp = 0;
      let minOk = -99999;
      let bestV2 = null;
      let bestM = null;
      const candScores = new Map();
      if (spec.mode === 'L1_SELF_INVARIANT') {
        refCp = midEvalLeaf(board, pv);
        minOk = refCp - tau;
      } else if (spec.mode !== 'L0_BLIND') {
        const orderedAll = legal.slice().sort((a, b) => {
          const pa = (board.isCapture(a) ? 1000 : 0) + (a.promotion ? 500 : 0) + tiePrio(a);
          const pb = (board.isCapture(b) ? 1000 : 0) + (b.promotion ? 500 : 0) + tiePrio(b);
          return pb - pa;
        });
        bestV2 = -30000;
        bestM = orderedAll[0];
        for (const m of orderedAll) {
          const cutoff = bestV2 <= -29000 ? -30000 : (bestV2 + 1);
          const v = evalV2Mid(board, m, cutoff, qdMid, pv);
          if (v > bestV2 || bestV2 <= -29000) candScores.set(C.moveUci(m), v);
          if (v > bestV2) { bestV2 = v; bestM = m; }
        }
        refCp = bestV2;
        minOk = bestV2 - tau;
      }

      const ooM = midTokenToMove(board, 'O-O', isBlack);
      const alwaysOo = mc.king_rule === 'ALWAYS_OO' || mc.king_rule === 'OO_ALWAYS';
      if (ooM && (alwaysOo || (mc.king_rule === 'OO_IF_QUEENS' && queensOn && !oppOoo && !ksStorm))) {
        const hSh = isBlack ? S.H6 : S.H3;
        let ooSafe = true;
        if (queensOn && pieceEq(board.pieceAt(hSh), C.PAWN, scol)) {
          const tOo = board.copyFast();
          tOo.pushFast(ooM);
          if (tOo.attackers(!scol, hSh).length > realDefs(tOo, scol, hSh)) ooSafe = false;
        }
        const vOo = spec.mode === 'L0_BLIND' ? 0 : evalV2Mid(board, ooM, minOk, qdMid, pv);
        if ((ooSafe || spec.mode === 'L0_BLIND') && (spec.mode === 'L0_BLIND' || vOo >= minOk)) {
          return {
            move: ooM,
            ruleId: 'R2_KING',
            formalReason: `Пункт 2 (Король 0-0): разница ${((refCp - vOo) / 100).toFixed(2)} п. ≤ ${tauP} п.`,
            trace: { activeRule: 'R2', inCheck: false, bestV2: refCp, chosenUci: C.moveUci(ooM), mode: spec.mode, tauCp: tau, tested: [{ tok: 'O-O', v2: vOo, delta: refCp - vOo, pass: true }] }
          };
        }
      }

      if (mc.trade_rule !== 'NONE' && mc.trade_rule !== 'NO_EQUAL_TRADE') {
        const tradeOwn = mc.trade_rule === 'OWN_HALF' || mc.trade_rule === 'TRADE_ACTIVE';
        const tradeMin = spec.mode === 'L0_BLIND' ? -99999 : Math.max(minOk, refCp - 30);
        let bestTrM = null, bestTrV = -30000;
        for (const m of legal) {
          if (!board.isCapture(m)) continue;
          const p = board.pieceAt(m.from);
          const tgt = board.pieceAt(m.to);
          if (!p || !tgt || p.type < C.KNIGHT || tgt.type < p.type) continue;
          if (tradeOwn && relRank(m.to, isBlack) > 4) continue;
          const v = spec.mode === 'L0_BLIND' ? 0 : evalV2Mid(board, m, tradeMin, qdMid, pv);
          if (v >= tradeMin && v > bestTrV) { bestTrV = v; bestTrM = m; }
        }
        if (bestTrM) {
          return {
            move: bestTrM,
            ruleId: 'R3_TRADE',
            formalReason: `Пункт 3 (Размен): ${board.san(bestTrM)} — разница ${((refCp - bestTrV) / 100).toFixed(2)} п. ≤ ${tauP} п.`,
            trace: { activeRule: 'R3', inCheck: false, bestV2: refCp, chosenUci: C.moveUci(bestTrM), mode: spec.mode, tauCp: tau, tested: [{ tok: board.san(bestTrM), v2: bestTrV, delta: refCp - bestTrV, pass: true }] }
          };
        }
      }

      const allPawns = board.pieces(C.PAWN, C.WHITE).concat(board.pieces(C.PAWN, C.BLACK));
      const dCnt = allPawns.filter((sq) => C.squareFile(sq) === 3).length;
      const eCnt = allPawns.filter((sq) => C.squareFile(sq) === 4).length;
      const centerClosed = dCnt >= 2 && eCnt >= 2;
      const kingParked = mkFile >= 5 || mkFile <= 2 || !queensOn;
      const cPawnHome = pieceEq(board.pieceAt(isBlack ? S.C7 : S.C2), C.PAWN, scol);
      const leverSet = new Set(['c2c4', 'c3c4', 'b3b4', 'd3d4', 'e3e4', 'f2f4', 'g3g4']);
      const planMin = (spec.mode === 'L2_UNIFIED_2PLY' && tau < 90000 && bestV2 < 80) ? (bestV2 - (tau + 35)) : minOk;
      const tested = [];
      for (let i = 0; i < spec.order.length; i++) {
        const tok = spec.order[i];
        const disp = this.tokenDisplay(tok, isBlack);
        const mv = midTokenToMove(board, tok, isBlack);
        if (!mv) continue;
        const u = C.moveUci(mv);
        if (playedTokens && (playedTokens.has(disp) || playedTokens.has(u))) continue;
        if (mc.lever_rule === 'CLOSED_C_ELSE_B' && tok === 'e2c3' && cPawnHome) continue;
        if (leverSet.has(tok) || (tok.length === 2 && (tok[0] === 'b' || tok[0] === 'c' || tok[0] === 'd' || tok[0] === 'e' || tok[0] === 'f' || tok[0] === 'g'))) {
          if (mc.lever_rule === 'AFTER_OO' && !kingParked) continue;
          if (mc.lever_rule === 'CLOSED_C_ELSE_B') {
            if ((tok === 'f2f4' || tok === 'g3g4') && !kingParked) continue;
            if (centerClosed && (tok === 'd3d4' || tok === 'e3e4' || tok[0] === 'd' || tok[0] === 'e')) continue;
            if (!centerClosed && (tok === 'c2c4' || tok === 'c3c4' || tok[0] === 'c') && !kingParked) continue;
          }
        }
        const v = spec.mode === 'L0_BLIND' ? 0 : evalV2Mid(board, mv, planMin, qdMid, pv);
        const delta = spec.mode === 'L0_BLIND' ? 0 : (refCp - v);
        const pass = spec.mode === 'L0_BLIND' || v >= planMin;
        tested.push({ tok: disp, v2: v, delta, pass });
        if (pass) {
          return {
            move: mv,
            ruleId: 'R4_PLAN_' + (i + 1),
            planToken: disp,
            formalReason: `Пункт 4 (шаг ${i + 1}/${spec.order.length}: ${disp}) — разница ${(delta / 100).toFixed(2)} п.`,
            trace: { activeRule: 'R4', inCheck: false, bestV2: refCp, chosenUci: u, mode: spec.mode, tauCp: tau, tested }
          };
        }
      }

      const endRule = mc.end_rule || 'IMPROVE_PIECE';
      if (endRule !== 'NONE') {
        const oppPawnCtrl = new Set();
        for (const psq of board.pieces(C.PAWN, !scol)) {
          for (const tsq of board.attacks(psq)) oppPawnCtrl.add(tsq);
        }
        const impCands = [];
        for (const m of legal) {
          if (board.isCapture(m)) continue;
          const u = C.moveUci(m);
          const p = board.pieceAt(m.from);
          if (!p) continue;
          const frRr = relRank(m.from, isBlack);
          const toRr = relRank(m.to, isBlack);
          const tf = C.squareFile(m.to);
          if (p.type === C.ROOK && frRr === 1 && toRr === 1 && tf >= 2 && tf <= 4 && (!playedTokens || !playedTokens.has(u))) {
            const hasP = board.pieces(C.PAWN, scol).some((sq) => C.squareFile(sq) === tf);
            impCands.push([hasP ? 55 : 80, m, 'R4_RULE_IMP']);
          } else if ((p.type === C.KNIGHT || p.type === C.BISHOP) && frRr <= 2 && toRr >= 3 && toRr <= 5 && tf >= 2 && tf <= 5 && !oppPawnCtrl.has(m.to)) {
            impCands.push([50 + toRr * 4, m, 'R4_RULE_IMP']);
          } else if (endRule === 'ROOK_OR_CLAMP' && p.type === C.PAWN && tf <= 2 && (toRr === 4 || toRr === 5) && !oppPawnCtrl.has(m.to)) {
            if (mc.lever_rule !== 'AFTER_OO' || kingParked) impCands.push([42, m, 'R4_RULE_CLAMP']);
          }
        }
        impCands.sort((a, b) => b[0] - a[0]);
        for (const [, mvI, rTag] of impCands.slice(0, 4)) {
          const v = spec.mode === 'L0_BLIND' ? 0 : evalV2Mid(board, mvI, planMin, qdMid, pv);
          if (spec.mode === 'L0_BLIND' || v >= planMin) {
            return {
              move: mvI,
              ruleId: rTag,
              planToken: C.moveUci(mvI),
              formalReason: `Пункт 4 (доигровка плана ${endRule}): ${board.san(mvI)}`,
              trace: { activeRule: 'R4', inCheck: false, bestV2: refCp, chosenUci: C.moveUci(mvI), mode: spec.mode, tauCp: tau, tested }
            };
          }
        }
      }

      if (bestM === null) {
        const sorted = legal.slice().sort((a, b) => tiePrio(b) - tiePrio(a));
        bestV2 = -30000;
        bestM = sorted[0];
        for (const m of sorted) {
          const v = evalV2Mid(board, m, bestV2 <= -29000 ? -30000 : (bestV2 + 1), qdMid, pv);
          if (v > bestV2 || bestV2 <= -29000) candScores.set(C.moveUci(m), v);
          if (v > bestV2) { bestV2 = v; bestM = m; }
        }
      }
      let chosenM = bestM;
      if (mc.boa_tie) {
        let bestScore = -99999;
        const pool = [bestM].concat(legal.slice().sort((a, b) => tiePrio(b) - tiePrio(a)).slice(0, 4));
        for (const m of pool) {
          const v = candScores.get(C.moveUci(m));
          if (v !== undefined && v >= bestV2 - 15) {
            const tmp = board.copyFast();
            tmp.pushFast(m);
            const met = computeBoaMetrics(tmp, scol, isBlack);
            const sc = v * 10 - met.opp_safe_mob * 3 + tiePrio(m);
            if (sc > bestScore) { bestScore = sc; chosenM = m; }
          }
        }
      }
      return {
        move: chosenM,
        ruleId: 'R5_FALLBACK',
        formalReason: `Пункт 5 (Резерв): ${board.san(chosenM)} — исход ${fmtP(bestV2)} п.`,
        trace: { activeRule: 'R5', inCheck: false, bestV2, chosenUci: C.moveUci(chosenM), mode: spec.mode, tauCp: tau, tested }
      };
    }
  };

  function classifyBoaRule(board, move, sideColor, isBlack, urgencyGap) {
    const oppColor = !sideColor;
    const p = board.pieceAt(move.from);
    if (!p) return '5_BOA_SQUEEZE';
    if (board.isCheck()) return '1_TACTIC_DEF';
    if (board.isCapture(move)) {
      let tgt = board.pieceAt(move.to);
      if (board.isEnPassant(move)) tgt = { type: C.PAWN, color: oppColor };
      if (tgt) {
        if (p.type >= C.KNIGHT && tgt.type === p.type && board.isAttackedBy(oppColor, move.to)) {
          return '2_BOA_TRADE';
        }
        if (tgt.type > p.type || !board.isAttackedBy(oppColor, move.to) || urgencyGap >= 1.15) {
          return '1_TACTIC_WIN';
        }
      }
      return '2_BOA_TRADE';
    }
    if (urgencyGap >= 1.30) return '1_TACTIC_DEF';
    if (board.isCastling(move) || p.type === C.KING) return '3_KING_PARKING';
    if (p.type === C.PAWN) {
      const f = fileChar(move.to);
      const rr = relRank(move.to, isBlack);
      if (f === 'c' && rr >= 4) return '4_LEVER_C';
      if (f === 'b' && rr >= 4) return '4_LEVER_B';
      if ((f === 'd' || f === 'e') && rr >= 4) return '4_LEVER_DE';
    }
    return '5_BOA_SQUEEZE';
  }

  function runKMeans(vecs, k = 4, iters = 30) {
    const dim = vecs[0].length;
    const dist2 = (a, b) => {
      let s = 0;
      for (let i = 0; i < dim; i++) s += (a[i] - b[i]) * (a[i] - b[i]);
      return s;
    };
    const cents = [vecs[0].slice()];
    while (cents.length < k) {
      let farI = 0;
      let farD = -1;
      for (let i = 0; i < vecs.length; i++) {
        let md = Infinity;
        for (const c of cents) md = Math.min(md, dist2(vecs[i], c));
        if (md > farD) { farD = md; farI = i; }
      }
      cents.push(vecs[farI].slice());
    }
    const assigns = new Array(vecs.length).fill(0);
    for (let it = 0; it < iters; it++) {
      let changed = false;
      for (let i = 0; i < vecs.length; i++) {
        let bestC = 0;
        let bestD = Infinity;
        for (let c = 0; c < k; c++) {
          const d = dist2(vecs[i], cents[c]);
          if (d < bestD) { bestD = d; bestC = c; }
        }
        if (assigns[i] !== bestC) { assigns[i] = bestC; changed = true; }
      }
      const sums = Array.from({ length: k }, () => new Array(dim).fill(0));
      const cnts = new Array(k).fill(0);
      for (let i = 0; i < vecs.length; i++) {
        const ci = assigns[i];
        cnts[ci]++;
        for (let j = 0; j < dim; j++) sums[ci][j] += vecs[i][j];
      }
      for (let ci = 0; ci < k; ci++) {
        if (cnts[ci] > 0) {
          cents[ci] = sums[ci].map((v) => v / cnts[ci]);
        }
      }
      if (!changed) break;
    }
    return { assigns, cents };
  }

  global.HippoRules = {
    PIECE_VAL,
    V7_ORDER_TOKENS,
    OPENING_RULE_REASONS,
    MID_RULE_REASONS,
    SETUPS_BLACK,
    SETUPS_WHITE,
    relRank,
    fileChar,
    tokenToUci,
    realDefs,
    sqInMinus,
    computeBoaMetrics,
    HippoOpeningRef,
    PureFormalOpening,
    classifyBoaRule,
    runKMeans
  };
})(window);
