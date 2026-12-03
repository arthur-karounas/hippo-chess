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
    const r1 = isBlack ? '7' : '2';
    const r2 = isBlack ? '6' : '3';
    const r4 = isBlack ? '8' : '1';
    const mapping = {
      g3: 'g' + r1 + 'g' + r2,
      Bg2: 'f' + r4 + 'g' + r1,
      d3: 'd' + r1 + 'd' + r2,
      e3: 'e' + r1 + 'e' + r2,
      Nd2: 'b' + r4 + 'd' + r1,
      b3: 'b' + r1 + 'b' + r2,
      Bb2: 'c' + r4 + 'b' + r1,
      h3: 'h' + r1 + 'h' + r2,
      Ne2: 'g' + r4 + 'e' + r1,
      a3: 'a' + r1 + 'a' + r2
    };
    return mapping[tok];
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
    classifyBoaRule,
    runKMeans
  };
})(window);
