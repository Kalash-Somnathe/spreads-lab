/* SPREADS LAB — EV teaching + market-making game + live ladder
   Game spec sourced from research/05_ev_market_making_game.md */
(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const rnd=n=>Math.floor(Math.random()*n);     // browser RNG is fine here
const die=()=>1+rnd(6);
const fix=(n,d=2)=>(+n).toFixed(d);

/* ============ 1. EV TEACHING WIDGET ============ */
window.initEVTeach=function(){
  const box=$('#evRoller');if(!box)return;
  let rolls=[],sum=0;
  const theo=3.5, theoVar=35/12;
  function render(){
    const n=rolls.length;const mean=n?sum/n:0;
    box.querySelector('#evDice').innerHTML=rolls.slice(-12).map(r=>`<div class="die">${r}</div>`).join('')||'<span class="dim mono">roll to begin…</span>';
    box.querySelector('#evMean').textContent=n?fix(mean):'—';
    box.querySelector('#evN').textContent=n;
    box.querySelector('#evErr').textContent=n?fix(Math.abs(mean-theo)):'—';
    const w=Math.max(0,100-Math.min(100,Math.abs(mean-theo)/theo*100*4));
    box.querySelector('#evBar').style.width=w+'%';
  }
  box.querySelector('#evRoll').onclick=()=>{for(let i=0;i<10;i++){const r=die();rolls.push(r);sum+=r;}render();};
  box.querySelector('#evRoll1').onclick=()=>{const r=die();rolls.push(r);sum+=r;render();};
  box.querySelector('#evReset').onclick=()=>{rolls=[];sum=0;render();};
  render();
};

/* ============ 2. MARKET-MAKING GAME ============ */
const DIFF={beginner:{thr:1.5,noise:.7,lbl:'Beginner'},intermediate:{thr:.8,noise:.55,lbl:'Intermediate'},expert:{thr:.3,noise:.4,lbl:'Expert'}};
let G=null;

function newRound(n){
  const dice=Array.from({length:n},()=>die());
  return {n, dice, revealed:0, trueVal:dice.reduce((a,b)=>a+b,0),
          cash:0, pos:0, trades:0, done:false};
}
function evEstimate(r){const seen=r.dice.slice(0,r.revealed).reduce((a,b)=>a+b,0);return seen+(r.n-r.revealed)*3.5;}

function renderDice(r){
  const box=$('#mmDice');if(!box)return;
  box.innerHTML=r.dice.map((d,i)=>{
    const shown=i<r.revealed;
    return `<div class="die ${shown?'':'hidden'} ${i===r.revealed-1?'new':''}">${shown?d:'?'}</div>`;
  }).join('');
}
function renderLadder(r,bid,ask){
  const box=$('#mmLadder');if(!box)return;
  const ev=evEstimate(r);
  const lo=Math.floor(ev-6), hi=Math.ceil(ev+6);
  let rows='';
  for(let p=hi;p>=lo;p--){
    const isBid=Math.abs(p-bid)<1e-9, isAsk=Math.abs(p-ask)<1e-9;
    const inside=p<=ask&&p>=bid;
    // synthetic background depth (decays from EV)
    const depth=Math.max(0,Math.round(40*Math.exp(-Math.abs(p-ev)/3))+rnd(6));
    const bidCell=isBid?`<span class="bidsz" style="color:var(--cont);font-weight:700">YOU ${G.size}</span>`:(p<ev?`<span class="bidsz">${depth}</span>`:'');
    const askCell=isAsk?`<span class="asksz" style="color:var(--crimson-soft);font-weight:700">YOU ${G.size}</span>`:(p>ev?`<span class="asksz">${depth}</span>`:'');
    const dw=Math.min(46,depth);
    rows+=`<div class="lrow ${inside?'inside':''}">
      <div class="depthbar bid" style="width:${p<ev?dw:0}%"></div>
      <div>${bidCell}</div><div class="px">${p.toFixed(0)}</div><div>${askCell}</div>
      <div class="depthbar ask" style="width:${p>ev?dw:0}%"></div></div>`;
  }
  box.innerHTML=`<div class="lhead"><div>BID SIZE</div><div>PRICE</div><div>ASK SIZE</div></div>${rows}`;
}
function renderPnl(){
  const cum=G.bankroll;
  $('#pnlChips').textContent=Math.round(cum);
  $('#pnlChips').className='v '+(cum>=350?'pos':'neg');
  $('#pnlRound').textContent=G.round+' / '+G.totalRounds;
  const rp=G.cur?G.cur.cash+G.cur.pos*evEstimate(G.cur):0;
  $('#pnlPos').textContent=(G.cur?G.cur.pos:0);
  $('#pnlOpen').textContent=fix(rp);
  $('#pnlOpen').className='v '+(rp>=0?'pos':'neg');
}
function log(msg,cls){const l=$('#mmLog');if(!l)return;const d=document.createElement('div');d.className='ln';d.innerHTML=msg;if(cls)d.style.color=`var(--${cls})`;l.prepend(d);}

function resolveQuote(bid,ask){
  const r=G.cur;                       // bot is informed: it knows the true value
  const cfg=DIFF[G.diff];const sz=G.size;
  let acted=false;
  // informed flow: bot picks you off if your quote is mispriced vs TRUE value
  if(r.trueVal > ask + cfg.thr && Math.random()<0.9){
    r.cash += ask*sz; r.pos -= sz; r.trades++; acted=true;
    log(`◂ Informed buyer <b>lifts your ask</b> @ ${ask} — you SOLD ${sz} (true ${r.trueVal}). <span class="crim">picked off</span>`);
  } else if(r.trueVal < bid - cfg.thr && Math.random()<0.9){
    r.cash -= bid*sz; r.pos += sz; r.trades++; acted=true;
    log(`▸ Informed seller <b>hits your bid</b> @ ${bid} — you BOUGHT ${sz} (true ${r.trueVal}). <span class="crim">picked off</span>`);
  }
  // uninformed/noise flow
  if(!acted && Math.random()<cfg.noise){
    if(Math.random()<0.5){ r.cash += ask*sz; r.pos -= sz; log(`◂ Noise buyer lifts your ask @ ${ask} — you SOLD ${sz}.`,'teal'); }
    else { r.cash -= bid*sz; r.pos += sz; log(`▸ Noise seller hits your bid @ ${bid} — you BOUGHT ${sz}.`,'teal'); }
    r.trades++; acted=true;
  }
  if(!acted) log(`— Market passed. No fill on ${bid} / ${ask}.`,'dim');
}

function settleRound(){
  const r=G.cur;
  r.cash += r.pos*r.trueVal; const pnl=r.cash; r.pos=0; r.done=true;
  G.bankroll += pnl*10;
  log(`<b>SETTLE</b> true value = <span class="gold">${r.trueVal}</span> · round P&L <b>${fix(pnl)}</b> (chips ${pnl>=0?'+':''}${Math.round(pnl*10)})`, pnl>=0?'teal':'crim');
  renderPnl();
  $('#mmQuoteBtn').disabled=true; $('#mmRevealBtn').disabled=true;
  if(G.round>=G.totalRounds){ endGame(); }
  else { $('#mmNextBtn').style.display='inline-block'; }
}
function endGame(){
  const c=G.bankroll;let grade,col;
  if(c>750){grade='EXPERT';col='gold';}else if(c>600){grade='EXCELLENT';col='teal';}
  else if(c>500){grade='GOOD';col='teal';}else if(c>=400){grade='BREAK-EVEN';col='ink';}else{grade='KEEP PRACTISING';col='crim';}
  $('#mmGrade').innerHTML=`<div class="num">SESSION COMPLETE</div><h3 style="font-size:34px" class="${col==='ink'?'':col}">${grade}</h3>
    <p>Final bankroll <b>${Math.round(c)}</b> chips (started 350). ${c>500?'You captured spread from noise flow while dodging informed pick-offs.':'Informed flow picked you off — center your market on the EV and respect the width.'}</p>
    <button class="btn sm ghost" onclick="window.startMMGame()" style="margin-top:12px">Play again ↻</button>`;
  $('#mmGrade').style.display='block';
  $('#mmNextBtn').style.display='none';
}

function startRound(){
  G.round++;
  const n=[2,2,3,3,4][Math.min(G.round-1,4)];
  G.cur=newRound(n);
  const ev=evEstimate(G.cur);
  $('#mmBid').value=(ev-2).toFixed(0); $('#mmAsk').value=(ev+2).toFixed(0);
  $('#mmInstrument').innerHTML=`Round ${G.round}: make a market on the <b>sum of ${n} dice</b>. Prior EV = ${n}×3.5 = <span class="gold">${(n*3.5).toFixed(1)}</span>.`;
  $('#mmEV').textContent=ev.toFixed(2);
  $('#mmQuoteBtn').disabled=false; $('#mmRevealBtn').disabled=false; $('#mmNextBtn').style.display='none'; $('#mmGrade').style.display='none';
  renderDice(G.cur); renderLadder(G.cur,+$('#mmBid').value,+$('#mmAsk').value); renderPnl();
  log(`— New round: ${n} dice, all hidden. Quote a tight market around the EV.`,'gold');
}

window.startMMGame=function(){
  const diff=($('#mmDiff')&&$('#mmDiff').value)||'beginner';
  G={diff, size:1, bankroll:350, round:0, totalRounds:5, cur:null};
  $('#mmLog').innerHTML=''; $('#mmGrade').style.display='none';
  startRound();
};

window.initMMGame=function(){
  if(!$('#mmLadder'))return;
  const upd=()=>{if(G&&G.cur&&!G.cur.done)renderLadder(G.cur,+$('#mmBid').value||0,+$('#mmAsk').value||0);$('#mmEV').textContent=G&&G.cur?evEstimate(G.cur).toFixed(2):'—';};
  $('#mmBid').addEventListener('input',upd); $('#mmAsk').addEventListener('input',upd);
  $('#mmQuoteBtn').onclick=()=>{
    const bid=+$('#mmBid').value, ask=+$('#mmAsk').value;
    if(!(ask>bid)){log('⚠ ask must be above bid.','crim');return;}
    resolveQuote(bid,ask); renderPnl(); renderLadder(G.cur,bid,ask);
  };
  $('#mmRevealBtn').onclick=()=>{
    const r=G.cur; if(r.revealed<r.n){ r.revealed++; renderDice(r); const ev=evEstimate(r);
      $('#mmEV').textContent=ev.toFixed(2);
      $('#mmBid').value=(ev-2).toFixed(0); $('#mmAsk').value=(ev+2).toFixed(0);
      renderLadder(r,ev-2,ev+2);
      log(`👁 Revealed die #${r.revealed} = <b>${r.dice[r.revealed-1]}</b>. New EV estimate = <span class="gold">${ev.toFixed(2)}</span>.`);
      if(r.revealed>=r.n){ log('All dice shown — one last quote, then settle.','dim'); }
    }
    if(r.revealed>=r.n){ $('#mmRevealBtn').disabled=true; }
  };
  $('#mmSettleBtn').onclick=()=>settleRound();
  $('#mmNextBtn').onclick=()=>startRound();
  startMMGame();
};
})();
