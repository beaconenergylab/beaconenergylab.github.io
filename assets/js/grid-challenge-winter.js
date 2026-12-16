/* Original BEACON Mission 2 educational simulation. */
(()=>{

"use strict";
const root=document.querySelector(".winter-mission");if(!root)return;
const $=id=>root.querySelector("#"+id), fmt=n=>Math.round(n).toLocaleString('en-US'), clamp=(x,l,h)=>Math.min(h,Math.max(l,x)), sum=a=>a.reduce((s,v)=>s+v,0);
const BUDGET=1450000, EXTREME_BUDGET=1700000, FUEL=650;
const budgetFor=sc=>sc==="extreme"?EXTREME_BUDGET:BUDGET;
const units=[
 {id:'wind',name:'Wind turbine',icon:'≋',cost:120000,max:7,spec:'100 kW electric',kind:'electric'},
 {id:'solar',name:'Solar array',icon:'☀',cost:50000,max:6,spec:'65 kW electric',kind:'electric'},
 {id:'battery',name:'Battery hub',icon:'ϟ',cost:50000,max:8,spec:'200 kWh / 100 kW',kind:'electric'},
 {id:'hp',name:'Heat pump',icon:'♨',cost:40000,max:8,spec:'100 kW thermal',kind:'thermal'},
 {id:'thermal',name:'Thermal store',icon:'◉',cost:25000,max:8,spec:'300 kWhth / 150 kWth',kind:'thermal'},
 {id:'gen',name:'Emergency generator',icon:'⚡',cost:65000,max:3,spec:'100 kW electric · shared fuel',kind:'electric'}
];
const buildings=[
 {name:'Hospital',critical:true,essential:true,base:43,day:8,cap:45,loss:1.5,target:21,min:19,initial:21},
 {name:'Water treatment',critical:true,essential:true,base:22,day:7,cap:27,loss:.7,target:19,min:16,initial:19},
 {name:'Emergency shelter',critical:true,essential:true,base:13,day:4,cap:34,loss:.9,target:20,min:18,initial:20},
 {name:'Homes',critical:false,essential:true,base:49,day:23,cap:120,loss:3.1,target:20,min:18,initial:20},
 {name:'School',critical:false,essential:false,base:7,day:17,cap:39,loss:1.05,target:18,min:16,initial:19},
 {name:'Shops',critical:false,essential:false,base:9,day:16,cap:31,loss:.75,target:18,min:16,initial:19}
];
const START={wind:3,solar:1,battery:2,hp:3,thermal:1,gen:1};
let mode=gridMode();
// A direct visit before Mission 1 clears is allowed as Free Play, matching the mission hub.
if(mode==="campaign"&&!gridMissionComplete(1)){mode="free";$("modeNote").hidden=false;$("modeNote").textContent="Complete Mission 1 to unlock this mission in Campaign. You are exploring in Free Play.";}
saveGridMode(mode);$("missionMode").textContent=(mode==="free"?"Free play":"Campaign")+" · Mission 2 of 6";root.querySelectorAll("[data-winter-back]").forEach(a=>a.href=gridWithMode(a.href,mode));
let assisted=false;
function bestWinter(sc){try{const v=Number(localStorage.getItem("beacon-grid-best-2-"+sc));return Number.isFinite(v)&&v>0&&v<=budgetFor(sc)?v:0;}catch(e){return 0;}}
function recordWinter(){if(!result.success||assisted)return;try{const old=bestWinter(scenario);if(!old||result.cost<old)localStorage.setItem("beacon-grid-best-2-"+scenario,String(result.cost));localStorage.setItem("beacon-grid-completed-2","true");}catch(e){}}
let plan={...START}, scenario='winter', priority='battery', preheat=false, t=0, playing=false, interval, result;
function getWeather(t,scenario){
 const h=t%24, day=Math.floor(t/24), storm=t>=27&&t<49, severe=scenario==='extreme';
 const temp=(day===0?-16:day===1?-25:-31)+3.2*Math.cos((h-14)*Math.PI/12)-(severe?(day===0?2:3):0);
 const daylight=Math.max(0,Math.sin(Math.PI*(h-9)/6));
 const sun=daylight*(storm?.14:.42)*(severe?.86:1);
 const pattern=.68+.10*Math.cos((h+2)*Math.PI/12)+.065*Math.sin(.47*t);
 // Reduced effective wind output through icing/operational derating in the synthetic storm.
 const wind=clamp(pattern*(storm?(severe?.56:.60)*(t>=35&&t<41?(severe?.54:.57):1):day===2?(severe?.75:.78):1),0,.95);
 return {temp,sun,wind,storm,day,h,cop:clamp(2.65+.036*(temp+10),1.30,2.7),label:storm?'Snowstorm':day===2?'Deep cold':'Normal winter'};
}
function simulate(plan,scenario,priority,preheat){
 const cap={wind:plan.wind*100,solar:plan.solar*65,battery:plan.battery*200,bp:plan.battery*100,hp:plan.hp*100,thermal:plan.thermal*300,tp:plan.thermal*150,gen:plan.gen*100};
 const cost=units.reduce((v,u)=>v+plan[u.id]*u.cost,0);
 let batt=0,therm=0,fuel=plan.gen?FUEL:0,temps=buildings.map(b=>b.initial),rows=[],totalCritical=0,servedCritical=0,totalE=0,servedE=0,safe=0,totalSafe=0,minimum=Infinity,genTotal=0,spill=0,heatTotal=0;
 for(let i=0;i<72;i++){
  const w=getWeather(i,scenario),ren=cap.wind*w.wind+cap.solar*w.sun;
  let renewable=ren,bDis=0,g=0,hpUsed=0,tDis=0,chargeB=0,chargeT=0,totalHPInput=0;
  therm*=.994; // hourly thermal standing loss
  const electric=buildings.map((b,k)=>b.base+b.day*(k===3?(w.h>=6&&w.h<=8||w.h>=17&&w.h<=22?1:.25):(w.h>=8&&w.h<18?1:.12)));
  const losses=buildings.map((b,k)=>b.loss*(temps[k]-w.temp));
  const required=buildings.map((b,k)=>Math.max(0,losses[k]+b.cap*(b.target+(preheat&&i>=8&&i<27&&b.essential?2:0)-temps[k])));
  const delivered=buildings.map(()=>0), eServed=buildings.map(()=>0);
  function power(request){let a=Math.min(request,renewable);renewable-=a;let r=request-a;const b=Math.min(r,Math.max(0,cap.bp-bDis),batt*.95);batt-=b/.95;bDis+=b;r-=b;const f=Math.min(r,Math.max(0,cap.gen-g),fuel);fuel-=f;g+=f;return a+b+f;}
  function supplyHeat(k){
   const want=required[k], stored=Math.min(want,therm*.95,Math.max(0,cap.tp-tDis));therm-=stored/.95;tDis+=stored;
   const demand=Math.min(want-stored,Math.max(0,cap.hp-hpUsed)),input=power(demand/w.cop),produced=input*w.cop;
   hpUsed+=produced;totalHPInput+=input;delivered[k]=stored+produced;
  }
  // Essential electrical services are served before other electrical demand.
  for(let k=0;k<buildings.length;k++)if(buildings[k].critical)eServed[k]=power(electric[k]);
  for(let k=0;k<buildings.length;k++)if(!buildings[k].critical&&buildings[k].essential)eServed[k]=power(electric[k]);
  for(let k=0;k<buildings.length;k++)if(buildings[k].essential)supplyHeat(k);
  for(let k=0;k<buildings.length;k++)if(!buildings[k].essential){eServed[k]=power(electric[k]);supplyHeat(k);}
  function chargeBattery(){const c=Math.min(renewable,Math.max(0,cap.bp-bDis),(cap.battery-batt)/.95);batt+=c*.95;renewable-=c;chargeB+=c;}
  function chargeThermal(){const c=Math.min(renewable,Math.max(0,cap.hp-hpUsed)/w.cop,Math.max(0,cap.tp-tDis)/w.cop,(cap.thermal-therm)/(.95*w.cop));therm+=c*w.cop*.95;renewable-=c;chargeT+=c*w.cop;hpUsed+=c*w.cop;}
  if(priority==='battery'){chargeBattery();chargeThermal()}else{chargeThermal();chargeBattery()}
  batt=clamp(batt,0,cap.battery);therm=clamp(therm,0,cap.thermal);fuel=clamp(fuel,0,FUEL);
  temps=temps.map((v,k)=>v+(delivered[k]-losses[k])/buildings[k].cap);
  buildings.forEach((b,k)=>{totalE+=electric[k];servedE+=eServed[k];if(b.critical){totalCritical+=electric[k];servedCritical+=eServed[k]}if(b.essential){totalSafe++;if(temps[k]>=b.min-1e-7)safe++;minimum=Math.min(minimum,temps[k]-b.min)}});
  genTotal+=g;spill+=renewable;heatTotal+=sum(delivered);
  rows.push({i,...w,ren,gen:g,electric,eServed,heatDemand:required,delivered,temps:[...temps],batt,therm,fuel,hpInput:totalHPInput,heatOut:sum(delivered),powerDemand:sum(electric)+sum(required)/w.cop,chargeB,chargeT,unserved:sum(electric)-sum(eServed),essentialCold:buildings.some((b,k)=>b.essential&&temps[k]<b.min-1e-7)});
 }
 const critical=100*servedCritical/totalCritical,electric=100*servedE/totalE,heat=100*safe/totalSafe,success=critical>=100-1e-7&&electric>=95-1e-7&&safe===totalSafe&&cost<=budgetFor(scenario);
 return {cap,cost,budget:budgetFor(scenario),rows,critical,electric,heat,success,genTotal,spill,minimum,heatTotal};
}
const canvas=$('village'), ctx=canvas.getContext('2d'), hit=[];
// Rendering only: the village geometry and all modeled resource positions stay fixed.
// Cream walls and red/blue/ochre roofs match the original BEACON isometric language.
const theme={snow:'#edf4f4',ground:'#c0d2d4',road:'#718d9b',roadSide:'#bbcbd0',roof:['#a64f5c','#41698b','#b08356'],wall:['#f1eadd','#a6b9bc','#e6e3d4'],pine:['#244e50','#426d65','#dce9e7']};
let ambient=0;
function blendColor(a,b,weight){
 const rgb=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
 const ar=rgb(a),br=rgb(b);
 return '#'+ar.map((v,i)=>Math.round(v*(1-weight)+br[i]*weight).toString(16).padStart(2,'0')).join('');
}
// Night lighting affects physical materials, never the temperature labels, power-status windows, or network lines.
function nightTone(c){if(!ambient||typeof c!=='string'||!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c))return c;return blendColor(c.slice(0,7),'#28465e',ambient)+c.slice(7);}
function darkness(h){return h<6||h>=20?1:h<9?(9-h)/3:h<16?0:(h-16)/4;}

const P=(x,y,z=0)=>[590+(x-y)*18.6,176+(x+y)*9.15-z*18.6];
function polygon(points,fill,stroke=null,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=nightTone(fill);ctx.fill()}if(stroke){ctx.strokeStyle=nightTone(stroke);ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke()}}
function poly(points,fill,stroke,width){polygon(points.map(v=>P(...v)),fill,stroke,width)}
function path(points,color,width=1,dash=[]){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=nightTone(color);ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
function isoPath(points,color,width=1,dash=[]){path(points.map(v=>P(...v)),color,width,dash)}
function rect(x,y,w,d,z,color,stroke){poly([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],color,stroke)}
function cube(x,y,w,d,z,h,top,sx,sy,stroke='#66869b66'){poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],sx,stroke);poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],sy,stroke);rect(x,y,w,d,z+h,top,stroke)}
function ellipse(x,y,rx,ry,fill,stroke){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=nightTone(fill);ctx.fill();if(stroke){ctx.strokeStyle=nightTone(stroke);ctx.stroke()}}
function round(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=nightTone(fill);ctx.fill();if(stroke){ctx.strokeStyle=nightTone(stroke);ctx.stroke()}}
function seeded(n){return ((Math.sin(n*113.37+7.7)*43758.5453)%1+1)%1}
function label(x,y,z,name,detail,color='#f4f9fd'){
 const [a,b]=P(x,y,z);ctx.textAlign='center';ctx.lineJoin='round';ctx.font='800 13.2px "DejaVu Sans",sans-serif';ctx.strokeStyle='#193744';ctx.lineWidth=3.8;ctx.strokeText(name.toUpperCase(),a,b-1);ctx.fillStyle='#fff';ctx.fillText(name.toUpperCase(),a,b-1);
 if(detail){ctx.font='700 10px "DejaVu Sans",sans-serif';ctx.lineWidth=3.2;ctx.strokeText(detail,a,b+12);ctx.fillStyle=color;ctx.fillText(detail,a,b+12);}
}
function pine(x,y,s=1){const [a,b]=P(x,y,0);ellipse(a+2,b+2,10*s,4*s,'#4c697b33');path([[a,b],[a,b-7*s]],'#77695c',2.5*s);
 for(let i=0;i<3;i++){const yy=b-(6+i*7.4)*s,rr=(11-i*2.4)*s;polygon([[a,yy-17*s],[a-rr,yy+2*s],[a+rr,yy+2*s]],theme.pine[0]);polygon([[a,yy-17*s],[a+rr,yy+2*s],[a,yy+4*s]],theme.pine[1]);polygon([[a,yy-17*s],[a-rr*.64,yy-3*s],[a-rr*.15,yy+.1*s],[a+rr*.37,yy-5*s],[a+rr*.51,yy-6*s]],theme.pine[2]);}
}
function house(x,y,w,d,h,roof,k,flat=false,cross=false){
 const r=result.rows[t],b=buildings[k],powered=r.eServed[k]>=r.electric[k]-1e-6,hot=r.temps[k]>=b.min-1e-6,win=powered?(hot?'#ffd681':'#91d9fb'):'#344e62';rect(x+.15,y+.23,w+.48,d+.45,.01,'#70899b35');
 cube(x,y,w,d,0,h,...theme.wall,'#52687924');
 const z=h+.12,e=.13;
 if(!flat){
   let shade='#24343e22';
   poly([[x-e,y-e,z],[x+w+e,y-e,z],[x+w+e,y+d/2,z+.68],[x-e,y+d/2,z+.68]],roof,'#566a711a');
   poly([[x-e,y+d/2,z+.68],[x+w+e,y+d/2,z+.68],[x+w+e,y+d+e,z],[x-e,y+d+e,z]],roof,'#566a715c');
   poly([[x-e,y+d/2,z+.68],[x+w+e,y+d/2,z+.68],[x+w+e,y+d+e,z],[x-e,y+d+e,z]],shade);
   poly([[x+w+e,y-e,z],[x+w+e,y+d/2,z+.68],[x+w+e,y+d+e,z]],theme.wall[1]);
   // Snow hugs the ridge and eaves but exposes the distinctive colored roofing.
   poly([[x-e,y+d/2-.19,z+.59],[x+w+e,y+d/2-.19,z+.59],[x+w+e,y+d/2+.17,z+.60],[x-e,y+d/2+.17,z+.60]],theme.snow);
   poly([[x-e,y+d+e-.14,z+.08],[x+w+e,y+d+e-.14,z+.08],[x+w+e,y+d+e,z+.015],[x-e,y+d+e,z+.015]],theme.snow);

 }else{cube(x-.11,y-.11,w+.22,d+.22,h,.17,theme.snow,roof,roof);rect(x+.10,y+.10,w-.20,d-.20,h+.18,theme.snow);}
 const savedAmbient=ambient;ambient=0;
 for(let z0=.52;z0<h-.35;z0+=1.10){for(let j=.3;j<w-.29;j+=.76)poly([[x+j,y+d+.02,z0],[x+j+.40,y+d+.02,z0],[x+j+.40,y+d+.02,z0+.48],[x+j,y+d+.02,z0+.48]],win,'#546d79',.72);for(let j=.31;j<d-.29;j+=.76)poly([[x+w+.02,y+j,z0],[x+w+.02,y+j+.40,z0],[x+w+.02,y+j+.40,z0+.48],[x+w+.02,y+j,z0+.48]],win,'#546d79',.72);}
 ambient=savedAmbient;
 poly([[x+w*.48,y+d+.025,0],[x+w*.48+.40,y+d+.025,0],[x+w*.48+.40,y+d+.025,.9],[x+w*.48,y+d+.025,.9]],'#3e5864');
 if(cross){rect(x+w/2-.22,y+d/2-.72,.44,1.44,h+.20,'#be1239');rect(x+w/2-.72,y+d/2-.22,1.44,.44,h+.20,'#be1239')}
 if(!flat&&hot&&powered){cube(x+.38,y+.28,.25,.26,h+.28,.48,'#e8edef','#71868c','#97a5aa');const [cx,cy]=P(x+.5,y+.4,h+.89);for(let i=0;i<3;i++)ellipse(cx+4*i,cy-6*i,3+i*2,2+i*.9,'#f9fcff66')}
}
function turbine(x,y,size=1){const [a,b]=P(x,y,0),[c,d]=P(x,y,4.6*size);ellipse(a+3,b+3,14*size,5*size,'#7394a64d');polygon([[a-3*size,b],[a+3*size,b],[c+1.4*size,d],[c-1.4*size,d]],'#e4f0f6','#92aebd');ellipse(c,d,3.9*size,3.9*size,'#f8fcff','#7796a8');const angle=t*.19+x*.5;for(let j=0;j<3;j++){const q=angle+j*Math.PI*2/3;polygon([[c+Math.cos(q+.14)*4*size,d+Math.sin(q+.14)*4*size],[c+Math.cos(q+.075)*29*size,d+Math.sin(q+.075)*29*size],[c+Math.cos(q)*32*size,d+Math.sin(q)*32*size],[c+Math.cos(q-.12)*5*size,d+Math.sin(q-.12)*5*size]],'#f1f7fb','#a0b8c6',.6)}ellipse(c,d,2.8*size,2.8*size,'#be1239');}
function solar(x,y){cube(x+.16,y+.25,.15,.15,0,.45,'#a2b6c3','#7a95a5','#a3b6bf');poly([[x,y,.87],[x+1.35,y,.87],[x+1.35,y+.85,.35],[x,y+.85,.35]],'#315c86','#dae5ee');for(let j=1;j<4;j++)isoPath([[x+j*1.35/4,y,.87],[x+j*1.35/4,y+.85,.35]],'#88a8bf',.7);isoPath([[x,y+.42,.61],[x+1.35,y+.42,.61]],'#88a8bf',.7)}
function tank(x,y,active){const [a,b]=P(x,y,0),[c,d]=P(x,y,1.5),rx=13,ry=6;ctx.beginPath();ctx.moveTo(a-rx,b);ctx.lineTo(c-rx,d);ctx.ellipse(c,d,rx,ry,0,Math.PI,0);ctx.lineTo(a+rx,b);ctx.ellipse(a,b,rx,ry,0,0,Math.PI);ctx.closePath();const g=ctx.createLinearGradient(a-rx,0,a+rx,0);g.addColorStop(0,'#b3c6d1');g.addColorStop(.5,'#e7eff3');g.addColorStop(1,'#809da9');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#7d9dad';ctx.stroke();ellipse(c,d,rx,ry,'#f0f7fa','#7c9eaf');ellipse(c,d,7,3,active?'#f2bd61':'#97b1bc');}
function pad(x,y,w,d,id,name,n){rect(x,y,w,d,.025,theme.ground);isoPath([[x,y,.04],[x+w,y,.04],[x+w,y+d,.04],[x,y+d,.04],[x,y,.04]],'#f8ffff',1.4,[6,5]);const center=P(x+w/2,y+d/2,0);hit.push({id,x:center[0],y:center[1],rx:(w+d)*9.3,ry:(w+d)*4.575+12});if(!n){const [a,b]=P(x+w/2,y+d/2,.15);ellipse(a,b,13,8,'#143246b3','#6b94a5');ctx.fillStyle='#e6f4f7';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText('+',a,b+5)}}
function road(x,y,w,d){rect(x,y,w,d,.02,theme.roadSide,'#a1b4ba33');rect(x+.13,y+.13,Math.max(.1,w-.26),Math.max(.1,d-.26),.025,theme.road);const z=.045;if(w>d)isoPath([[x+.18,y+d/2,z],[x+w-.18,y+d/2,z]],'#eef4f4b5',.9,[7,6]);else isoPath([[x+w/2,y+.15,z],[x+w/2,y+d-.15,z]],'#eef4f4b5',.9,[7,6]);}
function drawWorld(){
 const r=result.rows[t],night=r.h<8||r.h>17,storm=r.storm, W=canvas.width,H=canvas.height;hit.length=0;ctx.clearRect(0,0,W,H);
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,night?'#233b54':storm?'#6d8b9e':'#90b4c6');sky.addColorStop(.62,night?'#3c647c':'#8db0bf');sky.addColorStop(1,night?'#21435d':'#426e86');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 
 // The mountain shape never changes as the sky darkens.
 const nightAmount=darkness(r.h), aurora=storm?0:Math.max(0,(nightAmount-.55)/.45);
 ambient=nightAmount*.38;
 const skyGrad=ctx.createLinearGradient(0,0,0,H);skyGrad.addColorStop(0,blendColor('#b9d4df','#203e59',nightAmount));skyGrad.addColorStop(.38,blendColor('#86aab9','#39647a',nightAmount));skyGrad.addColorStop(1,blendColor('#6e9aab','#173e5a',nightAmount));ctx.fillStyle=skyGrad;ctx.fillRect(0,0,W,H);
 if(aurora>0){
  ctx.save();ctx.globalAlpha=aurora;
  for(let j=0;j<3;j++){
   const g=ctx.createLinearGradient(0,8,0,150);g.addColorStop(0,'#62cba900');g.addColorStop(.25,'#6fdbbe2b');g.addColorStop(.55,'#83d4bd65');g.addColorStop(1,'#75c8bc00');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-30,30+j*13);ctx.bezierCurveTo(240,-10+j*12,500,120+j*9,810,18+j*12);ctx.bezierCurveTo(1000,-30+j*9,1120,55+j*9,1230,15+j*10);ctx.lineTo(1230,38+j*10);ctx.bezierCurveTo(1120,81+j*7,1000,2+j*10,810,44+j*9);ctx.bezierCurveTo(500,146+j*9,240,12+j*9,-30,53+j*13);ctx.closePath();ctx.fill();
  }
  for(let i=0;i<36;i++){const x=seeded(i+614)*W,y=seeded(i+333)*114;ellipse(x,y,1,1,'#d1e9eeaa')}
  ctx.restore();
 }
   // Connected alpine valley, with snowpack running from both mountain flanks into the village.
   const snowG=ctx.createLinearGradient(0,145,0,H);snowG.addColorStop(0,nightTone('#cfdee5'));snowG.addColorStop(.46,nightTone('#ecf3f3'));snowG.addColorStop(1,nightTone('#d8e6e9'));ctx.fillStyle=snowG;ctx.fillRect(0,155,W,H-155);
   const far=[[-60,179],[5,138],[86,74],[157,108],[202,49],[235,66],[276,27],[307,63],[357,113],[403,98],[459,148],[530,134],[572,161],[617,122],[670,97],[712,137],[786,71],[827,114],[875,48],[928,85],[985,36],[1040,83],[1092,55],[1143,118],[1220,170],[1260,218],[-60,218]];
   polygon(far,'#a6bdca');
   polygon([[0,145],[100,61],[187,141],[249,106],[310,34],[382,106],[456,151],[520,146],[584,185],[576,210],[0,294]],'#849eab');
   polygon([[0,145],[100,61],[126,118],[155,164],[204,202],[78,240],[0,268]],'#6c8b9c');
   polygon([[100,61],[187,141],[249,106],[310,34],[340,112],[393,175],[339,223],[204,202],[155,164],[126,118]],'#9db3bd');
   polygon([[100,61],[126,118],[143,140],[163,127],[187,141],[152,99],[132,101]],'#f3f7f7');
   polygon([[249,106],[310,34],[340,112],[325,103],[319,125],[298,99],[272,126]],'#f2f6f6');
   polygon([[0,234],[78,207],[154,164],[204,202],[254,180],[339,223],[393,175],[456,151],[520,146],[584,185],[572,219],[484,244],[414,272],[362,307],[251,348],[128,380],[0,412]],'#dce8ec');
   polygon([[0,260],[86,233],[160,203],[205,223],[270,217],[340,244],[395,207],[460,186],[518,175],[572,195],[560,229],[474,253],[417,283],[363,319],[245,360],[126,391],[0,421]],'#eaf1f2');
   polygon([[615,184],[685,134],[745,71],[793,102],[850,31],[920,104],[989,58],[1052,112],[1132,45],[1200,126],[1200,298],[1118,268],[1004,247],[918,230],[819,223],[742,213]],'#8da6b4');
   polygon([[850,31],[880,116],[929,154],[978,194],[935,230],[819,223],[787,151],[793,102]],'#6f90a0');
   polygon([[989,58],[1010,127],[1063,163],[1132,45],[1200,126],[1200,298],[1118,268],[1004,247],[978,194],[929,154]],'#7393a4');
   polygon([[745,71],[793,102],[782,135],[760,115],[720,130]],'#e9f2f4');
   polygon([[850,31],[920,104],[879,91],[864,117],[838,91],[812,118],[793,102]],'#f1f6f5');
   polygon([[989,58],[1052,112],[1027,103],[1010,126],[984,97],[961,119],[951,100]],'#eaf2f3');
   polygon([[1132,45],[1200,126],[1176,114],[1156,130],[1127,97],[1095,120],[1084,104]],'#f2f6f5');
   polygon([[615,184],[685,155],[745,121],[780,159],[835,184],[881,176],[925,203],[978,194],[1024,213],[1090,198],[1143,229],[1200,248],[1200,415],[1127,380],[1006,351],[927,315],[827,280],[742,247],[665,229],[614,221]],'#d9e6eb');
   polygon([[630,195],[689,174],[746,143],[782,175],[833,205],[880,194],[925,221],[978,216],[1024,235],[1091,220],[1143,252],[1200,268],[1200,411],[1125,371],[1000,343],[920,304],[824,273],[737,241],[665,225]],'#e7eff1');
   // Gentle topographic snowdrifts add a continuous foreground, not a floating tile.
   for(let i=0;i<42;i++){let x=seeded(i+769)*W,y=220+seeded(i+829)*(H-230);const s=12+seeded(i+102)*24;polygon([[x-s,y],[x-s*.35,y-s*.2],[x+s*.7,y-s*.23],[x+s,y],[x+s*.2,y+s*.12]],'#b6cbd339');}
   // Evergreen clusters rooted on the visible slopes, and a few close trees to reinforce depth.
   for(let i=0;i<36;i++){let left=i%2===0,x=left?12+seeded(i+12)*103:1100+seeded(i+15)*90,y=235+seeded(i+42)*290,s=5+(y/H)*9;ellipse(x,y+2,s*.8,3,'#688a9733');polygon([[x,y-s*3],[x-s,y],[x+s,y]],'#315e58');polygon([[x,y-s*3],[x-s*.64,y-s*.8],[x+s*.45,y-s*.8]],'#f2f6f5');}
 
 const land=[[1,0],[25,0],[29,3],[30,17],[27,25],[22,28],[5,28],[0,24],[0,5]];
  // The playable village sits on a broad cleared, continuous terraced shelf. No isolated slab or perimeter drop.
  const outer=land.map(([x,y])=>[x,y,0]);poly(outer,'#edf4f4');
  // Snowbanks only along the uphill boundaries; the foreground blends into the valley.
  poly([[0,0,0],[25,0,0],[29,3,0],[29.2,2.2,0],[25.2,-1.0,0],[.4,-1.3,0],[-1,2.2,0],[-1,12,0],[0,12,0]],'#c6d9e0');
  poly([[.4,-1.3,0],[25.2,-1.0,0],[29.2,2.2,0],[29.4,1.9,0],[25.4,-1.8,0],[.4,-2.0,0],[-1.8,2,0],[-1.8,12,0],[-1,12,0],[-1,2.2,0]],'#e2edf0');
  // Cleared access road exits through the forward hillside, visually connecting the settlement to the valley.
  poly([[13.1,26.8,.03],[14.8,26.8,.03],[19.0,53,.03],[17.3,53,.03]],'#9aabb2');
  isoPath([[13.95,26.8,.04],[18.15,53,.04]],'#eaf2f4',1,[7,6]);

 for(let i=0;i<130;i++){const x=1+seeded(i+400)*27,y=1+seeded(i+900)*25;if((x<2&&y>23)||(x>26&&y>22)||(x>26&&y<3))continue;const [a,b]=P(x,y,0);ellipse(a,b,2+seeded(i+3)*7,1+seeded(i+9)*2,i%9===0?'#829eaa40':'#ffffff46')}

 // Main streets & branch roads.
 road(1.4,10.6,27,1.6);road(13.1,2.1,1.7,24.8);road(2.4,19.15,25.1,1.45);road(7.1,11.8,1.15,8.1);road(23.6,11.8,1.2,7.5);
 // Center substation and electrical / thermal distribution.
 const worldAmbient=ambient;ambient=0;
 if($('electricOverlay').checked){const lines=[[[13.7,11.1,.06],[3,11.1,.06],[3,7,.06]],[[13.7,11.1,.06],[24,11.1,.06],[24,5,.06]],[[13.7,11.1,.06],[13.7,20,.06],[4,20,.06]],[[13.7,20,.06],[26.5,20,.06]],[[13.7,11.1,.06],[13.7,3,.06]],[[7.6,11.1,.06],[7.6,18,.06]],[[24,11.1,.06],[24,18,.06]]];lines.forEach(l=>{isoPath(l,'#137d83',4.6);isoPath(l,'#63d4c5',2,[8,4])})}
 if($('heatOverlay').checked){const lines=[[[18.7,11.8,.07],[14.5,11.8,.07],[14.5,20.5,.07],[5,20.5,.07]],[[14.5,20.5,.07],[26,20.5,.07]],[[18.7,11.8,.07],[24.6,11.8,.07],[24.6,18,.07]],[[8,20.5,.07],[8,16,.07]],[[14.5,16.3,.07],[19,16.3,.07]]];lines.forEach(l=>{isoPath(l,'#a57338',4);isoPath(l,'#ffd181',2,[5,4])})}
 ambient=worldAmbient;
 // Equipment plots.
 const pads=[{x:2,y:1.6,w:9.5,d:7.7,id:'wind',name:'Wind farm'},{x:17,y:1.6,w:10.3,d:7.2,id:'solar',name:'Solar arrays'},{x:2,y:12.5,w:4.6,d:4.8,id:'battery',name:'Battery hub'},{x:16,y:8.3,w:4.4,d:2,id:'hp',name:'Heat pumps'},{x:21.8,y:8.1,w:5.1,d:2.2,id:'thermal',name:'Thermal store'},{x:25,y:13,w:3.4,d:4.6,id:'gen',name:'Backup fuel'}];
 for(const a of pads)pad(a.x,a.y,a.w,a.d,a.id,a.name,plan[a.id]);
 let objects=[];const add=(x,y,fn)=>objects.push({depth:x+y,fn});
 for(let i=0;i<plan.wind;i++){const x=3.6+(i%4)*2.1,y=3+Math.floor(i/4)*4;add(x,y,()=>{rect(x-.42,y-.42,.84,.84,.04,"#a2b7be","#e5edf0");turbine(x,y,.92)})}
 for(let i=0;i<plan.solar;i++){const x=17.7+i%3*3.05,y=2.8+Math.floor(i/3)*3.1;add(x,y,()=>{for(let a=0;a<2;a++)for(let b=0;b<2;b++)solar(x+a*1.45,y+b*1.08)})}
 for(let i=0;i<plan.battery;i++){const x=2.25+i%2*2.1,y=12.85+Math.floor(i/2)*1.03;add(x,y,()=>{cube(x,y,1.75,.77,0,.83,'#e1eef3','#698b9f','#a0bec8');rect(x+.14,y+.14,1.44,.5,.85,'#16877d');const [a,b]=P(x+.6,y+.8,.4);ellipse(a,b,2.6,2.6,r.batt>1?'#78dfbd':'#597488')})}
 for(let i=0;i<plan.hp;i++){const x=16.3+i%4*1.03,y=8.47+Math.floor(i/4)*.9;add(x,y,()=>{cube(x,y,.88,.76,0,.68,'#eaf1f4','#77909b','#bccdd4');const [a,b]=P(x+.45,y+.38,.69);ellipse(a,b,5,3,'#476b7d');ellipse(a,b,2.4,1.3,'#b5cbd6')})}
 for(let i=0;i<plan.thermal;i++){const x=22.4+i%4*1.25,y=8.6+Math.floor(i/4)*1.08;add(x,y,()=>tank(x,y,r.therm>1))}
 for(let i=0;i<plan.gen;i++){const x=25.4,y=13.4+i*1.25;add(x,y,()=>{cube(x,y,2.25,.95,0,.9,'#e2be73','#90703d','#c09e66');cube(x+.22,y+.15,.24,.23,.9,.4,'#c8dde5','#7c9baa','#9fb7be')})}
 // A carefully laid out village: each building belongs to a real modeled load.
 add(13.7,11.25,()=>{cube(13.0,11.1,1.5,1.1,0,.9,'#c5e0e5','#527b8c','#86a9b3');for(let j=0;j<3;j++)cube(13.15+j*.42,11.33,.2,.2,.9,.42,'#edf5f5','#6a8796','#9fb9c4')});
 add(16.4,14.1,()=>house(16.2,13.35,4.4,3.3,2.6,'#c3d2d6',0,true,true));
 add(25.1,17.8,()=>{house(24.4,17,3.1,2.0,1.55,'#7f99a6',1,true);tank(27.6,18.7,r.eServed[1]>0)});
 add(15.8,22.6,()=>house(15.0,21.0,4.0,2.75,1.85,theme.roof[0],2));
 // Six individual pitched-roof houses, aligned to their streets.
 [[8.4,12.9],[10.65,12.9],[8.4,15.0],[10.65,15.0],[8.4,17.05],[10.65,17.05]].forEach(([x,y],i)=>add(x,y,()=>house(x,y,1.7,1.5,1.25,theme.roof[Math.floor(i/2)%3],3)));
 add(5.4,23,()=>house(3.9,21.3,4.1,2.8,1.75,theme.roof[1],4));
 add(23.2,23.2,()=>{house(21.4,21.5,2.2,2.1,1.65,theme.roof[2],5,true);house(24.1,21.5,2.0,2.1,1.65,theme.roof[1],5,true)});
 // Fir trees around and between plots, snow-covered and kept off roads.
 [[1.3,3],[1.2,8.4],[12,2],[12.3,6],[15.5,2],[16,6.9],[27.8,5],[28.5,10],[28.3,21],[26,24.7],[24,26.2],[20.2,25.8],[12,26],[10,25],[2.3,25],[1.4,20],[1.1,16.6],[6.2,18.2],[12.6,17.3],[20.9,17.6],[22.7,18.4],[19.8,23.9],[8.9,24.8],[9.3,22.5],[15.2,25.5],[28,12]].forEach(([x,y],i)=>add(x,y,()=>pine(x,y,.75+seeded(i+10)*.6)));
 objects.sort((a,b)=>a.depth-b.depth).forEach(a=>a.fn());
 if(storm){ctx.fillStyle='#7c9aaf0d';ctx.fillRect(0,0,W,H)}
 ambient=0;
 // Map labels remain legible above the scene.
 pads.forEach(a=>label(a.id==='gen'?28.6:a.x+a.w/2,a.id==='gen'?12.7:a.y+a.d/2, a.id==='wind'?6.0:a.id==='solar'?1.5:a.id==='thermal'?2.6:a.id==='hp'?1.8:1.8,a.name,plan[a.id]+' installed',a.id==='hp'||a.id==='thermal'?'#f4c67e':'#9ee0d8'));
 const tags=[[17.8,14.4,4.55,0],[25.9,18.4,2.2,1],[17,23.5,2.6,2],[10.2,15.6,2.9,3],[6.1,23.1,2.6,4],[24,23.7,2.74,5]];
 tags.forEach(([x,y,z,k])=>label(x,y,z,buildings[k].name,r.temps[k].toFixed(1)+'°C',r.temps[k]>=buildings[k].min?'#ffdc98':'#9bd8ff'));
 // Deterministic falling snow positions advance with the displayed hour.
 const flakes=storm?110:Math.round(17+nightAmount*7);for(let i=0;i<flakes;i++){const x=(seeded(i+500)*W+t*(storm?14:2))%W,y=(seeded(i+1000)*H+t*(storm?8:3))%H;ellipse(x,y,storm?1.5:1,storm?1.5:1,'#f6fcffb0');if(storm&&i%4===0)path([[x,y],[x+6,y+3]],'#f8ffff80',1)}
}
const chart=$('chart'), cx=chart.getContext('2d');
function drawChart(){const W=chart.width,H=chart.height,left=49,right=W-18,top=15,bottom=H-30,rows=result.rows;cx.clearRect(0,0,W,H);const vmax=Math.max(200,Math.ceil(Math.max(...rows.flatMap(r=>[r.ren,r.powerDemand,r.heatOut,r.gen]))/100)*100);const X=i=>left+(right-left)*i/71,Y=v=>bottom-(bottom-top)*v/vmax;cx.fillStyle='#6d9db52a';cx.fillRect(X(27),top,X(49)-X(27),bottom-top);cx.font='12px system-ui';cx.textAlign='right';for(let j=0;j<=4;j++){const v=vmax*j/4,y=Y(v);cx.strokeStyle='#385468';cx.beginPath();cx.moveTo(left,y);cx.lineTo(right,y);cx.stroke();cx.fillStyle='#b0c6d3';cx.fillText(Math.round(v),left-8,y+4)}
 const series=[['ren','#5fc4b8'],['powerDemand','#e7f0f4'],['heatOut','#f2b963'],['gen','#a8cce9']];for(let [key,color] of series){cx.beginPath();rows.forEach((r,i)=>i?cx.lineTo(X(i),Y(r[key])):cx.moveTo(X(i),Y(r[key])));cx.lineWidth=2.6;cx.strokeStyle=color;cx.stroke()}
 cx.beginPath();cx.moveTo(X(t),top);cx.lineTo(X(t),bottom);cx.strokeStyle='#ffffffa0';cx.lineWidth=1;cx.setLineDash([4,3]);cx.stroke();cx.setLineDash([]);for(let [key,color] of series){cx.beginPath();cx.arc(X(t),Y(rows[t][key]),4,0,Math.PI*2);cx.fillStyle=color;cx.fill()};cx.fillStyle='#b0c6d3';cx.textAlign='center';for(let i of [0,12,24,36,48,60,71])cx.fillText(i===0?'Day 1':i===24?'Day 2':i===48?'Day 3':i===71?'End':'12:00',X(i),H-10)}
function setMetric(id,value,passed){const node=$(id);node.textContent=value;node.className=passed?'good':'bad'}
function percent(v){return v>=100-1e-7?'100%':v.toFixed(1)+'%'}
function render(){
 const r=result.rows[t],c=result.cap;
 setMetric('critical',percent(result.critical),result.critical>=100-1e-7);
 setMetric('electric',percent(result.electric),result.electric>=95-1e-7);
 setMetric('heat',percent(result.heat),result.heat>=100-1e-7);
 setMetric('cost','$'+fmt(result.cost),result.cost<=result.budget);
 $('budgetLabel').textContent='Capital cost / $'+(result.budget/1000000).toFixed(2)+'M';
 $('budgetLeft').textContent=result.cost<=result.budget?'$'+fmt(result.budget-result.cost)+' remaining':'$'+fmt(result.cost-result.budget)+' over budget';
 $('clock').textContent='DAY '+(r.day+1)+' · '+String(r.h).padStart(2,'0')+':00';$('weatherName').textContent=r.label;
 $('outside').textContent=Math.round(r.temp)+'°C';$('forecast').innerHTML='Wind '+Math.round(r.wind*100)+'% capacity<br>Heat pump COP '+r.cop.toFixed(2);
 $('time').value=t;$('hour').textContent=(t+1)+' of 72 h';$('play').textContent=playing?'Ⅱ Pause simulation':'▶ Play simulation';
 $('batteryNow').textContent=fmt(r.batt)+' / '+fmt(c.battery)+' kWh';$('thermalNow').textContent=fmt(r.therm)+' / '+fmt(c.thermal);$('fuelNow').textContent=fmt(r.fuel)+' kWh';
 $('thermalNow').title='Stored heat, kWh thermal';$('fuelNow').title='Remaining electrical-output-equivalent fuel reserve';
 $('buildingList').innerHTML=buildings.map((b,k)=>{let p=clamp(r.eServed[k]/r.electric[k]*100,0,100),warm=r.temps[k]>=b.min-1e-7;return '<div class="building"><div><div class="label"><b>'+b.name+'</b>'+(b.critical?'<span class="critical">CRITICAL</span>':b.essential?'<span class="critical">ESSENTIAL HEAT</span>':'')+'</div><small>'+Math.round(p)+'% electric · heat '+fmt(r.delivered[k])+' kWth · safe ≥ '+b.min+'°C</small></div><div class="temp '+(warm?'good':'bad')+'">'+r.temps[k].toFixed(1)+'°C</div><div class="bar"><i style="width:'+p+'%;background:'+(p>=99.999?'#5fc4b8':'#ff9aab')+'"></i></div></div>'}).join('');
 const criticalLost=buildings.some((b,k)=>b.critical&&r.eServed[k]<r.electric[k]-1e-6);const notice=$('notice');
 if(criticalLost){notice.dataset.state='bad';notice.textContent='Critical electricity shortage at this hour. Add firm supply or more stored electricity.';}
 else if(r.essentialCold){notice.dataset.state='bad';notice.textContent='At least one essential building is below its safe temperature. Increase available heating or prepare more stored heat.';}
 else if(r.unserved>1e-6){notice.dataset.state='warn';notice.textContent='Critical services and essential heat are safe at this hour, but some electrical loads are not fully served.';}
 else{notice.dataset.state='good';notice.textContent='All electricity and essential temperature targets are met at this hour.'+(r.gen>1?' Emergency fuel is being used.':'')}
 units.forEach(u=>{$('n-'+u.id).textContent=plan[u.id];$('minus-'+u.id).disabled=plan[u.id]===0;$('plus-'+u.id).disabled=plan[u.id]>=u.max;});
 const report=$('report');report.dataset.state=result.success?'good':'bad';$('reportTitle').textContent=result.success?'Mission objectives achieved!':'Winter resilience not yet secured.';
 const failures=[];if(result.critical<100-1e-7)failures.push('critical electricity');if(result.electric<95-1e-7)failures.push('overall electricity');if(result.heat<100-1e-7)failures.push('safe essential heat');if(result.cost>result.budget)failures.push('capital budget');
 $('reportCopy').textContent=result.success?'This design meets all four objectives across the full 72-hour forecast. Play the simulation to see how it survives.':'Objectives still to meet: '+failures.join(', ')+'. Adjust equipment or operating strategy and inspect the storm period.';
 let a=[];if(result.success){a.push('Winter Survivor');if(result.genTotal<1e-6)a.push('Zero Emergency Fuel');if(plan.thermal>0&&result.rows.some(r=>r.chargeT>1))a.push('Thermal Mastermind')}
 $('achievements').textContent=(a.length?'Achievements: '+a.join(' · ')+' | ':'')+'Emergency energy used: '+fmt(result.genTotal)+' kWh · Curtailed renewable energy: '+fmt(result.spill)+' kWh';
 const best=bestWinter(scenario); $("personalBest").textContent="Personal best · this scenario: "+(best?"$"+fmt(best):"Not yet"); $("practiceNote").hidden=!assisted; const both=!!(bestWinter("winter")&&bestWinter("extreme"));$("nextMission").textContent=(both?"Both Arctic scenarios completed! ":gridMissionComplete(2)?"Mission 2 completed! ":"")+"Mission 03: Beyond the Shore is in development.";
 drawWorld();drawChart();
}
function recompute(){result=simulate(plan,scenario,priority,preheat);recordWinter();render()}
function stop(){playing=false;clearInterval(interval);$('play').textContent='▶ Play simulation'}
function change(id,delta){const u=units.find(a=>a.id===id);const n=clamp(plan[id]+delta,0,u.max);if(n===plan[id])return;stop();assisted=false;plan[id]=n;recompute()}
$('resources').innerHTML=units.map(u=>'<div class="resource '+(u.kind==='thermal'?'thermal':'')+'"><div class="resource-title"><span class="glyph" aria-hidden="true">'+u.icon+'</span>'+u.name+'</div><p class="spec">'+u.spec+'</p><p class="resource-cost">$'+fmt(u.cost)+' / unit</p><div class="stepper"><button id="minus-'+u.id+'" aria-label="Remove '+u.name+'">−</button><strong id="n-'+u.id+'">0</strong><button id="plus-'+u.id+'" aria-label="Add '+u.name+'">+</button></div></div>').join('');
units.forEach(u=>{$('plus-'+u.id).addEventListener('click',()=>change(u.id,1));$('minus-'+u.id).addEventListener('click',()=>change(u.id,-1))});
function syncOptions(){root.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.case===scenario));root.querySelectorAll('[data-priority]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.priority===priority));$('preheat').checked=preheat;$('scenarioNote').textContent=scenario==='winter'?'72 hours · wind lull & cooling temperatures':'72 hours · colder weather, more construction funding'}
root.querySelectorAll('[data-case]').forEach(b=>b.addEventListener('click',()=>{stop();scenario=b.dataset.case;t=0;syncOptions();recompute()}));
root.querySelectorAll('[data-priority]').forEach(b=>b.addEventListener('click',()=>{if(priority!==b.dataset.priority)assisted=false;priority=b.dataset.priority;syncOptions();recompute()}));
$('preheat').addEventListener('change',e=>{if(preheat!==e.target.checked)assisted=false;preheat=e.target.checked;recompute()});
$('electricOverlay').addEventListener('change',drawWorld);$('heatOverlay').addEventListener('change',drawWorld);
$('time').addEventListener('input',e=>{stop();t=Number(e.target.value);render()});
$('play').addEventListener('click',()=>{if(playing){stop();return}if(t===71)t=0;playing=true;render();interval=setInterval(()=>{if(t>=71){stop();render();return}t++;render()},330)});
$('reset').addEventListener('click',()=>{stop();assisted=false;plan={...START};priority='battery';preheat=false;t=0;syncOptions();recompute()});
function plotAt(e){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;return hit.find(a=>Math.abs(x-a.x)/a.rx+Math.abs(y-a.y)/a.ry<=1.1)}
canvas.addEventListener('pointermove',e=>{canvas.style.cursor=plotAt(e)?'pointer':'default'});canvas.addEventListener('click',e=>{const a=plotAt(e);if(a)change(a.id,1)});
$('hint').addEventListener('click',()=>{const r=result,first=r.rows.find(a=>a.essentialCold||a.unserved>1e-6);if(r.cost>r.budget){$('reportCopy').textContent='Try replacing some generation with storage, or reducing excess capacity to get under budget.';return}if(r.success){$('reportCopy').textContent='Try reducing the cost or emergency fuel consumption while keeping every objective satisfied.';return}if(first){stop();t=first.i;render()}$('reportCopy').textContent=r.heat<100-1e-7?'Inspect the highlighted shortage. A heat pump needs enough electricity to work, while thermal storage can bridge the coldest hours. Try a different storage priority or preheating.':'Inspect the highlighted shortage. More renewable generation, a charged battery or limited backup fuel can keep critical services powered.'});
const examples={
 winter:{plan:{wind:7,solar:0,battery:3,hp:5,thermal:8,gen:0},priority:'battery',preheat:true},
 extreme:{plan:{wind:7,solar:1,battery:6,hp:5,thermal:8,gen:1},priority:'battery',preheat:true}
};
$('example').addEventListener('click',()=>{const ex=examples[scenario];stop();assisted=true;plan={...ex.plan};priority=ex.priority;preheat=ex.preheat;t=0;syncOptions();recompute();$('reportCopy').textContent=result.success?'Example plan loaded. It meets all mission objectives. Modify the configuration or strategy to try your own solution.':'Example configuration loaded. Try refining it to meet the remaining targets.'});
syncOptions();recompute();

})();
