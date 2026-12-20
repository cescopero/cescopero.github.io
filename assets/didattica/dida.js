(function(){
var red=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.addEventListener('pointermove',function(e){var p=e.target.closest&&e.target.closest('.panel');if(!p)return;var r=p.getBoundingClientRect();p.style.setProperty('--mx',(e.clientX-r.left)+'px');p.style.setProperty('--my',(e.clientY-r.top)+'px')});
var c=document.querySelector('.hero-d canvas');if(!c)return;
var x=c.getContext('2d'),W=0,H=0,t=0,run=true,dpr=Math.min(2,window.devicePixelRatio||1);
function size(){var r=c.getBoundingClientRect();W=r.width;H=r.height;c.width=W*dpr;c.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)}
var hero=c.closest('.hero-d'),H0=205,drift=0,off=0,target=0,fr=0,cols=[];
function mk(h){return 'hsla('+(((h%360)+360)%360).toFixed(0)+','}
function paint(){var h=H0+drift+off;
 cols=[mk(h)+'80%,42%,.65)',mk(h+57)+'80%,45%,.55)',mk(h+115)+'80%,50%,.45)'];
 if(!hero)return;var s=hero.style;
 s.setProperty('--c1',mk(h).replace('hsla','hsl')+'85%,36%)');
 s.setProperty('--c2',mk(h+57).replace('hsla','hsl')+'75%,48%)');
 s.setProperty('--c3',mk(h+115).replace('hsla','hsl')+'80%,50%)');
 s.setProperty('--g1',mk(h+60)+'90%,62%,.22)');
 s.setProperty('--g2',mk(h-35)+'95%,60%,.2)')}
function step(){drift+=.14;off+=(target-off)*.035;if(++fr%2===0)paint()}
if(hero)hero.addEventListener('pointerenter',function(){target+=70+Math.random()*220});
paint();
function draw(){x.clearRect(0,0,W,H);
 for(var k=0;k<3;k++){x.beginPath();x.lineWidth=1.6;x.strokeStyle=cols[k];
  for(var i=0;i<=W;i+=3){var u=i/W,env=Math.sin(Math.PI*u),
   y=H*.62+Math.sin(u*(9+k*5)+t*(.9+k*.35))*H*.14*env+Math.sin(u*(23+k*7)-t*(1.3+k*.2))*H*.05*env;
   i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke()}
}
function loop(){if(run){t+=.016;step();draw()}requestAnimationFrame(loop)}
size();draw();addEventListener('resize',function(){size();draw()});
if(!red){if('IntersectionObserver' in window)new IntersectionObserver(function(en){run=en[0].isIntersecting}).observe(c);requestAnimationFrame(loop)}
})();

/* finestra "Download patch" per gli argomenti senza materiali online */
(function(){
var bs=document.querySelectorAll('[data-patch]');if(!bs.length||!window.HTMLDialogElement)return;
var d=document.createElement('dialog');d.className='pdlg';d.setAttribute('aria-labelledby','pdt');
d.innerHTML='<h3 id="pdt"></h3><p class="pt"></p><div class="row"><a class="dl" href="#"><span class="lb"></span><span aria-hidden="true">→</span></a><button type="button" class="x">Chiudi</button></div>';
document.body.appendChild(d);
var t=d.querySelector('#pdt'),pt=d.querySelector('.pt'),a=d.querySelector('a.dl'),lb=d.querySelector('.lb');
d.querySelector('.x').addEventListener('click',function(){d.close()});
d.addEventListener('click',function(e){if(e.target===d)d.close()});
bs.forEach(function(b){b.addEventListener('click',function(){
 var k=b.dataset.kind,topic=b.dataset.patch,course=b.dataset.course;
 var w=k==='patch'?'patch':'materiali';
 t.textContent=k==='patch'?'Download patch':'Download materiali';
 pt.textContent=topic+': '+(k==='patch'?'la patch si riceve':'i materiali si ricevono')+' via email su richiesta.';
 lb.textContent=k==='patch'?'Richiedi la patch':'Richiedi i materiali';
 a.href='mailto:perissi.francesco@gmail.com?subject='+encodeURIComponent('Richiesta '+w+' - '+course+' - '+topic);
 d.showModal()})});
})();
