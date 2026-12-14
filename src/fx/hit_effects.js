function boom(p,c){for(let k=0;k<14;k++)emit(v3(p.x,p.y+.5,p.z),k%2?c:'#ffffff',v3((Math.random()-.5)*12,3+Math.random()*7,(Math.random()-.5)*12),.6,.9,9,true)}
function burst(p,c){for(let k=0;k<10;k++)emit(v3(p.x,p.y,p.z),k%2?c:'#ffffff',v3((Math.random()-.5)*9,2+Math.random()*5,(Math.random()-.5)*9),.45,.55,9,true)}
function shatter(p,c='#3a8bff'){for(let k=0;k<14;k++)emit(v3(p.x,p.y,p.z),k%3?c:'#e6f2ff',v3((Math.random()-.5)*10,2+Math.random()*6,(Math.random()-.5)*10),.7,.55,14,false)}
