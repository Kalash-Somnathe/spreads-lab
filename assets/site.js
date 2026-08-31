/* SPREADS LAB — shared site runtime: nav, reveal, tooltip, helpers */
(function(){
const PAGES=[
  ["index.html","Home"],["anatomy.html","Anatomy"],["curve.html","The Curve"],
  ["universe.html","Universe"],["correlation.html","Correlation"],
  ["arbitrage.html","Arbitrage"],["ev-game.html","EV Game"],["ideas.html","Ideas"]
];
// ---- nav ----
function buildNav(){
  const here=(location.pathname.split("/").pop()||"index.html").toLowerCase();
  const links=PAGES.map(([h,t])=>`<a href="${h}" class="${h===here?'active':''}">${t}</a>`).join("");
  const nav=document.createElement("nav");nav.className="top";
  nav.innerHTML=`<div class="wrap">
    <a class="brand" href="index.html"><span class="dot"></span>SPREADS·LAB</a>
    <div class="links">${links}</div></div>`;
  document.body.prepend(nav);
}
// ---- reveal (hardened: never leaves content hidden) ----
function initReveal(){
  const els=[...document.querySelectorAll(".reveal")];
  if(!("IntersectionObserver" in window)){els.forEach(e=>e.classList.add("in"));return;}
  const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target);}}),{threshold:.08,rootMargin:"0px 0px -8% 0px"});
  els.forEach(e=>io.observe(e));
  // immediate pass for anything already on-screen
  const vh=innerHeight;els.forEach(e=>{if(e.getBoundingClientRect().top<vh*0.95)e.classList.add("in");});
  // safety net: nothing stays invisible (e.g. user never scrolls a short page)
  setTimeout(()=>els.forEach(e=>{if(e.getBoundingClientRect().top<innerHeight)e.classList.add("in");}),1200);
}
// ---- count up ----
function initCounters(){
  document.querySelectorAll(".n[data-count]").forEach(n=>{
    const t=+n.dataset.count,suf=n.dataset.suffix||"";let s=0;const step=t/55;
    const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){
      const tk=setInterval(()=>{s+=step;if(s>=t){s=t;clearInterval(tk);}n.textContent=(t<100?s.toFixed(1):Math.round(s))+suf;},16);io.unobserve(n);}}));
    io.observe(n);
  });
}
// ---- tooltip ----
let tip;
function ensureTip(){if(!tip){tip=document.createElement("div");tip.id="tip";document.body.appendChild(tip);}return tip;}
window.showTip=(e,html)=>{const t=ensureTip();t.innerHTML=html;t.style.opacity=1;window.moveTip(e);};
window.moveTip=e=>{const t=ensureTip();const x=Math.min(e.clientX+16,innerWidth-300);t.style.left=x+"px";t.style.top=(e.clientY+16)+"px";};
window.hideTip=()=>{if(tip)tip.style.opacity=0;};
// ---- shared helpers ----
const NS="http://www.w3.org/2000/svg";
window.svgEl=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;};
window.getCol=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
window.fmt=(n,d=2)=>n==null?"—":(+n).toFixed(d);
window.fmtV=v=>v==null?"—":v>=1e6?(v/1e6).toFixed(1)+"M":v>=1e3?(v/1e3).toFixed(0)+"k":v;
window.SL_PAGES=PAGES;
// ---- boot ----
function fillFooter(){const f=document.getElementById("footData");if(f&&window.SPREADS_DATA){const m=window.SPREADS_DATA.meta;f.textContent=`${m.source} · ${m.n_spreads} spreads · ${(m.n_bars/1e6).toFixed(1)}M bars`;}}
document.addEventListener("DOMContentLoaded",()=>{buildNav();initReveal();initCounters();fillFooter();if(window.SL_INIT)window.SL_INIT();});
})();
