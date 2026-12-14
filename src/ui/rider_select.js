// ---------- v21.8 rider choice (start screen) and podium ceremony (after the finish) ----------
// Choice: the picked rider takes the player's place (riderSet, racers/rider_choice.js); the camera circles him on the grid, drag to turn. Saved in SAVE.d.rider.
// Ceremony: three podium blocks stand on the track; for the whole render() the three best riders are shown on them (state saved and restored, the race physics goes on unchanged).
const RIDERS=['AyVe','Fenn','Orbi','Basalt','Queen Sirin','Nori','Vela','Kobalt','Knospa','Riff','Miso','Zapp'];
const BARS=[['Tempo','tempo',.95,.1],['Beschleunigung','antritt',.88,.24],['Gewicht','gewicht',.7,.85],['Handling','lenk',.92,.16],['Traktion','traktion',.85,.3],['Mini-Turbo','mini',.94,.14]];   // Erholung (erholung) stays hidden
// ----- choice -----
const PK={heads:{}};
function pkHeads(){if(Object.keys(PK.heads).length||!MM.url.length)return;racers.forEach((r,k)=>{if(MM.url[k])PK.heads[r.name]=MM.url[k]})}
function pkSel(name){if(name!==racers[0].name)riderSet(name);SAVE.d.rider=name;SAVE.save();const s=statsOf(name);
  $('pkName').textContent=name;$('pkTxt').textContent=s.txt;
  $('pkBars').innerHTML=BARS.map(([l,k,lo,sp])=>'<div><span>'+l+'</span><i><b style="width:'+Math.round(Math.max(.08,Math.min(1,(s[k]-lo)/sp))*100)+'%"></b></i></div>').join('');
  [...$('pkGrid').children].forEach(b=>b.classList.toggle('on',b.dataset.n===name))}
function pkOpen(){if(!BOOT.ready)return;pkHeads();PICK.on=true;PICK.a=Math.PI;
  if(!$('pkGrid').children.length)$('pkGrid').innerHTML=RIDERS.map(n=>'<button data-n="'+n+'" aria-label="'+n+'">'+(PK.heads[n]?'<img alt="" src="'+PK.heads[n]+'">':'')+'<span>'+n.replace('Queen ','')+'</span></button>').join('');
  $('pick').classList.add('on');pkSel(racers[0].name)}
function pkClose(){PICK.on=false;$('pick').classList.remove('on');MM.url=[];try{mkHeads()}catch(e){}$('sPick').textContent='Fahrer: '+racers[0].name}
$('sPick').addEventListener('click',e=>{e.stopPropagation();pkOpen()});$('pkOk').addEventListener('click',pkClose);
$('pkGrid').addEventListener('click',e=>{const b=e.target.closest('button');if(b)pkSel(b.dataset.n)});
{const p=$('pick');let x=null;p.addEventListener('pointerdown',e=>{if(!e.target.closest('.pkp')){x=e.clientX;PICK.dn=true}});addEventListener('pointerup',()=>{x=null;PICK.dn=false});
 p.addEventListener('pointermove',e=>{if(x!==null){PICK.a-=(e.clientX-x)*.012;x=e.clientX}})}
$('sPick').textContent='Fahrer: '+racers[0].name;
