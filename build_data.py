"""
Spreads Lab — data extraction from spreads.db -> spreads_data.json
RAM-safe: all aggregation in SQL, only selected instruments pulled to memory.
Produces real numbers for the visualization (no toy data).
"""
import sqlite3, json, os, math
from collections import defaultdict

DB = r"D:\Lock In\databento data by claude\spreads.db"
OUT = r"D:\Lock In\spreads-lab\data\spreads_data.json"
os.makedirs(os.path.dirname(OUT), exist_ok=True)

MONTH = {'F':'Jan','G':'Feb','H':'Mar','J':'Apr','K':'May','M':'Jun',
         'N':'Jul','Q':'Aug','U':'Sep','V':'Oct','X':'Nov','Z':'Dec'}
MIDX = {'F':1,'G':2,'H':3,'J':4,'K':5,'M':6,'N':7,'Q':8,'U':9,'V':10,'X':11,'Z':12}

con = sqlite3.connect(DB); cur = con.cursor()

def human(fm, fy, bm, by):
    # e.g. Jun25-Jul25 ; short label Jun-Jul
    fl = f"{MONTH[fm]}{str(fy)[-2:]}"
    bl = f"{MONTH[bm]}{str(by)[-2:]}"
    return f"{fl}–{bl}", f"{MONTH[fm]}–{MONTH[bm]}"

# ---------- 1. UNIVERSE + per-instrument close stats ----------
print("building universe...")
meta = {}
for r in cur.execute("""SELECT instrument_id, raw_symbol, front_month, back_month,
        front_year_full, back_year_full, tenor_months, n_bars, total_volume,
        t0, t1, liquidity_rank FROM spreads"""):
    iid, sym, fm, bm, fy, by, ten, nb, vol, t0, t1, lr = r
    full, short = human(fm, fy, bm, by)
    meta[iid] = dict(id=iid, sym=sym, fm=fm, bm=bm, fy=fy, by=by, tenor=ten,
                     n_bars=nb, vol=vol, t0=t0[:10], t1=t1[:10], liq=lr,
                     name=full, short=short)

# close stats per instrument (single GROUP BY pass)
stats = {}
for r in cur.execute("""SELECT instrument_id, COUNT(*) n, AVG(close) a,
        MIN(close) mn, MAX(close) mx, AVG(close*close) a2 FROM ohlcv_1m
        GROUP BY instrument_id"""):
    iid, n, a, mn, mx, a2 = r
    var = max(0.0, (a2 or 0) - (a or 0)**2)
    stats[iid] = dict(avg=round(a,4), min=round(mn,4), max=round(mx,4),
                      std=round(math.sqrt(var),4))
# first/last close
for r in cur.execute("""SELECT instrument_id, close, ts_event FROM
        (SELECT instrument_id, close, ts_event,
          ROW_NUMBER() OVER (PARTITION BY instrument_id ORDER BY ts_event DESC) rn
         FROM ohlcv_1m) WHERE rn=1"""):
    stats.setdefault(r[0],{})['last']=round(r[1],4)
for iid in meta:
    meta[iid].update(stats.get(iid, {}))

universe = sorted(meta.values(), key=lambda d: -(d.get('vol') or 0))
print("universe rows:", len(universe))

# ---------- 2. TENOR STATS ----------
tenor_stats = defaultdict(lambda: dict(count=0, vol=0, avg_sum=0.0, n=0))
for d in universe:
    t = d['tenor']; ts = tenor_stats[t]
    ts['count'] += 1; ts['vol'] += d['vol'] or 0
    if d.get('avg') is not None:
        ts['avg_sum'] += d['avg']; ts['n'] += 1
tenor_out = []
for t in sorted(tenor_stats):
    ts = tenor_stats[t]
    tenor_out.append(dict(tenor=t, count=ts['count'], vol=ts['vol'],
                          mean_spread=round(ts['avg_sum']/ts['n'],3) if ts['n'] else None))

# ---------- helper: daily last-close series for a set of instruments ----------
def daily(iids):
    if not iids: return {}
    q = ("SELECT instrument_id, d, close FROM (SELECT instrument_id, "
         "substr(ts_event,1,10) d, close, ROW_NUMBER() OVER (PARTITION BY "
         "instrument_id, substr(ts_event,1,10) ORDER BY ts_event DESC) rn "
         f"FROM ohlcv_1m WHERE instrument_id IN ({','.join('?'*len(iids))})) "
         "WHERE rn=1 ORDER BY instrument_id, d")
    out = defaultdict(list)
    for iid, d, c in cur.execute(q, iids):
        out[iid].append((d, round(c,4)))
    return out

# ---------- 3. FLAGSHIP SERIES (most liquid per tenor + classic Dec-Dec) ----------
flagship_ids = []
for t in (1,3,6,12):
    cand = [d for d in universe if d['tenor']==t and (d['vol'] or 0)>0]
    if cand: flagship_ids.append(cand[0]['id'])
# classic Dec-Dec (Z-Z) 12-month, most liquid
zz = [d for d in universe if d['fm']=='Z' and d['bm']=='Z']
if zz: flagship_ids.append(zz[0]['id'])
flagship_ids = list(dict.fromkeys(flagship_ids))
fseries = daily(flagship_ids)
flagship = []
for iid in flagship_ids:
    m = meta[iid]; s = fseries.get(iid, [])
    flagship.append(dict(id=iid, sym=m['sym'], name=m['name'], short=m['short'],
                         tenor=m['tenor'], series=s))
print("flagship:", [meta[i]['sym'] for i in flagship_ids], "pts:", [len(fseries.get(i,[])) for i in flagship_ids])

# ---------- 4. FORWARD-CURVE RECONSTRUCTION (chain 1mo spreads on snapshot dates) ----------
# For a date D, take all 1-month spreads active, chain by front_month_idx -> relative curve
one_mo = [d for d in universe if d['tenor']==1]
snap_dates = ['2018-06-15','2019-06-14','2020-04-21','2020-11-16','2021-10-15',
              '2022-06-15','2023-06-15','2024-06-14','2025-09-15']
# get close on each snap date for all 1mo spreads (last close that day)
one_ids = [d['id'] for d in one_mo]
curve_raw = defaultdict(dict)  # date -> {front_month_idx: close}
if one_ids:
    placeholders = ','.join('?'*len(one_ids))
    dq = ('SELECT instrument_id, d, close FROM (SELECT instrument_id, '
          'substr(ts_event,1,10) d, close, ROW_NUMBER() OVER (PARTITION BY '
          'instrument_id, substr(ts_event,1,10) ORDER BY ts_event DESC) rn '
          f'FROM ohlcv_1m WHERE instrument_id IN ({placeholders}) '
          f"AND substr(ts_event,1,10) IN ({','.join('?'*len(snap_dates))})) WHERE rn=1")
    for iid, d, c in cur.execute(dq, one_ids+snap_dates):
        m = meta[iid]
        key = (m['fy'], MIDX[m['fm']])  # absolute month ordering
        curve_raw[d][key] = (m['short'], c)
curves = []
for d in snap_dates:
    pts = curve_raw.get(d, {})
    if len(pts) < 4: continue
    ordered = sorted(pts.keys())
    cum = 0.0; rel = []
    for k in ordered:
        label, c = pts[k]
        rel.append(dict(m=label.split('–')[0], spread=round(c,3), level=round(cum,3)))
        cum += c  # chaining 1mo spreads -> relative forward level (front high=backwardation)
    rel.append(dict(m=label.split('–')[1], spread=None, level=round(cum,3)))
    curves.append(dict(date=d, points=rel))
print("curves built:", [c['date'] for c in curves])

# ---------- 5. SEASONALITY (avg 1mo spread by front-month code) ----------
seasonality = []
sea = defaultdict(lambda: [0.0,0])
for d in one_mo:
    if d.get('avg') is not None:
        sea[d['fm']][0]+=d['avg']; sea[d['fm']][1]+=1
for code in ['F','G','H','J','K','M','N','Q','U','V','X','Z']:
    if sea[code][1]:
        seasonality.append(dict(month=MONTH[code], code=code,
            avg_spread=round(sea[code][0]/sea[code][1],4), n=sea[code][1]))

# ---------- 6. CORRELATION MATRIX (curated contemporaneous 2022 set) ----------
# pick liquid spreads active across 2022 (overlap heavy) across tenors
def active(d, lo, hi):
    return d['t0']<=lo and d['t1']>=hi
cset = [d for d in universe if active(d,'2022-01-15','2022-05-15') and (d['vol'] or 0)>50000]
cset = sorted(cset, key=lambda d:(d['tenor'], -d['vol']))[:12]
cids = [d['id'] for d in cset]
cser = daily(cids)
# align on common dates, compute log returns
series_map = {iid: dict(cser.get(iid, [])) for iid in cids}
def logret(d):
    items = sorted(d.items())
    out = {}
    for i in range(1,len(items)):
        (d0,c0),(d1,c1) = items[i-1], items[i]
        if c0 and c1 and c0*c1>0:
            out[d1] = math.log(c1/c0)
        elif c0 is not None and c1 is not None:
            out[d1] = c1-c0  # spreads can be near 0/neg -> use diff
    return out
rets = {iid: logret(series_map[iid]) for iid in cids}
def corr(a,b):
    common = sorted(set(a)&set(b))
    if len(common)<30: return None
    xs=[a[d] for d in common]; ys=[b[d] for d in common]
    n=len(xs); mx=sum(xs)/n; my=sum(ys)/n
    sxy=sum((xs[i]-mx)*(ys[i]-my) for i in range(n))
    sxx=sum((xs[i]-mx)**2 for i in range(n)); syy=sum((ys[i]-my)**2 for i in range(n))
    if sxx<=0 or syy<=0: return None
    return round(sxy/math.sqrt(sxx*syy),3)
corr_labels = [meta[i]['name']+f" · {meta[i]['tenor']}m" for i in cids]
corr_matrix = [[corr(rets[a],rets[b]) for b in cids] for a in cids]

# ---------- WRITE ----------
out = dict(
    meta=dict(source="databento spreads.db (CL calendar spreads)",
              n_spreads=len(universe), n_bars=15592532,
              month_map=MONTH, generated_note="real data, SQL-aggregated"),
    tenor_stats=tenor_out,
    universe=[{k:v for k,v in d.items()} for d in universe],
    flagship=flagship,
    curves=curves,
    seasonality=seasonality,
    correlation=dict(labels=corr_labels, matrix=corr_matrix,
                     note="daily log-returns, common dates >=30, 2022 contemporaneous set"),
)
with open(OUT,'w',encoding='utf-8') as f:
    json.dump(out, f, separators=(',',':'))
con.close()
print("WROTE", OUT, "size_KB:", round(os.path.getsize(OUT)/1024,1))
print("sections: universe=%d tenor=%d flagship=%d curves=%d seasonality=%d corr=%dx%d" % (
    len(universe), len(tenor_out), len(flagship), len(curves), len(seasonality),
    len(corr_labels), len(corr_labels)))
