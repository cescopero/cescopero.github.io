/* Onde e segnali: ampiezza, livelli, inviluppo, percezione spaziale e panning. Canvas 2D + Web Audio, nessuna dipendenza. */
(function(){
'use strict';
var TAU=2*Math.PI,C=343;
var INK='#14172a',MU='#555e7a',LN='rgba(60,80,160,.22)',C1='#0b6fc0',C2='#6d3be0',C3='#d6249f',OK='#0a8f4e',RD='#d62030';
var FONT='12px Helvetica,Arial,sans-serif',BOLD='700 13px Helvetica,Arial,sans-serif';
function $(r,s){return r.querySelector(s)}
function cvs(c){var d=Math.min(window.devicePixelRatio||1,2),w=+c.getAttribute('width'),h=+c.getAttribute('height');c.width=w*d;c.height=h*d;var g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return{g:g,w:w,h:h,el:c}}
function fmt(x,d){return x.toLocaleString('it-IT',{maximumFractionDigits:d==null?2:d,minimumFractionDigits:0})}
function sg(x,d){return(x>0?'+':x<0?'−':'')+fmt(Math.abs(x),d)}
function txt(g,s,x,y,col,al,font){g.fillStyle=col||MU;g.textAlign=al||'left';g.font=font||FONT;g.fillText(s,x,y)}
function info(root,h){var e=$(root,'[data-info]');if(e)e.innerHTML=h}
function val(root,n){var i=$(root,'[name='+n+']');return i?+i.value:0}
function wire(root){
  root.querySelectorAll('input[name],select[name]').forEach(function(i){
    var o=$(root,'[data-out='+i.name+']');
    function u(){if(o&&i.type==='range')o.textContent=o._f?o._f(+i.value):fmt(+i.value,2)}
    i._u=u;
    i.addEventListener(i.tagName==='SELECT'||i.type==='checkbox'?'change':'input',function(){u();root._redraw&&root._redraw();root._upd&&root._upd()});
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
  root._stopSound=stop;
  btn.addEventListener('click',function(){
    if(h){stop();return}
    var c=audio();if(!c){btn.textContent='Audio non disponibile';return}
    m=c.createGain();m.gain.value=0;m.connect(c.destination);h=build(c,m);
    m.gain.setTargetAtTime(vv(),c.currentTime,.03);btn.setAttribute('aria-pressed','true');btn.textContent='Ferma'});
}
function loop(root,draw){
  var playing=!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),vis=true,t0=null,tt=0,raf=0,btn=$(root,'[data-play]');
  function frame(ts){if(t0==null)t0=ts;tt+=(ts-t0)/1000;t0=ts;draw(tt);raf=playing&&vis?requestAnimationFrame(frame):0}
  function start(){if(!raf&&playing&&vis){t0=null;raf=requestAnimationFrame(frame)}}
  function sb(){if(btn){btn.setAttribute('aria-pressed',playing?'false':'true');btn.textContent=playing?'Pausa':'Riprendi'}}
  if(btn)btn.addEventListener('click',function(){playing=!playing;sb();if(playing)start()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis)start()}).observe(root);
  root._redraw=function(){draw(tt)};sb();draw(0);start();
}
function db(x){return 20*Math.log10(Math.max(x,1e-9))}
function lin(d){return Math.pow(10,d/20)}
var noiseCache=null;
function noiseBuf(c){if(noiseCache&&noiseCache.sampleRate===c.sampleRate)return noiseCache;var n=c.sampleRate*2|0,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0),s=7;for(var i=0;i<n;i++){s=(s*1664525+1013904223)>>>0;d[i]=s/2147483648-1}noiseCache=b;return b}

/* ---------- 1. ampiezza: picco, picco-picco, RMS ---------- */
var SHAPES={sine:{n:'sinusoide',k:1/Math.SQRT2,w:function(p){return Math.sin(TAU*p)}},square:{n:'onda quadra',k:1,w:function(p){return Math.sin(TAU*p)>=0?1:-1}},tri:{n:'onda triangolare',k:1/Math.sqrt(3),w:function(p){return 2/Math.PI*Math.asin(Math.sin(TAU*p))}},saw:{n:'dente di sega',k:1/Math.sqrt(3),w:function(p){return 2*(p-Math.floor(p+.5))}}};
function ampl(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,sh=$(root,'[name=shape]');
  outf(root,'A',function(v){return fmt(v,2)});outf(root,'f',function(v){return fmt(v,0)});outf(root,'vol',function(v){return fmt(v,0)});wire(root);
  function draw(t){
    var s=SHAPES[sh.value],A=val(root,'A'),f=val(root,'f'),x0=50,x1=W-20,cy=H/2,sc=(H/2-26),i,N=800,sq=0,mean=0;
    g.clearRect(0,0,W,H);
    var per=3,ph0=(t*0.15)%1;
    g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(x0,cy);g.lineTo(x1,cy);g.stroke();
    [[A,'+A (picco)'],[-A,'−A']].forEach(function(l){g.setLineDash([5,4]);g.strokeStyle=C1;g.beginPath();g.moveTo(x0,cy-l[0]*sc);g.lineTo(x1,cy-l[0]*sc);g.stroke();g.setLineDash([]);txt(g,l[1],x0-6,cy-l[0]*sc+4,C1,'right')});
    var r=A*s.k;[r,-r].forEach(function(v){g.setLineDash([2,4]);g.strokeStyle=C3;g.lineWidth=1.6;g.beginPath();g.moveTo(x0,cy-v*sc);g.lineTo(x1,cy-v*sc);g.stroke();g.setLineDash([])});
    g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();
    for(i=0;i<=N;i++){var p=i/N*per+ph0,y=A*s.w(p);if(i===0)g.moveTo(x0,cy-y*sc);else g.lineTo(x0+i/N*(x1-x0),cy-y*sc)}g.stroke();
    for(i=0;i<4000;i++){var y2=A*s.w(i/4000);sq+=y2*y2;mean+=y2}var rms=Math.sqrt(sq/4000);mean/=4000;
    txt(g,'RMS = '+fmt(r,3),x1,cy-r*sc-6,C3,'right','700 12px Helvetica,Arial,sans-serif');
    g.strokeStyle=MU;g.lineWidth=1;var xb=x1-6;g.beginPath();g.moveTo(xb,cy-A*sc);g.lineTo(xb,cy+A*sc);g.moveTo(xb-4,cy-A*sc);g.lineTo(xb+4,cy-A*sc);g.moveTo(xb-4,cy+A*sc);g.lineTo(xb+4,cy+A*sc);g.stroke();
    txt(g,'picco-picco = 2A',xb-8,cy+A*sc-6,MU,'right');
    info(root,s.n+' di ampiezza A = <b>'+fmt(A,2)+'</b>: picco '+fmt(A,2)+' · picco-picco <b>'+fmt(2*A,2)+'</b> · valore medio '+fmt(Math.abs(mean)<1e-3?0:mean,2)+' · RMS <b>'+fmt(rms,3)+'</b> (teorico A·'+(s.k===1?'1':s.k>.7?'1/√2':'1/√3')+' = '+fmt(r,3)+') · fattore di cresta picco/RMS = '+fmt(A/rms,2)+' ('+fmt(db(A/rms),1)+' dB) · RMS = '+fmt(db(rms),1)+' dB rispetto al fondo scala, picco '+fmt(db(A),1)+' dBFS · frequenza '+fmt(f,0)+' Hz (periodo '+fmt(1000/f,2)+' ms)')}
  loop(root,draw);
  sound(root,function(c,m){var o=c.createOscillator(),gn=c.createGain();o.connect(gn);gn.connect(m);o.start();
    function up(){o.type={sine:'sine',square:'square',tri:'triangle',saw:'sawtooth'}[sh.value];o.frequency.value=val(root,'f');gn.gain.value=val(root,'A')}up();return{update:up,stop:function(){o.stop()}}});
  init(root);
}

/* ---------- 2. scala lineare, esponenziale, logaritmica ---------- */
function scale(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  outf(root,'b',function(v){return fmt(v,1)});outf(root,'x0',function(v){return fmt(v,1)});outf(root,'lv',function(v){return fmt(Math.pow(10,v),v<2?1:0)});wire(root);
  var PX=24,PY=14,PS=270,LO=-3,HI=5;
  function X(x){return PX+(x-LO)/(HI-LO)*PS}
  function Y(y){return PY+PS-(y-LO)/(HI-LO)*PS}
  function draw(){
    var b=val(root,'b'),x0=val(root,'x0'),lv=val(root,'lv'),i;g.clearRect(0,0,W,H);
    g.strokeStyle=LN;g.lineWidth=1;g.fillStyle='#fff';
    for(i=LO;i<=HI;i++){g.beginPath();g.moveTo(X(i),Y(LO));g.lineTo(X(i),Y(HI));g.moveTo(X(LO),Y(i));g.lineTo(X(HI),Y(i));g.stroke()}
    g.strokeStyle=INK;g.lineWidth=1.4;g.beginPath();g.moveTo(X(0),Y(LO));g.lineTo(X(0),Y(HI));g.moveTo(X(LO),Y(0));g.lineTo(X(HI),Y(0));g.stroke();
    txt(g,'x',X(HI)-4,Y(0)+14,INK,'right');txt(g,'y',X(0)+6,Y(HI)+10,INK);
    g.save();g.beginPath();g.rect(PX,PY,PS,PS);g.clip();
    g.strokeStyle='#0a8f4e';g.lineWidth=1.8;g.beginPath();g.moveTo(X(LO),Y(LO));g.lineTo(X(HI),Y(HI));g.stroke();
    g.strokeStyle=RD;g.lineWidth=2.6;g.beginPath();for(i=0;i<=200;i++){var x=LO+i/200*(HI-LO),y=Math.pow(b,x);if(i===0)g.moveTo(X(x),Y(y));else g.lineTo(X(x),Y(y))}g.stroke();
    g.strokeStyle=C1;g.beginPath();var st=false;for(i=1;i<=400;i++){var xx=i/400*HI,yy=Math.log(xx)/Math.log(b);if(!st){g.moveTo(X(xx),Y(yy));st=true}else g.lineTo(X(xx),Y(yy))}g.stroke();
    g.restore();
    var ly=Math.log(x0)/Math.log(b);
    [[0,1,RD],[1,0,C1]].forEach(function(p){g.fillStyle='#e67e00';g.beginPath();g.arc(X(p[0]),Y(p[1]),4,0,TAU);g.fill()});
    txt(g,'(0,1)',X(0)+7,Y(1)-6,'#b35f00');txt(g,'(1,0)',X(1)+6,Y(0)+14,'#b35f00');
    g.fillStyle=C1;g.beginPath();g.arc(X(x0),Y(ly),5,0,TAU);g.fill();g.fillStyle=RD;g.beginPath();g.arc(X(ly),Y(x0),5,0,TAU);g.fill();
    g.setLineDash([3,3]);g.strokeStyle=MU;g.lineWidth=1;g.beginPath();g.moveTo(X(x0),Y(ly));g.lineTo(X(ly),Y(x0));g.stroke();g.setLineDash([]);
    txt(g,'y = '+fmt(b,1)+'ˣ',X(HI)-4,Y(HI)+16,RD,'right',BOLD);txt(g,'y = log'+(b===10?'₁₀':'')+(b===2?'₂':'')+' x',X(HI)-4,Y(HI)+32,C1,'right',BOLD);txt(g,'y = x',X(HI)-4,Y(HI)+48,OK,'right',BOLD);
    /* assi lineare e logaritmico */
    var rx=360,rw=400;
    txt(g,'Asse lineare',rx,22,INK,'left',BOLD);
    var lx0=rx+10,lx1=rx+rw-10;function XL(v){return lx0+v/1000*(lx1-lx0)}
    g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();g.moveTo(lx0,70);g.lineTo(lx1,70);g.stroke();
    [0,100,200,300,400,500,600,700,800,900,1000].forEach(function(v){g.beginPath();g.moveTo(XL(v),64);g.lineTo(XL(v),76);g.stroke();if(v%500===0||v===0)txt(g,String(v),XL(v),92,MU,'center')});
    [1,10,100].forEach(function(v){g.fillStyle=C3;g.beginPath();g.arc(XL(v),70,3,0,TAU);g.fill()});
    txt(g,'1, 10 e 100 si accavallano vicino a zero',lx0,52,MU);
    txt(g,'Asse logaritmico',rx,138,INK,'left',BOLD);
    function XG(v){return lx0+(Math.log10(v)+0)/3*(lx1-lx0)}
    g.strokeStyle=INK;g.beginPath();g.moveTo(lx0,186);g.lineTo(lx1,186);g.stroke();
    for(var dec=0;dec<3;dec++)for(var m=1;m<=9;m++){var v=m*Math.pow(10,dec);g.beginPath();g.moveTo(XG(v),186-(m===1?8:4));g.lineTo(XG(v),186+(m===1?8:4));g.stroke();if(m===1)txt(g,fmt(v,0),XG(v),208,MU,'center')}
    g.beginPath();g.moveTo(XG(1000),178);g.lineTo(XG(1000),194);g.stroke();txt(g,'1000',XG(1000),208,MU,'center');
    [1,10,100,1000].forEach(function(v){g.fillStyle=C3;g.beginPath();g.arc(XG(v),186,3,0,TAU);g.fill()});
    txt(g,'le potenze di 10 sono equidistanti, le unità no',lx0,168,MU);
    var v=Math.pow(10,lv);g.fillStyle=C2;g.beginPath();g.arc(XL(Math.min(v,1000)),70,6,0,TAU);g.fill();g.beginPath();g.arc(XG(Math.min(v,1000)),186,6,0,TAU);g.fill();
    txt(g,'valore scelto: '+fmt(v,v<10?2:0)+' (log₁₀ = '+fmt(lv,2)+')',lx0,250,C2,'left',BOLD);
    info(root,'In base <b>'+fmt(b,1)+'</b>: logₐ x = y equivale a '+fmt(b,1)+'<sup>y</sup> = x. Per x = '+fmt(x0,1)+' si ha log = <b>'+fmt(ly,2)+'</b> (punto blu) e '+fmt(b,1)+'<sup>'+fmt(ly,2)+'</sup> = '+fmt(x0,1)+' (punto rosso, simmetrico rispetto alla retta y = x). Il logaritmo comprime: moltiplicare per '+fmt(b,1)+' equivale ad aggiungere 1.')}
  root._redraw=draw;draw();init(root);
}

/* ---------- 3. decibel ---------- */
function deci(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,pre=$(root,'[name=pre]'),sl=$(root,'[name=db]');
  outf(root,'db',function(v){return sg(v,0)});outf(root,'vol',function(v){return fmt(v,0)});wire(root);
  pre.addEventListener('change',function(){if(pre.value!==''){sl.value=pre.value;sl._u();draw();root._upd&&root._upd()}});
  sl.addEventListener('input',function(){pre.value=''});
  var X0=70,X1=W-30,Y0=24,Y1=H-40;
  function X(d){return X0+(d+60)/80*(X1-X0)}
  function Y(a){return Y1-a/4*(Y1-Y0)}
  function draw(){
    var d=+sl.value,a=lin(d),p=Math.pow(10,d/10),i;g.clearRect(0,0,W,H);
    g.strokeStyle=LN;g.lineWidth=1;for(i=-60;i<=20;i+=10){g.beginPath();g.moveTo(X(i),Y0);g.lineTo(X(i),Y1);g.stroke();txt(g,sg(i,0),X(i),Y1+16,MU,'center')}
    for(i=0;i<=4;i++){g.beginPath();g.moveTo(X0,Y(i));g.lineTo(X1,Y(i));g.stroke();txt(g,'×'+i,X0-8,Y(i)+4,MU,'right')}
    txt(g,'dB',X1,Y1+32,MU,'right');txt(g,'rapporto di ampiezza (lineare)',X0,Y0-8,MU);
    g.strokeStyle=RD;g.lineWidth=2.6;g.beginPath();for(i=0;i<=320;i++){var dd=-60+i/4,yy=Math.min(lin(dd),4.2);if(i===0)g.moveTo(X(dd),Y(yy));else g.lineTo(X(dd),Y(yy))}g.stroke();
    [-20,-6,0,6,20].forEach(function(q){if(q>12)return;g.fillStyle=MU;g.beginPath();g.arc(X(q),Y(Math.min(lin(q),4.2)),3,0,TAU);g.fill()});
    g.setLineDash([4,4]);g.strokeStyle=C2;g.lineWidth=1.6;var ya=Math.min(a,4.2);g.beginPath();g.moveTo(X(d),Y1);g.lineTo(X(d),Y(ya));g.lineTo(X0,Y(ya));g.stroke();g.setLineDash([]);
    g.fillStyle=C2;g.beginPath();g.arc(X(d),Y(ya),6,0,TAU);g.fill();
    txt(g,'a −20 dB l’ampiezza è già ×0,1: la parte bassa della curva è schiacciata',X0+8,Y1-8,MU);
    var perc=d>=10?'+10 dB ≈ sensazione di volume doppio ('+fmt(Math.pow(2,d/10),2)+' volte)':d<=-10?'−10 dB ≈ sensazione di volume dimezzato':'';
    info(root,'<b>'+sg(d,0)+' dB</b> → ampiezza (tensione, pressione) ×<b>'+fmt(a,a<.1?4:3)+'</b> (G = 20 log, 20·log(' +fmt(a,3)+') = '+sg(d,1)+' dB) · potenza o intensità ×<b>'+fmt(p,p<.1?4:3)+'</b> (G = 10 log)'+(perc?' · '+perc:'')+'. Raddoppio dell’ampiezza = +6,02 dB; raddoppio della potenza = +3,01 dB.')}
  root._redraw=draw;draw();init(root);
  sound(root,function(c,m){var o=c.createOscillator(),gn=c.createGain();o.frequency.value=440;o.connect(gn);gn.connect(m);o.start();
    function up(){gn.gain.value=Math.min(.1*lin(+sl.value),.8)}up();return{update:up,stop:function(){o.stop()}}});
}

/* ---------- 4. livelli elettrici: dBu, dBV, dBm ---------- */
var VU0=Math.sqrt(.6);
function liv(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  outf(root,'u',function(v){return sg(v,0)});wire(root);
  var Y0=18,Y1=H-26;
  function Y(d){return Y1-(d+60)/90*(Y1-Y0)}
  function draw(){
    var u=val(root,'u'),V=VU0*lin(u),dv=db(V),pw=V*V/600*1000,i;g.clearRect(0,0,W,H);
    var xa=150,xb=330;
    g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();g.moveTo(xa,Y0);g.lineTo(xa,Y1);g.moveTo(xb,Y0);g.lineTo(xb,Y1);g.stroke();
    for(i=-60;i<=30;i+=6){g.lineWidth=1;g.beginPath();g.moveTo(xa-6,Y(i));g.lineTo(xa,Y(i));g.stroke();txt(g,sg(i,0),xa-10,Y(i)+4,MU,'right');
      var v2=i-db(1/VU0);g.beginPath();g.moveTo(xb,Y(i));g.lineTo(xb+6,Y(i));g.stroke();txt(g,sg(Math.round(v2*100)/100,1),xb+10,Y(i)+4,MU,'left')}
    txt(g,'dBu (0 dBu = 0,775 V)',xa,10,INK,'center',BOLD);txt(g,'dBV (0 dBV = 1 V)',xb,10,INK,'center',BOLD);
    var dbPro=4,dbCons=-10-db(1/VU0);
    function mark(dd,col,lab,al,xx){g.strokeStyle=col;g.lineWidth=2;g.setLineDash([6,4]);g.beginPath();g.moveTo(xa,Y(dd));g.lineTo(xb,Y(dd));g.stroke();g.setLineDash([]);txt(g,lab,xx,Y(dd)-6,col,al,BOLD)}
    mark(dbPro,C1,'+4 dBu · 1,23 V · livello nominale professionale',null,xb+78);
    mark(dbCons,C3,'−10 dBV · 0,316 V · livello nominale consumer',null,xb+78);
    g.fillStyle=C2;g.beginPath();g.moveTo(xa-1,Y(u));g.lineTo(xa-14,Y(u)-7);g.lineTo(xa-14,Y(u)+7);g.fill();g.beginPath();g.moveTo(xb+1,Y(u));g.lineTo(xb+14,Y(u)-7);g.lineTo(xb+14,Y(u)+7);g.fill();
    g.strokeStyle=C2;g.lineWidth=2.4;g.beginPath();g.moveTo(xa,Y(u));g.lineTo(xb,Y(u));g.stroke();
    var ox=560,ow=210,oy=(Y0+Y1)/2,amp=Math.min(Math.max(V,.0003),12);
    txt(g,'tensione efficace (RMS) '+fmt(V,V<.1?4:3)+' V',ox,Y0+8,C2,'left',BOLD);
    g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(ox,oy);g.lineTo(ox+ow,oy);g.stroke();
    var sc=(Y1-Y0)/2*.75/4;g.strokeStyle=INK;g.lineWidth=2;g.beginPath();for(i=0;i<=200;i++){var y=Math.sqrt(2)*V*Math.sin(TAU*2*i/200)*sc*1;y=Math.max(-(Y1-Y0)/2+2,Math.min((Y1-Y0)/2-2,y));if(i===0)g.moveTo(ox,oy-y);else g.lineTo(ox+i/200*ow,oy-y)}g.stroke();
    txt(g,'sinusoide: picco = √2·RMS = '+fmt(Math.SQRT2*V,V<.1?4:3)+' V',ox,Y1-2,MU);
    info(root,'<b>'+sg(u,1)+' dBu</b> = <b>'+sg(dv,2)+' dBV</b> = <b>'+fmt(V,V<.1?4:3)+' V<sub>rms</sub></b> (picco '+fmt(Math.SQRT2*V,3)+' V, picco-picco '+fmt(2*Math.SQRT2*V,3)+' V). Su un carico di 600 Ω la potenza è '+fmt(pw,pw<.01?5:3)+' mW, cioè <b>'+sg(10*Math.log10(pw),1)+' dBm</b> (con 600 Ω dBm = dBu). Differenza tra livello professionale (+4 dBu = +1,78 dBV) e consumer (−10 dBV): <b>11,78 dB</b>. Ogni +6 dB la tensione raddoppia.')}
  root._redraw=draw;draw();init(root);
}

/* ---------- 5. allineamenti analogico-digitale ---------- */
function allin(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,st=$(root,'[name=std]');
  outf(root,'u',function(v){return sg(v,0)});wire(root);
  var Y0=24,Y1=H-20;
  function draw(){
    var off=+st.value,u=val(root,'u'),dfs=u-off,vu=u-4,i,top=off+2;g.clearRect(0,0,W,H);
    var lo=-48;function Y(d){return Y1-(d-lo)/(top-lo)*(Y1-Y0)}
    var cols=[{x:110,t:'Analogico dBu',off:0},{x:330,t:'Digitale dBFS',off:off},{x:550,t:'Indicatore VU',off:4}];
    cols.forEach(function(c){g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();g.moveTo(c.x,Y0);g.lineTo(c.x,Y1);g.stroke();txt(g,c.t,c.x,Y0-10,INK,'center',BOLD);
      for(var d=lo;d<=top;d+=6){var tx=d-c.off,yy=Y(d);if(yy<Y0-1||yy>Y1+1)continue;g.lineWidth=1;g.beginPath();g.moveTo(c.x-6,yy);g.lineTo(c.x,yy);g.stroke();txt(g,sg(Math.round(tx*10)/10,0),c.x-10,yy+4,MU,'right')}
      var yy2=Math.max(Y(Math.min(u,top)),Y0);g.fillStyle=u>off?RD:C2;g.fillRect(c.x+4,yy2,16,Math.max(Y1-yy2,0))});
    g.strokeStyle=RD;g.lineWidth=2;g.beginPath();g.moveTo(80,Y(off));g.lineTo(600,Y(off));g.stroke();txt(g,'0 dBFS: clipping',612,Y(off)+4,RD,'left');
    g.strokeStyle=C1;g.setLineDash([6,4]);g.beginPath();g.moveTo(80,Y(4));g.lineTo(600,Y(4));g.stroke();g.setLineDash([]);txt(g,'+4 dBu = 0 VU: livello nominale',612,Y(4)+4,C1,'left');
    g.strokeStyle=C2;g.lineWidth=2;g.beginPath();g.moveTo(80,Y(u));g.lineTo(600,Y(u));g.stroke();
    var nomd=4-off;
    info(root,'Allineamento <b>'+(off===18?'EBU R68 (0 dBFS = +18 dBu)':'SMPTE RP155 (0 dBFS = +24 dBu)')+'</b>. Livello in ingresso <b>'+sg(u,0)+' dBu</b> → <b>'+sg(dfs,0)+' dBFS</b> · VU '+sg(vu,0)+(u>off?' · <b style="color:#d62030">clipping digitale</b>':'')+'. Il livello nominale +4 dBu (0 VU) cade a '+sg(nomd,0)+' dBFS: restano <b>'+fmt(-nomd,0)+' dB di margine (headroom)</b> prima del fondo scala.')}
  root._redraw=draw;draw();init(root);
}

/* ---------- 6. indicatori: picco, VU, livello momentaneo, short term, integrato ---------- */
function meter(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,pt=$(root,'[name=pat]'),FS=100,T=24,N=FS*T,L=new Float64Array(N),P=new Float64Array(N),R={};
  function build(){
    var i,pat=pt.value;for(i=0;i<N;i++){var t=i/FS,l;
      if(pat==='cost')l=-20;else if(pat==='burst')l=(t%2)<.4?-6:-40;else if(pat==='due')l=t<12?-30:-12;else l=-50+44*t/T;
      L[i]=l;P[i]=Math.pow(10,l/10)}
    function ma(sec){var w=Math.round(sec*FS),o=new Float64Array(N),s=0,i;for(i=0;i<N;i++){s+=P[i];if(i>=w)s-=P[i-w];o[i]=10*Math.log10(s/Math.min(i+1,w))}return o}
    R.mom=ma(.4);R.st=ma(3);
    R.int=new Float64Array(N);var cs=0;for(i=0;i<N;i++){cs+=P[i];R.int[i]=10*Math.log10(cs/(i+1))}
    R.vu=new Float64Array(N);var y=P[0],a=1-Math.exp(-1/(FS*.065));for(i=0;i<N;i++){y+=a*(P[i]-y);R.vu[i]=10*Math.log10(y)}
    R.pk=new Float64Array(N);var pk=L[0]+3;for(i=0;i<N;i++){var pi=L[i]+3.01;pk=pi>pk?pi:Math.max(pi,pk-20/FS);R.pk[i]=pk}
  }
  wire(root);pt.addEventListener('change',function(){build();root._redraw&&root._redraw()});build();
  var X0=60,X1=W-150,Y0=16,Y1=H-34,LO=-60,HI=6;
  function X(t){return X0+t/T*(X1-X0)}function Y(d){return Y1-(Math.max(d,LO)-LO)/(HI-LO)*(Y1-Y0)}
  var SER=[['pk','Picco',C3],['vu','VU',OK],['mom','Momentaneo','#e67e00'],['st','Short term',C1],['int','Integrato',C2]];
  function draw(t){
    var i=Math.min(N-1,Math.floor((t%T)*FS)),j;g.clearRect(0,0,W,H);
    g.strokeStyle=LN;g.lineWidth=1;for(j=LO;j<=HI;j+=12){g.beginPath();g.moveTo(X0,Y(j));g.lineTo(X1,Y(j));g.stroke();txt(g,String(j),X0-6,Y(j)+4,MU,'right')}
    for(j=0;j<=T;j+=4){g.beginPath();g.moveTo(X(j),Y0);g.lineTo(X(j),Y1);g.stroke();txt(g,j+' s',X(j),Y1+16,MU,'center')}
    g.fillStyle='rgba(60,80,160,.10)';g.beginPath();g.moveTo(X(0),Y(LO));for(j=0;j<=i;j++)g.lineTo(X(j/FS),Y(L[j]));g.lineTo(X(i/FS),Y(LO));g.fill();
    SER.forEach(function(s,si){g.strokeStyle=s[2];g.lineWidth=2.2;g.beginPath();for(j=0;j<=i;j++){var yy=Y(R[s[0]][j]);if(j===0)g.moveTo(X(0),yy);else g.lineTo(X(j/FS),yy)}g.stroke();
      txt(g,s[1]+' '+fmt(R[s[0]][i],1),X1+10,Y0+16+si*20,s[2],'left','700 11px Helvetica,Arial,sans-serif')});
    g.strokeStyle=INK;g.lineWidth=1;g.beginPath();g.moveTo(X(i/FS),Y0);g.lineTo(X(i/FS),Y1);g.stroke();
    txt(g,'livello del segnale (area grigia): sinusoide con RMS indicato',X0,Y1+30,MU);
    info(root,'Tempo '+fmt(i/FS,1)+' s · segnale RMS <b>'+fmt(L[i],1)+' dB</b> · picco '+fmt(R.pk[i],1)+' · VU '+fmt(R.vu[i],1)+' · momentaneo '+fmt(R.mom[i],1)+' · short term '+fmt(R.st[i],1)+' · integrato '+fmt(R.int[i],1)+' dB. Modello semplificato: livelli RMS senza la pesatura K e senza il gating dei LUFS reali (ITU-R BS.1770).')}
  loop(root,draw);
}

/* ---------- 7. curve di ponderazione A, B, C, D ---------- */
function wA(f){var f2=f*f,r=148693636*f2*f2/((f2+424.36)*Math.sqrt((f2+11599.29)*(f2+544496.41))*(f2+148693636));return 20*Math.log10(r)+2}
function wB(f){var f2=f*f,r=148693636*f2*f/((f2+424.36)*Math.sqrt(f2+25122.25)*(f2+148693636));return 20*Math.log10(r)+.17}
function wC(f){var f2=f*f,r=148693636*f2/((f2+424.36)*(f2+148693636));return 20*Math.log10(r)+.06}
function wD(f){var f2=f*f,h=(Math.pow(1037918.48-f2,2)+1080768.16*f2)/(Math.pow(9837328-f2,2)+11723776*f2),r=f/6.8966888496476e-5*Math.sqrt(h/((f2+79919.29)*(f2+1345600)));return 20*Math.log10(r)}
function pesi(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  outf(root,'lf',function(v){return fmt(Math.pow(10,v),0)});outf(root,'vol',function(v){return fmt(v,0)});wire(root);
  var X0=56,X1=W-20,Y0=20,Y1=H-34,LO=-60,HI=16;
  function X(f){return X0+(Math.log10(f)-1)/3.3*(X1-X0)}function Y(d){return Y1-(Math.max(Math.min(d,HI),LO)-LO)/(HI-LO)*(Y1-Y0)}
  var CV=[['A',wA,RD],['B',wB,C1],['C',wC,OK],['D',wD,C3]];
  function draw(){
    var f=Math.pow(10,val(root,'lf')),i,j;g.clearRect(0,0,W,H);
    g.strokeStyle=LN;g.lineWidth=1;[10,20,50,100,200,500,1000,2000,5000,10000,20000].forEach(function(v){g.beginPath();g.moveTo(X(v),Y0);g.lineTo(X(v),Y1);g.stroke();txt(g,v>=1000?(v/1000)+'k':String(v),X(v),Y1+16,MU,'center')});
    for(j=LO;j<=HI;j+=10){g.beginPath();g.moveTo(X0,Y(j));g.lineTo(X1,Y(j));g.stroke();txt(g,sg(j,0),X0-6,Y(j)+4,MU,'right')}
    txt(g,'dB',X0-6,Y0-6,MU,'right');txt(g,'Hz',X1,Y1+30,MU,'right');
    CV.forEach(function(c,ci){g.strokeStyle=c[2];g.lineWidth=2.4;g.beginPath();for(i=0;i<=300;i++){var ff=10*Math.pow(2000,i/300);var y=Y(c[1](ff));if(i===0)g.moveTo(X(ff),y);else g.lineTo(X(ff),y)}g.stroke();txt(g,'curva '+c[0],X1-70,Y0+14+ci*16,c[2],'left',BOLD)});
    g.strokeStyle=INK;g.setLineDash([4,4]);g.beginPath();g.moveTo(X(f),Y0);g.lineTo(X(f),Y1);g.stroke();g.setLineDash([]);
    CV.forEach(function(c){g.fillStyle=c[2];g.beginPath();g.arc(X(f),Y(c[1](f)),4.5,0,TAU);g.fill()});
    info(root,'<b>'+fmt(f,0)+' Hz</b>: correzione A <b>'+sg(wA(f),1)+' dB</b> · B '+sg(wB(f),1)+' dB · C '+sg(wC(f),1)+' dB · D '+sg(wD(f),1)+' dB. Un livello di 60 dB a questa frequenza vale '+fmt(60+wA(f),1)+' dBA e '+fmt(60+wC(f),1)+' dBC. A 1 kHz le curve valgono 0 dB.')}
  root._redraw=draw;draw();init(root);
  sound(root,function(c,m){var o=c.createOscillator();o.connect(m);o.start();function up(){o.frequency.value=Math.pow(10,val(root,'lf'))}up();return{update:up,stop:function(){o.stop()}}});
}

/* ---------- 8. inviluppo ADSR ---------- */
function env(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,cnv=k.el,cv=$(root,'[name=curve]'),vw=$(root,'[name=view]'),tg=$(root,'[name=tgt]'),pl=$(root,'[data-note]');
  ['a','d','r','gate','fr','lr','ld','vol'].forEach(function(n){outf(root,n,function(v){return fmt(v,0)})});outf(root,'s',function(v){return fmt(v*100,0)});wire(root);
  var FLOOR=1e-4,TMAX=4000,X0=44,X1=600,AX=712,YT=96,YB=232,TY0=292,TY1=372,phase=0,drag=null,hov=null,i;
  function seg(v0,v1,u,expo){if(!expo)return v0+(v1-v0)*u;var a=Math.max(v0,FLOOR),b=Math.max(v1,FLOOR);return a*Math.pow(b/a,u)}
  function E(t,P){var a=P.a,d=P.d,s=P.s,r=P.r,ga=P.gate,ex=P.ex,l0;
    if(t<0)return 0;
    if(t<ga){if(t<a)return seg(ex?FLOOR:0,1,t/a,ex);if(t<a+d)return seg(1,s,(t-a)/d,ex);return s}
    l0=ga<a?seg(ex?FLOOR:0,1,ga/a,ex):ga<a+d?seg(1,s,(ga-a)/d,ex):s;
    if(t>=ga+r)return 0;return seg(l0,ex?FLOOR:0,(t-ga)/r,ex)}
  function P_(){return{a:val(root,'a')/1000,d:val(root,'d')/1000,s:val(root,'s'),r:val(root,'r')/1000,gate:val(root,'gate')/1000,ex:cv.value==='exp',lr:val(root,'lr'),ld:val(root,'ld'),T:tg.value}}
  function X(t){return X0+t*1000/TMAX*(X1-X0)}
  function tOf(x){return(x-X0)/(X1-X0)*TMAX/1000}
  function dbv(){return vw.value==='db'&&tg.value==='amp'}
  function Yv(v){if(dbv())return YB-(Math.max(20*Math.log10(Math.max(v,1e-6)),-60)+60)/60*(YB-YT);return YB-v*(YB-YT)}
  function Vy(y){var u=Math.max(0,Math.min(1,(YB-y)/(YB-YT)));return dbv()?Math.pow(10,(u*60-60)/20):u}
  function setv(n,v){var i=$(root,'[name='+n+']');if(!i)return;v=Math.max(+i.min,Math.min(+i.max,v));i.value=v;i._u&&i._u()}
  function pts(P){return{peak:{x:X(P.a),y:Yv(1)},dec:{x:X(P.a+P.d),y:Yv(P.s)},gt:{x:X(P.gate),y:Yv(P.s)},rel:{x:X(P.gate+P.r),y:Yv(0)}}}
  function pos(ev){var r=cnv.getBoundingClientRect();return{x:(ev.clientX-r.left)*W/r.width,y:(ev.clientY-r.top)*H/r.height}}
  function hit(p){var P=P_(),h=pts(P),best=null,bd=20,n;for(n in h){var d=Math.hypot(h[n].x-p.x,h[n].y-p.y);if(d<bd){bd=d;best=n}}
    if(Math.hypot(AX-p.x,YB-p.y)<20)return'play';return best}
  cnv.style.touchAction='none';cnv.style.cursor='default';
  cnv.addEventListener('pointerdown',function(ev){var p=pos(ev),h=hit(p);if(!h)return;if(h==='play'){play();return}drag=h;cnv.setPointerCapture(ev.pointerId);ev.preventDefault();move(p)});
  cnv.addEventListener('pointermove',function(ev){var p=pos(ev);if(drag){move(p);return}var h=hit(p);if(h!==hov){hov=h;cnv.style.cursor=h?(h==='play'?'pointer':'grab'):'default';root._redraw()}});
  cnv.addEventListener('pointerup',function(){drag=null;cnv.style.cursor=hov?'grab':'default'});
  cnv.addEventListener('pointerleave',function(){if(!drag&&hov){hov=null;root._redraw()}});
  function move(p){var P=P_(),t=Math.max(0,tOf(p.x))*1000;
    if(drag==='peak')setv('a',t);
    else if(drag==='dec'){setv('d',t-P.a*1000);if(tg.value!=='x')setv('s',Vy(p.y))}
    else if(drag==='gt')setv('gate',Math.max(t,(P.a+P.d)*1000+50));
    else if(drag==='rel')setv('r',t-P.gate*1000);
    fix();root._redraw();root._upd&&root._upd()}
  function fix(){var P=P_(),mn=(P.a+P.d)*1000+50;if(P.gate*1000<mn)setv('gate',mn);var rm=TMAX-val(root,'gate');var ri=$(root,'[name=r]');ri.max=Math.max(5,Math.min(1500,rm));if(+ri.value>+ri.max)setv('r',+ri.max)}
  ['a','d'].forEach(function(n){$(root,'[name='+n+']').addEventListener('input',fix)});$(root,'[name=gate]').addEventListener('input',fix);
  var TN={amp:['AMPIEZZA',function(v){return fmt(v,2)}],rate:['FREQUENZA LFO',function(v,P){return fmt(v*P.lr,1)+' Hz'}],depth:['PROFONDITÀ LFO',function(v,P){return fmt(v*P.ld,0)+' cent'}]};
  function trace(P,t,tot){/* ritorna valore della traccia per t */
    if(P.T==='amp')return E(t,P)*Math.sin(TAU*30*t/ (tot||1));
    return 0}
  function draw(t){
    var P=P_(),h=pts(P),tot=P.gate+P.r,n,lab,y,db_=dbv();g.clearRect(0,0,W,H);
    /* griglia e assi */
    g.strokeStyle=LN;g.lineWidth=1;
    if(db_){for(i=-60;i<=0;i+=12){y=Yv(Math.pow(10,i/20));g.beginPath();g.moveTo(X0,y);g.lineTo(X1,y);g.stroke();txt(g,i+' dB',X0-6,y+4,MU,'right','11px Helvetica,Arial,sans-serif')}}
    else{for(i=0;i<=1;i+=.25){y=Yv(i);g.beginPath();g.moveTo(X0,y);g.lineTo(X1,y);g.stroke();txt(g,fmt(i,2),X0-6,y+4,MU,'right','11px Helvetica,Arial,sans-serif')}}
    for(i=0;i<=TMAX;i+=500){g.beginPath();g.moveTo(X(i/1000),YB);g.lineTo(X(i/1000),YB+5);g.stroke();if(i%1000===0)txt(g,fmt(i/1000,0)+' s',X(i/1000),YB+18,MU,'center','11px Helvetica,Arial,sans-serif')}
    g.strokeStyle=MU;g.lineWidth=1.4;g.beginPath();g.moveTo(X0,YB);g.lineTo(X1+10,YB);g.stroke();txt(g,'TEMPO',X1+14,YB+4,MU,'left','700 10px Helvetica,Arial,sans-serif');
    /* forma */
    g.fillStyle='rgba(109,59,224,.14)';g.beginPath();g.moveTo(X(0),Yv(0));for(i=0;i<=500;i++){var tt=i/500*TMAX/1000;g.lineTo(X(tt),Yv(E(tt,P)))}g.lineTo(X(TMAX/1000),Yv(0));g.fill();
    g.strokeStyle=C2;g.lineWidth=2.6;g.lineJoin='round';g.beginPath();for(i=0;i<=500;i++){var t2=i/500*TMAX/1000,yy=Yv(E(t2,P));if(i===0)g.moveTo(X(t2),yy);else g.lineTo(X(t2),yy)}g.stroke();
    /* parentesi con tempi */
    var F='700 10px Helvetica,Arial,sans-serif';
    function br(x0,x1,yb,name,ms){g.strokeStyle=C2;g.lineWidth=1.2;g.beginPath();g.moveTo(x0,yb+5);g.lineTo(x0,yb);g.lineTo(Math.max(x1,x0+1),yb);g.lineTo(Math.max(x1,x0+1),yb+5);g.stroke();txt(g,name,x0,yb-5,INK,'left',F);var wn=g.measureText(name).width;txt(g,fmt(ms,0)+' ms',x0+wn+6,yb-5,MU,'left','10px Helvetica,Arial,sans-serif')}
    br(X(0),X(P.a),26,'ATTACCO',P.a*1000);br(X(P.a),X(P.a+P.d),50,'DECADIMENTO',P.d*1000);br(X(P.gate),X(P.gate+P.r),74,'RILASCIO',P.r*1000);
    if(h.gt.x-h.dec.x>70){txt(g,'SOSTEGNO '+(db_?fmt(db(P.s),1)+' dB':fmt(P.s*100,0)+' %'),(h.dec.x+h.gt.x)/2,h.dec.y-12,INK,'center',F)}else txt(g,'S '+(db_?fmt(db(P.s),1)+' dB':fmt(P.s*100,0)+' %'),h.gt.x+12,h.gt.y-10,INK,'left',F);
    /* tasto rilasciato */
    g.setLineDash([3,4]);g.strokeStyle=MU;g.lineWidth=1;g.beginPath();g.moveTo(h.gt.x,YT-8);g.lineTo(h.gt.x,YB);g.stroke();g.setLineDash([]);
    /* maniglie */
    ['peak','dec','gt','rel'].forEach(function(nm){var p=h[nm],on=hov===nm||drag===nm;g.fillStyle='#fff';g.strokeStyle=C2;g.lineWidth=on?3:2;g.beginPath();g.arc(p.x,p.y,on?9:7,0,TAU);g.fill();g.stroke()});
    /* asse del parametro */
    g.strokeStyle=MU;g.lineWidth=1.4;g.beginPath();g.moveTo(AX,YB);g.lineTo(AX,YT-18);g.stroke();g.fillStyle=MU;g.beginPath();g.moveTo(AX-4,YT-14);g.lineTo(AX+4,YT-14);g.lineTo(AX,YT-22);g.fill();
    txt(g,TN[P.T][0],AX,YT-30,INK,'center',F);
    var ph=phase>0&&phase<=tot,ev=ph?E(phase,P):0;
    for(i=0;i<=1;i+=.25){g.strokeStyle=LN;g.beginPath();g.moveTo(AX-4,Yv(i));g.lineTo(AX+4,Yv(i));g.stroke()}
    var ty=Yv(ev),pul=ph?1+.15*Math.sin(t*14):1;
    g.fillStyle=ph?C3:'#fff';g.strokeStyle=C3;g.lineWidth=2.4;g.beginPath();g.arc(AX,ty,13*pul,0,TAU);g.fill();g.stroke();
    if(!ph){g.fillStyle=C3;g.beginPath();g.moveTo(AX-4,ty-5);g.lineTo(AX+6,ty);g.lineTo(AX-4,ty+5);g.fill()}
    txt(g,TN[P.T][1](ev,P),AX+20,ty+4,INK,'left','11px Helvetica,Arial,sans-serif');
    if(ph){g.strokeStyle='rgba(214,36,159,.55)';g.lineWidth=1.2;g.setLineDash([4,3]);g.beginPath();g.moveTo(X(phase),YT-8);g.lineTo(X(phase),TY1);g.moveTo(X(phase),Yv(ev));g.lineTo(AX-13,Yv(ev));g.stroke();g.setLineDash([]);g.fillStyle=C3;g.beginPath();g.arc(X(phase),Yv(ev),5,0,TAU);g.fill()}
    /* traccia risultante */
    var mid=(TY0+TY1)/2,hh=(TY1-TY0)/2-4;
    g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(X0,mid);g.lineTo(X1,mid);g.stroke();
    txt(g,P.T==='amp'?'ONDA RISULTANTE: e(t)·sin(2πft)':'ALTEZZA DELLA NOTA (scostamento in cent, vibrato)',X0,TY0-10,INK,'left',F);
    var N=560,ph0=0,dt=TMAX/1000/N,lastX=0;
    function trv(tt){return 0}
    var a1=[],ph1=0;
    for(i=0;i<=N;i++){var ts=i*dt,v;
      if(ts>tot){break}
      if(P.T==='amp')v=E(ts,P)*Math.sin(TAU*26*ts);
      else if(P.T==='rate'){ph1+=TAU*P.lr*E(ts,P)*dt;v=Math.sin(ph1)}
      else v=E(ts,P)*Math.sin(TAU*P.lr*ts);
      a1.push([X(ts),mid-v*hh,ts])}
    function path(lim){g.beginPath();var m=false;a1.forEach(function(q){if(q[2]>lim)return;if(!m){g.moveTo(q[0],q[1]);m=true}else g.lineTo(q[0],q[1])});g.stroke()}
    g.lineWidth=1.4;g.strokeStyle=ph?'rgba(11,111,192,.28)':C1;path(1e9);if(ph){g.strokeStyle=C1;g.lineWidth=1.8;path(phase)}
    if(P.T!=='amp'){txt(g,'+'+fmt(P.ld,0)+' cent',X1+6,TY0+10,MU,'left','10px Helvetica,Arial,sans-serif');txt(g,'−'+fmt(P.ld,0)+' cent',X1+6,TY1,MU,'left','10px Helvetica,Arial,sans-serif')}
    var msg=P.T==='amp'?'L’inviluppo moltiplica l’ampiezza del suono':P.T==='rate'?'L’inviluppo controlla la velocità dell’LFO (massimo '+fmt(P.lr,0)+' Hz): il vibrato parte lento e accelera':'L’inviluppo controlla la profondità dell’LFO (massimo '+fmt(P.ld,0)+' cent a '+fmt(P.lr,0)+' Hz): il vibrato entra gradualmente';
    info(root,msg+'. A = '+fmt(P.a*1000,0)+' ms · D = '+fmt(P.d*1000,0)+' ms · S = '+fmt(P.s*100,0)+' % · R = '+fmt(P.r*1000,0)+' ms · tasto premuto per '+fmt(P.gate*1000,0)+' ms. '+(P.ex?'Segmenti esponenziali: rette in scala dB.':'Segmenti lineari: in scala dB diventano curve.'))}
  function play(){var c=audio();if(!c){pl.textContent='Audio non disponibile';return}
    var P=P_(),t0=c.currentTime+.03,tot=P.gate+P.r,vol=(val(root,'vol')/100)*.5,f=val(root,'fr'),o=c.createOscillator(),g2=c.createGain(),n=Math.max(64,Math.round(tot*200)),arr=new Float32Array(n),lf=c.createOscillator(),lg=c.createGain(),j;
    o.type='sine';o.frequency.value=f;o.connect(g2);g2.connect(c.destination);
    lf.connect(lg);lg.connect(o.detune);
    if(P.T==='amp'){for(j=0;j<n;j++)arr[j]=E(j/(n-1)*tot,P)*vol;lf.frequency.value=0;lg.gain.value=0;g2.gain.setValueAtTime(0,t0);g2.gain.setValueCurveAtTime(arr,t0,tot);g2.gain.setValueAtTime(0,t0+tot+.01)}
    else{g2.gain.setValueAtTime(0,t0);g2.gain.linearRampToValueAtTime(vol,t0+.02);g2.gain.setValueAtTime(vol,t0+tot-.05);g2.gain.linearRampToValueAtTime(0,t0+tot);
      if(P.T==='rate'){lg.gain.value=P.ld;for(j=0;j<n;j++)arr[j]=Math.max(.01,E(j/(n-1)*tot,P)*P.lr);lf.frequency.setValueAtTime(arr[0],t0);lf.frequency.setValueCurveAtTime(arr,t0,tot)}
      else{lf.frequency.value=P.lr;for(j=0;j<n;j++)arr[j]=E(j/(n-1)*tot,P)*P.ld;lg.gain.setValueAtTime(0,t0);lg.gain.setValueCurveAtTime(arr,t0,tot)}}
    lf.start(t0);lf.stop(t0+tot+.05);o.start(t0);o.stop(t0+tot+.05);pl._t0=performance.now()+30}
  loop(root,function(t){var P=P_(),tot=P.gate+P.r;if(pl._t0!=null){phase=Math.max(0,(performance.now()-pl._t0)/1000);if(phase>tot){phase=0;pl._t0=null}}draw(t)});
  pl.addEventListener('click',play);
  tg.addEventListener('change',function(){root._redraw()});
  init(root);fix();
}

/* ---------- 9. ITD e ILD: geometria ---------- */
function itd(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  outf(root,'th',function(v){return sg(v,0)});outf(root,'f',function(v){return fmt(Math.pow(10,v),0)});outf(root,'d',function(v){return fmt(v,0)});wire(root);
  function draw(t){
    var th=val(root,'th')*Math.PI/180,f=Math.pow(10,val(root,'f')),d=val(root,'d')/100,sc=300,cx=W/2-150,cy=H/2+20,R=d/2*sc,lam=C/f,dist=1.05*sc,i;g.clearRect(0,0,W,H);
    var sx=cx+dist*Math.sin(th),sy=cy-dist*Math.cos(th);
    var el={x:cx-R,y:cy},er={x:cx+R,y:cy};
    g.strokeStyle=LN;g.lineWidth=1;g.setLineDash([3,4]);g.beginPath();g.moveTo(cx,cy-1.2*sc);g.lineTo(cx,cy+.5*sc);g.stroke();g.setLineDash([]);
    var maxr=dist+R+60,off=(t*60)%(lam*sc);
    g.strokeStyle='rgba(11,111,192,.35)';g.lineWidth=1.4;for(var r=off;r<maxr;r+=lam*sc){if(r<8)continue;g.beginPath();g.arc(sx,sy,r,0,TAU);g.stroke()}
    g.fillStyle='#e9edf8';g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(cx,cy,R,0,TAU);g.fill();g.stroke();
    g.beginPath();g.moveTo(cx-8,cy-R+2);g.lineTo(cx,cy-R-12);g.lineTo(cx+8,cy-R+2);g.stroke();
    g.fillStyle=INK;g.fillRect(cx-R-6,cy-9,6,18);g.fillRect(cx+R,cy-9,6,18);txt(g,'S',cx-R-12,cy+4,INK,'right',BOLD);txt(g,'D',cx+R+14,cy+4,INK,'left',BOLD);
    var dl=Math.hypot(sx-el.x,sy-el.y),dr=Math.hypot(sx-er.x,sy-er.y);
    g.setLineDash([5,4]);g.lineWidth=1.6;g.strokeStyle=C2;g.beginPath();g.moveTo(sx,sy);g.lineTo(el.x,el.y);g.stroke();g.strokeStyle=C3;g.beginPath();g.moveTo(sx,sy);g.lineTo(er.x,er.y);g.stroke();g.setLineDash([]);
    g.fillStyle=RD;g.beginPath();g.arc(sx,sy,9,0,TAU);g.fill();
    var dd=d*Math.sin(th),it=dd/C,ph=360*f*it,itmax=d/C,flim=C/(2*d);
    var reg=f<flim?'ITD efficace (λ > 2d: differenza di fase inferiore a 180°)':f<1500?'zona di transizione: ITD e ILD insieme':'ILD efficace (testa che fa ombra, λ vicina alle dimensioni della testa)';
    txt(g,'S = orecchio sinistro · D = orecchio destro',W-20,H-10,MU,'right');
    txt(g,'λ = c/f = '+fmt(lam*100,0)+' cm',W-20,24,C1,'right',BOLD);
    txt(g,'differenza di cammino Δd = d·sin θ = '+fmt(Math.abs(dd)*100,1)+' cm',W-20,44,INK,'right');
    info(root,'Angolo θ = <b>'+sg(th*180/Math.PI,0)+'°</b> dal fronte ('+(th>0?'destra':th<0?'sinistra':'centro')+') · ITD = Δd/c = <b>'+fmt(Math.abs(it)*1000,2)+' ms</b> (massimo d/c = '+fmt(itmax*1000,2)+' ms) · a '+fmt(f,0)+' Hz la differenza di fase è <b>'+fmt(Math.abs(ph),0)+'°</b>'+(Math.abs(ph)>180?' (oltre 180°: ambigua)':'')+' · fino a '+fmt(flim,0)+' Hz (λ = 2d) l’ITD non è ambigua. '+reg+'.')}
  loop(root,draw);init(root);
}

/* ---------- 10. lateralizzazione con ITD e ILD (cuffie) ---------- */
function lat(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,src=$(root,'[name=src]'),rng=$(root,'[name=rng]'),it=$(root,'[name=itd]');
  outf(root,'itd',function(v){return sg(v,2)});outf(root,'ild',function(v){return sg(v,0)});outf(root,'vol',function(v){return fmt(v,0)});wire(root);
  rng.addEventListener('change',function(){var m=rng.value==='haas';it.min=m?-40:-1;it.max=m?40:1;it.step=m?1:.05;it.value=0;it._u();root._redraw();root._upd&&root._upd()});
  function sig(kind,tt,seed){if(kind==='t500')return Math.sin(TAU*500*tt);if(kind==='t3k')return Math.sin(TAU*3000*tt);var x=Math.sin(tt*12345.6+seed)*43758.5453;return 2*(x-Math.floor(x))-1}
  function draw(){
    var itd=val(root,'itd')/1000,ild=val(root,'ild'),kind=src.value,gl=lin(-ild/2),gr=lin(ild/2),m=Math.max(gl,gr),i;g.clearRect(0,0,W,H);
    var x0=60,x1=W-20,span=kind==='t3k'?.0025:.006;
    [[ 'Orecchio sinistro',C1,gl,itd>0?itd:0,90],['Orecchio destro',C3,gr,itd<0?-itd:0,230]].forEach(function(c){var cy=c[4];g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(x0,cy);g.lineTo(x1,cy);g.stroke();
      txt(g,c[0]+' (livello '+sg(db(c[2]/Math.sqrt(m*m))+0,1)+' dB)',x0,cy-60,c[1],'left',BOLD);
      g.strokeStyle=c[1];g.lineWidth=2.2;g.beginPath();for(i=0;i<=600;i++){var tt=i/600*span-c[3],y=tt<0?0:sig(kind,tt,1)*c[2]/m;if(kind==='noise'&&tt>=0)y=sig(kind,Math.round(tt*20000)/20000,1)*c[2]/m;if(i===0)g.moveTo(x0,cy-y*46);else g.lineTo(x0+i/600*(x1-x0),cy-y*46)}g.stroke();
      if(c[3]>0){g.strokeStyle=MU;g.setLineDash([3,3]);g.beginPath();g.moveTo(x0+c[3]/span*(x1-x0),cy-52);g.lineTo(x0+c[3]/span*(x1-x0),cy+52);g.stroke();g.setLineDash([])}});
    g.strokeStyle=MU;g.setLineDash([3,3]);g.beginPath();g.moveTo(x0,40);g.lineTo(x0,280);g.stroke();g.setLineDash([]);
    var side=itd>0?1:itd<0?-1:0,sl=ild>0?1:ild<0?-1:0,a=Math.abs(itd*1000);
    var msg=rng.value==='haas'?(itd===0?'nessun ritardo':'ritardo '+fmt(Math.abs(itd*1000),0)+' ms: oltre circa 1 ms il segnale anticipato domina (precedenza, effetto Haas)'):(Math.abs(itd*1000)>.7?'ITD oltre il massimo naturale di una testa umana (≈ 0,6 ms)':'ITD entro il massimo naturale (≈ 0,6 ms)');
    var agree=side&&sl?(side===sl?'ITD e ILD concordi: sorgente verso '+(side>0?'destra':'sinistra'):'ITD e ILD discordi: indizi in conflitto'):(side||sl?'un solo indizio attivo, verso '+((side||sl)>0?'destra':'sinistra'):'segnale identico alle due orecchie: immagine al centro');
    info(root,'ITD = <b>'+sg(itd*1000,2)+' ms</b> (positivo = canale sinistro ritardato) · ILD = <b>'+sg(ild,0)+' dB</b> (positivo = destro più forte). '+msg+'. '+agree+'. Usa le cuffie.')}
  root._redraw=draw;draw();init(root);
  sound(root,function(c,m){
    var src0,mg=c.createChannelMerger(2),gl=c.createGain(),gr=c.createGain(),dl=c.createDelay(.2),dr=c.createDelay(.2);
    if(src.value==='noise'){src0=c.createBufferSource();src0.buffer=noiseBuf(c);src0.loop=true}else{src0=c.createOscillator();src0.frequency.value=src.value==='t500'?500:3000}
    var pre=c.createGain();pre.gain.value=src.value==='noise'?.5:1;
    src0.connect(pre);pre.connect(dl);pre.connect(dr);dl.connect(gl);dr.connect(gr);gl.connect(mg,0,0);gr.connect(mg,0,1);mg.connect(m);src0.start();
    function up(){var itd=val(root,'itd')/1000,ild=val(root,'ild');dl.delayTime.value=itd>0?itd:0;dr.delayTime.value=itd<0?-itd:0;gl.gain.value=lin(-ild/2);gr.gain.value=lin(ild/2)}
    up();return{update:up,stop:function(){src0.stop()}}});
  src.addEventListener('change',function(){if(root._stopSound)root._stopSound()});
}

/* ---------- 11. leggi di panning ---------- */
function pan(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,law=$(root,'[name=law]');
  outf(root,'pos',function(v){return sg(v,0)});outf(root,'vol',function(v){return fmt(v,0)});wire(root);
  function gains(p,l){/* p in [0,1]: 0 = sinistra, 1 = destra */
    var lg,rg;if(l==='lin'){lg=1-p;rg=p}else if(l==='cp'){lg=Math.cos(p*Math.PI/2);rg=Math.sin(p*Math.PI/2)}else{lg=Math.sqrt((1-p)*Math.cos(p*Math.PI/2));rg=Math.sqrt(p*Math.sin(p*Math.PI/2))}
    return[lg,rg]}
  var X0=60,X1=W-30,Y0=24,Y1=H-50;
  function X(p){return X0+p*(X1-X0)}function Y(d){return Y1-(Math.max(d,-24)+24)/27*(Y1-Y0)}
  function draw(){
    var pos=val(root,'pos'),p=(pos+100)/200,l=law.value,gg=gains(p,l),i,j;g.clearRect(0,0,W,H);
    g.strokeStyle=LN;g.lineWidth=1;for(j=-24;j<=3;j+=6){g.beginPath();g.moveTo(X0,Y(j));g.lineTo(X1,Y(j));g.stroke();txt(g,sg(j,0)+' dB',X0-6,Y(j)+4,MU,'right')}
    [0,.25,.5,.75,1].forEach(function(v){g.beginPath();g.moveTo(X(v),Y0);g.lineTo(X(v),Y1);g.stroke();txt(g,v===0?'sinistra':v===1?'destra':v===.5?'centro':'',X(v),Y1+16,MU,'center')});
    var S=[['Canale sinistro',C1,0],['Canale destro',C3,1],['Potenza totale',INK,2]];
    S.forEach(function(s){g.strokeStyle=s[1];g.lineWidth=s[2]===2?1.8:2.6;if(s[2]===2)g.setLineDash([6,4]);g.beginPath();for(i=0;i<=200;i++){var pp=i/200,q=gains(pp,l),v=s[2]===2?10*Math.log10(q[0]*q[0]+q[1]*q[1]+1e-12):db(q[s[2]]);if(i===0)g.moveTo(X(pp),Y(v));else g.lineTo(X(pp),Y(v))}g.stroke();g.setLineDash([])});
    txt(g,'canale sinistro',X(.5),Y(-14),C1,'center',BOLD);txt(g,'canale destro',X(.5),Y(-17.5),C3,'center',BOLD);txt(g,'potenza totale L²+R²',X(.5),Y(-21),INK,'center',BOLD);
    g.setLineDash([4,4]);g.strokeStyle=C2;g.lineWidth=1.6;g.beginPath();g.moveTo(X(p),Y0);g.lineTo(X(p),Y1);g.stroke();g.setLineDash([]);
    [[gg[0],C1],[gg[1],C3]].forEach(function(q){g.fillStyle=q[1];g.beginPath();g.arc(X(p),Y(db(q[0])),5,0,TAU);g.fill()});
    var c=gains(.5,l);
    info(root,'Posizione <b>'+sg(pos,0)+'</b> · guadagno sinistro <b>'+fmt(gg[0],3)+'</b> ('+(gg[0]>0?fmt(db(gg[0]),1):'−∞')+' dB) · destro <b>'+fmt(gg[1],3)+'</b> ('+(gg[1]>0?fmt(db(gg[1]),1):'−∞')+' dB) · potenza totale '+fmt(10*Math.log10(gg[0]*gg[0]+gg[1]*gg[1]),2)+' dB · al centro ciascun canale è a '+fmt(db(c[0]),1)+' dB.')}
  root._redraw=draw;draw();init(root);
  sound(root,function(c,m){
    var s=c.createBufferSource();s.buffer=noiseBuf(c);s.loop=true;var pre=c.createGain();pre.gain.value=.5,gl=c.createGain(),gr=c.createGain(),mg=c.createChannelMerger(2);
    s.connect(pre);pre.connect(gl);pre.connect(gr);gl.connect(mg,0,0);gr.connect(mg,0,1);mg.connect(m);s.start();
    function up(){var q=gains((val(root,'pos')+100)/200,law.value);gl.gain.value=q[0];gr.gain.value=q[1]}up();return{update:up,stop:function(){s.stop()}}});
}

/* ---------- 12. coordinate: azimut, elevazione, x y z ---------- */
function sfera(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h;
  outf(root,'az',function(v){return sg(v,0)});outf(root,'el',function(v){return sg(v,0)});outf(root,'r',function(v){return fmt(v,1)});wire(root);
  var ox=W*.42,oy=H*.62,S=120;
  function P(x,y,z){return[ox+(x+y*.5)*S,oy-(z+y*.32)*S]}
  function draw(){
    var az=val(root,'az')*Math.PI/180,el=val(root,'el')*Math.PI/180,r=val(root,'r'),i;g.clearRect(0,0,W,H);
    var x=Math.cos(el)*Math.cos(az),y=Math.cos(el)*Math.sin(az),z=Math.sin(el);
    g.strokeStyle=LN;g.lineWidth=1;for(i=-1.5;i<=1.5;i+=.5){var a=P(i,-1.5,0),b=P(i,1.5,0);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();a=P(-1.5,i,0);b=P(1.5,i,0);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
    function ax(v,col,lab){var o=P(0,0,0),e=P(v[0],v[1],v[2]);g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(e[0],e[1]);g.stroke();txt(g,lab,e[0]+6,e[1]-4,col,'left',BOLD)}
    ax([1.6,0,0],'#0aa6c8','x (destra)');ax([0,1.6,0],'#d6249f','y (avanti)');ax([0,0,1.4],'#d8a800','z (alto)');
    var o=P(0,0,0);g.fillStyle='#e9edf8';g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(o[0],o[1],13,0,TAU);g.fill();g.stroke();var nz=P(0,.2,0);g.beginPath();g.moveTo(o[0]-4,o[1]-12);g.lineTo(nz[0]+0,o[1]-20);g.lineTo(o[0]+4,o[1]-12);g.stroke();
    var pp=P(x,y,z),pg=P(x,y,0);
    g.setLineDash([4,4]);g.strokeStyle=MU;g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(pg[0],pg[1]);g.lineTo(pp[0],pp[1]);g.stroke();g.setLineDash([]);
    g.strokeStyle=C1;g.lineWidth=2.2;g.beginPath();for(i=0;i<=40;i++){var a2=az*i/40,q=P(.55*Math.cos(a2),.55*Math.sin(a2),0);if(i===0)g.moveTo(q[0],q[1]);else g.lineTo(q[0],q[1])}g.stroke();
    g.strokeStyle='#0a8f4e';g.beginPath();for(i=0;i<=40;i++){var e2=el*i/40,q2=P(Math.cos(e2)*Math.cos(az)*.7,Math.cos(e2)*Math.sin(az)*.7,Math.sin(e2)*.7);if(i===0)g.moveTo(q2[0],q2[1]);else g.lineTo(q2[0],q2[1])}g.stroke();
    var qa=P(.7*Math.cos(az/2),.7*Math.sin(az/2),0);txt(g,'θ',qa[0]-4,qa[1]+16,C1,'center','700 15px Helvetica,Arial,sans-serif');
    var qe=P(.85*Math.cos(el/2)*Math.cos(az),.85*Math.cos(el/2)*Math.sin(az),.85*Math.sin(el/2));txt(g,'φ',qe[0]+12,qe[1]+4,OK,'center','700 15px Helvetica,Arial,sans-serif');
    g.fillStyle=RD;g.beginPath();g.arc(pp[0],pp[1],9,0,TAU);g.fill();txt(g,'sorgente',pp[0]+12,pp[1]-8,RD,'left',BOLD);
    var front=90-val(root,'az');front=((front+180)%360+360)%360-180;
    var lat=Math.abs(x)<.02?'sul piano mediano: ITD e ILD ≈ 0, solo gli indizi spettrali dell’HRTF distinguono davanti/dietro e alto/basso':'lateralizzata verso '+(x>0?'destra':'sinistra');
    info(root,'θ = <b>'+sg(val(root,'az'),0)+'°</b> (dall’asse x) · φ = <b>'+sg(val(root,'el'),0)+'°</b> · distanza '+fmt(r,1)+' m → x = <b>'+fmt(r*x,2)+'</b>, y = <b>'+fmt(r*y,2)+'</b>, z = <b>'+fmt(r*z,2)+'</b> m. Angolo dal fronte (0° = davanti, positivo a destra) = '+sg(front,0)+'°. Sorgente '+lat+'.')}
  root._redraw=draw;draw();init(root);
}

var map={ampl:ampl,scale:scale,deci:deci,liv:liv,allin:allin,meter:meter,pesi:pesi,env:env,itd:itd,lat:lat,pan:pan,sfera:sfera};
document.querySelectorAll('[data-lv]').forEach(function(r){var f=map[r.getAttribute('data-lv')];if(f){try{f(r)}catch(e){console.error('demo '+r.getAttribute('data-lv'),e)}}});
})();
