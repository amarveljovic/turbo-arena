// ---------- garage: rider, vehicle, wheels and track are chosen on tabs before the race ----------
// Every tab is one entry of TABS: what there is to choose, what is chosen now, what a tap does. The middle of the screen shows the real
// rider on the grid (camera: ui/podium.js, PICK), the bars show the values of the whole set (statsOf, config/fahrwerte.js).
const RIDERS=['AyVe','Fenn','Orbi','Basalt','Queen Sirin','Nori','Vela','Kobalt','Knospa','Riff','Miso','Zapp'];
const BARS=[['Tempo','tempo',.95,.1],['Beschleunigung','antritt',.88,.24],['Gewicht','gewicht',.7,.85],['Handling','lenk',.92,.16],['Traktion','traktion',.85,.3],['Mini-Turbo','mini',.94,.14]];   // name, value, empty at, range (Erholung stays hidden)
const GARAGE={tab:'fahrer',heads:{},bars:{}};
const TABS={
  fahrer:{label:'Fahrer',cols:4,
    list:()=>RIDERS.map(n=>({id:n,name:n.replace('Queen ',''),img:GARAGE.heads[n]})),
    now:()=>racers[0].name,
    pick(name){if(name!==racers[0].name)riderSet(name);SAVE.d.rider=name;SAVE.save()},
    head:()=>[racers[0].name,statsOf(racers[0].name).txt]},
  strecke:{label:'Strecke',cols:2,wide:true,
    list:()=>STRECKEN.map(s=>({id:s.id,html:trackCard(s)})),
    now:()=>TRACK.id,
    pick:travelTo,
    head:()=>['','']}};
const trackCard=s=>{const b=SAVE.d.best[s.id];return '<span class="gPic" style="background-image:url('+fileUrl('tex/strecken/'+s.id+'.webp')+')"></span><strong>'+s.name+'</strong><em>'+s.txt+'</em><span class="gFacts"><b>'+s.km+'</b><b>'+s.runden+' Runden</b><b class="gStars">'+'✦'.repeat(s.stufe)+'<i>'+'✦'.repeat(3-s.stufe)+'</i></b>'+(b?'<b>Rekord '+fmt(b)+'</b>':'')+'</span>'};

function garageShow(tab){const T0=TABS[tab];GARAGE.tab=tab;const now=T0.now(),[title,text]=T0.head(),p=$('pick');p.classList.toggle('wide',!!T0.wide);
  $('gTabs').innerHTML=Object.entries(TABS).map(([id,t])=>'<button data-tab="'+id+'" class="'+(id===tab?'on':'')+'"><i class="gi gi-'+id+'"></i>'+t.label+'</button>').join('');
  const g=$('pkGrid');g.style.setProperty('--cols',T0.cols);
  g.innerHTML=T0.list().map(e=>'<button data-id="'+e.id+'" class="'+(e.id===now?'on':'')+'" aria-label="'+(e.name||e.id)+'">'+(e.html||(e.img?'<img alt="" src="'+e.img+'">':'')+'<span>'+e.name+'</span>')+'</button>').join('');
  $('pkName').textContent=title;$('pkTxt').textContent=text;garageBars()}
// the six values of rider x vehicle x wheels; a short green or red tail shows what the last tap changed
function garageBars(){const s=statsOf(racers[0]);
  $('pkBars').innerHTML=BARS.map(([label,key,lo,range])=>{const v=Math.max(.06,Math.min(1,(s[key]-lo)/range))*100,old=GARAGE.bars[key]??v,d=v-old;GARAGE.bars[key]=v;
    return '<div><span>'+label+'</span><i><b style="width:'+Math.min(v,old).toFixed(1)+'%"></b>'+(Math.abs(d)>1?'<u class="'+(d>0?'up':'down')+'" style="width:'+Math.abs(d).toFixed(1)+'%"></u>':'')+'</i></div>'}).join('')}
function garagePick(tab,id){TABS[tab].pick(id);if(tab!=='strecke'){sfx('tick');garageShow(tab)}}
function garageOpen(tab=GARAGE.tab){if(!BOOT.ready)return;
  if(!Object.keys(GARAGE.heads).length&&MM.url.length)racers.forEach((r,k)=>{if(MM.url[k])GARAGE.heads[r.name]=MM.url[k]});
  PICK.on=true;PICK.a=Math.PI;$('pick').classList.add('on');garageShow(tab)}
function garageClose(){PICK.on=false;$('pick').classList.remove('on');MM.url=[];safely('heads',mkHeads);menuLabels()}
function menuLabels(){$('sPick').textContent='Fahrer: '+racers[0].name;$('sTrack').textContent='Strecke: '+TRACK.name;const l=$('trackLine');if(l)l.textContent=TRACK.name+' · '+LAPS+' Runden'}

// ---------- another track is another game file: remember the choice, show the travel picture, load the page again ----------
function travelTo(id){const s=STRECKEN.find(q=>q.id===id);if(!s||id===TRACK.id)return;
  try{localStorage.setItem('ta_track',id);sessionStorage.setItem('ta_travel',id)}catch(e){}
  travelShow(s);setTimeout(()=>location.reload(),420)}
function travelShow(s){const e=$('travel');e.style.backgroundImage='url('+fileUrl('tex/strecken/'+s.id+'.webp')+')';$('travelName').textContent=s.name;e.classList.add('on')}
// called once when everything is loaded: after a journey the menu opens where it was left
function menuReady(){menuLabels();let t=null;try{t=sessionStorage.getItem('ta_travel');sessionStorage.removeItem('ta_travel')}catch(e){}
  $('travel').classList.remove('on');if(t)garageOpen('strecke')}

$('sPick').addEventListener('click',e=>{e.stopPropagation();garageOpen('fahrer')});$('sTrack').addEventListener('click',e=>{e.stopPropagation();garageOpen('strecke')});$('pkOk').addEventListener('click',garageClose);
$('gTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)garageShow(b.dataset.tab)});
$('pkGrid').addEventListener('click',e=>{const b=e.target.closest('button');if(b)garagePick(GARAGE.tab,b.dataset.id)});
// drag beside the panels to turn the vehicle
{const p=$('pick');let x=null;p.addEventListener('pointerdown',e=>{if(!e.target.closest('.gBox')){x=e.clientX;PICK.dn=true}});addEventListener('pointerup',()=>{x=null;PICK.dn=false});
 p.addEventListener('pointermove',e=>{if(x!==null){PICK.a-=(e.clientX-x)*.012;x=e.clientX}})}
menuLabels();
