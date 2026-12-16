(() => {
 const root=document.querySelector("[data-collaborator-network]");if(!root)return;
 const node=root.querySelector("#collaborator-map"),fallback=root.querySelector("[data-collaborator-fallback]");
 if(!window.L||!node)return;
 let map;try{
 node.hidden=false;
 map=L.map(node,{minZoom:1,maxZoom:14,scrollWheelZoom:false,worldCopyJump:true}).setView([25,0],2);
 const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
 tiles.on("tileerror",()=>{fallback.hidden=false;fallback.textContent="Some map tiles could not load. Research group details remain available below.";});
 const records=[...root.querySelectorAll("[data-collaborator-record]")],points=[],groups=new Map();
 for(const record of records){
 const lat=Number(record.dataset.lat),lng=Number(record.dataset.lng);
 if(!record.dataset.lat||!record.dataset.lng||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)continue;
 const key=lat+","+lng;
 if(!groups.has(key))groups.set(key,{lat,lng,records:[]});
 groups.get(key).records.push(record);
 }
 for(const group of groups.values()){
 const {lat,lng}=group;
 const marker=L.circleMarker([lat,lng],{radius:group.records.length>1?11:9,color:"#fff",weight:2,fillColor:"#127A70",fillOpacity:1}).addTo(map);
 const content=document.createElement("div");content.className="conference-popup";
 for(const [i,record] of group.records.entries()){
 if(i>0)content.append(document.createElement("hr"));
 content.append(record.querySelector("[data-collaborator-content]").cloneNode(true));
 const button=record.querySelector("[data-show-collaborator]");button.hidden=false;
 button.addEventListener("click",()=>{node.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});map.setView([lat,lng],Math.max(map.getZoom(),6));marker.openPopup();});
 }
 marker.bindPopup(content,{maxWidth:330,maxHeight:350});points.push([lat,lng]);
 }
 if(points.length>1)map.fitBounds(points,{padding:[45,45],maxZoom:5});else if(points.length===1)map.setView(points[0],5);
 fallback.hidden=true;
 }catch(error){if(map)map.remove();node.hidden=true;fallback.hidden=false;root.querySelectorAll("[data-show-collaborator]").forEach(b=>b.hidden=true);}
})();
