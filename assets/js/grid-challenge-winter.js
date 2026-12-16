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
const P=(x,y,z=0)=>[590+(x-y)*18.6,91+(x+y)*9.15-z*18.6];
function polygon(points,fill,stroke=null,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke()}}
function poly(points,fill,stroke,width){polygon(points.map(v=>P(...v)),fill,stroke,width)}
function path(points,color,width=1,dash=[]){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
function isoPath(points,color,width=1,dash=[]){path(points.map(v=>P(...v)),color,width,dash)}
function rect(x,y,w,d,z,color,stroke){poly([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],color,stroke)}
function cube(x,y,w,d,z,h,top,sx,sy,stroke='#66869b66'){poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],sx,stroke);poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],sy,stroke);rect(x,y,w,d,z+h,top,stroke)}
function ellipse(x,y,rx,ry,fill,stroke){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function round(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function seeded(n){return ((Math.sin(n*113.37+7.7)*43758.5453)%1+1)%1}
function label(x,y,z,name,detail,color='#f4f9fd'){const [a,b]=P(x,y,z);ctx.font='700 12px system-ui';const w=Math.max(ctx.measureText(name).width,detail?(ctx.font='600 10px system-ui',ctx.measureText(detail).width):0)+18,h=detail?34:21;round(a-w/2,b-h/2,w,h,5,'#0d293eea','#adc8d86a');ctx.textAlign='center';ctx.font='700 12px system-ui';ctx.fillStyle='#fff';ctx.fillText(name,a,b+(detail?-3:4));if(detail){ctx.font='600 10px system-ui';ctx.fillStyle=color;ctx.fillText(detail,a,b+10)}}
function pine(x,y,s=1){const [a,b]=P(x,y,0);ellipse(a+1,b+1,8*s,3*s,'#91b0bc66');path([[a,b],[a,b-6*s]],'#6f6a5a',2*s);for(let i=0;i<3;i++){const yy=b-(5+i*7)*s,rr=(9-i*2)*s;polygon([[a,yy-15*s],[a-rr,yy+2*s],[a+rr,yy+2*s]],i===2?'#54798a':'#426b79');polygon([[a,yy-15*s],[a-rr*.8,yy-1*s],[a-rr*.2,yy+2*s],[a+rr*.35,yy-2*s]],'#e4f3f7');}}
function house(x,y,w,d,h,roof,k,flat=false,cross=false){const r=result.rows[t],b=buildings[k],powered=r.eServed[k]>=r.electric[k]-1e-6,hot=r.temps[k]>=b.min-1e-6,win=powered?(hot?'#ffe2a0':'#91d9fb'):'#344e62';rect(x+.12,y+.14,w+.45,d+.45,.01,'#8aa6b34d');
 cube(x,y,w,d,0,h,'#e6eef0','#9eb6c4','#d0dfe4');
 const z=h+.08,e=.15;
 if(!flat){poly([[x-e,y-e,z],[x+w+e,y-e,z],[x+w+e,y+d/2,z+.75],[x-e,y+d/2,z+.75]],roof,'#738b9a66');poly([[x-e,y+d/2,z+.75],[x+w+e,y+d/2,z+.75],[x+w+e,y+d+e,z],[x-e,y+d+e,z]],'#edf6f8','#7d9cae');poly([[x+w+e,y-e,z],[x+w+e,y+d/2,z+.75],[x+w+e,y+d+e,z]],'#b8ccd5');poly([[x-e,y-e,z+.02],[x+w+e,y-e,z+.02],[x+w+e,y-e+.15,z+.08],[x-e,y-e+.15,z+.08]],'#eaf8fc');}
 else{cube(x-.12,y-.12,w+.24,d+.24,h,.17,'#e8f5f8',roof,roof);rect(x+.15,y+.15,w-.3,d-.3,h+.18,'#d6e5eb');}
 for(let z0=.57;z0<h-.35;z0+=1.15){for(let j=.32;j<w-.3;j+=.8)poly([[x+j,y+d+.02,z0],[x+j+.43,y+d+.02,z0],[x+j+.43,y+d+.02,z0+.42],[x+j,y+d+.02,z0+.42]],win,'#708a9b',.65);for(let j=.32;j<d-.3;j+=.8)poly([[x+w+.02,y+j,z0],[x+w+.02,y+j+.43,z0],[x+w+.02,y+j+.43,z0+.42],[x+w+.02,y+j,z0+.42]],win,'#708a9b',.65);}
 poly([[x+w*.48,y+d+.025,0],[x+w*.48+.42,y+d+.025,0],[x+w*.48+.42,y+d+.025,.9],[x+w*.48,y+d+.025,.9]],'#426477');
 if(cross){rect(x+w/2-.18,y+d/2-.7,.36,1.4,h+.20,'#bc425b');rect(x+w/2-.7,y+d/2-.18,1.4,.36,h+.20,'#bc425b')}
 if(hot&&powered&&k!==1){cube(x+.25,y+.3,.28,.28,h+.36,.5,'#f0f5f8','#657e92','#91a6b1');const [cx,cy]=P(x+.39,y+.44,h+1);for(let i=0;i<3;i++)ellipse(cx+3*i,cy-5*i,3+i*1.5,2.2+i*.9,'#f9fcff44')}
}
function turbine(x,y,size=1){const [a,b]=P(x,y,0),[c,d]=P(x,y,4.6*size);ellipse(a+3,b+3,14*size,5*size,'#7394a64d');polygon([[a-3*size,b],[a+3*size,b],[c+1.4*size,d],[c-1.4*size,d]],'#e4f0f6','#92aebd');ellipse(c,d,3.9*size,3.9*size,'#f8fcff','#7796a8');const angle=t*.19+x*.5;for(let j=0;j<3;j++){const q=angle+j*Math.PI*2/3;polygon([[c+Math.cos(q+.14)*4*size,d+Math.sin(q+.14)*4*size],[c+Math.cos(q+.075)*29*size,d+Math.sin(q+.075)*29*size],[c+Math.cos(q)*32*size,d+Math.sin(q)*32*size],[c+Math.cos(q-.12)*5*size,d+Math.sin(q-.12)*5*size]],'#f1f7fb','#a0b8c6',.6)}}
function solar(x,y){cube(x+.16,y+.25,.15,.15,0,.45,'#a2b6c3','#7a95a5','#a3b6bf');poly([[x,y,.87],[x+1.35,y,.87],[x+1.35,y+.85,.35],[x,y+.85,.35]],'#315c86','#dae5ee');for(let j=1;j<4;j++)isoPath([[x+j*1.35/4,y,.87],[x+j*1.35/4,y+.85,.35]],'#88a8bf',.7);isoPath([[x,y+.42,.61],[x+1.35,y+.42,.61]],'#88a8bf',.7)}
function tank(x,y,active){const [a,b]=P(x,y,0),[c,d]=P(x,y,1.5),rx=13,ry=6;ctx.beginPath();ctx.moveTo(a-rx,b);ctx.lineTo(c-rx,d);ctx.ellipse(c,d,rx,ry,0,Math.PI,0);ctx.lineTo(a+rx,b);ctx.ellipse(a,b,rx,ry,0,0,Math.PI);ctx.closePath();const g=ctx.createLinearGradient(a-rx,0,a+rx,0);g.addColorStop(0,'#b3c6d1');g.addColorStop(.5,'#e7eff3');g.addColorStop(1,'#809da9');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#7d9dad';ctx.stroke();ellipse(c,d,rx,ry,'#f0f7fa','#7c9eaf');ellipse(c,d,7,3,active?'#f2bd61':'#97b1bc');}
function pad(x,y,w,d,id,name,n){rect(x,y,w,d,.015,'#b3c8d466', '#7e9baa');const center=P(x+w/2,y+d/2,0);hit.push({id,x:center[0],y:center[1],rx:(w+d)*9.3,ry:(w+d)*4.575+12});if(!n){const [a,b]=P(x+w/2,y+d/2,.15);ellipse(a,b,13,8,'#143246b3','#6b94a5');ctx.fillStyle='#e6f4f7';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText('+',a,b+5)}}
function road(x,y,w,d){rect(x,y,w,d,.02,'#a7becb','#96adb9');rect(x+.15,y+.15,Math.max(.1,w-.3),Math.max(.1,d-.3),.025,'#8ba5b5')}
function drawWorld(){
 const r=result.rows[t],night=r.h<8||r.h>17,storm=r.storm, W=canvas.width,H=canvas.height;hit.length=0;ctx.clearRect(0,0,W,H);
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,night?'#233b54':storm?'#6d8b9e':'#90b4c6');sky.addColorStop(.62,night?'#3c647c':'#8db0bf');sky.addColorStop(1,night?'#21435d':'#426e86');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // Layered backdrop: broad snow-covered ridgelines and icy coastal water.
 for(let k=0;k<3;k++){const base=175+k*31,peaks=[];for(let i=0;i<12;i++){const x=i*125-60,peak=base-(65+seeded(i+21*k)*103)*(1-k*.16);peaks.push([x,base],[x+65,peak]);}peaks.push([W+60,base],[W+60,245+k*15],[-60,245+k*15]);polygon(peaks,k===0?'#7195aa':k===1?'#668ba0':'#739aab');for(let i=0;i<12;i++){const x=i*125-60,peak=base-(65+seeded(i+21*k)*103)*(1-k*.16);polygon([[x+65,peak],[x+27,peak+(base-peak)*.57],[x+57,peak+(base-peak)*.44],[x+72,peak+(base-peak)*.58],[x+97,peak+(base-peak)*.47]],k===0?'#c6dde6':k===1?'#b5ceda':'#c8e0e6');}}
 const water=ctx.createLinearGradient(0,218,0,H);water.addColorStop(0,night?'#315d75':'#538a9f');water.addColorStop(1,night?'#183c55':'#34627c');ctx.fillStyle=water;ctx.fillRect(0,218,W,H-218);
 for(let i=0;i<85;i++){let x=seeded(i+7)*W,y=222+seeded(i+201)*(H-222);path([[x,y],[x+15+seeded(i+499)*43,y]],night?'#94b8cc29':'#e5f4f52e',1)}
 // Sea ice, scattered floes, and snowy rocky land.
 for(let i=0;i<23;i++){let x=seeded(i+701)*W,y=290+seeded(i+801)*350,s=10+seeded(i+931)*22;polygon([[x-s,y],[x-s*.5,y-s*.4],[x+s*.5,y-s*.4],[x+s,y],[x+s*.4,y+s*.34],[x-s*.5,y+s*.27]],'#b9d7e080','#d3e8ed65')}
 const land=[[1,0],[25,0],[29,3],[30,17],[27,25],[22,28],[5,28],[0,24],[0,5]];
 const footprint=land.map(p=>P(...p));polygon(footprint.map(([x,y])=>[x+3,y+19]),'#173c5260');for(let j=0;j<land.length;j++){const a=land[j],b=land[(j+1)%land.length];poly([[...a,-.72],[...b,-.72],[...b,0],[...a,0]],j%2?'#879da7':'#6a8e9e','#8da8b1')}
 poly(land.map(p=>[...p,0]),'#e1eaf0','#bdd5df',2);
 // Soft snow patches & stone flecks.
 for(let i=0;i<210;i++){const x=1+seeded(i+400)*27,y=1+seeded(i+900)*25;if((x<2&&y>23)||(x>26&&y>22)||(x>26&&y<3))continue;const [a,b]=P(x,y,0);ellipse(a,b,2+seeded(i+3)*7,1+seeded(i+9)*2,i%7===0?'#9fbbc858':'#ffffff42')}
 // Main streets & branch roads.
 road(1.4,10.6,27,1.6);road(13.1,2.1,1.7,24.8);road(2.4,19.15,25.1,1.45);road(7.1,11.8,1.15,8.1);road(23.6,11.8,1.2,7.5);
 // Center substation and electrical / thermal distribution.
 if($('electricOverlay').checked){const lines=[[[13.7,11.1,.06],[3,11.1,.06],[3,7,.06]],[[13.7,11.1,.06],[24,11.1,.06],[24,5,.06]],[[13.7,11.1,.06],[13.7,20,.06],[4,20,.06]],[[13.7,20,.06],[26.5,20,.06]],[[13.7,11.1,.06],[13.7,3,.06]],[[7.6,11.1,.06],[7.6,18,.06]],[[24,11.1,.06],[24,18,.06]]];lines.forEach(l=>{isoPath(l,'#137d83',4.6);isoPath(l,'#63d4c5',2,[8,4])})}
 if($('heatOverlay').checked){const lines=[[[18.7,11.8,.07],[14.5,11.8,.07],[14.5,20.5,.07],[5,20.5,.07]],[[14.5,20.5,.07],[26,20.5,.07]],[[18.7,11.8,.07],[24.6,11.8,.07],[24.6,18,.07]],[[8,20.5,.07],[8,16,.07]],[[14.5,16.3,.07],[19,16.3,.07]]];lines.forEach(l=>{isoPath(l,'#a57338',4);isoPath(l,'#ffd181',2,[5,4])})}
 // Equipment plots.
 const pads=[{x:2,y:1.6,w:9.5,d:7.7,id:'wind',name:'Wind farm'},{x:17,y:1.6,w:10.3,d:7.2,id:'solar',name:'Solar arrays'},{x:2,y:12.5,w:4.6,d:4.8,id:'battery',name:'Battery hub'},{x:16,y:8.3,w:4.4,d:2,id:'hp',name:'Heat pumps'},{x:21.8,y:8.1,w:5.1,d:2.2,id:'thermal',name:'Thermal store'},{x:25,y:13,w:3.4,d:4.6,id:'gen',name:'Backup fuel'}];
 for(const a of pads)pad(a.x,a.y,a.w,a.d,a.id,a.name,plan[a.id]);
 let objects=[];const add=(x,y,fn)=>objects.push({depth:x+y,fn});
 for(let i=0;i<plan.wind;i++){const x=3.6+(i%4)*2.1,y=3+Math.floor(i/4)*4;add(x,y,()=>turbine(x,y,.92))}
 for(let i=0;i<plan.solar;i++){const x=17.7+i%3*3.05,y=2.8+Math.floor(i/3)*3.1;add(x,y,()=>{for(let a=0;a<2;a++)for(let b=0;b<2;b++)solar(x+a*1.45,y+b*1.08)})}
 for(let i=0;i<plan.battery;i++){const x=2.25+i%2*2.1,y=12.85+Math.floor(i/2)*1.03;add(x,y,()=>{cube(x,y,1.75,.77,0,.83,'#e1eef3','#698b9f','#a0bec8');rect(x+.14,y+.14,1.44,.5,.85,'#bed4db');const [a,b]=P(x+.6,y+.8,.4);ellipse(a,b,2.6,2.6,r.batt>1?'#78dfbd':'#597488')})}
 for(let i=0;i<plan.hp;i++){const x=16.3+i%4*1.03,y=8.47+Math.floor(i/4)*.9;add(x,y,()=>{cube(x,y,.88,.76,0,.68,'#eaf1f4','#77909b','#bccdd4');const [a,b]=P(x+.45,y+.38,.69);ellipse(a,b,5,3,'#476b7d');ellipse(a,b,2.4,1.3,'#b5cbd6')})}
 for(let i=0;i<plan.thermal;i++){const x=22.4+i%4*1.25,y=8.6+Math.floor(i/4)*1.08;add(x,y,()=>tank(x,y,r.therm>1))}
 for(let i=0;i<plan.gen;i++){const x=25.4,y=13.4+i*1.25;add(x,y,()=>{cube(x,y,2.25,.95,0,.9,'#e2be73','#90703d','#c09e66');cube(x+.22,y+.15,.24,.23,.9,.4,'#c8dde5','#7c9baa','#9fb7be')})}
 // A carefully laid out village: each building belongs to a real modeled load.
 add(13.7,11.25,()=>{cube(13.0,11.1,1.5,1.1,0,.9,'#c5e0e5','#527b8c','#86a9b3');for(let j=0;j<3;j++)cube(13.15+j*.42,11.33,.2,.2,.9,.42,'#edf5f5','#6a8796','#9fb9c4')});
 add(16.4,14.1,()=>house(16.2,13.35,4.4,3.3,2.6,'#6388a0',0,true,true));
 add(25.1,17.8,()=>{house(24.4,17,3.1,2.0,1.55,'#7f99a6',1,true);tank(27.6,18.7,r.eServed[1]>0)});
 add(15.8,22.6,()=>house(15.0,21.0,4.0,2.75,1.85,'#a06b61',2));
 // Six individual pitched-roof houses, aligned to their streets.
 [[8.4,12.9],[10.65,12.9],[8.4,15.0],[10.65,15.0],[8.4,17.05],[10.65,17.05]].forEach(([x,y],i)=>add(x,y,()=>house(x,y,1.7,1.5,1.25,['#578899','#a57566','#7697a3'][i%3],3)));
 add(5.4,23,()=>house(3.9,21.3,4.1,2.8,1.75,'#567d91',4));
 add(23.2,23.2,()=>{house(21.4,21.5,2.2,2.1,1.65,'#9e796b',5,true);house(24.1,21.5,2.0,2.1,1.65,'#708fa1',5,true)});
 // Fir trees around and between plots, snow-covered and kept off roads.
 [[1.3,3],[1.2,8.4],[12,2],[12.3,6],[15.5,2],[16,6.9],[27.8,5],[28.5,10],[28.3,21],[26,24.7],[24,26.2],[20.2,25.8],[12,26],[10,25],[2.3,25],[1.4,20],[1.1,16.6],[6.2,18.2],[12.6,17.3],[20.9,17.6],[22.7,18.4],[19.8,23.9],[8.9,24.8],[9.3,22.5],[15.2,25.5],[28,12]].forEach(([x,y],i)=>add(x,y,()=>pine(x,y,.75+seeded(i+10)*.6)));
 objects.sort((a,b)=>a.depth-b.depth).forEach(a=>a.fn());
 // Map labels remain legible above the scene.
 pads.forEach(a=>label(a.id==='gen'?28.6:a.x+a.w/2,a.id==='gen'?12.7:a.y+a.d/2, a.id==='wind'?6.0:a.id==='solar'?1.5:a.id==='thermal'?2.6:a.id==='hp'?1.8:1.8,a.name,plan[a.id]+' installed',a.id==='hp'||a.id==='thermal'?'#f4c67e':'#9ee0d8'));
 const tags=[[18.4,15,3.3,0],[25.9,18.4,2.2,1],[17,23.5,2.6,2],[10.2,15.6,2.9,3],[6.1,23.1,2.6,4],[24,23.7,2.74,5]];
 tags.forEach(([x,y,z,k])=>label(x,y,z,buildings[k].name,r.temps[k].toFixed(1)+'°C',r.temps[k]>=buildings[k].min?'#ffdc98':'#9bd8ff'));
 if(storm||night){ctx.fillStyle=storm?'#7c9aaf14':'#10395911';ctx.fillRect(0,0,W,H)}
 // Deterministic falling snow positions advance with the displayed hour.
 const flakes=storm?165:48;for(let i=0;i<flakes;i++){const x=(seeded(i+500)*W+t*(storm?14:2))%W,y=(seeded(i+1000)*H+t*(storm?8:3))%H;ellipse(x,y,storm?1.5:1,storm?1.5:1,'#f6fcffb0');if(storm&&i%4===0)path([[x,y],[x+6,y+3]],'#f8ffff80',1)}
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
