window.HIPPO_FORMAL_OPENING = {
  "version": 2,
  "activeId": "STRAT_97791EED",
  "activeMidId": null,
  "presets": [
    {
      "id": "STRAT_97791EED",
      "label": "Loc_10663 | τ=62/125 1R | M10:78.1% (d3 g3 a3 h3...)",
      "version": 2,
      "source": "hippo_lab:S10663:Loc_10663",
      "stage": "OPENING",
      "midCfg": null,
      "rules": {
        "recap": 0,
        "lock_g": 1,
        "oo_open": 0,
        "punish": 0,
        "trade_inv": 0,
        "anti_push": 0,
        "f_guard": 0
      },
      "mode": "L2_UNIFIED_2PLY",
      "order": [
        "d3",
        "g3",
        "a3",
        "h3",
        "Bg2",
        "e3",
        "Nd2",
        "Ne2",
        "b3",
        "Bb2"
      ],
      "tauCp": 125,
      "tauEarlyCp": 62,
      "tauLossCp": null,
      "altOrder": null,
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
        "orderWhite": "d3 → g3 → a3 → h3 → Bg2 → e3 → Nd2 → Ne2 → b3 → Bb2",
        "orderBlack": "d6 → g6 → a6 → h6 → Bg7 → e6 → Nd7 → Ne7 → b6 → Bb7",
        "R1": "При шахе: выбери легальный выход с лучшим материальным исходом (приоритет при равенстве: Порядок → 1-3 ряды П/К/С → прочие → Король).",
        "R2": "Микро-правила: Замок h6/g5 (h3/g4) против тарана линии h. Иначе: На первых 4 ходах порог строгий ≤ 0.62 п., затем Проверяй Порядок слева направо и делай первый ход, который уступает лучшему тактическому ходу ≤ 1.25 п.",
        "R3": "Если Порядок исчерпан или ни один шаг не прошёл R2: выбери ход с лучшим материальным исходом (при равенстве: 0-0 → 1-3 ряды П/К/С → прочие → Король)."
      },
      "stats": {
        "n": 64,
        "ok15": 87.5,
        "ok10": 78.1,
        "ok19": 89.1,
        "ok05": 43.8,
        "mean_e10": -0.96,
        "min_e10": -6.28,
        "adh": 95.2,
        "pure_order_pct": 93.1,
        "n_rules": 1,
        "r3_per_game": 0.28,
        "no_r3_pct": 76.6,
        "simplicity": 91.7,
        "visc": 79.9,
        "const_pct": 81.2,
        "fort_avg": 9.5,
        "uniq": 13,
        "avg_mob": 33.7,
        "avg_closed": 0.9,
        "w_stats": {
          "n": 32,
          "ok15": 90.6,
          "adh": 97.2,
          "mean": -0.94
        },
        "b_stats": {
          "n": 32,
          "ok15": 84.4,
          "adh": 93.1,
          "mean": -0.97
        },
        "preview_fen": "rnbqkbnr/pppppppp/8/8/8/PP1PP1PP/1BPNNPB1/R2QK2R b KQkq - 1 1",
        "sample_devs": [
          "#1(W,1800): m4:R3_FALLBACK(dxe4) m6:R1_CHECK(Kxd1)",
          "#2(B,1800): m5:R1_CHECK(c6) m10:R3_FALLBACK(Nd5)",
          "#4(B,1650): m4:R1_CHECK(Nd7)",
          "#7(W,1950): m10:R2_LOCK_G(g4)",
          "#12(B,1650): m8:R3_FALLBACK(fxe6)",
          "#14(B,1450): m3:R1_CHECK(Nd7)",
          "#15(W,1950): m8:R3_FALLBACK(fxe3)",
          "#18(B,1800): m9:R2_LOCK_G(g5)"
        ]
      }
    }
  ]
};
