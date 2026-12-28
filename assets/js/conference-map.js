(() => {
  const root=document.querySelector("[data-conference-journey]");
  if(!root)return;
  const records=[...root.querySelectorAll("[data-conference-record]")];
  const year=root.querySelector("#conference-year"),member=root.querySelector("#conference-member"),era=root.querySelector("#conference-era"),category=root.querySelector("#engagement-category"),query=root.querySelector("#conference-query");
  const node=root.querySelector("#conference-map"),fallback=root.querySelector("[data-conference-map-fallback]");
  const dialog=root.querySelector("[data-engagement-dialog]");
  const dialogTitle=dialog?.querySelector("[data-engagement-dialog-title]"),dialogBody=dialog?.querySelector("[data-engagement-dialog-body]");
  const canDialog=!!dialog&&typeof dialog.showModal==="function";
  const recentStart=Number(root.dataset.recentStart);
  let map=null,pins=null,opener=null;
  const el=(tag,className,text)=>{
    const n=document.createElement(tag);
    if(className)n.className=className;
    if(text!==undefined)n.textContent=text;
    return n;
  };
  const showDialog=(title,content,trigger)=>{
    if(!canDialog)return false;
    if(!dialog.open)opener=trigger||document.activeElement;
    dialogTitle.textContent=title;
    dialogBody.replaceChildren(content);
    dialogBody.scrollTop=0;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector("[data-engagement-close]").focus();
    return true;
  };
  const openEvent=(record,trigger,group)=>{
    const detail=record.querySelector("[data-engagement-detail]");
    if(!canDialog||!detail){
      record.open=true;record.scrollIntoView({block:"start"});record.querySelector("summary")?.focus();
      return;
    }
    const body=el("div","engagement-dialog-content");
    body.style.setProperty("--engagement-color",record.dataset.color||"#127A70");
    if(group&&group.length>1){
      const back=el("button","engagement-dialog-back","← All events at this location");
      back.type="button";back.addEventListener("click",()=>openGroup(group,trigger));body.append(back);
    }
    const copy=detail.cloneNode(true);
    copy.querySelectorAll("img").forEach(img=>{img.loading="eager"});
    body.append(copy);
    showDialog(record.dataset.name,body,trigger);
  };
  const openGroup=(group,trigger)=>{
    if(group.length===1){openEvent(group[0],trigger);return;}
    if(!canDialog){group[0].open=true;group[0].scrollIntoView({block:"start"});group[0].querySelector("summary")?.focus();return;}
    const body=el("div","engagement-dialog-content engagement-dialog-group");
    body.append(el("p","engagement-group-caption",group.length+" academic engagements — select one to view details."));
    for(const record of group){
      const btn=el("button","engagement-group-event");
      btn.type="button";
      btn.style.setProperty("--engagement-color",record.dataset.color||"#127A70");
      const copy=el("span","engagement-group-copy");
      copy.append(el("span","engagement-group-date",record.dataset.categoryLabel+" · "+record.dataset.date),el("strong","engagement-group-title",record.dataset.name),el("span","engagement-group-role",record.dataset.role));
      btn.append(copy,el("span","engagement-group-arrow","→"));
      btn.addEventListener("click",()=>openEvent(record,trigger,group));
      body.append(btn);
    }
    showDialog(group[0].dataset.city,body,trigger);
  };
  if(canDialog){
    dialog.querySelector("[data-engagement-close]").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});
    dialog.addEventListener("close",()=>{
      dialogBody.replaceChildren();
      if(opener?.isConnected)opener.focus();
      opener=null;
    });
    for(const record of records){
      const summary=record.querySelector("summary");
      if(!summary)continue;
      summary.setAttribute("aria-haspopup","dialog");
      summary.addEventListener("click",event=>{event.preventDefault();openEvent(record,summary)});
    }
  }
  const makePreview=group=>{
    const preview=el("div","engagement-pin-preview");
    preview.append(el("p","engagement-preview-location",group[0].dataset.city+(group.length>1?" · "+group.length+" events":"")));
    let photosRemaining=2;
    const items=group.slice(0,2);
    let hasPhotos=false;
    for(const record of items){
      const item=el("div","engagement-preview-event");
      item.append(el("span","engagement-preview-category",record.dataset.categoryLabel+" · "+record.dataset.date),el("strong","engagement-preview-name",record.dataset.name));
      if(record.dataset.role)item.append(el("span","engagement-preview-role",record.dataset.role));
      const images=[...record.querySelectorAll("[data-engagement-photo]")].slice(0,photosRemaining);
      if(images.length){
        hasPhotos=true;
        const strip=el("div","engagement-preview-photos");
        for(const original of images){
          const img=el("img","engagement-preview-thumb");
          img.src=original.dataset.previewSrc||original.src;
          img.alt=original.alt||"";
          img.width=120;img.height=78;
          strip.append(img);photosRemaining--;
        }
        item.append(strip);
      }
      preview.append(item);
    }
    if(!hasPhotos)preview.append(el("div","engagement-preview-placeholder","Photos to be added"));
    if(group.length>2)preview.append(el("p","engagement-preview-more","+"+(group.length-2)+" more"));
    preview.append(el("p","engagement-preview-hint",group.length>1?"Select pin to browse events":"Select pin to view event"));
    return preview;
  };
  if(window.L&&node){
    try{
      node.hidden=false;
      map=L.map(node,{minZoom:1,maxZoom:14,scrollWheelZoom:false,worldCopyJump:true}).setView([25,0],2);
      const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
      tiles.on("tileerror",()=>{fallback.hidden=false;fallback.textContent="Some map tiles could not load. You can still explore the events below.";});
      pins=L.layerGroup().addTo(map);
      fallback.hidden=true;
    }catch(error){if(map)map.remove();map=null;pins=null;node.hidden=true;fallback.hidden=false;}
  }
  const render=()=>{
    const term=(query?.value||"").trim().toLowerCase();
    const selected=records.filter(record=>{
      const d=record.dataset;
      const yearValue=year?.value||"";
      const yearMatches=yearValue==="recent"?Number(d.year)>=recentStart:!yearValue||d.year===yearValue;
      const show=yearMatches&&(!category?.value||d.category===category.value)&&(!member?.value||d.members.split(" ").includes(member.value))&&(!era?.value||d.era===era.value)&&(!term||record.textContent.toLowerCase().includes(term));
      record.hidden=!show;return show;
    });
    root.querySelector('[data-stat="events"]').textContent=selected.length;
    root.querySelector('[data-stat="countries"]').textContent=new Set(selected.map(r=>r.dataset.country)).size;
    root.querySelector('[data-stat="continents"]').textContent=new Set(selected.map(r=>r.dataset.continent)).size;
    root.querySelector("[data-conference-no-results]").hidden=selected.length>0;
    if(!map||!pins)return;
    pins.clearLayers();
    const groups=new Map();
    for(const record of selected){
      const d=record.dataset,lat=Number(d.lat),lng=Number(d.lng);
      if(!d.lat||!d.lng||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)continue;
      const key=lat+","+lng;
      if(!groups.has(key))groups.set(key,{lat,lng,records:[]});
      groups.get(key).records.push(record);
    }
    const points=[];
    for(const g of groups.values()){
      const group=g.records,count=group.length,multiple=count>1;
      const color=multiple?"#0E2238":group[0].dataset.color||"#127A70";
      const safeColor=/^#[0-9a-f]{6}$/i.test(color)?color:"#127A70";
      const dot='<span class="engagement-marker-dot'+(multiple?' engagement-marker-multiple':'')+'" style="--pin-color:'+safeColor+'">'+(multiple?count:'')+'</span>';
      const icon=L.divIcon({className:"engagement-map-marker",html:dot,iconSize:[38,38],iconAnchor:[19,19],tooltipAnchor:[0,-10]});
      const label=multiple?group[0].dataset.city+" — "+count+" events":group[0].dataset.name;
      const marker=L.marker([g.lat,g.lng],{icon,keyboard:true,alt:label,riseOnHover:true}).addTo(pins);
      marker.bindTooltip(makePreview(group),{className:"engagement-map-tooltip",direction:"top",opacity:1,offset:[0,-4]});
      const activate=()=>{marker.closeTooltip();openGroup(group,marker.getElement())};
      marker.on("click",activate);
      const markerNode=marker.getElement();
      if(markerNode){
        markerNode.setAttribute("role","button");markerNode.setAttribute("aria-label",label);
        markerNode.addEventListener("focus",()=>marker.openTooltip());
        markerNode.addEventListener("blur",()=>marker.closeTooltip());
        markerNode.addEventListener("keydown",event=>{if(event.key===" "){event.preventDefault();activate();}});
      }
      points.push([g.lat,g.lng]);
    }
    if(points.length===1)map.setView(points[0],5);
    else if(points.length>1)map.fitBounds(points,{padding:[45,45],maxZoom:5});
    else map.setView([25,0],2);
  };
  const controls=root.querySelector("[data-conference-controls]");
  if(controls){
    controls.hidden=false;
    [year,member,era,category].forEach(control=>control?.addEventListener("change",render));
    query?.addEventListener("input",render);
    root.querySelector("[data-conference-reset]")?.addEventListener("click",()=>{
      [member,era,category,query].forEach(control=>{if(control)control.value=""});
      if(year)year.value="recent";
      render();
    });
  }
  render();
})();
