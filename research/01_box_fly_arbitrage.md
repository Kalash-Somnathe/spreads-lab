# Box Spreads & Butterfly/Fly Arbitrage — Deep Research Report

**Date:** 2026-06-01  
**Scope:** Options box spreads, futures calendar "box" / condor spreads, futures curve butterfly (fly) spreads  
**Instruments of interest:** SPX/ES options (box spread mechanics), WTI crude oil (CL/MCL) futures calendar spreads and flies  

---

## Table of Contents

1. [Options Box Spread — Definition & Structure](#1-options-box-spread)
2. [Arbitrage-Free Pricing Math](#2-arbitrage-free-pricing-math)
3. [Box Spread as Synthetic Loan / Financing Tool](#3-box-spread-as-synthetic-loan)
4. [The WSB "1Boxes" Blowup — Real Example](#4-wsb-1boxes-blowup)
5. [American vs European Options — Pin Risk & Early Exercise](#5-american-vs-european-options)
6. [Futures Calendar Spread — "Box" / Double Fly / Condor](#6-futures-calendar-box-condor)
7. [Futures Curve Butterfly (Fly) Spreads on CL](#7-futures-butterfly-fly-on-cl)
8. [Crude Oil Curve Structure — Contango & Backwardation](#8-crude-oil-curve-structure)
9. [SPAN Margin & Capital Efficiency](#9-span-margin)
10. [Execution Tips & Risk Gotchas](#10-execution-tips-and-risks)
11. [Where the Edge Is — And Why It Disappears](#11-where-the-edge-is)
12. [Sources](#12-sources)

---

## 1. Options Box Spread — Definition & Structure

### What It Is

A **box spread** is a four-leg options combination that produces a **completely riskless payoff** — it is a "delta-neutral interest rate position." It is constructed as:

- **Long bull call spread**: Buy call at strike K1, sell call at strike K2
- **Long bear put spread**: Buy put at strike K2, sell put at strike K1

All four legs share the same underlying and the same expiration date.

### The 4 Legs (Long Box)

```
Position       Strike   Option
-----------    ------   ------
Long           K1       Call   (+C_K1)
Short          K2       Call   (-C_K2)
Long           K2       Put    (+P_K2)
Short          K1       Put    (-P_K1)
```

**Alternative view 1 — bull call + bear put:**
- Long bull call spread at (K1, K2)
- Long bear put spread at (K1, K2)

**Alternative view 2 — synthetic longs/shorts:**
- Long synthetic stock at K1 (long call + short put at K1)
- Short synthetic stock at K2 (short call + long put at K2)

### Payoff at Expiration (for any underlying price S_T)

```
If S_T < K1:  call_K1 = 0, call_K2 = 0, put_K1 = K1-S_T, put_K2 = K2-S_T
  Net = (0) - (0) + (K2-S_T) - (K1-S_T) = K2 - K1

If K1 ≤ S_T < K2:  call_K1 = S_T-K1, call_K2 = 0, put_K2 = K2-S_T, put_K1 = 0
  Net = (S_T-K1) - 0 + (K2-S_T) - 0 = K2 - K1

If S_T ≥ K2:  call_K1 = S_T-K1, call_K2 = S_T-K2, put_K1 = 0, put_K2 = 0
  Net = (S_T-K1) - (S_T-K2) + 0 - 0 = K2 - K1
```

**Result: Payoff is always exactly (K2 - K1), regardless of where S_T ends up.**

### Payoff Diagram (ASCII)

```
P&L
  |
  |  ___________________________________________
  |
  |
K2-K1 ----------------------------------------------  <-- flat payoff
  |
  |
  +--+-------+-------+------------------------> S_T
     K1      K2
```

The box spread is a horizontal line — no directionality whatsoever.

### Name Origin

The name "box spread" comes from the fact that the four option prices form a **rectangular box** in a two-column option quote sheet (calls in one column, puts in another, two strikes = two rows = a box shape). An alternate name is **"alligator spread"** — because the commission costs on four legs "eat" any profit from the spread, like an alligator's jaws.

---

## 2. Arbitrage-Free Pricing Math

### The No-Arbitrage Condition

Under no-arbitrage, the cost (net premium paid) of buying a long box spread must equal the **present value of the payoff**:

```
Fair Value (Long Box) = (K2 - K1) × e^(-r × T)
```

Where:
- K2 - K1 = width of the spread (the certain payoff at expiry)
- r = risk-free interest rate (continuously compounded)
- T = time to expiration (in years)
- e^(-rT) = discount factor

**Equivalently (simple interest, ACT/360 convention as used by CME):**

```
Net Premium = (K2 - K1) / (1 + r × D/360)

Solving for r:
r = [(K2 - K1) / Net Premium - 1] × (360 / D)
```

Where D = number of days from settlement of premium to settlement of payoff.

### Numeric Example (from CME Group, 2024)

ES options on futures, short box position:

| Strike | Call | Put |
|--------|------|-----|
| 100    | +1 @ 5176.15 | -1 @ 0.05 |
| 2100   | -1 @ 3180.00 | +1 @ 0.05 |

- Net premium received = 5176.15 - 3180.00 - 0.05 + 0.05 = **1996.15 index points**
- Dollar value = 1996.15 × $50 multiplier = **$99,807.50**
- Payoff at expiry = (2100 - 100) × $50 = **$100,000**
- Interest paid = $100,000 - $99,807.50 = **$192.50**
- Trade date: March 25, 2024; Expiry: April 5, 2024 (12 days); Settle+1 = April 8
- D = April 8 - March 26 = 13 days [VERIFIED: CME example]
- Implied rate ≈ ($192.50 / $99,807.50) × (360/13) ≈ **5.35% annualized**

### What "Mispriced" Means

- If the box trades **cheaper** than fair value (net premium < PV of payoff): **Buy the box** = riskless profit (you receive more at expiry than you paid)
- If the box trades **more expensive** than fair value: **Sell the box** = riskless profit (you receive premium > PV of what you'll pay out)
- **Pure arbitrage.** Market forces close these windows fast.
- In practice: transaction costs (commissions, bid-ask spread across 4 legs) must be overcome. This is why the strategy is domain of market makers / institutional desks, not retail traders.

### Put-Call Parity Connection

The box spread is the direct realization of **put-call parity**:

```
C(K1) - P(K1) = S - K1×e^(-rT)     [synthetic long at K1]
C(K2) - P(K2) = S - K2×e^(-rT)     [synthetic long at K2]

Subtract:
[C(K1) - P(K1)] - [C(K2) - P(K2)] = (K2 - K1)×e^(-rT)

Rearranging to the box:
C(K1) - C(K2) + P(K2) - P(K1) = (K2 - K1)×e^(-rT)
```

The left side is precisely the box spread's cost. Deviations from this equality are the arbitrage.

---

## 3. Box Spread as Synthetic Loan / Financing Tool

### The Core Insight

Because the box spread has a **fixed, known payoff at a fixed future date**, it is economically equivalent to:
- **Buying a box (long box)** = lending money at the implied rate (you pay premium now, receive fixed cash at expiry)
- **Selling a box (short box)** = borrowing money at the implied rate (you receive premium now, pay fixed cash at expiry)

This makes the box spread a **synthetic repo or synthetic loan**, traded on an exchange, cleared through a central counterparty (CME Clearing / CBOE).

### SPX Box Spreads — The "1Box" Market

The most liquid venue for box-spread financing is **SPX options (European-style, CBOE)** and **E-mini S&P 500 options on futures (CME)**. Both are European-style, eliminating early-exercise risk (see Section 5).

Key facts [SOURCE: CME Group, April 2024]:
- Average daily notional volume on SPX Box Spread: **>$900 million**
- Box spread implied rates track SOFR (formerly LIBOR) closely
- CME has incorporated box spread rates into daily settlement prices since December 2022
- Typical implied rate: SOFR + 20–31 basis points (premium over 1-month and 3-month Term SOFR)

### Why Cheaper Than Bank Loans?

1. **Exchange competition**: Hundreds of millions of dollars compete on the exchange to lend money via box spreads, driving rates down
2. **No credit risk**: Cleared by CME / CBOE Clearing — counterparty is the clearing house, not a bank
3. **Collateral efficiency**: Net margin requirement encompasses the whole portfolio — surplus margin in other positions offsets the borrowing
4. **Clean close-out**: To exit early, simply buy/sell back the box in the market

### Structural Advantages vs. Term Repo [SOURCE: CME Group, April 2024]

| Feature | Box Spread | Traditional Term Repo |
|---------|-----------|----------------------|
| Counterparty | Clearing house | Bilateral |
| Collateral substitution | Easy (clearing house handles) | Requires lender involvement |
| Close-out | Buy/sell box in market | Must unwind bilaterally |
| Net margining | Yes (portfolio-level) | No |
| Minimum size | One contract | Large minimums |

### Retail Use — SyntheticFi

A startup (SyntheticFi) now offers this as a product for retail/HNW investors: borrow against a portfolio using box spreads on SPX options, at rates competitive with securities-backed lending [SOURCE: SyntheticFi, 2025]. The implied rate is near Treasury rates — significantly below margin loan rates (which are often Prime + 1-2%).

### Tax Treatment

Box spread interest expense may be **tax deductible** as investment interest expense, distinct from capital gains/losses. [UNVERIFIED: consult a tax professional; treatment depends on jurisdiction and whether the position is classified under straddle rules.]

---

## 4. WSB "1Boxes" Blowup — Real Example

### The 2019 Robinhood Incident [SOURCE: Wikipedia, citing Reddit r/wallstreetbets]

In **January 2019**, a user of r/wallstreetbets attempted to execute a box spread on Robinhood (which offered commission-free options trading).

**The Premise:** The user believed he had found a riskless loan — sell a box spread, receive the premium upfront, invest the premium in stocks, then pay back the fixed amount at expiry from the investment proceeds (or not, if the stocks went up enough).

**The Fatal Error:** The user used **American-style equity options** — not European-style index options (SPX). American options can be **exercised at any time before expiration**.

**What Happened:**
- User opened the box spread on a $5,000 principal
- Exposure with the spread open: **up to $212,500**
- When one leg of the spread was early-exercised against him, Robinhood liquidated the entire spread
- Final loss: **more than $57,000 on a $5,000 base**
- Infamous quote from the original post: *"[the spread] literally cannot go tits up"*

**Aftermath:**
- Robinhood **banned box spreads** from its platform, a policy still in place as of October 2022
- The incident popularized the term "infinite money glitch" as a meme for strategies that look riskless but aren't

**Lesson:** Box spreads on **American options** are NOT riskless. Early exercise of any one leg creates a naked directional position in the underlying. The strategy is only truly riskless on **European-style options** (like SPX, XSP, or ES options on futures).

---

## 5. American vs. European Options — Pin Risk & Early Exercise

### European Options (Required for True Box Arb)

- **SPX (S&P 500 Index)**: European-style, cash-settled. Gold standard for box spread financing.
- **XSP (Mini-SPX)**: European-style, 1/10 size of SPX
- **E-mini S&P 500 options on futures (ES)**: European-style; the CME 2024 article uses these
- **Gold futures options (GC options)**: American-style — **risky for box trades**
- **CL (crude oil) futures options**: American-style — **risky for box trades**

### American Options — Early Exercise Risk

On American-style options, any short leg of the box spread can be **exercised against you at any time** — typically when the option is deep in-the-money or when a dividend capture opportunity arises (for equity options). This transforms a "riskless" box into a naked long or short position in the underlying.

**Pin Risk:** Near expiration, if the underlying price is near a strike, there is uncertainty about whether in-the-money options will be exercised. This creates risk for box spreads even at expiry for American options — you may not know whether your counterparty will exercise until after the close.

### Summary Table

| Option Style | Early Exercise | Box Spread Safe? |
|-------------|---------------|-----------------|
| European (SPX, XSP, ES options) | No | Yes — riskless |
| American (equity options, CL, GC) | Yes | No — dangerous |

---

## 6. Futures Calendar "Box" / Condor — Spread of Spreads

### Definition

In futures markets, the term "box" is sometimes used informally to mean a **double calendar spread** — buying one calendar (time spread) and selling another calendar at a different pair of months. This creates a 4-leg position spanning 4 expiration months, analogous in structure to the options box.

More precisely, the futures-market equivalent structures are:

### Calendar Spread (2 legs)

**Definition:** Buy futures in one month, sell futures in another month.

```
Long CLM26 (June 2026)
Short CLZ26 (December 2026)
= Long CL Calendar Spread (Jun-Dec)
```

**Economics:** Reflects cost-of-carry, storage costs, convenience yield, and supply/demand expectations for the specific delivery window.

**In contango:** Far month > Near month → calendar spread is negative (you pay to roll)
**In backwardation:** Near month > Far month → calendar spread is positive (you earn roll yield)

### Futures "Box" / Condor (4 legs)

A **futures condor** (sometimes called a box in commodity markets) is:

```
Long CLH26 - Short CLM26   [buy near calendar spread]
Short CLM26 + Long CLU26   [sell a different calendar spread]

Net position:
+1 CLH26, -2 CLM26, +1 CLU26
```

Wait — that's actually a **butterfly** structure. A true 4-leg "box" in futures would be:

```
+1 CLH26  (buy March)
-1 CLM26  (sell June)
-1 CLU26  (sell September)
+1 CLZ26  (buy December)
```

This is a **condor on the futures curve** — betting on the shape of the forward curve over a 4-month span. The position profits if the middle of the curve moves differently than the ends.

**P&L:** (Price of Mar + Price of Dec) - (Price of Jun + Price of Sep)

---

## 7. Futures Butterfly (Fly) Spreads on CL

### Definition

A **futures butterfly** (or "fly") is a three-leg, 4-contract spread:

```
+1 Front contract (month N)
-2 Middle contract (month N+k)
+1 Back contract (month N+2k)
```

For CL (WTI crude oil), a typical fly:

```
+1 CLH26  (March)
-2 CLM26  (June)
+1 CLU26  (September)
```

This is the **quarterly fly** — each leg is 3 months apart. Monthly flies use adjacent months.

### What It Bets On

The fly measures and trades on the **curvature** of the futures curve:

- **Long fly (buy fly)** profits when the middle month is *relatively expensive* vs. the wings — i.e., when the curve "humps" upward at that maturity
- **Short fly (sell fly)** profits when the middle month is *relatively cheap* — i.e., when the curve is concave at that maturity

**Mathematical definition:**
```
Fly value = F(N) - 2×F(N+k) + F(N+2k)
```
This is the **second derivative** of the futures curve (discrete approximation). Positive fly value = concave curve (backwardated hump). Negative fly value = convex curve (contango hump at middle).

### ASCII Payoff of a Long Fly (CL Perspective)

```
Curve with concave hump → Long fly profits

$/bbl
 |
 |   *              *
 |      *        *
 |         * * *
 +---+------+------+-----> Maturity
     N      N+k    N+2k

Long fly profits from the middle point being LOW relative to wings.
```

Actually more precisely:

```
Long fly profits when: Middle_Price FALLS relative to wings
(i.e., fly spread value goes from negative toward positive)
```

In backwardated markets, near months trade at premium — flies on the front of the curve tend to be positive. In deep contango, near-front flies can go negative.

### P&L Calculation (CL Example)

Assume CL contracts, each = 1,000 barrels, priced in $/bbl:

```
CL March 26: $75.00
CL June 26:  $74.00
CL Sep 26:   $72.00

Fly value = 75.00 - 2(74.00) + 72.00 = 75 - 148 + 72 = -$1.00/bbl
Dollar value per fly = -$1.00 × 1000 = -$1,000 per fly unit
```

If June rolls to $73.50 while March/Sep unchanged:
```
New fly = 75.00 - 2(73.50) + 72.00 = 75 - 147 + 72 = +$0.00 → moved $1.00
Dollar gain on long fly = +$1.00 × 1000 = +$1,000 per fly unit
```

### Why Practitioners Use Flies

1. **Curve shape exposure, not directional**: You don't care whether oil goes to $60 or $90 — you care about the *shape* of the forward curve
2. **Low margin**: SPAN credit — the wings partially offset the body, so margin is far lower than holding 4 outright futures
3. **Liquidity hunting**: CME offers pre-packaged fly spreads (combo orders) — can be entered as a single trade on CME Globex
4. **Roll yield positioning**: If you expect the market to flip from contango to backwardation at a specific maturity, the fly is the precise instrument to express that view

### Real Practitioner Commentary [SOURCE: Reddit r/FuturesTrading]

From discussions in the community:
- SPAN margin on futures option strangles/flies is "30-50% less" than comparable equity positions using Reg-T
- Section 1256 contracts (futures/futures options) receive 60/40 tax treatment (60% long-term, 40% short-term capital gains) regardless of holding period
- Actual decorrelation between commodity markets means flies on CL don't move with flies on GC — genuine diversification

### Fly Spread vs. Calendar Spread

| Feature | Calendar Spread (2-leg) | Fly (3-leg, 4 contracts) |
|---------|------------------------|--------------------------|
| Legs | 2 | 3 |
| Contracts | 1 each | 1, 2, 1 |
| Exposure | Level/slope of curve | Curvature of curve |
| Direction | Moderate | Near-neutral on level |
| Margin | Low (vs outright) | Very low (vs calendar) |
| Bid-ask slippage | 2 legs | 3 legs × 2 ticks = more slippage |

---

## 8. Crude Oil Curve Structure — Contango & Backwardation

### Theory of Storage [SOURCE: Wikipedia — Contango]

The futures curve for crude oil is governed by:

```
F(T) = S × e^((r + u - y) × T)
```

Where:
- S = spot price
- r = risk-free rate
- u = storage cost (as % of spot, per year) [UNVERIFIED exact value for Cushing storage — typically $0.20-0.40/bbl/month]
- y = convenience yield (benefit of holding physical inventory — option value to respond to supply disruptions)
- T = time to delivery

**Contango (F(T) > S):** Storage costs + financing costs dominate convenience yield. Market in contango = producers/refiners don't need inventory urgently; ample supply.

**Backwardation (F(T) < S):** Convenience yield dominates. Market in backwardation = physical inventory is scarce, spot holders earn premium. Producers hedge by selling forward → Keynes's "normal backwardation."

### Historical WTI Curve Behavior

- WTI (CL) can swing dramatically between contango and backwardation
- COVID crash (April 2020): Extreme super-contango — CL front month went **negative** (-$37.63/bbl) as storage at Cushing hit capacity. Calendar spreads blew out to record wides
- Post-COVID recovery (2021-2022): Deep backwardation as demand recovered faster than supply
- **Flies on the crude curve capture these structural shifts** — the most active inter-month relationship in crude oil

### Arbitrage Limits on Calendar Spread (Contango)

In theory, if F(T2) - F(T1) > carrying cost, arb traders buy spot, sell futures, store oil. But:
- Storage capacity at Cushing is finite (400 MMbbl total, ~70-80 MMbbl working capacity) [UNVERIFIED exact current figure]
- Cost of physical storage, insurance, financing must all be met
- This arbitrage kept the Apr-2020 spread anchored until storage hit capacity → spread blew out beyond any arbitrage bound

---

## 9. SPAN Margin & Capital Efficiency

### SPAN (Standard Portfolio Analysis of Risk)

SPAN is the margin system used by CME Group for futures and futures options. Unlike Reg-T (which charges each leg independently), SPAN:

1. **Stress-tests the portfolio** across 16 scenarios (price moves × volatility shifts)
2. **Credits spread offsets** — correlated positions partially cancel each other's margin requirement
3. **Recognizes inter-month spread discounts** — holding two contracts in the same commodity but different months gets an "inter-commodity spread credit"

### Margin for CL Calendar Spreads and Flies [UNVERIFIED exact current dollar figures — check CME SPAN rates]

- **Outright CL margin**: approximately $5,000-$8,000 per contract (varies with volatility)
- **CL calendar spread margin**: typically $500-$1,500 per spread (90%+ reduction vs. outright)
- **CL butterfly margin**: typically $200-$800 per fly (additional reduction for 3-month span)
- **CL condor/box margin**: lower still

These figures are [UNVERIFIED] — CME SPAN scans update daily. Always check the current SPAN file from CME or your broker before trading.

### Practical Capital Efficiency

A CL calendar spread at ~$1,000 margin vs. outright at ~$6,500 means **~6.5x capital efficiency**. A fly at $500 margin gives ~13x efficiency. This makes curve trades extremely capital-efficient relative to directional exposure — important for prop-firm accounts with fixed capital.

---

## 10. Execution Tips & Risk Gotchas

### Executing Box Spreads (Options)

1. **Use European-style options ONLY** — SPX, XSP, or ES options on futures. Never equity options for this structure.
2. **Trade as combo order**: Most platforms (ThinkorSwim, Interactive Brokers, CME Globex) support multi-leg combo orders. Leg into the position only if you can hedge immediately; never leave legs unhedged.
3. **Bid-ask slippage across 4 legs**: Even $0.05 wide per leg × 4 legs = $0.20 round-trip on a spread worth maybe $0.50 theoretical edge. Slippage often kills the arb.
4. **Only worth it at scale**: The CME 2024 article discusses trades of $100,000 per box. At retail scale, commissions (~$0.65/contract × 4 = $2.60) plus bid-ask wipe out any rate advantage.
5. **Settlement timing matters**: CME boxes settle T+1 from trade; this shifts the day-count and must be included in rate calculations.

### Executing Futures Flies (CL)

1. **Use CME native fly combinations** where available — CME Globex lists inter-month combination spreads for CL; these trade as a single instrument with one bid-ask, far superior to legging in.
2. **Watch for expiration rolls**: The front month of CL expires around the 20th of the prior month. When the front leg expires, you have a new fly to manage.
3. **Liquidity gradient**: Nearby month flies (e.g. Jul-Aug-Sep) are most liquid; far-dated flies (2-3 years out) are illiquid and wide.
4. **EIA data risk**: CL flies can gap violently on EIA Weekly Petroleum Status report (Wednesday ~10:30 AM ET). Many traders avoid new positions within 30 min of EIA release.
5. **OPEC decisions**: Curve structure can shift dramatically on OPEC+ production decisions. If you're long curvature, an OPEC production cut can steepen backwardation and wipe out a front-month fly position.

### Key Risks for Box Spreads

| Risk | Description | Mitigation |
|------|-------------|------------|
| Early exercise (American) | Short leg exercised → naked position | Use European options only |
| Pin risk | Ambiguity at expiry near strike | Close before expiration |
| Counterparty (retail) | Robinhood-type brokers may mishandle | Use institutional brokers |
| Liquidity | 4-leg combo may be hard to unwind | Use native combo orders |
| Rate mismatch | Box rate may diverge from SOFR in stress | Mark-to-market daily |

### Key Risks for Futures Flies

| Risk | Description | Mitigation |
|------|-------------|------------|
| Curve gap risk | EIA, OPEC gaps can move flies 50c+ overnight | Size small; use stops |
| Roll complexity | Front leg expiry requires active management | Track expiry calendar |
| Correlation breakdown | Normally low-vol; fat tails on supply shocks | Limit position size |
| Storage disruption | Physical storage constraints → contango blowout | Monitor Cushing inventories |
| Basis risk | CL vs Brent spread can distort WTI fly | Track Brent-WTI basis |

---

## 11. Where the Edge Is — And Why It Disappears

### Box Spread Arbitrage: Why It's Gone

**Theoretical edge:** If the box is mispriced (too cheap → buy it; too expensive → sell it), there is a riskless profit.

**Why it disappears instantly:**
1. High-frequency market makers continuously scan for box spread mispricings across all strike/expiry combinations. Latency advantage = milliseconds.
2. Transaction costs (four bid-ask spreads + commissions) set the "no-arbitrage band" — the spread must be mispriced by more than this band to be worth trading.
3. Regulatory capital requirements for market makers narrow their bid-ask.
4. The $900M+ daily notional in SPX boxes means the market is extremely well-arbitraged.

**Residual opportunity:** The box spread *rate* still varies vs. SOFR by 20-31 bps [SOURCE: CME, 2024]. This premium is compensation for:
- Counterparty convenience (clearing house > bilateral)
- Collateral flexibility
- Liquidity provision
- Residual complexity premium

**For retail/prop traders:** Box spread arb on options is not viable. The financing use (borrowing at SOFR + 30 bps) can be valuable, but requires significant account size to matter.

### Futures Fly / Curve Trading: Where Edge Might Persist

Unlike options box arb (pure math), futures fly trading has real economic information embedded:
1. **Supply/demand signal**: The fly reflects *relative* tightness at specific points on the curve. A front-month fly going positive can signal physical supply tightening faster than models predict.
2. **Storage signal**: If front flies are extremely negative (deep contango), storage is filling up — a mean-reversion trade when storage is near capacity.
3. **Seasonal patterns**: CL summer driving season, refinery maintenance cycles create predictable seasonal bends in the curve at specific maturities.
4. **OPEC behavior**: OPEC cuts typically steepen backwardation (front months move more than deferred) — long front flies can be a "sell volatility" position on OPEC outcomes.

**Why edge persists longer in flies:**
- More complex to model (3 legs, each with different seasonality and supply drivers)
- Fewer pure arbitrageurs focused on crude curve vs. equity box spread market
- Physical market participants (refiners, producers) have real supply/demand reasons to be positioned on one side — creating and sustaining mispricings vs. "fair" carry models

**Practical edge size:** [UNVERIFIED] Crude oil practitioners report calendar spread and fly returns in the range of 1-5 ticks ($10-$50/contract/trade) net of commissions on well-executed setups — small per-trade but repeatable. Flies in particular can move 50-200 ticks on OPEC/EIA events.

---

## 12. Sources

### Primary Sources Used in This Report

1. **Wikipedia — Box Spread (Options)**  
   URL: https://en.wikipedia.org/wiki/Box_spread  
   Covers: Definition, 4-leg structure, payoff math, put-call parity derivation, WSB Robinhood incident, borrowing use case, references to CME/CBOE articles

2. **CME Group — "Index Options Box Spreads as Financing Tool" (April 2024)**  
   URL: https://www.cmegroup.com/articles/2024/index-options-box-spreads-as-financing-tool.html  
   Covers: Box spread structure, numerical example with ES options, implied rate formula (ACT/360), recent rate trends vs SOFR, advantages over term repo, settlement timing nuances

3. **Wikipedia — Butterfly (Options)**  
   URL: https://en.wikipedia.org/wiki/Butterfly_(options)  
   Covers: Long/short butterfly definition, payoff, wings/body terminology, iron butterfly, condor variation, margin (Reg-T), broken wings, dragonfly

4. **Wikipedia — Calendar Spread**  
   URL: https://en.wikipedia.org/wiki/Calendar_spread  
   Covers: Horizontal spread definition, futures vs options calendar spreads, uses for implied volatility differences, near vs far leg conventions

5. **Wikipedia — Contango**  
   URL: https://en.wikipedia.org/wiki/Contango  
   Covers: Contango vs backwardation definitions, theory of storage, Keynes/Hicks economic theory of backwardation/normal backwardation, cost-of-carry formula, crude oil examples

6. **SyntheticFi — "What is a box spread synthetic loan?"**  
   URL: https://app.syntheticfi.com/box-spread  
   Covers: Retail application of box spread borrowing, SPX options example (short 5000C/long 6000C/long 5000P/short 6000P), cashflow profile ($95k received → $100k owed), clearing house guarantee, account mechanics

7. **CBOE — "Long-Dated Box Spreads: A Better Way to Buy a Home" (March 2025)**  
   URL: https://www.cboe.com/insights/posts/long-dated-box-spreads-a-better-way-to-buy-a-home-updated/  
   Covers: Longer-maturity box spread financing for large consumer purchases, retail investor use case

8. **Reddit r/FuturesTrading — SPAN Margin Discussion**  
   URL: https://old.reddit.com/r/FuturesTrading/search?q=butterfly+spread+crude+oil&sort=top  
   Covers: Practitioner comparison of SPAN vs Reg-T margin efficiency (30-50% reduction), Section 1256 tax treatment, decorrelation between commodity futures, strangle/fly strategies on CL

9. **Reddit r/options — Box Spread Financing Search Results**  
   URL: https://old.reddit.com/r/options/search?q=box+spread+financing&sort=top  
   Covers: Community discussion of box spread as financing tool, SPX 1-box trade mechanics, risks for retail traders

10. **Reddit r/wallstreetbets — Box Spread Loan Robinhood Search**  
    URL: https://old.reddit.com/r/wallstreetbets/search?q=box+spread+loan+robinhood&sort=top  
    Covers: The original WSB "box spread infinite money glitch" incident context, community retrospectives

11. **CME Group — WTI Crude Oil Contract Specifications**  
    URL: https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.contractSpecs.html  
    Covers: CL contract specs (1,000 barrels/contract, $0.01/bbl tick = $10/tick), trading hours, delivery, NYMEX clearing

12. **Reddit r/algotrading — Futures Butterfly CL Search**  
    URL: https://old.reddit.com/r/algotrading/search?q=futures+butterfly+spread+CL&sort=top  
    Covers: Algorithmic approaches to crude oil spread trading, calendar spread strategies

---

## Appendix A: Quick-Reference Formulas

### Box Spread Fair Value
```
Long box fair value = (K2 - K1) × e^(-r × T)       [continuous compounding]
Long box fair value = (K2 - K1) / (1 + r × D/360)   [ACT/360 simple rate]
```

### Implied Rate from Box Spread
```
r = [(K2 - K1) / Net_Premium - 1] × (360 / D)
```

### Futures Butterfly Value
```
Fly = F(N) - 2×F(N+k) + F(N+2k)
```
Positive = concave (backwardated hump); Negative = convex (contango hump)

### Futures Condor (Box) Value
```
Condor = F(N) - F(N+k) - F(N+2k) + F(N+3k)
       = [Fly(N to N+2k)] - [Fly(N+k to N+3k)]
```
Trades the *change in curvature* across the curve.

### Cost of Carry (Futures Curve)
```
F(T) = S × e^((r + u - y) × T)
Calendar spread = F(T2) - F(T1) ≈ S × (r + u - y) × (T2 - T1)
```

---

## Appendix B: CL Contract Quick Facts [SOURCE: CME]

| Field | Value |
|-------|-------|
| Exchange | NYMEX (CME Group) |
| Product | Light Sweet Crude Oil (WTI) |
| Ticker | CL |
| Contract size | 1,000 US barrels |
| Tick size | $0.01/bbl = $10/contract |
| Expiry | ~3rd business day before 25th of prior month |
| Settlement | Physical delivery at Cushing, OK |
| Options style | American |
| MCL (micro) | 100 barrels, $1/tick |
| Trading hours | ~23 hrs/day on Globex |
