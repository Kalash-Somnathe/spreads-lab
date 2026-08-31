# EV & Market-Making Interview Game — Build-Ready Reference

**Version:** 1.0 | **Date:** 2026-06-01  
**Purpose:** Interactive browser game implementation reference  
**Sources:** 12 primary sources cited inline (see `05_sources.json`)

---

## TABLE OF CONTENTS

1. [Expected Value Foundations](#1-expected-value-foundations)
2. [The Market-Making Interview Game](#2-the-market-making-interview-game)
3. [Figgie (Jane Street)](#3-figgie-jane-street)
4. [Price Ladder / DOM Terminology](#4-price-ladder--dom-terminology)
5. [Bid-Ask Spread & MM Economics](#5-bid-ask-spread--mm-economics)
6. [Game Spec for Implementation](#6-game-spec-for-implementation)

---

## 1. Expected Value Foundations

### 1.1 Definition

**Expected value (EV)** of a discrete random variable X is the probability-weighted average of all possible outcomes:

```
E[X] = Σ p_i · x_i
```

where `p_i` is the probability of outcome `x_i` and the sum runs over all outcomes.
[Source: Wikipedia — Expected Value, Definition section]

Key properties (all sourced from Wikipedia — Expected Value):
- **Linearity:** E[aX + bY] = a·E[X] + b·E[Y] (holds even for dependent X, Y)
- **Law of total expectation:** E[X] = E[E[X|Y]]
- **Variance:** Var(X) = E[X²] − (E[X])²  [Source: Wikipedia — Variance]

A bet has **positive EV** if E[payout] > 0. Every rational trading decision reduces to: "Does this trade have positive EV after accounting for all costs?"

---

### 1.2 Worked Examples (Reproducible in Game)

#### Example 1 — Single Fair Die
Roll one fair 6-sided die. What is E[roll]?

```
E[X] = (1 + 2 + 3 + 4 + 5 + 6) / 6 = 21/6 = 3.5
```

Variance: Var(X) = 35/12 ≈ 2.917, SD ≈ 1.708  
[Source: Wikipedia — Variance, "Fair die" section]

**Game use:** Ask player to make a market on one die. Fair value = 3.5, so a correct quote is "3 at 4" (width 1). A quote of "2 at 5" (width 3) is too wide — you lose edge.

---

#### Example 2 — Sum of Two Fair Dice
Roll two fair 6-sided dice. What is E[sum]?

```
E[sum] = E[D1] + E[D2] = 3.5 + 3.5 = 7.0   (linearity of expectation)
```

Distribution range: 2–12, most likely outcome: 7 (probability 6/36 = 1/6).  
Variance: Var(sum) = Var(D1) + Var(D2) = 35/12 + 35/12 = 35/6 ≈ 5.833, SD ≈ 2.415.

**Game use:** "Make a market on the sum of two dice." Fair value = 7. Correct tight quote: "6 at 8" (spread 2). Interviewer says "I'll buy at 8" — you've sold at 8, which is +1 EV if FV = 7.

---

#### Example 3 — Biased Coin Bet
A coin has P(heads) = 0.6. You win $10 on heads, lose $8 on tails. What is the EV?

```
E[bet] = 0.6 × (+$10) + 0.4 × (−$8)
       = $6.00 − $3.20
       = +$2.80
```

**Edge** = $2.80 per bet. Over 100 bets, expected profit = $280. Variance = E[X²] − (E[X])² = [0.6×100 + 0.4×64] − 7.84 = [60+25.6] − 7.84 = 77.76, SD ≈ $8.82 per bet.

**Game use:** Teaching EV of a bet. Even with 40% chance of losing $8, this bet is always worth taking because EV > 0. Illustrates that winrate alone doesn't determine profitability.

---

#### Example 4 — Card Draw (No Replacement)
Draw one card from a standard 52-card deck. Win $1 per pip value (Ace=1, face cards=10). What is E[card value]?

```
Pip values: A=1, 2–10 face value, J=K=Q=10
Expected pip = (4×1 + 4×2 + 4×3 + 4×4 + 4×5 + 4×6 + 4×7 + 4×8 + 4×9 + 16×10) / 52
             = (1+2+3+4+5+6+7+8+9)×4 + 40×10) / 52   [UNVERIFIED: face card count]
             = (4×45 + 160) / 52
             = (180 + 160) / 52
             = 340/52
             ≈ $6.54
```

**Game use:** Deal one card face-down. Player quotes a market on its value before reveal. After reveal, compute PnL: if player quoted "6 at 7" and card is 10, the counterparty who bought at 7 made +3. Player lost 3.

---

#### Example 5 — The EV of a Trading Quote
Market maker quotes fair value FV = 50. Posts bid = 49, ask = 51 (spread = 2).
- If counterparty buys at 51: MM sold at 51, FV = 50 → MM +1 edge.
- If counterparty sells at 49: MM bought at 49, FV = 50 → MM +1 edge.
- If FV moves to 53 before MM can hedge: MM sold at 51, now FV = 53 → MM −2 (adverse selection loss).

**Net EV per trade = edge captured − adverse selection cost.**  
This is the core tension: tight spread earns more but exposes to more adverse selection.

---

### 1.3 Variance and Edge

- **Edge** = E[outcome] − cost of entering position. A positive-EV bet with high variance can still bankrupt you in the short run (Kelly Criterion governs optimal sizing).
- **Width = f(uncertainty):** A rational market maker widens their spread when uncertainty about FV increases (higher variance → wider safety margin).
- **Kelly Criterion (informational):** Optimal bet fraction = edge / variance. [UNVERIFIED: exact Kelly formula for continuous MM scenarios — see Kelly 1956 original paper for derivation]

---

## 2. The Market-Making Interview Game

### 2.1 Overview and Firms That Use It

The market-making interview game is used by:
- **Optiver** — classic dice/card sum game in first/second rounds
- **IMC Trading** — similar format, often with event probabilities
- **Jane Street** — tends toward more complex multi-variable problems
- **SIG (Susquehanna)** — poker-based variants common
- **Akuna Capital** — dice sum and sports betting variants
- **DRW** — options-focused variants

[Source: general knowledge of industry practice; specific firm details [UNVERIFIED] — no primary source citing exact round structure per firm was accessible in this session]

The game tests: (1) fast mental math for fair value, (2) ability to quote a rational spread, (3) position/inventory management, (4) Bayesian updating as information is revealed.

---

### 2.2 Classic Form: "Make a Market on [X]"

**Setup:**
1. Interviewer presents an uncertain quantity (sum of N dice, sum of drawn cards, number of piano tuners in Chicago, probability of a sports event).
2. Candidate must quote a **two-sided market**: a bid (price to buy) and an ask (price to sell), in the form "BID at ASK" (e.g., "6 at 8").
3. Interviewer acts as counterparty and decides whether to **lift the offer** (buy at ask) or **hit the bid** (sell at bid), or neither.
4. The underlying is then (partially or fully) revealed; PnL is computed.
5. Repeat for several rounds, possibly with cumulative inventory tracking.

**Why the interviewer trades against you:**  
The interviewer knows something you don't, or simulates a rational counterparty. If your market is too wide, you leave edge on the table (penalty for inefficiency). If it's too tight (too accurate), you either get picked off by adverse selection, or the interviewer can't trade at all. The sweet spot: quotes centered on true FV, tight enough to show confidence, wide enough to be safe.

---

### 2.3 Fair Value Estimation

**For N dice:**
```
FV(sum of N dice) = N × 3.5
```
Width (initial): Approximately ±N×SD(1 die) ≈ ±N×1.71.  
A reasonable starting spread for 2 dice: bid = 6, ask = 8 (width 2, centered on 7).

**For card draws without replacement:**
- Before any card is revealed: FV = mean pip of remaining deck.
- After seeing k cards: update FV based on remaining deck composition. This is **Bayesian updating**.

**For event probabilities:**
- FV = probability × payoff. E.g., "Will it rain in London tomorrow?" — research suggests ~40% base rate. Quote: "35 at 45" in probability units (× $1 stake = $0.35 bid, $0.45 ask).

---

### 2.4 The Tightening Dynamic

In a multi-round game, the interviewer pressures candidates to tighten:
- **"Can you tighten?"** — reduces spread, tests confidence in FV estimate.
- **Penalty for wide markets:** implicit (you look weak) or explicit (penalty points for excessive spread).
- **Reward for tight markets:** more edge per trade if FV is correct; but more adverse-selection risk.

**Optimal width formula (qualitative):**
```
Width ≥ 2 × σ(FV estimate) / (desired confidence)
```
As information arrives (cards flipped, dice partially revealed), σ shrinks → spread should tighten.

---

### 2.5 Position / Inventory Management

- If you've sold (are short) multiple times, you should **raise your quotes** (bid and ask both up) to encourage buying and discourage more selling. This is **inventory skewing**.
- If you're long multiple units, **lower your quotes** to encourage sellers to you.
- **Position limit** (typical interview): ±3 to ±5 units. Going beyond signals poor risk management.

Inventory skew rule of thumb:
```
Adjusted bid = FV_current − half_spread − inventory_penalty × inventory
Adjusted ask = FV_current + half_spread − inventory_penalty × inventory
```
where `inventory_penalty` is a small constant (e.g., 0.1 per unit long).  
[UNVERIFIED: exact formula varies by firm and problem — this is the qualitative logic from Glosten-Milgrom 1985 framework, sourced via Wikipedia — Market Maker, History section]

---

### 2.6 Adverse Selection

**Adverse selection** occurs when the counterparty has information you don't. They will buy from you (lift your offer) only if the true value is above your ask; they will sell to you (hit your bid) only if true value is below your bid.
[Source: Wikipedia — Market Maker, Mechanics section; Wikipedia — Adverse Selection]

In the Glosten-Milgrom (1985) model, the equilibrium spread exactly compensates the MM for expected losses to informed traders. [Source: Wikipedia — Market Maker, History section citing Glosten & Milgrom 1985]

**Interview implication:** If the interviewer always lifts your offer, you're quoting too cheap (FV underestimated). Raise both quotes. If they always hit your bid, raise both quotes (you're selling correctly but also leaving bid too cheap).

---

### 2.7 PnL Scoring

**Per trade PnL:**
```
PnL_trade = (trade_price − true_FV) × direction
```
where direction = +1 if you sold (they bought at your ask), −1 if you bought (they sold at your bid).

**Accumulated PnL:**
```
PnL_total = Σ PnL_trade_i
```

**End-of-round:**
- Any open position is marked-to-market at the revealed true value.
- `Mark-to-market = (true_value − avg_entry_price) × net_position`
- Final PnL = realized PnL + mark-to-market PnL.

**Example:**
- Round 1: Sum of 2 dice, FV = 7. Player quotes "6 at 8". Interviewer buys at 8 (lifts offer). Player short 1 unit at 8.
- Dice revealed: sum = 9. Mark-to-market = (8 − 9) × (−1 short) = +$1... wait, player sold at 8, true value = 9, so player loses $1 per unit. PnL = −$1.
- Round 2: Same game, FV = 7. Player (having updated: interviewer bought, so probably high) now quotes "7 at 9". Interviewer sells at 7. Player long 1 at 7. Dice = 5. PnL = 5 − 7 = −$2.
- Round 3: Player adapts. Both trades lost because FV estimation was incorrect (dice came in at extremes). This is variance, not systematic error — over many rounds, correct FV quoting wins.

---

### 2.8 Typical Round Structure (Interview)

1. **Setup** (30 seconds): Interviewer states the game. Candidate computes FV.
2. **Initial quote** (10 seconds): Candidate quotes bid–ask. e.g., "6 at 8".
3. **Tightening** (optional, 10–30 seconds): "Can you do better?" Candidate tightens or defends.
4. **Counterparty action**: Interviewer lifts/hits or passes.
5. **Info reveal** (partial or full): Sometimes partial info is given ("The first die is 4"). Candidate must update FV and re-quote.
6. **Re-quote**: Candidate gives new market based on updated info.
7. **Final reveal**: True value revealed. PnL computed.
8. **Debrief**: Interviewer may ask "What should your quote have been?" or "Why did you set that width?"

---

## 3. Figgie (Jane Street)

### 3.1 Overview

Figgie is a card game invented at Jane Street in 2013, designed to simulate open-outcry commodities trading.
[Source: figgie.com/how-to-play.html]

Players: 4 or 5. Starting chips: **$350 each**. Structure: multiple rounds; cumulative chip total determines ranking.

---

### 3.2 The Deck

Each Figgie deck contains **40 cards**:
- One 8-card suit
- **Two 10-card suits**
- One 12-card suit

The suit counts are fixed but the assignment of count to suit (♠ ♣ ♥ ♦) is random and **unknown to players** at round start.
[Source: figgie.com/how-to-play.html, "Getting Started"]

Suits:
- Black: Spades (♠), Clubs (♣)
- Red: Hearts (♥), Diamonds (♦)

---

### 3.3 The Goal Suit

- **Only one suit has value: the goal suit.**
- The goal suit is always the **same color as the 12-card suit**.
- The goal suit contains either **8 or 10 cards** (it cannot be the 12-card suit itself; it must be the same-color suit with a different count).
[Source: figgie.com/how-to-play.html, "Goal Suit"]

**Inference logic:**
- If the 12-card suit is black (♠ or ♣), the goal suit is the other black suit.
- If the 12-card suit is red (♥ or ♦), the goal suit is the other red suit.
- Players must deduce which suit has 12 cards by observing trading patterns and their own hand composition.

**Prior probabilities at game start:**
- P(12-card suit = ♠) = P(♣) = P(♥) = P(♦) = 25% (uniform prior)
- After seeing your hand: update based on card counts in each suit.
- Example: if you hold 5 spades, spades having 12 total is more likely; but this also makes the goal suit clubs (if 12-card = spades) vs. spades (if 12-card = clubs).

---

### 3.4 Round Structure (Exact)

1. **Ante:** Players automatically ante equal shares to form a **$200 pot**.  
   (For 4 players: $50 each. For 5 players: $40 each.)
2. **Deal:** All 40 cards distributed evenly. (4 players: 10 cards each. 5 players: 8 cards each.)
3. **Trading:** Open-outcry, **4 minutes**. Players place bids and offers for any suit; trades happen when a bid meets an ask.
4. **Payout:**
   - Each player collects a **$10 bonus** for each goal suit card they hold.
   - Whoever holds the **most goal suit cards** wins the **remainder of the pot** (after bonuses paid out).
   - If multiple players tie for most goal suit cards, they split the pot remainder evenly.
[Source: figgie.com/how-to-play.html, "Outline of a Round" and "Payout"]

---

### 3.5 Trading Mechanics in Figgie

- Players make markets on individual suits: "I'll buy clubs at 8" / "Clubs offered at 12".
- Trades execute when a buyer's price meets a seller's price.
- No formal exchange mechanism — open outcry; any player can accept any offer.
- Players can simultaneously hold cards and chips; chips are the currency.
- Goal: end with as many goal-suit cards as possible, ideally having bought them cheaply and sold non-goal suits at inflated prices.

---

### 3.6 What Figgie Teaches

1. **Bayesian inference under uncertainty:** Deduce the goal suit from trading flow and hand composition.
2. **Market-making:** Quote bids and asks for suits; capture spread.
3. **Adverse selection:** If everyone is buying clubs, they may know clubs is the goal suit — be careful selling.
4. **Information transmission:** Prices themselves reveal information (Hayek's price signal mechanism).
5. **Inventory management:** Holding too many non-goal cards at round end = zero payout.

---

### 3.7 Optimal Play Intuition

- **Early game:** Play conservatively; gather information from others' bidding patterns.
- **Accumulate:** Cards that appear to be in demand are likely the goal suit; buy them below expected value.
- **Sell junk:** Offload cards in suits that seem unlikely to be goal suit.
- **Pot EV:** With 8-card goal suit and 4 players, pot = $200. Bonus = 8 × $10 = $80. Remainder = $120. Expected value of holding the most cards in goal suit ≈ $120 (winner take all) + $10 × (your share of 8 cards).
- **Correct price for a goal-suit card:** If FV of the pot for holding N goal-suit cards is approximately $10/card bonus + option value of holding the most = roughly $10–$15 per card in early game. [UNVERIFIED: exact Nash equilibrium pricing for Figgie cards — no published academic paper found in this session]

---

## 4. Price Ladder / DOM Terminology

### 4.1 What Is the DOM (Depth of Market)?

The **Depth of Market (DOM)** is a real-time display of resting limit orders at each price level, organized as a vertical price ladder. It shows, for every price increment (tick), how many contracts or shares are queued to buy or sell.
[Source: Wikipedia — Market Depth (redirected from Depth of Market)]

Mathematically, market depth = the size of an order required to move the market price by a given amount. A "deep" market requires a large order to move price; a "thin" market moves easily.
[Source: Wikipedia — Market Depth]

---

### 4.2 Price Ladder Anatomy

```
PRICE   |  ASK SIZE  |  BID SIZE
---------|------------|----------
  102    |    150     |           ← higher ask levels
  101    |     80     |           
  100    |     25     |           ← best ask (lowest offer) = "top of book ask"
---------+------------+----------
   99    |            |     40    ← best bid (highest bid) = "top of book bid"
   98    |            |    120    
   97    |            |    200    ← deeper bid levels
```

- **Inside market (top of book):** best bid = 99, best ask = 100. Spread = 1 tick.
- **Mid price:** (99 + 100) / 2 = 99.5
- **Bid column (left or green):** all resting buy limit orders, highest price at top.
- **Ask column (right or red):** all resting sell limit orders, lowest price at top.
[Source: Wikipedia — Order Book; Wikipedia — Depth of Market; Wikipedia — Bid-Ask Spread (order book depth chart)]

---

### 4.3 Key DOM Terms (Glossary)

| Term | Definition |
|---|---|
| **Top of book** | The best bid and best ask — the innermost prices with resting orders. |
| **Inside market** | Synonym for top of book; the best bid–ask pair at any moment. |
| **Bid** | A resting buy order. To "hit the bid" = sell at the best bid price. |
| **Ask / Offer** | A resting sell order. To "lift the offer" = buy at the best ask price. |
| **Spread** | ask − bid. Minimum = 1 tick (minimum price increment). |
| **Mid** | (bid + ask) / 2. Approximates fair value in liquid markets. |
| **Working order** | A limit order currently resting in the book, not yet filled. |
| **Queue position** | Your position in the FIFO queue at a given price level. Earlier orders fill first (price-time priority). |
| **Lifting the offer** | Buying at the ask — you are the aggressor; you pay the spread. |
| **Hitting the bid** | Selling at the bid — you are the aggressor; you pay the spread. |
| **Depth / Size at level** | Number of contracts/shares resting at a specific price. |
| **Iceberg order** | A large order where only a partial "display quantity" is shown; the remainder is hidden. When displayed quantity fills, the order moves to the back of the queue. [Source: Wikipedia — Dark Pool, "Iceberg orders" section] |
| **Last traded price (LTP)** | Price of the most recent executed trade. Often shown separately on ladder. |
| **Scalping** | Trading strategy of entering and exiting for very small profits (1–2 ticks), done repeatedly. Relies on queue position and fast execution. [Source: Wikipedia — Scalping (trading)] |

---

### 4.4 How a Market Maker / Trader Reads the Ladder

1. **Assess imbalance:** If bid depth >> ask depth, buyers dominate → price likely to tick up.
2. **Watch the top of book:** When best bid size shrinks rapidly, a downside move may be coming.
3. **Queue position:** If you have a working order at the best bid with 500 contracts ahead of you, you may not fill before price moves.
4. **Iceberg detection:** A level that repeatedly refreshes (size stays constant despite trades) may contain an iceberg order — signals institutional interest.
5. **Lift vs. hit decision:** To buy immediately → lift the offer (pay ask). To wait → post bid (earn spread but risk not filling).

---

### 4.5 Factors Influencing Market Depth

From Wikipedia — Market Depth:
- **Tick size:** Smaller ticks = finer granularity = better depth in liquid markets. US equities decimalized in April 2001 (moved from 1/16 to $0.01 increments). [Source: Wikipedia — Market Depth]
- **Volatility:** High volatility → MMs widen quotes → apparent depth shrinks.
- **Allowable leverage:** Higher margin requirements → fewer participants → thinner book.
- **Market transparency:** Level II data (full book) vs. Level I (only top of book).

---

## 5. Bid-Ask Spread & MM Economics

### 5.1 The Spread as Revenue Source

The **bid-ask spread** = ask − bid. For a round-trip trade (one buy + one sell at stable mid):
```
MM revenue = spread × volume / 2 per side
```

"If buy and sell orders arrive in equal volume and the mid-price does not move, the firm earns the full spread on each pair of round-trip trades."
[Source: Wikipedia — Market Maker, Mechanics section]

### 5.2 Spread Decomposition

Market microstructure research (Madhavan, Glosten-Milgrom) decomposes the realized spread into three components:
[Source: Wikipedia — Market Maker, Mechanics section]

1. **Order-processing cost:** Fixed cost of executing a trade (technology, clearing).
2. **Inventory-holding cost:** Risk of holding a position that moves against you.
3. **Adverse-selection cost:** Expected loss to informed counterparties who trade when they know FV differs from your quote.

```
Spread ≥ 2 × (order_processing + inventory_cost + adverse_selection_cost)
```

### 5.3 Quoting Around Fair Value

Standard MM quote:
```
bid = FV − half_spread
ask = FV + half_spread
```

The "half-spread" = the MM's edge per trade. With perfect FV estimate and uninformed flow:
```
EV per trade = half_spread (you capture half the spread on each side)
```

### 5.4 Inventory Skewing

When inventory accumulates (net long or short), the MM adjusts quotes:
```
bid_skewed = FV − half_spread − α × inventory   (α > 0)
ask_skewed = FV + half_spread − α × inventory
```

- **Long inventory (inventory > 0):** Both quotes shift down → you sell more easily, buy more slowly. Reduces long risk.
- **Short inventory (inventory < 0):** Both quotes shift up → you buy more easily, sell more slowly. Reduces short risk.
[Source: Glosten & Milgrom 1985 framework, cited via Wikipedia — Market Maker, History section]

### 5.5 When to Widen the Spread

Widen spread when:
1. **Volatility increases:** σ of FV grows → wider margin needed to avoid adverse selection.
2. **Uncertainty about FV:** Less information → greater estimation risk.
3. **Inventory at limits:** Near position limit → must protect remaining capacity.
4. **News event imminent:** Pre-event uncertainty spike.

Narrow spread when:
1. High certainty about FV (e.g., most cards have been revealed).
2. Flat inventory (no directional risk).
3. Competitive environment rewards tighter quotes.

### 5.6 Realized vs. Quoted Spread

- **Quoted spread:** ask − bid at moment of quote.
- **Effective spread:** 2 × |trade_price − mid| at moment of trade (accounts for trades inside the spread, e.g., from negotiation).
- **Realized spread:** Measures how much the mid moves after the trade; captures MM's net revenue after adverse selection. [Source: Wikipedia — Bid-Ask Spread, "Realized spread" section]

```
Realized Spread_k = 2 × |mid_{k+1} − trade_price_k| / mid_k × 100 (%)
```

"After each trade, the dealer adjusts quotes to reflect the information in the trade (and inventory effects)."
[Source: Wikipedia — Bid-Ask Spread, Realized spread section]

---

## 6. Game Spec for Implementation

### 6.1 Single-Player Browser Game — Precise Rules

#### 6.1.1 Game Setup

- **Mode:** Single-player vs. AI counterparty ("the Interviewer Bot")
- **Rounds:** 5 rounds per session (adjustable)
- **Instruments:** Three game types available:
  - **Dice Game:** Sum of N dice (N = 1, 2, or 3; increases each round)
  - **Card Game:** Sum of up to 5 drawn cards from a standard 52-card deck
  - **Event Market:** Probability-based event (coin with stated bias, spinner)
- **Starting chips:** Player begins with $500

---

#### 6.1.2 Fair Value Generation (Exact Algorithm)

**Dice Game:**
```
true_value = Σ(roll_i for i in 1..N)    // random uniform integer 1–6 per die
FV_prior = N × 3.5                       // known to player before reveal
```

**Card Game:**
```
Shuffle 52-card deck
true_value = Σ(pip_value of drawn cards)  // pip: A=1, 2-9 face value, 10/J/Q/K=10
FV_prior = n_cards × 6.54               // pre-computed mean pip value
```
[UNVERIFIED: exact pip mean; computed above as ~6.54 but should be verified with full enumeration]

Exact pip mean calculation:
```
Total pip value of deck = 4×(1+2+3+4+5+6+7+8+9+10+10+10+10)
                        = 4 × 85 = 340
Mean pip per card = 340/52 ≈ 6.538
```
[Source: computed from standard card values; cross-check recommended]

**Event Market:**
```
event_prob = uniform_random(0.2, 0.8)    // true probability
true_value = Bernoulli(event_prob) × 100 // price units: 0 or 100
FV_prior = event_prob × 100             // shown as "probability × 100"
```

---

#### 6.1.3 Information Reveal Mechanic

After player submits initial quote, the game reveals information in steps:

**Dice Game — Step Reveal:**
1. Round starts: Player sees "Sum of 2 dice — make a market." Player quotes.
2. After quote: "Die 1 = 4." Player updates FV: FV_updated = 4 + 3.5 = 7.5. Player re-quotes.
3. Counterparty decides to trade (see §6.1.4).
4. Final reveal: "Die 2 = 6. True value = 10."

**Card Game — Card Flip:**
1. 5 cards dealt face-down. Player quotes on sum (FV_prior ≈ 5 × 6.54 = 32.7).
2. Flip card 1. Update FV: FV_new = (known_sum + (52−k_seen)/(52−k_seen) × remaining_mean).
3. Player re-quotes. Counterparty may trade. Flip next card.
4. After all 5 revealed: final PnL computed.

**Bayesian update for cards:**
```
remaining_mean = (340 - sum_of_seen_cards) / (52 - n_seen)
FV_updated = sum_of_seen + (n_remaining_to_draw) × remaining_mean
```

---

#### 6.1.4 Counterparty (Interviewer Bot) Logic

The bot has full knowledge of `true_value` and decides based on player's quote:

```
half_spread = (ask - bid) / 2
mid = (bid + ask) / 2
edge_if_buy = true_value - ask          // bot profit if it buys at ask
edge_if_sell = bid - true_value         // bot profit if it sells at bid

if edge_if_buy > threshold:
    action = "LIFT" (buy at your ask)   // bad for player
elif edge_if_sell > threshold:
    action = "HIT" (sell at your bid)   // bad for player
else:
    action = "PASS"                     // no trade
```

**Threshold = 0.5 units** (bot trades if it has at least 0.5 edge; otherwise passes).

This means:
- If player quotes "6 at 8" and true_value = 10: bot buys at 8 (edge = 2 > 0.5). Player short at 8, true value 10: player loses $2.
- If player quotes "9 at 11" and true_value = 10: bot sells at 9 (edge = 1 > 0.5). Player long at 9, true value 10: player gains $1.
- If player quotes "9 at 11" and true_value = 10.5: edge_if_buy = 10.5−11 = −0.5 < threshold; edge_if_sell = 9−10.5 = −1.5 < threshold. Bot passes.

**Bot randomizes partially:** 20% of the time, bot trades even when edge < threshold (simulates noise traders). This prevents player from simply quoting impossible spreads.

---

#### 6.1.5 PnL Formula (Exact)

```
PnL_per_trade = (trade_price − true_value) × direction
```
Where `direction = +1` if player sold (bot lifted offer), `−1` if player bought (bot hit bid).

```
PnL_total = Σ PnL_per_trade + mark_to_market
mark_to_market = (true_value − avg_entry_price) × net_position
```

Running chip total:
```
chips_t = chips_{t-1} + PnL_round_t
```

---

#### 6.1.6 Round Flow (Step by Step)

```
1. DISPLAY: Game type, N dice / N cards, no information revealed
2. PLAYER INPUT: Enter bid price, enter ask price (must satisfy bid < ask)
   - Validation: bid ≥ 0, ask ≤ max_possible_value, bid < ask
3. EVALUATE: Bot computes edge_if_buy and edge_if_sell
4. REVEAL STEP 1: First die / first card shown
5. PLAYER RE-QUOTE: Update bid/ask (optional — player may keep same)
6. BOT TRADES: Bot executes action (LIFT, HIT, or PASS) based on post-reveal quote
7. REVEAL STEP 2 (if applicable): Second die / second card shown
8. PLAYER RE-QUOTE (optional)
9. BOT SECOND TRADE OPPORTUNITY (optional — simpler: one trade only per round)
10. FINAL REVEAL: All dice/cards shown
11. PnL COMPUTED: Display trade price, true value, PnL, running total
12. FEEDBACK: Show "optimal quote would have been [FV−w at FV+w]" where w = optimal width
```

---

#### 6.1.7 Win Condition and Scoring

- **Win condition:** Chips > $500 (starting amount) after 5 rounds.
- **Grade scale:**
  - < $400: Poor (adverse selection dominated)
  - $400–$500: Break-even (too wide or slightly off FV)
  - $500–$600: Good (positive EV, reasonable width)
  - $600–$750: Excellent (tight, centered quotes)
  - > $750: Expert (optimal FV estimation + tight spread + good inventory management)
- **Bonus tracking:** Display per-round: "FV accuracy" (|mid_quote − true_FV| shown after reveal), "spread efficiency" (your spread vs. minimum viable spread).

---

#### 6.1.8 Ladder Terms to Teach In-Game (Tutorial Module)

Five minimum terms the game should explain interactively:

| Term | Interactive Teaching Mechanic |
|---|---|
| **Lift the offer** | Highlight: "Bot LIFTED your offer at $51 — it bought from you because true value was above your ask." |
| **Hit the bid** | Highlight: "Bot HIT your bid at $49 — it sold to you because true value was below your bid." |
| **Spread** | After each round, display: "Your spread was [ask−bid]. A tighter spread = more efficient market, but more risk." |
| **Mid / Fair value** | Show: "Mid = (bid+ask)/2. True FV = X. Your mid was Y. Error = Z." |
| **Adverse selection** | Explain when bot trades: "The bot only trades when it has an edge on you. This is adverse selection — sophisticated counterparties exploit your mispricing." |
| **Inventory skew** | After 2+ trades in same direction: "You are net long 2 units. Consider lowering your bid and ask to encourage sellers." |
| **Queue / Working order** | In DOM teaching mode: "Your bid is 'working' at price 49. It will fill only if a seller hits your level." |

---

#### 6.1.9 Difficulty Levels

| Level | Description |
|---|---|
| **Beginner** | 1 die only, true value revealed before bot decision, bot threshold = 1.5 |
| **Intermediate** | 2 dice, step reveal (1 die first), bot threshold = 0.5 |
| **Advanced** | 2–3 dice or 3-card draw, no pre-reveal, bot threshold = 0.3, bot noise trades reduced |
| **Expert** | Card draw with Bayesian updating required, bot always optimal, 10-round session, carry position across rounds |

---

## Appendix: Key Formulas Quick Reference

```
E[X] = Σ p_i × x_i                          // Expected value (discrete)
E[N dice] = N × 3.5                          // N fair d6
Var(1 die) = 35/12 ≈ 2.917                   // Variance of one d6
SD(1 die) ≈ 1.708
Var(N dice) = N × 35/12                      // Independence → sum variances
SD(N dice) = sqrt(N) × 1.708

bid = FV − half_spread − α × inventory       // Skewed bid
ask = FV + half_spread − α × inventory       // Skewed ask

PnL_trade = (trade_price − true_FV) × direction
Realized_spread = 2 × |mid_{t+1} − trade_price_t| / mid_t

FV_card_updated = sum_seen + n_remaining × (340 − sum_seen)/(52 − n_seen)
```

---

## Sources Index

See `05_sources.json` for full citations. Primary sources used:

1. Wikipedia — Expected Value (definition, properties, examples)
2. Wikipedia — Variance (die example, formula)
3. Wikipedia — Market Maker (mechanics, Glosten-Milgrom, spread decomposition)
4. Wikipedia — Bid-Ask Spread (spread types, realized spread, liquidity)
5. Wikipedia — Market Depth / Depth of Market (DOM, tick size, depth factors)
6. Wikipedia — Order Book (limit order book, matching, priority)
7. Wikipedia — Adverse Selection (definition, Akerlof, information asymmetry)
8. Wikipedia — Dark Pool (iceberg orders section)
9. Wikipedia — Scalping (trading) (scalping definition)
10. figgie.com/how-to-play.html (Figgie rules, deck composition, goal suit, round structure, payout)
11. figgie.com/faqs.html (Figgie support, bots, account mechanics)
12. Wikipedia — Market Microstructure (price discovery, transaction costs)
