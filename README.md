# Spreads Lab — the crude curve, decoded

**I built this to teach myself how the WTI forward curve actually works.**

Reading about contango and backwardation only got me so far. What I wanted was to *see* the curve
move — to watch April 2020 invert, to find out which spreads mean-revert and which don't, and to
understand why a butterfly is a bet on shape rather than on price. So I pulled eight years of
exchange-quoted spread data and built the thing I wanted to learn from.

It is a study, not a strategy. There is no alpha claim here and no backtest to defend — it is a
tool for understanding a market, including a playable market-making game that makes adverse
selection something you feel rather than read about.

**[Open the live site →](https://kalash-somnathe.github.io/spreads-lab/)**

## Running it locally
Open **`index.html`** — the home page links to all 7 rooms. It works fully offline; real data is
baked into `assets/data.js` and only the fonts come from a CDN.

## The 7 pages
| Page | What |
|---|---|
| `index.html` | Home — hero, stats, nav to every room |
| `anatomy.html` | What a spread is + the naming builder (Dec–Dec, Dec–Jun, Jun–Jul) |
| `curve.html` | Forward-curve time-slider (incl. Apr-2020 super-contango), tenor ladder, seasonality, carry floor |
| `universe.html` | 421-spread scatter + sortable table + mean-reversion ±2σ series |
| `correlation.html` | 12×12 correlation heatmap + 3-factor PCA (level/slope/curvature) |
| `arbitrage.html` | Box / butterfly / cash-and-carry playbook with payoff diagrams + verified numbers |
| `ev-game.html` | **Playable** — EV teaching widget, DOM/ladder glossary, the market-making game, Figgie + Glosten-Milgrom |
| `ideas.html` | 8 brainstormed, structurally-grounded strategy hypotheses |

## Shared assets (`assets/`)
| File | What |
|---|---|
| `app.css` | Petroleum-noir design system (Fraunces + JetBrains Mono, grain, glow, ladder + game UI) |
| `data.js` | `window.SPREADS_DATA` — 153 KB real data, SQL-aggregated from `spreads.db` |
| `site.js` | Shared nav, hardened scroll-reveal (never leaves content hidden), tooltip, counters |
| `charts.js` | Reusable vanilla-SVG renderers (curve, scatter, heatmap, timeseries, payoffs, builder) |
| `game.js` | EV widget + the market-making game engine (per `research/05`) |

## Research (`research/`)
| File | Topic |
|---|---|
| `01_box_fly_arbitrage.md` | Box spreads, butterflies, SPAN margin, SPX box financing, the WSB blowup |
| `02_cl_calendar_strategies.md` | Calendar mechanics, carry-arb math, roll yield, seasonality, quant signals |
| `03_correlations_statarb.md` | Correlation/PCA, cointegration/OU, inter-commodity, curve trades |
| `04_twitter_x.md` | FinTwit/X practitioner pass (best-effort; X auth-wall honesty note inside) |
| `05_ev_market_making_game.md` | EV foundations, the MM interview game, Figgie, DOM/ladder, game spec |
| `0N_sources.json` | Cited source lists per report |

## Rebuild
```powershell
$env:PATH = "C:\Users\Kalash\.local\bin;$env:PATH"
uv run python "spreads-lab\build_data.py"   # re-extract real data from spreads.db -> data/spreads_data.json
uv run python "spreads-lab\build_site.py"    # regenerate assets/data.js
```
`legacy_singlepage.html` is the original single-file version (kept for reference).

## The EV / market-making game (how it works)
Make a market on the **sum of N hidden dice**. Quote a bid/ask on the live ladder.
- **Noise (uninformed) flow** trades at your quote → you capture the half-spread.
- **Informed flow** only trades when your price is wrong → adverse selection (you get picked off).
- **Reveal dice** to sharpen your EV (Bayesian update), re-quote, then **settle** at the true value.
- 5 rounds, escalating dice; start 350 chips; grade at the end. Counterparty model & PnL formula
  from `research/05_ev_market_making_game.md` (Glosten-Milgrom adverse-selection intuition).

## Data provenance (HARD RULE: no assumptions)
Every spread statistic traces to `spreads.db` (Databento CL calendar spreads, 421 instruments,
15,592,532 1-min bars, 2018–2026). Market-mechanics & game claims cite primary sources in
`research/*_sources.json`. Educational artifact — **not** investment advice or a live signal.
