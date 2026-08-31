# Spread Correlations, Statistical Arbitrage & Curve Strategies
## Deep Research Report — Bucket 02 Quantitative

**Date:** 2026-06-01
**Scope:** Crude oil (WTI/CL) and energy futures calendar/inter-commodity spreads
**Data anchor:** `D:\Lock In\databento data by claude\cl_spreads.db` (18.3M rows, 2018–2026)

---

## 1. Correlation Structure of Calendar Spreads & PCA of the Futures Curve

### 1.1 Why Adjacent-Month Spreads Are Highly Correlated

A futures strip (F1, F2, F3, ..., Fn) for a storable commodity like crude oil is governed by the cost-of-carry relationship:

```
F(t,T2) = F(t,T1) · exp[(r + u - y) · (T2 - T1)]
```

where:
- `r` = risk-free rate
- `u` = storage cost (per unit time)
- `y` = convenience yield

The calendar spread `S(t, T1, T2) = F(t,T2) - F(t,T1)` is therefore driven by the same macro drivers — storage economics, convenience yield, supply/demand — across all nearby tenors. Because F1 and F2 share almost identical fundamental drivers (same supply/demand regime, same storage economics), their spread `F2−F1` is highly correlated with `F3−F2`. This is not circular: it follows from the no-arbitrage constraint that adjacent spreads co-move when the convenience yield curve shifts in parallel.

**Empirical regularity:** Adjacent monthly calendar spreads (e.g., CLM−CLN, CLN−CLQ) typically exhibit pairwise correlations of 0.85–0.97 in normal markets. [Source: industry-standard observation, widely cited in CME Group publications; [UNVERIFIED] specific numeric range requires empirical verification against `cl_spreads.db`.]

**Correlation decay with tenor distance:** As the tenor gap increases (e.g., CL front month vs. CL +12 month), the correlation between the two spreads drops substantially because longer-dated spreads are more influenced by long-run structural factors (OPEC policy, global demand growth) while front spreads react to immediate supply/storage dynamics. The decay is approximately exponential in tenor distance. [UNVERIFIED — verify against local data.]

### 1.2 PCA of the Futures Curve: The Classic 3-Factor Model

Principal Component Analysis (PCA) decomposes the covariance matrix of curve changes into orthogonal eigenvectors. For interest rate and commodity curves, the first three PCs explain 90–99% of variance [standard result in term-structure literature; e.g., Litterman & Scheinkman (1991) for rates; analogous results hold for commodity curves].

**PC1 — Level ("parallel shift"):**  
All tenors move together with the same sign. Loadings are approximately equal across all maturities. This captures the "price of oil" factor — macro news, OPEC cuts, demand shocks. Typically explains 60–80% of variance.

**PC2 — Slope ("tilt"):**  
Short-dated maturities and long-dated maturities move in opposite directions. Loadings are positive for front months and negative (or near-zero) for back months (or vice versa). This captures the contango/backwardation regime — whether the curve is flattening or steepening. Typically explains 10–20% of variance.

**PC3 — Curvature ("butterfly" / "hump"):**  
Middle tenors move opposite to both ends. Loadings are negative at front and back, positive in the middle (or vice versa). This captures belly reshaping — curve "humping." Typically explains 3–10% of variance.

**Mathematical formulation:**  
Let ΔF = [ΔF(T1), ΔF(T2), ..., ΔF(Tn)] be the vector of curve changes. PCA produces:

```
Σ = V · Λ · V^T
```

where Σ is the covariance matrix of ΔF, Λ = diag(λ1, λ2, ..., λn) are eigenvalues (λ1 ≥ λ2 ≥ ...), and V = [v1, v2, ..., vn] are eigenvectors (principal components).

The k-th factor exposure of a spread position is: `βk = position_vector · vk`

**How butterflies isolate PC3 (curvature):**  
A butterfly (fly) position is: long 1 unit of T1, short 2 units of T_mid, long 1 unit of T3 (equal time spacing). This position is approximately:
- Net zero on PC1 (level): `1 - 2 + 1 = 0`, so no parallel shift exposure
- Near zero on PC2 (slope): symmetric design cancels tilt
- Long or short PC3 (curvature): the asymmetric response of the belly is the residual

This is why CL butterflies (e.g., CLZ−2·CLH+CLM) are "pure curvature bets" — they express a view on how the middle of the curve moves relative to both ends, with minimal directional or slope exposure.

**Applied to CL:** For WTI crude, PCA should be run on ΔF(T1)...ΔF(Tn) using the local `cl_spreads.db` dataset. The procedure:
1. Construct the correlation/covariance matrix of daily changes across tenors
2. Eigendecompose to get PC loadings
3. The spread M−N sits primarily on PC2; the fly M−2·U+Z sits primarily on PC3

Sources: Litterman & Scheinkman (1991), Journal of Fixed Income [rates but directly analogous]; CME Group market education materials; standard quant finance curriculum.

---

## 2. Statistical Arbitrage on Spreads: Cointegration & Ornstein-Uhlenbeck

### 2.1 The Core Framework: Pairs/Cointegration

**Definition:** Two time series X_t and Y_t are cointegrated (of order CI(1,1)) if:
- Each is individually I(1) (unit root, i.e., non-stationary)
- But some linear combination Z_t = X_t − β·Y_t is I(0) (stationary)

For commodity futures, adjacent contract months (e.g., CLM6 and CLN6) are generally cointegrated — both are I(1) processes drifting with the oil price, but their spread has a stable mean governed by storage economics. [Source: Wikipedia — Cointegration; standard time-series econometrics]

**Why this matters for trading:** If the spread Z_t = X_t − β·Y_t is stationary, it has a finite variance and reverts to its mean. Extreme deviations represent trading opportunities.

### 2.2 Engle-Granger Two-Step Test (1987)

**Step 1 — Estimate cointegrating vector:**
```
y_t = α + β·x_t + u_t    (OLS regression)
```

**Step 2 — Test residuals for stationarity:**
Apply ADF (Augmented Dickey-Fuller) test to û_t:
```
Δû_t = δ·û_{t-1} + Σ γ_j·Δû_{t-j} + ε_t
```
Null hypothesis: δ = 0 (unit root, no cointegration). Reject null → cointegrated.

**Critical values** differ from standard ADF because residuals are estimated, not observed. MacKinnon (1991) tables apply. [Source: Wikipedia — Cointegration]

**Limitation:** Engle-Granger is limited to exactly one cointegrating vector. For multi-spread systems (e.g., a term-structure vector), use Johansen.

### 2.3 Johansen Test (1988, 1991)

Tests for r cointegrating vectors in a k-variable VAR system. Two test statistics:

**Trace statistic:**
```
λ_trace(r) = -T · Σ_{i=r+1}^{k} ln(1 - λ̂_i)
```
Null: at most r cointegrating vectors.

**Maximum eigenvalue statistic:**
```
λ_max(r, r+1) = -T · ln(1 - λ̂_{r+1})
```
Null: exactly r cointegrating vectors vs. alternative of r+1.

For a 3-contract spread (CL M, N, Q), Johansen can find up to 2 cointegrating vectors, giving richer structure than Engle-Granger.

[Source: Wikipedia — Cointegration; Johansen, S. (1991), "Estimation and Hypothesis Testing of Cointegration Vectors in Gaussian Vector Autoregressive Models," Econometrica, 59(6), 1551–1580.]

### 2.4 Ornstein-Uhlenbeck Mean Reversion Model

Once cointegration is established, the spread dynamics are modeled as an OU process — the continuous-time analogue of an AR(1) and the only stationary Gaussian Markov process.

**SDE (Stochastic Differential Equation):**
```
dX_t = θ(μ - X_t)dt + σ dW_t
```

where:
- `X_t` = spread value at time t
- `θ > 0` = mean-reversion speed (rate parameter)
- `μ` = long-run mean of the spread
- `σ > 0` = diffusion (volatility)
- `W_t` = standard Wiener process (Brownian motion)

**Key properties:**
- Stationary distribution: N(μ, σ²/2θ)
- Conditional mean: E[X_t | X_0] = X_0·e^{-θt} + μ·(1 - e^{-θt})
- Conditional variance: Var[X_t | X_0] = (σ²/2θ)(1 - e^{-2θt})

[Source: Wikipedia — Ornstein-Uhlenbeck process]

### 2.5 Half-Life Formula

The half-life is the expected time for the spread to revert halfway from its current value to the mean:

```
t_{1/2} = ln(2) / θ ≈ 0.693 / θ
```

**Interpretation for trading:**
- Half-life < 1 day: very fast mean-reversion, high-frequency regime
- Half-life 1–5 days: intraday-to-swing, good for active trading
- Half-life 5–20 days: swing trading
- Half-life > 30 days: too slow for active strategies

**Estimation:** Fit an AR(1) to the spread series:
```
X_{t+1} = α + ρ·X_t + ε_{t+1}
```
Then: `θ = -ln(ρ)` per unit time, and `t_{1/2} = ln(2)/θ`.

### 2.6 Z-Score Entry/Exit Bands

The trading signal is the normalized deviation from the mean:

```
z_t = (X_t - μ_t) / σ_t
```

where μ_t and σ_t are rolling estimates over a lookback window (e.g., 20–60 bars).

**Standard band logic:**
- Enter long spread when z_t < -2.0 (spread below mean by 2σ)
- Enter short spread when z_t > +2.0 (spread above mean by 2σ)
- Exit (take profit) when |z_t| < 0.5 (spread near mean)
- Stop loss when |z_t| > 3.5–4.0 (regime change signal)

**Calibration notes:**
- Wider bands (±2.5σ) → fewer trades, higher win rate, lower frequency
- Tighter bands (±1.5σ) → more trades, lower win rate, more mean-reversion bets
- The optimal bands depend on half-life, transaction costs, and drawdown tolerance
- Rolling window should be ~5–10 half-lives to capture stable mean [UNVERIFIED — empirical calibration needed]

[Source: QuantInsti pairs trading basics; Avellaneda & Lee (2008), "Statistical Arbitrage in the U.S. Equities Market," Mathematical Finance — cited in arXiv:2512.02037]

### 2.7 Kalman Filter Dynamic Hedge Ratio

Static OLS hedge ratio β (from Engle-Granger Step 1) assumes a fixed relationship. In practice, the hedge ratio drifts over time due to seasonality, changing supply/demand regimes, and curve reshaping.

**Kalman state-space model:**
```
Observation: y_t = β_t · x_t + e_t        (spread measurement)
State:        β_t = β_{t-1} + η_t          (random walk prior on hedge ratio)
```

where e_t ~ N(0, R) and η_t ~ N(0, Q). The Kalman filter produces the optimal MMSE (minimum mean-square error) estimate β̂_t given all observations up to time t.

**Advantages over static OLS:**
1. Automatically tracks regime changes (e.g., CL curve switches from deep contango to backwardation)
2. Reduces stale-hedge-ratio risk during term structure reshaping
3. Provides real-time update — suitable for live trading

**Parameter tuning:** The ratio Q/R controls how fast the hedge ratio tracks. High Q/R → fast tracking (more responsive, more noise). Low Q/R → slow tracking (smoother, lagged).

[Source: Wikipedia — Kalman filter; Quantpedia strategy literature; standard econometrics]

---

## 3. Inter-Commodity Spreads

### 3.1 Crack Spread: Refinery Margin Proxy

The **crack spread** is the difference between the price of crude oil and its refined petroleum products (gasoline, heating oil). It proxies the gross refining margin.

**Single product (1:1) crack spread:**
```
Crack Spread (1:1 Gasoline) = RBOB Gasoline Price ($/gal × 42) − WTI Crude Price ($/bbl)
```
RBOB and Heating Oil are quoted in $/gallon; multiply by 42 to convert to $/barrel.

**3:2:1 crack spread (the market standard):**
```
3:2:1 Crack = (2 × RBOB + 1 × HO − 3 × CL) / 3   [all in $/bbl]
```
Interpretation: 3 barrels of crude → 2 barrels of gasoline (RBOB) + 1 barrel of distillate (HO). This ratio approximates real-world refinery output.
- **Buy crack spread:** Buy 3 CL, Sell 2 RBOB, Sell 1 HO. Profits if refined product prices rise relative to crude.
- **Sell crack spread:** Sell 3 CL, Buy 2 RBOB, Buy 1 HO. Profits if crude rises relative to products (or products weaken).

**5:3:2 crack spread:**
```
5:3:2 Crack = (3 × RBOB + 2 × HO − 5 × CL) / 5   [all in $/bbl]
```
Used by refineries with lower gasoline yield relative to distillate.

**CME Group crack spread contracts:** NYMEX launched the crack spread contract in 1994. The exchange treats multi-leg crack spread purchases/sales as a single trade for margin purposes, dramatically reducing capital requirements. [Source: Wikipedia — Crack spread; CFI — Crack Spread definition]

**Factors driving crack spread:**
1. **Seasonality:** Gasoline demand peaks summer (US driving season, Apr–Sep), heating oil peaks winter. The crack spread widens into peak demand seasons.
2. **Refinery utilization rates:** High utilization → more product output → product prices soften → spread tightens.
3. **Geopolitical risk:** Supply disruptions raise crude more than products initially → spread narrows. Sustained disruptions can eventually tighten refined supply → spread widens.
4. **Crude quality:** Light sweet crude → more gasoline. Heavy sour crude → more residual. Quality shifts affect crack spreads.
5. **Regulatory/environmental events:** Gasoline spec changes (e.g., RVP rules), refinery downtime from storms.

**Who arbs them:** Refiners use crack spreads to hedge gross margins (locking in refining margin by selling products forward and buying crude forward). Commodity trading advisors (CTAs) and hedge funds trade cracks as a fundamental relative value position. Market makers stand ready to provide liquidity. [Source: CFI; Wikipedia — Crack spread]

### 3.2 WTI-Brent Spread (Location Spread)

The **WTI-Brent spread** (also called the "arb") is the price differential between:
- WTI (West Texas Intermediate): delivered at Cushing, Oklahoma — the US benchmark
- Brent: North Sea blend — the global benchmark

```
WTI-Brent Spread = WTI Price − Brent Price
```

**Normal state:** WTI historically traded at a premium to Brent due to its higher quality (lighter, sweeter). Post-2011, the relationship inverted dramatically as the US shale boom flooded Cushing with domestic supply while export infrastructure was constrained (US export ban until 2015).

**Current state (post-2015):** After the US crude export ban was lifted, the WTI-Brent spread has tightened and fluctuated around ±$3–5/bbl depending on:
1. **US export capacity** (Gulf Coast infrastructure, tanker availability)
2. **Cushing storage levels** (high storage → WTI discount)
3. **Gulf of Mexico vs. North Sea production**
4. **Relative domestic demand** (US refinery runs vs. European demand)

**Who arbs it:** Major trading houses (Trafigura, Vitol, Glencore) continuously monitor and trade the arb — when WTI is cheap enough relative to Brent (adjusted for shipping cost ~$1.50–3/bbl), they buy WTI, load tankers at Gulf Coast, and sell into European or Asian markets. This arbitrage is continuous and keeps the spread within shipping cost bounds when infrastructure allows.

**Shipping cost as the soft peg:** The spread should not persistently exceed ~$3–5/bbl (round-trip freight + insurance + time value) or the cash market arb dominates. [Source: CME Group WTI/Brent market materials; industry knowledge]

**Trading the WTI-Brent spread:** CME lists the WTI-Brent crude spread directly as a inter-commodity product, allowing single-leg margin. [Source: CME Group Brent Crude page — "Trade the spread between these two crudes at NYMEX for increased efficiency."]

### 3.3 Other Energy Location/Quality Spreads

**WTI Midland vs. WTI Cushing:** Price of Permian Basin crude at Midland, TX vs. Cushing hub. Driven by pipeline capacity from Permian to the Gulf Coast and Cushing. CME lists this as a TAS-based spread product.

**LLS (Louisiana Light Sweet) vs. WTI:** Light sweet crude delivered at St. James, LA vs. Cushing. Driven by Gulf Coast refinery demand and waterborne import competition.

---

## 4. Curve Trades: Expressing Views on Curve Reshaping

### 4.1 Calendar Spread Basics (Horizontal Spread)

A calendar spread buys one contract month and sells another of the same commodity:
```
Calendar Spread (Bull) = Long F(T_near) − Short F(T_far)   [bullish spread]
Calendar Spread (Bear) = Short F(T_near) + Long F(T_far)   [bearish spread]
```

**Contango:** F(T_far) > F(T_near). Calendar spread is negative. Traders short the spread if they expect contango to steepen (more storage demand), long the spread if they expect it to flatten.

**Backwardation:** F(T_far) < F(T_near). Calendar spread is positive. Traders long the spread if they expect backwardation to steepen (supply squeeze tightening front months).

**Arbitrage mechanism (contango):** If F(T2) > F(T1) + cost_of_carry, a cash-and-carry arb exists: buy the commodity spot, store it, sell the forward. Competition among storage operators and traders forces convergence. [Source: Wikipedia — Contango]

**Interest rates and calendar spreads:** Lower interest rates → lower cost of carry → contango steepness falls → buy the near/sell the far calendar spread ("buy the spread" in a contango narrowing). [Source: Wikipedia — Contango]

### 4.2 Butterfly (Fly) Spread

A **futures butterfly** is constructed as:
```
Fly = Long 1 F(T1) − Short 2 F(T_mid) + Long 1 F(T3)
```
where T1 < T_mid < T3 (equal spacing preferred: T_mid - T1 = T3 - T_mid).

**What it expresses:** The fly bets on whether the middle of the curve will be above or below the average of the two outer contracts. If the curve is "humped" upward in the middle:
- Short fly profits (the belly is too high relative to wings)
If the curve is "dished" downward in the middle:
- Long fly profits (the belly is too low relative to wings)

**Key advantage:** The butterfly has near-zero PC1 (level) exposure. It is a "pure" trade on curve curvature (PC3), isolated from directional price moves. This makes it particularly useful for:
- Expressing views on relative demand between tenor sectors
- Seasonal supply/demand patterns that distort specific months
- Roll dynamics (EIA storage reports affect nearby months differentially)

**Example for CL:**
```
CL Butterfly: Long CLZ − Short 2·CLG + Long CLM
```
This bets on whether December crude is fairly priced relative to February and June.

### 4.3 Condor Spread

A **condor** uses four consecutive expiration months:
```
Condor = Long 1 F(T1) − Short 1 F(T2) − Short 1 F(T3) + Long 1 F(T4)
```

This is essentially a "butterfly on spreads" — it expresses a view on whether the spread slope changes between the near sector (T1−T2) and the far sector (T3−T4). Very low directional exposure; sensitive to mid-curve reshaping.

### 4.4 "Fly of Flies" (Double Butterfly)

A **fly of flies** combines two butterflies:
```
Fly-of-Fly = [Long F(T1) − 2·F(T2) + F(T3)] − [Long F(T2) − 2·F(T3) + F(T4)]
           = Long F(T1) − 3·F(T2) + 3·F(T3) − F(T4)
```

This is the third difference of the curve — it bets on how the curvature itself changes across the term structure. Used by sophisticated desks to express very precise views about specific kink points in the curve (e.g., a roll distortion at a specific delivery month due to pipeline constraints or refinery turnaround).

### 4.5 Expressing Contango/Backwardation Views with Limited Directional Risk

The cleanest way to express a regime view (contango deepening vs. backwardation strengthening) with minimal outright exposure:

**Strategy 1 — Calendar spread pair:** 
Buy the CLM-CLZ calendar spread + Sell the CLZ-CLM6 calendar spread = effectively a butterfly. Net directional exposure ≈ 0.

**Strategy 2 — Ratio spread:**
Buy 2 × CLM − 3 × CLN + CLQ. Calibrated to have zero net notional (approximately). Pure bet on the shape of the front end of the curve.

**Benefit:** SPAN margining applies inter-month credits. A CL 1-month calendar spread carries approximately 85–95% less margin than two outright CL contracts (the offsets recognize the correlated risk). [Source: CME SPAN documentation; industry standard; [UNVERIFIED] exact current credit percentages — verify at cmegroup.com/clearing/span]

---

## 5. Risk & Gotchas

### 5.1 Correlation Breakdown in Stress Events

**April 2020 — Negative WTI:** On April 20, 2020, front-month WTI (CLK20) settled at **−$37.63/bbl** — the first negative price in futures history. The mechanism was a physical delivery squeeze: COVID-19 demand collapse → Cushing storage filled to capacity → holders of the expiring front contract could not take physical delivery → they sold at any price.

**Impact on calendar spreads:** The CL calendar spread between CLK20 and CLM20 swung from roughly −$5 (normal contango) to −$55 (extreme super-contango) in days. Any stat-arb model calibrated on normal periods had no signal — this was a physical market dislocation, not a mean-reverting deviation.

**Lesson:** Calendar spread stat-arb requires:
1. Storage capacity monitoring (EIA weekly storage data)
2. Hard stops when spreads move beyond 3–4× historical sigma
3. Avoidance of front-month positions near first notice day / last trade day
4. Regime filter: classify whether spread is in "normal" (IC-1 to IC+2 sigma) or "stress" state

**General correlation breakdown:** In any stress event (supply shock, financial crisis), correlations among commodity spreads can spike (all spreads widen simultaneously) or collapse (idiosyncratic factors overwhelm the common curve factor). The 2020 event also caused the CME to switch options pricing from Black-Scholes to the Bachelier model for crude oil options, given the possibility of negative prices. [Source: Reddit r/FuturesTrading thread on April 2020 negative oil; CME Group clearing advisory]

### 5.2 Liquidity in Back Months

Front-month CL is extremely liquid: ~400,000+ contracts/day ADV, bid-ask spread ~$0.01/bbl. [UNVERIFIED — verify at cmegroup.com]

Back months beyond 12 months have dramatically lower liquidity. For CL contracts 12–24 months out:
- ADV can be < 1,000 contracts/day
- Bid-ask spreads widen to $0.05–$0.25/bbl
- Limit orders may not fill at mid; market impact significant

**Practical consequence for calendar spread stat-arb:**
- Stick to front 1–6 months for adequate liquidity
- Check open interest before sizing — avoid months with OI < 10,000 (rule of thumb; [UNVERIFIED])
- Use limit orders on both legs simultaneously (contingent orders or exchange-native spread orders)
- Exchange-listed calendar spread contracts (CL adjacent-month spreads) have their own order book and are often more liquid than the equivalent leg-by-leg execution

### 5.3 SPAN Inter-Month Margin Credits

CME uses **SPAN (Standard Portfolio Analysis of Risk)** for futures margin. SPAN calculates margin as the maximum loss across 16 risk scenarios, and applies **inter-commodity** and **inter-month credits** when positions offset each other's risk.

**Calendar spread credits:**
- Two CL contracts in adjacent months (e.g., long CLM + short CLN) qualify for spread credit
- The net margin is a fraction of the outright initial margin (~5–15% of full outright margin for a 1-month spread, increasing for longer spreads)
- This is the capital efficiency advantage of spread trading vs. outright positions

**Concrete example (indicative, [UNVERIFIED] — verify at CME Group margin schedule):**
- CL outright initial margin: ~$7,000/contract (varies with volatility)
- CL 1-month calendar spread margin: ~$500–$800/spread (≈7–11% of outright)
- This allows ~10× more spread positions vs. outright for same capital deployed

**Butterfly margin:** Three-legged fly gets additional credit over a 1-month spread. Exact credits published in SPAN parameter files (available from CME Group). [Source: SPAN methodology; Reddit r/FuturesTrading SPAN discussion]

**Crack spread margin:** CME treats 3:2:1 crack spread as a single trade for margin. The margin is far less than the sum of the three individual contract margins. [Source: Wikipedia — Crack spread: "NYMEX treats crack spread purchases or sales of multiple futures as a single trade for purposes of margin requirements."]

### 5.4 Model Risk and Regime Sensitivity

1. **Non-stationarity periods:** Cointegration tests have low power in finite samples. A spread that "passed" the ADF test historically may not truly be stationary — especially in commodity markets where supply/demand regimes shift (e.g., US shale revolution 2012–2016 changed CL term structure dynamics fundamentally).

2. **Overfitting lookback windows:** Rolling z-score windows that are "optimal" in-sample may catastrophically underperform out-of-sample during regime changes.

3. **Half-life instability:** The OU θ parameter is not stable over time. In deep contango (storage-constrained markets), mean-reversion is faster (physical arbitrageurs active). In drifting markets, half-life can lengthen substantially.

4. **Transaction costs:** For calendar spreads with typical 1 tick bid-ask ($0.01/bbl = $10/contract), round-trip cost is $20–$40/spread (including exchange fees ~$1–2/side). For high-frequency spread stat-arb with 0.5σ entries, this can consume most of the edge.

5. **News and EIA:** EIA Natural Gas Storage (Thursday) and Petroleum Status Report (Wednesday) cause sharp, non-mean-reverting moves in energy spreads. Any stat-arb system must pause or filter around these releases.

---

## 6. Actionable Strategy Sketches

### 6.1 CL Front Calendar Spread OU Strategy

**Universe:** CL M1-M2 (front month vs. second month spread), M2-M3
**Signal:** Z-score of the spread vs. 20-day rolling mean/std
**Entry:** z < -1.8 → long spread; z > +1.8 → short spread
**Exit:** |z| < 0.3 (reversion to mean)
**Stop:** |z| > 3.5 (regime change)
**Half-life target:** < 5 days (verify against `cl_spreads.db`)
**Risk:** 1 spread contract risk ≈ SPAN spread margin (~$500–800)

**Execution note:** Use CME calendar spread order book (symbol CL M-N), not leg-by-leg, to minimize slippage and execution risk.

### 6.2 CL Butterfly Curvature Strategy

**Universe:** CLZ-2·CLG+CLM (or rolling quarterly fly)
**Signal:** Z-score of fly value vs. 30-day rolling stats
**Entry:** ±1.5σ (butterfly is tight-range due to triple offsetting)
**Hypothesis:** Curvature of CL curve mean-reverts faster than outright spreads because the PC3 factor is driven by transient seasonal/storage distortions
**Verify:** Run OU fit on `cl_spreads.db` butterfly series; compute half-life; compare to calendar spread half-life
**Risk:** SPAN butterfly margin ≈ $800–$1,500 (lower than two separate spreads) [UNVERIFIED]

### 6.3 PCA-Based Stat Arb (Multi-Spread)

**Method:** Following Avellaneda & Lee (2008) adapted to CL curve:
1. Build PCA of daily ΔF across 12 tenors
2. Express each calendar spread as a linear combination of PC factors
3. Regress spread on PC1, PC2, PC3; compute residual s_t
4. Fit OU to residual s_t
5. Trade z-score of s_t
**Advantage:** Residual is by construction orthogonal to level, slope, curvature factors — purer idiosyncratic bet
**Reference:** arXiv:2512.02037 (Adamczyk & Dabrowski, 2025) — adapts Avellaneda & Lee PCA/OU framework; Sharpe ~2.63 in 2017–2019, degrades in stress (2020 COVID)

### 6.4 WTI-Brent Arb

**Signal:** WTI-Brent spread vs. rolling 30-day mean; enter when spread deviates > 2σ
**Fundamental anchor:** Spread constrained by shipping cost (~$1.5–3/bbl). Deviation beyond this signals temporary dislocation.
**Caution:** Requires watching US export capacity, Cushing storage, and WTI price level — fundamentally driven, not purely statistical
**Sizing:** Small; this spread can trend for weeks before reverting (shale glut 2012–2015)

---

## 7. Sources List

| # | Source | URL | Reliability |
|---|--------|-----|-------------|
| 1 | Wikipedia — Cointegration | https://en.wikipedia.org/wiki/Cointegration | High (well-cited, references Engle-Granger 1987, Johansen 1991) |
| 2 | Wikipedia — Ornstein-Uhlenbeck Process | https://en.wikipedia.org/wiki/Ornstein%E2%80%93Uhlenbeck_process | High (mathematical definitions, MLE formulas) |
| 3 | Wikipedia — Crack Spread | https://en.wikipedia.org/wiki/Crack_spread | High (includes CME 3:2:1 contract history, 1994 launch) |
| 4 | Wikipedia — Calendar Spread | https://en.wikipedia.org/wiki/Calendar_spread | Medium (mechanics confirmed) |
| 5 | Wikipedia — Statistical Arbitrage | https://en.wikipedia.org/wiki/Statistical_arbitrage | High (Morgan Stanley origins, OU framework) |
| 6 | Wikipedia — Contango / Backwardation | https://en.wikipedia.org/wiki/Contango | High (cost-of-carry, Keynes/Hicks theory, ETF roll) |
| 7 | Wikipedia — Pairs Trade | https://en.wikipedia.org/wiki/Pairs_trade | High (Bamberger/Tartaglia/Morgan Stanley history) |
| 8 | Wikipedia — Kalman Filter | https://en.wikipedia.org/wiki/Kalman_filter | High (state-space formulation for dynamic hedge ratios) |
| 9 | CFI — Crack Spread | https://corporatefinanceinstitute.com/resources/derivatives/crack-spread/ | High (3:2:1 and 5:3:2 formulas, seasonal factors) |
| 10 | QuantInsti — Pairs Trading Basics | https://blog.quantinsti.com/pairs-trading-basics/ | Medium-High (z-score formulas, EG cointegration steps) |
| 11 | CME Group — WTI CL Contract Specs | https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.contractSpecs.html | High (authoritative on contract specifications) |
| 12 | CME Group — Brent Crude | https://www.cmegroup.com/markets/energy/crude-oil/brent-crude-oil.html | High (WTI-Brent spread product confirmation) |
| 13 | arXiv:2512.02037 — Adamczyk & Dabrowski (2025) | https://arxiv.org/abs/2512.02037 | High (peer-reviewed; PCA+OU stat arb framework, Sharpe ratios) |
| 14 | Wikipedia — PCA | https://en.wikipedia.org/wiki/Principal_component_analysis | High (eigendecomposition formulas) |
| 15 | Reddit r/FuturesTrading — April 2020 negative oil | Indexed via search | Medium (practical insights on negative price event, Bachelier model switch) |
| 16 | Reddit r/FuturesTrading — SPAN margin | Indexed via search | Medium (SPAN capital efficiency, 30-50% margin reduction vs equity options) |
| 17 | Engle, R.F. & Granger, C.W.J. (1987) | "Co-integration and Error Correction," Econometrica, 55(2), 251–276 | Primary academic source |
| 18 | Johansen, S. (1991) | "Estimation and Hypothesis Testing of Cointegration Vectors," Econometrica, 59(6), 1551–1580 | Primary academic source |
| 19 | Avellaneda, M. & Lee, J.H. (2008) | "Statistical Arbitrage in the U.S. Equities Market," Mathematical Finance | Foundational framework paper |
| 20 | Litterman, R. & Scheinkman, J. (1991) | "Common Factors Affecting Bond Returns," Journal of Fixed Income | Source for 3-factor PCA model (level/slope/curvature) |

---

## 8. Open Questions / [UNVERIFIED] Items

1. **[UNVERIFIED]** Adjacent CL calendar spread pairwise correlation 0.85–0.97: needs empirical verification against `cl_spreads.db`.
2. **[UNVERIFIED]** Half-life of CL M1-M2 spread: compute against `cl_spreads.db` via OU fit.
3. **[UNVERIFIED]** SPAN spread margin exact current values: verify at CME Group margin schedule / SPAN parameter files.
4. **[UNVERIFIED]** CL back-month liquidity thresholds (ADV by tenor): verify against CME volume data or Databento data.
5. **[UNVERIFIED]** Optimal z-score bands for CL calendar spread: needs backtesting against `cl_spreads.db`.
6. **[UNVERIFIED]** PCA variance decomposition for CL (PC1/PC2/PC3 %): compute against local data — expected ~70%/15%/7% but varies by market regime.
7. **[UNVERIFIED]** WTI-Brent shipping cost $1.5–$3/bbl: needs current verification (tanker rates fluctuate).

---

*Research compiled: 2026-06-01*
*Sources: 20 sources (Wikipedia, CME Group, CFI, arXiv, QuantInsti, Reddit)*
*Next step: Empirical validation section — run OU fits and PCA against `cl_spreads.db`*
