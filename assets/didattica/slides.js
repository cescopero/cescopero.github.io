(function(){
var d=document.getElementById('deck');if(!d)return;
var base=d.dataset.base,n=+d.dataset.count,vs=(d.dataset.video||'').split(',').map(Number),vb=(d.dataset.vbox||'0,0,100,100').split(',').map(Number);
var stage=d.querySelector('.stage'),img=document.getElementById('sl'),vd=document.getElementById('vd'),cnt=document.getElementById('cnt');
var red=matchMedia('(prefers-reduced-motion: reduce)').matches,i=1;
var h=location.hash.match(/#(\d+)/);if(h)i=Math.min(n,Math.max(1,+h[1]));
function pre(k){if(k>=1&&k<=n){var x=new Image();x.src=base+'slide-'+k+'.webp'}}
function show(k){i=Math.min(n,Math.max(1,k));img.src=base+'slide-'+i+'.webp';img.alt='Slide '+i+' di '+n;cnt.textContent=i+' / '+n;history.replaceState(null,'','#'+i);
 if(vs.indexOf(i)>=0){vd.hidden=false;vd.style.left=vb[0]+'%';vd.style.top=vb[1]+'%';vd.style.width=vb[2]+'%';vd.style.height=vb[3]+'%';
  if(!vd.src||vd.src.indexOf('slide-'+i+'.mp4')<0)vd.src=base+'slide-'+i+'.mp4';
  if(!red){var p=vd.play();if(p&&p.catch)p.catch(function(){})}}
 else{vd.pause();vd.hidden=true}
 pre(i+1);pre(i-1)}
function next(){show(i+1)}function prev(){show(i-1)}
document.getElementById('prev').onclick=prev;document.getElementById('next').onclick=next;
stage.addEventListener('click',function(e){if(e.target.closest('video'))return;next()});
document.getElementById('fs').onclick=function(){if(document.fullscreenElement)document.exitFullscreen();else if(d.requestFullscreen)d.requestFullscreen()};
document.addEventListener('keydown',function(e){if(e.target.closest&&e.target.closest('input,select,textarea'))return;
 if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();next()}else if(e.key==='ArrowLeft'||e.key==='PageUp'){prev()}});
var sx=null;d.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
d.addEventListener('touchend',function(e){if(sx==null)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50){dx<0?next():prev()}sx=null});
show(i);
})();
