/* Il segnale digitale e i suoi supporti: Canvas 2D + Web Audio, nessuna dipendenza. */
(function(){
'use strict';
var TAU=2*Math.PI;
var INK='#14172a',MU='#555e7a',LN='rgba(60,80,160,.22)',C1='#0b6fc0',C2='#6d3be0',C3='#d6249f',OK='#0a8f4e';
var FONT='12px Helvetica,Arial,sans-serif';
function $(r,s){return r.querySelector(s)}
function cvs(c){var d=Math.min(window.devicePixelRatio||1,2),w=+c.getAttribute('width'),h=+c.getAttribute('height');c.width=w*d;c.height=h*d;var g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return{g:g,w:w,h:h,el:c}}
function fmt(x,d){return x.toLocaleString('it-IT',{maximumFractionDigits:d==null?2:d,minimumFractionDigits:0})}
function txt(g,s,x,y,col,al,font){g.fillStyle=col||MU;g.textAlign=al||'left';g.font=font||FONT;g.fillText(s,x,y)}
function info(root,h){var e=$(root,'[data-info]');if(e)e.innerHTML=h}
function val(root,n){var i=$(root,'[name='+n+']');return i?+i.value:0}
function wire(root){
  root.querySelectorAll('input[name],select[name]').forEach(function(i){
    var o=$(root,'[data-out='+i.name+']');
    function u(){if(o&&i.type==='range')o.textContent=o._f?o._f(+i.value):fmt(+i.value,2)}
    i._u=u;
    i.addEventListener(i.tagName==='SELECT'?'change':'input',function(){u();root._redraw&&root._redraw();root._upd&&root._upd()});
  });
}
function outf(root,n,f){var o=$(root,'[data-out='+n+']');if(o){o._f=f;var i=$(root,'[name='+n+']');i&&i._u&&i._u()}}
function init(root){root.querySelectorAll('input[name]').forEach(function(i){i._u&&i._u()})}
var ac=null;
function audio(){if(!ac){var A=window.AudioContext||window.webkitAudioContext;if(A)ac=new A()}if(ac&&ac.state==='suspended')ac.resume();return ac}
function sound(root,build,label){
  var btn=$(root,'[data-sound]');if(!btn)return;var h=null,m=null;label=label||'Ascolta';
  function vv(){var v=$(root,'[name=vol]');return(v?v.value/100:.2)*.5}
  var prevU=root._upd;
  root._upd=function(){if(h){m.gain.setTargetAtTime(vv(),ac.currentTime,.02);h.update&&h.update()}};
  function stop(){if(!h)return;var hh=h,mm=m;h=null;mm.gain.setTargetAtTime(0,ac.currentTime,.02);setTimeout(function(){try{hh.stop()}catch(e){}mm.disconnect()},150);btn.setAttribute('aria-pressed','false');btn.textContent=label}
  btn.addEventListener('click',function(){
    if(h){stop();return}
    var c=audio();if(!c){btn.textContent='Audio non disponibile';return}
    m=c.createGain();m.gain.value=0;m.connect(c.destination);h=build(c,m);
    m.gain.setTargetAtTime(vv(),c.currentTime,.03);btn.setAttribute('aria-pressed','true');btn.textContent='Ferma';});
}
/* riproduce un AudioBuffer con sampleRate proprio in loop; gen(fs)->Float32Array */
function bufPlayer(c,m,fs,data){
  var b=c.createBuffer(1,data.length,fs);b.getChannelData(0).set(data);
  var s=c.createBufferSource();s.buffer=b;s.loop=true;s.connect(m);s.start();return s}
var seed=12345;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}

/* ---------- 1. campionamento e aliasing ---------- */
function camp(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  outf(root,'f',function(v){return fmt(v,0)});outf(root,'vol',function(v){return fmt(v,0)});wire(root);
  function alias(f,fs){return f-fs*Math.round(f/fs)}
  function draw(){
    var f=val(root,'f'),fs=val(root,'fs'),fr=alias(f,fs),cy=H/2,A=H/2-30;
    var Tw=Math.min(3/Math.max(Math.abs(fr),1),12/f);
    g.clearRect(0,0,W,H);
    g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(0,cy);g.lineTo(W,cy);g.stroke();
    function X(t){return 14+t/Tw*(W-28)}
    g.strokeStyle='rgba(11,111,192,.45)';g.lineWidth=1.2;g.beginPath();
    for(var i=0;i<=1600;i++){var t=i/1600*Tw,y=cy-A*Math.sin(TAU*f*t);i?g.lineTo(X(t),y):g.moveTo(X(t),y)}g.stroke();
    var n=Math.floor(Tw*fs);
    if(Math.abs(fr)<f-1e-6||fr<0){g.strokeStyle=C3;g.lineWidth=2.4;g.beginPath();
      for(i=0;i<=800;i++){t=i/800*Tw;y=cy-A*Math.sin(TAU*fr*t);i?g.lineTo(X(t),y):g.moveTo(X(t),y)}g.stroke()}
    g.fillStyle=C2;g.strokeStyle=C2;g.lineWidth=1;
    for(i=0;i<=n;i++){t=i/fs;y=cy-A*Math.sin(TAU*f*t);
      if(n<=160){g.beginPath();g.moveTo(X(t),cy);g.lineTo(X(t),y);g.stroke()}
      g.beginPath();g.arc(X(t),y,n<=160?3.2:1.4,0,TAU);g.fill()}
    txt(g,'finestra: '+fmt(Tw*1000,2)+' ms · '+(n+1)+' campioni · blu: segnale originale · viola: campioni · magenta: segnale ricostruito (alias)',10,H-8,MU,'left','11px Helvetica,Arial,sans-serif');
    var al=Math.abs(f)>fs/2;
    info(root,'Frequenza di Nyquist = fs/2 = <b>'+fmt(fs/2,0)+' Hz</b>. Segnale f = <b>'+fmt(f,0)+' Hz</b>. '+(al?
      'f supera fs/2: <b>aliasing</b>. Frequenza ricostruita f<sub>r</sub> = f − fs·round(f/fs) = <b>'+fmt(fr,0)+' Hz</b>'+(fr<0?' (frequenza negativa: stessa altezza di '+fmt(-fr,0)+' Hz, fase invertita)':'')+'.':
      'f è sotto fs/2: i campioni descrivono correttamente il segnale (f<sub>r</sub> = f).'));
  }
  root._redraw=draw;draw();init(root);
  var mode=$(root,'[name=mode]');
  sound(root,function(c,m){
    var cur=null;
    function make(){
      var fs=val(root,'fs'),f=val(root,'f'),gl=mode.value==='gl',n,d,i;
      if(!gl){n=fs;d=new Float32Array(n);for(i=0;i<n;i++)d[i]=Math.sin(TAU*f*i/fs)*.8}
      else{n=fs*4;d=new Float32Array(n);var ph=0,top=.95*fs;for(i=0;i<n;i++){var ff=100+(top-100)*i/n;ph+=TAU*ff/fs;d[i]=Math.sin(ph)*.8}}
      if(cur){try{cur.stop()}catch(e){}cur.disconnect()}
      cur=bufPlayer(c,m,fs,d)}
    make();return{update:make,stop:function(){try{cur.stop()}catch(e){}}}});
  mode.addEventListener('change',function(){root._upd&&root._upd()});
}


/* ---------- 1b. aliasing nel movimento: ruota ed elicottero ---------- */
function ruota(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  outf(root,'f',function(v){return fmt(v,1)});outf(root,'fps',function(v){return fmt(v,0)});wire(root);
  var playing=!reduce,vis=true,raf=0,t0=null,tt=0,btn=$(root,'[data-play]');
  function wrapN(x){return x-Math.round(x)}
  function wheel(cx,cy,R,ang,N,mark,blur){
    g.save();g.translate(cx,cy);
    g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.arc(0,0,R,0,TAU);g.stroke();
    g.lineWidth=1.5;g.beginPath();g.arc(0,0,R*.82,0,TAU);g.stroke();
    var reps=blur?10:1;
    for(var r=0;r<reps;r++){
      var a0=ang-(blur?r*(blur/reps):0);g.globalAlpha=blur?.22:1;
      for(var i=0;i<N;i++){var a=a0+i*TAU/N;g.strokeStyle=(mark&&i===0)?C3:C1;g.lineWidth=(mark&&i===0)?5:3;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*R*.95,Math.sin(a)*R*.95);g.stroke()}}
    g.globalAlpha=1;g.fillStyle=INK;g.beginPath();g.arc(0,0,7,0,TAU);g.fill();g.restore()}
  function heli(cx,cy,R,ang,N,mark,blur){
    g.save();g.translate(cx,cy);
    g.fillStyle='#d9deec';g.strokeStyle=MU;g.lineWidth=2;
    g.beginPath();g.ellipse(0,18,R*.30,R*.16,0,0,TAU);g.fill();g.stroke();
    g.fillRect(R*.28,12,R*.70,10);g.strokeRect(R*.28,12,R*.70,10);
    g.beginPath();g.ellipse(R*1.0,17,5,R*.20,0,0,TAU);g.fill();g.stroke();
    var reps=blur?10:1;
    for(var r=0;r<reps;r++){
      var a0=ang-(blur?r*(blur/reps):0);g.globalAlpha=blur?.22:1;
      for(var i=0;i<N;i++){var a=a0+i*TAU/N,ex=Math.cos(a)*R*.95,ey=Math.sin(a)*R*.22;g.strokeStyle=(mark&&i===0)?C3:C1;g.lineWidth=(mark&&i===0)?6:4;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.lineTo(ex,ey);g.stroke()}}
    g.globalAlpha=1;g.fillStyle=INK;g.beginPath();g.arc(0,0,6,0,TAU);g.fill();g.restore()}
  function draw(){
    var f=val(root,'f'),fps=val(root,'fps'),N=+$(root,'[name=n]').value,mark=$(root,'[name=mark]').checked,heliMode=$(root,'[name=obj]').value==='heli';
    var fr=Math.floor(tt*fps)/fps,angT=TAU*f*tt,angS=TAU*f*fr;
    g.clearRect(0,0,W,H);
    var R=Math.min(H/2-34,120),cx1=W*.25,cx2=W*.75,cy=H/2+4;
    g.strokeStyle=LN;g.beginPath();g.moveTo(W/2,10);g.lineTo(W/2,H-10);g.stroke();
    var fn=heliMode?heli:wheel;
    fn(cx1,cy,R,angT,N,mark,Math.min(TAU*f/60,TAU*.5));
    fn(cx2,cy,R,angS,N,mark,0);
    txt(g,'rotazione reale (sfocata per f alta)',cx1,20,MU,'center');
    txt(g,'ripresa a '+fmt(fps,0)+' fotogrammi/s',cx2,20,MU,'center');
    var per=mark?1:1/N,cyc=f/fps/per,fa=(wrapN(cyc))*per*fps; // giri/s apparenti
    var q=f/fps;
    var verso=Math.abs(fa)<1e-9?'ferma':(fa>0?'nello stesso verso':'in verso opposto');
    info(root,'Frequenza di rotazione <b>'+fmt(f,1)+' giri/s</b> = <b>'+fmt(q,2)+'</b> giri per fotogramma'+(mark?'':' (con '+N+' elementi identici l’immagine si ripete ogni 1/'+N+' di giro)')+'. Movimento apparente: <b>'+fmt(fa,2)+' giri/s</b>, '+verso+(Math.abs(f)>fps/2/per?' · <b>aliasing</b>: la frequenza supera la metà della frequenza di ripresa':' · nessun aliasing: la frequenza è sotto la metà della frequenza di ripresa')+'.');
  }
  function frame(ts){if(t0==null)t0=ts;tt+=(ts-t0)/1000;t0=ts;draw();raf=playing&&vis?requestAnimationFrame(frame):0}
  function start(){if(!raf&&playing&&vis){t0=null;raf=requestAnimationFrame(frame)}}
  function sb(){if(btn){btn.setAttribute('aria-pressed',playing?'false':'true');btn.textContent=playing?'Pausa':'Riprendi'}}
  if(btn)btn.addEventListener('click',function(){playing=!playing;sb();if(playing)start()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis)start()}).observe(root);
  root._redraw=draw;init(root);sb();draw();start();
}

/* ---------- 2. quantizzazione ---------- */
var MU255=255;
function quantizer(N,logq,dith){
  var step=2/Math.pow(2,N),lim=1-step/2;
  function q(y){var v=y;if(dith)v+=(rnd()+rnd()-1)*step;var r=(Math.floor(v/step)+.5)*step;return Math.max(-lim,Math.min(lim,r))}
  if(!logq)return q;
  return function(x){var s=x<0?-1:1,a=Math.min(Math.abs(x),1),y=s*Math.log(1+MU255*a)/Math.log(1+MU255),yq=q(y),z=yq<0?-1:1;
    return z*(Math.pow(1+MU255,Math.abs(yq))-1)/MU255}}
function quant(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  outf(root,'bits',function(v){return fmt(v,0)});outf(root,'lvl',function(v){return fmt(v,0)});outf(root,'vol',function(v){return fmt(v,0)});wire(root);
  function params(){return{N:val(root,'bits'),L:val(root,'lvl'),lg:$(root,'[name=tipo]').value==='log',dt:$(root,'[name=dith]').value==='on'}}
  function draw(){
    var p=params(),A=Math.pow(10,p.L/20),N=p.N,step=2/Math.pow(2,N);seed=777;
    var Q=quantizer(N,p.lg,p.dt),spc=32,cyc=3,n=spc*cyc,top=10,hh=(H-30)*.62,hh2=hh/2*.8,cy=top+hh/2+8,ey=top+hh+22+(H-30-hh-22)/2,eh=(H-30-hh-22)/2-4;
    g.clearRect(0,0,W,H);
    function X(i){return 20+i/(n-1)*(W-40)}
    g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(0,cy);g.lineTo(W,cy);g.moveTo(0,ey);g.lineTo(W,ey);g.stroke();
    if(!p.lg&&N<=5){g.strokeStyle='rgba(60,80,160,.12)';for(var l=-Math.pow(2,N-1);l<=Math.pow(2,N-1);l++){var yy=cy-l*step*hh2;g.beginPath();g.moveTo(20,yy);g.lineTo(W-20,yy);g.stroke()}}
    var xs=[],qs=[];for(var i=0;i<n;i++){var x=A*Math.sin(TAU*i/spc);xs.push(x);qs.push(Q(x))}
    g.strokeStyle=C1;g.lineWidth=1.6;g.beginPath();for(i=0;i<n;i++){var y=cy-xs[i]*hh2;i?g.lineTo(X(i),y):g.moveTo(X(i),y)}g.stroke();
    g.strokeStyle=C3;g.lineWidth=1.8;g.beginPath();for(i=0;i<n;i++){y=cy-qs[i]*hh2;if(i){g.lineTo(X(i),y)}else g.moveTo(X(i),y);if(i<n-1)g.lineTo(X(i+1),y)}g.stroke();
    var em=0;g.strokeStyle=C2;g.lineWidth=1.4;g.beginPath();for(i=0;i<n;i++){var e=qs[i]-xs[i];em=Math.max(em,Math.abs(e));y=ey-e/(Math.max(step,1e-9)/2)*eh*.5;i?g.lineTo(X(i),y):g.moveTo(X(i),y)}g.stroke();
    txt(g,'segnale (blu) e valori quantizzati (magenta)',22,top+8,MU);
    txt(g,'errore di quantizzazione (viola), scala ±1/2 passo',22,ey-eh-2,MU);
    // SQNR misurato
    seed=999;var Q2=quantizer(N,p.lg,p.dt),sx=0,se=0,M=8192;
    for(i=0;i<M;i++){x=A*Math.sin(TAU*i*0.0123456789);var xq=Q2(x);sx+=x*x;se+=(xq-x)*(xq-x)}
    var sq=se>0?10*Math.log10(sx/se):Infinity;
    var used=Math.max(0,N+p.L/6.02);
    info(root,'Livelli: 2<sup>'+N+'</sup> = <b>'+fmt(Math.pow(2,N),0)+'</b>'+(p.lg?' (quantizzazione logaritmica μ-law sul segnale compresso)':' · passo = '+fmt(step,6)+' (fondo scala = 2) · errore massimo = passo/2 = '+fmt(step/2,6))+'. SQNR misurato: <b>'+fmt(sq,1)+' dB</b>. Regola pratica: circa 6 dB per bit (N·6,02 = '+fmt(N*6.02,1)+' dB).'+(p.lg?'':' Con segnale a '+fmt(p.L,0)+' dBFS i bit effettivamente usati sono circa <b>'+fmt(used,1)+'</b>.'));
  }
  root._redraw=draw;draw();init(root);
  sound(root,function(c,m){
    var cur=null;function make(){
      var p=params(),A=Math.pow(10,p.L/20),fs=44100,d=new Float32Array(fs),i;seed=4242;var Q=quantizer(p.N,p.lg,p.dt);
      var f0=441;for(i=0;i<fs;i++)d[i]=Q(A*Math.sin(TAU*f0*i/fs))*.9;
      if(cur){try{cur.stop()}catch(e){}cur.disconnect()}cur=bufPlayer(c,m,fs,d)}
    make();return{update:make,stop:function(){try{cur.stop()}catch(e){}}}});
}

/* ---------- 3. gamma dinamica, headroom, interi e virgola mobile ---------- */
function dinam(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  outf(root,'head',function(v){return fmt(v,0)});outf(root,'att',function(v){return fmt(v,0)});wire(root);
  function sqnr(x,y){var a=0,b=0;for(var i=0;i<x.length;i++){a+=x[i]*x[i];b+=(y[i]-x[i])*(y[i]-x[i])}return b===0?Infinity:10*Math.log10(a/b)}
  function draw(){
    var N=val(root,'nb'),h=val(root,'head'),X=val(root,'att'),db=6.02*N,pk=-6.02*h,top=24,bot=H-30,scale=(bot-top)/Math.max(db,150);
    g.clearRect(0,0,W,H);
    function Y(d){return top-d*scale}
    var x0=60,bw=120;
    g.fillStyle='rgba(11,111,192,.10)';g.fillRect(x0,Y(0),bw,Y(-db)-Y(0));g.strokeStyle=C1;g.lineWidth=1.4;g.strokeRect(x0,Y(0),bw,Y(-db)-Y(0));
    g.fillStyle='rgba(214,36,159,.18)';g.fillRect(x0,Y(0),bw,Y(pk)-Y(0));
    g.strokeStyle=C3;g.lineWidth=2.5;g.beginPath();g.moveTo(x0-8,Y(pk));g.lineTo(x0+bw+8,Y(pk));g.stroke();
    var pk2=pk-X;if(pk2>-db){g.strokeStyle=C2;g.beginPath();g.moveTo(x0-8,Y(pk2));g.lineTo(x0+bw+8,Y(pk2));g.stroke();txt(g,'picco dopo −'+fmt(X,0)+' dB',x0+bw+14,Y(pk2)+4,C2)}
    else txt(g,'dopo −'+fmt(X,0)+' dB il picco è sotto il fondo di quantizzazione',x0+bw+14,Y(-db)-6,C2);
    txt(g,'0 dBFS',x0-8,Y(0)+4,MU,'right');txt(g,'−'+fmt(db,1)+' dB',x0-8,Y(-db)+4,MU,'right');
    txt(g,'picco (headroom '+fmt(h,0)+' bit = '+fmt(6.02*h,1)+' dB)',x0+bw+14,Y(pk)+4,C3);
    txt(g,'N = '+N+' bit interi: gamma ≈ '+fmt(db,1)+' dB',x0,H-8,INK,'left','600 12px Helvetica,Arial,sans-serif');
    // simulazione
    var A=Math.pow(2,-h),M=4096,x=new Float64Array(M),yi=new Float64Array(M),yf=new Float64Array(M),gn=Math.pow(10,-X/20),step=2/Math.pow(2,N),lim=1-step/2;
    for(var i=0;i<M;i++){x[i]=A*Math.sin(i*0.07531);var a=x[i]*gn,r=(Math.floor(a/step)+.5)*step;r=Math.max(-lim,Math.min(lim,r));yi[i]=r/gn;yf[i]=Math.fround(a)/gn}
    var si=sqnr(x,yi),sf=sqnr(x,yf);
    info(root,'Con <b>'+N+' bit</b> interi: 2<sup>'+N+'</sup> = '+fmt(Math.pow(2,N),0)+' valori, gamma ≈ '+fmt(db,1)+' dB. Lasciando <b>'+h+' bit</b> di headroom restano '+(N-h)+' bit utili (≈ '+fmt(6.02*(N-h),1)+' dB).'
     +'<br>Test numerico: segnale sinusoidale con picco a '+fmt(pk,1)+' dBFS, guadagno −'+fmt(X,0)+' dB, poi riportato a livello. Rapporto segnale/errore: formato <b>intero</b> '+(isFinite(si)?fmt(si,1)+' dB':'∞')+' (perdita ≈ '+fmt(X/6.02,1)+' bit) · formato <b>virgola mobile a 32 bit</b> '+(isFinite(sf)?fmt(sf,1)+' dB':'∞')+'.');
  }
  root._redraw=draw;draw();init(root);
}

/* ---------- 4. peso dei dati ---------- */
function peso(root){
  outf(root,'min',function(v){return fmt(v,1)});wire(root);
  function draw(){
    var fs=val(root,'fs'),b=val(root,'bit'),ch=val(root,'ch'),mi=val(root,'min'),cap=Math.max(.001,+$(root,'[name=cap]').value||1.44);
    var bps=fs*b*ch,Bps=bps/8,perMin=Bps*60,tot=perMin*mi;
    info(root,'Campioni al secondo: '+fmt(fs,0)+' × '+ch+' canali = <b>'+fmt(fs*ch,0)+'</b>.<br>Velocità di trasferimento: '+fmt(fs*ch,0)+' × '+b+' bit = <b>'+fmt(bps/1000,1)+' kbit/s</b> = <b>'+fmt(Bps/1000,1)+' kB/s</b>.<br>Occupazione: <b>'+fmt(perMin/1e6,2)+' MB al minuto</b> (1 MB = 10<sup>6</sup> byte) · '+fmt(mi,1)+' min = <b>'+fmt(tot/1e6,2)+' MB</b>.<br>Su un supporto da '+fmt(cap,2)+' MB (floppy disk: 1,44 MB) entrano circa <b>'+fmt(cap*1e6/perMin,2)+' minuti</b> di audio.');
  }
  root._redraw=draw;draw();init(root);
}

/* ---------- 5. file WAVE e ordine dei byte ---------- */
function wav(root){
  outf(root,'dur',function(v){return fmt(v,0)});wire(root);
  function row(o,n,nm,v,ds){return '<tr><td>'+o+'</td><td>'+n+'</td><td>'+nm+'</td><td>'+v+'</td><td>'+ds+'</td></tr>'}
  function draw(){
    var fs=val(root,'fs'),b=val(root,'bit'),ch=val(root,'ch'),d=val(root,'dur'),ba=ch*b/8,avg=fs*ba,dl=Math.round(avg*d);
    var h='<table class="spec"><caption>Struttura di un file WAVE non compresso</caption><tr><th>Byte</th><th>Lung.</th><th>Campo</th><th>Valore</th><th>Descrizione</th></tr>'
     +row(0,4,'ID','“RIFF”','identifica il formato RIFF')+row(4,4,'LEN',fmt(dl+36,0),'lunghezza rimanente del file')+row(8,4,'WID','“WAVE”','tipo dei dati')
     +row(12,4,'fID','“fmt ”','inizio del chunk del formato')+row(16,4,'fLEN','16','lunghezza del chunk')
     +row(20,2,'wFormatTag','1','1 = PCM non compresso')+row(22,2,'#Canali',ch,ch===1?'mono':'stereo')+row(24,4,'#Campioni/sec',fmt(fs,0),'tasso di campionamento')
     +row(28,4,'AvgByte/sec',fmt(avg,0),'campioni/sec × BlockAlign')+row(32,2,'BlockAlign',ba,'byte di un sample frame = canali × bit / 8')+row(34,2,'Bit',b,'bit per campione (PCM)')
     +row(36,4,'dID','“data”','inizio del chunk dei dati')+row(40,4,'dLEN',fmt(dl,0),'lunghezza dei dati audio')+row(44,'dLEN','dDATA','campioni','dati audio interfogliati')+'</table>';
    $(root,'[data-tab]').innerHTML=h;
    info(root,'Intestazione di <b>44 byte</b> + dati. Durata '+d+' s → dati = '+fmt(avg,0)+' × '+d+' = <b>'+fmt(dl,0)+' byte</b>; file totale = <b>'+fmt(dl+44,0)+' byte</b> (≈ '+fmt((dl+44)/1e6,2)+' MB).');
  }
  root._redraw=draw;draw();init(root);
}
function bytes(root){
  wire(root);
  function s16(v){v=Math.max(-32768,Math.min(32767,Math.round(v)||0));return v<0?v+65536:v}
  function hx(n){return ('0'+n.toString(16)).slice(-2).toUpperCase()}
  function draw(){
    var l=s16(val(root,'L')),r=s16(val(root,'R')),L=l>>8,Lo=l&255,R=r>>8,Ro=r&255;
    function sg(u){return u>32767?u-65536:u}
    var wrong=sg(((l&255)<<8)|(l>>8));
    info(root,'Campione sinistro = <b>'+sg(l)+'</b> → complemento a due a 16 bit: 0x'+hx(L)+hx(Lo)+'. Campione destro = <b>'+sg(r)+'</b> → 0x'+hx(R)+hx(Ro)+'.'
     +'<br>Sample frame stereo interfogliato, ordine <b>little-endian</b> (byte meno significativo per primo): <b>'+hx(Lo)+' '+hx(L)+' | '+hx(Ro)+' '+hx(R)+'</b>'
     +'<br>Ordine <b>big-endian</b> (byte più significativo per primo): <b>'+hx(L)+' '+hx(Lo)+' | '+hx(R)+' '+hx(Ro)+'</b>'
     +'<br>Se i byte little-endian del campione sinistro sono letti come big-endian si ottiene <b>'+wrong+'</b> invece di '+sg(l)+'.');
  }
  root._redraw=draw;draw();
}

/* ---------- 6. soglia assoluta e mascheramento ---------- */
function bark2hz(b){return b<=5?b*100:1000*Math.pow(2,(b-9)/4)}
function hz2bark(f){return f<500?f/100:9+4*Math.log2(f/1000)}
function tq(f){var k=f/1000;return 3.64*Math.pow(k,-.8)-6.5*Math.exp(-.6*Math.pow(k-3.3,2))+1e-3*Math.pow(k,4)}
function mask(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  ['bm','lm','bt','lt','vol'].forEach(function(n){outf(root,n,function(v){return fmt(v,n[0]==='b'?1:0)})});
  var bmo=$(root,'[data-out=bm]'),bto=$(root,'[data-out=bt]');
  wire(root);
  var YMIN=-10,YMAX=100,L0=40,B0=10;
  function X(b){return L0+(b-0.2)/23.8*(W-L0-12)}
  function Y(d){return 10+(YMAX-d)/(YMAX-YMIN)*(H-46)}
  function M(b,bm,lm){var pk=lm-20,d=b-bm;return d<0?pk+18*d:pk-4*d}
  function draw(){
    var bm=val(root,'bm'),lm=val(root,'lm'),bt=val(root,'bt'),lt=val(root,'lt');
    g.clearRect(0,0,W,H);
    for(var d=0;d<=100;d+=20){g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(L0,Y(d));g.lineTo(W-12,Y(d));g.stroke();txt(g,d+' dB',L0-6,Y(d)+4,MU,'right','11px Helvetica,Arial,sans-serif')}
    [[100,'100 Hz'],[500,'500'],[1000,'1 kHz'],[2000,'2 kHz'],[4000,'4 kHz'],[8000,'8 kHz'],[16000,'16 kHz']].forEach(function(a){var x=X(hz2bark(a[0]));g.strokeStyle='rgba(60,80,160,.12)';g.beginPath();g.moveTo(x,Y(YMAX));g.lineTo(x,Y(YMIN));g.stroke();txt(g,a[1],x,H-8,MU,'center','11px Helvetica,Arial,sans-serif')});
    var pts=[],i;for(i=0;i<=476;i++){var b=.2+i/476*23.8;pts.push([b,Math.max(YMIN,Math.min(YMAX,tq(bark2hz(b))))])}
    // area mascherata
    g.fillStyle='rgba(214,36,159,.16)';g.beginPath();var first=true;
    pts.forEach(function(p){var gt=Math.max(p[1],M(p[0],bm,lm));var y=Y(Math.min(YMAX,gt));first?g.moveTo(X(p[0]),y):g.lineTo(X(p[0]),y);first=false});
    for(i=pts.length-1;i>=0;i--)g.lineTo(X(pts[i][0]),Y(pts[i][1]));g.closePath();g.fill();
    g.strokeStyle=C1;g.lineWidth=2;g.beginPath();pts.forEach(function(p,j){var y=Y(p[1]);j?g.lineTo(X(p[0]),y):g.moveTo(X(p[0]),y)});g.stroke();
    g.strokeStyle=C3;g.lineWidth=2;g.beginPath();pts.forEach(function(p,j){var gt=Math.max(p[1],M(p[0],bm,lm)),y=Y(Math.min(YMAX,gt));j?g.lineTo(X(p[0]),y):g.moveTo(X(p[0]),y)});g.stroke();
    g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(X(bm),Y(lm));g.lineTo(X(bm),Y(YMIN));g.stroke();g.fillStyle=INK;g.beginPath();g.arc(X(bm),Y(lm),4,0,TAU);g.fill();
    var thr=Math.max(tq(bark2hz(bt)),M(bt,bm,lm)),hear=lt>thr;
    g.strokeStyle=hear?OK:C2;g.lineWidth=3;g.beginPath();g.moveTo(X(bt),Y(lt));g.lineTo(X(bt),Y(YMIN));g.stroke();g.fillStyle=hear?OK:C2;g.beginPath();g.arc(X(bt),Y(lt),4,0,TAU);g.fill();
    txt(g,'soglia assoluta (blu) · soglia globale con mascheramento (magenta) · scuro: mascheratore · verde/viola: tono di prova',L0+4,H-26,MU,'left','11px Helvetica,Arial,sans-serif');
    var fm=bark2hz(bm),ft=bark2hz(bt),smr=lm-M(bm,bm,lm)-0;
    var smrv=lm-(lm-20); // SMR schematico = 20 dB
    if(bmo)bmo.textContent=fmt(bm,1)+' bark = '+fmt(fm,0)+' Hz';if(bto)bto.textContent=fmt(bt,1)+' bark = '+fmt(ft,0)+' Hz';
    info(root,'Mascheratore: <b>'+fmt(fm,0)+' Hz</b> a '+fmt(lm,0)+' dB. Tono di prova: <b>'+fmt(ft,0)+' Hz</b> a '+fmt(lt,0)+' dB. Soglia in quel punto: <b>'+fmt(thr,1)+' dB</b> (soglia assoluta '+fmt(tq(ft),1)+' dB) → il tono è <b>'+(hear?'udibile':'mascherato: può essere eliminato o quantizzato più grossolanamente')+'</b>.<br>Nel modello didattico il massimo della soglia di mascheramento sta 20 dB sotto il mascheratore (SMR = 20 dB): servono circa '+Math.ceil(20/6.02)+' bit per quella banda, perché 1 bit vale circa 6 dB.');
  }
  init(root);root._redraw=draw;draw();
  sound(root,function(c,m){
    var o1=c.createOscillator(),o2=c.createOscillator(),g2=c.createGain(),g1=c.createGain();
    o1.connect(g1);g1.connect(m);o2.connect(g2);g2.connect(m);
    function set(){o1.frequency.value=bark2hz(val(root,'bm'));o2.frequency.value=bark2hz(val(root,'bt'));var d=val(root,'lt')-val(root,'lm');g1.gain.value=1;g2.gain.value=Math.min(1,Math.pow(10,d/20))}
    set();o1.start();o2.start();
    return{update:set,stop:function(){o1.stop();o2.stop()}}},'Ascolta mascheratore e tono');
}

/* ---------- 7. bitrate e rapporto di compressione ---------- */
function rate(root){
  outf(root,'kb',function(v){return fmt(v,0)});wire(root);
  var S={cd:[44100,16,2,'CD audio: 44,1 kHz, 16 bit, stereo'],tel:[8000,8,1,'Telefonia: 8 kHz, 8 bit, mono'],hi:[48000,24,2,'48 kHz, 24 bit, stereo']};
  function draw(){
    var s=S[$(root,'[name=src]').value],kb=val(root,'kb'),pcm=s[0]*s[1]*s[2]/1000,ratio=pcm/kb,bps=kb*1000/(s[0]*s[2]);
    info(root,s[3]+': PCM = '+fmt(s[0],0)+' × '+s[1]+' × '+s[2]+' = <b>'+fmt(pcm,1)+' kbit/s</b>.<br>Flusso compresso a <b>'+fmt(kb,0)+' kbit/s</b>: rapporto di compressione <b>'+fmt(ratio,1)+' : 1</b>, circa <b>'+fmt(bps,2)+' bit per campione</b>'+(bps<1?' (meno di 1 bit per campione)':'')+'.<br>Un minuto: PCM '+fmt(pcm*60/8/1000,2)+' MB · compresso '+fmt(kb*60/8/1000,2)+' MB.');
  }
  root._redraw=draw;draw();init(root);
}

var map={camp:camp,ruota:ruota,quant:quant,dinam:dinam,peso:peso,wav:wav,bytes:bytes,mask:mask,rate:rate};
document.querySelectorAll('[data-dg]').forEach(function(r){var f=map[r.getAttribute('data-dg')];if(f){try{f(r)}catch(e){console.error('demo '+r.getAttribute('data-dg'),e)}}});
})();
