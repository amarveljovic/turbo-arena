// ---------- v21.8 rider choice: the chosen rider and the player swap looks (name, model, hands ...); everything else (grid slot, AI, physics state) stays ----------
const CER={on:false},PICK={on:false,a:0},SHOW={cam:null};
function riderSet(name){const j=racers.findIndex(r=>r.name===name);if(j<=0)return false;const a=racers[0],b=racers[j];
  for(const k of ['name','col','model','spec','arm','hamMesh','hands','flm','hw','mass']){const t=a[k];a[k]=b[k];b[k]=t}return true}
