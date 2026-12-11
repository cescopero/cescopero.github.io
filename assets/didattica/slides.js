(function(){
var d=document.getElementById('deck');if(!d)return;
var base=d.dataset.base,n=+d.dataset.count,vs=(d.dataset.video||'').split(',').map(Number),vb=(d.dataset.vbox||'0,0,100,100').split(',').map(Number);
var st=(d.dataset.steps||'').split(',').map(Number);
var stage=d.querySelector('.stage'),img=document.getElementById('sl'),img2=document.getElementById('sl2'),vd=document.getElementById('vd'),cnt=document.getElementById('cnt');
var red=matchMedia('(prefers-reduced-motion: reduce)').matches;
var i=1,s=0,tk=0;
function steps(k){return st[k-1]||0}
function src(k,j){return base+'slide-'+k+(j<steps(k)?'-'+j:'')+'.webp'}
var h=location.hash.match(/#(\d+)/);if(h)i=Math.min(n,Math.max(1,+h[1]));
function label(){cnt.textContent=i+' / '+n+(steps(i)?' · '+s+'/'+steps(i):'');img.alt='Slide '+i+' di '+n}
function video(){
 if(vs.indexOf(i)>=0){vd.hidden=false;vd.style.left=vb[0]+'%';vd.style.top=vb[1]+'%';vd.style.width=vb[2]+'%';vd.style.height=vb[3]+'%';
  if(!vd.src||vd.src.indexOf('slide-'+i+'.mp4')<0)vd.src=base+'slide-'+i+'.mp4';
  if(!red){var p=vd.play();if(p&&p.catch)p.catch(function(){})}}
 else{vd.pause();vd.hidden=true}}
function pre(k,j){if(k>=1&&k<=n){var x=new Image();x.src=src(k,j)}}
function show(k,j,fade){var my=++tk;i=k;s=j;label();video();history.replaceState(null,'','#'+i);
 var u=src(k,j);
 if(!fade||red){img2.hidden=true;img.src=u}
 else{img2.onload=function(){if(my!==tk)return;img2.hidden=false;img2.style.opacity=0;void img2.offsetWidth;img2.style.opacity=1;
   setTimeout(function(){if(my!==tk)return;img.src=u;img2.hidden=true},470)};img2.src=u}
 if(s<steps(i))pre(i,s+1);else{pre(i+1,0)}}
function next(){if(s<steps(i))show(i,s+1,true);else if(i<n)show(i+1,0,false)}
function prev(){if(s>0)show(i,s-1,true);else if(i>1)show(i-1,steps(i-1),false)}
document.getElementById('prev').onclick=prev;document.getElementById('next').onclick=next;
stage.addEventListener('click',function(e){if(e.target.closest('video'))return;next()});
document.getElementById('fs').onclick=function(){if(document.fullscreenElement)document.exitFullscreen();else if(d.requestFullscreen)d.requestFullscreen()};
document.addEventListener('keydown',function(e){if(e.target.closest&&e.target.closest('input,select,textarea'))return;
 if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();next()}else if(e.key==='ArrowLeft'||e.key==='PageUp'){prev()}});
var sx=null;d.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
d.addEventListener('touchend',function(e){if(sx==null)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50){dx<0?next():prev()}sx=null});
show(i,0,false);
})();
