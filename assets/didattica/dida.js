(function(){
var red=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.addEventListener('pointerover',function(e){var p=e.target.closest&&e.target.closest('.panel');if(!p||(e.relatedTarget&&p.contains(e.relatedTarget)))return;p.style.setProperty('--glow','hsla('+Math.floor(Math.random()*360)+',90%,58%,.22)')});
document.addEventListener('pointermove',function(e){var p=e.target.closest&&e.target.closest('.panel');if(!p)return;var r=p.getBoundingClientRect();p.style.setProperty('--mx',(e.clientX-r.left)+'px');p.style.setProperty('--my',(e.clientY-r.top)+'px')});
var c=document.querySelector('.hero-d canvas');if(!c)return;
var x=c.getContext('2d'),W=0,H=0,t=0,run=true,dpr=Math.min(2,window.devicePixelRatio||1);
function size(){var r=c.getBoundingClientRect();W=r.width;H=r.height;c.width=W*dpr;c.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)}
function draw(){x.clearRect(0,0,W,H);var cols=['rgba(11,111,192,.6)','rgba(109,59,224,.5)','rgba(214,36,159,.4)'];
 for(var k=0;k<3;k++){x.beginPath();x.lineWidth=1.6;x.strokeStyle=cols[k];
  for(var i=0;i<=W;i+=3){var u=i/W,env=Math.sin(Math.PI*u),
   y=H*.62+Math.sin(u*(9+k*5)+t*(.9+k*.35))*H*.14*env+Math.sin(u*(23+k*7)-t*(1.3+k*.2))*H*.05*env;
   i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke()}
}
function loop(){if(run){t+=.016;draw()}requestAnimationFrame(loop)}
size();draw();addEventListener('resize',function(){size();draw()});
if(!red){if('IntersectionObserver' in window)new IntersectionObserver(function(en){run=en[0].isIntersecting}).observe(c);requestAnimationFrame(loop)}
})();
