/* Ricerca nel formulario: filtra le schede per titolo, testo e parole chiave. */
(function(){
'use strict';
var q=document.getElementById('fq'),x=document.getElementById('fx'),c=document.getElementById('fc'),none=document.getElementById('fnone');
if(!q)return;
var panels=[].slice.call(document.querySelectorAll('.fm')),chips=[].slice.call(document.querySelectorAll('.chips .chip'));
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’'`]/g,' ').replace(/\s+/g,' ')}
var idx=panels.map(function(p){return norm(p.textContent+' '+(p.getAttribute('data-kw')||''))});
var qs=0;
function run(){
  var t=norm(q.value).trim(),terms=t?t.split(' '):[],n=0;
  panels.forEach(function(p,i){
    var ok=terms.every(function(w){return idx[i].indexOf(w)>-1});
    p.hidden=!ok;if(ok)n++;
    if(chips[i])chips[i].hidden=!ok});
  if(none)none.hidden=n>0;
  c.textContent=t?(n===0?'Nessuna scheda trovata':n===1?'1 scheda trovata':n+' schede trovate'):'';
  x.hidden=!t;
}
q.addEventListener('input',run);
x.addEventListener('click',function(){q.value='';run();q.focus()});
q.addEventListener('keydown',function(e){if(e.key==='Escape'){q.value='';run()}});
document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==q&&!/input|textarea|select/i.test(document.activeElement.tagName)){e.preventDefault();q.focus()}});
x.hidden=true;run();
})();
