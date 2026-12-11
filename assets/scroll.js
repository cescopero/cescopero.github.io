(function(){
var imgs=[].slice.call(document.querySelectorAll('.wp-block-image img,.gallery img,.piece img,.about-photo img,.gs'));
if(!imgs.length||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
imgs.forEach(function(i){i.classList.add('gs')});
var tick=false;
function u(){tick=false;var H=innerHeight;
imgs.forEach(function(i){var r=i.getBoundingClientRect();
if(r.bottom<0||r.top>H)return;
var c=(r.top+r.bottom)/2/H;            /* 0 alto, 1 basso */
var d=Math.abs(c-.5)*2;                 /* 0 centro, 1 bordo */
var g=Math.min(1,Math.max(0,(d-.15)/.6));
i.style.setProperty('--g',g.toFixed(3))})}
function q(){if(!tick){tick=true;requestAnimationFrame(u)}}
addEventListener('scroll',q,{passive:true});addEventListener('resize',q);u();
})();
