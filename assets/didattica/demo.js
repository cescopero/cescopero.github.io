/* Demo didattiche: Canvas 2D + Web Audio. Nessuna dipendenza esterna. */
(function(){
'use strict';
var C=343, TAU=2*Math.PI;
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var css=getComputedStyle(document.documentElement);
function col(n,f){var v=css.getPropertyValue(n).trim();return v||f}
var INK=col('--ink','#1d1b26'),ACC=col('--accent','#7137dc'),LINE=col('--line','#dcd9e6'),MUT=col('--muted','#5d596b');

function el(root,sel){return root.querySelector(sel)}
function canvasFor(c){
  var dpr=Math.min(window.devicePixelRatio||1,2),w=c.getAttribute('width')|0,h=c.getAttribute('height')|0;
  c.width=w*dpr;c.height=h*dpr;var g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);return {g:g,w:w,h:h};
}
function bind(root,id,fn){var i=el(root,'[name='+id+']');if(!i)return null;var o=el(root,'[data-out='+id+']');
  function u(){var v=parseFloat(i.value);if(o)o.textContent=fn?fn(v):v;}
  i.addEventListener('input',function(){u();root._redraw&&root._redraw()});u();return i}
function fmt(x,d){return x.toLocaleString('it-IT',{maximumFractionDigits:d==null?2:d,minimumFractionDigits:0})}

/* Audio condiviso */
var ac=null;
function audio(){ if(!ac){var A=window.AudioContext||window.webkitAudioContext; if(A) ac=new A();} if(ac&&ac.state==='suspended')ac.resume(); return ac}

/* Gestione ciclo animazione: solo se visibile e non in pausa */
function loop(root,draw){
  var playing=!reduce, vis=true, t0=null, tt=0, raf=0, btn=el(root,'[data-play]');
  function frame(ts){ if(t0==null)t0=ts; tt+=(ts-t0)/1000; t0=ts; draw(tt); raf=playing&&vis?requestAnimationFrame(frame):0 }
  function start(){ if(!raf&&playing&&vis){t0=null;raf=requestAnimationFrame(frame)} }
  function setBtn(){ if(btn){btn.setAttribute('aria-pressed',playing?'false':'true');btn.textContent=playing?'Pausa':'Riprendi'} }
  if(btn)btn.addEventListener('click',function(){playing=!playing;setBtn();if(playing)start()});
  if('IntersectionObserver' in window){new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis)start()}).observe(root)}
  root._redraw=function(){draw(tt)};
  setBtn();draw(0);start();
}

/* ---------- Demo 1: onda sonora longitudinale ---------- */
function demoOnda(root){
  var cv=canvasFor(el(root,'canvas')),g=cv.g,W=cv.w,H=cv.h;
  var fI=bind(root,'f',function(v){return fmt(v,0)}),aI=bind(root,'a',function(v){return fmt(v,2)});
  var info=el(root,'[data-info]'),SLOW=200,L=2,N=70,ROWS=6;
  function draw(t){
    var f=+fI.value,a=+aI.value,lam=C/f,k=TAU/lam,ph=TAU*f*t/SLOW;
    g.clearRect(0,0,W,H);
    var pad=24,x0=pad,x1=W-pad,sx=(x1-x0)/L;
    /* particelle */
    var top=14,rh=(104-top)/ROWS, amp=a*0.9/k; /* ampiezza di spostamento (m) */
    g.fillStyle=INK;
    for(var r=0;r<ROWS;r++){for(var i=0;i<N;i++){
      var x=(i+.5)*L/N, xi=amp*Math.sin(k*x-ph);
      var px=x0+(x+xi)*sx, py=top+rh*(r+.5);
      g.beginPath();g.arc(px,py,2.6,0,TAU);g.fill();}}
    /* pressione */
    var cy=190,A=48;
    g.strokeStyle=LINE;g.lineWidth=1;g.beginPath();g.moveTo(x0,cy);g.lineTo(x1,cy);g.stroke();
    g.fillStyle=MUT;g.font='12px Helvetica,Arial,sans-serif';g.textBaseline='middle';
    g.fillText('+p',4,cy-A);g.fillText('0',8,cy);g.fillText('−p',4,cy+A);
    g.strokeStyle=ACC;g.lineWidth=2.2;g.beginPath();
    for(var px2=0;px2<=x1-x0;px2+=2){var xm=px2/sx;var p=-a*0.9*Math.cos(k*xm-ph);var y=cy-p*A/0.9;
      if(px2===0)g.moveTo(x0+px2,y);else g.lineTo(x0+px2,y)}
    g.stroke();
    g.fillStyle=MUT;g.textBaseline='alphabetic';g.fillText('posizione (finestra di 2 m)  →',x0,H-6);
    /* lunghezza d'onda */
    if(lam<L){g.strokeStyle=INK;g.lineWidth=1.5;var xs=x0+0.2*sx;g.beginPath();g.moveTo(xs,cy+A+8);g.lineTo(xs+lam*sx,cy+A+8);g.stroke();
      g.fillStyle=INK;g.textAlign='left';g.fillText('λ',xs+lam*sx+4,cy+A+14)}
    if(info)info.textContent='f = '+fmt(f,0)+' Hz · T = '+fmt(1000/f,2)+' ms · λ = c/f = '+fmt(lam,2)+' m (c = '+C+' m/s, aria a 20 °C) · animazione rallentata ×'+SLOW;
  }
  loop(root,draw);
}

/* ---------- Demo 2: forma d'onda e spettro ---------- */
function harmonics(type,n){ /* ampiezza e fase seno di n-esima armonica */
  if(type==='sine')return n===1?1:0;
  if(type==='square')return n%2?(4/Math.PI)/n:0;
  if(type==='sawtooth')return (2/Math.PI)/n*(n%2?1:-1);
  if(type==='triangle')return n%2?(8/(Math.PI*Math.PI))/(n*n)*(((n-1)/2)%2?-1:1):0;
  return 0}
function demoForma(root){
  var cv=canvasFor(el(root,'#wf')||el(root,'canvas')),g=cv.g,W=cv.w,H=cv.h;
  var sp=canvasFor(el(root,'[data-spectrum]')),gs=sp.g;
  var fI=bind(root,'f',function(v){return fmt(v,0)}),tI=el(root,'[name=type]'),vI=bind(root,'vol',function(v){return fmt(v,0)});
  var FMAX=8000, osc=null,gain=null,btn=el(root,'[data-sound]');
  function amps(f,type){var out=[];for(var n=1;n*f<=FMAX&&n<=400;n++){var h=harmonics(type,n);if(h)out.push({n:n,f:n*f,a:h})}return out}
  function draw(){
    var f=+fI.value,type=tI.value,hs=amps(f,type),WIN=0.02;
    g.clearRect(0,0,W,H);var cy=H/2,A=H/2-14;
    g.strokeStyle=LINE;g.lineWidth=1;g.beginPath();g.moveTo(0,cy);g.lineTo(W,cy);g.stroke();
    var pk=type==='sine'?1:1; g.strokeStyle=ACC;g.lineWidth=2.2;g.beginPath();
    for(var x=0;x<=W;x++){var t=x/W*WIN,y=0;for(var i=0;i<hs.length;i++)y+=hs[i].a*Math.sin(TAU*hs[i].f*t);
      var py=cy-y*A/1.1;if(x===0)g.moveTo(x,py);else g.lineTo(x,py)}
    g.stroke();g.fillStyle=MUT;g.font='12px Helvetica,Arial,sans-serif';g.fillText('tempo: finestra di 20 ms',6,H-4);g.fillText('ampiezza',6,12);
    /* spettro */
    var w2=sp.w,h2=sp.h,base=h2-24,top=14;gs.clearRect(0,0,w2,h2);
    gs.strokeStyle=LINE;gs.lineWidth=1;gs.beginPath();gs.moveTo(30,base);gs.lineTo(w2-8,base);gs.stroke();
    gs.fillStyle=MUT;gs.font='12px Helvetica,Arial,sans-serif';gs.textAlign='center';
    for(var fk=0;fk<=FMAX;fk+=1000){var xx=30+(w2-38)*fk/FMAX;gs.fillText(fk/1000+' kHz',Math.min(Math.max(xx,22),w2-22),h2-6);gs.beginPath();gs.moveTo(xx,base);gs.lineTo(xx,base+4);gs.stroke()}
    gs.textAlign='left';gs.fillText('ampiezza',2,12);
    gs.fillStyle=ACC;
    for(i=0;i<hs.length;i++){var xh=30+(w2-38)*hs[i].f/FMAX,hh=Math.abs(hs[i].a)/1.3*(base-top);
      gs.fillRect(xh-1.5,base-hh,3,hh);}
    var info=el(root,'[data-info]');
    if(info){var s=hs.slice(0,6).map(function(h){return h.n+'ª: '+fmt(Math.abs(h.a),3)}).join(' · ');
      info.textContent='f₀ = '+fmt(f,0)+' Hz · T = '+fmt(1000/f,2)+' ms · armoniche (ampiezza di picco): '+s+(hs.length>6?' …':'')}
    if(osc){osc.frequency.value=f;osc.type=type}
    if(gain)gain.gain.value=(+vI.value/100)*0.25;
  }
  root._redraw=draw;
  [tI].forEach(function(i){i.addEventListener('change',draw)});vI.addEventListener('input',draw);
  if(btn)btn.addEventListener('click',function(){
    if(osc){osc.stop();osc.disconnect();gain.disconnect();osc=null;gain=null;btn.setAttribute('aria-pressed','false');btn.textContent='Ascolta';return}
    var c=audio();if(!c){btn.textContent='Audio non disponibile';return}
    osc=c.createOscillator();gain=c.createGain();osc.connect(gain);gain.connect(c.destination);osc.start();
    btn.setAttribute('aria-pressed','true');btn.textContent='Ferma';draw()});
  draw();
}

/* ---------- Demo 3: battimenti ---------- */
function demoBattimenti(root){
  var cv=canvasFor(el(root,'canvas')),g=cv.g,W=cv.w,H=cv.h;
  var fI=bind(root,'f',function(v){return fmt(v,0)}),dI=bind(root,'d',function(v){return fmt(v,1)}),vI=bind(root,'vol',function(v){return fmt(v,0)});
  var btn=el(root,'[data-sound]'),o1=null,o2=null,gn=null,WIN=0.5;
  function draw(){
    var f1=+fI.value,d=+dI.value,f2=f1+d;g.clearRect(0,0,W,H);
    var cy=H/2,A=H/2-22;
    g.strokeStyle=LINE;g.lineWidth=1;g.beginPath();g.moveTo(0,cy);g.lineTo(W,cy);g.stroke();
    if(d>0){g.strokeStyle=MUT;g.setLineDash([5,4]);[1,-1].forEach(function(s){g.beginPath();
      for(var x=0;x<=W;x+=3){var t=x/W*WIN,e=Math.abs(Math.cos(Math.PI*d*t));var y=cy-s*e*A;if(x===0)g.moveTo(x,y);else g.lineTo(x,y)}g.stroke()});g.setLineDash([])}
    g.strokeStyle=ACC;g.lineWidth=1.6;g.beginPath();
    for(var x2=0;x2<=W;x2++){var tt=x2/W*WIN,y2=(Math.sin(TAU*f1*tt)+Math.sin(TAU*f2*tt))/2;var py=cy-y2*A;if(x2===0)g.moveTo(x2,py);else g.lineTo(x2,py)}
    g.stroke();g.fillStyle=MUT;g.font='12px Helvetica,Arial,sans-serif';g.fillText('tempo: finestra di 0,5 s · linea tratteggiata = inviluppo |cos(π·Δf·t)|',6,H-2);
    var info=el(root,'[data-info]');
    if(info)info.textContent='f₁ = '+fmt(f1,0)+' Hz · f₂ = '+fmt(f2,1)+' Hz · frequenza dei battimenti |f₂ − f₁| = '+fmt(d,1)+' Hz'+(d>0?' (periodo '+fmt(1000/d,0)+' ms)':'');
    if(o1){o1.frequency.value=f1;o2.frequency.value=f2;gn.gain.value=(+vI.value/100)*0.2}
  }
  root._redraw=draw;vI.addEventListener('input',draw);
  if(btn)btn.addEventListener('click',function(){
    if(o1){o1.stop();o2.stop();o1=o2=gn=null;btn.setAttribute('aria-pressed','false');btn.textContent='Ascolta';return}
    var c=audio();if(!c){btn.textContent='Audio non disponibile';return}
    o1=c.createOscillator();o2=c.createOscillator();gn=c.createGain();o1.connect(gn);o2.connect(gn);gn.connect(c.destination);o1.start();o2.start();
    btn.setAttribute('aria-pressed','true');btn.textContent='Ferma';draw()});
  draw();
}

var map={onda:demoOnda,forma:demoForma,battimenti:demoBattimenti};
document.querySelectorAll('[data-demo]').forEach(function(r){var f=map[r.getAttribute('data-demo')];if(f)f(r)});
})();
