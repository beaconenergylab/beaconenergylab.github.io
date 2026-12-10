(() => {
  const root=document.querySelector("[data-conference-journey]");
  if(!root)return;
  const records=[...root.querySelectorAll("[data-conference-record]")];
  const year=root.querySelector("#conference-year"),member=root.querySelector("#conference-member"),era=root.querySelector("#conference-era"),query=root.querySelector("#conference-query");
  const node=root.querySelector("#conference-map"),fallback=root.querySelector("[data-conference-map-fallback]");
  let map=null,pins=null;
  if(window.L&&node){
    try{
      node.hidden=false;
      map=L.map(node,{minZoom:1,maxZoom:14,scrollWheelZoom:false,worldCopyJump:true}).setView([25,0],2);
      const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
      tiles.on("tileerror",()=>{fallback.hidden=false;fallback.textContent="Some map tiles could not load. The conference list remains available.";});
      pins=L.layerGroup().addTo(map);
      fallback.hidden=true;
    }catch(error){if(map)map.remove();map=null;node.hidden=true;fallback.hidden=false;}
  }
  const render=()=>{
    const term=(query?.value||"").trim().toLowerCase();
    const selected=records.filter(r=>{
      const d=r.dataset;
      const show=(!year?.value||d.year===year.value)&&(!member?.value||d.members.split(" ").includes(member.value))&&(!era?.value||d.era===era.value)&&(!term||r.textContent.toLowerCase().includes(term));
      r.hidden=!show;return show;
    });
    root.querySelector('[data-stat="events"]').textContent=selected.length;
    root.querySelector('[data-stat="countries"]').textContent=new Set(selected.map(r=>r.dataset.country)).size;
    root.querySelector('[data-stat="continents"]').textContent=new Set(selected.map(r=>r.dataset.continent)).size;
    root.querySelector("[data-conference-no-results]").hidden=!records.length||!!selected.length;
    if(!map||!pins)return;
    pins.clearLayers();
    const groups=new Map();
    for(const r of selected){
      const lat=Number(r.dataset.lat),lng=Number(r.dataset.lng);
      if(!r.dataset.lat||!r.dataset.lng||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)continue;
      const key=lat+","+lng;
      if(!groups.has(key))groups.set(key,{lat,lng,records:[]});
      groups.get(key).records.push(r);
    }
    const points=[];
    for(const g of groups.values()){
      const color=g.records.some(r=>r.dataset.era==="beacon")?"#C0103A":"#127A70";
      const marker=L.circleMarker([g.lat,g.lng],{radius:g.records.length>1?11:8,color:"#fff",weight:2,fillColor:color,fillOpacity:1}).addTo(pins);
      const popup=document.createElement("div");popup.className="conference-popup";
      for(const r of g.records){
        const copy=r.querySelector(".conference-record-content").cloneNode(true);
        const link=document.createElement("a");link.href="#"+r.id;link.textContent="View conference record ↓";copy.append(link);popup.append(copy);
      }
      marker.bindPopup(popup,{maxWidth:310});
      points.push([g.lat,g.lng]);
    }
    if(points.length===1)map.setView(points[0],5);
    else if(points.length>1)map.fitBounds(points,{padding:[45,45],maxZoom:5});
    else map.setView([25,0],2);
  };
  const controls=root.querySelector("[data-conference-controls]");
  if(controls){controls.hidden=false;[year,member,era].forEach(el=>el?.addEventListener("change",render));query?.addEventListener("input",render);root.querySelector("[data-conference-reset]")?.addEventListener("click",()=>{[year,member,era,query].forEach(el=>{if(el)el.value="";});render();});}
  render();
})();
