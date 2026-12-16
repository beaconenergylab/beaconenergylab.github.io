"use strict";
/* Original BEACON educational simulation. No external dependencies. */
function simulate(p,w,b,storm=false){
 const cap={pv:p*50,wind:w*50,battery:b*100,power:b*50},cost=p*45000+w*90000+b*30000;
 const hours=[];let soc=0,unserved=0,criticalUnserved=0,curtailed=0,demand=0,criticalDemand=0;
 for(let t=0;t<48;t++){
 const h=t%24,stormNow=storm&&t>=30&&t<36;
 const sun=Math.max(0,Math.sin(Math.PI*(h-6)/12))*.85*(stormNow?.15:1);
 const wind=(.48+.13*Math.cos((h+2)*Math.PI/12)+.045*Math.sin(t*.71))*(stormNow?.55:1);
 const loads=[38+(h>=8&&h<20?12:0),h>=5&&h<22?25:12,5,h>=17&&h<23?100:h>=6&&h<9?75:h>=9&&h<17?50:38,h>=8&&h<16?20:3,h>=8&&h<20?30:8,h>=17&&h<23?20:3];
 const total=loads.reduce((a,x)=>a+x,0),crit=loads.slice(0,3).reduce((a,x)=>a+x,0),solar=cap.pv*sun,windGen=cap.wind*wind,gen=solar+windGen;
 let discharge=0,charge=0,spill=0;
 if(gen<total){discharge=Math.min(total-gen,cap.power,soc*.95);soc-=discharge/.95;}else{charge=Math.min(gen-total,cap.power,(cap.battery-soc)/.95);soc+=charge*.95;spill=gen-total-charge;}
 soc=Math.max(0,Math.min(cap.battery,soc));
 let left=gen+discharge-charge;const served=loads.map(x=>{const y=Math.min(x,Math.max(0,left));left-=y;return y;});
 const missing=Math.max(0,total-served.reduce((a,x)=>a+x,0)),criticalMissing=Math.max(0,crit-served.slice(0,3).reduce((a,x)=>a+x,0));
 demand+=total;criticalDemand+=crit;unserved+=missing;criticalUnserved+=criticalMissing;curtailed+=spill;
 hours.push({t,h,stormNow,sun,wind,loads,served,total,crit,solar,windGen,gen,charge,discharge,soc,spill,missing,criticalMissing});
 }
 return {cap,cost,hours,unserved,criticalUnserved,curtailed,demand,criticalDemand,reliability:100*(1-unserved/demand),criticalReliability:100*(1-criticalUnserved/criticalDemand)};
}
function benchmark(storm){let best=null;for(let p=0;p<=8;p++)for(let w=0;w<=8;w++)for(let b=0;b<=12;b++){const cost=p*45000+w*90000+b*30000;if(cost>1000000||(best&&cost>=best.cost))continue;const r=simulate(p,w,b,storm);if(r.unserved<1e-6)best={p,w,b,cost};}return best;}
function islandSVG(plan,hour){
 const P=(x,y,z=0)=>[500+(x-y)*15.5,70+(x+y)*7.75-z*15.5];
 const pt=(a)=>P(...a).map(x=>x.toFixed(1)).join(",");
 const poly=(a,fill,stroke="none",sw=1,extra="")=>`<polygon points="${a.map(pt).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
 const line=(a,stroke,sw=1,extra="")=>`<polyline points="${a.map(pt).join(" ")}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
 const rect=(x,y,w,d,z,fill,stroke="none",extra="")=>poly([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],fill,stroke,1,extra);
 const cube=(x,y,w,d,z,h,top,sideX,sideY)=>poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],sideX)+poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],sideY)+rect(x,y,w,d,z+h,top);
 const circle=(x,y,z,r,fill,extra="")=>{const [cx,cy]=P(x,y,z);return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;};
 const label=(x,y,z,s)=>{let [a,b]=P(x,y,z);return `<text x="${a}" y="${b}" class="bg-map-label" text-anchor="middle">${s}</text>`;};
 const building=(x,y,w,d,height,roof,lit,pitched=true,kind="")=>{
 let a=cube(x,y,w,d,0,height,"#f1eadd","#a6b9bc","#e6e3d4");
 const e=.17; if(pitched){const z=height+.14,r=z+.65; a+=poly([[x-e,y-e,z],[x+w+e,y-e,z],[x+w+e,y+d/2,r],[x-e,y+d/2,r]],roof[0],"#ffffff30",.6);a+=poly([[x-e,y+d/2,r],[x+w+e,y+d/2,r],[x+w+e,y+d+e,z],[x-e,y+d+e,z]],roof[1],"#ffffff40",.7);a+=poly([[x+w+e,y-e,z],[x+w+e,y+d/2,r],[x+w+e,y+d+e,z]],"#c9cfc6");}else{a+=cube(x-e,y-e,w+2*e,d+2*e,height,.15,roof[0],roof[1],roof[1]);}
 const win=lit?"#ffdc84":"#385164";
 for(let i=.35;i<w-.48;i+=.83){a+=poly([[x+i,y+d+.015,.72],[x+i+.4,y+d+.015,.72],[x+i+.4,y+d+.015,1.25],[x+i,y+d+.015,1.25]],win,"#526d72",.65);if(height>2.7)a+=poly([[x+i,y+d+.015,1.85],[x+i+.4,y+d+.015,1.85],[x+i+.4,y+d+.015,2.38],[x+i,y+d+.015,2.38]],win,"#526d72",.65);}
 for(let i=.35;i<d-.48;i+=.83){a+=poly([[x+w+.015,y+i,.72],[x+w+.015,y+i+.4,.72],[x+w+.015,y+i+.4,1.25],[x+w+.015,y+i,1.25]],win,"#526d72",.65);if(height>2.7)a+=poly([[x+w+.015,y+i,1.85],[x+w+.015,y+i+.4,1.85],[x+w+.015,y+i+.4,2.38],[x+w+.015,y+i,2.38]],win,"#526d72",.65);}
 a+=poly([[x+w*.45,y+d+.02,0],[x+w*.45+.43,y+d+.02,0],[x+w*.45+.43,y+d+.02,1.03],[x+w*.45,y+d+.02,1.03]],"#45616b");
 if(kind==="hospital"){const z=height+.17,cx=x+w/2,cy=y+d/2;a+=rect(cx-.25,cy-.82,.5,1.64,z,"#c0103a")+rect(cx-.82,cy-.25,1.64,.5,z,"#c0103a");}
 return a;
 };
 const tank=(x,y,r,lit)=>{const [cx,cy]=P(x,y,0),[tx,ty]=P(x,y,1.45),rx=r*19,ry=r*9;return `<path d="M${cx-rx} ${cy} V${ty} A${rx} ${ry} 0 0 1 ${tx+rx} ${ty} V${cy} A${rx} ${ry} 0 0 1 ${cx-rx} ${cy}Z" fill="#9bbbc4" stroke="#658e99"/><ellipse cx="${tx}" cy="${ty}" rx="${rx}" ry="${ry}" fill="#edf3e8" stroke="#658e99"/><ellipse cx="${tx}" cy="${ty}" rx="${rx*.73}" ry="${ry*.73}" fill="#64b5bc"/>`+circle(x,y,1.5,2.5,lit?"#f2a93b":"#385164");};
 const tree=(x,y,size)=>{let [a,b]=P(x,y,0);return `<g transform="translate(${a} ${b}) scale(${size})"><ellipse cx="6" cy="3" rx="14" ry="5" fill="#2e5c4f" opacity=".24"/><path d="M-2 0V-15H3V0" fill="#78654d"/><path d="M-13-9L0-37 13-9 0-2Z" fill="#367663"/><path d="M0-37L13-9 0-2Z" fill="#215a4f"/><path d="M-10-21L0-45 10-21 0-15Z" fill="#52977b"/></g>`;};
 const solar=(x,y)=>{let a=cube(x+.28,y+.28,1.45,.16,0,.48,"#a6bcc8","#718b99","#d1e0e4");for(let r=0;r<2;r++)for(let c=0;c<3;c++){let x0=x+c*.61,y0=y+r*.66; a+=poly([[x0,y0,.7-r*.17],[x0+.57,y0,.7-r*.17],[x0+.57,y0+.61,.54-r*.17],[x0,y0+.61,.54-r*.17]],(r+c)%2?"#284c71":"#365f87","#b2d5dd",.6);}return a;};
 const turbine=(x,y)=>{let [a,b]=P(x,y,0);return `<g transform="translate(${a} ${b})"><ellipse cx="6" cy="3" rx="15" ry="6" fill="#325e54" opacity=".27"/><ellipse rx="7" ry="4" fill="#e5e7d8"/><path d="M-2.6 0L-1.3-58H1.8L3.3 0Z" fill="#ebf3ee" stroke="#9bb6bd" stroke-width=".5"/><g transform="translate(0 -58)"><g class="bg-rotor" style="animation-duration:${Math.max(3,14-hour.wind*14)}s"><path d="M0 0Q-4-9 0-31Q5-29 3-5Z M0 0Q11 0 27 16Q22 19 4 5Z M0 0Q-9 10-27 16Q-28 10-5-2Z" fill="#f4f8f1" stroke="#8eabb5" stroke-width=".45"/><circle r="3.6" fill="#c0103a"/><circle r="1.4" fill="#f2a93b"/></g></g></g>`;};
 const coast=[[1,5],[5,1],[15,.3],[26,1],[31,5],[32,14],[29,25],[22,29],[11,29],[3,25],[0,17]];
 const turf=[[2,5.7],[5.7,2],[15,1.5],[25.5,2.2],[29.6,5.6],[30.7,14],[27.9,24],[21.5,27.7],[11.3,27.7],[4.1,24.1],[1.3,16.8]];
 let scene=`<defs><linearGradient id="bg-sea" x2=".2" y2="1"><stop stop-color="#67a8b5"/><stop offset="1" stop-color="#16435f"/></linearGradient><linearGradient id="bg-ground" x2="0" y2="1"><stop stop-color="#a5c28e"/><stop offset="1" stop-color="#77a18b"/></linearGradient><radialGradient id="bg-shallow"><stop stop-color="#97dbcb" stop-opacity=".65"/><stop offset="1" stop-color="#83d5c8" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="580" fill="url(#bg-sea)"/><ellipse cx="512" cy="313" rx="475" ry="245" fill="url(#bg-shallow)"/>`;
 for(let i=0;i<24;i++){let x=(i*133+23)%1000,y=(i*79+45)%580;scene+=`<path d="M${x} ${y}q16 -6 32 0t32 0" fill="none" stroke="#d7f4ec" stroke-opacity=".2" stroke-width="1.4"/>`;}
 scene+=poly(coast.map(([x,y])=>[x,y,-.68]),"#57776d")+poly(coast.map(([x,y])=>[x,y,0]),"#e4d0a1","#e7e5c4",1.2)+poly(turf,"url(#bg-ground)","#a9c497");
 const road=(x,y,w,d)=>rect(x,y,w,d,.015,"#a9b8ae","#e3e3c8");
 scene+=road(2,11.2,28,1.35)+road(16.8,2,1.35,25)+road(4,20.5,23.3,1.35);
 scene+=line([[2,11.875,.03],[30,11.875,.03]],"#ecebd6",1.2,'stroke-dasharray="7 8"')+line([[17.475,2,.03],[17.475,27,.03]],"#ecebd6",1.2,'stroke-dasharray="7 8"')+line([[4,21.175,.03],[27.3,21.175,.03]],"#ecebd6",1.2,'stroke-dasharray="7 8"');
 const plot=(x,y,w,d,key)=>rect(x,y,w,d,.035,"#558f7955","#ecf4dc",'class="bg-plot" stroke-dasharray="5 5" data-build="'+key+'"');
 scene+=plot(4,4,9,6.5,"p")+plot(19,3.1,10,7.7,"w")+plot(13.4,3.1,3,7.7,"b");
 for(let i=0;i<6;i++)scene+=rect(3.4+i*4,13.2,3.5,6.7,.02,"#92b48b66");
 const nodes=[[[8.5,10.4],[8.5,11.9],[17.4,11.9]],[[24,10.6],[24,11.9],[17.4,11.9]],[[15,10.6],[15,11.9],[17.4,11.9]],[[17.4,11.9],[17.4,18.7],[22.5,18.7]],[[17.4,18.7],[10,18.7]],[[17.4,18.7],[17.4,23],[8,23]],[[17.4,23],[24,23]],[[24,18.7],[27.2,18.7]],[[24,11.9],[28,11.9],[28,9.9]]];
 if(plan.network)for(const a of nodes)scene+=line(a.map(([x,y])=>[x,y,.055]),"#1d756d",3)+line(a.map(([x,y])=>[x,y,.06]),hour.missing<.001?"#e2ffbc":"#f2bf73",1.8,'class="bg-flow" stroke-dasharray="4 7"');
 let objects=[];const add=(x,y,d,a)=>objects.push({depth:x+y+d,html:a});
 const lit=i=>hour.served[i]>=hour.loads[i]-.001;
 for(let i=0;i<plan.p;i++){let x=4.4+(i%4)*2.05,y=4.5+Math.floor(i/4)*2.8;add(x,y,2.1,`<g data-build="p" class="bg-build">${solar(x,y)}</g>`);}
 for(let i=0;i<plan.w;i++){let x=19.9+(i%4)*2.65,y=4.4+Math.floor(i/4)*4.1;add(x,y,0,`<g data-build="w" class="bg-build">${turbine(x,y)}</g>`);}
 for(let i=0;i<plan.b;i++){let x=13.65+(i%2)*1.45,y=3.5+Math.floor(i/2)*1.15;add(x,y,1.1,`<g data-build="b" class="bg-build">${cube(x,y,1.22,.83,0,.72,"#e1e8df","#90afb4","#c2d2cf")+rect(x+.16,y+.13,.86,.55,.73,"#127a70")}</g>`);}
 const roofs=[["#b75f64","#914759"],["#537d9b","#3e5978"],["#c68c51","#a47548"]];
 for(let i=0;i<6;i++){let x=4.1+(i%3)*4.1,y=14+Math.floor(i/3)*3.6;add(x,y,5,rect(x-.3,y-.4,3.4,3.2,.035,"#b3c7a0")+building(x,y,2.8,2.45,1.7,roofs[i%3],lit(3))+rect(x+.8,y+2.5,1.2,.6,.04,"#e3dcc4"));}
 add(20,14,9,rect(19.5,13.4,6.3,6.5,.04,"#c6d2bd")+building(20,14,5,4.2,3.2,["#edf1eb","#9ab2ba"],lit(0),false,"hospital"));
 add(26.6,14,2,tank(26.9,14.8,.75,lit(1)));add(27.7,16.9,2,tank(27.7,16.9,.75,lit(1)));
 add(6.3,22.5,7,building(6.3,22.5,4.5,3,1.9,["#4b7795","#385e80"],lit(4)));
 add(20,22.2,5.8,building(20,22.2,4,2.8,2.1,["#c29562","#ab754b"],lit(5)));
 add(25,22,2,rect(25,22,2.4,2.2,.04,"#9daea9")+cube(25.3,22.2,.43,.46,0,1.1,"#f6f8fa","#97b5ba","#dce6dc")+circle(25.5,22.45,1.15,2.4,lit(6)?"#f2a93b":"#385164"));
 add(28.2,9.7,0,(()=>{let [a,b]=P(28.2,9.7);return `<g transform="translate(${a} ${b})"><path d="M-8 0L0 -60 8 0M-5-19H5M-3-39H3" stroke="#dce7e6" fill="none" stroke-width="2"/><circle cy="-60" r="4" fill="${lit(2)?"#f2a93b":"#385164"}"/><path d="M-8-69Q-20-60-8-51M8-69Q20-60 8-51" stroke="#e6f5ed" fill="none"/></g>`;})());
 add(15.1,11,1.1,cube(15.1,11,1.25,.8,0,.6,"#d6e6e4","#7e9d9f","#aec9c6"));
 for(const [x,y,s] of [[3,7,.8],[3,10,.75],[11,3,.85],[18.7,2.8,.85],[30,9,.8],[2.8,15,.9],[2.9,19,.8],[4,23,.8],[12.3,26,.8],[14,25,.9],[19,26,.7],[23.5,26,.9],[28.8,20,.8],[29,18,.8],[14.8,19,.65],[19.4,8,.6]])add(x,y,0,tree(x,y,s));
 scene+=objects.sort((a,b)=>a.depth-b.depth).map(a=>a.html).join("");
 const night=hour.h<6||hour.h>=19; if(night)scene+='<rect width="1000" height="580" fill="#071d47" opacity=".28" pointer-events="none"/>';
 if(hour.stormNow){scene+='<rect width="1000" height="580" fill="#182c48" opacity=".32" pointer-events="none"/><g class="bg-rain" stroke="#c9e5ee" stroke-opacity=".65" stroke-width="1.6">';for(let i=0;i<84;i++){let x=(i*97+19)%1000,y=(i*71+37)%580;scene+=`<path d="M${x} ${y}l-9 19"/>`;}scene+='</g>';}
 scene+=label(8.6,4.3,1.8,"SOLAR PARK")+label(24,4.1,4.6,"WIND FARM")+label(15,5,1.8,"BATTERY HUB")+label(10.2,15.6,3.1,"RESIDENTIAL")+label(22.5,15.9,4.2,"HOSPITAL")+label(27.5,16.8,2.6,"WATER PLANT")+label(8.5,23.5,3,"SCHOOL")+label(22,23.3,3.2,"SHOPS")+label(28.2,9.7,4.7,"RADIO");
 return scene;
}


/* Mission hub and persistent browser progress. */
function gridBest(scenario){
 try{const v=Number(localStorage.getItem("beacon-grid-best-"+scenario));return Number.isFinite(v)&&v>0&&v<=1000000?v:0;}catch(e){return 0;}
}
function gridWinterBest(scenario){try{const v=Number(localStorage.getItem("beacon-grid-best-2-"+scenario));return Number.isFinite(v)&&v>0&&v<=(scenario==="extreme"?1700000:1450000)?v:0;}catch(e){return 0;}}
function gridMode(){
 const requested=new URLSearchParams(location.search).get("mode");
 if(requested==="campaign"||requested==="free")return requested;
 try{return localStorage.getItem("beacon-grid-mode")==="free"?"free":"campaign";}catch(e){return "campaign";}
}
function saveGridMode(mode){try{localStorage.setItem("beacon-grid-mode",mode);}catch(e){}}
function gridWithMode(href,mode){const u=new URL(href,location.href);u.searchParams.set("mode",mode);return u.href;}
function gridMissionComplete(id){
 if(id===1)return !!(gridBest("normal")||gridBest("storm"));
 if(id===2&&(gridWinterBest("winter")||gridWinterBest("extreme")))return true;
 try{return localStorage.getItem("beacon-grid-completed-"+id)==="true";}catch(e){return false;}
}
(() => {
 const hub=document.querySelector("[data-mission-hub]");if(!hub)return;
 let mode=gridMode();saveGridMode(mode);
 const cards=[...hub.querySelectorAll("[data-mission]")];
 function render(){
 const completed=cards.filter(c=>c.dataset.available==="true"&&gridMissionComplete(Number(c.dataset.mission))).length;
 const available=cards.filter(c=>c.dataset.available==="true").length;
 hub.querySelector("#bg-completed").textContent=completed+" / "+cards.length;
 hub.querySelector("#bg-progress").max=cards.length;hub.querySelector("#bg-progress").value=completed;
 hub.querySelector("#bg-available").textContent=available+" of "+cards.length+" missions available";
 hub.querySelector("#bg-mode-copy").textContent=mode==="free"?"Explore any released mission in any order. Unreleased missions are still coming soon.":"Complete available missions in order. Future missions unlock after the previous missions are completed and the new mission is released.";
 hub.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
 for(let i=0;i<cards.length;i++){
 const c=cards[i],id=Number(c.dataset.mission);if(c.dataset.available!=="true")continue;
 const done=gridMissionComplete(id),locked=mode==="campaign"&&!cards.slice(0,i).every(p=>gridMissionComplete(Number(p.dataset.mission)));
 const status=c.querySelector("[data-status]"),link=c.querySelector("[data-mission-link]"),detail=c.querySelector("[data-mission-detail]");
 status.textContent=locked?"Locked":done?"Completed":"Available";c.dataset.state=locked?"locked":done?"complete":"available";
 if(link){if(!link.dataset.href)link.dataset.href=link.getAttribute("href");if(locked){link.removeAttribute("href");link.setAttribute("aria-disabled","true");link.textContent="Complete previous missions";}else{link.href=gridWithMode(link.dataset.href,mode);link.removeAttribute("aria-disabled");link.textContent=done?"Replay mission →":"Play mission →";}}
 if(detail&&id===1)detail.textContent=(gridBest("normal")?"✓":"○")+" Fair weather   ·   "+(gridBest("storm")?"✓":"○")+" Storm";
 if(detail&&id===2)detail.textContent=(gridWinterBest("winter")?"✓":"○")+" Winter storm   ·   "+(gridWinterBest("extreme")?"✓":"○")+" Deep freeze";
 }
 }
 hub.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;saveGridMode(mode);render();}));
 window.addEventListener("pageshow",render);window.addEventListener("storage",render);render();
})();

(() => {
const root=document.querySelector("[data-grid-game]");if(!root)return;
const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)],cash=v=>"$"+Math.round(v).toLocaleString("en-US"),num=v=>Math.round(v).toLocaleString("en-US");
const mode=gridMode();saveGridMode(mode);
q("#bg-mission-mode").textContent=(mode==="free"?"Free play":"Campaign")+" · Mission 1 of 6";
all("[data-back-missions]").forEach(a=>a.href=gridWithMode(a.href,mode));
const initial={p:3,w:3,b:4,network:true,storm:false};let plan={...initial},hour=0,result,play=null,showBenchmark=false;
const limits={p:8,w:8,b:12},names=["Hospital","Drinking water","Emergency communications","Homes","School","Shops","EV charging"];
const unitCost={p:45000,w:90000,b:30000},unitSize={p:"50 kW",w:"50 kW",b:"100 kWh"};
const benchmarks={normal:benchmark(false),storm:benchmark(true)};
function stop(){if(play!==null){clearInterval(play);play=null;}q("#bg-play").textContent="▶ Play simulation";}
function bestKey(){return "beacon-grid-best-"+(plan.storm?"storm":"normal");}
function readBest(){try{return Number(localStorage.getItem(bestKey()))||0;}catch(e){return 0;}}
function storeBest(){if(result.unserved>1e-6||result.cost>1000000)return;try{let old=readBest();if(!old||result.cost<old)localStorage.setItem(bestKey(),String(result.cost));}catch(e){}}
function change(k,d){stop();plan[k]=Math.max(0,Math.min(limits[k],plan[k]+d));showBenchmark=false;recalc();}
function recalc(){result=simulate(plan.p,plan.w,plan.b,plan.storm);storeBest();render();}
function render(){
 const h=result.hours[hour],ok=result.unserved<1e-6,critical=result.criticalUnserved<1e-6,budget=result.cost<=1000000,win=ok&&budget,night=h.h<6||h.h>=19;
 q("#bg-island").innerHTML=islandSVG(plan,h);
 q("#bg-clock").textContent="DAY "+(Math.floor(hour/24)+1)+" · "+String(h.h).padStart(2,"0")+":00";
 q("#bg-weather").textContent=h.stormNow?"Storm warning":night?"Night · no solar":"Daylight";
 q("#bg-time").value=hour;q("#bg-time").setAttribute("aria-valuetext",q("#bg-clock").textContent);
 q("#bg-served").textContent=result.reliability.toFixed(1)+"%";q("#bg-critical").textContent=result.criticalReliability.toFixed(1)+"%";q("#bg-cost").textContent=cash(result.cost);q("#bg-cost").classList.toggle("bg-bad",!budget);q("#bg-critical").classList.toggle("bg-bad",!critical);
 q("#bg-budgetleft").textContent=budget?cash(1000000-result.cost)+" remaining":cash(result.cost-1000000)+" over budget";
 q("#bg-load").textContent=num(h.total)+" kW";q("#bg-gen").textContent=num(h.gen)+" kW";q("#bg-soc").textContent=num(h.soc)+" / "+num(result.cap.battery)+" kWh";q("#bg-net").textContent=h.discharge>.01?"Discharging "+num(h.discharge)+" kW":h.charge>.01?"Charging "+num(h.charge)+" kW":"Idle";
 q("#bg-missing").textContent=num(result.unserved)+" kWh";q("#bg-curtail").textContent=num(result.curtailed)+" kWh";q("#bg-criticalmissing").textContent=num(result.criticalUnserved)+" kWh";
 const best=readBest();q("#bg-best").textContent=best?cash(best):"Not yet";
 for(const k of ["p","w","b"]){q("#bg-count-"+k).textContent=plan[k];q("#bg-cap-"+k).textContent=k==="p"?result.cap.pv+" kW":k==="w"?result.cap.wind+" kW":result.cap.battery+" kWh / "+result.cap.power+" kW";q("#bg-sub-"+k).disabled=plan[k]===0;q("#bg-add-"+k).disabled=plan[k]===limits[k];q("#bg-unit-"+k).textContent=unitSize[k]+" per unit · "+cash(unitCost[k]);}
 q("#bg-alert").dataset.state=h.criticalMissing>.001?"danger":h.missing>.001?"warn":"good";q("#bg-alert").textContent=h.criticalMissing>.001?"Critical facilities need more power!":h.missing>.001?"Critical services protected; some other demand is unserved.":"All community demand is served at this hour.";
 q("#bg-result").dataset.state=win?"good":critical?"warn":"danger";q("#bg-result-title").textContent=win?"Mission accomplished!":ok?"The lights are on, but the budget isn't.":critical?"Critical services are safe. Keep improving!":"The island needs your help!";
 const finished=win||gridMissionComplete(1),both=!!((gridBest("normal")||(!plan.storm&&win))&&(gridBest("storm")||(plan.storm&&win)));
 q("#bg-journey-status").textContent=both?"Both island scenarios completed!":finished?"Mission 1 completed!":"Your next adventure";
 const nextLink=q("#bg-next-link");const nextAvailable=finished||mode==="free";q("#bg-next-copy").textContent=nextAvailable?((finished&&!both?"Try the other weather scenario, or continue. ":"")+"Mission 02: Winter Is Coming is ready to play."):"Complete this mission to unlock Mission 02: Winter Is Coming. Free Play also lets you explore any released mission.";if(nextLink){if(!nextLink.dataset.hubHref)nextLink.dataset.hubHref=nextLink.href;nextLink.href=nextAvailable?gridWithMode(nextLink.dataset.nextMission,mode):nextLink.dataset.hubHref;nextLink.textContent=nextAvailable?"Play Mission 2 →":"Back to missions →";}
 q("#bg-result-copy").textContent=win?"All 48 hours served within budget. Can you do it for less?":ok?"Reduce equipment cost without losing reliability.":critical?"Try increasing generation or storage to supply all loads.":"Protect the hospital, water plant and emergency communications before everything else.";
 q("#bg-loads").innerHTML=names.map((name,i)=>{const pct=100*h.served[i]/h.loads[i];return '<div class="bg-loadrow"><span>'+name+(i<3?' <small>CRITICAL</small>':'')+'</span><span>'+num(h.served[i])+' / '+h.loads[i]+' kW</span><div class="bg-meter"><i style="width:'+pct+'%;background:'+(pct>99.999?'#5fc4b8':pct>0?'#f2a93b':'#c0103a')+'"></i></div></div>';}).join("");
 const max=Math.max(1,...result.hours.map(x=>Math.max(x.total,x.gen))),X=i=>40+i*12.1,Y=v=>134-v/max*110;
 const path=fn=>result.hours.map((r,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(fn(r)).toFixed(1)).join(" ");
 q("#bg-chart").innerHTML='<path d="M40 24V134H615 M40 79H615 M40 24H615" fill="none" stroke="#527184" stroke-width=".8"/><path d="'+path(r=>r.total)+'" fill="none" stroke="#f2a93b" stroke-width="2"/><path d="'+path(r=>r.gen)+'" fill="none" stroke="#5fc4b8" stroke-width="2"/><path d="'+path(r=>r.gen+r.discharge-r.charge-r.spill)+'" fill="none" stroke="#e5f2f3" stroke-width="1.3" stroke-dasharray="3 3"/><path d="M'+X(hour)+' 20V135" stroke="#fff" stroke-opacity=".65"/><g fill="#a9bdcc" font-size="10"><text x="6" y="28">'+num(max)+'</text><text x="10" y="82">'+num(max/2)+'</text><text x="23" y="137">0</text><text x="40" y="151">Day 1</text><text x="330" y="151">Day 2</text><text x="601" y="151">48h</text></g>';
 const target=benchmarks[plan.storm?"storm":"normal"];q("#bg-benchmark").hidden=!showBenchmark;q("#bg-benchmark").textContent=target?"Minimum cost in this discrete game model: "+cash(target.cost)+" ("+target.p*50+" kW PV, "+target.w*50+" kW wind, "+target.b*100+" kWh storage).":"No feasible plan found.";
 q("#bg-achievements").textContent=[critical?"Lifesaver":null,win?"Island Engineer":null,win&&result.cost===target?.cost?"Budget Whisperer":null,win&&plan.storm?"Storm Survivor":null].filter(Boolean).join(" · ")||"Achievements unlock as you solve the mission.";
 all("[data-scenario]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.scenario===(plan.storm?"storm":"normal"))));
}
all("[data-add]").forEach(b=>b.addEventListener("click",()=>change(b.dataset.add,1)));
all("[data-sub]").forEach(b=>b.addEventListener("click",()=>change(b.dataset.sub,-1)));
q("#bg-island").addEventListener("click",e=>{const el=e.target.closest("[data-build]");if(el)change(el.dataset.build,1);});
all("[data-scenario]").forEach(b=>b.addEventListener("click",()=>{stop();plan.storm=b.dataset.scenario==="storm";hour=0;showBenchmark=false;recalc();}));
q("#bg-time").addEventListener("input",e=>{stop();hour=+e.target.value;render();});
q("#bg-play").addEventListener("click",()=>{if(play!==null){stop();return;}if(hour===47)hour=0;q("#bg-play").textContent="Ⅱ Pause";render();play=setInterval(()=>{if(hour>=47){stop();return;}hour++;render();},750);});
q("#bg-network").addEventListener("change",e=>{plan.network=e.target.checked;render();});
q("#bg-reset").addEventListener("click",()=>{stop();plan={...initial};hour=0;showBenchmark=false;q("#bg-network").checked=true;recalc();});
q("#bg-reveal").addEventListener("click",()=>{showBenchmark=!showBenchmark;render();});
recalc();
})();
