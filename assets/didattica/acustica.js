/* Laboratorio di acustica: Canvas 2D + Web Audio, nessuna dipendenza. */
(function(){
'use strict';
var C=343,TAU=2*Math.PI,I0=1e-12;
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var INK='#14172a',MU='#555e7a',LN='rgba(60,80,160,.22)',C1='#0b6fc0',C2='#6d3be0',C3='#d6249f',BG='#fff';
function $(r,s){return r.querySelector(s)}
function cvs(c){var d=Math.min(window.devicePixelRatio||1,2),w=+c.getAttribute('width'),h=+c.getAttribute('height');c.width=w*d;c.height=h*d;var g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return{g:g,w:w,h:h,el:c}}
function fmt(x,d){return x.toLocaleString('it-IT',{maximumFractionDigits:d==null?2:d,minimumFractionDigits:0})}
function bind(root,n,fn){var i=$(root,'[name='+n+']');if(!i)return null;var o=$(root,'[data-out='+n+']');
  function u(){if(o)o.textContent=fn?fn(+i.value):i.value}
  i.addEventListener('input',function(){u();root._redraw&&root._redraw();root._upd&&root._upd()});u();return i}
var ac=null;
function audio(){if(!ac){var A=window.AudioContext||window.webkitAudioContext;if(A)ac=new A()}if(ac&&ac.state==='suspended')ac.resume();return ac}
/* pulsante Ascolta: build(ctx,master) -> {update(),stop(),nodes} */
function sound(root,build,label){
  var btn=$(root,'[data-sound]');if(!btn)return;var vol=bind(root,'vol'),h=null,m=null;label=label||'Ascolta';
  function vv(){return(vol?vol.value/100:.2)*.5}
  root._upd=function(){if(h){m.gain.setTargetAtTime(vv(),ac.currentTime,.02);h.update&&h.update()}};
  function stop(){if(!h)return;var hh=h,mm=m;h=null;mm.gain.setTargetAtTime(0,ac.currentTime,.02);setTimeout(function(){try{hh.stop()}catch(e){}mm.disconnect()},150);btn.setAttribute('aria-pressed','false');btn.textContent=label}
  root._stopSound=stop;
  btn.addEventListener('click',function(){
    if(h){stop();return}
    var c=audio();if(!c){btn.textContent='Audio non disponibile';return}
    m=c.createGain();m.gain.value=0;m.connect(c.destination);h=build(c,m);
    m.gain.setTargetAtTime(vv(),c.currentTime,.03);btn.setAttribute('aria-pressed','true');btn.textContent='Ferma';
    if(h.onstop)h.onstop=function(){stop()}});
}
function osc(c,type,f,dest){var o=c.createOscillator();o.type=type;o.frequency.value=f;o.connect(dest);o.start();return o}
function noiseBuf(c,s){var n=c.sampleRate*s|0,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;return b}
function loop(root,draw){
  var playing=!reduce,vis=true,t0=null,tt=0,raf=0,btn=$(root,'[data-play]');
  function frame(ts){if(t0==null)t0=ts;tt+=(ts-t0)/1000;t0=ts;draw(tt);raf=playing&&vis?requestAnimationFrame(frame):0}
  function start(){if(!raf&&playing&&vis){t0=null;raf=requestAnimationFrame(frame)}}
  function sb(){if(btn){btn.setAttribute('aria-pressed',playing?'false':'true');btn.textContent=playing?'Pausa':'Riprendi'}}
  if(btn)btn.addEventListener('click',function(){playing=!playing;sb();if(playing)start()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis)start()}).observe(root);
  root._redraw=function(){draw(tt)};sb();draw(0);start();
}
function axes(g,W,H,cy,label){g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(0,cy);g.lineTo(W,cy);g.stroke();
  if(label){g.fillStyle=MU;g.font='12px Helvetica,Arial,sans-serif';g.textAlign='left';g.fillText(label,6,H-5)}}
function txt(g,s,x,y,col,al,font){g.fillStyle=col||MU;g.textAlign=al||'left';g.font=font||'12px Helvetica,Arial,sans-serif';g.fillText(s,x,y)}
function line(g,col,w){g.strokeStyle=col;g.lineWidth=w||2;g.beginPath()}
function info(root,s){var i=$(root,'[data-info]');if(i)i.textContent=s}
function deg(r){return r*180/Math.PI}

/* 0. tipi di onde: trasversale, longitudinale, superficie dell'acqua */
function tipi(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,tI=$(root,'[name=tipo]'),lI=bind(root,'lam',function(v){return fmt(v,0)}),aI=bind(root,'a',function(v){return fmt(v,0)}),N=64,R=5;
  function draw(t){
    var ty=tI.value,lam=+lI.value,a=+aI.value,kk=TAU/lam,ph=TAU*t/3,x0=30,dx=(W-60)/(N-1),cy=H/2,rh=26,r,i;g.clearRect(0,0,W,H);
    for(r=0;r<R;r++){var y0=cy+(r-(R-1)/2)*rh;
      for(i=0;i<N;i++){var xe=x0+i*dx,arg=kk*(xe-x0)-ph,px=xe,py=y0;
        if(ty==='tra')py=y0+a*Math.sin(arg);else if(ty==='lon')px=xe+a*Math.sin(arg);else{px=xe-a*Math.cos(arg);py=y0+a*Math.sin(arg)}
        var mark=(r===2&&i%8===0);g.fillStyle=mark?C3:C1;g.globalAlpha=mark?1:.55;g.beginPath();g.arc(px,py,mark?5:3,0,TAU);g.fill()}}
    g.globalAlpha=1;
    /* traiettoria di una particella marcata */
    var xm=x0+8*dx*2,ym=cy;g.strokeStyle=C3;g.lineWidth=1.3;g.setLineDash([3,3]);g.beginPath();
    if(ty==='tra'){g.moveTo(xm,ym-a);g.lineTo(xm,ym+a)}else if(ty==='lon'){g.moveTo(xm-a,ym);g.lineTo(xm+a,ym)}else g.arc(xm,ym,a,0,TAU);g.stroke();g.setLineDash([]);
    g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(W-150,H-18);g.lineTo(W-40,H-18);g.lineTo(W-48,H-24);g.moveTo(W-40,H-18);g.lineTo(W-48,H-12);g.stroke();txt(g,'propagazione',W-150,H-26,INK);
    txt(g,'punti magenta: particelle marcate · linea tratteggiata: loro traiettoria',10,H-8,MU);
    info(root,ty==='tra'?'Onda trasversale: gli spostamenti sono perpendicolari alla direzione di propagazione (esempi: onde in una corda, onde radio, luce).':ty==='lon'?'Onda longitudinale: gli spostamenti sono nella stessa direzione della propagazione; si formano regioni di compressione e di diradazione (esempio: il suono).':'Onda sulla superficie dell’acqua: né trasversale né longitudinale, le particelle descrivono traiettorie quasi circolari.')}
  loop(root,draw);
}
/* 1. punto rotante e sua proiezione */
function ruota(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,fI=bind(root,'f',function(v){return fmt(v,2)}),mI=$(root,'[name=mode]');
  var fa=bind(root,'fa',function(v){return fmt(v,0)});
  var cx=130,cy=H/2,r=100,xs=cx+r+40;
  function draw(t){
    var f=+fI.value,th=(TAU*f*t)%TAU,moving=mI.value==='mov',px=cx+r*Math.cos(th),py=cy-r*Math.sin(th);
    g.clearRect(0,0,W,H);
    g.strokeStyle=LN;g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,r,0,TAU);g.stroke();
    g.beginPath();g.moveTo(cx-r-10,cy);g.lineTo(W,cy);g.moveTo(cx,cy-r-10);g.lineTo(cx,cy+r+10);g.stroke();
    /* schermo = diametro verticale a x=xs */
    g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(xs,cy-r);g.lineTo(xs,cy+r);g.stroke();
    /* traccia */
    line(g,C2,2.4);
    if(moving){for(var x=xs;x<=W-10;x+=2){var ph=th-(x-xs)*TAU/320,y=cy-r*Math.sin(ph);if(x===xs)g.moveTo(x,y);else g.lineTo(x,y)}g.stroke()}
    else{g.strokeStyle=C2;g.lineWidth=5;g.beginPath();g.moveTo(xs,cy-r);g.lineTo(xs,cy+r);g.stroke();txt(g,'schermo fermo: la traccia è un segmento',xs+14,cy-r-6,C2)}
    g.setLineDash([4,4]);g.strokeStyle=C3;g.lineWidth=1.3;g.beginPath();g.moveTo(px,py);g.lineTo(xs,py);g.stroke();g.setLineDash([]);
    g.strokeStyle=C1;g.lineWidth=2.2;g.beginPath();g.moveTo(cx,cy);g.lineTo(px,py);g.stroke();
    g.beginPath();g.arc(cx,cy,26,0,-th,true);g.stroke();
    g.fillStyle=C1;g.beginPath();g.arc(px,py,7,0,TAU);g.fill();g.fillStyle=C3;g.beginPath();g.arc(xs,py,5.5,0,TAU);g.fill();
    var lab=['0°','90°','180°','270°'],ang=[[cx+r+6,cy+14],[cx+6,cy-r-4],[cx-r-26,cy+14],[cx+6,cy+r+14]];
    for(var i=0;i<4;i++)txt(g,lab[i],ang[i][0],ang[i][1]);
    info(root,'θ = '+fmt(deg(th),1)+'° = '+fmt(th,3)+' rad · proiezione y = r·sin θ = '+fmt(Math.sin(th),3)+' r · una rotazione ogni T = 1/f = '+fmt(1/f,2)+' s')}
  loop(root,draw);
  sound(root,function(c,m){var o=osc(c,'sine',+fa.value,m);return{update:function(){o.frequency.setTargetAtTime(+fa.value,c.currentTime,.02)},stop:function(){o.stop()}}});
}
/* 2. gradi e radianti */
function grad(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,aI=bind(root,'a',function(v){return fmt(v,0)});
  function draw(){
    var a=+aI.value,n=a*Math.PI/180,cx=180,cy=H/2+5,r=95,mod=n%TAU;
    g.clearRect(0,0,W,H);g.strokeStyle=LN;g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,r,0,TAU);g.moveTo(cx-r-12,cy);g.lineTo(cx+r+12,cy);g.moveTo(cx,cy-r-12);g.lineTo(cx,cy+r+12);g.stroke();
    g.fillStyle='rgba(109,59,224,.14)';g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,r,0,-mod,true);g.closePath();g.fill();
    line(g,C3,4);g.arc(cx,cy,r,0,-mod,true);g.stroke();
    var px=cx+r*Math.cos(mod),py=cy-r*Math.sin(mod);line(g,C1,2.2);g.moveTo(cx,cy);g.lineTo(px,py);g.stroke();
    g.fillStyle=C1;g.beginPath();g.arc(px,py,6,0,TAU);g.fill();
    /* 1 rad di riferimento */
    g.setLineDash([4,4]);g.strokeStyle=MU;g.lineWidth=1;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+r*Math.cos(1),cy-r*Math.sin(1));g.stroke();g.setLineDash([]);
    txt(g,'1 rad',cx+r*Math.cos(1)+6,cy-r*Math.sin(1)-4,MU);
    var x0=400,y0=60;txt(g,'α = '+fmt(a,0)+'°',x0,y0,INK,'left','700 20px Helvetica,Arial,sans-serif');
    txt(g,'n = α·π/180 = '+fmt(n,4)+' rad',x0,y0+34,C2,'left','700 20px Helvetica,Arial,sans-serif');
    txt(g,'= '+fmt(n/Math.PI,3)+' π rad',x0,y0+62,C2,'left','16px Helvetica,Arial,sans-serif');
    txt(g,'lunghezza d’arco s = r·n = '+fmt(n,3)+' r',x0,y0+92,MU,'left','14px Helvetica,Arial,sans-serif');
    txt(g,'1 rad = 57,2957795° · 1° = 0,0174533 rad',x0,y0+122,MU,'left','14px Helvetica,Arial,sans-serif');
    info(root,'rad = α°·π/180° · α° = rad·180°/π · giro completo: 360° = 2π rad')}
  root._redraw=draw;draw();
}
/* 3. onda viaggiante */
function viagg(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,aI=bind(root,'a',function(v){return fmt(v,1)}),lI=bind(root,'lam',function(v){return fmt(v,2)}),dI=$(root,'[name=dir]'),SLOW=300;
  sound(root,function(c,m){var o=osc(c,'sine',C/+lI.value,m);return{update:function(){o.frequency.setTargetAtTime(C/+lI.value,c.currentTime,.02)},stop:function(){o.stop()}}});
  function draw(t){
    var a=+aI.value,lam=+lI.value,s=dI.value==='reg'?-1:1,f=C/lam,T=1/f,kk=TAU/lam,L=6,cy=H/2,sx=(W-40)/L,x0=20,A=(H/2-26)/10;
    g.clearRect(0,0,W,H);axes(g,W,H,cy);g.strokeStyle=LN;g.beginPath();g.moveTo(x0,cy-A*10);g.lineTo(x0,cy+A*10);g.stroke();
    var ph=TAU*f*t/SLOW;
    line(g,C2,2.6);for(var px=0;px<=W-2*x0;px+=2){var x=px/sx,y=cy-A*a*Math.sin(kk*x-s*ph);if(px===0)g.moveTo(x0,y);else g.lineTo(x0+px,y)}g.stroke();
    var y0=cy-A*a*Math.sin(-s*ph);g.fillStyle=C3;g.beginPath();g.arc(x0,y0,6,0,TAU);g.fill();
    g.strokeStyle=INK;g.lineWidth=1.5;var xl=x0+0.5*sx;if(lam<L-.5){g.beginPath();g.moveTo(xl,H-22);g.lineTo(xl+lam*sx,H-22);g.stroke();txt(g,'λ',xl+lam*sx/2-3,H-8,INK)}
    txt(g,s>0?'→ propagazione verso +x':'← propagazione verso −x',W-200,16,C1,'left','600 13px Helvetica,Arial,sans-serif');
    info(root,'y(x,t) = a·sin(kx '+(s>0?'−':'+')+' ωt) · k = 2π/λ = '+fmt(kk,2)+' rad/m · f = c/λ = '+fmt(f,1)+' Hz · T = '+fmt(T*1000,2)+' ms · v = λ/T = '+fmt(lam/T,0)+' m/s (animazione rallentata ×'+SLOW+')')}
  loop(root,draw);
}
/* 4. onde stazionarie */
function staz(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,aI=bind(root,'a',function(v){return fmt(v,1)}),lI=bind(root,'lam',function(v){return fmt(v,2)}),SLOW=300;
  sound(root,function(c,m){var o=osc(c,'sine',C/+lI.value,m);return{update:function(){o.frequency.setTargetAtTime(C/+lI.value,c.currentTime,.02)},stop:function(){o.stop()}}});
  function draw(t){
    var a=+aI.value,lam=+lI.value,f=C/lam,kk=TAU/lam,L=6,cy=H/2,sx=(W-40)/L,x0=20,A=(H/2-24)/10,ph=TAU*f*t/SLOW;
    g.clearRect(0,0,W,H);axes(g,W,H,cy);
    function curve(col,w,fn){line(g,col,w);for(var px=0;px<=W-2*x0;px+=2){var x=px/sx,y=cy-A*fn(x);if(px===0)g.moveTo(x0,y);else g.lineTo(x0+px,y)}g.stroke()}
    g.globalAlpha=.55;curve(C1,1.6,function(x){return a*Math.sin(kk*x-ph)});curve(C3,1.6,function(x){return a*Math.sin(kk*x+ph)});g.globalAlpha=1;
    curve(C2,3,function(x){return a*Math.sin(kk*x-ph)+a*Math.sin(kk*x+ph)});
    g.fillStyle=INK;for(var m=0;m*lam/2<=L;m++){var xn=x0+m*lam/2*sx;g.beginPath();g.arc(xn,cy,4.5,0,TAU);g.fill()}
    txt(g,'● nodi (x = m·λ/2) · blu: onda verso +x · magenta: onda verso −x · viola: somma',10,16,MU);
    info(root,'y = a·sin(kx−ωt) + a·sin(kx+ωt) = 2a·sin(kx)·cos(ωt) · distanza tra nodi = λ/2 = '+fmt(lam/2,2)+' m · ampiezza massima 2a = '+fmt(2*a,1)+' · f = '+fmt(f,1)+' Hz')}
  loop(root,draw);
}
/* 5. somma con differenza di fase */
function fase(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,pI=bind(root,'ph',function(v){return fmt(v,0)}),aI=bind(root,'a',function(v){return fmt(v,1)}),fI=bind(root,'f',function(v){return fmt(v,0)});
  sound(root,function(c,m){
    var o1=osc(c,'sine',+fI.value,m),d=c.createDelay(.1),o2=c.createOscillator();o2.type='sine';o2.frequency.value=+fI.value;o2.connect(d);d.connect(m);o2.start();
    function up(){var f=+fI.value;o1.frequency.value=f;o2.frequency.value=f;d.delayTime.setTargetAtTime(Math.min(.09,(+pI.value/360)/f),c.currentTime,.01)}up();
    return{update:up,stop:function(){o1.stop();o2.stop()}}});
  function draw(t){
    var a=+aI.value,ph=+pI.value*Math.PI/180,cy=H/2,A=(H/2-20)/(2*10),W2=W-20,wt=TAU*t/6;
    g.clearRect(0,0,W,H);axes(g,W,H,cy);
    function curve(col,w,fn){line(g,col,w);for(var px=0;px<=W2;px+=2){var x=px/W2*2*TAU,y=cy-A*fn(x);if(px===0)g.moveTo(10,y);else g.lineTo(10+px,y)}g.stroke()}
    g.globalAlpha=.6;curve(C1,1.6,function(x){return a*Math.sin(x-wt)});curve(C3,1.6,function(x){return a*Math.sin(x-wt+ph)});g.globalAlpha=1;
    curve(C2,3,function(x){return a*Math.sin(x-wt)+a*Math.sin(x-wt+ph)});
    var R=2*a*Math.abs(Math.cos(ph/2)),dd=+pI.value;
    txt(g,'blu: onda 1 · magenta: onda 2 (sfasata) · viola: somma',10,16,MU);
    info(root,'φ = '+fmt(dd,0)+'° = '+fmt(ph,2)+' rad · ampiezza risultante = 2a·|cos(φ/2)| = '+fmt(R,2)+(dd%360===0?' (interferenza costruttiva)':Math.abs(dd-180)<.5?' (interferenza distruttiva)':'')+' · ritardo equivalente = φ/(360·f) = '+fmt(dd/360/+fI.value*1000,2)+' ms')}
  loop(root,draw);
}
/* 6. armoniche e sintesi additiva */
function armo(root){
  var kw=cvs($(root,'canvas[data-w]')),kb=cvs($(root,'canvas[data-b]')),N=16,amp=[],fI=bind(root,'f',function(v){return fmt(v,0)}),pre=$(root,'[name=pre]'),drag=false;
  function preset(p){for(var n=1;n<=N;n++){var a=0;if(p==='sine')a=n===1?1:0;else if(p==='saw')a=1/n;else if(p==='square')a=n%2?1/n:0;else if(p==='tri')a=n%2?1/(n*n):0;amp[n]=a}}
  function sgn(n){return pre.value==='tri'?(((n-1)/2)%2?-1:1):1}
  preset('saw');pre.value='saw';
  function draw(){
    var gw=kw.g,W=kw.w,H=kw.h,cy=H/2,mx=1,i,x;gw.clearRect(0,0,W,H);axes(gw,W,H,cy,'forma d’onda: due periodi');
    var s=0;for(i=1;i<=N;i++)s+=amp[i];s=Math.max(s,.001);
    var ys=[],pk=.001;for(x=0;x<=W;x+=2){var th=x/W*2*TAU,y=0;for(i=1;i<=N;i++)y+=amp[i]*sgn(i)*Math.sin(i*th);ys.push(y);pk=Math.max(pk,Math.abs(y))}
    line(gw,C2,2.6);ys.forEach(function(y,j){var py=cy-y/pk*(H/2-16);if(j===0)gw.moveTo(0,py);else gw.lineTo(j*2,py)});gw.stroke();
    var gb=kb.g,Wb=kb.w,Hb=kb.h,bw=Wb/N;gb.clearRect(0,0,Wb,Hb);
    for(i=1;i<=N;i++){var h=amp[i]*(Hb-40);gb.fillStyle=i%2?C1:C3;gb.globalAlpha=.85;gb.fillRect((i-1)*bw+6,Hb-22-h,bw-12,h);gb.globalAlpha=1;txt(gb,String(i),(i-1)*bw+bw/2,Hb-6,MU,'center')}
    txt(gb,'trascina le barre: ampiezza di ciascuna armonica (n·f₀)',6,12,MU);
    var f=+fI.value;info(root,'f₀ = '+fmt(f,0)+' Hz · armoniche: '+[1,2,3,4,5].map(function(n){return n+'f₀ = '+fmt(n*f,0)+' Hz'}).join(' · ')+' …')}
  function set(e){var r=kb.el.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*kb.w,py=(e.clientY-r.top)/r.height*kb.h,n=Math.floor(px/(kb.w/N))+1;if(n<1||n>N)return;amp[n]=Math.max(0,Math.min(1,(kb.h-22-py)/(kb.h-40)));pre.value='custom';draw();root._upd&&root._upd()}
  kb.el.style.touchAction='none';kb.el.addEventListener('pointerdown',function(e){drag=true;kb.el.setPointerCapture(e.pointerId);set(e)});kb.el.addEventListener('pointermove',function(e){if(drag)set(e)});kb.el.addEventListener('pointerup',function(){drag=false});
  pre.addEventListener('change',function(){if(pre.value!=='custom'){preset(pre.value);draw();root._upd&&root._upd()}});
  root._redraw=draw;
  sound(root,function(c,m){var o=c.createOscillator();function wave(){var re=new Float32Array(N+1),im=new Float32Array(N+1);for(var n=1;n<=N;n++)im[n]=amp[n]*sgn(n);return c.createPeriodicWave(re,im,{disableNormalization:false})}
    o.setPeriodicWave(wave());o.frequency.value=+fI.value;o.connect(m);o.start();
    return{update:function(){o.setPeriodicWave(wave());o.frequency.setTargetAtTime(+fI.value,c.currentTime,.02)},stop:function(){o.stop()}}});
  draw();
}
/* 7. forma d'onda, spettro, spettrogramma (AnalyserNode) */
function fft(root){
  var kt=cvs($(root,'canvas[data-t]')),kf=cvs($(root,'canvas[data-f]')),ks=cvs($(root,'canvas[data-s]')),sel=$(root,'[name=src]'),fI=bind(root,'f',function(v){return fmt(v,0)}),btn=$(root,'[data-sound]');
  var an=null,src=null,m=null,raf=0,td,fd,t0=0;
  function colr(v){var u=Math.max(0,Math.min(1,v));return'hsl('+(250-u*250)+',85%,'+(18+u*45)+'%)'}
  function stopAll(){cancelAnimationFrame(raf);raf=0;if(src){try{src.stop()}catch(e){}src.disconnect();m.disconnect();src=null}btn.setAttribute('aria-pressed','false');btn.textContent='Avvia analisi'}
  function frame(ts){
    if(!an)return;an.getFloatTimeDomainData(td);an.getFloatFrequencyData(fd);
    if(sel.value==='sweep'&&src.frequency){var u=((ts-t0)/1000%8)/8;src.frequency.value=100*Math.pow(80,u)}
    var g=kt.g,W=kt.w,H=kt.h,i;g.clearRect(0,0,W,H);axes(g,W,H,H/2,'forma d’onda (dominio del tempo)');
    var tr=0;for(i=1;i<td.length/2;i++)if(td[i-1]<0&&td[i]>=0){tr=i;break}
    line(g,C2,2);for(i=0;i<W;i++){var y=H/2-td[tr+(i*1.5|0)]*(H/2-14)*1.6;if(i===0)g.moveTo(i,y);else g.lineTo(i,y)}g.stroke();
    g=kf.g;W=kf.w;H=kf.h;g.clearRect(0,0,W,H);var sr=ac.sampleRate,maxF=8000,nb=Math.min(fd.length,Math.floor(maxF/(sr/2)*fd.length));
    g.fillStyle=C1;for(i=0;i<W;i+=2){var b=Math.floor(i/W*nb),v=(fd[b]+100)/80;v=Math.max(0,Math.min(1,v));g.globalAlpha=.9;g.fillRect(i,H-18-v*(H-30),2,v*(H-30))}g.globalAlpha=1;
    for(var q=0;q<=8;q++)txt(g,q+' kHz',q/8*W,H-4,MU,q===0?'left':q===8?'right':'center');
    g=ks.g;W=ks.w;H=ks.h;g.drawImage(ks.el,2*(window.devicePixelRatio>1?Math.min(window.devicePixelRatio,2):1),0,ks.el.width,ks.el.height,0,0,W,H);
    for(i=0;i<H;i++){var bb=Math.floor((1-i/H)*nb),vv=(fd[bb]+100)/80;g.fillStyle=colr(vv);g.fillRect(W-2,i,2,1.2)}
    raf=requestAnimationFrame(frame)}
  btn.addEventListener('click',function(){
    if(src){stopAll();return}var c=audio();if(!c){btn.textContent='Audio non disponibile';return}
    an=c.createAnalyser();an.fftSize=4096;an.smoothingTimeConstant=.6;td=new Float32Array(an.fftSize);fd=new Float32Array(an.frequencyBinCount);
    m=c.createGain();var vol=$(root,'[name=vol]');m.gain.value=(vol?vol.value/100:.2)*.5;
    var s=sel.value;if(s==='noise'){src=c.createBufferSource();src.buffer=noiseBuf(c,2);src.loop=true}else{src=c.createOscillator();src.type=s==='sweep'?'sine':s;src.frequency.value=+fI.value}
    src.connect(an);an.connect(m);m.connect(c.destination);src.start();t0=performance.now();btn.setAttribute('aria-pressed','true');btn.textContent='Ferma';ks.g.clearRect(0,0,ks.w,ks.h);raf=requestAnimationFrame(frame)});
  bind(root,'vol');root._upd=function(){if(m){var v=$(root,'[name=vol]');m.gain.value=v.value/100*.5}if(src&&src.frequency&&sel.value!=='sweep')src.frequency.value=+fI.value};
  sel.addEventListener('change',function(){if(src){stopAll();btn.click()}});
  [kt,kf,ks].forEach(function(k){k.g.fillStyle=MU;k.g.font='13px Helvetica,Arial,sans-serif';k.g.fillText('Premi “Avvia analisi”: i tre grafici mostrano lo stesso segnale',10,k.h/2)});
}
/* 8. intensità acustica */
function inten(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,wI=bind(root,'w',function(v){return fmt(v,2)}),rI=bind(root,'r',function(v){return fmt(v,1)});
  function draw(){
    var w=+wI.value,r=+rI.value,S=4*Math.PI*r*r,I=w/S,L=10*Math.log10(I/I0);g.clearRect(0,0,W,H);
    var cx=140,cy=H/2;g.fillStyle=C3;g.beginPath();g.arc(cx,cy,6,0,TAU);g.fill();
    for(var i=1;i<=4;i++){var rr=i*28;g.strokeStyle=C1;g.globalAlpha=1-i*.18;g.lineWidth=2;g.beginPath();g.arc(cx,cy,rr,0,TAU);g.stroke()}g.globalAlpha=1;
    txt(g,'superficie sferica 4πR²',60,H-8,MU);
    /* grafico L(R) */
    var gx=300,gw=W-gx-20,gy=24,gh=H-70;g.strokeStyle=LN;g.strokeRect(gx,gy,gw,gh);
    function X(R){return gx+Math.log(R/1)/Math.log(100)*gw}
    var lo=-10,hi=140;function Y(l){return gy+gh-(l-lo)/(hi-lo)*gh}
    line(g,C2,2.4);for(var R=1;R<=100;R*=1.06){var l=10*Math.log10(w/(4*Math.PI*R*R)/I0);if(R===1)g.moveTo(X(R),Y(l));else g.lineTo(X(R),Y(l))}g.stroke();
    g.fillStyle=C3;g.beginPath();g.arc(X(Math.min(r,100)),Y(L),6,0,TAU);g.fill();
    txt(g,'livello L (dB) in funzione della distanza R (m, scala log 1–100)',gx,H-8,MU);txt(g,'140',gx-24,gy+8,MU);txt(g,'0',gx-14,Y(0)+4,MU);
    info(root,'S = 4πR² = '+fmt(S,1)+' m² · I = W/(4πR²) = '+fmt(I,6)+' W/m² · L = 10·log₁₀(I/I₀) = '+fmt(L,1)+' dB (I₀ = 10⁻¹² W/m²) · raddoppiando R: I ÷4, L −6,02 dB')}
  root._redraw=draw;draw();
  sound(root,function(c,m){var s=c.createBufferSource();s.buffer=noiseBuf(c,2);s.loop=true;var gn=c.createGain(),f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=2500;s.connect(f);f.connect(gn);gn.connect(m);
    function up(){gn.gain.setTargetAtTime(Math.min(1,1/+rI.value),c.currentTime,.03)}up();s.start();return{update:up,stop:function(){s.stop()}}});
}
/* 9. somma dei livelli in dB */
function dbsum(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,aI=bind(root,'l1',function(v){return fmt(v,1)}),bI=bind(root,'l2',function(v){return fmt(v,1)});
  function draw(){
    var a=+aI.value,b=+bI.value,s=10*Math.log10(Math.pow(10,a/10)+Math.pow(10,b/10)),sc=(W-120)/110;g.clearRect(0,0,W,H);
    [['L₁',a,C1],['L₂',b,C3],['L₁+L₂',s,C2]].forEach(function(r,i){var y=30+i*58;g.fillStyle=r[2];g.globalAlpha=.85;g.fillRect(90,y,r[1]*sc,34);g.globalAlpha=1;txt(g,r[0],10,y+22,INK,'left','700 15px Helvetica,Arial,sans-serif');txt(g,fmt(r[1],1)+' dB',90+r[1]*sc+8,y+22,INK,'left','700 14px Helvetica,Arial,sans-serif')});
    info(root,'L = 10·log₁₀(10^(L₁/10) + 10^(L₂/10)) = '+fmt(s,2)+' dB · due sorgenti incoerenti uguali: +3,01 dB · rapporto di intensità ×2 ↔ +3,01 dB, di pressione ×2 ↔ +6,02 dB')}
  root._redraw=draw;draw();
  sound(root,function(c,m){var g1=c.createGain(),g2=c.createGain(),o1=osc(c,'sine',440,g1),o2=osc(c,'sine',660,g2);g1.connect(m);g2.connect(m);
    function up(){g1.gain.setTargetAtTime(Math.pow(10,(+aI.value-90)/20),c.currentTime,.03);g2.gain.setTargetAtTime(Math.pow(10,(+bI.value-90)/20),c.currentTime,.03)}up();return{update:up,stop:function(){o1.stop();o2.stop()}}});
}
/* 10. picco, RMS, fattore di cresta */
function rms(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,sel=$(root,'[name=shape]'),aI=bind(root,'a',function(v){return fmt(v,2)});
  function wf(s,x){var p=x%1;return s==='sine'?Math.sin(TAU*p):s==='square'?(p<.5?1:-1):s==='tri'?(p<.25?4*p:p<.75?2-4*p:4*p-4):2*p-1}
  function draw(){
    var s=sel.value,a=+aI.value,cy=H/2,A=H/2-22,N=4000,ss=0,pk=0,i;g.clearRect(0,0,W,H);axes(g,W,H,cy,'tre periodi');
    for(i=0;i<N;i++){var v=wf(s,i/N*3)*a;ss+=v*v;pk=Math.max(pk,Math.abs(v))}var R=Math.sqrt(ss/N);
    line(g,C2,2.6);for(i=0;i<=W;i+=2){var y=cy-wf(s,i/W*3)*a*A;if(i===0)g.moveTo(i,y);else g.lineTo(i,y)}g.stroke();
    [[R,C3,'RMS'],[-R,C3,''],[pk,C1,'picco'],[-pk,C1,'']].forEach(function(l){g.setLineDash([6,4]);g.strokeStyle=l[1];g.lineWidth=1.6;g.beginPath();g.moveTo(0,cy-l[0]*A);g.lineTo(W,cy-l[0]*A);g.stroke();g.setLineDash([]);if(l[2])txt(g,l[2],W-52,cy-l[0]*A-4,l[1],'left','600 12px Helvetica,Arial,sans-serif')});
    info(root,'picco = '+fmt(pk,3)+' · RMS = √(media di x²) = '+fmt(R,3)+' · fattore di cresta = picco/RMS = '+fmt(pk/R,3)+' ('+fmt(20*Math.log10(pk/R),2)+' dB) · RMS in dB rispetto al fondo scala = '+fmt(20*Math.log10(R),2)+' dB')}
  sel.addEventListener('change',function(){draw();root._upd&&root._upd()});root._redraw=draw;draw();
  sound(root,function(c,m){var o=c.createOscillator(),map={sine:'sine',square:'square',tri:'triangle',saw:'sawtooth'};o.type=map[sel.value];o.frequency.value=220;var gn=c.createGain();o.connect(gn);gn.connect(m);o.start();
    function up(){o.type=map[sel.value];gn.gain.setTargetAtTime(+aI.value,c.currentTime,.02)}up();return{update:up,stop:function(){o.stop()}}});
}
/* 11. interferenza di due sorgenti (mappa) */
function interf(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,dI=bind(root,'d',function(v){return fmt(v,2)}),fI=bind(root,'f',function(v){return fmt(v,0)}),vs=$(root,'[name=view]'),GW=200,GH=Math.round(200*H/W),room=6,img=g.createImageData(GW,GH),off=document.createElement('canvas');off.width=GW;off.height=GH;var og=off.getContext('2d');
  function draw(t){
    var d=+dI.value,f=+fI.value,lam=C/f,kk=TAU/lam,med=vs.value==='avg',ph=TAU*f*t/400,sx=room/GW,sy=room*H/W/GH,xa=0.3,ya=room*H/W/2;
    for(var j=0;j<GH;j++)for(var i=0;i<GW;i++){var x=i*sx,y=j*sy,r1=Math.hypot(x-xa,y-(ya-d/2))+.02,r2=Math.hypot(x-xa,y-(ya+d/2))+.02,v;
      if(med){var c1=Math.cos(kk*r1)/Math.sqrt(r1)+Math.cos(kk*r2)/Math.sqrt(r2),s1=Math.sin(kk*r1)/Math.sqrt(r1)+Math.sin(kk*r2)/Math.sqrt(r2);v=Math.min(1,Math.sqrt(c1*c1+s1*s1)/2.2)}
      else{v=(Math.cos(kk*r1-ph)/Math.sqrt(r1)+Math.cos(kk*r2-ph)/Math.sqrt(r2))/2.2;v=Math.max(-1,Math.min(1,v))}
      var o=(j*GW+i)*4,R,G,B;if(med){R=255-v*244;G=255-v*144;B=255-v*63}else{var u=Math.abs(v);if(v>=0){R=255-u*244;G=255-u*144;B=255-u*63}else{R=255-u*41;G=255-u*219;B=255-u*92}}
      img.data[o]=R;img.data[o+1]=G;img.data[o+2]=B;img.data[o+3]=255}
    og.putImageData(img,0,0);g.imageSmoothingEnabled=true;g.drawImage(off,0,0,W,H);
    [ya-d/2,ya+d/2].forEach(function(y){g.fillStyle=INK;g.beginPath();g.arc(xa/room*W,y/(room*H/W)*H,6,0,TAU);g.fill()});
    info(root,'λ = c/f = '+fmt(lam,2)+' m · distanza tra le sorgenti d = '+fmt(d,2)+' m = '+fmt(d/lam,2)+' λ · zone scure/chiare: rinforzo e attenuazione dove la differenza di cammino è un multiplo intero o semintero di λ')}
  vs.addEventListener('change',function(){root._redraw()});loop(root,draw);
  sound(root,function(c,m){var mk=c.createChannelMerger(2),o1=c.createOscillator(),o2=c.createOscillator();o1.connect(mk,0,0);o2.connect(mk,0,1);mk.connect(m);o1.start();o2.start();
    function up(){o1.frequency.value=o2.frequency.value=+fI.value}up();return{update:up,stop:function(){o1.stop();o2.stop()}}});
}
/* 12. tubi aperti e chiusi */
function tubo(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,tI=$(root,'[name=type]'),lI=bind(root,'L',function(v){return fmt(v,2)}),nI=bind(root,'n',function(v){return String(v)}),aud=$(root,'[name=aud]'),SLOW=300;
  function modes(){var L=+lI.value,open=tI.value==='oo',f1=open?C/(2*L):C/(4*L);return{L:L,open:open,f1:f1,fn:function(n){return open?n*f1:(2*n-1)*f1},mult:function(n){return open?n:2*n-1}}}
  function draw(t){
    var q=modes(),n=+nI.value,f=q.fn(n),x0=60,x1=W-60,y0=70,hh=90,cy=y0+hh/2,i;g.clearRect(0,0,W,H);
    g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y0);g.moveTo(x0,y0+hh);g.lineTo(x1,y0+hh);if(!q.open){g.moveTo(x0,y0);g.lineTo(x0,y0+hh)}g.stroke();
    txt(g,q.open?'aperto':'chiuso',x0-8,y0-8,MU,'right');txt(g,'aperto',x1+8,y0-8,MU,'left');
    var ph=Math.cos(TAU*f*t/SLOW);
    function p(u){return q.open?Math.sin(n*Math.PI*u):Math.cos((2*n-1)*Math.PI*u/2)}
    g.fillStyle='rgba(109,59,224,.16)';g.beginPath();for(i=0;i<=200;i++){var u=i/200,a=Math.abs(p(u))*hh/2;if(i===0)g.moveTo(x0,cy-a);else g.lineTo(x0+u*(x1-x0),cy-a)}for(i=200;i>=0;i--){var u2=i/200,a2=Math.abs(p(u2))*hh/2;g.lineTo(x0+u2*(x1-x0),cy+a2)}g.fill();
    line(g,C2,2.8);for(i=0;i<=200;i++){var u3=i/200,y=cy-p(u3)*ph*hh/2;if(i===0)g.moveTo(x0,y);else g.lineTo(x0+u3*(x1-x0),y)}g.stroke();
    txt(g,'pressione sonora: nodo all’estremità aperta'+(q.open?'':', ventre all’estremità chiusa'),x0,H-34,MU);
    var tb=[];for(i=1;i<=6;i++)tb.push(i+'° modo '+fmt(q.fn(i),0)+' Hz');txt(g,tb.join(' · '),x0,H-12,INK,'left','13px Helvetica,Arial,sans-serif');
    info(root,(q.open?'f = n·c/(2L), n = 1, 2, 3, …':'f = (2n−1)·c/(4L): solo armoniche dispari')+' · L = '+fmt(q.L,2)+' m · c = '+C+' m/s · f₁ = '+fmt(q.f1,1)+' Hz · λ₁ = '+fmt(C/q.f1,2)+' m = '+(q.open?'2L':'4L')+' · L = '+(q.open?'λ₁/2':'λ₁/4')+' = '+fmt(C/q.f1/(q.open?2:4),2)+' m · modo selezionato: '+fmt(f,1)+' Hz ('+q.mult(n)+'·f₁)')}
  function nmax(){nI.max=6}
  tI.addEventListener('change',function(){root._redraw();root._upd&&root._upd()});if(aud)aud.addEventListener('change',function(){root._upd&&root._upd()});nmax();loop(root,draw);
  sound(root,function(c,m){var o=c.createOscillator(),gn=c.createGain();o.connect(gn);gn.connect(m);o.start();
    function up(){var q=modes(),n=+nI.value;if(aud&&aud.value==='serie'){var N=24,re=new Float32Array(N+1),im=new Float32Array(N+1);for(var h=1;h<=N;h++)if(q.open||h%2)im[h]=1/h;o.setPeriodicWave(c.createPeriodicWave(re,im));o.frequency.value=q.f1}
      else{var re2=new Float32Array(2),im2=new Float32Array(2);im2[1]=1;o.setPeriodicWave(c.createPeriodicWave(re2,im2));o.frequency.value=q.fn(n)}}up();return{update:up,stop:function(){o.stop()}}});
}

/* 6b. serie delle armoniche naturali sul pentagramma */
function serie(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,nI=bind(root,'nmax',function(v){return String(v)}),vb=bind(root,'vol'),F0=65.406,hit=0,cur=0,busy=false;
  var N=[[36,14,0,'do2'],[48,21,0,'do3'],[55,25,0,'sol3'],[60,28,0,'do4'],[64,30,0,'mi4'],[67,32,0,'sol4'],[70,34,-1,'si♭4'],[72,35,0,'do5'],[74,36,0,'re5'],[76,37,0,'mi5'],[78,38,1,'fa♯5'],[79,39,0,'sol5'],[80,40,-1,'la♭5'],[82,41,-1,'si♭5'],[83,41,0,'si5'],[84,42,0,'do6']];
  function X(n){return 96+(n-1)*43}
  function Y(d){return 100-(d-30)*5}
  function cents(n){var f=n*F0,m=N[n-1][0],fe=440*Math.pow(2,(m-69)/12);return 1200*Math.log(f/fe)/Math.LN2}
  function ledger(x,d){var lo=d<=16&&d<28?1:0;g.strokeStyle=INK;g.lineWidth=1.2;
    var ds=[];if(d>=28){if(d===28)ds.push(28);for(var q=40;q<=d;q+=2)if(q>=40)ds.push(q)}else{for(var q2=16;q2>=d;q2-=2)ds.push(q2)}
    ds.forEach(function(e){var y=Y(e);g.beginPath();g.moveTo(x-12,y);g.lineTo(x+12,y);g.stroke()})}
  function clefG(x){g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(x+2,112);g.bezierCurveTo(x-10,112,x-12,98,x-2,92);g.bezierCurveTo(x+8,86,x+18,92,x+16,102);g.bezierCurveTo(x+14,112,x-2,114,x-3,102);g.bezierCurveTo(x-3,90,x+12,76,x+10,64);g.bezierCurveTo(x+9,54,x+4,48,x+2,50);g.bezierCurveTo(x-2,54,x+2,76,x+6,94);g.bezierCurveTo(x+10,112,x+10,118,x+4,120);g.bezierCurveTo(x-1,122,x-4,118,x-2,115);g.stroke();g.fillStyle=INK;g.beginPath();g.arc(x-1,116,2.4,0,TAU);g.fill()}
  function clefF(x){g.strokeStyle=INK;g.fillStyle=INK;g.lineWidth=2.2;g.beginPath();g.moveTo(x-6,130);g.bezierCurveTo(x+4,129,x+12,134,x+10,141);g.bezierCurveTo(x+8,150,x-2,158,x-14,164);g.stroke();g.beginPath();g.arc(x-6,130.5,3.4,0,TAU);g.fill();g.beginPath();g.arc(x+16,127,1.9,0,TAU);g.fill();g.beginPath();g.arc(x+16,137,1.9,0,TAU);g.fill()}
  function draw(){
    var nm=+nI.value,i;g.clearRect(0,0,W,H);g.strokeStyle=INK;g.lineWidth=1;
    [60,70,80,90,100,120,130,140,150,160].forEach(function(y){g.beginPath();g.moveTo(40,y);g.lineTo(W-8,y);g.stroke()});
    g.beginPath();g.moveTo(40,60);g.lineTo(40,160);g.stroke();
    clefG(62);clefF(62);
    for(i=1;i<=nm;i++){var n=i,e=N[n-1],x=X(n),y=e[1]>=28?Y(e[1]):Y(e[1]),dev=Math.abs(cents(n))>25,col=dev?C3:INK;
      ledger(x,e[1]);
      if(n===cur){g.fillStyle='rgba(109,59,224,.14)';g.fillRect(x-20,36,40,236)}
      g.fillStyle=col;g.strokeStyle=col;g.lineWidth=1.6;g.beginPath();g.ellipse(x,y,6.4,4.6,-.35,0,TAU);g.fill();
      var up=e[1]<34;g.beginPath();if(up){g.moveTo(x+6,y-1);g.lineTo(x+6,y-30)}else{g.moveTo(x-6,y+1);g.lineTo(x-6,y+30)}g.stroke();
      if(e[2]){txt(g,e[2]>0?'♯':'♭',x-17,y+5,col,'center','700 16px Helvetica,Arial,sans-serif')}
      txt(g,String(n),x,206,INK,'center','700 13px Helvetica,Arial,sans-serif');
      txt(g,fmt(n*F0,0)+' Hz',x,222,MU,'center','11px Helvetica,Arial,sans-serif');
      txt(g,e[3],x,238,INK,'center','12px Helvetica,Arial,sans-serif');
      var c=cents(n);txt(g,(Math.round(Math.abs(c))===0?'':c>0?'+':'−')+fmt(Math.abs(c),0)+' c',x,254,dev?C3:MU,'center',(dev?'700 ':'')+'11px Helvetica,Arial,sans-serif')}
    txt(g,'n',24,206,MU,'center');txt(g,'f',24,222,MU,'center');txt(g,'nota',24,238,MU,'center');txt(g,'c',24,254,MU,'center');
    txt(g,'c = scarto in cent rispetto alla nota del temperamento equabile (la4 = 440 Hz); in magenta gli scarti maggiori di 25 cent',100,274,MU);
    info(root,'Armoniche naturali del do2 (f₀ = '+fmt(F0,2)+' Hz): '+nm+(nm===1?' armonica mostrata':' armoniche mostrate')+' · clic su una nota per ascoltarla. Frequenza di una nota di ordine n: n·f₀ · intervalli: 1→2 ottava, 2→3 quinta, 3→4 quarta, 4→5 terza maggiore, 5→6 terza minore')}
  function play(n,when,dur){var c=audio();if(!c)return;var vol=$(root,'[name=vol]'),mx=(vol?vol.value/100:.2)*.5,o=c.createOscillator(),a=c.createGain(),t=c.currentTime+(when||0)+.02;
    o.type='sine';o.frequency.value=n*F0;o.connect(a);a.connect(c.destination);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(mx,t+.03);a.gain.setValueAtTime(mx,t+dur-.12);a.gain.linearRampToValueAtTime(0,t+dur);o.start(t);o.stop(t+dur+.02)}
  function lit(n){cur=n;draw()}
  k.el.addEventListener('click',function(ev){var r=k.el.getBoundingClientRect(),x=(ev.clientX-r.left)*W/r.width,n=Math.round((x-96)/43)+1,nm=+nI.value;if(n<1||n>nm||Math.abs(x-X(n))>22||busy)return;play(n,0,.9);lit(n);setTimeout(function(){if(!busy)lit(0)},900)});
  var sb=$(root,'[data-seq]');
  if(sb)sb.addEventListener('click',function(){if(busy)return;var nm=+nI.value,i;busy=true;sb.disabled=true;
    for(i=1;i<=nm;i++)(function(n){play(n,(n-1)*.6,.55);setTimeout(function(){lit(n)},(n-1)*600)})(i);
    setTimeout(function(){busy=false;sb.disabled=false;lit(0)},nm*600+200)});
  nI.addEventListener('input',draw);root._redraw=draw;draw();
}
/* 13b. lunghezza delle canne d'organo */
function canna(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,mI=bind(root,'m',function(v){return noteName(+v)}),rI=bind(root,'ref',function(v){return fmt(v,0)}),tI=$(root,'[name=type]'),aud=$(root,'[name=aud]');
  function noteName(m){var nn=['do','do♯','re','re♯','mi','fa','fa♯','sol','sol♯','la','la♯','si'];return nn[((m%12)+12)%12]+(Math.floor(m/12)-1)}
  function q(){var m=+mI.value,f=+rI.value*Math.pow(2,(m-69)/12),open=tI.value==='oo',lam=C/f;return{m:m,f:f,lam:lam,open:open,L:open?lam/2:lam/4}}
  function draw(){
    var s=q(),x0=60,wmax=W-120,Lmax=17,sc=wmax/Math.log(Lmax/.04),y=70,hh=46;g.clearRect(0,0,W,H);
    function px(L){return x0+Math.log(L/.04)*sc}
    g.strokeStyle=LN;g.lineWidth=1;g.fillStyle=MU;
    [.05,.1,.2,.5,1,2,5,10].forEach(function(L){var x=px(L);g.beginPath();g.moveTo(x,y+hh+14);g.lineTo(x,y+hh+22);g.stroke();txt(g,(L<1?String(L).replace('.',','):String(L))+' m',x,y+hh+36,MU,'center','11px Helvetica,Arial,sans-serif')});
    txt(g,'lunghezza L (scala logaritmica)',x0,y+hh+54,MU);
    var xe=px(Math.max(s.L,.04));g.fillStyle='rgba(109,59,224,.16)';g.strokeStyle=C2;g.lineWidth=3;g.beginPath();g.rect(x0,y,xe-x0,hh);g.fill();g.stroke();
    if(!s.open){g.fillStyle=C2;g.fillRect(x0-5,y-2,8,hh+4)}
    txt(g,s.open?'canna aperta: L = λ/2':'canna chiusa: L = λ/4',x0,y-12,C2,'left','700 14px Helvetica,Arial,sans-serif');
    g.strokeStyle=C3;g.lineWidth=2;g.setLineDash([5,4]);var xh=px(1.8);g.beginPath();g.moveTo(xh,y-24);g.lineTo(xh,y+hh+8);g.stroke();g.setLineDash([]);txt(g,'1,8 m (statura)',xh+6,y-26,C3,'left','11px Helvetica,Arial,sans-serif');
    txt(g,'λ = '+fmt(s.lam,2)+' m',W-20,20,INK,'right','700 14px Helvetica,Arial,sans-serif');
    info(root,noteName(s.m)+': f = '+fmt(s.f,1)+' Hz · λ = c/f = '+C+'/'+fmt(s.f,1)+' = '+fmt(s.lam,2)+' m · '+(s.open?'L = λ/2 = c/(2f) = ':'L = λ/4 = c/(4f) = ')+fmt(s.L,2)+' m (c = '+C+' m/s, temperatura 20 °C)')}
  [tI,aud].forEach(function(e){e.addEventListener('change',function(){draw();root._upd&&root._upd()})});
  root._redraw=draw;draw();
  sound(root,function(c,m){var o=c.createOscillator();o.connect(m);o.start();
    function up(){var s=q();if(aud.value==='serie'){var Nh=24,re=new Float32Array(Nh+1),im=new Float32Array(Nh+1);for(var h=1;h<=Nh;h++)if(s.open||h%2)im[h]=1/h;o.setPeriodicWave(c.createPeriodicWave(re,im))}else{var r2=new Float32Array(2),i2=new Float32Array(2);i2[1]=1;o.setPeriodicWave(c.createPeriodicWave(r2,i2))}o.frequency.value=s.f}
    up();return{update:up,stop:function(){o.stop()}}});
}
/* 13. risuonatore di Helmholtz */
function helm(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,vI=bind(root,'V',function(v){return fmt(v,2)}),rI=bind(root,'R',function(v){return fmt(v,0)}),lI=bind(root,'l',function(v){return fmt(v,0)}),mode=$(root,'[name=exc]');
  function f0(){var V=+vI.value/1000,R=+rI.value/1000,l=+lI.value/1000,S=Math.PI*R*R;return C/TAU*Math.sqrt(S/(V*(l+1.6*R)))}
  function draw(){
    var f=f0(),V=+vI.value,R=+rI.value,l=+lI.value;g.clearRect(0,0,W,H);
    var bx=130,by=40,bw=40+Math.cbrt(V)*50,bh=60+Math.cbrt(V)*60,nw=R*2.2,nh=l*1.1+4;
    g.fillStyle='rgba(11,111,192,.12)';g.strokeStyle=C1;g.lineWidth=3;g.beginPath();g.rect(bx-bw/2,by+nh,bw,bh);g.fill();g.stroke();
    g.fillStyle='rgba(109,59,224,.2)';g.strokeStyle=C2;g.beginPath();g.rect(bx-nw/2,by,nw,nh+2);g.fill();g.stroke();
    txt(g,'V',bx-4,by+nh+bh/2,C1,'left','700 16px Helvetica,Arial,sans-serif');txt(g,'l',bx+nw/2+8,by+nh/2+4,C2,'left','700 14px Helvetica,Arial,sans-serif');txt(g,'2R',bx-8,by-6,C2,'left','700 14px Helvetica,Arial,sans-serif');
    var gx=300,gw=W-gx-20,gy=24,gh=H-70,lo=Math.log(40),hi=Math.log(1200);g.strokeStyle=LN;g.strokeRect(gx,gy,gw,gh);
    function X(F){return gx+(Math.log(F)-lo)/(hi-lo)*gw}
    var Q=15;line(g,C2,2.6);for(var F=40;F<=1200;F*=1.01){var r=F/f,y=1/Math.sqrt(1+Q*Q*Math.pow(r-1/r,2));if(F===40)g.moveTo(X(F),gy+gh-y*(gh-10));else g.lineTo(X(F),gy+gh-y*(gh-10))}g.stroke();
    txt(g,'andamento schematico dell’assorbimento: massimo alla frequenza di risonanza',gx,H-8,MU);
    [50,100,200,500,1000].forEach(function(F){txt(g,F>=1000?'1k':String(F),X(F),gy+gh+14,MU,'center')});
    txt(g,fmt(f,0)+' Hz',Math.min(X(f)+6,W-60),gy+16,C3,'left','700 14px Helvetica,Arial,sans-serif');
    info(root,'f₀ = (c/2π)·√( S / (V·(l + 1,6R)) ), S = πR² · V = '+fmt(V,2)+' L · R = '+fmt(R,0)+' mm · l = '+fmt(l,0)+' mm → f₀ = '+fmt(f,1)+' Hz')}
  root._redraw=draw;draw();
  sound(root,function(c,m){
    if(mode.value==='tone'){var o=osc(c,'sine',f0(),m);return{update:function(){o.frequency.setTargetAtTime(f0(),c.currentTime,.02)},stop:function(){o.stop()}}}
    var s=c.createBufferSource();s.buffer=noiseBuf(c,2);s.loop=true;var b=c.createBiquadFilter();b.type='bandpass';b.Q.value=25;b.frequency.value=f0();var gn=c.createGain();gn.gain.value=6;s.connect(b);b.connect(gn);gn.connect(m);s.start();
    return{update:function(){b.frequency.setTargetAtTime(f0(),c.currentTime,.02)},stop:function(){s.stop()}}});
  mode.addEventListener('change',function(){if(root._stopSound)root._stopSound()});
}
/* 14. effetto Doppler */
function dopp(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,vI=bind(root,'vs',function(v){return fmt(v,0)}),fI=bind(root,'fs',function(v){return fmt(v,0)}),CV=130,Te=.35,ys=H/2-10,pb=$(root,'[data-pass]');
  function draw(t){
    var vs=+vI.value,fs=+fI.value,ratio=vs/C,vv=ratio*CV,x0=60,span=W-120,cyc=vv>0?span/vv:1e9,tc=vv>0?t%cyc:0,xs=x0+vv*tc,i;g.clearRect(0,0,W,H);
    var kmax=Math.floor(tc/Te);g.lineWidth=1.8;
    for(i=kmax;i>=0;i--){var te=i*Te,r=CV*(tc-te),xe=x0+vv*te;if(r>W)break;g.strokeStyle=C1;g.globalAlpha=Math.max(.15,1-r/(W*.9));g.beginPath();g.arc(xe,ys,r,0,TAU);g.stroke()}g.globalAlpha=1;
    g.fillStyle=C3;g.beginPath();g.arc(xs,ys,9,0,TAU);g.fill();txt(g,'sorgente',xs-24,ys-16,C3);
    g.fillStyle=INK;[[30,'osservatore dietro'],[W-30,'osservatore davanti']].forEach(function(o){g.beginPath();g.arc(o[0],H-36,6,0,TAU);g.fill();txt(g,o[1],o[0],H-14,INK,o[0]<W/2?'left':'right')});
    var fa=fs/(1-ratio),fb=fs/(1+ratio);
    info(root,'v_s = '+fmt(vs,0)+' m/s ('+fmt(ratio,2)+'·c) · davanti: f = f_s/(1−v_s/v) = '+fmt(fa,1)+' Hz · dietro: f = f_s/(1+v_s/v) = '+fmt(fb,1)+' Hz · f_s = '+fmt(fs,0)+' Hz (c = '+C+' m/s; animazione rallentata)')}
  loop(root,draw);
  pb.addEventListener('click',function(){
    var c=audio();if(!c){pb.textContent='Audio non disponibile';return}var vs=Math.max(+vI.value,5),fs=+fI.value,d=10,half=200,dur=Math.max(2.5,2*half/vs),N=200,fr=new Float32Array(N),gn=new Float32Array(N);
    for(var i=0;i<N;i++){var xs=-half+2*half*i/(N-1),r=Math.hypot(xs,d),cs=-xs/r;fr[i]=fs/(1-vs/C*cs);gn[i]=Math.min(1,d/r)}
    var o=c.createOscillator(),a=c.createGain(),vol=$(root,'[name=vol]'),mx=(vol?vol.value/100:.2)*.5;o.type='sine';o.connect(a);a.connect(c.destination);
    var t0=c.currentTime+.05;o.frequency.setValueCurveAtTime(fr,t0,dur);a.gain.setValueCurveAtTime(gn.map(function(x){return x*mx}),t0,dur);o.start(t0);o.stop(t0+dur+.05);
    pb.disabled=true;setTimeout(function(){pb.disabled=false},dur*1000+100)});
  bind(root,'vol');
}
/* 15. effetto Haas / precedenza */
function haas(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,dI=bind(root,'d',function(v){return fmt(v,0)}),lI=bind(root,'lv',function(v){return(v>0?'+':'')+fmt(v,0)}),pb=$(root,'[data-sound]');
  function zone(d,l){if(d<5)return'ritardo inferiore a 5 ms (fuori dall’intervallo 5–35 ms descritto da Haas)';if(d<=35)return l>10?'zona di fusione, ma il livello del suono ritardato supera di oltre 10 dB l’altro: la sorgente ritardata può essere localizzata a parte':'zona di fusione (5–35 ms): i due suoni sono localizzati verso l’altoparlante non ritardato';if(d<50)return'zona di transizione (graduale e poco definita)';if(d<=80)return'oltre 50 ms l’integrazione comincia a venir meno: possibili eco distinte';return'ritardo lungo: si sentono eco distinte'}
  function draw(){
    var d=+dI.value,l=+lI.value;g.clearRect(0,0,W,H);var x0=40,x1=W-30,sc=(x1-x0)/120,y=H-70;
    g.fillStyle='rgba(11,111,192,.16)';g.fillRect(x0+5*sc,30,30*sc,y-30);g.fillStyle='rgba(109,59,224,.10)';g.fillRect(x0+35*sc,30,45*sc,y-30);
    txt(g,'fusione 5–35 ms',x0+5*sc+4,46,C1,'left','600 12px Helvetica,Arial,sans-serif');txt(g,'transizione fino a ~80 ms',x0+37*sc,46,C2,'left','600 12px Helvetica,Arial,sans-serif');txt(g,'eco distinte',x0+82*sc,46,C3,'left','600 12px Helvetica,Arial,sans-serif');
    g.strokeStyle=INK;g.lineWidth=1.5;g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();for(var t=0;t<=120;t+=20){txt(g,t+' ms',x0+t*sc,y+16,MU,'center')}
    g.strokeStyle=C1;g.lineWidth=5;g.beginPath();g.moveTo(x0,y);g.lineTo(x0,y-100);g.stroke();txt(g,'diretto',x0+8,y-86,C1);
    var h=100*Math.pow(10,l/20);h=Math.min(h,125);g.strokeStyle=C3;g.beginPath();g.moveTo(x0+d*sc,y);g.lineTo(x0+d*sc,y-h);g.stroke();txt(g,'ritardato',x0+d*sc+8,y-h+12,C3);
    info(root,'ritardo = '+fmt(d,0)+' ms · livello ritardato '+(l>0?'+':'')+fmt(l,0)+' dB · '+zone(d,l)+'.')}
  root._redraw=draw;draw();
  sound(root,function(c,m){
    var b=noiseBuf(c,.03),dl=c.createDelay(.2),pl=c.createStereoPanner(),pr=c.createStereoPanner(),gr=c.createGain();pl.pan.value=-1;pr.pan.value=1;
    function up(){dl.delayTime.setTargetAtTime(+dI.value/1000,c.currentTime,.01);gr.gain.setTargetAtTime(Math.pow(10,+lI.value/20),c.currentTime,.01)}up();
    var timer=setInterval(function(){var s=c.createBufferSource(),e=c.createGain(),t=c.currentTime+.02;s.buffer=b;e.gain.setValueAtTime(1,t);e.gain.exponentialRampToValueAtTime(.001,t+.03);s.connect(e);e.connect(pl);e.connect(dl);s.start(t)},650);
    dl.connect(gr);gr.connect(pr);pl.connect(m);pr.connect(m);return{update:up,stop:function(){clearInterval(timer)}}});
}
/* 16. diffrazione (modello di Huygens) */
function diffr(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,fI=bind(root,'f',function(v){return fmt(v,0)}),dI=bind(root,'D',function(v){return fmt(v,2)}),mI=$(root,'[name=mode]'),GW=220,GH=Math.round(220*H/W),dom=8,img=g.createImageData(GW,GH),off=document.createElement('canvas');off.width=GW;off.height=GH;var og=off.getContext('2d');
  function draw(){
    var f=+fI.value,D=+dI.value,lam=C/f,kk=TAU/lam,obst=mI.value==='obs',hy=dom*H/W,xw=2,yc=hy/2,n=Math.max(8,Math.min(80,Math.ceil(D/lam*8))),dx=D/n,wgt=kk/2*dx,j,i,q;
    for(j=0;j<GH;j++)for(i=0;i<GW;i++){var x=i*dom/GW,y=j*hy/GH,v;
      if(x<xw){v=obst?1:1}else{var re=0,im=0;for(q=0;q<n;q++){var ys=yc-D/2+(q+.5)*dx,r=Math.hypot(x-xw,y-ys)+1e-3,a=wgt*Math.sqrt(2/(Math.PI*kk*r)),p=kk*r-Math.PI/4;re+=a*Math.cos(p);im+=a*Math.sin(p)}
        if(obst){var pr=kk*(x-xw);re=Math.cos(pr)-re;im=Math.sin(pr)-im}v=Math.min(1.4,Math.hypot(re,im))}
      var o=(j*GW+i)*4,u=Math.min(1,v/1.3);img.data[o]=255-u*244;img.data[o+1]=255-u*144;img.data[o+2]=255-u*63;img.data[o+3]=255}
    og.putImageData(img,0,0);g.drawImage(off,0,0,W,H);
    var pxw=xw/dom*W;g.fillStyle=INK;if(obst){g.fillRect(pxw-4,(yc-D/2)/hy*H,8,D/hy*H)}else{g.fillRect(pxw-4,0,8,(yc-D/2)/hy*H);g.fillRect(pxw-4,(yc+D/2)/hy*H,8,H-(yc+D/2)/hy*H)}
    var rap=lam/D,cl;if(obst)cl=D<=lam*1.2?'ostacolo di dimensioni minori o confrontabili con λ: il suono lo aggira':rap<.2?'ostacolo grande rispetto a λ: zona d’ombra dietro di esso':'caso intermedio: ombra parziale';else cl=D>=lam*3?'fenditura grande rispetto a λ: il fronte d’onda non cambia forma apprezzabilmente':D<=lam*.5?'fenditura piccola rispetto a λ: il fronte diventa quasi sferico':'caso intermedio: il fascio si allarga';
    info(root,'λ = c/f = '+fmt(lam,3)+' m · '+(obst?'ostacolo':'apertura')+' D = '+fmt(D,2)+' m · λ/D = '+fmt(rap,2)+' → '+cl+' (modello di Huygens in 2D, ampiezza media)')}
  mI.addEventListener('change',draw);root._redraw=draw;draw();
  sound(root,function(c,m){var o=osc(c,'sine',+fI.value,m);return{update:function(){o.frequency.setTargetAtTime(+fI.value,c.currentTime,.02)},stop:function(){o.stop()}}});
}
/* 17. formanti */
function form(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,lI=bind(root,'L',function(v){return fmt(v,1)}),f0I=bind(root,'f0',function(v){return fmt(v,0)}),qI=bind(root,'Q',function(v){return fmt(v,0)}),modeI=$(root,'[name=mode]'),i1=bind(root,'F1',function(v){return fmt(v,0)}),i2=bind(root,'F2',function(v){return fmt(v,0)}),i3=bind(root,'F3',function(v){return fmt(v,0)});
  function F(){if(modeI.value==='tubo'){var L=+lI.value/100,a=C/(4*L);return[a,3*a,5*a]}return[+i1.value,+i2.value,+i3.value]}
  function env(f,Fs,Q){var s=0;Fs.forEach(function(F0){var r=f/F0;s+=1/Math.sqrt(1+Q*Q*Math.pow(r-1/r,2))});return s}
  function draw(){
    var Fs=F(),f0=+f0I.value,Q=+qI.value,gx=40,gy=20,gw=W-gx-20,gh=H-60,maxF=4000,x;g.clearRect(0,0,W,H);g.strokeStyle=LN;g.strokeRect(gx,gy,gw,gh);
    line(g,C3,2.2);for(x=0;x<=gw;x+=2){var f=x/gw*maxF+20,y=gy+gh-Math.min(1,env(f,Fs,Q))*(gh-8);if(x===0)g.moveTo(gx+x,y);else g.lineTo(gx+x,y)}g.stroke();
    g.fillStyle=C1;for(var n=1;n*f0<=maxF;n++){var fn=n*f0,h=Math.min(1,env(fn,Fs,Q))/n*3*(gh-8)/3;h=Math.min(h,gh-8);g.globalAlpha=.9;g.fillRect(gx+fn/maxF*gw-1.5,gy+gh-h,3,h)}g.globalAlpha=1;
    Fs.forEach(function(F0,i){txt(g,'F'+(i+1)+' '+fmt(F0,0)+' Hz',gx+F0/maxF*gw+4,gy+14+i*14,C3,'left','600 12px Helvetica,Arial,sans-serif')});
    for(var q=0;q<=4;q++)txt(g,q+' kHz',gx+q/4*gw,H-8,MU,q===0?'left':q===4?'right':'center');
    info(root,'sorgente glottidea: armoniche di f₀ = '+fmt(f0,0)+' Hz (barre blu) · filtro del tratto vocale con risonanze F₁ = '+fmt(Fs[0],0)+', F₂ = '+fmt(Fs[1],0)+', F₃ = '+fmt(Fs[2],0)+' Hz (curva magenta)'+(modeI.value==='tubo'?' · tubo chiuso-aperto di lunghezza '+fmt(+lI.value,1)+' cm: F = (2n−1)·c/(4L)':''))}
  modeI.addEventListener('change',function(){draw();root._upd&&root._upd()});root._redraw=draw;draw();
  sound(root,function(c,m){var o=c.createOscillator();o.type='sawtooth';o.frequency.value=+f0I.value;var bs=[0,1,2].map(function(){var b=c.createBiquadFilter();b.type='bandpass';o.connect(b);b.connect(m);return b});
    function up(){var Fs=F();o.frequency.setTargetAtTime(+f0I.value,c.currentTime,.02);bs.forEach(function(b,i){b.frequency.setTargetAtTime(Fs[i],c.currentTime,.02);b.Q.value=+qI.value})}up();o.start();return{update:up,stop:function(){o.stop()}}});
}
/* 18. frequency chart */
function chart(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,nI=bind(root,'n',function(v){return String(v)}),aI=bind(root,'ref',function(v){return fmt(v,0)}),names=['do','do♯','re','re♯','mi','fa','fa♯','sol','sol♯','la','la♯','si'];
  var chk={};['lb','ls','lv','ln','la'].forEach(function(n){chk[n]=$(root,'[name='+n+']');chk[n].addEventListener('change',function(){draw()})});
  /* bande: Headphonesty, Audient, Gear4music (i confini variano da fonte a fonte) */
  var BANDS=[[20,60,'sub-bassi'],[60,250,'bassi'],[250,500,'medio-bassi'],[500,2000,'medi'],[2000,4000,'medio-alti'],[4000,6000,'presenza'],[6000,20000,'brillantezza']];
  /* estensioni (numeri MIDI): HyperPhysics, «Playing Ranges of Instruments»; pianoforte A0–C8 */
  var INS=[['Pianoforte',21,108,'t'],['Arpa',23,104,'t'],['Contrabbasso',28,59,'a'],['Violoncello',36,76,'a'],['Viola',48,84,'a'],['Violino',55,100,'a'],['Fagotto',34,82,'l'],['Clarinetto in si♭',50,94,'l'],['Oboe',58,89,'l'],['Flauto',60,96,'l'],['Corno',35,77,'o'],['Tromba in si♭',52,82,'o'],['Trombone tenore',40,70,'o'],['Timpani',41,65,'p']];
  var VOC=[['Voce di basso (indicativa)',40,64,'v'],['Voce di soprano (indicativa)',60,84,'v']];
  var COL={t:'#7a8299',a:'#0b6fc0',l:'#6d3be0',o:'#d6249f',p:'#a8742a',v:'#1a9d5c'};
  function fn(n){return(+aI.value)*Math.pow(2,(n-69)/12)}
  function nm(n){return names[n%12]+(Math.floor(n/12)-1)}
  var lo=Math.log10(20),hi=Math.log10(20000),gx=20,gw=W-40,hov=null,rows=[];
  function X(f){return gx+(Math.log10(f)-lo)/(hi-lo)*gw}
  function FX(px){return Math.pow(10,lo+(px-gx)/gw*(hi-lo))}
  function band(f){for(var i=0;i<BANDS.length;i++)if(f>=BANDS[i][0]&&f<BANDS[i][1])return BANDS[i][2];return''}
  function who(f){var o=[];INS.concat(VOC).forEach(function(r){if(f>=fn(r[1])-1e-6&&f<=fn(r[2])+1e-6)o.push(r[0].replace(' (indicativa)',''))});return o}
  function draw(){
    var n=+nI.value,f=fn(n),y=26,top=22,i,r;rows=[];g.clearRect(0,0,W,H);
    var bot=H-44;g.fillStyle='rgba(11,111,192,.05)';g.fillRect(gx,top,gw,bot-top);
    [20,50,100,200,500,1000,2000,5000,10000,20000].forEach(function(F){g.strokeStyle=LN;g.lineWidth=1;g.beginPath();g.moveTo(X(F),top);g.lineTo(X(F),bot);g.stroke();txt(g,F>=1000?F/1000+' kHz':F+' Hz',X(F),H-30,MU,'center');txt(g,fmt(C/F,F>=1000?3:2)+' m',X(F),16,MU,'center','11px Helvetica,Arial,sans-serif')});
    if(chk.lb.checked){BANDS.forEach(function(b,j){var x1=X(b[0]),x2=X(b[1]);g.fillStyle='hsla('+(205+j*22)+',55%,'+(j%2?78:70)+'%,.85)';g.fillRect(x1,y,x2-x1-1,30);var nw=x2-x1<60;txt(g,b[2],(x1+x2)/2,y+13,INK,'center',(nw?'600 9px':'600 11px')+' Helvetica,Arial,sans-serif');txt(g,b[0]+'–'+(b[1]>=1000?b[1]/1000+'k':b[1]),(x1+x2)/2,y+25,MU,'center',(nw?'8px':'10px')+' Helvetica,Arial,sans-serif')});y+=38}
    function block(list,title){txt(g,title,gx+2,y+9,MU,'left','600 11px Helvetica,Arial,sans-serif');y+=13;
      list.forEach(function(q){var x1=X(fn(q[1])),x2=X(fn(q[2]));g.fillStyle=COL[q[3]];g.globalAlpha=.85;g.fillRect(x1,y,Math.max(2,x2-x1),11);g.globalAlpha=1;
        var lab=q[0].replace(' (indicativa)','');if(x1>gx+120)txt(g,lab,x1-4,y+9,INK,'right','11px Helvetica,Arial,sans-serif');else txt(g,lab,x2+4,y+9,INK,'left','11px Helvetica,Arial,sans-serif');
        rows.push({y:y,x1:x1,x2:x2,q:q});y+=14});y+=4}
    if(chk.ls.checked)block(INS,'Strumenti: estensione delle frequenze fondamentali');
    if(chk.lv.checked)block(VOC,'Voce umana');
    if(chk.la.checked){var cy=y;g.fillStyle=C3;g.strokeStyle=C3;txt(g,'armoniche naturali di '+nm(n),gx+2,y+9,MU,'left','600 11px Helvetica,Arial,sans-serif');
      for(var h=1;h<=16&&f*h<=20000;h++){g.globalAlpha=1/Math.sqrt(h)*.9+.1;g.beginPath();g.moveTo(X(f*h),y+14);g.lineTo(X(f*h),y+44);g.lineWidth=h===1?4:2;g.stroke();g.globalAlpha=1;if(h<=8)txt(g,String(h),X(f*h),y+56,C3,'center','600 12px Helvetica,Arial,sans-serif')}
      y+=64}
    if(chk.ln.checked){txt(g,'note del temperamento equabile (la = viola)',gx+2,y+9,MU,'left','600 11px Helvetica,Arial,sans-serif');
      for(var m=21;m<=108;m++){var ff=fn(m);if(ff<20||ff>20000)continue;g.strokeStyle=m%12===9?C2:'rgba(60,80,160,.4)';g.lineWidth=m%12===0?2:1;g.beginPath();g.moveTo(X(ff),y+14);g.lineTo(X(ff),y+34);g.stroke()}
      g.strokeStyle=C3;g.lineWidth=2.5;g.beginPath();g.moveTo(X(f),y+10);g.lineTo(X(f),y+38);g.stroke();y+=42}
    g.lineWidth=1;
    if(hov){g.strokeStyle=INK;g.lineWidth=1;g.setLineDash([4,3]);g.beginPath();g.moveTo(X(hov.f),top);g.lineTo(X(hov.f),bot);g.stroke();g.setLineDash([])}
    txt(g,'asse superiore: lunghezza d’onda λ = c/f (c = 343 m/s) · passa il mouse sul grafico per leggere frequenza, nota, banda e strumenti · clic: sceglie la nota',gx,H-8,MU,'left','11px Helvetica,Arial,sans-serif');
    if(hov){var hf=hov.f,nn=69+12*Math.log2(hf/(+aI.value)),rn=Math.round(nn),cents=Math.round((nn-rn)*100),w=who(hf);
      if(hov.row)info(root,hov.row.q[0]+': da '+fmt(fn(hov.row.q[1]),1)+' Hz ('+nm(hov.row.q[1])+') a '+fmt(fn(hov.row.q[2]),1)+' Hz ('+nm(hov.row.q[2])+')');
      else info(root,'f = '+fmt(hf,hf<100?1:0)+' Hz · λ = '+fmt(C/hf,hf<500?2:3)+' m · nota più vicina '+nm(rn)+(cents>=0?' +':' −')+Math.abs(cents)+' cent · banda: '+(band(hf)||'fuori dal campo udibile')+' · fondamentali di: '+(w.length?w.join(', '):'nessuno strumento elencato'))}
    else{var s=[];for(var q=1;q<=6;q++)s.push(q+'f₀ = '+fmt(f*q,1)+' Hz');
      info(root,'nota MIDI '+n+' ('+nm(n)+') · f = '+fmt(+aI.value,0)+'·2^((n−69)/12) = '+fmt(f,2)+' Hz · λ = '+fmt(C/f,3)+' m · '+s.join(' · '))}
  }
  function pos(e){var r=k.el.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
  k.el.addEventListener('pointermove',function(e){var p=pos(e);if(p.x<gx||p.x>gx+gw){hov=null;draw();return}var row=null;rows.forEach(function(r){if(p.y>=r.y&&p.y<=r.y+12&&p.x>=r.x1-2&&p.x<=r.x2+2)row=r});hov={f:FX(p.x),row:row};draw()});
  k.el.addEventListener('pointerleave',function(){hov=null;draw()});
  k.el.addEventListener('click',function(e){var p=pos(e),f=FX(p.x),n=Math.round(69+12*Math.log2(f/(+aI.value)));n=Math.max(21,Math.min(108,n));nI.value=n;nI.dispatchEvent(new Event('input'))});
  root._redraw=draw;draw();
  sound(root,function(c,m){var o=c.createOscillator(),sel=$(root,'[name=tim]'),N=16;function w(){var re=new Float32Array(N+1),im=new Float32Array(N+1);if(sel.value==='sine')im[1]=1;else for(var h=1;h<=N;h++)im[h]=1/h;return c.createPeriodicWave(re,im)}
    o.setPeriodicWave(w());o.frequency.value=fn(+nI.value);o.connect(m);o.start();return{update:function(){o.setPeriodicWave(w());o.frequency.setTargetAtTime(fn(+nI.value),c.currentTime,.01)},stop:function(){o.stop()}}});
}

/* 0d. serie di Fourier: f(t) = A0 + somma An·sin(n·ω·t + φn) */
function fourier(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,fI=bind(root,'f0',function(v){return fmt(v,0)}),a0=bind(root,'a0',function(v){return fmt(v,1)}),
    A=[1,2,3].map(function(n){return bind(root,'a'+n,function(v){return fmt(v,1)})}),P=[1,2,3].map(function(n){return bind(root,'p'+n,function(v){return fmt(v,0)})}),
    cols=['#1a9d5c',C3,INK],sub=['₁','₂','₃'];
  function draw(t){
    var f0=+fI.value,T0=1/f0,off=+a0.value,am=A.map(function(v){return+v.value}),ph=P.map(function(v){return+v.value*Math.PI/180}),w=TAU*f0;
    var pl=46,pr=540,pw=pr-pl,pt=30,pb=H-34,cy=(pt+pb)/2,ymax=Math.max(1,Math.abs(off)+am[0]+am[1]+am[2]),sc=((pb-pt)/2-4)/ymax,win=4*T0,tau=reduce?0:t*T0*.12,i,n;
    g.clearRect(0,0,W,H);g.fillStyle='rgba(11,111,192,.05)';g.fillRect(pl,pt,pw,pb-pt);
    g.strokeStyle=LN;g.lineWidth=1;for(i=0;i<=4;i++){var gx=pl+pw*i/4;g.beginPath();g.moveTo(gx,pt);g.lineTo(gx,pb);g.stroke()}
    g.beginPath();g.moveTo(pl,cy);g.lineTo(pr,cy);g.stroke();
    txt(g,fmt(-win/2*1000,1)+' ms',pl,pb+14,MU,'left');txt(g,'0',pl+pw/2,pb+14,MU,'center');txt(g,fmt(win/2*1000,1)+' ms',pr,pb+14,MU,'right');txt(g,'tempo',pl+pw/2,pb+28,MU,'center');
    txt(g,'+'+fmt(ymax,0),pl-4,pt+10,MU,'right');txt(g,'−'+fmt(ymax,0),pl-4,pb,MU,'right');txt(g,'0',pl-4,cy+4,MU,'right');
    if(off!==0){g.strokeStyle=MU;g.setLineDash([5,4]);g.beginPath();g.moveTo(pl,cy-off*sc);g.lineTo(pr,cy-off*sc);g.stroke();g.setLineDash([]);txt(g,'A₀',pr-4,cy-off*sc-4,MU,'right')}
    for(n=0;n<3;n++){g.strokeStyle=cols[n];g.lineWidth=1.3;g.beginPath();for(i=0;i<=pw;i++){var tt=-win/2+win*i/pw+tau,y=cy-(am[n]*Math.sin((n+1)*w*tt+ph[n]))*sc;i?g.lineTo(pl+i,y):g.moveTo(pl+i,y)}g.stroke()}
    g.strokeStyle='#d62030';g.lineWidth=2.6;g.beginPath();for(i=0;i<=pw;i++){var t2=-win/2+win*i/pw+tau,v=off;for(n=0;n<3;n++)v+=am[n]*Math.sin((n+1)*w*t2+ph[n]);var y2=cy-v*sc;i?g.lineTo(pl+i,y2):g.moveTo(pl+i,y2)}g.stroke();
    g.lineWidth=1;g.fillStyle='rgba(255,255,255,.85)';g.fillRect(pl+4,pt+2,190,60);txt(g,'f(t), somma',pl+8,pt+14,'#d62030','left','600 12px Helvetica,Arial,sans-serif');for(n=0;n<3;n++)txt(g,'A'+sub[n]+' sin('+(n?(n+1):'')+'ωt+φ'+sub[n]+') · '+fmt((n+1)*f0,0)+' Hz',pl+8+(n+1)*0,pt+14+(n+1)*14,cols[n],'left','12px Helvetica,Arial,sans-serif');
    /* spettro */
    var sl=580,sr=W-14,sw=sr-sl,sh=pb-pt-18,sm=Math.max(1,Math.abs(off),am[0],am[1],am[2]),bw=22;
    g.fillStyle='rgba(11,111,192,.05)';g.fillRect(sl-10,pt,sw+10,pb-pt);txt(g,'spettro: ampiezza',sl-4,pt-8,MU,'left','600 12px Helvetica,Arial,sans-serif');
    g.strokeStyle=INK;g.lineWidth=1.2;g.beginPath();g.moveTo(sl-6,pb);g.lineTo(sr,pb);g.stroke();
    var vals=[Math.abs(off),am[0],am[1],am[2]],lab=['A₀','A₁','A₂','A₃'],fr=['0 Hz',fmt(f0,0),fmt(2*f0,0),fmt(3*f0,0)+' Hz'],colb=[MU,cols[0],cols[1],cols[2]];
    for(i=0;i<4;i++){var bx=sl+8+i*(sw-24)/3,hh=vals[i]/sm*sh;g.fillStyle=colb[i];g.fillRect(bx-bw/2,pb-hh,bw,hh);txt(g,fmt(i?vals[i]:off,1),bx,pb-hh-4,colb[i],'center','600 11px Helvetica,Arial,sans-serif');txt(g,lab[i],bx,pb+14,colb[i],'center','600 12px Helvetica,Arial,sans-serif');txt(g,fr[i],bx,pb+28,MU,'center','10px Helvetica,Arial,sans-serif');if(i)txt(g,'φ'+sub[i-1]+'='+fmt(+P[i-1].value,0)+'°',bx,pb-hh-16,MU,'center','10px Helvetica,Arial,sans-serif')}
    info(root,'ω = 2π·f₀ = 2π·'+fmt(f0,0)+' = '+fmt(w,1)+' rad/s · T₀ = 1/f₀ = '+fmt(T0*1000,2)+' ms · le armoniche cadono a f₀, 2f₀, 3f₀ · A₀ sposta il segnale in alto o in basso e non si sente · le fasi φₙ cambiano la forma del segnale ma non lo spettro di ampiezza')}
  loop(root,draw);
  sound(root,function(c,m){var o=c.createOscillator(),gn=c.createGain();
    function wv(){var re=new Float32Array(4),im=new Float32Array(4);for(var n=1;n<=3;n++){var a=+A[n-1].value,p=+P[n-1].value*Math.PI/180;re[n]=a*Math.sin(p);im[n]=a*Math.cos(p)}return c.createPeriodicWave(re,im,{disableNormalization:true})}
    function gv(){var s=(+A[0].value)+(+A[1].value)+(+A[2].value);return s>1?1/s:1}
    o.setPeriodicWave(wv());o.frequency.value=+fI.value;gn.gain.value=gv();o.connect(gn);gn.connect(m);o.start();
    return{update:function(){o.setPeriodicWave(wv());o.frequency.setTargetAtTime(+fI.value,c.currentTime,.01);gn.gain.setTargetAtTime(gv(),c.currentTime,.02)},stop:function(){o.stop()}}});
}

/* 0c. spettrogramma: STFT di un segnale sintetico, effetto della finestra */
function spett(root){
  var kt=cvs($(root,'canvas[data-t]')),kf=cvs($(root,'canvas[data-f]')),ks=cvs($(root,'canvas[data-s]')),sS=$(root,'[name=sig]'),wS=$(root,'[name=win]');
  var SR=16000,D=3,NS=SR*D,FMAX=4000,HOP=128,sig=null,cur={s:'',w:0},X=null,off=document.createElement('canvas'),nF=0,nB=0,N=0;
  function gen(type){
    var x=new Float32Array(NS),i,t,n,k;
    for(i=0;i<NS;i++){t=i/SR;var v=0;
      if(type==='nota'){for(n=1;n<=8;n++)v+=Math.sin(TAU*440*n*t)/n;v*=.5}
      else if(type==='gliss'){var K=Math.log(12)/D;v=.8*Math.sin(TAU*200/K*(Math.exp(K*t)-1))}
      else if(type==='melodia'){var F=[262,330,392,523],q=Math.min(3,Math.floor(t/.75)),tt=t-q*.75,e=Math.exp(-3*tt)*Math.min(1,tt*200);v=.6*e*(Math.sin(TAU*F[q]*t)+.4*Math.sin(TAU*2*F[q]*t)+.2*Math.sin(TAU*3*F[q]*t))}
      else if(type==='timbro'){for(n=1;n<=8;n++){var st=(n-1)*.35,a=Math.max(0,Math.min(1,(t-st)*20));v+=a*Math.sin(TAU*220*n*t)/n}v*=.55}
      else{[.4,1,1.6,2.2].forEach(function(c){var d=t-c;if(d>=0&&d<.012)v+=(Math.random()*2-1)*Math.exp(-d*400)});v*=.9}
      x[i]=v}
    return x}
  function fftIn(re,im){var n=re.length,i,j=0,k,m,t;for(i=1;i<n;i++){var b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
    for(var len=2;len<=n;len<<=1){var ang=-TAU/len,wr=Math.cos(ang),wi=Math.sin(ang);for(i=0;i<n;i+=len){var cr=1,ci=0;for(k=0;k<len/2;k++){var a=i+k,b2=i+k+len/2,xr=re[b2]*cr-im[b2]*ci,xi=re[b2]*ci+im[b2]*cr;re[b2]=re[a]-xr;im[b2]=im[a]-xi;re[a]+=xr;im[a]+=xi;var nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
  function colr(v){var u=Math.max(0,Math.min(1,v));return[Math.round(255*Math.min(1,Math.max(0,1.5-Math.abs(4*u-3)))),Math.round(255*Math.min(1,Math.max(0,1.5-Math.abs(4*u-2)))),Math.round(255*Math.min(1,Math.max(0,1.5-Math.abs(4*u-1))))]}
  function compute(){
    var s=sS.value,w=+wS.value;if(cur.s===s&&cur.w===w)return;
    if(cur.s!==s||!sig){sig=gen(s)}cur={s:s,w:w};N=w;
    nF=Math.floor((NS-N)/HOP)+1;nB=Math.floor(FMAX/(SR/N));X=new Float32Array(nF*nB);
    var win=new Float32Array(N),re=new Float32Array(N),im=new Float32Array(N),f,b,i;for(i=0;i<N;i++)win[i]=.5-.5*Math.cos(TAU*i/N);
    off.width=nF;off.height=nB;var og=off.getContext('2d'),img=og.createImageData(nF,nB);
    for(f=0;f<nF;f++){for(i=0;i<N;i++){re[i]=sig[f*HOP+i]*win[i];im[i]=0}fftIn(re,im);
      for(b=0;b<nB;b++){var mg=Math.hypot(re[b],im[b])/(N/4),db=20*Math.log10(mg+1e-9),v=(db+70)/70;v=Math.max(0,Math.min(1,v));X[f*nB+b]=v;var c=colr(v),o=((nB-1-b)*nF+f)*4;img.data[o]=c[0];img.data[o+1]=c[1];img.data[o+2]=c[2];img.data[o+3]=255}}
    og.putImageData(img,0,0)}
  function draw(t){
    compute();var pos=(root._t0!=null&&ac)?((ac.currentTime-root._t0)%D):(t%D),g,W,H,i,px=44;
    g=kt.g;W=kt.w;H=kt.h;g.clearRect(0,0,W,H);g.fillStyle='#f4f7ff';g.fillRect(px,0,W-px-8,H);
    var gw=W-px-8,step=Math.floor(NS/gw);line(g,C2,1.2);
    for(i=0;i<gw;i++){var mn=1,mx=-1,j,i0=i*step;for(j=0;j<step;j+=8){var v=sig[i0+j];if(v<mn)mn=v;if(v>mx)mx=v}g.moveTo(px+i+.5,H/2-mx*(H/2-6));g.lineTo(px+i+.5,H/2-mn*(H/2-6))}g.stroke();
    txt(g,'forma d’onda',4,14,MU);g.strokeStyle=C3;g.lineWidth=1.5;g.beginPath();g.moveTo(px+pos/D*gw,0);g.lineTo(px+pos/D*gw,H);g.stroke();
    g=ks.g;W=ks.w;H=ks.h;g.clearRect(0,0,W,H);var hh=H-22;g.imageSmoothingEnabled=false;g.drawImage(off,px,0,gw,hh);
    for(i=0;i<=4;i++){var yy=hh-i/4*hh;txt(g,i+' kHz',px-4,Math.min(hh-2,Math.max(10,yy+4)),MU,'right','11px Helvetica,Arial,sans-serif')}
    for(i=0;i<=3;i++)txt(g,i+' s',px+i/D*gw,H-6,MU,i===0?'left':i===D?'right':'center','11px Helvetica,Arial,sans-serif');
    g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(px+pos/D*gw,0);g.lineTo(px+pos/D*gw,hh);g.stroke();
    var fr=Math.max(0,Math.min(nF-1,Math.round((pos*SR-N/2)/HOP)));
    g=kf.g;W=kf.w;H=kf.h;g.clearRect(0,0,W,H);g.fillStyle='#f4f7ff';g.fillRect(px,0,gw,H-22);hh=H-22;g.fillStyle=C1;
    for(i=0;i<gw;i++){var bb=Math.min(nB-1,Math.floor(i/gw*nB)),vv=X[fr*nB+bb];g.fillRect(px+i,hh-vv*(hh-4),1,vv*(hh-4))}
    for(i=0;i<=4;i++)txt(g,i+' kHz',px+i/4*gw,H-6,MU,i===0?'left':i===4?'right':'center','11px Helvetica,Arial,sans-serif');
    txt(g,'spettro nell’istante '+fmt(pos,2)+' s',px+gw-6,14,MU,'right');
    var dt=N/SR*1000,df=SR/N;
    info(root,'finestra N = '+N+' campioni = '+fmt(dt,0)+' ms · Δf = fs/N = '+fmt(df,1)+' Hz · Δt ≈ N/fs = '+fmt(dt,0)+' ms · fs = 16 kHz · finestra di Hann, passo 8 ms · colore: livello da −70 dB (scuro) a 0 dB (chiaro) · finestra lunga: righe sottili in frequenza ma sfocate nel tempo, finestra corta il contrario')}
  root._redraw=function(){draw(0)};
  loop(root,draw);root._redraw=function(){draw(0)};
  sound(root,function(c,m){var src=null,key='';
    function go(){if(src){try{src.stop()}catch(e){}}compute();var b=c.createBuffer(1,NS,SR),d=b.getChannelData(0);for(var i=0;i<NS;i++)d[i]=sig[i]*.8;src=c.createBufferSource();src.buffer=b;src.loop=true;src.connect(m);src.start();root._t0=c.currentTime;key=sS.value}
    go();return{update:function(){if(key!==sS.value)go()},stop:function(){try{src.stop()}catch(e){}root._t0=null}}});
}

/* 0b. fronti d'onda: piana, cilindrica, sferica e attenuazione con la distanza */
function fronti(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,fI=$(root,'[name=forma]'),rI=bind(root,'r',function(v){return fmt(v,0)}),LAM=34;
  function lv(f,r){return f==='pia'?0:f==='cil'?-10*Math.log10(r):-20*Math.log10(r)}
  function draw(t){
    var f=fI.value,r=+rI.value,px=16,py=28,pw=370,ph=H-56,cx=px+(f==='pia'?0:56),cy=py+ph/2,x,R,i;g.clearRect(0,0,W,H);
    txt(g,'vista dall’alto: fronti d’onda',px,py-10,MU);
    g.save();g.beginPath();g.rect(px,py,pw,ph);g.clip();g.fillStyle='#f4f7ff';g.fillRect(px,py,pw,ph);
    var off=(t*38)%LAM;
    if(f==='pia'){for(x=px+off;x<px+pw;x+=LAM){line(g,C1,2);g.moveTo(x,py);g.lineTo(x,py+ph);g.stroke()}}
    else{for(R=off;R<pw+ph;R+=LAM){if(R<2)continue;var am=Math.min(1,Math.pow(LAM*1.6/Math.max(R,LAM*1.6),f==='cil'?.5:1));g.globalAlpha=Math.max(.12,am);line(g,f==='cil'?C2:C3,1+2.2*am);g.arc(cx,cy,R,0,TAU);g.stroke()}g.globalAlpha=1;
      g.fillStyle=INK;g.beginPath();g.arc(cx,cy,4,0,TAU);g.fill();txt(g,'sorgente',cx-20,cy+20,INK)}
    var d=18+(r-1)/49*(px+pw-cx-46),ox=cx+d;g.strokeStyle=INK;g.lineWidth=1.2;g.setLineDash([4,4]);g.beginPath();g.moveTo(ox,py);g.lineTo(ox,py+ph);g.stroke();g.setLineDash([]);
    g.fillStyle=INK;g.beginPath();g.arc(ox,cy,5,0,TAU);g.fill();txt(g,'r',ox+7,cy-8,INK);
    g.restore();
    /* grafico: livello relativo a 1 m in funzione di r (scala logaritmica) */
    var gx=440,gw=340,gy=py,gh=ph,top=0,bot=-40;
    function X(rr){return gx+gw*Math.log10(rr)/Math.log10(100)}function Y(l){return gy+gh*(top-l)/(top-bot)}
    txt(g,'livello relativo a r = 1 m (dB)',gx,gy-10,MU);
    g.strokeStyle=LN;g.lineWidth=1;g.strokeRect(gx,gy,gw,gh);
    [-10,-20,-30].forEach(function(l){g.beginPath();g.moveTo(gx,Y(l));g.lineTo(gx+gw,Y(l));g.stroke();txt(g,l+'',gx-6,Y(l)+4,MU,'right')});
    txt(g,'0',gx-6,Y(0)+4,MU,'right');[1,10,100].forEach(function(rr){txt(g,rr+' m',X(rr),gy+gh+16,MU,'center')});
    [['pia','piana',C1],['cil','cilindrica',C2],['sfe','sferica',C3]].forEach(function(c){
      line(g,c[2],c[0]===f?3:1.5);g.globalAlpha=c[0]===f?1:.45;
      for(i=0;i<=60;i++){var rr=Math.pow(100,i/60),yy=Math.max(bot,lv(c[0],rr));i?g.lineTo(X(rr),Y(yy)):g.moveTo(X(rr),Y(yy))}g.stroke();g.globalAlpha=1;
      txt(g,c[1],gx+gw-4,c[0]==='pia'?Y(0)-6:(c[0]==='cil'?Y(lv('cil',100))-6:Y(Math.max(bot,lv('sfe',100)))-6),c[2],'right')});
    var L=lv(f,r);g.fillStyle=INK;g.beginPath();g.arc(X(r),Y(Math.max(bot,L)),5,0,TAU);g.fill();
    info(root,(f==='pia'?'Onda piana: la superficie del fronte non cambia, l’intensità resta costante (0 dB)':
      f==='cil'?'Onda cilindrica: A = 2π·r·h, I ∝ 1/r · a '+r+' m il livello è '+fmt(L,1).replace('-','−')+' dB rispetto a 1 m · raddoppiando r: −3,0 dB':
      'Onda sferica: A = 4π·r², I ∝ 1/r² · a '+r+' m il livello è '+fmt(L,1).replace('-','−')+' dB rispetto a 1 m · raddoppiando r: −6,0 dB'));
  }
  loop(root,draw);
}

/* 0c. grandezze: frequenza, periodo, lunghezza d'onda, ampiezza, fase */
function grand(root){
  var k=cvs($(root,'canvas')),g=k.g,W=k.w,H=k.h,fI=bind(root,'f',function(v){return fmt(v,0)}),aI=bind(root,'a',function(v){return fmt(v,2)}),pI=bind(root,'ph',function(v){return fmt(v,0)}),XW=5,TW=0.02,px=56,pw=W-80,tY=16,tH=124,bY=176,bH=96;
  function dd(x1,x2,y,label){g.strokeStyle=C3;g.fillStyle=C3;g.lineWidth=1.6;g.beginPath();g.moveTo(x1,y);g.lineTo(x2,y);g.moveTo(x1+7,y-4);g.lineTo(x1,y);g.lineTo(x1+7,y+4);g.moveTo(x2-7,y-4);g.lineTo(x2,y);g.lineTo(x2-7,y+4);g.stroke();txt(g,label,(x1+x2)/2,y-7,C3,'center','bold 13px Helvetica,Arial,sans-serif')}
  function draw(t){
    var f=+fI.value,A=+aI.value,ph=+pI.value*Math.PI/180,lam=C/f,T=1/f,tau=(t*0.005)%TW,w=TAU*f,kk=TAU/lam,i;g.clearRect(0,0,W,H);
    var y0=tY+tH/2,a=tH/2*.78*A;
    txt(g,'nello spazio (istante fisso)',px+pw,tY+2,MU,'right');axes(g,W,H,y0);
    line(g,C1,2.2);for(i=0;i<=pw;i+=2){var x=i/pw*XW,yy=y0-a*Math.sin(w*tau-kk*x+ph);i?g.lineTo(px+i,yy):g.moveTo(px+i,yy)}g.stroke();
    var xl=px+lam/XW*pw;g.setLineDash([3,3]);g.strokeStyle=C3;g.lineWidth=1;g.beginPath();g.moveTo(px,y0-a-6);g.lineTo(px,y0+a+6);g.moveTo(xl,y0-a-6);g.lineTo(xl,y0+a+6);g.stroke();g.setLineDash([]);
    dd(px,Math.min(xl,px+pw),y0-a-14,'λ = '+fmt(lam,2)+' m');
    g.strokeStyle=INK;g.lineWidth=1.4;g.beginPath();g.moveTo(px-14,y0-a);g.lineTo(px-14,y0+a);g.moveTo(px-18,y0-a);g.lineTo(px-10,y0-a);g.moveTo(px-18,y0+a);g.lineTo(px-10,y0+a);g.stroke();txt(g,'A',px-30,y0+4,INK,'right','bold 13px Helvetica,Arial,sans-serif');
    txt(g,'x (m)',px+pw-4,y0+a+22,MU,'right');
    var yp=y0-a*Math.sin(w*tau+ph);g.fillStyle=C3;g.beginPath();g.arc(px,yp,5,0,TAU);g.fill();
    /* nel tempo, in un punto fisso */
    var by0=bY+bH/2,ba=bH/2*.78*A;txt(g,'nel tempo (punto fisso, finestra di '+fmt(TW*1000,0)+' ms)',px+pw,bY-2,MU,'right');axes(g,W,H,by0);
    line(g,C2,2.2);for(i=0;i<=pw;i+=2){var tt=i/pw*TW,y2=by0-ba*Math.sin(w*tt+ph);i?g.lineTo(px+i,y2):g.moveTo(px+i,y2)}g.stroke();
    var xt=px+T/TW*pw;g.setLineDash([3,3]);g.strokeStyle=C3;g.lineWidth=1;g.beginPath();g.moveTo(px,by0-ba-6);g.lineTo(px,by0+ba+6);g.moveTo(xt,by0-ba-6);g.lineTo(xt,by0+ba+6);g.stroke();g.setLineDash([]);
    dd(px,xt,by0-ba-14,'T = '+fmt(T*1000,2)+' ms');txt(g,'t (ms)',px+pw-4,by0+ba+22,MU,'right');
    g.fillStyle=C3;g.beginPath();g.arc(px+tau/TW*pw,by0-ba*Math.sin(w*tau+ph),5,0,TAU);g.fill();
    info(root,'f = '+fmt(f,0)+' Hz · T = 1/f = '+fmt(T*1000,2)+' ms · λ = c/f = '+fmt(lam,2)+' m (c = 343 m/s) · fase iniziale φ = '+fmt(+pI.value,0)+'° = '+fmt(ph,2)+' rad · moto rallentato per essere visibile');
  }
  sound(root,function(c,m){var gn=c.createGain();gn.gain.value=+aI.value;gn.connect(m);var o=osc(c,'sine',+fI.value,gn);return{update:function(){o.frequency.setTargetAtTime(+fI.value,c.currentTime,.02);gn.gain.setTargetAtTime(+aI.value,c.currentTime,.02)},stop:function(){o.stop()}}});
  loop(root,draw);
}
var map={tipi:tipi,grand:grand,fourier:fourier,spett:spett,fronti:fronti,ruota:ruota,grad:grad,viagg:viagg,staz:staz,fase:fase,armo:armo,fft:fft,inten:inten,dbsum:dbsum,rms:rms,interf:interf,tubo:tubo,canna:canna,serie:serie,helm:helm,dopp:dopp,haas:haas,diffr:diffr,form:form,chart:chart};
document.querySelectorAll('[data-ac]').forEach(function(r){var f=map[r.getAttribute('data-ac')];if(f){try{f(r)}catch(e){console.error('demo '+r.getAttribute('data-ac'),e)}}});
document.querySelectorAll('li.mc').forEach(function(li){var ok=li.getAttribute('data-ok'),bs=li.querySelectorAll('.mo'),fb=li.querySelector('.fb'),v=fb.querySelector('.v');
bs.forEach(function(b){b.addEventListener('click',function(){var good=b.getAttribute('data-l')===ok;bs.forEach(function(x){x.disabled=true;if(x.getAttribute('data-l')===ok&&!good)x.classList.add('rv')});b.classList.add(good?'ok':'no');fb.classList.toggle('bad',!good);v.textContent=good?'Risposta corretta':'Risposta sbagliata: la risposta giusta è la '+ok.toUpperCase();fb.hidden=false})});
fb.querySelector('.rp').addEventListener('click',function(){bs.forEach(function(x){x.disabled=false;x.className='mo'});fb.hidden=true})});
document.querySelectorAll('[data-sol]').forEach(function(b){b.addEventListener('click',function(){var o=b.nextElementSibling,h=o.hidden;o.hidden=!h;b.textContent=h?'Nascondi soluzione':'Mostra soluzione'})});
document.querySelectorAll('select').forEach(function(s){s.addEventListener('change',function(){var r=s.closest('[data-ac]');if(r){r._redraw&&r._redraw();r._upd&&r._upd()}})});
})();
