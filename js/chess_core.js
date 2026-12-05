(function (global) {
  'use strict';

  const WHITE = true;
  const BLACK = false;
  const PAWN = 1;
  const KNIGHT = 2;
  const BISHOP = 3;
  const ROOK = 4;
  const QUEEN = 5;
  const KING = 6;

  const FILES = 'abcdefgh';
  const PIECE_CHAR = { 1: 'P', 2: 'N', 3: 'B', 4: 'R', 5: 'Q', 6: 'K' };
  const PROMO_CHAR = { 2: 'n', 3: 'b', 4: 'r', 5: 'q' };
  const CHAR_TO_TYPE = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };

  const SQUARES = {};
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      SQUARES[(FILES[f] + (r + 1)).toUpperCase()] = r * 8 + f;
    }
  }

  const KNIGHT_DIRS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const KING_DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const DIAG_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ORTHO_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  const PIECE_OBJ = {};
  for (let pt = 1; pt <= 6; pt++) {
    PIECE_OBJ[pt] = Object.freeze({ type: pt, color: WHITE });
    PIECE_OBJ[-pt] = Object.freeze({ type: pt, color: BLACK });
  }

  function squareRank(sq) {
    return sq >> 3;
  }

  function squareFile(sq) {
    return sq & 7;
  }

  function squareName(sq) {
    return FILES[sq & 7] + ((sq >> 3) + 1);
  }

  function parseSquare(name) {
    const f = FILES.indexOf(name[0]);
    const r = parseInt(name[1], 10) - 1;
    if (f < 0 || r < 0 || r > 7) return -1;
    return r * 8 + f;
  }

  function moveUci(m) {
    return squareName(m.from) + squareName(m.to) + (m.promotion ? PROMO_CHAR[m.promotion] : '');
  }

  function moveFromUci(uci) {
    if (!uci || uci.length < 4) return null;
    const from = parseSquare(uci.slice(0, 2));
    const to = parseSquare(uci.slice(2, 4));
    if (from < 0 || to < 0) return null;
    const promotion = uci.length >= 5 ? (CHAR_TO_TYPE[uci[4].toLowerCase()] || null) : null;
    return { from, to, promotion };
  }

  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  class Board {
    constructor(fen) {
      this.cells = new Int8Array(64);
      this.turn = WHITE;
      this.castling = 15;
      this.epSquare = -1;
      this.halfmove = 0;
      this.fullmove = 1;
      this.repCounts = Object.create(null);
      this._legalCache = null;
      if (fen === null) {
        return;
      }
      this.setFen(fen || START_FEN);
    }

    setFen(fen) {
      const parts = fen.trim().split(/\s+/);
      const rows = parts[0].split('/');
      this.cells.fill(0);
      for (let r = 0; r < 8; r++) {
        let f = 0;
        const rank = 7 - r;
        for (const ch of rows[r]) {
          if (ch >= '1' && ch <= '8') {
            f += parseInt(ch, 10);
          } else {
            const isW = ch === ch.toUpperCase();
            const pt = CHAR_TO_TYPE[ch.toLowerCase()];
            this.cells[rank * 8 + f] = isW ? pt : -pt;
            f++;
          }
        }
      }
      this.turn = (parts[1] || 'w') === 'w';
      const cr = parts[2] || '-';
      this.castling = 0;
      if (cr.includes('K')) this.castling |= 1;
      if (cr.includes('Q')) this.castling |= 2;
      if (cr.includes('k')) this.castling |= 4;
      if (cr.includes('q')) this.castling |= 8;
      this.epSquare = (parts[3] && parts[3] !== '-') ? parseSquare(parts[3]) : -1;
      this.halfmove = parseInt(parts[4] || '0', 10) || 0;
      this.fullmove = parseInt(parts[5] || '1', 10) || 1;
      this.repCounts = Object.create(null);
      this._legalCache = null;
      this._recordRep();
    }

    copy() {
      const b = new Board(null);
      b.cells.set(this.cells);
      b.turn = this.turn;
      b.castling = this.castling;
      b.epSquare = this.epSquare;
      b.halfmove = this.halfmove;
      b.fullmove = this.fullmove;
      b.repCounts = Object.assign(Object.create(null), this.repCounts);
      b._legalCache = null;
      return b;
    }

    copyFast() {
      const b = new Board(null);
      b.cells.set(this.cells);
      b.turn = this.turn;
      b.castling = this.castling;
      b.epSquare = this.epSquare;
      b.halfmove = this.halfmove;
      b.fullmove = this.fullmove;
      b.repCounts = null;
      b._legalCache = null;
      return b;
    }

    pieceAt(sq) {
      const v = this.cells[sq];
      return v === 0 ? null : PIECE_OBJ[v];
    }

    pieces(pt, color) {
      const target = color ? pt : -pt;
      const out = [];
      for (let sq = 0; sq < 64; sq++) {
        if (this.cells[sq] === target) out.push(sq);
      }
      return out;
    }

    king(color) {
      const target = color ? KING : -KING;
      for (let sq = 0; sq < 64; sq++) {
        if (this.cells[sq] === target) return sq;
      }
      return -1;
    }

    boardFen() {
      const rows = [];
      for (let rank = 7; rank >= 0; rank--) {
        let row = '';
        let empty = 0;
        for (let file = 0; file < 8; file++) {
          const v = this.cells[rank * 8 + file];
          if (v === 0) {
            empty++;
          } else {
            if (empty > 0) { row += empty; empty = 0; }
            const ch = PIECE_CHAR[Math.abs(v)];
            row += v > 0 ? ch : ch.toLowerCase();
          }
        }
        if (empty > 0) row += empty;
        rows.push(row);
      }
      return rows.join('/');
    }

    _castlingStr() {
      let s = '';
      if (this.castling & 1) s += 'K';
      if (this.castling & 2) s += 'Q';
      if (this.castling & 4) s += 'k';
      if (this.castling & 8) s += 'q';
      return s || '-';
    }

    _hasLegalEnPassant() {
      if (this.epSquare === -1) return false;
      const epR = this.epSquare >> 3;
      const epF = this.epSquare & 7;
      const pawnRank = this.turn ? epR - 1 : epR + 1;
      const myPawn = this.turn ? PAWN : -PAWN;
      for (const df of [-1, 1]) {
        const nf = epF + df;
        if (nf >= 0 && nf < 8) {
          const from = pawnRank * 8 + nf;
          if (this.cells[from] === myPawn) {
            const tmp = this.copyFast();
            tmp.pushFast({ from, to: this.epSquare, promotion: null });
            const k = tmp.king(this.turn);
            if (k === -1 || !tmp.isAttackedBy(!this.turn, k)) return true;
          }
        }
      }
      return false;
    }

    _repKey() {
      const ep = this._hasLegalEnPassant() ? squareName(this.epSquare) : '-';
      return this.boardFen() + ' ' + (this.turn ? 'w' : 'b') + ' ' + this._castlingStr() + ' ' + ep;
    }

    _recordRep() {
      const key = this._repKey();
      this.repCounts[key] = (this.repCounts[key] || 0) + 1;
    }

    fen() {
      const ep = this._hasLegalEnPassant() ? squareName(this.epSquare) : '-';
      return this.boardFen() + ' ' + (this.turn ? 'w' : 'b') + ' ' + this._castlingStr() + ' ' + ep + ' ' + this.halfmove + ' ' + this.fullmove;
    }

    attacks(sq) {
      const v = this.cells[sq];
      const out = [];
      if (v === 0) return out;
      const color = v > 0;
      const pt = Math.abs(v);
      const f = sq & 7;
      const r = sq >> 3;

      if (pt === PAWN) {
        const nr = color ? r + 1 : r - 1;
        if (nr >= 0 && nr < 8) {
          if (f > 0) out.push(nr * 8 + f - 1);
          if (f < 7) out.push(nr * 8 + f + 1);
        }
        return out;
      }
      if (pt === KNIGHT || pt === KING) {
        const dirs = pt === KNIGHT ? KNIGHT_DIRS : KING_DIRS;
        for (let i = 0; i < dirs.length; i++) {
          const nf = f + dirs[i][0];
          const nr = r + dirs[i][1];
          if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) out.push(nr * 8 + nf);
        }
        return out;
      }
      const dirs = pt === BISHOP ? DIAG_DIRS : (pt === ROOK ? ORTHO_DIRS : KING_DIRS);
      for (let i = 0; i < dirs.length; i++) {
        const df = dirs[i][0], dr = dirs[i][1];
        let nf = f + df, nr = r + dr;
        while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const tsq = nr * 8 + nf;
          out.push(tsq);
          if (this.cells[tsq] !== 0) break;
          nf += df;
          nr += dr;
        }
      }
      return out;
    }

    attackers(color, sq) {
      const out = [];
      const f = sq & 7;
      const r = sq >> 3;
      const pawn = color ? PAWN : -PAWN;
      const knight = color ? KNIGHT : -KNIGHT;
      const bishop = color ? BISHOP : -BISHOP;
      const rook = color ? ROOK : -ROOK;
      const queen = color ? QUEEN : -QUEEN;
      const king = color ? KING : -KING;

      // Пешки атакуют по направлению вперёд; значит ищем их сзади
      const pr = color ? r - 1 : r + 1;
      if (pr >= 0 && pr < 8) {
        if (f > 0 && this.cells[pr * 8 + f - 1] === pawn) out.push(pr * 8 + f - 1);
        if (f < 7 && this.cells[pr * 8 + f + 1] === pawn) out.push(pr * 8 + f + 1);
      }
      for (let i = 0; i < KNIGHT_DIRS.length; i++) {
        const nf = f + KNIGHT_DIRS[i][0], nr = r + KNIGHT_DIRS[i][1];
        if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const tsq = nr * 8 + nf;
          if (this.cells[tsq] === knight) out.push(tsq);
        }
      }
      for (let i = 0; i < KING_DIRS.length; i++) {
        const nf = f + KING_DIRS[i][0], nr = r + KING_DIRS[i][1];
        if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const tsq = nr * 8 + nf;
          if (this.cells[tsq] === king) out.push(tsq);
        }
      }
      for (let i = 0; i < DIAG_DIRS.length; i++) {
        const df = DIAG_DIRS[i][0], dr = DIAG_DIRS[i][1];
        let nf = f + df, nr = r + dr;
        while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const tsq = nr * 8 + nf;
          const v = this.cells[tsq];
          if (v !== 0) {
            if (v === bishop || v === queen) out.push(tsq);
            break;
          }
          nf += df; nr += dr;
        }
      }
      for (let i = 0; i < ORTHO_DIRS.length; i++) {
        const df = ORTHO_DIRS[i][0], dr = ORTHO_DIRS[i][1];
        let nf = f + df, nr = r + dr;
        while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const tsq = nr * 8 + nf;
          const v = this.cells[tsq];
          if (v !== 0) {
            if (v === rook || v === queen) out.push(tsq);
            break;
          }
          nf += df; nr += dr;
        }
      }
      return out;
    }

    isAttackedBy(color, sq) {
      const f = sq & 7;
      const r = sq >> 3;
      const pawn = color ? PAWN : -PAWN;
      const knight = color ? KNIGHT : -KNIGHT;
      const bishop = color ? BISHOP : -BISHOP;
      const rook = color ? ROOK : -ROOK;
      const queen = color ? QUEEN : -QUEEN;
      const king = color ? KING : -KING;

      const pr = color ? r - 1 : r + 1;
      if (pr >= 0 && pr < 8) {
        if (f > 0 && this.cells[pr * 8 + f - 1] === pawn) return true;
        if (f < 7 && this.cells[pr * 8 + f + 1] === pawn) return true;
      }
      for (let i = 0; i < KNIGHT_DIRS.length; i++) {
        const nf = f + KNIGHT_DIRS[i][0], nr = r + KNIGHT_DIRS[i][1];
        if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8 && this.cells[nr * 8 + nf] === knight) return true;
      }
      for (let i = 0; i < KING_DIRS.length; i++) {
        const nf = f + KING_DIRS[i][0], nr = r + KING_DIRS[i][1];
        if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8 && this.cells[nr * 8 + nf] === king) return true;
      }
      for (let i = 0; i < DIAG_DIRS.length; i++) {
        const df = DIAG_DIRS[i][0], dr = DIAG_DIRS[i][1];
        let nf = f + df, nr = r + dr;
        while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const v = this.cells[nr * 8 + nf];
          if (v !== 0) {
            if (v === bishop || v === queen) return true;
            break;
          }
          nf += df; nr += dr;
        }
      }
      for (let i = 0; i < ORTHO_DIRS.length; i++) {
        const df = ORTHO_DIRS[i][0], dr = ORTHO_DIRS[i][1];
        let nf = f + df, nr = r + dr;
        while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const v = this.cells[nr * 8 + nf];
          if (v !== 0) {
            if (v === rook || v === queen) return true;
            break;
          }
          nf += df; nr += dr;
        }
      }
      return false;
    }

    isPinned(color, sq) {
      const kingSq = this.king(color);
      if (kingSq === -1 || sq === kingSq) return false;
      const v = this.cells[sq];
      if (v === 0 || (v > 0) !== color) return false;

      const kf = kingSq & 7, kr = kingSq >> 3;
      const sf = sq & 7, sr = sq >> 3;
      const dfRaw = sf - kf, drRaw = sr - kr;
      const isOrtho = dfRaw === 0 || drRaw === 0;
      const isDiag = Math.abs(dfRaw) === Math.abs(drRaw);
      if (!isOrtho && !isDiag) return false;

      const df = Math.sign(dfRaw);
      const dr = Math.sign(drRaw);
      let nf = kf + df, nr = kr + dr;
      let passedSq = false;
      while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
        const cur = nr * 8 + nf;
        if (!passedSq) {
          if (cur === sq) {
            passedSq = true;
          } else if (this.cells[cur] !== 0) {
            return false;
          }
        } else {
          const cv = this.cells[cur];
          if (cv !== 0) {
            if ((cv > 0) === color) return false;
            const pt = Math.abs(cv);
            if (isOrtho) return pt === ROOK || pt === QUEEN;
            return pt === BISHOP || pt === QUEEN;
          }
        }
        nf += df;
        nr += dr;
      }
      return false;
    }

    isCheck() {
      const k = this.king(this.turn);
      return k !== -1 && this.isAttackedBy(!this.turn, k);
    }

    isEnPassant(move) {
      if (this.epSquare === -1 || move.to !== this.epSquare) return false;
      const v = this.cells[move.from];
      return Math.abs(v) === PAWN && (move.from & 7) !== (move.to & 7);
    }

    isCapture(move) {
      return this.cells[move.to] !== 0 || this.isEnPassant(move);
    }

    isCastling(move) {
      const v = this.cells[move.from];
      return Math.abs(v) === KING && Math.abs((move.from & 7) - (move.to & 7)) === 2;
    }

    givesCheck(move) {
      const tmp = this.copyFast();
      tmp.pushFast(move);
      return tmp.isCheck();
    }

    pushFast(move) {
      this.push(move, true);
    }

    push(move, skipRep = false) {
      const from = move.from;
      const to = move.to;
      const piece = this.cells[from];
      const pt = Math.abs(piece);
      const color = piece > 0;
      const target = this.cells[to];
      const isEp = pt === PAWN && to === this.epSquare && this.epSquare !== -1 && (from & 7) !== (to & 7);
      const isCap = target !== 0 || isEp;

      this.halfmove = (pt === PAWN || isCap) ? 0 : (this.halfmove + 1);
      this.cells[to] = move.promotion ? (color ? move.promotion : -move.promotion) : piece;
      this.cells[from] = 0;

      if (isEp) {
        this.cells[color ? to - 8 : to + 8] = 0;
      }

      if (pt === KING && Math.abs((from & 7) - (to & 7)) === 2) {
        if (to === 6) { this.cells[5] = this.cells[7]; this.cells[7] = 0; }
        else if (to === 2) { this.cells[3] = this.cells[0]; this.cells[0] = 0; }
        else if (to === 62) { this.cells[61] = this.cells[63]; this.cells[63] = 0; }
        else if (to === 58) { this.cells[59] = this.cells[56]; this.cells[56] = 0; }
      }

      if (from === 4) this.castling &= ~3;
      if (from === 60) this.castling &= ~12;
      if (from === 0 || to === 0) this.castling &= ~2;
      if (from === 7 || to === 7) this.castling &= ~1;
      if (from === 56 || to === 56) this.castling &= ~8;
      if (from === 63 || to === 63) this.castling &= ~4;

      if (pt === PAWN && Math.abs((from >> 3) - (to >> 3)) === 2) {
        this.epSquare = (from + to) >> 1;
      } else {
        this.epSquare = -1;
      }

      if (color === BLACK) this.fullmove += 1;
      this.turn = !this.turn;
      this._legalCache = null;
      if (!skipRep) this._recordRep();
    }

    legalMoves() {
      if (this._legalCache) return this._legalCache;
      const pseudo = [];
      const color = this.turn;
      const opp = !color;

      for (let sq = 0; sq < 64; sq++) {
        const v = this.cells[sq];
        if (v === 0 || (v > 0) !== color) continue;
        const pt = Math.abs(v);
        const f = sq & 7;
        const r = sq >> 3;

        if (pt === PAWN) {
          const dir = color ? 1 : -1;
          const startRank = color ? 1 : 6;
          const promoRank = color ? 7 : 0;
          const nr = r + dir;
          if (nr >= 0 && nr < 8) {
            const one = nr * 8 + f;
            if (this.cells[one] === 0) {
              if (nr === promoRank) {
                for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) pseudo.push({ from: sq, to: one, promotion: pr });
              } else {
                pseudo.push({ from: sq, to: one, promotion: null });
                if (r === startRank) {
                  const two = (r + 2 * dir) * 8 + f;
                  if (this.cells[two] === 0) pseudo.push({ from: sq, to: two, promotion: null });
                }
              }
            }
            for (const df of [-1, 1]) {
              const nf = f + df;
              if (nf >= 0 && nf < 8) {
                const to = nr * 8 + nf;
                const occ = this.cells[to];
                if (occ !== 0 && (occ > 0) !== color) {
                  if (nr === promoRank) {
                    for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) pseudo.push({ from: sq, to, promotion: pr });
                  } else {
                    pseudo.push({ from: sq, to, promotion: null });
                  }
                } else if (to === this.epSquare && occ === 0) {
                  pseudo.push({ from: sq, to, promotion: null });
                }
              }
            }
          }
        } else if (pt === KNIGHT || pt === KING) {
          const dirs = pt === KNIGHT ? KNIGHT_DIRS : KING_DIRS;
          for (let i = 0; i < dirs.length; i++) {
            const nf = f + dirs[i][0], nr = r + dirs[i][1];
            if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
              const to = nr * 8 + nf;
              const occ = this.cells[to];
              if (occ === 0 || (occ > 0) !== color) pseudo.push({ from: sq, to, promotion: null });
            }
          }
          if (pt === KING && !this.isAttackedBy(opp, sq)) {
            if (color && sq === 4) {
              if ((this.castling & 1) && this.cells[5] === 0 && this.cells[6] === 0 && this.cells[7] === ROOK && !this.isAttackedBy(opp, 5) && !this.isAttackedBy(opp, 6)) {
                pseudo.push({ from: 4, to: 6, promotion: null });
              }
              if ((this.castling & 2) && this.cells[3] === 0 && this.cells[2] === 0 && this.cells[1] === 0 && this.cells[0] === ROOK && !this.isAttackedBy(opp, 3) && !this.isAttackedBy(opp, 2)) {
                pseudo.push({ from: 4, to: 2, promotion: null });
              }
            } else if (!color && sq === 60) {
              if ((this.castling & 4) && this.cells[61] === 0 && this.cells[62] === 0 && this.cells[63] === -ROOK && !this.isAttackedBy(opp, 61) && !this.isAttackedBy(opp, 62)) {
                pseudo.push({ from: 60, to: 62, promotion: null });
              }
              if ((this.castling & 8) && this.cells[59] === 0 && this.cells[58] === 0 && this.cells[57] === 0 && this.cells[56] === -ROOK && !this.isAttackedBy(opp, 59) && !this.isAttackedBy(opp, 58)) {
                pseudo.push({ from: 60, to: 58, promotion: null });
              }
            }
          }
        } else {
          const dirs = pt === BISHOP ? DIAG_DIRS : (pt === ROOK ? ORTHO_DIRS : KING_DIRS);
          for (let i = 0; i < dirs.length; i++) {
            const df = dirs[i][0], dr = dirs[i][1];
            let nf = f + df, nr = r + dr;
            while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
              const to = nr * 8 + nf;
              const occ = this.cells[to];
              if (occ === 0) {
                pseudo.push({ from: sq, to, promotion: null });
              } else {
                if ((occ > 0) !== color) pseudo.push({ from: sq, to, promotion: null });
                break;
              }
              nf += df; nr += dr;
            }
          }
        }
      }

      const legal = [];
      for (let i = 0; i < pseudo.length; i++) {
        const m = pseudo[i];
        const tmp = this.copyFast();
        tmp.pushFast(m);
        const k = tmp.king(color);
        if (k === -1 || !tmp.isAttackedBy(opp, k)) legal.push(m);
      }
      this._legalCache = legal;
      return legal;
    }

    legalCapturesFast() {
      const pseudo = [];
      const color = this.turn;
      const opp = !color;
      for (let sq = 0; sq < 64; sq++) {
        const v = this.cells[sq];
        if (v === 0 || (v > 0) !== color) continue;
        const pt = Math.abs(v);
        const f = sq & 7;
        const r = sq >> 3;
        if (pt === PAWN) {
          const dir = color ? 1 : -1;
          const promoRank = color ? 7 : 0;
          const nr = r + dir;
          if (nr >= 0 && nr < 8) {
            if (nr === promoRank) {
              const one = nr * 8 + f;
              if (this.cells[one] === 0) {
                for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) pseudo.push({ from: sq, to: one, promotion: pr });
              }
            }
            for (const df of [-1, 1]) {
              const nf = f + df;
              if (nf >= 0 && nf < 8) {
                const to = nr * 8 + nf;
                const occ = this.cells[to];
                if (occ !== 0 && (occ > 0) !== color) {
                  if (nr === promoRank) {
                    for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) pseudo.push({ from: sq, to, promotion: pr });
                  } else {
                    pseudo.push({ from: sq, to, promotion: null });
                  }
                } else if (to === this.epSquare && occ === 0) {
                  pseudo.push({ from: sq, to, promotion: null });
                }
              }
            }
          }
        } else if (pt === KNIGHT || pt === KING) {
          const dirs = pt === KNIGHT ? KNIGHT_DIRS : KING_DIRS;
          for (let i = 0; i < dirs.length; i++) {
            const nf = f + dirs[i][0], nr = r + dirs[i][1];
            if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
              const to = nr * 8 + nf;
              const occ = this.cells[to];
              if (occ !== 0 && (occ > 0) !== color) pseudo.push({ from: sq, to, promotion: null });
            }
          }
        } else {
          const dirs = pt === BISHOP ? DIAG_DIRS : (pt === ROOK ? ORTHO_DIRS : KING_DIRS);
          for (let i = 0; i < dirs.length; i++) {
            const df = dirs[i][0], dr = dirs[i][1];
            let nf = f + df, nr = r + dr;
            while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
              const to = nr * 8 + nf;
              const occ = this.cells[to];
              if (occ !== 0) {
                if ((occ > 0) !== color) pseudo.push({ from: sq, to, promotion: null });
                break;
              }
              nf += df; nr += dr;
            }
          }
        }
      }
      const legal = [];
      for (let i = 0; i < pseudo.length; i++) {
        const m = pseudo[i];
        const tmp = this.copyFast();
        tmp.pushFast(m);
        const k = tmp.king(color);
        if (k === -1 || !tmp.isAttackedBy(opp, k)) legal.push(m);
      }
      return legal;
    }

    isCheckmate() {
      return this.isCheck() && this.legalMoves().length === 0;
    }

    isStalemate() {
      return !this.isCheck() && this.legalMoves().length === 0;
    }

    isThreefoldRepetition() {
      const key = this._repKey();
      return (this.repCounts[key] || 0) >= 3;
    }

    isInsufficientMaterial() {
      let bishopSqColor = -1;
      let knights = 0;
      for (let sq = 0; sq < 64; sq++) {
        const v = this.cells[sq];
        if (v === 0) continue;
        const pt = Math.abs(v);
        if (pt === PAWN || pt === ROOK || pt === QUEEN) return false;
        if (pt === KNIGHT) {
          knights++;
          if (knights > 1) return false;
        } else if (pt === BISHOP) {
          const sqCol = ((sq >> 3) + (sq & 7)) & 1;
          if (bishopSqColor === -1) bishopSqColor = sqCol;
          else if (bishopSqColor !== sqCol) return false;
        }
      }
      if (knights > 0 && bishopSqColor !== -1) return false;
      return true;
    }

    isGameOver(claimDraw = false) {
      if (this.legalMoves().length === 0) return true;
      if (this.isInsufficientMaterial()) return true;
      if (this.halfmove >= 150) return true;
      if (claimDraw && (this.halfmove >= 100 || this.isThreefoldRepetition())) return true;
      return false;
    }

    san(move) {
      const v = this.cells[move.from];
      const pt = Math.abs(v);
      const ff = move.from & 7;
      const fr = move.from >> 3;
      const tf = move.to & 7;
      const isCap = this.isCapture(move);
      let s = '';

      if (pt === KING && Math.abs(ff - tf) === 2) {
        s = tf === 6 ? 'O-O' : 'O-O-O';
      } else if (pt === PAWN) {
        s = isCap ? (FILES[ff] + 'x' + squareName(move.to)) : squareName(move.to);
        if (move.promotion) s += '=' + PIECE_CHAR[move.promotion];
      } else {
        const others = this.legalMoves().filter((m) => {
          if (m.to !== move.to || m.from === move.from) return false;
          return Math.abs(this.cells[m.from]) === pt;
        });
        let dis = '';
        if (others.length > 0) {
          const sameFile = others.some((m) => (m.from & 7) === ff);
          const sameRank = others.some((m) => (m.from >> 3) === fr);
          if (!sameFile) dis = FILES[ff];
          else if (!sameRank) dis = String(fr + 1);
          else dis = FILES[ff] + (fr + 1);
        }
        s = PIECE_CHAR[pt] + dis + (isCap ? 'x' : '') + squareName(move.to);
      }

      const tmp = this.copyFast();
      tmp.pushFast(move);
      if (tmp.isCheck()) {
        s += tmp.legalMoves().length === 0 ? '#' : '+';
      }
      return s;
    }
  }

  global.HippoChess = {
    WHITE,
    BLACK,
    PAWN,
    KNIGHT,
    BISHOP,
    ROOK,
    QUEEN,
    KING,
    FILES,
    SQUARES,
    START_FEN,
    Board,
    squareRank,
    squareFile,
    squareName,
    parseSquare,
    moveUci,
    moveFromUci
  };
})(window);
