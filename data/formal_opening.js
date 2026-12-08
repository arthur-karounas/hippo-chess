window.HIPPO_FORMAL_OPENING = {
  "version": 2,
  "activeId": "STRAT_52A7CEF9",
  "activeMidId": null,
  "presets": [
    {
      "id": "S0762_L2_95",
      "label": "Рекомендуемая L2 (допуск 0.95 п.)",
      "version": 1,
      "source": "hippo_lab:S0762:L2_95",
      "mode": "L2_UNIFIED_2PLY",
      "order": [
        "d3",
        "a3",
        "g3",
        "Bg2",
        "h3",
        "e3",
        "Nd2",
        "Ne2",
        "b3",
        "Bb2"
      ],
      "tauCp": 95,
      "pieceValues": {
        "P": 100,
        "N": 315,
        "B": 330,
        "R": 500,
        "Q": 900,
        "K": 0
      },
      "qDepth": 2
    },
    {
      "id": "SAVED_MAIN",
      "label": "Исходная S0762 (L1, допуск 1.75 п.)",
      "version": 1,
      "source": "hippo_lab:S0762:Evo_762",
      "mode": "L1_SELF_INVARIANT",
      "order": [
        "d3",
        "a3",
        "g3",
        "Bg2",
        "h3",
        "e3",
        "Nd2",
        "Ne2",
        "b3",
        "Bb2"
      ],
      "tauCp": 175,
      "pieceValues": {
        "P": 100,
        "N": 315,
        "B": 330,
        "R": 500,
        "Q": 900,
        "K": 0
      },
      "qDepth": 2,
      "stats": {
        "n": 64,
        "ok15": 85.9,
        "ok10": 67.2,
        "ok19": 89.1,
        "ok05": 29.7,
        "mean_e10": -1.03,
        "min_e10": -9.38,
        "adh": 96.1,
        "visc": 81.5,
        "const_pct": 81.2,
        "fort_avg": 9.73,
        "uniq": 13,
        "avg_mob": 34.3,
        "avg_closed": 0.95,
        "w_stats": {
          "n": 32,
          "ok15": 93.8,
          "adh": 97.8,
          "mean": -0.6
        },
        "b_stats": {
          "n": 32,
          "ok15": 78.1,
          "adh": 94.4,
          "mean": -1.46
        },
        "preview_fen": "rnbqkbnr/pppppppp/8/8/8/PP1PP1PP/1BPNNPB1/R2QK2R b KQkq - 1 1",
        "sample_devs": [
          "#3(W,1950): m4:R1_CHECK(Nd2)",
          "#6(B,1800): m9:R3_FALLBACK(fxe6)",
          "#12(B,1450): m7:R3_FALLBACK(f6)",
          "#14(B,1800): m4:R3_FALLBACK(Nf6) m5:R1_CHECK(Nbd7) m10:R3_FALLBACK(fxe6)",
          "#19(W,1950): m4:R1_CHECK(Nd2)",
          "#21(W,1650): m7:R3_FALLBACK(Kxf2) m10:R3_FALLBACK(gxf4)",
          "#22(B,1800): m8:R3_FALLBACK(fxe6)",
          "#28(B,1450): m5:R3_FALLBACK(Bf8)"
        ]
      }
    },
    {
      "id": "STRAT_52A7CEF9",
      "label": "AutoR_2024_1R | τ=95 1R | M10:78.1% (Nf3 g3 Bg2 O-O...)",
      "version": 2,
      "source": "hippo_lab:S2024:AutoR_2024_1R",
      "stage": "OPENING",
      "midCfg": null,
      "rules": {
        "recap": 1,
        "lock_g": 0,
        "oo_open": 0,
        "punish": 0,
        "trade_inv": 0
      },
      "mode": "L2_UNIFIED_2PLY",
      "order": [
        "Nf3",
        "g3",
        "Bg2",
        "O-O",
        "d3",
        "h3",
        "e3",
        "Nd2",
        "b3",
        "Bb2"
      ],
      "tauCp": 95,
      "pieceValues": {
        "P": 100,
        "N": 315,
        "B": 330,
        "R": 500,
        "Q": 900,
        "K": 0
      },
      "qDepth": 2,
      "humanRules": {
        "orderWhite": "Nf3 → g3 → Bg2 → O-O → d3 → h3 → e3 → Nd2 → b3 → Bb2",
        "orderBlack": "Nf6 → g6 → Bg7 → O-O → d6 → h6 → e6 → Nd7 → b6 → Bb7",
        "R1": "При шахе: выбери легальный выход с лучшим материальным исходом (приоритет при равенстве: Порядок → 1-3 ряды П/К/С → прочие → Король).",
        "R2": "Микро-правила: Отыгрыш на последней клетке (fxg6/cxb6). Иначе: Проверяй Порядок слева направо и делай первый ход, который уступает лучшему тактическому ходу ≤ 0.95 п.",
        "R3": "Если Порядок исчерпан или ни один шаг не прошёл R2: выбери ход с лучшим материальным исходом (при равенстве: 0-0 → 1-3 ряды П/К/С → прочие → Король)."
      },
      "stats": {
        "n": 32,
        "ok15": 78.1,
        "ok10": 78.1,
        "ok19": 87.5,
        "ok05": 62.5,
        "mean_e10": 1.07,
        "min_e10": -19.97,
        "adh": 72.5,
        "pure_order_pct": 71.2,
        "n_rules": 1,
        "r3_per_game": 2.53,
        "no_r3_pct": 9.4,
        "simplicity": 70.0,
        "visc": 59.5,
        "const_pct": 25.0,
        "fort_avg": 7.12,
        "uniq": 25,
        "avg_mob": 33.8,
        "avg_closed": 0.62,
        "w_stats": {
          "n": 16,
          "ok15": 93.8,
          "adh": 75.6,
          "mean": 2.2
        },
        "b_stats": {
          "n": 16,
          "ok15": 62.5,
          "adh": 66.9,
          "mean": -0.07
        },
        "preview_fen": "rnbqkbnr/pppppppp/8/8/8/1P1PPNPP/PBPN1PB1/R2Q1RK1 b kq - 1 1",
        "sample_devs": [
          "#1(W,1650): m2:R3_FALLBACK(Nxe5) m4:R3_FALLBACK(Nf3)",
          "#2(B,1800): m2:R3_FALLBACK(Nxe4) m3:R3_FALLBACK(Nf6) m10:R3_FALLBACK(Ne5)",
          "#4(B,1450): m2:R3_FALLBACK(Nxe4) m3:R3_FALLBACK(Nxc3) m4:R3_FALLBACK(Nxd1) m6:R3_FALLBACK(Nxc3) m7:R3_FALLBACK(Nd5) m8:R3_FALLBACK(Bb4+) m9:R3_FALLBACK(Ne7) m10:R1_CHECK(Kxf7)",
          "#5(W,1650): m2:R3_FALLBACK(Nxe5) m5:R3_FALLBACK(Nxg4) m6:R1_CHECK(Nxf2) m10:R3_FALLBACK(gxh4)",
          "#6(B,1800): m8:R3_FALLBACK(h5)",
          "#7(W,1950): m9:R3_FALLBACK(Nh2) m10:R3_FALLBACK(Nhf3)",
          "#8(B,1450): m2:R3_FALLBACK(Nxe4) m4:R3_FALLBACK(Nxd2) m5:R3_FALLBACK(Nxb1) m6:R3_FALLBACK(Nxc3) m7:R3_FALLBACK(Nd5) m9:R3_FALLBACK(h5)",
          "#9(W,1650): m3:R3_FALLBACK(Nxe5) m7:R3_FALLBACK(Nf3) m9:R3_FALLBACK(h4)"
        ]
      }
    }
  ]
};
