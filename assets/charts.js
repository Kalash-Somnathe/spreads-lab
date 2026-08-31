/* SPREADS LAB — reusable chart renderers (vanilla SVG). All read window.SPREADS_DATA. */
(function(){
const D=window.SPREADS_DATA, $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=window.svgEl, getCol=window.getCol, fmt=window.fmt, fmtV=window.fmtV;
const MC=D.meta.month_map;
const codes=['F','G','H','J','K','M','N','Q','U','V','X','Z'];

/* ---------- NAME BUILDER ---------- */
window.initBuilder=function(){
  function fillSel(id,def){const s=$(id);if(!s)return;codes.forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=`${c} · ${MC[c]}`;if(c===def)o.selected=true;s.appendChild(o);});}
  fillSel('#bFront','Z');fillSel('#bBack','Z');
  const ys=$('#bYear');if(ys){for(let y=24;y<=27;y++){const o=document.createElement('option');o.value=y;o.textContent='20'+y;if(y===25)o.selected=true;ys.appendChild(o);}}
  function midx(c){return codes.indexOf(c);}
  function upd(){
    const f=$('#bFront').value,b=$('#bBack').value,y=+$('#bYear').value;let by=y,df=midx(f),db=midx(b);
    if(db<=df)by=y+1;
    $('#bSym').textContent=`CL${f}${y%10}–CL${b}${by%10}`;
    const ten=(by-y)*12+(db-df);
    $('#bName').textContent=`${MC[f]}${y} – ${MC[b]}${by}`;
    let nick='';if(f==='Z'&&b==='Z')nick='the classic "Dec–Dec" red spread';else if(ten===1)nick='1-month — the liquid core';else if(ten===6)nick='6-month structural';
    $('#bMeta').innerHTML=`<span class="chip">tenor ${ten} mo</span><span class="chip ${ten>=6?'c':'b'}">${ten>=6?'structural':'front'}</span><br>spread = price(${MC[f]}) − price(${MC[b]})<br>${nick?('<span class="gold">'+nick+'</span>'):''}`;
  }
  ['#bFront','#bBack','#bYear'].forEach(id=>{const e=$(id);if(e)e.addEventListener('change',upd);});upd();
};

/* ---------- FORWARD CURVE (slider) ---------- */
window.initCurve=function(){
  const curves=D.curves,cs=$('#curveSlider');if(!cs)return;cs.max=curves.length-1;
  function draw(i){
    const c=curves[i];$('#curveDate').textContent=c.date;const box=$('#curveChart');box.innerHTML='';
    const W=900,H=340,pad=46;const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,style:'width:100%;height:auto'},box);
    const lv=c.points.map(p=>p.level);const mn=Math.min(...lv),mx=Math.max(...lv);
    const xs=k=>pad+k*(W-2*pad)/(c.points.length-1);const ys=v=>H-pad-(v-mn)/((mx-mn)||1)*(H-2*pad);
    for(let g=0;g<=4;g++){const yy=pad+g*(H-2*pad)/4;el('line',{x1:pad,y1:yy,x2:W-pad,y2:yy,stroke:'#1c2723','stroke-width':1},svg);}
    const up=lv[lv.length-1]>lv[0];const col=up?getCol('--cont'):getCol('--back');
    const reg=$('#curveRegime');if(reg)reg.innerHTML=up?'<span class="teal">▲ CONTANGO — back richer</span>':'<span class="gold">▼ BACKWARDATION — front richer</span>';
    let d=`M ${xs(0)} ${ys(lv[0])}`;c.points.forEach((p,k)=>d+=` L ${xs(k)} ${ys(p.level)}`);
    const grad=el('linearGradient',{id:'cg',x1:0,y1:0,x2:0,y2:1},svg);
    el('stop',{offset:'0%','stop-color':col,'stop-opacity':.28},grad);el('stop',{offset:'100%','stop-color':col,'stop-opacity':0},grad);
    el('path',{d:d+` L ${xs(c.points.length-1)} ${H-pad} L ${xs(0)} ${H-pad} Z`,fill:'url(#cg)'},svg);
    el('path',{d,fill:'none',stroke:col,'stroke-width':2.5,'stroke-linejoin':'round'},svg);
    c.points.forEach((p,k)=>{el('circle',{cx:xs(k),cy:ys(p.level),r:3.5,fill:col},svg);
      const t=el('text',{x:xs(k),y:H-pad+18,fill:'#9aa39b','font-size':11,'text-anchor':'middle','font-family':'var(--mono)'},svg);t.textContent=p.m;});
    [mn,(mn+mx)/2,mx].forEach(v=>{const t=el('text',{x:6,y:ys(v)+3,fill:'#6d776f','font-size':10,'font-family':'var(--mono)'},svg);t.textContent=v.toFixed(1);});
  }
  cs.addEventListener('input',e=>draw(+e.target.value));
  // default to the 2020 crash snapshot if present
  let di=curves.findIndex(c=>c.date==='2020-04-21');if(di<0)di=0;cs.value=di;draw(di);
};

/* ---------- TENOR BARS ---------- */
window.initTenorBars=function(){const box=$('#tenorBars');if(!box)return;const mx=Math.max(...D.tenor_stats.map(t=>t.mean_spread));
  D.tenor_stats.forEach(t=>{const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:10px;margin:7px 0';
    row.innerHTML=`<span class="mono dim" style="width:42px;font-size:12px">${t.tenor}mo</span>
      <div style="flex:1;height:18px;background:#0c100e;border-radius:4px;overflow:hidden"><div style="height:100%;width:${t.mean_spread/mx*100}%;background:linear-gradient(90deg,var(--gold),var(--gold-soft))"></div></div>
      <span class="mono gold" style="width:56px;text-align:right;font-size:12px">$${t.mean_spread.toFixed(2)}</span>`;box.appendChild(row);});};

/* ---------- SEASONALITY ---------- */
window.initSeason=function(){const box=$('#seasonChart');if(!box)return;const W=320,H=150,pad=22;const s=D.seasonality;
  const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,style:'width:100%'},box);const mx=Math.max(...s.map(d=>d.avg_spread));
  s.forEach((d,i)=>{const bw=(W-2*pad)/s.length;const x=pad+i*bw;const h=d.avg_spread/mx*(H-2*pad);
    const r=el('rect',{x:x+2,y:H-pad-h,width:bw-4,height:h,fill:'var(--teal)',opacity:.5+.5*d.avg_spread/mx,rx:2},svg);
    r.addEventListener('mouseenter',e=>window.showTip(e,`<b class="gold">${d.month}</b> front-month<br>avg spread ${fmt(d.avg_spread)}<br>n=${d.n} spreads`));
    r.addEventListener('mousemove',window.moveTip);r.addEventListener('mouseleave',window.hideTip);
    const t=el('text',{x:x+bw/2,y:H-pad+12,fill:'#6d776f','font-size':8,'text-anchor':'middle','font-family':'var(--mono)'},svg);t.textContent=d.month[0];});};

/* ---------- UNIVERSE SCATTER ---------- */
window.initScatter=function(){
  const uni=D.universe;let curT='all';
  function draw(){
    const box=$('#scatter');if(!box)return;box.innerHTML='';const W=900,H=420,pad=58;
    const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,style:'width:100%;height:auto'},box);
    const pts=uni.filter(d=>(curT==='all'||d.tenor==+curT)&&d.vol>0&&d.avg!=null);
    const vmax=Math.max(...pts.map(p=>Math.log10(p.vol))),vmin=Math.min(...pts.map(p=>Math.log10(p.vol)));
    const bmax=Math.max(...pts.map(p=>p.n_bars));
    const xs=t=>pad+(t-0.5)/12*(W-2*pad);const ys=v=>H-pad-(Math.log10(v)-vmin)/((vmax-vmin)||1)*(H-2*pad);
    el('line',{x1:pad,y1:H-pad,x2:W-pad,y2:H-pad,stroke:'#2a3631'},svg);el('line',{x1:pad,y1:pad,x2:pad,y2:H-pad,stroke:'#2a3631'},svg);
    [1,3,6,12].forEach(t=>{const tx=el('text',{x:xs(t),y:H-pad+20,fill:'#9aa39b','font-size':11,'text-anchor':'middle','font-family':'var(--mono)'},svg);tx.textContent=t+'mo';});
    const ax=el('text',{x:W/2,y:H-12,fill:'#6d776f','font-size':11,'text-anchor':'middle','font-family':'var(--mono)'},svg);ax.textContent='TENOR (months) →';
    const ay=el('text',{x:14,y:H/2,fill:'#6d776f','font-size':11,'text-anchor':'middle','font-family':'var(--mono)',transform:`rotate(-90 14 ${H/2})`},svg);ay.textContent='LIFETIME VOLUME (log) →';
    pts.forEach(p=>{const jit=((p.id*53)%100/100-0.5)*42;const cx=xs(p.tenor)+jit,cy=ys(p.vol);
      const r=4+Math.sqrt(p.n_bars/bmax)*16;const c=p.avg>=0?getCol('--back'):getCol('--cont');
      const dot=el('circle',{cx,cy,r,fill:c,'fill-opacity':.45,stroke:c,'stroke-opacity':.8},svg);dot.style.cursor='pointer';
      dot.addEventListener('mouseenter',e=>window.showTip(e,`<b class="gold">${p.name}</b><br>${p.sym} · ${p.tenor}mo<br>vol ${fmtV(p.vol)} · bars ${fmtV(p.n_bars)}<br>avg ${fmt(p.avg)} · σ ${fmt(p.std)}<br>${p.t0}→${p.t1}`));
      dot.addEventListener('mousemove',window.moveTip);dot.addEventListener('mouseleave',window.hideTip);});
  }
  $$('#tenorFilters button').forEach(b=>b.addEventListener('click',()=>{$$('#tenorFilters button').forEach(x=>x.classList.remove('on'));b.classList.add('on');curT=b.dataset.t;draw();}));
  draw();
};

/* ---------- UNIVERSE TABLE ---------- */
window.initTable=function(){
  const uni=D.universe;let sortK='vol',sortDir=-1;const tb=$('#uniTable tbody');if(!tb)return;
  function draw(){tb.innerHTML='';const rows=[...uni].sort((a,b)=>{const av=a[sortK],bv=b[sortK];return (av>bv?1:av<bv?-1:0)*sortDir;}).slice(0,14);
    rows.forEach(r=>{const tr=document.createElement('tr');const c=r.avg>=0?'gold':'teal';
      tr.innerHTML=`<td>${r.name}</td><td class="dim">${r.sym}</td><td>${r.tenor}mo</td><td>${fmtV(r.vol)}</td><td class="${c}">${fmt(r.avg)}</td><td>${fmt(r.std)}</td><td class="dim">${fmt(r.min)}</td><td class="dim">${fmt(r.max)}</td>`;tb.appendChild(tr);});}
  $$('#uniTable th').forEach(th=>th.addEventListener('click',()=>{const k=th.dataset.k;if(k===sortK)sortDir*=-1;else{sortK=k;sortDir=(k==='name'||k==='sym')?1:-1;}draw();}));draw();
};

/* ---------- FLAGSHIP TIMESERIES ---------- */
window.initTimeseries=function(){
  const flags=D.flagship;let cur=0;const pick=$('#flagPick');if(!pick)return;
  flags.forEach((f,i)=>{const b=document.createElement('button');b.textContent=`${f.name} · ${f.tenor}mo`;
    b.style.cssText='font-family:var(--mono);font-size:12px;padding:8px 16px;border:1px solid var(--line);background:transparent;color:var(--ink-dim);border-radius:30px;cursor:pointer';
    if(i===0){b.style.background='var(--gold)';b.style.color='#1a1206';}
    b.addEventListener('click',()=>{cur=i;[...pick.children].forEach(x=>{x.style.background='transparent';x.style.color='var(--ink-dim)';});b.style.background='var(--gold)';b.style.color='#1a1206';draw();});pick.appendChild(b);});
  function draw(){const f=flags[cur];const box=$('#tsChart');box.innerHTML='';const s=f.series;if(!s.length){box.textContent='no data';return;}
    const W=900,H=360,pad=50;const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,style:'width:100%;height:auto'},box);
    const vals=s.map(p=>p[1]);const mean=vals.reduce((a,b)=>a+b,0)/vals.length;const sd=Math.sqrt(vals.reduce((a,b)=>a+(b-mean)**2,0)/vals.length);
    const mn=Math.min(...vals,mean-2*sd),mx=Math.max(...vals,mean+2*sd);
    const xs=i=>pad+i*(W-2*pad)/(s.length-1);const ys=v=>H-pad-(v-mn)/((mx-mn)||1)*(H-2*pad);
    el('rect',{x:pad,y:ys(mean+2*sd),width:W-2*pad,height:ys(mean-2*sd)-ys(mean+2*sd),fill:'var(--teal)','fill-opacity':.10},svg);
    el('line',{x1:pad,y1:ys(mean),x2:W-pad,y2:ys(mean),stroke:'#9aa39b','stroke-dasharray':'4 4','stroke-width':1},svg);
    el('line',{x1:pad,y1:ys(0),x2:W-pad,y2:ys(0),stroke:'#33413b','stroke-width':1},svg);
    let d='';s.forEach((p,i)=>d+=(i?' L':'M')+` ${xs(i)} ${ys(p[1])}`);el('path',{d,fill:'none',stroke:'var(--gold)','stroke-width':1.6},svg);
    [mn,mean,mx].forEach(v=>{const t=el('text',{x:8,y:ys(v)+3,fill:'#6d776f','font-size':10,'font-family':'var(--mono)'},svg);t.textContent=v.toFixed(2);});
    [0,Math.floor(s.length/2),s.length-1].forEach(i=>{const t=el('text',{x:xs(i),y:H-pad+18,fill:'#6d776f','font-size':10,'text-anchor':'middle','font-family':'var(--mono)'},svg);t.textContent=s[i][0];});
    const lastZ=((vals[vals.length-1]-mean)/sd).toFixed(2);const st=$('#tsStats');if(st)st.innerHTML=`mean ${mean.toFixed(2)} · σ ${sd.toFixed(2)} · last z ${lastZ} · ${s.length} days`;}
  draw();
};

/* ---------- CORRELATION HEATMAP ---------- */
window.initHeatmap=function(){
  const m=D.correlation.matrix,lab=D.correlation.labels;const box=$('#heatmap');if(!box)return;const n=lab.length;box.style.gridTemplateColumns=`repeat(${n},1fr)`;
  function col(v){if(v==null)return '#1c2723';if(v>=0)return `rgba(232,168,56,${.12+v*.85})`;return `rgba(59,184,164,${.12+(-v)*.85})`;}
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=m[i][j];const c=document.createElement('div');c.className='cellh';
    c.style.background=col(v);c.textContent=v==null?'':(v).toFixed(1).replace('0.','.');c.style.color=Math.abs(v||0)>.55?'#0b0f0d':'#9aa39b';
    c.addEventListener('mouseenter',e=>window.showTip(e,`<b>${lab[i]}</b><br>vs<br><b>${lab[j]}</b><br>ρ = <span class="gold">${v==null?'n/a':v}</span>`));
    c.addEventListener('mousemove',window.moveTip);c.addEventListener('mouseleave',window.hideTip);box.appendChild(c);}
};

/* ---------- PAYOFF DIAGRAMS ---------- */
window.payoffSVG=function(target,pts,col,labels){const box=document.querySelector(target);if(!box)return;const W=300,H=150,pad=26;
  const svg=el('svg',{viewBox:`0 0 ${W} ${H}`},box);const ys=pts.map(p=>p[1]);const mn=Math.min(...ys,0),mx=Math.max(...ys,0);
  const xs=i=>pad+i*(W-2*pad)/(pts.length-1);const yv=v=>H-pad-(v-mn)/((mx-mn)||1)*(H-2*pad);
  el('line',{x1:pad,y1:yv(0),x2:W-pad,y2:yv(0),stroke:'#33413b','stroke-dasharray':'3 3'},svg);
  let d='';pts.forEach((p,i)=>d+=(i?' L':'M')+` ${xs(i)} ${yv(p[1])}`);el('path',{d,fill:'none',stroke:col,'stroke-width':2.4,'stroke-linejoin':'round'},svg);
  pts.forEach((p,i)=>el('circle',{cx:xs(i),cy:yv(p[1]),r:2.6,fill:col},svg));
  if(labels){const a=el('text',{x:pad,y:H-6,fill:'#6d776f','font-size':9,'font-family':'var(--mono)'},svg);a.textContent=labels[0];
    const b=el('text',{x:W-pad,y:H-6,fill:'#6d776f','font-size':9,'text-anchor':'end','font-family':'var(--mono)'},svg);b.textContent=labels[1];}
};

/* ---------- IDEAS GRID ---------- */
window.renderIdeas=function(sel,ideas){const g=document.querySelector(sel);if(!g)return;ideas.forEach(i=>{const c=document.createElement('div');c.className='card reveal';
  c.innerHTML=`<div class="num">${i.n}</div><h3>${i.t}</h3><p>${i.d}</p><div class="chip b" style="margin-top:14px">${i.k}</div>`;g.appendChild(c);});};
})();
