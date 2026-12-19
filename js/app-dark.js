const API="https://stock-map-proxy.matambrener.workers.dev";
{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f2=x=>(+x).toFixed(2);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,EASE='cubic-bezier(.2,.8,.2,1)';
const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);const f=e.target._r;e.target._r=null;f&&f()}}),{rootMargin:'0px 0px 80px 0px'}):null;
function onReveal(el,cb){if(RM||!io||!el)return;el._r=cb;io.observe(el)}
function countUp(el,dur=900){const raw=el.dataset.n;if(raw==null)return;const v=parseFloat(raw),dec=(raw.split('.')[1]||'').length,pre=el.dataset.p||'',suf=el.dataset.s??'%',t0=performance.now();
 const f=now=>{const p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=pre+(v*e).toFixed(dec)+suf;if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function growIn(root,sel,axis='X',step=35){onReveal(root,()=>{root.querySelectorAll(sel).forEach((x,i)=>x.animate([{transform:`scale${axis}(0)`},{transform:'none'}],{duration:850,delay:i*step,easing:EASE,fill:'backwards'}));root.querySelectorAll('[data-n]').forEach(e=>countUp(e,850+60))})}
function drawIn(svg){onReveal(svg,()=>{svg.querySelectorAll('path').forEach((p,i)=>{const L=p.getTotalLength();if(!L)return;p.style.strokeDasharray=L;p.animate([{strokeDashoffset:L},{strokeDashoffset:0}],{duration:p.dataset.slow?1600:1100,delay:(+p.dataset.d||0),easing:EASE,fill:'backwards'}).onfinish=()=>{p.style.strokeDasharray=''}});
 svg.querySelectorAll('text,.fade').forEach(t=>t.animate([{opacity:0},{opacity:1}],{duration:500,delay:900,fill:'backwards'}))})}
let ENTRY=0,QTY=0,LV={},SZ={};
const plTxt=p=>{if(!QTY)return (p>=LV.cur?'+':'−')+Math.abs((p/LV.cur-1)*100).toFixed(1)+'%';const v=(p-ENTRY)*QTY;return (v>=0?'+':'−')+'$'+Math.abs(v).toFixed(0)};
const fd=d=>d.split('-').reverse().join('.');
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const C={up:'#30d158',dn:'#ff453a',ac:'#64d2ff',fib:'#ffd60a',tl:'#ff9f0a',mine:'#0a84ff',mu:'#8e8e93',ink:'#f5f5f7'};
const LAY=[
 ['struct','שיאים ושפלים',C.ac],['bos','שבירות מגמה','#f5f5f7'],['zones','רצפות ותקרות',C.dn],['tl','קווי מגמה',C.tl],
 ['fib','פיבונאצ׳י',C.fib],['vp','איפה נסחר הכי הרבה','#8e8e93'],['gaps','קפיצות מחיר (גאפים)','#bf5af2'],['base','אזור הדשדוש',C.ac],
 ['hist','דשדושים קודמים','#0a84ff'],['ma','ממוצעים נעים',C.mu],['mine','הפוזיציה שלי',C.mine],['cone','טווח עתידי צפוי','#0a84ff'],['pats','תבניות נרות','#ffd60a']];
const NARROW=matchMedia('(max-width:600px)').matches,TOUCH=matchMedia('(pointer:coarse)').matches;
const on={};LAY.forEach(l=>on[l[0]]=!(NARROW?['hist','gaps','vp','pats','fib','bos','ma']:['hist','gaps','vp','pats','fib']).includes(l[0]));
let coneP=0,coneR=0,S,chart2,rs,syncing=false,D,tf='D',series,chart,cs,maS={},rngSel=NARROW?'3M':'6M',T=[],tIdx=new Map();

$('layers').innerHTML=LAY.map(([k,n,c])=>`<button id="ly-${k}" aria-pressed="${on[k]}"><i style="background:${c}"></i>${n}</button>`).join('');
const RANGES=[['3M',63],['6M',126],['1Y',252],['2Y',504],['All',1e9]];
$('rng').innerHTML=RANGES.map(([k])=>`<button id="r-${k}" aria-pressed="${k===rngSel}">${k}</button>`).join('');

function weekly(b){const o=[];let cur=null,key=null;for(const x of b){const d=new Date(x[0]+'T12:00:00Z');const m=new Date(d);m.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));const k=m.toISOString().slice(0,10);
 if(k!==key){if(cur)o.push(cur);key=k;cur=[x[0],x[1],x[2],x[3],x[4],x[5]]}else{cur[2]=Math.max(cur[2],x[2]);cur[3]=Math.min(cur[3],x[3]);cur[4]=x[4];cur[5]+=x[5]}}
 if(cur)o.push(cur);return o}
function rsi(c,p=14){const o=c.map(()=>null);let g=0,l=0;for(let i=1;i<=p&&i<c.length;i++){const d=c[i]-c[i-1];g+=Math.max(d,0);l+=Math.max(-d,0)}g/=p;l/=p;if(c.length>p)o[p]=100-100/(1+g/(l||1e-9));
 for(let i=p+1;i<c.length;i++){const d=c[i]-c[i-1];g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p;o[i]=100-100/(1+g/(l||1e-9))}return o}
function sma(a,p){return a.map((_,i)=>i<p-1?null:a.slice(i-p+1,i+1).reduce((s,x)=>s+x,0)/p)}
// logical index of a date in current series (fractional allowed for future)
function li(t){let lo=0,hi=T.length-1;if(t>T[hi]){const days=(Date.parse(t)-Date.parse(T[hi]))/864e5;return hi+days/(tf==='D'?1.45:7)}
 while(lo<hi){const m=(lo+hi+1)>>1;if(T[m]<=t)lo=m;else hi=m-1}return lo}

function build(){
 const bars=tf==='D'?D.bars:weekly(D.bars);T=bars.map(b=>b[0]);tIdx=new Map(T.map((t,i)=>[t,i]));
 setRange.ready=0;if(chart){chart.remove();maS={}}if(chart2)chart2.remove();
 chart=LightweightCharts.createChart($('chart'),{autoSize:true,layout:{background:{type:'solid',color:'rgba(0,0,0,0)'},textColor:'#8e8e93',fontFamily:'Space Grotesk, sans-serif'},
  grid:{vertLines:{color:'#1c1c1e'},horzLines:{color:'#1c1c1e'}},rightPriceScale:{borderColor:'#2c2c2e',scaleMargins:{top:.06,bottom:.12}},
  timeScale:{borderColor:'#2c2c2e',rightOffset:tf==='D'?(NARROW?14:28):8},crosshair:{mode:0},handleScroll:{mouseWheel:true,pressedMouseMove:true,horzTouchDrag:true,vertTouchDrag:!TOUCH||document.body.classList.contains('fs')},handleScale:{axisPressedMouseMove:true,mouseWheel:true,pinch:true}});
 cs=chart.addCandlestickSeries({upColor:C.up,downColor:C.dn,borderVisible:false,wickUpColor:C.up,wickDownColor:C.dn,priceLineColor:C.ac});
 cs.setData(bars.map(b=>({time:b[0],open:b[1],high:b[2],low:b[3],close:b[4]})));
 const vs=chart.addHistogramSeries({priceScaleId:'v',priceFormat:{type:'volume'},lastValueVisible:false,priceLineVisible:false});
 chart.priceScale('v').applyOptions({scaleMargins:{top:.88,bottom:0}});
 vs.setData(bars.map(b=>({time:b[0],value:b[5],color:b[4]>=b[1]?'rgba(48,209,88,.35)':'rgba(255,69,58,.35)'})));
 const cl=bars.map(b=>b[4]);
 const mas=tf==='D'?[[20,'#63e6e2'],[50,'#ff9f0a'],[150,'#bf5af2'],[200,'#636366']]:[[20,'#63e6e2'],[50,'#ff9f0a'],[150,'#bf5af2']];
 mas.forEach(([p,c])=>{const s=chart.addLineSeries({color:c,lineWidth:1.5,lastValueVisible:!NARROW,priceLineVisible:false,crosshairMarkerVisible:false,title:NARROW?'':'SMA'+p});
  const v=sma(cl,p);s.setData(bars.map((b,i)=>v[i]==null?{time:b[0]}:{time:b[0],value:+v[i].toFixed(2)}));maS[p]={s,v:v[v.length-1]}});
 chart2=LightweightCharts.createChart($('rsi'),{autoSize:true,layout:{background:{type:'solid',color:'rgba(0,0,0,0)'},textColor:'#8e8e93',fontFamily:'Space Grotesk, sans-serif'},grid:{vertLines:{visible:false},horzLines:{color:'#1c1c1e'}},
  rightPriceScale:{borderColor:'#2c2c2e',scaleMargins:{top:.08,bottom:.08}},timeScale:{visible:false,rightOffset:tf==='D'?(NARROW?14:28):8},crosshair:{mode:0},handleScroll:false,handleScale:false});
 rs=chart2.addLineSeries({color:'#bf5af2',lineWidth:1.5,priceLineVisible:false,title:'RSI 14'});const rv=rsi(cl);
 rs.setData(bars.map((b,i)=>rv[i]==null?{time:b[0]}:{time:b[0],value:+rv[i].toFixed(1)}));
 [[70,C.dn],[50,'#48484a'],[30,C.up]].forEach(([p,c])=>rs.createPriceLine({price:p,color:c,lineWidth:1,lineStyle:2,axisLabelVisible:false}));
 const sync=r=>{if(r)chart2.timeScale().setVisibleLogicalRange(r)};
 chart.timeScale().subscribeVisibleLogicalRangeChange(sync);
 setMarkers();showMA();setRange(rngSel);
 chart.timeScale().subscribeVisibleLogicalRangeChange(()=>req());
 chart.subscribeCrosshairMove(tipMove);
 if(on.cone)onReveal($('cw'),playCone)||(RM&&(coneP=1));if(!io)coneP=1;
 if(!build.ro){build.ro=new ResizeObserver(()=>req());build.ro.observe($('cw'))}
 req();
}
function showMA(){Object.values(maS).forEach(m=>m.s.applyOptions({visible:on.ma}))}
function mapT(t){if(tf==='D')return t;const i=li(t);return T[Math.floor(i)]}
function setMarkers(){
 const m=[];
 if(on.struct){const src=tf==='D'?D.minor:D.major.map(p=>({...p,lab:p.k==='H'?'H':'L'}));
  const cut=tf==='D'?T[Math.max(0,T.length-130)]:'0';const rec=src.filter(p=>p.t>=cut);
  rec.forEach((p,i)=>{const t=mapT(p.t);if(!t)return;const hi=p.k==='H';
   m.push({time:t,position:hi?'aboveBar':'belowBar',color:/HH|HL/.test(p.lab)?C.up:/LH|LL/.test(p.lab)?C.dn:C.mu,shape:hi?'arrowDown':'arrowUp',text:p.lab+(i>=rec.length-8||tf==='W'?' '+f2(p.p):'')})})}
 if(on.bos&&tf==='D')D.events.slice(-8).forEach(e=>m.push({time:e.t,position:e.d>0?'belowBar':'aboveBar',color:e.k==='CHoCH'?'#f5f5f7':(e.d>0?C.up:C.dn),shape:'circle',text:e.k}));
 if(on.pats&&tf==='D')S.pats.forEach(p=>m.push({time:p[0],position:p[2]<0?'aboveBar':'belowBar',color:p[2]>0?'#ffd60a':p[2]<0?'#ff6961':'#8e8e93',shape:'square',text:p[1]}));
 if(on.mine&&tf==='D'&&QTY)m.push({time:T[T.length-1],position:'belowBar',color:C.mine,shape:'arrowUp',text:`קנייה ${f2(ENTRY)} ×${QTY}`});
 const seen=new Set();cs.setMarkers(m.sort((a,b)=>a.time<b.time?-1:a.time>b.time?1:0).filter(x=>{const k=x.time+x.position+x.text;if(seen.has(k))return false;seen.add(k);return true}));
}
function setRange(k){rngSel=k;RANGES.forEach(([r])=>$('r-'+r).setAttribute('aria-pressed',r===k));
 const n=RANGES.find(r=>r[0]===k)[1];const bars=tf==='D'?n:Math.ceil(n/5);const last=T.length-1;
 const tg={from:Math.max(0,last-bars),to:last+(tf==='D'?28:8)};if(chart.timeScale().getVisibleLogicalRange()&&setRange.ready)springRange(tg);else chart.timeScale().setVisibleLogicalRange(tg);setRange.ready=1}
let zr=0;function springRange(tg){cancelAnimationFrame(zr);const ts=chart.timeScale(),cur=ts.getVisibleLogicalRange();if(!cur||matchMedia('(prefers-reduced-motion: reduce)').matches){ts.setVisibleLogicalRange(tg);return}
 const w=2*Math.PI/.45;let x=[cur.from,cur.to],v=[0,0],t0=performance.now();const tgt=[tg.from,tg.to];
 const step=now=>{const dt=Math.min(.032,(now-t0)/1000);t0=now;let done=true;for(let k=0;k<2;k++){const a=-w*w*(x[k]-tgt[k])-2*w*v[k];v[k]+=a*dt;x[k]+=v[k]*dt;if(Math.abs(x[k]-tgt[k])>.05||Math.abs(v[k])>.05)done=false}
  ts.setVisibleLogicalRange({from:x[0],to:x[1]});if(!done)zr=requestAnimationFrame(step);else ts.setVisibleLogicalRange(tg)};zr=requestAnimationFrame(step)}
['wheel','pointerdown','touchstart'].forEach(e=>$('cw').addEventListener(e,()=>cancelAnimationFrame(zr),{passive:true}));
function zoomTo(a,b){const i=li(a),j=li(b);const pad=Math.max(6,(j-i)*.25);springRange({from:i-pad,to:j+pad*1.6});
 $('cw').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'})}

function playCone(){cancelAnimationFrame(coneR);if(RM){coneP=1;req();return}const t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/1400);coneP=1-Math.pow(1-p,3);draw();if(p<1)coneR=requestAnimationFrame(f)};coneP=0;coneR=requestAnimationFrame(f)}
let raf=0;function req(){if(!raf)raf=requestAnimationFrame(draw)}
function draw(){
 raf=0;const cv=$('ov'),box=$('cw'),dpr=devicePixelRatio||1,W=box.clientWidth,H=box.clientHeight;
 cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 if(!chart)return;
 const ts=chart.timeScale(),pw=W-chart.priceScale('right').width(),ph=H-ts.height();
 const X=t=>ts.logicalToCoordinate(typeof t==='number'?t:li(t)),Y=p=>cs.priceToCoordinate(p);
 g.save();g.beginPath();g.rect(0,0,pw,ph);g.clip();
 g.font=(NARROW?'11px':'12px')+' "Space Grotesk",sans-serif';g.textBaseline='middle';
 const lab=(txt,x,y,c,al='left',bg=true)=>{g.textAlign=al;const w=g.measureText(txt).width+10;const bx=al==='right'?x-w:al==='center'?x-w/2:x;
  if(bg){g.fillStyle='rgba(0,0,0,.82)';g.fillRect(bx,y-9,w,18)}g.fillStyle=c;g.fillText(txt,al==='right'?x-5:al==='center'?x:x+5,y)};
 const hline=(p,c,dash,w,txt,x0=0)=>{const y=Y(p);if(y==null||y<0||y>ph)return;g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.beginPath();g.moveTo(x0,y);g.lineTo(pw,y);g.stroke();g.setLineDash([]);if(txt)lab(txt,pw-4,y-10,c,'right')};
 const rect=(t1,t2,lo,hi,fill,stroke)=>{const x1=X(t1),x2=t2==null?pw:X(t2),y1=Y(hi),y2=Y(lo);if(x1==null||y1==null||y2==null)return;g.fillStyle=fill;g.fillRect(x1,y1,(x2??pw)-x1,y2-y1);if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.strokeRect(x1,y1,(x2??pw)-x1,y2-y1)}};
 const last=T[T.length-1];
 // historical bases
 if(on.hist)D.ranges.forEach(r=>{const c=r.brk==='up'?'47,196,141':r.brk==='down'?'255,92,92':'141,152,147';rect(r.t,r.t2,r.lo,r.hi,`rgba(${c},.10)`,`rgba(${c},.55)`);
  const x=X(r.t),y=Y(r.hi);if(x!=null&&y!=null)lab((r.brk==='up'?'▲ ':r.brk==='down'?'▼ ':'')+(r.move>0?'+':'')+r.move+'%',x,y-11,`rgb(${c})`)});
 // zones
 if(on.zones){const vis=[];const cl=D.bars[D.bars.length-1][4];
  const zz=D.zones.filter(z=>z.n>=5);const ab=zz.filter(z=>z.lo>cl).sort((x,y)=>x.lo-y.lo).slice(0,3),be=zz.filter(z=>z.hi<cl).sort((x,y)=>y.hi-x.hi).slice(0,2),ins=zz.filter(z=>z.lo<=cl&&z.hi>=cl);
  ab.concat(be,ins).forEach(z=>{const r=z.lo>cl,s=z.hi<cl;const c=r?'255,92,92':s?'47,196,141':'184,245,208';
   const a=Math.min(.32,.07+z.n*.015);rect(z.first,null,z.lo,z.hi,`rgba(${c},${a})`,null);
   const y=Y((z.lo+z.hi)/2);if(y!=null&&y>0&&y<ph){g.textAlign='left';lab(NARROW?`\u2066${f2(z.lo)}–${f2(z.hi)}\u2069`:`\u2066${f2(z.lo)}–${f2(z.hi)}\u2069 · ${z.n} נגיעות${z.flip?' · flip':''}`,6,y,`rgb(${c})`)}})}
 // volume profile
 if(on.vp){const v=D.vp,mx=Math.max(...v.vol),bw=Math.min(160,pw*.22);
  v.vol.forEach((q,k)=>{const y1=Y(v.lo+v.step*(k+1)),y2=Y(v.lo+v.step*k);if(y1==null||y2==null)return;const w=q/mx*bw;
   const inVA=v.lo+v.step*k>=v.val-1e-6&&v.lo+v.step*(k+1)<=v.vah+1e-6;g.fillStyle=inVA?'rgba(142,142,147,.42)':'rgba(142,142,147,.2)';g.fillRect(pw-w,y1+.5,w,Math.max(1,y2-y1-1))});
  hline(v.poc,'#8e8e93',[2,3],1.2,'POC '+f2(v.poc));hline(v.vah,'rgba(142,142,147,.6)',[1,4],1,'VAH '+f2(v.vah));hline(v.val,'rgba(142,142,147,.6)',[1,4],1,'VAL '+f2(v.val))}
 // fib
 if(on.fib){const fd=D.fib_down,x0=X(fd.a.t);
  fd.lv.forEach(l=>{const y=Y(l.p);if(y==null)return;g.strokeStyle='rgba(255,214,10,.55)';g.lineWidth=1;g.setLineDash([5,4]);g.beginPath();g.moveTo(x0??0,y);g.lineTo(pw,y);g.stroke();g.setLineDash([]);lab(`Fib ${l.r} · ${f2(l.p)}`,Math.max(6,(x0??0)+4),y,C.fib)});
  const xa=X(fd.a.t),xb=X(fd.b.t),ya=Y(fd.a.p),yb=Y(fd.b.p);if(xa!=null&&xb!=null){g.strokeStyle='rgba(255,214,10,.35)';g.setLineDash([2,4]);g.beginPath();g.moveTo(xa,ya);g.lineTo(xb,yb);g.stroke();g.setLineDash([])}
  if(tf==='D'&&D.fib_up){const fu=D.fib_up,x1=X(fu.b.t);fu.lv.forEach(l=>{const y=Y(l.p);if(y==null||x1==null)return;g.strokeStyle='rgba(255,214,10,.9)';g.beginPath();g.moveTo(x1,y);g.lineTo(Math.min(pw,x1+260),y);g.stroke();lab(`${l.r} · ${f2(l.p)}`,Math.min(pw,x1+260)-2,y,C.fib,'right')})}}
 // gaps
 if(on.gaps)D.gaps.forEach(q=>{rect(q.t,null,q.lo,q.hi,'rgba(191,90,242,.16)','rgba(191,90,242,.5)');const x=X(q.t2),y=Y(q.hi);if(x!=null&&y!=null)lab(`gap \u2066${f2(q.lo)}–${f2(q.hi)}\u2069`,x+6,y-10,'#bf5af2')});
 // trendlines
 if(on.tl){const ext=(a,b,c,w,txt,dash=[],end)=>{const xa=X(a.t),xb=X(b.t);if(xa==null||xb==null)return;const ya=Y(a.p),yb=Y(b.p);const s=(yb-ya)/(xb-xa);const xe=end==null?pw:Math.min(pw,X(end));
   g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.beginPath();g.moveTo(xa,ya);g.lineTo(xe,ya+s*(xe-xa));g.stroke();g.setLineDash([]);
   [a,b].forEach(p=>{const x=X(p.t),y=Y(p.p);g.fillStyle=c;g.beginPath();g.arc(x,y,3.5,0,7);g.fill()});
   if(txt){const xm=Math.min(xe-150,Math.max(xb+30,xa+(xe-xa)*.45));lab(txt,xm,ya+s*(xm-xa)-12,c)}};
  const m=D.tl_main;if(m)ext(m.a,m.b,C.tl,2,'קו מגמה יורד'+(m.brk?' · נשבר '+fd(m.brk).slice(0,5):''),[],m.brk?li(m.brk)+6:null);
  if(D.tl_outer)ext(D.tl_outer.a,D.tl_outer.b,'rgba(255,159,10,.5)',1.2,'ערוץ עליון',[6,4]);
  if(D.tl_up)ext(D.tl_up.a,D.tl_up.b,C.up,2,'קו תמיכה עולה');
  if(tf==='D'){if(m&&m.brk){const xb=X(m.brk),yb=Y(D.bars.find(b=>b[0]===m.brk)[4]);if(xb!=null){g.strokeStyle=C.tl;g.lineWidth=2;g.beginPath();g.arc(xb,yb,9,0,7);g.stroke()}}
   const r=D.dbl&&D.dbl.b;if(r){const x=X(r.t),y=Y(r.p);if(x!=null){g.strokeStyle=C.up;g.beginPath();g.arc(x,y,9,0,7);g.stroke();lab('ריטסט + HL',x,y+20,C.up,'center')}}}}
 // base + double bottom + measured move
 if(on.base){const b=D.base;rect(b.t,last,b.lo,b.hi,'rgba(100,210,255,.07)','rgba(100,210,255,.8)');
  const xb=X(b.t),yt=Y(b.hi);if(xb!=null)lab(`בסיס \u2066${f2(b.lo)}–${f2(b.hi)}\u2069 · ${b.bars} ימים`,xb+2,yt-12,C.ac);
  if(D.dbl&&tf==='D'){const q=D.dbl,xa=X(q.a.t),xc=X(q.b.t),ya=Y(q.a.p),yc=Y(q.b.p);g.strokeStyle=C.ac;g.lineWidth=1.5;g.setLineDash([3,3]);g.beginPath();g.moveTo(xa,ya);g.lineTo((xa+xc)/2,Y(q.neck));g.lineTo(xc,yc);g.stroke();g.setLineDash([]);
   lab('Double bottom',(xa+xc)/2,Y((q.a.p+q.neck)/2),C.ac,'center')}
  const xl=X(last)??pw,yh=Y(b.hi),yt2=Y(D.mm);if(yt2!=null){g.strokeStyle=C.ac;g.lineWidth=1.5;g.setLineDash([6,4]);g.beginPath();g.moveTo(xl+14,yh);g.lineTo(xl+14,yt2);g.stroke();g.setLineDash([]);
   g.beginPath();g.moveTo(xl+8,yt2+8);g.lineTo(xl+14,yt2);g.lineTo(xl+20,yt2+8);g.stroke();hline(D.mm,'rgba(100,210,255,.7)',[2,4],1,'Measured move '+f2(D.mm),xl+8)}}
 // probability cone
 if(on.cone&&tf==='D'&&coneP>0){const cn=S.mc.cone.slice(0,Math.max(2,Math.round(coneP*S.mc.cone.length))),L0=T.length-1,band=(a,b,fill)=>{g.beginPath();cn.forEach((r,t)=>{const x=X(L0+t),y=Y(r[a]);t?g.lineTo(x,y):g.moveTo(x,y)});for(let t=cn.length-1;t>=0;t--)g.lineTo(X(L0+t),Y(cn[t][b]));g.closePath();g.fillStyle=fill;g.fill()};
  band(0,4,'rgba(10,132,255,.10)');band(1,3,'rgba(10,132,255,.20)');g.strokeStyle='#0a84ff';g.lineWidth=1.5;g.setLineDash([4,3]);g.beginPath();cn.forEach((r,t)=>{const x=X(L0+t),y=Y(r[2]);t?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();g.setLineDash([]);
  const e=cn.at(-1),xe=X(L0+cn.length-1);g.globalAlpha=Math.max(0,(coneP-.7)/.3);[[4,'95%'],[3,'75%'],[2,'חציון'],[1,'25%'],[0,'5%']].forEach(([k,n])=>lab(`${n} ${f2(e[k])}`,xe+2,Y(e[k]),'#0a84ff'));g.globalAlpha=1}
 // my position
 if(on.mine){if(QTY)hline(ENTRY,C.mine,[],2,`כניסה ${f2(ENTRY)} ×${QTY}`);if(SZ.stop>0)hline(SZ.stop,'rgba(255,159,10,.9)',[4,3],1.2,`סטופ ATR ${f2(SZ.stop)}`);hline(LV.up,'#ffd60a',[],1.6,`טריגר פריצה ${f2(LV.up)}`)}
 g.restore();
}
function tipMove(p){const tp=$('tip');if(!p||!p.time||!p.point){tp.style.display='none';return}const d=p.seriesData.get(cs);if(!d){tp.style.display='none';return}
 const ch=(d.close/ENTRY-1)*100;tp.textContent=`${p.time}  O ${f2(d.open)}  H ${f2(d.high)}  L ${f2(d.low)}  C ${f2(d.close)}  vs entry ${ch>=0?'+':''}${ch.toFixed(1)}%`;
 tp.style.display='block';const x=Math.min(p.point.x+14,$('cw').clientWidth-tp.offsetWidth-70);tp.style.left=Math.max(4,x)+'px';tp.style.top='8px'}

function rangeViz(){const el=$('hViz'),W=Math.max(260,(el.clientWidth||360)-32),H=86,P=22,cl=LV.cur,lo=Math.min(LV.low,cl)*.985,hi=Math.max(LV.tgt,cl)*1.01,x=v=>P+(W-2*P)*(v-lo)/(hi-lo),y=38;
 const tk=(v,t,c,up)=>`<line x1="${x(v)}" x2="${x(v)}" y1="${y-9}" y2="${y+9}" stroke="${c}" stroke-width="1.5"/><text x="${x(v)}" y="${up?y-16:y+26}" fill="${c}" font-size="12" font-weight="600" text-anchor="middle">${t}</text><text x="${x(v)}" y="${up?y-30:y+40}" fill="rgba(235,235,245,.55)" font-size="11" text-anchor="middle">${f2(v)}</text>`;
 el.setAttribute('aria-label',`המחיר ${f2(cl)} בין רצפה ${f2(LV.dn)} לתקרה ${f2(LV.up)}, יעד ${f2(LV.tgt)}`);
 el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block;overflow:visible" font-family="-apple-system,system-ui,sans-serif">
 <rect x="${x(lo)}" y="${y-4}" width="${x(LV.dn)-x(lo)}" height="8" rx="4" fill="rgba(255,69,58,.55)"/>
 <rect x="${x(LV.dn)}" y="${y-4}" width="${x(LV.up)-x(LV.dn)}" height="8" fill="rgba(235,235,245,.22)"/>
 <rect x="${x(LV.up)}" y="${y-4}" width="${x(hi)-x(LV.up)}" height="8" rx="4" fill="rgba(48,209,88,.55)"/>
 ${tk(LV.dn,'רצפה','#ff453a',0)}${tk(LV.up,'תקרה','#f5f5f7',0)}${tk(LV.tgt,'יעד','#30d158',0)}
 <g class="rvd" style="transform:translateX(${x(cl)}px)"><circle cx="0" cy="${y}" r="9" fill="#f5f5f7"/><circle cx="0" cy="${y}" r="4" fill="#000"/><text x="0" y="${y-17}" fill="#f5f5f7" font-size="13" font-weight="700" text-anchor="middle">היום ${f2(cl)}</text></g></svg>`;
 const d=el.querySelector('.rvd');if(!RM)d.animate([{transform:`translateX(${x(lo)}px)`,opacity:0},{transform:`translateX(${x(cl)}px)`,opacity:1}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)'});
 const C0=D.bars.map(b=>b[4]),s20=Engine.smaArr(C0,20).at(-1),s50=Engine.smaArr(C0,50).at(-1),s200=Engine.smaArr(C0,200).at(-1),ch=[[cl>s20,'ממוצע 20'],[cl>s50,'ממוצע 50'],[cl>s200,'ממוצע 200']];
 if(D.dbl)ch.push([true,'תחתית כפולה']);const le=D.events.at(-1);if(le)ch.push([le.d>0,le.d>0?'שבירה אחרונה ↑':'שבירה אחרונה ↓']);
 $('hChips').innerHTML=ch.map(([ok,t])=>`<span class="sx ${ok?'up':'dn'}"><i>${ok?'▲':'▼'}</i>${t.startsWith('ממוצע')?(ok?'מעל ':'מתחת ל')+t:t}</span>`).join('')}
let rvW=0;new ResizeObserver(()=>{const w=$('hViz').clientWidth;if(LV.cur&&Math.abs(w-rvW)>8){rvW=w;rangeViz()}}).observe($('hViz'));
const SYM_I={'g': '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M6 10.4l2.6 2.6L14 7.6" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', 'm': '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M10 5.5v5.5" stroke="#000" stroke-width="2.2" stroke-linecap="round"/><circle cx="10" cy="14.3" r="1.3" fill="#000"/></svg>', 'c': '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><circle cx="9.2" cy="9.2" r="3.6" fill="none" stroke="#000" stroke-width="2"/><path d="M11.9 11.9l2.6 2.6" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></svg>'};
function header(){
 const C0=D.bars.map(b=>b[4]),s50=Engine.smaArr(C0,50).at(-1),s200=Engine.smaArr(C0,200).at(-1),cl=LV.cur,drop=(LV.low/LV.top-1)*100;
 let h=`${LV.sym} בטווח \u2066${f2(LV.low)}–${f2(LV.up)}\u2069`;
 if(drop<-25&&D.top.t<D.base.t)h+=` אחרי ירידה של ${(-drop).toFixed(0)}%`;else if(cl>s50&&s50>s200)h+=' בתוך מגמה עולה';else if(cl<s50&&s50<s200)h+=' בתוך מגמה יורדת';
 $('hTitle').textContent=h;document.title=`${LV.sym} · מפת מבנים`;
 $('hLede').textContent=`בפשטות: ${LV.name} (${LV.sym}) נעה עכשיו בין ${f2(LV.low)} ל-${f2(LV.up)}. ${cl>s50?'היא מעל הממוצע של 50 הימים האחרונים, וזה סימן לכוח.':'היא מתחת לממוצע של 50 הימים האחרונים, כלומר עדיין אין כוח אמיתי.'} אישור לעלייה יגיע אם היא תיסגר מעל ${f2(LV.up)}.`;
 const good=[],miss=[];
 if(D.dbl)good.push(`שתי תחתיות כמעט באותו גובה (${f2(D.dbl.a.p)} ו-${f2(D.dbl.b.p)}). זה סימן שהקונים מגינים על המחיר.`);
 else if(LV.dn>LV.low*1.005)good.push(`השפל האחרון (${f2(LV.dn)}) גבוה מהשפל שלפניו (${f2(LV.low)}), וזה סימן שהקונים חוזרים.`);
 if(cl>s50)good.push('המחיר מעל ממוצע 50 יום.');
 const le=D.events.at(-1);if(le&&le.d>0)good.push('השבירה האחרונה בגרף הייתה כלפי מעלה.');
 if(!good.length)good.push('אין כרגע סימן חיובי ברור. כדאי לחכות לסימן.');
 miss.push(`היא עדיין לא נסגרה מעל ${f2(LV.up)}. עד שזה קורה, היא יכולה להמשיך לדשדש.`);
 if(cl<s200)miss.push('היא מתחת לממוצע 200 יום, הקו שמבדיל בין מגמה עולה ליורדת לטווח ארוך.');
 const none=good[0].startsWith('אין כרגע');$('hSimple').innerHTML=[[none?'n':'g','מה טוב',good[0]],['m','מה עוד חסר',miss[0].split('. ')[0]+'.']].map(([k,b,t])=>`<div class="sr ${k}">${SYM_I[k]||'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M6 10h8" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></svg>'}<p><b>${b}</b><span>${esc(t)}</span></p></div>`).join('');
 {const pv=D.bars.at(-2)[4],ch=(LV.cur/pv-1)*100;$('hSym').textContent=LV.sym;{const h=$('hLogo'),x=LV.sym;h.className='hlogo tilt'+(LOGO[x]&&LOGO[x][1]?' dk':'')+(LOGO[x]?'':' txt');h.innerHTML=LOGO[x]?logoImg(x)+'<i class="gl3"></i>':`<b>${esc(x.replace('-USD','').slice(0,4))}</b><i class="gl3"></i>`;if(!RM)h.animate([{transform:'perspective(500px) rotateY(-70deg) scale(.7)',opacity:0},{transform:'perspective(500px) rotateY(8deg) scale(1.04)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:560,easing:'cubic-bezier(.2,.9,.25,1)'})}$('hName').textContent=LV.name;$('hPx').textContent=f2(LV.cur);$('hCh').textContent=(ch>=0?'+':'−')+Math.abs(ch).toFixed(2)+'%';$('hCh').className='pill num '+(ch>=0?'up':'dn')}
 rangeViz();
 $('ftDate').textContent=`נתונים: ${LV.name} (${LV.sym}), מחירים יומיים עד ${fd(LV.date)}${LV.src==='live'?' (נתונים חיים)':' (נתונים שמורים)'}. `;
}
function genSteps(){
 const B=D.bars,n=B.length,T0=B.map(b=>b[0]),st=[],add=(t,a,b,h,p,c)=>st.push([t,a,b,h,p,c]);
 const at=t=>{const i=T0.indexOf(t);return i<0?n-1:i},back=(t,k)=>T0[Math.max(0,at(t)-k)],fwd=(t,k)=>T0[Math.min(n-1,at(t)+k)];
 const top=D.top,prevMaj=D.major.filter(p=>p.k==='H'&&p.t<top.t).at(-1);
 add(top.t,back(top.t,10),fwd(top.t,10),`שיא אחרון: ${f2(top.p)}`,prevMaj&&prevMaj.p>top.p?`המניה לא הצליחה לעבור את השיא הקודם (${f2(prevMaj.p)}). זה היה סימן ראשון לחולשה.`:'זה המחיר הכי גבוה של המניה ב-200 הימים האחרונים.',C.dn);
 const ev=D.events.filter(e=>e.t>top.t),bot=D.fib_down.b,chDn=ev.find(e=>e.d<0);
 if(chDn)add(chDn.t,back(chDn.t,12),fwd(chDn.t,8),chDn.k==='CHoCH'?'המגמה התהפכה למטה':'שבירה למטה',`המניה נסגרה מתחת לשפל הקודם (${f2(chDn.p)}).${chDn.k==='CHoCH'?' מכאן היא עברה ממגמה עולה למגמה יורדת.':''}`,'#fff');
 const dns=ev.filter(e=>e.d<0&&e!==chDn&&e.t<=bot.t);
 if(dns.length>=2)add(dns[0].t,dns[0].t,dns.at(-1).t,'ירידה מדרגה אחרי מדרגה',`${dns.slice(0,6).map(e=>Math.round(e.p)).join(', ')}: כל רצפה נשברה אחת אחרי השנייה, וכל עלייה קטנה נעצרה נמוך מהקודמת.`,C.dn);
 const drop=(bot.p/top.p-1)*100;
 if(bot.t>top.t&&drop<-8){const z=D.zones.find(z=>z.first<bot.t&&bot.p>=z.lo*.97&&bot.p<=z.hi*1.03);
  add(bot.t,back(bot.t,8),fwd(bot.t,4),`התחתית: ${f2(bot.p)}`,`ירידה של ${(-drop).toFixed(0)}% מהשיא.`+(z?` המניה עצרה באזור שבו היא עצרה גם בעבר (\u2066${f2(z.lo)}–${f2(z.hi)}\u2069).`:''),C.up)}
 const upEv=D.events.find(e=>e.d>0&&e.t>bot.t&&bot.t>top.t);
 if(upEv)add(upEv.t,back(upEv.t,8),fwd(upEv.t,4),upEv.k==='CHoCH'?'סימן ראשון לעלייה':'שבירה למעלה',`המניה עלתה מעל השיא הקטן האחרון (${f2(upEv.p)}).`+(dns.length+(chDn?1:0)>=2?` אחרי ${dns.length+(chDn?1:0)} שבירות למטה, זו הפעם הראשונה שהיא שוברת למעלה.`:''),'#fff');
 const m=D.tl_main;if(m&&m.brk&&m.brk>top.t)add(m.brk,back(m.brk,6),fwd(m.brk,6),'יציאה מהקו היורד','המניה נסגרה מעל הקו שהוביל את הירידה. זה סימן שקצב הירידה נשבר.',C.tl);
 if(D.dbl)add(D.dbl.b.t,D.dbl.a.t,fwd(D.dbl.b.t,2),'בדיקה חוזרת שעברה בהצלחה',`המניה ירדה שוב ל-${f2(D.dbl.b.p)}, אבל לא שברה את התחתית (${f2(D.dbl.a.p)}). שתי תחתיות כמעט באותו גובה נקראות Double bottom, וזה סימן חיובי.`,C.up);
 add(LV.date,D.base.t,LV.date,`איפה אנחנו עכשיו: ${f2(LV.cur)}`,`בין ${f2(LV.low)} ל-${f2(LV.up)}. מעל ${f2(LV.up)} היעד לפי הגרף הוא בערך ${f2(LV.tgt)}. מתחת ל-${f2(LV.dn)} התמונה מתקלקלת.`,C.ac);
 const seen=new Set();return st.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).filter(x=>{const k=x[0]+x[3];if(seen.has(k))return false;seen.add(k);return true});
}
function sides(){
 const B=D.bars,cl=B[B.length-1][4],prev=B[B.length-2][4],lo52=Math.min(...B.slice(-252).map(b=>b[3])),hi52=Math.max(...B.slice(-252).map(b=>b[2]));
 const pl=(cl-ENTRY)*QTY;
 const K=[[f2(cl),`סגירה ${fd(LV.date).slice(0,5)} · <span class="${cl>=prev?'pos':'neg'}">${cl>=prev?'+':''}${((cl/prev-1)*100).toFixed(2)}%</span>`],
  QTY?[(pl>=0?'+$':'−$')+Math.abs(pl).toFixed(2),`הפוזיציה שלך · ${QTY} × ${f2(ENTRY)}`]:[String(SZ.shares||0),`מניות בסיכון 1% מהתיק`],
  ['+'+((cl/lo52-1)*100).toFixed(1)+'%',`מהשפל השנתי ${f2(lo52)}`],['−'+((1-cl/hi52)*100).toFixed(1)+'%',`מהשיא השנתי ${f2(hi52)}`],
  [f2(LV.up),'מחיר פריצה · עוד '+(((LV.up/cl)-1)*100).toFixed(1)+'% למעלה'],[f2(D.atr),'תזוזה ביום רגיל ($) · סטופ מוצע '+f2(SZ.stop||0)]];
 $('kpis').innerHTML=K.map(([b,s])=>{const m=String(b).match(/^([^\d]*)([\d.]+)(.*)$/);return `<div class="kpi"><b${m?` data-n="${m[2]}" data-p="${esc(m[1])}" data-s="${esc(m[3])}"`:''}>${esc(b)}</b><span>${s}</span></div>`}).join('');
 if(!RM)$('kpis').querySelectorAll('[data-n]').forEach(e=>countUp(e,1000));

 const steps=genSteps();
 $('steps').innerHTML=steps.map((s,i)=>`<li style="--c:${s[5]}"><button id="st${i}" data-a="${s[1]}" data-b="${s[2]}"><span class="d">${s[0].split('-').reverse().join('.')}</span><h3>${esc(s[3])}</h3><p>${esc(s[4])}</p></button></li>`).join('');

 // confluence ladder
 const cl50=sma(B.map(b=>b[4]),50).at(-1),cl20=sma(B.map(b=>b[4]),20).at(-1),cl150=sma(B.map(b=>b[4]),150).at(-1),cl200=sma(B.map(b=>b[4]),200).at(-1);
 const W=weekly(B).map(b=>b[4]),w150=sma(W,150).at(-1),w50=sma(W,50).at(-1),w20=sma(W,20).at(-1);
 const n=B.length,TO=D.tl_outer,i0=TO?B.findIndex(b=>b[0]===TO.a.t):-1,i1=TO?B.findIndex(b=>b[0]===TO.b.t):-1;
 const outerNow=TO&&i1>i0?TO.a.p+(TO.b.p-TO.a.p)/(i1-i0)*(n-1-i0):0;
 const L=[];const add=(p,s)=>L.push({p,s});
 D.fib_down.lv.forEach(l=>add(l.p,'Fib '+l.r));D.fib_up&&D.fib_up.lv.forEach(l=>add(l.p,'Fib קצר '+l.r));
 add(D.vp.poc,'POC');add(D.vp.vah,'VAH');add(D.vp.val,'VAL');
 add(cl20,'SMA20');add(cl50,'SMA50');add(cl150,'SMA150');add(cl200,'SMA200');add(w150,'SMA150 שבועי');add(w50,'SMA50 שבועי');add(w20,'SMA20 שבועי');
 add(D.base.hi,'תקרת בסיס');add(D.base.lo,'שפל הדשדוש');if(LV.dn>LV.low*1.003)add(LV.dn,'Higher Low');add(D.mm,'Measured move');D.dbl&&add(D.dbl.target,'יעד Double bottom');
 if(outerNow>0)add(outerNow,'ערוץ עליון');if(SZ.stop>0)add(SZ.stop,'סטופ ATR');D.gaps.forEach(q=>add((q.lo+q.hi)/2,'גאף'));
 D.zones.filter(z=>z.n>=6).forEach(z=>add((z.lo+z.hi)/2,`אזור ${z.n} נגיעות`));
 const pts=L.filter(x=>x.p>cl*.6&&x.p<cl*1.6).sort((a,b)=>a.p-b.p),cls=[];
 pts.forEach(x=>{const c=cls.at(-1);if(c&&x.p<=c.lo*1.022){c.m.push(x);c.hi=x.p}else cls.push({lo:x.p,hi:x.p,m:[x]})});
 const top=cls.filter(c=>c.m.length>=2).map(c=>({p:c.m.reduce((s,x)=>s+x.p,0)/c.m.length,m:c.m})).concat([{p:cl,now:1,m:[]}]).sort((a,b)=>b.p-a.p);
 const mx=Math.max(...top.map(c=>new Set(c.m.map(x=>x.s.replace(/ .*/,''))).size||0));
 $('ladder').innerHTML=top.map(c=>{if(c.now)return `<div class="row now"><span class="p">${f2(c.p)}</span><div class="bar"><em>מחיר נוכחי</em></div><span class="pl">${QTY?'±$0':'0%'}</span></div>`;
  const k=c.m.length,col=c.p>cl?C.dn:C.up;return `<div class="row" style="--i:${top.indexOf(c)}"><span class="p">${f2(c.p)}</span><div class="bar" title="${esc(c.m.map(x=>x.s+' '+f2(x.p)).join(' · '))}"><s style="--c:${col};width:${Math.min(100,k/Math.max(4,mx)*100)}%"></s><em>${k} · ${esc(c.m.map(x=>x.s).join(', '))}</em></div><span class="pl ${c.p>=ENTRY?'pos':'neg'}">${plTxt(c.p)}</span></div>`}).join('');

 // historical bases
 const R=D.ranges,up=R.filter(r=>r.brk==='up').length;$('histT').textContent=R.length?`בפעמים הקודמות שהמניה דשדשה: ${up} מתוך ${R.length} יצאו למעלה`:'אין דשדושים ארוכים קודמים להשוואה';
 const mm=Math.max(1,...R.map(r=>Math.abs(r.move)));
 $('hist').innerHTML=R.slice().reverse().map(r=>{const c=r.brk==='up'?C.up:r.brk==='down'?C.dn:C.mu,w=Math.abs(r.move)/mm*50;
  return `<div class="hr" style="--i:${R.length-R.indexOf(r)}"><span class="d">${r.t.slice(0,7)} → ${r.t2.slice(0,7)}</span><div class="bar" title="\u2066${f2(r.lo)}–${f2(r.hi)}\u2069, ${r.len} ימים"><s style="background:${c};${r.move>=0?'left:50%':'right:50%'};width:${w}%"></s></div><b style="color:${c}">${r.move>0?'+':''}${r.move}%</b></div>`}).join('')+
  `<p class="note">ירוק = המניה יצאה למעלה, והמספר הוא כמה היא עלתה. אדום = היא יצאה למטה, והמספר הוא כמה היא ירדה. הדשדוש של היום (\u2066${f2(LV.low)}–${f2(LV.up)}\u2069, ${D.base.bars} ימים) לא נכלל, כי הוא עוד לא נגמר.</p>`;

 const C0=B.map(b=>b[4]),s20=Engine.smaArr(C0,20).at(-1),nb0=D.zones.filter(z=>z.hi<LV.low*.99).sort((a,b)=>b.hi-a.hi)[0],nb=nb0?`\u2066${f2(nb0.lo)}–${f2(nb0.hi)}\u2069`:f2(LV.low*.9);
 const way=LV.levels.filter(l=>l.p>LV.up*1.005&&l.p<LV.tgt*.995).slice(0,2).map(l=>f2(l.p)),mid=+((LV.dn+LV.up)/2).toFixed(2),bc=S.rel.btc60.corr;
 const SC=[['עולה','pos',LV.tgt,[`המניה נסגרת מעל ${f2(LV.up)}, עדיף ביום עם הרבה מסחר`,way.length?`עצירות אפשריות בדרך: ${way.join(', ואחריה ')}`:'אין הרבה עצירות בדרך עד היעד',`היעד לפי הגרף: בערך ${f2(LV.tgt)}`,`אם היא חוזרת מתחת ל-${f2(LV.up*.97)}, התרחיש הזה נחלש`]],
  ['נשארת באמצע','acc',mid,[`עוד כמה שבועות בין ${f2(LV.dn)} ל-${f2(LV.up)}`,`ממוצע 20 יום (${f2(s20)}) יכול לעצור ירידות קטנות`,R.length?`בעבר של ${LV.sym}, ${up} מתוך ${R.length} דשדושים ארוכים יצאו למעלה`:'דשדוש ארוך יותר מוביל לרוב לתנועה גדולה יותר']],
  ['יורדת','neg',LV.low,[`המניה נסגרת מתחת ל-${f2(LV.dn)}, והסימן החיובי מתבטל`,`מתחת ל-${f2(LV.low)} הרצפה הבאה בערך ${nb}`,Math.abs(bc)>=.4?`ירידה חדה של ביטקוין מגדילה את הסיכון (הקשר ביניהם: ${bc})`:'ירידה של כל השוק (QQQ) מגדילה את הסיכון']]];
 const PR=[S.mc.first2.up,S.mc.first2.none,S.mc.first2.down];
 $('sc').innerHTML=SC.map(([h,c,p,li],k)=>`<div class="card"><h3>${esc(h)} · <span class="${c}">${PR[k].toFixed(0)}%</span></h3><div class="big ${c}">${plTxt(p)}</div><span class="note">${QTY?`אם תמכור ב-${f2(p)} · ${QTY} מניות`:`מחיר ${f2(p)} · שינוי מהיום`}</span><ul>${li.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
}

function pb(id,lid,parts){$(id).innerHTML=parts.filter(p=>p[1]>0).map(([n,v,c])=>`<div style="width:${v}%;background:${c}" title="${esc(n)}">${v>=9?`<span data-n="${v.toFixed(0)}">${v.toFixed(0)}%</span>`:''}</div>`).join('');
 $(lid).innerHTML=parts.map(([n,v,c])=>`<span><b style="color:${c}" data-n="${v.toFixed(1)}">${v.toFixed(1)}%</b> ${esc(n)}</span>`).join('');growIn($(id),'div','X',120);onReveal($(lid),()=>$(lid).querySelectorAll('[data-n]').forEach(e=>countUp(e,1100)))}
function score(){
 const B=D.bars,C0=B.map(b=>b[4]),cl=C0.at(-1),sm=n=>Engine.smaArr(C0,n).at(-1),s20=sm(20),s50=sm(50),s200=sm(200);
 const trend=(cl>s20?5:0)+(cl>s50?8:0)+(cl>s200?8:0)+(s50>s200?4:0);
 let ag=0,al=0;for(let i=1;i<=14;i++){const d=C0[i]-C0[i-1];ag+=Math.max(d,0);al+=Math.max(-d,0)}ag/=14;al/=14;
 for(let i=15;i<C0.length;i++){const d=C0[i]-C0[i-1];ag=(ag*13+Math.max(d,0))/14;al=(al*13+Math.max(-d,0))/14}
 const rsi=al?100-100/(1+ag/al):100,mom=Math.round(Math.max(0,Math.min(25,rsi<=70?(rsi-30)/40*25:25-(rsi-70)*1.2)));
 let uv=0,tv=0;B.slice(-20).forEach((b,i,a)=>{const pc=i?a[i-1][4]:B[B.length-21][4];tv+=b[5]||0;if(b[4]>=pc)uv+=b[5]||0});
 const vr=tv?uv/tv:.5,vol=Math.round(Math.max(0,Math.min(25,(vr-.3)/.4*25)));
 const hb=S.base_rate.h60,hn=hb.n||0,ha=S.base_all.h60.pup,hw=hn/(hn+30),hp=hn?hw*hb.pup+(1-hw)*ha:ha,odd=Math.round(Math.max(0,Math.min(25,12.5+(hp-ha)/20*12.5)));
 const tot=trend+mom+vol+odd,lvl=tot>=65?['חזקה','#30d158']:tot>=45?['ניטרלית','#ff9f0a']:['חלשה','#ff453a'];
 const F=[['מגמה',trend,'#30d158',cl>s200?(s50>s200?'מעל כל הממוצעים':'מעל ממוצע 200'):cl>s50?'מעל ממוצע 50 בלבד':'מתחת לממוצעים'],
  ['מומנטום',mom,'#64d2ff',`RSI ${rsi.toFixed(0)}${rsi>70?' · חם מדי':rsi<35?' · חלש':''}`],
  ['נפח',vol,'#bf5af2',`${(vr*100).toFixed(0)}% מהנפח בימי עלייה`],
  ['עבר דומה',odd,'#ff9f0a',hn?`${hb.pup.toFixed(0)}% עלו תוך 3 ח׳ · רגיל ${ha.toFixed(0)}% · ${hn} מקרים`:'אין מספיק מקרים דומים']];
 $('scN').textContent=tot;$('scN').style.color=lvl[1];$('score').style.setProperty('--sc',lvl[1]);$('scL').textContent=`${LV.sym} ${lvl[0]} עכשיו`;
 $('scR').setAttribute('aria-label',`ציון ${tot} מתוך 100. `+F.map(f=>`${f[0]} ${f[1]} מתוך 25`).join(', '));
 const R=[46,36,26,16],W=8.5;
 $('scR').innerHTML=`<svg viewBox="0 0 108 108">${F.map((f,i)=>{const r=R[i],c=2*Math.PI*r;return `<circle cx="54" cy="54" r="${r}" fill="none" stroke="${f[2]}" stroke-opacity=".2" stroke-width="${W}"/><circle class="sr${i}" cx="54" cy="54" r="${r}" fill="none" stroke="${f[2]}" stroke-width="${W}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-Math.max(.02,f[1]/25))}" transform="rotate(-90 54 54)"/>`}).join('')}</svg>`;
 if(!RM)F.forEach((f,i)=>{const c=2*Math.PI*R[i];$('scR').querySelector('.sr'+i).animate([{strokeDashoffset:c},{strokeDashoffset:c*(1-Math.max(.02,f[1]/25))}],{duration:1100,delay:i*90,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})});
 $('scList').innerHTML=F.map(f=>`<li style="--c:${f[2]};--p:${(f[1]/25).toFixed(3)}"><i style="background:${f[2]}"></i><b>${f[0]}</b><span class="num">${f[1]}/25</span><s class="bar" aria-hidden="true"></s><em>${esc(f[3])}</em></li>`).join('');
}
function probs(){
 const m=S.mc,br=S.base_rate,ba=S.base_all,an=S.analogs;
 $('probT').textContent=`הסיכויים של ${LV.sym}`;
 $('q1').textContent=`מה יקרה קודם: המניה תעלה ל-${f2(LV.up)} או תרד ל-${f2(LV.dn)}?`;$('q2').textContent=`בשלושת החודשים הקרובים: תגיע ל-${f2(LV.tgt)} או תרד ל-${f2(LV.low)}?`;
 $('probL').textContent=`${m.n.toLocaleString('en')} עתידים אפשריים, מתנודות אמיתיות של השנה. הסימולציה בודקת רק מרחק ותנודתיות, לא אם המניה חזקה. הערכה, לא נבואה.`;
 {const pu=m.first.up,R=44,Cc=2*Math.PI*R,col=pu>=55?'#30d158':pu<=45?'#ff453a':'#ff9f0a';$('ring').innerHTML=`<svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="${R}" fill="none" stroke="rgba(118,118,128,.24)" stroke-width="12"/><circle class="rg" cx="55" cy="55" r="${R}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Cc}" stroke-dashoffset="${Cc*(1-pu/100)}" transform="rotate(-90 55 55)"/><text x="55" y="61" text-anchor="middle" fill="#f5f5f7" font-size="24" font-weight="700" font-family="-apple-system,system-ui,sans-serif">${pu.toFixed(0)}%</text></svg><span>ל-${f2(LV.up)} קודם</span>`;
  const rg=$('ring').querySelector('.rg');if(!RM)rg.animate([{strokeDashoffset:Cc},{strokeDashoffset:Cc*(1-pu/100)}],{duration:1200,easing:'cubic-bezier(.2,.8,.2,1)'})}
 pb('pb1','pl1',[[`עולה ל-${f2(LV.up)} קודם`,m.first.up,C.up],...(m.first.none>=.5?[['לא מגיעה לאף אחד',m.first.none,'#636366']]:[]),[`יורדת ל-${f2(LV.dn)} קודם`,m.first.down,C.dn]]);
 pb('pb2','pl2',[[`מגיעה ל-${f2(LV.tgt)} קודם`,m.first2.up,C.up],['לא מגיעה לאף אחד',m.first2.none,'#636366'],[`יורדת ל-${f2(LV.low)} קודם`,m.first2.down,C.dn]]);
 const rows=[['סימולציה במחשב',m.pup[20],m.pup[60],'',C.mine],
  [`מצבים דומים בעבר (${br.n} פעמים)`,br.h20.pup,br.h60.pup,br.rule,C.ac],
  ...(an?[[`גרפים שנראו אותו דבר (${an.items.length})`,an.up20,an.up60,'',C.fib]]:[]),
  [`סתם יום רגיל מאז ${(D.bars[200]||D.bars[0])[0].slice(0,4)}`,ba.h20.pup,ba.h60.pup,'',C.mu]];
 const mv=(l,v,c)=>{v=Math.round(+v);return `<div class="mv"><span>${l}</span><div class="b"><s style="width:${v}%;background:${c}"></s><i></i></div><b class="${v>=55?'pos':v<=45?'neg':''}">${v}%</b></div>`};$('meth').innerHTML=rows.map(([n,a,b,t,c],i)=>`<div class="mr2" style="--i:${i};--c:${c}"><div class="mn" title="${esc(t)}">${esc(n)}</div>${mv('אחרי חודש',a,c)}${mv('אחרי 3 חודשים',b,c)}</div>`).join('')+
  `<p class="note">"מצבים דומים" = פעמים שהמניה הייתה במצב כמו היום: ${esc(br.rule)}. במקרה האמצעי היא עלתה <span class="num">${br.h60.med>0?'+':''}${br.h60.med}%</span> אחרי 3 חודשים. רק ${br.n} מקרים, אז זה רמז ולא הוכחה. הקו המקווקו באמצע = 50%, כמו הטלת מטבע. הסימולציה מנטרלת את המגמה בכוונה, לכן היא תמיד קרובה ל-50%.</p>`;
 const cl=D.bars.at(-1)[4],lv=m.touch.slice().sort((a,b)=>b.p-a.p),names=Object.fromEntries(LV.levels.map(l=>[l.p,l.name]));
 let done=false;$('touch').innerHTML=`<div class="tr mhead"><span>מחיר</span><span>תוך חודש</span><span>תוך 3 חודשים</span><span>${QTY?'הרווח שלך':'שינוי מהמחיר'}</span></div>`+lv.map(t=>{let pre='';if(!done&&t.p<cl){done=true;pre=`<div class="tr now"><span class="p">${f2(cl)}</span><span>מחיר נוכחי</span><span></span><span></span></div>`}
  const c=t.p>cl?C.up:C.dn;return pre+`<div class="tr" style="--i:${lv.indexOf(t)}"><span class="p" title="${esc(names[t.p]||'')}">${f2(t.p)}<small style="display:block;color:var(--mu);font-size:12px;font-family:Heebo,sans-serif">${esc(names[t.p]||'')}</small></span><div class="b"><s style="width:${t.t20}%;background:${c}"></s><em data-n="${t.t20}">${t.t20}%</em></div><div class="b"><s style="width:${t.t60}%;background:${c}"></s><em data-n="${t.t60}">${t.t60}%</em></div><span class="num ${t.p>=ENTRY?'pos':'neg'}" style="text-align:left">${plTxt(t.p)}</span></div>`}).join('');
}
function probsAnim(){growIn($('meth'),'.b s');growIn($('touch'),'.b s','X',25)}
function explain(){
 const W=320,H=180,NS=t=>`<text`;
 const sc=(lo,hi,t=14,b=H-14)=>v=>b-(b-t)*(v-lo)/(hi-lo);
 const P=pts=>pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
 const T=(x,y,txt,k,c='#c7c7cc',a='start',sz=12,w=400)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${c}" font-size="${sz}" font-weight="${w}" text-anchor="${a}" font-family="Heebo,Space Grotesk,sans-serif" stroke="#000000" stroke-width="3" paint-order="stroke" stroke-linejoin="round" data-k="${k}">${txt}</text>`;
 const L=(x1,y1,x2,y2,c,k,dash='',w=1.5,cls='')=>`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}" fill="none" ${dash?`stroke-dasharray="${dash}"`:''} data-k="${k}" ${cls?`class="${cls}"`:''}/>`;
 const AR=(x,y1,y2,c,k)=>{const d=y2<y1?1:-1;return `<path d="M${x} ${y1}L${x} ${y2}M${x-5} ${y2+6*d}L${x} ${y2}L${x+5} ${y2+6*d}" stroke="${c}" stroke-width="2" fill="none" data-k="${k}" class="dr" data-dur="600"/>`};
 const iso=v=>`\u2066${v}\u2069`;
 const bars=D.bars,cur=bars.at(-1)[4],up=LV.up,dn=LV.dn,low=D.base.lo,hiB=D.base.hi,mm=D.mm,sym=LV.sym,own=QTY>0;
 const CARDS=[
 {t:'מה זה "בסיס"?',b(){const B=bars.slice(-130),bi=Math.max(1,B.findIndex(b=>b[0]>=D.base.t)),lo=Math.min(...B.map(b=>b[3]))*.96,hi=Math.max(...B.map(b=>b[2]))*1.03,y=sc(lo,hi),x=i=>10+i*(W-70)/(B.length-1),pts=B.map((b,i)=>[x(i),y(b[4])]);
   const mx=B.reduce((a,b,i)=>b[2]>B[a][2]?i:a,0),xr=x(B.length-1);
   return{svg:`<path d="${P(pts.slice(0,bi+1))}" stroke="#ff453a" stroke-width="2" fill="none" data-k="1" class="dr" data-dur="1400"/>`+T(x(mx)+4,y(B[mx][2])+4,iso(f2(B[mx][2])),1,'#8e8e93')+
   `<path d="${P(pts.slice(bi))}" stroke="#f5f5f7" stroke-width="2" fill="none" data-k="2" class="dr" data-dur="1200"/>`+
   `<rect x="${x(bi)-3}" y="${y(hiB)}" width="${xr-x(bi)+6}" height="${y(low)-y(hiB)}" rx="4" fill="rgba(100,210,255,.12)" stroke="#64d2ff" stroke-dasharray="4 3" data-k="3"/>`+T(xr+8,y(hiB)+4,iso(f2(hiB)),3,'#64d2ff')+T(xr+8,y(low)+4,iso(f2(low)),3,'#64d2ff')+
   AR(xr-8,y(hiB)-4,y(hiB)-34,'#30d158',4)+AR(xr-22,y(low)+4,Math.min(H-4,y(low)+26),'#ff453a',4)+T(xr-15,y(hiB)-38,'?',4,'#f5f5f7','middle',16,700),
   caps:[(()=>{const a=B[0][4],b=B[bi][4],ch=(b/a-1)*100;return `לפני כן המניה ${ch<0?'ירדה':'עלתה'} מ-${f2(a)} ל-${f2(b)}. זה ${ch<0?'ירידה':'עלייה'} של ${Math.abs(ch).toFixed(0)}%.`})(),`ואז היא התחילה לזוז הצידה, בין ${f2(low)} ל-${f2(hiB)}.`,'האזור הזה נקרא "בסיס". הקונים והמוכרים בערך שווים, ואף צד לא מנצח.','כשהמניה יוצאת מהקופסה רואים מי ניצח. למעלה = הקונים, למטה = המוכרים.']}}},
 {t:'שפל גבוה יותר (Higher Low)',b(){const B=bars.slice(-60),lo=Math.min(...B.map(b=>b[3]))*.98,hi=Math.max(...B.map(b=>b[2]))*1.01,y=sc(lo,hi,14,H-30),x=i=>12+i*(W-80)/(B.length-1);
   const i1=B.reduce((a,b,i)=>b[3]<B[a][3]?i:a,0);let i2=B.findIndex((b,i)=>i>i1+2&&Math.abs(b[3]-dn)<dn*.004);if(i2<0)i2=B.reduce((a,b,i)=>i>i1+5&&(a<0||b[3]<B[a][3])?i:a,-1);if(i2<0)i2=B.length-1;
   const a=B[i1][3],c=B[i2][3],xe=x(B.length-1);
   return{svg:`<path d="${P(B.map((b,i)=>[x(i),y(b[4])]))}" stroke="#f5f5f7" stroke-width="2" fill="none" data-k="1" class="dr" data-dur="1500"/>`+
   `<circle cx="${x(i1)}" cy="${y(a)}" r="6" fill="#ff453a" data-k="2"/>`+T(x(i1),y(a)+16,iso(f2(a)),2,'#ff453a','middle')+
   `<circle cx="${x(i2)}" cy="${y(c)}" r="6" fill="#30d158" data-k="3"/>`+T(x(i2),y(c)+16,iso(f2(c)),3,'#30d158','middle')+
   L(x(i1),y(a),x(i2)+20,y(a),'#ff453a',4,'3 3',1)+AR(x(i2)+14,y(a)-1,y(c)-2,'#30d158',4)+T(x(i2)-10,y(c)-14,'גבוה יותר',4,'#30d158','end',12,700)+
   L(x(i2),y(c),xe+60,y(c),'#ffd60a',5,'5 4',1.5)+T(W-6,y(c)-8,'קו אזהרה',5,'#ffd60a','end',12,700),
   caps:['זה הגרף של 3 החודשים האחרונים.',`קודם המניה ירדה עד ${f2(a)}. זו התחתית.`,`אחר כך היא ירדה שוב, אבל עצרה ב-${f2(c)}, קצת יותר גבוה.`,'שפל שני גבוה יותר אומר שהמוכרים נחלשים. הקונים נכנסו מוקדם יותר.',`אם המניה תיסגר מתחת ל-${f2(c)}, הסימן הטוב הזה מתבטל.`]}}},
 {t:`פריצה ויעד: איך מחשבים ${f2(mm)}`,b(){const y=sc(low*.9,mm*1.04),x0=18,x1=190,B=bars.slice(-30),x=i=>x0+i*(x1-x0)/(B.length-1),h=(hiB-low);
   return{svg:`<rect x="${x0-4}" y="${y(hiB)}" width="${x1-x0+8}" height="${y(low)-y(hiB)}" rx="4" fill="rgba(100,210,255,.10)" stroke="#64d2ff" stroke-dasharray="4 3" data-k="1"/>`+`<path d="${P(B.map((b,i)=>[x(i),y(b[4])]))}" stroke="#f5f5f7" stroke-width="1.8" fill="none" data-k="1" class="dr"/>`+
   T(x0,y(hiB)-5,iso(f2(hiB)),1,'#64d2ff')+T(x0,y(low)+14,iso(f2(low)),1,'#64d2ff')+
   `<path d="M${x1-14} ${y(hiB)+3}L${x1-14} ${y(low)-3}M${x1-19} ${y(hiB)+9}L${x1-14} ${y(hiB)+3}L${x1-9} ${y(hiB)+9}M${x1-19} ${y(low)-9}L${x1-14} ${y(low)-3}L${x1-9} ${y(low)-9}" stroke="#ffd60a" stroke-width="2" fill="none" data-k="2" class="dr" data-dur="700"/>`+T(x1-20,(y(hiB)+y(low))/2+4,iso(f2(h)),2,'#ffd60a','end',13,700)+
   `<path d="M${x1} ${y(cur)}C${x1+20} ${y(cur)} ${x1+22} ${y(hiB)+6} ${x1+36} ${y(hiB*1.03)}" stroke="#64d2ff" stroke-width="2" stroke-dasharray="4 3" fill="none" data-k="3"/>`+`<circle cx="${x1+36}" cy="${y(hiB*1.03)}" r="4" fill="#64d2ff" data-k="3"/>`+
   `<rect x="${x1+46}" y="${y(mm)}" width="70" height="${y(hiB)-y(mm)}" rx="4" fill="rgba(48,209,88,.12)" stroke="#30d158" stroke-dasharray="4 3" data-k="4" class="gy" data-o="bottom"/>`+AR(x1+81,y(hiB)-3,y(mm)+3,'#30d158',4)+T(x1+116,y(mm)-6,iso(f2(mm)),4,'#30d158','end',14,700),
   caps:[`המניה תקועה בקופסה בין ${f2(low)} ל-${f2(hiB)}.`,`גובה הקופסה: ${f2(hiB)} פחות ${f2(low)} = ${f2(h)} דולר.`,`נניח שהמניה פורצת מעל ${f2(hiB)}...`,`סוחרים "מעתיקים" את גובה הקופסה למעלה: ${f2(hiB)} + ${f2(h)} = ${f2(mm)}. זה יעד אפשרי, לא הבטחה.`]}}},
 {t:'איך המחשב מחשב את הסיכוי',b(){const y=sc(dn*.95,up*1.04),X0=14,HZ=30,dx=(W-64)/HZ,pool=S.mc.pool;let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
   const paths=[];let nu=0,nd=0;for(let k=0;k<30;k++){let p=cur,pts=[[X0,y(cur)]],res=0,d=0;while(d<HZ&&!res){const st=Math.floor(rnd()*(pool.length-5));for(let j=0;j<5&&d<HZ;j++){d++;p*=Math.exp(pool[st+j]);if(p>=up){p=up;res=1}else if(p<=dn){p=dn;res=-1}pts.push([X0+d*dx,y(p)]);if(res)break}}
    res>0?nu++:res<0?nd++:0;paths.push([pts,res])}
   const col=r=>r>0?'rgba(48,209,88,.8)':r<0?'rgba(255,69,58,.8)':'rgba(142,142,147,.6)';const pu=S.mc.first.up.toFixed(0);
   return{svg:L(X0,y(up),W-6,y(up),'#30d158',1,'',1.5)+T(W-6,y(up)-5,iso(f2(up))+' למעלה',1,'#30d158','end',12,700)+L(X0,y(dn),W-6,y(dn),'#ff453a',1,'',1.5)+T(W-6,y(dn)+15,iso(f2(dn))+' למטה',1,'#ff453a','end',12,700)+`<circle cx="${X0}" cy="${y(cur)}" r="5" fill="#f5f5f7" data-k="1"/>`+T(X0+8,y(cur)-8,iso(f2(cur)),1,'#f5f5f7')+
   `<path d="${P(paths[0][0])}" stroke="${col(paths[0][1])}" stroke-width="2.2" fill="none" data-k="2" class="dr" data-dur="2600"/>`+
   paths.slice(1).map(([p,r],i)=>`<path d="${P(p)}" stroke="${col(r)}" stroke-width="1.1" fill="none" data-k="3" class="dr" data-dur="700" data-dl="${i*75}"/>`).join('')+
   `<rect x="${W/2-92}" y="${H/2-26}" width="184" height="52" rx="12" fill="rgba(0,0,0,.88)" stroke="#64d2ff" data-k="4"/>`+T(W/2,H/2+9,iso('20,000 × → '+pu+'%'),4,'#64d2ff','middle',22,700),
   caps:[`מתחילים מהמחיר של היום (${f2(cur)}). קו ירוק = ${f2(up)} למעלה, קו אדום = ${f2(dn)} למטה.`,'המחשב בונה "עתיד אפשרי" אחד מקפיצות אמיתיות שהמניה עשתה בשנה האחרונה, ובודק לאיזה קו הוא מגיע קודם.',`עוד 29 עתידים. מתוך 30: ${nu} הגיעו קודם למעלה (ירוק), ${nd} קודם למטה (אדום), ו-${30-nu-nd} לא הגיעו לאף קו תוך 30 יום (אפור).`,`ב-30 עתידים יש הרבה מזל. לכן המחשב עושה את זה 20,000 פעמים, ואז יוצא ${pu}% שהמניה תגיע קודם למעלה. זו הערכה, לא נבואה.`],durs:[2200,3600,3400,3000]}}},
 {t:'סטופ ויעד: כמה אני מסכן?',b(){const e=+$('cEntry').value||ENTRY,st=+$('cStop').value||SZ.stop,tg=+$('cTgt').value||LV.tgt,q=+$('cQty').value||QTY||SZ.shares||1,y=sc(Math.min(st,e)*.96,Math.max(tg,e)*1.03),xa=40,xb=230,risk=(e-st)*q,rew=(tg-e)*q,rr=risk>0?rew/risk:0;
   return{svg:L(14,y(e),W-8,y(e),'#0a84ff',1,'',2)+T(W-8,y(e)-6,'קנייה '+iso(f2(e)),1,'#0a84ff','end',12,700)+
   `<rect x="${xa}" y="${y(e)}" width="${xb-xa}" height="${Math.max(1,y(st)-y(e))}" fill="rgba(255,69,58,.22)" stroke="#ff453a" data-k="2" class="gy" data-o="top"/>`+T(xb+8,y(st)+4,'סטופ '+iso(f2(st)),2,'#ff453a','start',12,700)+T((xa+xb)/2,(y(e)+y(st))/2+6,iso('−$'+risk.toFixed(0)),2,'#ff453a','middle',16,700)+
   `<rect x="${xa}" y="${y(tg)}" width="${xb-xa}" height="${Math.max(1,y(e)-y(tg))}" fill="rgba(48,209,88,.2)" stroke="#30d158" data-k="3" class="gy" data-o="bottom"/>`+T(xb+8,y(tg)+4,'יעד '+iso(f2(tg)),3,'#30d158','start',12,700)+T((xa+xb)/2,(y(e)+y(tg))/2+6,iso('+$'+rew.toFixed(0)),3,'#30d158','middle',16,700),
   caps:[`${own?'קנית':'נניח שתקנה'} ${q} מניות ב-${f2(e)}. זה הקו הכחול.`,`סטופ = מחיר שבו מוכרים כדי לעצור הפסד. אם תמכור ב-${f2(st)}, תפסיד בערך $${risk.toFixed(0)}.`,`יעד = מחיר שבו מוכרים ברווח. ב-${f2(tg)} תרוויח בערך $${rew.toFixed(0)}.`,`על כל 1$ שאתה מסכן, אפשר להרוויח ${rr.toFixed(1)}$. יחס של 2 ומעלה נחשב טוב. אפשר לשנות את המספרים במחשבון למטה.`]}}},
 {t:`למה ביטקוין משנה ל-${sym}`,b(){const be=S.rel.btc60.beta,A=16,f=t=>Math.sin(t*.09)+.45*Math.sin(t*.23+1)+.25*Math.sin(t*.51),n=60,x=i=>14+i*(W-70)/n;
   const bp=[],hp=[];for(let i=0;i<=n;i++){bp.push([x(i),52-A*f(i)]);hp.push([x(i),128-Math.min(46,A*be)*f(i)])}
   const pk=bp.reduce((a,p,i)=>p[1]<bp[a][1]?i:a,0),xp=x(pk);
   return{svg:`<path d="${P(bp)}" stroke="#ff9f0a" stroke-width="2.2" fill="none" data-k="1" class="dr" data-dur="1500"/>`+T(W-6,56,'ביטקוין',1,'#ff9f0a','end',13,700)+
   `<path d="${P(hp)}" stroke="#30d158" stroke-width="2.2" fill="none" data-k="2" class="dr" data-dur="1500"/>`+T(W-6,132,iso(esc(sym)),2,'#30d158','end',13,700)+
   L(xp,52,xp,bp[pk][1],'#ff9f0a',3,'3 3',1.5)+T(xp+6,(52+bp[pk][1])/2+4,iso('10%'),3,'#ff9f0a','start',13,700)+L(xp,128,xp,hp[pk][1],'#30d158',3,'3 3',1.5)+T(xp+6,(128+hp[pk][1])/2+4,iso((be*10).toFixed(0)+'%'),3,'#30d158','start',13,700),
   caps:['זה ביטקוין עולה ויורד (ציור להמחשה, לא מחירים אמיתיים).',`זו ${sym}. ${S.rel.btc60.beta>=1?'היא זזה באותו כיוון, וחזק יותר.':S.rel.btc60.beta>0?'היא זזה באותו כיוון, אבל פחות חזק.':'היא כמעט לא מושפעת ממנו.'}`,`בחודשיים האחרונים: כשביטקוין זז 10%, ${sym} זזה בממוצע בערך ${(be*10).toFixed(0)}%. לכן כדאי לעקוב גם אחרי ביטקוין.`]}}}
 ];
 const fm=v=>Math.abs(v).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2}),q=QTY||Math.max(1,SZ.shares||1),last=bars.at(-1),nm=(LV.name||sym).replace(/,? (Inc|Corp|Corporation|Ltd|Holdings|Markets|Trust|Series 1)\.?.*$/i,'').slice(0,16),buy=own?'קנית':'נניח שתקנה';
 const Q=(x,y,w,h,fill,k,cls='',o='',extra='')=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1,w).toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" rx="3" fill="${fill}" data-k="${k}" ${cls?`class="${cls}"`:''} ${o?`data-o="${o}"`:''} ${extra}/>`;
 const BASIC=[
 {t:'מה זה בכלל מניה?',b(){const cols=20,rows=6,cw=11.4,x0=46,y0=26;let sq='',mine='';for(let i=0;i<cols*rows;i++){const x=x0+(i%cols)*cw,y=y0+Math.floor(i/cols)*cw*1.62;sq+=Q(x,y,cw-2,cw*1.62-2,'#2c2c2e',2,'','',`data-dl="${i*7}"`);if(i<Math.min(q,120))mine+=Q(x,y,cw-2,cw*1.62-2,'#0a84ff',3,'','',`data-dl="${i*22}"`)}
   return{svg:`<rect x="38" y="18" width="244" height="124" rx="12" fill="#1c1c1e" stroke="#64d2ff" data-k="1"/>`+T(160,78,iso(esc(nm)),1,'#f5f5f7','middle',nm.length>11?18:24,700).replace('data-k="1"','data-k="1" data-h="2"')+T(160,102,'החברה',1,'#8e8e93','middle',14).replace('data-k="1"','data-k="1" data-h="2"')+sq+mine+
   `<rect x="70" y="150" width="180" height="26" rx="13" fill="#0f1a16" stroke="#30d158" data-k="4"/>`+T(160,168,'חלק אחד = '+iso(f2(cur)+'$'),4,'#30d158','middle',14,700),
   caps:[`${nm} היא חברה (בגרף: ${sym}). כל אחד יכול לקנות חתיכה קטנה ממנה.`,'את החברה מחלקים להרבה חלקים קטנים. כל חלק נקרא "מניה". (במציאות יש מאות מיליוני חלקים.)',`${own?`קנית ${q} חלקים כאלה`:`לפי כלל ה-1% אפשר לקנות ${q} חלקים כאלה`}${q>120?' (בציור רואים רק 120)':''}. הם הכחולים. ככה נהיים בעלים של חתיכה קטנה מהחברה.`,`היום כל חלק שווה ${f2(cur)}$. כשהחברה מצליחה, אנשים מוכנים לשלם יותר על כל חלק, והמחיר עולה.`],durs:[2600,3000,3200,3000]}}},
 {t:'למה המחיר עולה ויורד?',b(){const pv=(a,nb,ns,k,h)=>{let d='';for(let i=0;i<nb;i++)d+=`<circle cx="${70+(i%4)*9}" cy="${62-Math.floor(i/4)*9}" r="3.6" fill="#30d158"/>`;for(let i=0;i<ns;i++)d+=`<circle cx="${224+(i%4)*9}" cy="${62-Math.floor(i/4)*9}" r="3.6" fill="#ff453a"/>`;
     return `<g transform="rotate(${a} 160 80)" data-k="${k}" ${h?`data-h="${h}"`:''}><path d="M64 80L256 80" stroke="#f5f5f7" stroke-width="3"/><path d="M60 70L106 70L98 80L68 80Z" fill="#2c2c2e" stroke="#30d158"/><path d="M214 70L260 70L252 80L222 80Z" fill="#2c2c2e" stroke="#ff453a"/>${d}</g>`};
   return{svg:`<path d="M160 82L146 140L174 140Z" fill="#3a3a3c"/>`.replace('/>',' data-k="1"/>')+T(84,166,'קונים',1,'#30d158','middle',15,700)+T(238,166,'מוכרים',1,'#ff453a','middle',15,700)+
    pv(0,4,4,1,2)+pv(-10,8,3,2,3)+pv(10,3,8,3,4)+AR(160,40,10,'#30d158',2).replace('data-k="2"','data-k="2" data-h="3"')+T(172,22,'המחיר עולה',2,'#30d158','start',13,700).replace('data-k="2"','data-k="2" data-h="3"')+
    AR(160,10,40,'#ff453a',3).replace('data-k="3"','data-k="3" data-h="4"')+T(172,36,'המחיר יורד',3,'#ff453a','start',13,700).replace('data-k="3"','data-k="3" data-h="4"')+pv(0,5,5,4,0),
   caps:['בכל רגע יש אנשים שרוצים לקנות (ירוק) ואנשים שרוצים למכור (אדום).','כשיש יותר קונים, הם מתחרים ביניהם ומוכנים לשלם יותר. המחיר עולה.','כשיש יותר מוכרים, הם מוכנים לקבל פחות כדי להיפטר מהמניה. המחיר יורד.','זה כל הסוד. הגרף הוא רק תיעוד של המאבק הזה בין קונים למוכרים.'],durs:[2600,3000,3000,3000]}}},
 {t:'איך קוראים "נר" בגרף',b(){const [d,o,h,l,c]=last,y=sc(l-(h-l)*.25,h+(h-l)*.25,24,H-24),g=c>=o,col=g?'#30d158':'#ff453a',dt=d.split('-').reverse().join('.');
   return{svg:T(160,16,'יום '+iso(dt),1,'#8e8e93','middle',13)+L(110,y(o),210,y(o),'#f5f5f7',2,'3 3',1)+T(104,y(o)+4,'פתיחה '+iso(f2(o)),2,'#f5f5f7','end',12,700)+
    `<path d="M160 ${y(h)}L160 ${y(l)}" stroke="${col}" stroke-width="2" data-k="3" class="dr" data-dur="900"/>`+T(168,y(h)+4,'הכי גבוה '+iso(f2(h)),3,'#c7c7cc','start',12)+T(168,y(l)+4,'הכי נמוך '+iso(f2(l)),3,'#c7c7cc','start',12)+
    Q(140,Math.min(y(o),y(c)),40,Math.max(2,Math.abs(y(c)-y(o))),col,4,'gy',g?'bottom':'top')+T(186,y(c)+4,'סגירה '+iso(f2(c)),4,col,'start',13,700),
   caps:[`כל "נר" בגרף = יום מסחר אחד. זה היום האחרון של ${sym}.`,`בבוקר המניה התחילה את היום ב-${f2(o)}. זה מחיר הפתיחה.`,`במהלך היום היא הגיעה עד ${f2(h)} למעלה ועד ${f2(l)} למטה. זה הקו הדק.`,`בסוף היום היא נסגרה ב-${f2(c)}. ${g?'ירוק = נסגרה גבוה יותר ממה שנפתחה.':'אדום = נסגרה נמוך יותר ממה שנפתחה.'} בגרף יש מאות נרות כאלה, אחד ליד השני.`]}}},
 {t:'כמה אני מרוויח עכשיו?',b(){const paid=ENTRY*q,now=cur*q,df=now-paid,y=sc(0,Math.max(paid,now)*1.12,20,H-26),g=df>=0;
   return{svg:L(30,y(0),290,y(0),'#3a3a3c',1,'',1)+Q(60,y(paid),70,y(0)-y(paid),'#0a84ff',1,'gy','bottom')+T(95,H-10,own?'שילמת':'תשלם',1,'#0a84ff','middle',13,700)+`<text x="95" y="${y(paid)-8}" fill="#0a84ff" font-size="15" font-weight="700" text-anchor="middle" stroke="#000000" stroke-width="3" paint-order="stroke" data-k="1" class="cnt" data-n="${paid.toFixed(2)}" data-p="$" data-s="">$${fm(paid)}</text>`+
    Q(190,y(now),70,y(0)-y(now),g?'#30d158':'#ff453a',2,'gy','bottom')+T(225,H-10,'שווה היום',2,g?'#30d158':'#ff453a','middle',13,700)+`<text x="225" y="${y(now)-8}" fill="${g?'#30d158':'#ff453a'}" font-size="15" font-weight="700" text-anchor="middle" stroke="#000000" stroke-width="3" paint-order="stroke" data-k="2" class="cnt" data-n="${now.toFixed(2)}" data-p="$" data-s="">$${fm(now)}</text>`+
    `<rect x="100" y="64" width="120" height="40" rx="12" fill="rgba(0,0,0,.88)" stroke="${g?'#30d158':'#ff453a'}" data-k="3"/>`+T(160,90,iso((g?'+':'−')+'$'+fm(df)),3,g?'#30d158':'#ff453a','middle',20,700)+
    `<rect x="100" y="64" width="120" height="40" rx="12" fill="#000000" stroke="#ffd60a" data-k="4"/>`+T(160,90,iso('1$ = '+q+'$'),4,'#ffd60a','middle',20,700),
   caps:[`${buy} ${q} מניות ב-${f2(ENTRY)}. ${own?'שילמת':'תשלם'} בסך הכול $${fm(paid)}.`,`היום כל מניה שווה ${f2(cur)}, אז כל ה-${q} שוות $${fm(now)}.`,`ההפרש הוא ${g?'רווח':'הפסד'} של $${fm(df)}. זה רק "על הנייר": הכסף לא סופי עד שמוכרים.`,`כל דולר שהמניה עולה = ${q}$ בשבילך. כל דולר שהיא יורדת = ${q}$ פחות.`]}}},
 {t:'מה אם המניה תזוז 10% או 20%?',b(){const v=cur*q,mx=v*.2,cx=160,sx=92/mx,rows=[[10,1],[-10,1],[20,2],[-20,2]];
   return{svg:L(cx,14,cx,H-12,'#0a84ff',1,'',1.5)+T(cx,H-2,'היום: '+iso(f2(cur)),1,'#0a84ff','middle',12,700)+
    rows.map(([p,k],i)=>{const yy=[40,108,18,130][i],w=v*Math.abs(p)/100*sx,up=p>0,col=up?'#30d158':'#ff453a',np=cur*(1+p/100);
     return Q(up?cx:cx-w,yy,w,22,up?'rgba(48,209,88,.35)':'rgba(255,69,58,.35)',k+1,'gx',up?'left':'right')+T(up?cx+w+6:cx-w-6,yy+15,iso((up?'+':'−')+'$'+Math.round(v*Math.abs(p)/100)),k+1,col,up?'start':'end',13,700)+T(up?cx+6:cx-6,yy+15,iso((up?'+':'−')+Math.abs(p)+'%'),k+1,'#f5f5f7',up?'start':'end',12,700)}).join(''),
   caps:[`כרגע המניות שלך שוות בערך $${Math.round(v).toLocaleString('en')}.`,`אם המניה עולה 10% (ל-${f2(cur*1.1)}) הן מרוויחות בערך $${Math.round(v*.1)}. אם היא יורדת 10% (ל-${f2(cur*.9)}) הן מפסידות בערך $${Math.round(v*.1)}.`,`ב-20% זה כפול: בערך $${Math.round(v*.2)} למעלה או למטה.`,`במניה כמו ${sym} זה יכול לקרות תוך כמה שבועות. כדאי להשקיע רק סכום שאפשר לחיות בשקט גם אם הוא יורד.`]}}},
 {t:'כמה המניה קופצת ביום רגיל?',b(){const B=bars.slice(-41),R=B.slice(1).map((b,i)=>(b[4]/B[i][4]-1)*100),avg=R.reduce((a,r)=>a+Math.abs(r),0)/R.length,m=Math.max(...R.map(Math.abs))*1.1,y0=H/2,s2=(H/2-16)/m,bw=(W-40)/R.length,dol=cur*q*avg/100;
   return{svg:L(14,y0,W-10,y0,'#3a3a3c',1,'',1)+R.map((r,i)=>Q(20+i*bw,r>=0?y0-r*s2:y0,bw-2,Math.abs(r)*s2,r>=0?'#30d158':'#ff453a',1,'gy',r>=0?'bottom':'top',`data-dl="${i*35}"`)).join('')+
    `<rect x="14" y="${y0-avg*s2}" width="${W-24}" height="${2*avg*s2}" fill="rgba(255,214,10,.12)" stroke="#ffd60a" stroke-dasharray="4 3" data-k="2"/>`+T(W-12,y0-avg*s2-5,'יום רגיל: '+iso('±'+avg.toFixed(1)+'%'),2,'#ffd60a','end',12,700)+
    `<rect x="80" y="${H-34}" width="160" height="28" rx="14" fill="#000000" stroke="#ffd60a" data-k="3"/>`+T(160,H-15,iso('≈ ±$'+Math.round(dol))+' ביום',3,'#ffd60a','middle',14,700),
   caps:['כל עמודה = יום אחד מ-40 הימים האחרונים. ירוק = המניה עלתה באותו יום, אדום = ירדה.',`ביום רגיל ${sym} זזה בערך ${avg.toFixed(1)}% למעלה או למטה. זה הרבה יותר ממניה "רגועה".`,`על ${q} ${own?'המניות שלך':'מניות'} זה בערך $${Math.round(dol)} ביום, לפעמים פלוס ולפעמים מינוס. זה נורמלי למניה הזאת.`,`לכן לא כדאי להיבהל מיום אדום אחד. מה שחשוב זו התמונה הגדולה: הרצפה (${f2(dn)}) והתקרה (${f2(up)}).`]}}}
 ];
 const mount=(gid,CARDS,pre)=>{$(gid).innerHTML=CARDS.map((c,i)=>`<article class="exc" id="${pre}${i}"><h3>${i+1}. ${esc(c.t)}</h3><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.t)}"></svg><p class="cap" aria-live="polite"></p><div class="exn"></div></article>`).join('');
 CARDS.forEach((c,ci)=>{const el=$(pre+ci),svg=el.querySelector('svg'),cap=el.querySelector('.cap'),nav=el.querySelector('.exn');let tm=[],cur=-1,data;
  const setup=()=>{data=c.b();svg.innerHTML=data.svg;nav.innerHTML=data.caps.map((_,k)=>`<button class="d" aria-label="שלב ${k+1}"></button>`).join('')+'<button class="rp">↻ שוב</button>';
   nav.querySelectorAll('.d').forEach((b,k)=>b.onclick=()=>jump(k));nav.querySelector('.rp').onclick=play};
  const items=k=>svg.querySelectorAll(`[data-k="${k+1}"]`);
  const hideAll=()=>svg.querySelectorAll('[data-k]').forEach(e=>{e.getAnimations().forEach(a=>a.cancel());e.style.opacity=0;e.style.strokeDasharray=''});
  const mark=k=>{cur=k;nav.querySelectorAll('.d').forEach((b,j)=>b.setAttribute('aria-current',j===k))};
  const say=(k,anim)=>{cap.textContent=data.caps[k];if(anim)cap.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:350,easing:EASE})};
  const show=(k,anim)=>{items(k).forEach(e=>{e.style.opacity=1;if(!anim)return;const dl=+e.dataset.dl||0;
    if(e.classList.contains('dr')&&e.getTotalLength){const Ln=e.getTotalLength();e.style.strokeDasharray=Ln;const a=e.animate([{strokeDashoffset:Ln},{strokeDashoffset:0}],{duration:+e.dataset.dur||1000,delay:dl,easing:'cubic-bezier(.45,0,.2,1)',fill:'backwards'});a.onfinish=()=>{e.style.strokeDasharray=''}}
    else if(e.classList.contains('gy')){e.style.transformOrigin=e.dataset.o==='top'?'top':'bottom';e.animate([{transform:'scaleY(0)'},{transform:'none'}],{duration:800,delay:dl,easing:EASE,fill:'backwards'})}
    else if(e.classList.contains('gx')){e.style.transformOrigin=e.dataset.o||'left';e.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:800,delay:dl,easing:EASE,fill:'backwards'})}
    else e.animate([{opacity:0},{opacity:1}],{duration:450,delay:dl+150,easing:'ease-out',fill:'backwards'});
    if(e.classList.contains('cnt')){const v=+e.dataset.n,t0=performance.now()+dl;const f=t=>{const p=Math.max(0,Math.min(1,(t-t0)/900)),z=1-Math.pow(1-p,3);e.textContent=e.dataset.p+fm(v*z);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}});
   svg.querySelectorAll(`[data-h="${k+1}"]`).forEach(e=>{e.getAnimations().forEach(a=>a.cancel());if(anim)e.animate([{opacity:1},{opacity:0}],{duration:350,easing:'ease-out'});e.style.opacity=0});mark(k);say(k,anim)};
  const stop=()=>{tm.forEach(clearTimeout);tm=[]};
  function play(){stop();setup();hideAll();if(RM){jump(data.caps.length-1);return}let t=0;data.caps.forEach((_,k)=>{tm.push(setTimeout(()=>show(k,true),t));t+=(data.durs?.[k])||2600})}
  function jump(k){stop();el._r=null;if(!data)setup();hideAll();for(let j=0;j<=k;j++)show(j,false);mark(k);say(k,!RM)}
  setup();if(RM||!io){jump(data.caps.length-1)}else{hideAll();mark(-1);cap.textContent=data.caps[0];onReveal(el,play)}
 })};
 if($('exBasic'))mount('exBasic',BASIC,'eb');mount('exGrid',CARDS,'ex');
}
function extra(){
 // analogs
 (extra.ro||[]).forEach(o=>o.disconnect());extra.ro=[];
 const an=S.analogs,svg=$('anSvg');
 $('anL').textContent=`בפשטות: חיפשנו בעבר של ${LV.sym} 8 תקופות שבהן הגרף נראה כמו היום, ובדקנו מה קרה בשלושת החודשים שאחריהן. הקו הלבן הוא היום. הקווים הירוקים והאדומים הם מה שקרה אז. הקו הצהוב הוא "המקרה האמצעי".`;
 if(an){
 const drawAn=()=>{const W=svg.clientWidth,H=320,pad=34,all=an.items.flatMap(a=>a.past.concat(a.fut)).concat(an.cur.map(v=>v));const lo=Math.min(...all),hi=Math.max(...all);
  const x=i=>pad+(W-pad*2)*i/100,y=v=>H-24-(H-44)*(v-lo)/(hi-lo),pth=(arr,o)=>arr.map((v,i)=>(i?'L':'M')+x(i+o).toFixed(1)+' '+y(v).toFixed(1)).join('');
  const cur=an.cur.map(v=>v-an.cur.at(-1)),ticks=[-40,-20,0,20,40,60,80,100].filter(t=>t>=lo&&t<=hi);
  svg.innerHTML=ticks.map(t=>`<line x1="${pad}" x2="${W-pad}" y1="${y(t)}" y2="${y(t)}" stroke="${t?'#1c1c1e':'#3a3a3c'}"/><text x="${W-pad+4}" y="${y(t)+4}" fill="#8e8e93" font-size="12" font-family="Space Grotesk">${t>0?'+':''}${t}%</text>`).join('')+
   `<line x1="${x(40)}" x2="${x(40)}" y1="10" y2="${H-20}" stroke="#64d2ff" stroke-dasharray="3 3"/><text x="${x(40)+4}" y="18" fill="#64d2ff" font-size="12">היום</text>`+
   an.items.map((a,i)=>`<path d="${pth(a.past.map(v=>v-a.past.at(-1)),0)}" fill="none" stroke="#636366" stroke-width="1" data-d="${i*60}"/><path d="${pth(a.fut,40)}" fill="none" stroke="${a.r60>0?'rgba(48,209,88,.55)':'rgba(255,69,58,.55)'}" stroke-width="1.2" data-d="${700+i*90}"/>`).join('')+
   `<path d="${pth(cur,0)}" fill="none" stroke="#f5f5f7" stroke-width="2.5" data-d="200"/><path d="${pth(an.med,40)}" fill="none" stroke="#ffd60a" stroke-width="3" data-d="1500" data-slow="1"/><text x="${x(100)-4}" y="${y(an.med.at(-1))-8}" text-anchor="end" fill="#ffd60a" font-size="13" font-family="Space Grotesk">חציון ⁦${an.med.at(-1)>0?'+':''}${an.med.at(-1)}%⁩</text>`};
 let anW=0;const ro1=new ResizeObserver(()=>{if(svg.clientWidth===anW)return;anW=svg.clientWidth;drawAn()});ro1.observe(svg);extra.ro.push(ro1);drawAn();drawIn(svg);
 $('anT').textContent=`אנלוגים: ${an.up60}% מהמקרים הדומים עלו אחרי 60 יום`;
 $('anList').innerHTML=an.items.map(a=>`<li><span class="num">${a.t}</span><span>דמיון ${a.score}%</span><span>20 יום: <span class="num ${a.r20>0?'pos':'neg'}">${a.r20>0?'+':''}${a.r20}%</span></span><span>60 יום: <span class="num ${a.r60>0?'pos':'neg'}">${a.r60>0?'+':''}${a.r60}%</span></span></li>`).join('')}
 // btc
 const r=S.rel;$('btcH').textContent=`ביטקוין ו-${LV.sym}`;{const bb=(lab,b)=>{const v=Math.abs(b*10),w=Math.min(100,v*5);return `<div class="bt"><span>${lab} זז 10%</span><div class="ct"><i style="width:50%;background:rgba(235,235,245,.35)"></i></div><span class="ar">→</span><div class="ct"><i style="width:${w}%;background:${v>10?'#ff9f0a':'#30d158'}"></i></div><b class="num">${esc(LV.sym)} ${v.toFixed(1)}%</b></div>`};
 $('btcL').innerHTML=bb('ביטקוין',r.btc60.beta)+bb('נאסד"ק',r.qqq60.beta)+`<p class="note">ביטקוין עכשיו: <b class="num">$${r.btc_last.toLocaleString('en')}</b></p>`}
 const bs=$('btcSvg'),drawB=()=>{const W=bs.clientWidth,H=150,rr=r.roll,x=i=>W*i/(rr.length-1),y=v=>H/2-(H/2-8)*v;
  bs.innerHTML=`<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="#3a3a3c"/><line x1="0" x2="${W}" y1="${y(.5)}" y2="${y(.5)}" stroke="#1c1c1e"/><text x="2" y="${y(.5)-4}" fill="#8e8e93" font-size="12">0.5</text>`+
  `<path d="${rr.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p[1]).toFixed(1)).join('')}" fill="none" stroke="#ff9f0a" stroke-width="2" data-slow="1"/><text x="${W-2}" y="${y(rr.at(-1)[1])-8}" text-anchor="end" fill="#ff9f0a" font-size="13">${rr.at(-1)[1]}</text><text x="2" y="${H-2}" fill="#8e8e93" font-size="12">${rr[0][0].slice(0,4)}</text><text x="${W-2}" y="${H-2}" text-anchor="end" fill="#8e8e93" font-size="12">${rr.at(-1)[0].slice(0,7)}</text>`};
 let bW=0;const ro2=new ResizeObserver(()=>{if(bs.clientWidth===bW)return;bW=bs.clientWidth;drawB()});ro2.observe(bs);extra.ro.push(ro2);if(r.roll.length>1){drawB();drawIn(bs)}else bs.innerHTML='';
 // season
 const se=S.season,mx=Math.max(...se.map(s=>Math.abs(s.avg))),mn=['ינו','פבר','מרץ','אפר','מאי','יונ','יול','אוג','ספט','אוק','נוב','דצמ'];
 const mf=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'],m0=+LV.date.slice(5,7),m1=m0%12+1,a0=se.find(s=>s.m===m0),a1=se.find(s=>s.m===m1),best=se.slice().sort((a,b)=>b.avg-a.avg).slice(0,2).map(s=>mf[s.m-1]);
 $('seaL').textContent=`בפשטות: ב${mf[m0-1]} ${LV.sym} עלתה ב-${a0?a0.pup:0}% מהשנים. ב${mf[m1-1]} היא זזה בממוצע ${a1&&a1.avg>0?'+':''}${a1?a1.avg:0}%. החודשים הכי חזקים היו ${best.join(' ו')}.`;
 $('mon').innerHTML=se.map(s=>`<div title="${mn[s.m-1]}: ממוצע ${s.avg}%, ${s.pup}% חיוביים, ${s.n} שנים"><span class="num" style="color:${s.avg>=0?C.up:C.dn}" data-n="${s.avg}" data-p="${s.avg>0?'+':''}" data-s="">${s.avg>0?'+':''}${s.avg}</span><s style="height:${Math.max(3,Math.abs(s.avg)/mx*100)}px;background:${s.avg>=0?C.up:C.dn};${s.m===m0||s.m===m1?'outline:2px solid #64d2ff':''}"></s><span>${mn[s.m-1]}</span></div>`).join('');
 growIn($('mon'),'s','Y',45);
 $('pats').innerHTML=S.pats.slice().reverse().map(p=>`<li><span class="num">${p[0].slice(5).split('-').reverse().join('.')}</span><span style="color:${p[2]>0?C.up:p[2]<0?C.dn:C.mu}">${esc(p[1])}</span></li>`).join('');
}
let calcT=0;
function calcInit(){['cEntry','cStop','cTgt','cQty','cDays'].forEach(i=>$(i).addEventListener('input',()=>{clearTimeout(calcT);calcT=setTimeout(calc,150)}))}
function calc(){
 const e=+$('cEntry').value,s=+$('cStop').value,t=+$('cTgt').value,q=Math.max(0,Math.round(+$('cQty').value)),dz=Math.min(250,Math.max(1,Math.round(+$('cDays').value)));
 const cur=D.bars.at(-1)[4],pool=S.mc.pool,N=4000;let up=0,dn=0;
 if(s<cur&&t>cur){for(let k=0;k<N;k++){let p=cur,d=0,res=0;while(d<dz&&!res){const st=Math.floor(Math.random()*(pool.length-5));for(let j=0;j<5&&d<dz;j++,d++){p*=Math.exp(pool[st+j]);if(p>=t){res=1;break}if(p<=s){res=-1;break}}}if(res>0)up++;else if(res<0)dn++}}
 const risk=(e-s)*q,rew=(t-e)*q,rr=risk>0?rew/risk:0,pu=up/N*100,pd=dn/N*100,ev=(pu/100)*rew-(pd/100)*risk;
 const ok=s<cur&&t>cur;
 $('cOut').innerHTML=[[ok?pu.toFixed(1)+'%':'—','סיכוי להגיע ליעד קודם','pos'],[ok?pd.toFixed(1)+'%':'—','סיכוי להגיע לסטופ קודם','neg'],[ok?(100-pu-pd).toFixed(1)+'%':'—',`לא מגיעה לאף אחד תוך ${dz} ימים`,''],
  ['−$'+risk.toFixed(0),'ההפסד אם הסטופ מגיע','neg'],['+$'+rew.toFixed(0),'הרווח אם היעד מגיע','pos'],[rr.toFixed(2),'יחס רווח/סיכון (2 ומעלה נחשב טוב)',rr>=2?'pos':'neg'],[(ev>=0?'+$':'−$')+Math.abs(ev).toFixed(0),'בממוצע, לפי הסימולציה',ev>=0?'pos':'neg']]
  .map(([b,n,c])=>`<div><b class="${c}">${esc(b)}</b><span>${esc(n)}</span></div>`).join('')+(ok?'':'<div><span>הסטופ צריך להיות מתחת למחיר הנוכחי והיעד מעליו.</span></div>');
 const now=[...$('cOut').querySelectorAll('b')].map(b=>b.textContent);
 if(!RM&&calc.prev)$('cOut').querySelectorAll('b').forEach((b,i)=>{const to=now[i],from=calc.prev[i];if(!from||from===to)return;const m=to.match(/^([^\d]*)([\d.]+)(.*)$/),mf=from.match(/[\d.]+/);if(!m||!mf)return;
  const a=+mf[0],z=+m[2],dec=(m[2].split('.')[1]||'').length,t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/320),e=1-Math.pow(1-p,3);b.textContent=m[1]+(a+(z-a)*e).toFixed(dec)+m[3];if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)});
 calc.prev=now;
}
function bind(){
 {let saved=null;const SIMPLE=['base','mine'];
  const setV=simple=>{store.set('simple',simple);$('vSimple').setAttribute('aria-pressed',simple);$('vFull').setAttribute('aria-pressed',!simple);document.body.classList.toggle('simp',simple);
   if(simple){saved=saved||{...on};LAY.forEach(([k])=>on[k]=SIMPLE.includes(k))}else if(saved){Object.assign(on,saved);saved=null}
   LAY.forEach(([k])=>$('ly-'+k).setAttribute('aria-pressed',on[k]));try{showMA();setMarkers()}catch(e){}req()};
  $('vSimple').addEventListener('click',()=>setV(true));$('vFull').addEventListener('click',()=>setV(false));
  window.__setV=setV;setTimeout(()=>setV(store.get('simple',true)),0)}
 LAY.forEach(([k])=>$('ly-'+k).addEventListener('click',e=>{on[k]=!on[k];e.currentTarget.setAttribute('aria-pressed',on[k]);if(k==='ma')showMA();if(['struct','bos','mine'].includes(k))setMarkers();if(k==='cone'&&on.cone)playCone();req()}));
 RANGES.forEach(([k])=>$('r-'+k).addEventListener('click',()=>setRange(k)));
 ['D','W'].forEach(k=>$('tf'+k).addEventListener('click',()=>{if(tf===k)return;tf=k;$('tfD').setAttribute('aria-pressed',k==='D');$('tfW').setAttribute('aria-pressed',k==='W');build()}));
 {const bar=$('stBar'),list=$('steps');let cur=-1,lastGo=0;
  const btns=()=>[...list.querySelectorAll('button')];
  const go=i=>{const B=btns(),b=B[i];if(!b)return;cur=i;lastGo=Date.now();B.forEach(x=>x.removeAttribute('aria-current'));b.setAttribute('aria-current','true');
   if(tf!=='D'){tf='D';$('tfD').setAttribute('aria-pressed',true);$('tfW').setAttribute('aria-pressed',false);build()}zoomTo(b.dataset.a,b.dataset.b);
   $('stN').textContent=`שלב ${i+1} מתוך ${B.length} · ${b.querySelector('.d').textContent}`;$('stTitle').textContent=b.querySelector('h3').textContent;
   $('stPrev').disabled=i===0;$('stNext').disabled=i===B.length-1;bar.hidden=false};
  list.addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(btns().indexOf(b))});
  $('stPrev').addEventListener('click',()=>go(cur-1));$('stNext').addEventListener('click',()=>go(cur+1));
  $('stBack').addEventListener('click',()=>{const b=btns()[cur];bar.hidden=true;if(b){b.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'});b.focus({preventScroll:true})}});
  $('stClose').addEventListener('click',()=>{bar.hidden=true});
  new IntersectionObserver(es=>{if(es[0].isIntersecting&&!bar.hidden&&Date.now()-lastGo>1200)bar.hidden=true},{threshold:.3}).observe(list);
  new MutationObserver(()=>{bar.hidden=true;cur=-1}).observe(list,{childList:true});
 }
}

function lib(){if(window.LightweightCharts)return Promise.resolve();const src=['https://cdn.jsdelivr.net/npm/lightweight-charts@4.1.3/dist/lightweight-charts.standalone.production.js','https://unpkg.com/lightweight-charts@4.1.3/dist/lightweight-charts.standalone.production.js'];
 return src.reduce((p,u)=>p.catch(()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=()=>window.LightweightCharts?ok():no();s.onerror=no;document.head.appendChild(s)})),Promise.reject())}
const errs=[],run=(n,f)=>{try{f()}catch(e){errs.push(n+': '+e.message);console.error(e)}};
function sizer(){
 const acct=Math.max(0,+$('rAcct').value||0),rp=Math.max(0,+$('rPct').value||0)/100,m=+$('rMult').value||2,e=+$('rEntry').value||LV.cur,q=Math.max(0,Math.round(+$('rQty').value||0));
 const atr=D.atr,risk=acct*rp,dist=m*atr,stop=e-dist,byRisk=dist>0?Math.floor(risk/dist):0,byCash=e>0?Math.floor(acct/e):0,shares=Math.max(0,Math.min(byRisk,byCash)),pos=shares*e;
 SZ={stop:+stop.toFixed(2),shares,dist,risk,acct,rp,m};ENTRY=e;QTY=q;store.set('pos:'+LV.sym,{entry:e,qty:q});store.set('acct',{acct,rp:rp*100,m});
 const usd=v=>'$'+Math.round(v).toLocaleString('en');
 $('rkF1').textContent=`${usd(acct)} × ${(rp*100).toFixed(2).replace(/\.?0+$/,'')}% = ${usd(risk)}`;
 $('rkF2').textContent=`${f2(atr)} × ${m} = ${f2(dist)}$ למניה`;
 $('rkF3').textContent=`${f2(e)} − ${f2(dist)} = ${f2(stop)}`;
 $('rkF4').textContent=`${usd(risk)} ÷ ${f2(dist)} = ${dist>0?(risk/dist).toFixed(1):'—'} → ${byRisk} מניות`;
 $('rkT').textContent=`${LV.sym}: לקנות עד ${shares} מניות, סטופ ב-${f2(stop)}`;
 $('rkOut').innerHTML=[[usd(risk),'הפסד מקסימלי','neg'],[f2(atr),'תזוזה ביום (ATR)',''],[f2(stop),`סטופ · ${m}×ATR · −${((1-stop/e)*100).toFixed(1)}%`,'neg'],[String(shares),'מניות לקנות','pos'],[usd(pos),`${acct?(pos/acct*100).toFixed(0):0}% מהתיק`,''],[stop<LV.dn?'✓ מחוץ לרעש':'⚠ בתוך הדשדוש',`סטופ מול רצפה ${f2(LV.dn)}`,stop<LV.dn?'pos':'neg']]
  .map(([b,n,c])=>`<div><b class="${c}">${esc(b)}</b><span>${n}</span></div>`).join('')+(byRisk>byCash?`<div><span>לפי הסיכון יצא ${byRisk} מניות, אבל אין מספיק כסף בתיק, אז הגבלנו ל-${byCash}.</span></div>`:'');
 if(q>0){const my=q*dist,pct=acct?my/acct*100:0,s1=e-risk/q,k=atr>0?(risk/q)/atr:0;
  const pctR=rp*100,mx=Math.max(pct,pctR)*1.15||1,bar=(lab,v,usdv,c)=>`<div class="cb"><span>${lab}</span><div class="ct"><i style="width:${(v/mx*100).toFixed(1)}%;background:${c}"></i></div><b class="num">${usdv} · ${v.toFixed(1)}%</b></div>`;
  $('rkMine').innerHTML=`<div class="cmp">${bar('הסיכון שלך עכשיו',pct,usd(my),pct>pctR*1.05?'#ff453a':'#30d158')}${bar('מותר לפי הכלל',pctR,usd(risk),'#0a84ff')}</div>`+
   (pct>pctR*1.05?`<div class="fix"><div><b class="num">${shares}</b><span>מניות במקום ${q}</span></div><em>או</em><div><b class="num">${f2(s1)}</b><span>סטופ ל-${q} מניות${k<1?' · צמוד מדי':''}</span></div></div>`:'<p class="note">✓ בתוך הכלל.</p>')}
 else $('rkMine').innerHTML='';
 drawRisk(e,stop,atr,m);
}
function drawRisk(e,stop,atr,m){const sv=$('rkSvg'),W=sv.clientWidth||320,Hh=230,B=D.bars.slice(-50),lo=Math.min(stop,...B.map(b=>b[3]))*.985,hi=Math.max(e,...B.map(b=>b[2]))*1.01,y=v=>14+(Hh-28)*(hi-v)/(hi-lo),x=i=>10+i*(W*.62-10)/(B.length-1),xr=W*.62+14;
 let blocks='';for(let k=0;k<Math.ceil(m);k++){const a=e-k*atr,b=Math.max(stop,e-(k+1)*atr);blocks+=`<rect class="fade" x="${xr}" y="${y(a)}" width="${W-xr-60}" height="${Math.max(1,y(b)-y(a)-2)}" rx="4" fill="rgba(255,159,10,${.16+k*.06})"/><text class="fade" x="${xr+8}" y="${(y(a)+y(b))/2+5}" fill="#ff9f0a" font-size="13" font-family="Space Grotesk">ATR ${k+1}${k+1>m?' (½)':''}</text>`}
 sv.innerHTML=`<path d="${B.map((b,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(b[4]).toFixed(1)).join('')}" fill="none" stroke="#f5f5f7" stroke-width="1.8"/>`+
  `<path d="M10 ${y(e)}L${W-6} ${y(e)}" stroke="#0a84ff" stroke-width="2"/><text x="${W-6}" y="${y(e)-6}" text-anchor="end" fill="#0a84ff" font-size="13" font-family="Heebo">קנייה ⁦${f2(e)}⁩</text>`+
  `<path d="M10 ${y(stop)}L${W-6} ${y(stop)}" stroke="#ff453a" stroke-width="2" stroke-dasharray="6 4"/><text x="${W-6}" y="${y(stop)+16}" text-anchor="end" fill="#ff453a" font-size="13" font-family="Heebo">סטופ ⁦${f2(stop)}⁩</text>`+
  (LV.dn>lo&&LV.dn<hi?`<path d="M10 ${y(LV.dn)}L${xr-6} ${y(LV.dn)}" stroke="#30d158" stroke-width="1.2" stroke-dasharray="2 4"/><text x="12" y="${y(LV.dn)-5}" fill="#30d158" font-size="12" font-family="Heebo">רצפה ⁦${f2(LV.dn)}⁩</text>`:'')+blocks;
 if(!drawRisk.done){drawRisk.done=1;drawIn(sv)}}
// ---------- data ----------
const SNAP=window.SNAP_DATA||{},SYMS=Object.keys(SNAP).filter(k=>k!=='asOf'),UNP={};
function unpack(sym){if(UNP[sym])return UNP[sym];const s=SNAP[sym],k=s.k,B36='0123456789abcdefghijklmnopqrstuvwxyz',r=v=>Math.round(v/k*100)/100;let t=Date.parse(s.d0+'T00:00:00Z'),c=0;const out=[];
 for(let i=0;i<s.c.length;i++){t+=B36.indexOf(s.g[i])*864e5;c+=s.c[i];out.push([new Date(t).toISOString().slice(0,10),r(c+s.o[i]),r(c+s.h[i]),r(c-s.l[i]),r(c),s.v[i]*1000])}return UNP[sym]=out}
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&!/[?&]snap\b/.test(location.search);let DK=null;const AUX={};
const norm=v=>String(v||'').trim().toUpperCase().replace(/\s+/g,'');
async function yahoo(sym){
 if(!/^[A-Z0-9.^=-]{1,15}$/.test(sym))throw new Error('טיקר לא תקין');
 if(LOCAL){const r=await fetch('/api/chart?s='+encodeURIComponent(sym),{cache:'no-store'}).catch(()=>({ok:false,status:404}));if(r.ok)return {...Engine.fromYahoo(await r.json()),src:'live'};if(r.status!==404)throw new Error(r.status===400?'Yahoo לא מכיר את הטיקר הזה':'השרת המקומי החזיר שגיאה '+r.status)}
 if(DK&&DK.childProcess){const url=`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?range=5y&interval=1d&includePrePost=false`;
  const o=await DK.childProcess.exec(`curl.exe -s -m 25 -A "Mozilla/5.0" "${url}"`,{timeout:30000});if(o.code)throw new Error('ההורדה נכשלה (curl '+o.code+')');return {...Engine.fromYahoo(JSON.parse(o.stdout)),src:'live'}}
 if(API){const r=await fetch(API+'/chart?s='+encodeURIComponent(sym)).catch(()=>null);if(r&&r.ok)return {...Engine.fromYahoo(await r.json()),src:'live'};if(r&&r.status===404&&!SNAP[sym])throw new Error('Yahoo לא מכיר את הטיקר הזה')}
 if(SNAP[sym])return {sym,name:SNAP[sym].n,bars:unpack(sym),src:'snap'};
 const e=new Error('NOLIVE');throw e}
async function aux(sym,fresh){if(AUX[sym]&&!fresh)return AUX[sym];try{AUX[sym]=await yahoo(sym)}catch(e){AUX[sym]=SNAP[sym]?{bars:unpack(sym)}:{bars:[]}}return AUX[sym]}
function status(t){$('tkSrc').textContent=t}
function chips(all){const r=store.get('recent',['HOOD']),L=all?r.concat(SYMS.filter(x=>!r.includes(x))):r;$('tkChips').innerHTML=L.map(x=>`<button type="button" data-s="${esc(x)}" aria-current="${x===LV.sym}">${LOGO[x]?`<i class="cl${LOGO[x][1]?' dk':''}">${logoImg(x)}</i>`:''}${esc(x)}</button>`).join('')}
let busy=0;
async function load(raw,fresh){
 const sym=norm(raw);if(!sym)return;const id=++busy;document.body.classList.add('busy');status(`טוען ${sym}…`);
 try{
  const [main,btc,qqq]=await Promise.all([yahoo(sym),aux('BTC-USD',fresh),aux('QQQ',fresh)]);if(id!==busy)return;
  status(`מנתח ${main.sym||sym}…`);await new Promise(r=>setTimeout(r,30));
  const R=Engine.run({sym:main.sym||sym,name:main.name,bars:main.bars,btc:btc.bars,qqq:qqq.bars});if(id!==busy)return;
  D=R.D;S=R.S;LV=R.LV;LV.src=main.src;LV.time=main.time;
  const p=store.get('pos:'+LV.sym,{entry:+LV.cur.toFixed(2),qty:0}),a=store.get('acct',{acct:10000,rp:1,m:2});
  $('rEntry').value=p.entry;$('rQty').value=p.qty;$('rAcct').value=a.acct;$('rPct').value=a.rp;$('rMult').value=String(a.m);$('tkIn').value=LV.sym;
  render();
  $('cEntry').value=f2(ENTRY);$('cQty').value=QTY||SZ.shares;$('cStop').value=f2(SZ.stop);$('cTgt').value=f2(LV.tgt);run('מחשבון',calc);
  const rc=store.get('recent',['HOOD']).filter(x=>x!==LV.sym);rc.unshift(LV.sym);store.set('recent',rc.slice(0,8));store.set('last',LV.sym);chips(LV.src!=='live');
  const tm=LV.time?new Date(LV.time*1000).toLocaleString('he-IL',{dateStyle:'short',timeStyle:'short'}):fd(LV.date);
  status(LV.src==='live'?`נתונים חיים מ-Yahoo · מחיר אחרון ${f2(LV.cur)} · ${tm}`:`נתונים שמורים עד ${fd(LV.date)} · ${SYMS.length} מניות זמינות לחיפוש`);
 }catch(e){if(id!==busy)return;console.error(e);if(e.message==='NOLIVE')chips(true);
  status(e.message==='NOLIVE'?`${sym} לא שמורה בדף הזה. בחר מניה מהרשימה.`:`לא הצלחתי לטעון ${sym}: ${e.message}`)}
 finally{if(id===busy)document.body.classList.remove('busy')}
}
function render(){errs.length=0;run('גודל פוזיציה',sizer);run('כותרת',header);run('סיכום',sides);run('הסתברויות',()=>{probs();probsAnim();score()});run('ניתוחים',extra);run('הסברים',explain);
 if(window.LightweightCharts)run('גרף',build);$('status').textContent=errs.length?'חלק מהעמוד לא נטען: '+errs.join(' · '):(TOUCH?'גרירה לצדדים: הזזה · צביטה: זום · ⤢ מסך מלא נוח יותר בטלפון.':'גלגלת או צביטה: זום · גרירה: הזזה · כל הסימונים מחושבים אוטומטית מהנתונים.')}
function dkBox(){const box=$('dkBox');
 if(LOCAL||API){box.innerHTML='';return}
 if(DK&&DK.childProcess){box.innerHTML='';return}
 const msg='<details class="gl"><summary>למה רק מניות מהרשימה?</summary><p>האפליקציה רצה בלי שרת, אז היא משתמשת בעותק שמור של המניות ברשימה. הנתונים מתעדכנים כשבונים מחדש ומעלים גרסה חדשה.</p></details>';
 if(DK&&DK.install){DK.install.state().then(st=>{if(st==='available'||st==='installed'&&DK.install.open){box.innerHTML=`<button type="button" id="dkBtn">${st==='installed'?'פתח את האפליקציה':'התקן כאפליקציה (נתונים חיים)'}</button>`+msg;
  $('dkBtn').onclick=()=>DK.install[st==='installed'?'open':'request']().catch(console.error)}else box.innerHTML=msg}).catch(()=>{box.innerHTML=msg})}else box.innerHTML=msg}
function icon(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#000000';g.fillRect(0,0,256,256);
 [[50,150,190,120,170],[100,110,170,95,130],[150,70,140,60,120],[200,40,110,30,70]].forEach(([x,o,cl,h,l],i)=>{const up=i!==1;g.strokeStyle=g.fillStyle=up?'#30d158':'#ff453a';g.lineWidth=6;g.beginPath();g.moveTo(x,h-20);g.lineTo(x,cl+40);g.stroke();g.fillRect(x-16,Math.min(o,cl),32,Math.abs(cl-o)||6)});
 g.strokeStyle='#64d2ff';g.lineWidth=8;g.setLineDash([14,10]);g.beginPath();g.moveTo(30,200);g.lineTo(226,60);g.stroke();return c.toDataURL('image/png')}
$('tkForm').addEventListener('submit',ev=>{ev.preventDefault();$('tkIn').blur();load($('tkIn').value)});
$('tkRef').addEventListener('click',()=>load(LV.sym||$('tkIn').value,true));
$('tkChips').addEventListener('click',ev=>{const b=ev.target.closest('button');if(b)load(b.dataset.s)});
let szT=0;['rAcct','rPct','rMult','rEntry','rQty'].forEach(i=>$(i).addEventListener('input',()=>{clearTimeout(szT);szT=setTimeout(()=>{if(!D)return;run('גודל פוזיציה',sizer);run('סיכום',sides);if(chart){setMarkers();req()}},200)}));
$('tkList').innerHTML=SYMS.map(x=>`<option value="${esc(x)}">${esc(SNAP[x].n)}</option>`).join('');
function fsSet(v){document.body.classList.toggle('fs',v);$('fsBtn').setAttribute('aria-pressed',v);$('fsBtn').innerHTML=v?'✕<span class="lbl"> סגור</span>':'⤢<span class="lbl"> מסך מלא</span>';
 if(v)document.documentElement.style.setProperty('--bh',document.querySelector('.bar2').getBoundingClientRect().height+'px');
 if(chart)chart.applyOptions({handleScroll:{vertTouchDrag:v||!TOUCH}});requestAnimationFrame(()=>req())}
$('fsBtn').addEventListener('click',()=>fsSet(!document.body.classList.contains('fs')));
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('fs'))fsSet(false)});
const BADLOGO=new Set((()=>{try{return JSON.parse(localStorage.getItem('badlogo')||'[]')}catch(e){return []}})());const LOGO=new Proxy(window.LOGO_DATA||{},{get:(t,k)=>t[k]||(typeof API==='string'&&API&&typeof k==='string'&&/^[A-Z0-9.^=-]{1,15}$/.test(k)&&!BADLOGO.has(k)?[API+'/logo?s='+encodeURIComponent(k),0]:undefined)});document.addEventListener('error',e=>{const im=e.target;if(!(im instanceof HTMLImageElement)||!/\/logo\?s=/.test(im.src))return;const k=decodeURIComponent(im.src.split('s=')[1]||'');BADLOGO.add(k);try{localStorage.setItem('badlogo',JSON.stringify([...BADLOGO].slice(-300)))}catch(_){}const h=im.closest('.hlogo,.cl,.ic,.sgl');if(!h){im.remove();return}if(h.classList.contains('sgl')){h.className='sgl txt';h.textContent=k.replace('-USD','').slice(0,3);return}if(h.classList.contains('cl')){h.remove();return}if(h.classList.contains('hlogo')){h.className='hlogo tilt txt';h.innerHTML='<b>'+esc(k.replace('-USD','').slice(0,4))+'</b>';return}h.classList.remove('lg','dk');h.textContent=k.replace('-USD','').slice(0,5)},true);
const logoImg=x=>LOGO[x]?`<img src="${LOGO[x][0]}" alt="" decoding="async" draggable="false">`:'';
const CATS=[['טכנולוגיה',['NVDA','AAPL','MSFT','AMZN','GOOGL','META','AVGO','AMD','ORCL','CRM','INTC','MU','SMCI','ARM','TSM','NFLX','SHOP','UBER']],
 ['צמיחה',['PLTR','TSLA','RDDT','HIMS','RKLB','IONQ','ASTS','SOFI']],['קריפטו',['HOOD','COIN','MSTR','BTC-USD','ETH-USD']],['מדדים',['SPY','QQQ','IWM','DIA']],
 ['פיננסים',['JPM','V','MA','BAC']],['צריכה ובריאות',['WMT','COST','KO','PEP','NKE','DIS','LLY','NVO','UNH','XOM','BA']]];
const TINT={'טכנולוגיה':['#5e5ce6','#0a84ff'],'צמיחה':['#ff375f','#ff9f0a'],'קריפטו':['#ff9f0a','#ffd60a'],'מדדים':['#30d158','#64d2ff'],'פיננסים':['#0a84ff','#64d2ff'],'צריכה ובריאות':['#bf5af2','#ff375f'],'אחרונות':['#8e8e93','#c7c7cc']};
const chg=x=>{if(!SNAP[x])return null;const b=unpack(x);return (b.at(-1)[4]/b.at(-2)[4]-1)*100};
const tile=(x,c,big)=>{const t=TINT[c]||TINT['אחרונות'],l=x.replace('-USD',''),ch=big?chg(x):null;const tg=big?'button type="button"':'span';return `<${tg} class="tile${big?'':' mini'}" data-s="${esc(x)}" aria-label="${esc(x)}${SNAP[x]?' · '+esc(SNAP[x].n):''}" style="--a:${t[0]};--b:${t[1]}"><span class="ic${LOGO[x]?(LOGO[x][1]?' lg dk':' lg'):''}" style="font-size:${big?(l.length>4?15:l.length>3?17:20):9}px">${LOGO[x]?logoImg(x):esc(l)}</span>${big?`<span class="tl">${esc(l)}${ch==null?'':` <em class="${ch>=0?'up':'dn'}">${ch>=0?'+':'−'}${Math.abs(ch).toFixed(1)}%</em>`}</span>`:''}</${big?'button':'span'}>`};
function libRender(q){q=norm(q);const rc=store.get('recent',['HOOD']).filter(x=>SNAP[x]||LOCAL);let cats=[['אחרונות',rc]].concat(CATS);
 if(q){const all=[...new Set(cats.flatMap(c=>c[1]))].filter(x=>x.includes(q)||(SNAP[x]&&SNAP[x].n.toUpperCase().includes(q)));
  $('libGrid').innerHTML=`<div class="fl wide"><div class="fb all">${all.map(x=>tile(x,(CATS.find(c=>c[1].includes(x))||['אחרונות'])[0],1)).join('')||`<p class="note">אין "${esc(q)}" ברשימה${LOCAL?' · Enter לחיפוש חי':''}</p>`}</div><span class="fn">תוצאות</span></div>`;return}
 $('libGrid').innerHTML=cats.filter(c=>c[1].length).map(([n,L])=>{const big=L.slice(0,L.length>4?3:4),mini=L.slice(3,7);
  return `<div class="fl"><div class="fb">${big.map(x=>tile(x,n,1)).join('')}${L.length>4?`<button type="button" class="mc" data-cat="${esc(n)}" aria-label="עוד ב${esc(n)}">${mini.map(x=>tile(x,n,0)).join('')}</button>`:''}</div><span class="fn">${esc(n)}</span></div>`}).join('')}
let libFrom=null;
function libOpen(){libFrom=document.activeElement;const sh=$('lib');sh.hidden=false;document.body.classList.add('libo');libRender('');$('libQ').value='';
 if(!RM){const b=$('libBtn').getBoundingClientRect();sh.querySelector('.shin').animate([{transform:`translate(${b.left+b.width/2-innerWidth/2}px,${b.top+b.height/2-innerHeight/2}px) scale(.2)`,opacity:0,filter:'blur(8px)'},{transform:'none',opacity:1,filter:'blur(0)'}],{duration:420,easing:'cubic-bezier(.2,.9,.25,1)'});sh.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'})}
 setTimeout(()=>$('libQ').focus({preventScroll:true}),RM?0:200)}
function libClose(){const sh=$('lib');if(sh.hidden)return;const done=()=>{sh.hidden=true;document.body.classList.remove('libo');libFrom&&libFrom.focus&&libFrom.focus({preventScroll:true})};
 if(RM)return done();const b=$('libBtn').getBoundingClientRect();sh.querySelector('.shin').animate([{transform:'none',opacity:1},{transform:`translate(${b.left+b.width/2-innerWidth/2}px,${b.top+b.height/2-innerHeight/2}px) scale(.2)`,opacity:0}],{duration:300,easing:'cubic-bezier(.4,0,.6,1)'});sh.animate([{opacity:1},{opacity:0}],{duration:300}).onfinish=done}
$('libBtn').addEventListener('click',libOpen);$('libX').addEventListener('click',libClose);
$('lib').addEventListener('click',e=>{const t=e.target.closest('.tile');if(t&&!t.classList.contains('mini')){libClose();load(t.dataset.s);scrollTo({top:0,behavior:RM?'auto':'smooth'});return}
 const mc=e.target.closest('.mc');if(mc){const c=[['אחרונות',store.get('recent',[])]].concat(CATS).find(x=>x[0]===mc.dataset.cat);$('libGrid').innerHTML=`<div class="fl wide"><div class="fb all">${c[1].map(x=>tile(x,c[0],1)).join('')}</div><span class="fn">${esc(c[0])}</span></div>`;
  if(!RM)$('libGrid').firstChild.animate([{transform:'scale(.92)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.9,.25,1)'});return}
 if(e.target===$('lib'))libClose()});
$('libQ').addEventListener('input',e=>libRender(e.target.value));
$('libQ').addEventListener('keydown',e=>{if(e.key==='Enter'){const v=norm(e.target.value);if(v){libClose();load(v)}}});
addEventListener('keydown',e=>{if(e.key==='Escape')libClose()});
if(!RM&&matchMedia('(hover:hover) and (pointer:fine)').matches){
 const T=(el,max)=>{let r=0,tx=0,ty=0;const go=()=>{r=0;el.style.transform=`perspective(700px) rotateX(${ty}deg) rotateY(${tx}deg) translateZ(0)`};
  el.addEventListener('pointermove',e=>{const b=el.getBoundingClientRect(),px=(e.clientX-b.left)/b.width,py=(e.clientY-b.top)/b.height;tx=(px-.5)*2*max;ty=-(py-.5)*2*max;el.style.setProperty('--gx',px*100+'%');el.style.setProperty('--gy',py*100+'%');el.classList.add('tl3');if(!r)r=requestAnimationFrame(go)});
  el.addEventListener('pointerleave',()=>{el.classList.remove('tl3');tx=ty=0;el.style.transform=''})};
 document.addEventListener('pointerover',e=>{const el=e.target.closest('.hlogo,.fb,.tile .ic,.rv,.odh');if(el&&!el._t){el._t=1;T(el,el.matches('.fb,.rv,.odh')?5:14)}});
}
calcInit();
const first=norm(location.hash.slice(1))||store.get('last','HOOD');
lib().then(()=>{run('כפתורים',bind);if(D)run('גרף',build)}).catch(()=>{$('status').textContent='ספריית הגרף לא נטענה (בעיית רשת). כל שאר העמוד עובד. נסה לרענן.'});
load(SNAP[first]||LOCAL||API?first:'HOOD').then(()=>{dkBox()});
addEventListener('hashchange',()=>{const h=norm(location.hash.slice(1));if(h&&h!==LV.sym)load(h)});
{const inp=$('tkIn'),box=$('sgBox'),form=$('tkForm'),X=$('tkX'),NM={},SRC=typeof API!=='undefined'&&API?API:'';let items=[],act=-1,rq=0,rt=0;
 Object.assign(NM,store.get('names',{}));Object.keys(SNAP).forEach(k=>NM[k]=SNAP[k].n||'');
 const keep=()=>{const o={};recent().forEach(k=>{if(NM[k]&&!SNAP[k])o[k]=NM[k]});store.set('names',o)};
 const recent=()=>[...$('tkChips').querySelectorAll('button')].map(b=>b.dataset.s).filter(Boolean);
 const local=q=>{q=q.trim();if(!q)return recent().map(s=>({s,n:NM[s]||''}));const Q=norm(q),L=q.toLowerCase(),out=[];
  for(const k of Object.keys(NM)){const n=NM[k].toLowerCase(),sc=k===Q?0:k.startsWith(Q)?1:n.startsWith(L)?2:n.includes(' '+L)?3:9;if(sc<9)out.push([sc,k])}
  return out.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])).slice(0,6).map(([,k])=>({s:k,n:NM[k]}))};
 const lg=k=>LOGO[k]?`<i class="sgl${LOGO[k][1]?' dk':''}">${logoImg(k)}</i>`:`<i class="sgl txt">${esc(k.replace('-USD','').slice(0,3))}</i>`;
 const render=(list,q)=>{act=-1;inp.removeAttribute('aria-activedescendant');const t=norm(q);items=list.slice();
  if(t&&/^[A-Z0-9.^=-]{1,15}$/.test(t)&&!items.some(x=>x.s===t))items.push({s:t,n:'לנתח את '+t,raw:1});
  const head=!q.trim()&&items.length?'<p class="sgh">חיפושים אחרונים</p>':'';
  box.innerHTML=head+(items.map((x,i)=>`<button type="button" role="option" id="sg${i}" data-s="${esc(x.s)}">${x.raw?'<i class="sgl txt">↵</i>':lg(x.s)}<b>${esc(x.s)}</b><span>${esc(x.n||'')}</span>${x.x?`<em>${esc(x.x)}</em>`:'<i></i>'}</button>`).join('')||(q.trim()?'<p class="sgh">לא נמצאה מניה כזו</p>':''));
  const open=!!box.innerHTML;box.hidden=!open;inp.setAttribute('aria-expanded',String(open))};
 const upd=fresh=>{const q=fresh===true?'':inp.value;X.hidden=!inp.value;render(local(q),q);clearTimeout(rt);const id=++rq;
  if(SRC&&q.trim())rt=setTimeout(async()=>{try{const r=await fetch(SRC+'/search?q='+encodeURIComponent(q.trim()));if(!r.ok||id!==rq)return;const rem=await r.json();if(id!==rq||!Array.isArray(rem))return;
   rem.forEach(x=>{if(x.n&&!NM[x.s])NM[x.s]=x.n});const seen=new Set();
   render([...rem,...local(q)].filter(x=>!seen.has(x.s)&&seen.add(x.s)).slice(0,8),q)}catch(e){}},160)};
 const close=()=>{rq++;clearTimeout(rt);box.hidden=true;inp.setAttribute('aria-expanded','false');form.classList.remove('on')};
 const pick=k=>{if(!k)return;setTimeout(keep,4000);inp.value=k;X.hidden=true;close();inp.blur();load(k)};
 inp.addEventListener('focus',()=>{if(LV.sym&&LV.name&&!NM[LV.sym]){NM[LV.sym]=LV.name;keep()}form.classList.add('on');upd(inp.value===LV.sym);requestAnimationFrame(()=>inp.select())});
 inp.addEventListener('input',upd);
 inp.addEventListener('keydown',e=>{if(box.hidden||!items.length){if(e.key==='Escape')inp.blur();return}const n=items.length;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();act=(act+(e.key==='ArrowDown'?1:-1)+n)%n;
   box.querySelectorAll('[role=option]').forEach((b,i)=>{b.classList.toggle('act',i===act);if(i===act)b.scrollIntoView({block:'nearest'})});inp.setAttribute('aria-activedescendant','sg'+act)}
  else if(e.key==='Enter'){e.preventDefault();const t=norm(inp.value);const hit=act>=0?items[act]:items.find(x=>x.s===t&&!x.raw)||(inp.value.trim()?items.find(x=>!x.raw):null)||items[0];pick(hit?hit.s:t)}
  else if(e.key==='Escape'){e.preventDefault();inp.blur()}});
 [box,X,$('tkCancel')].forEach(el=>['pointerdown','mousedown'].forEach(t=>el.addEventListener(t,e=>e.preventDefault())));
 box.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b)pick(b.dataset.s)});
 X.addEventListener('click',()=>{inp.value='';inp.focus();upd()});
 $('tkCancel').addEventListener('click',()=>{inp.value=LV.sym||'';X.hidden=true;inp.blur()});
 inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement===inp)return;close();if(!inp.value.trim()&&LV.sym)inp.value=LV.sym;X.hidden=true},160));
}

$('shareBtn').addEventListener('click',async()=>{if(!LV||!LV.sym)return;const b=$('shareBtn');
 const url=location.href.split('#')[0]+'#'+encodeURIComponent(LV.sym);
 const text=`${LV.sym} · ${$('hPx').textContent} (${$('hCh').textContent})\nציון ${$('scN').textContent}/100 · ${$('scL').textContent}\n${$('hTitle').textContent}`;
 const ok=()=>{b.classList.add('done');setTimeout(()=>b.classList.remove('done'),1600)};
 if(navigator.share){try{await navigator.share({title:LV.sym+' · מפת מבנים',text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text+'\n'+url);ok();status('הקישור הועתק')}catch(e){prompt('העתק את הקישור:',url)}});

(async()=>{try{const u=window.claude&&window.claude.use;if(!u)return;const dk=await Promise.race([u('desktop'),new Promise(r=>setTimeout(()=>r(null),8000))]);if(!dk)return;
 if(dk.fs&&dk.app){dk.app.dock.setIcon(icon()).catch(()=>{})}
 const st=dk.childProcess&&dk.permissions?await dk.permissions.state('full-access').catch(()=>'unavailable'):'unavailable';DK=dk;
 if(dk.childProcess&&st==='granted'){load(LV.sym||first,true)}
 else if(dk.childProcess){$('dkBox').innerHTML='<button type="button" id="dkGo">חבר נתונים חיים</button><p>האפליקציה תבקש פעם אחת אישור להריץ הורדה (curl) מ-Yahoo Finance.</p>';$('dkGo').onclick=()=>{$('dkBox').innerHTML='';load(LV.sym||first,true)}}
 else dkBox()}catch(e){console.error(e)}})();
}

{const b=document.getElementById('themeBtn'),L={auto:'מראה: אוטומטי (לפי הטלפון)',light:'מראה: בהיר',dark:'מראה: כהה'};
 const cur=()=>{try{return localStorage.getItem('theme')||'auto'}catch(e){return 'auto'}};
 const show=()=>{const t=cur();b.dataset.t=t;b.setAttribute('aria-label',L[t]);b.title=L[t]};show();
 b.addEventListener('click',()=>{const n={auto:'light',light:'dark',dark:'auto'}[cur()];try{localStorage.setItem('theme',n)}catch(e){}
  show();const sn=document.getElementById('tkSrc');if(sn)sn.textContent=L[n];setTimeout(()=>location.reload(),350)})}
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('SW',e))});
}
