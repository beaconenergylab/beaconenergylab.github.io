document.documentElement.classList.add("js");
const nav=document.querySelector(".main-nav"), toggle=document.querySelector(".menu-toggle");
if(nav&&toggle){const mq=matchMedia("(max-width:720px)");const sync=()=>{toggle.hidden=!mq.matches;if(!mq.matches){nav.classList.remove("open");toggle.setAttribute("aria-expanded","false")}};sync();mq.addEventListener("change",sync);toggle.addEventListener("click",()=>{const open=nav.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open))});const groups=[...nav.querySelectorAll("details")];groups.forEach(g=>g.addEventListener("toggle",()=>{if(g.open)groups.filter(other=>other!==g).forEach(other=>other.open=false)}));document.addEventListener("click",e=>{if(!nav.contains(e.target)&&!toggle.contains(e.target))groups.forEach(g=>g.open=false)});document.addEventListener("keydown",e=>{if(e.key==="Escape"){const opened=groups.find(g=>g.open);if(opened){opened.open=false;opened.querySelector("summary").focus()}else if(nav.classList.contains("open")){nav.classList.remove("open");toggle.setAttribute("aria-expanded","false");toggle.focus()}}})}
const form=document.querySelector("[data-filter]");
if(form){
  const records=[...document.querySelectorAll("[data-record]")],q=form.elements.namedItem("q"),type=form.elements.namedItem("type"),year=form.elements.namedItem("year"),researcher=form.elements.namedItem("researcher"),count=document.querySelector("[data-filter-count]"),clear=form.querySelector(".publication-clear"),isPublication=form.classList.contains("publication-filter");
  const params=new URLSearchParams(location.search);
  q.value=params.get("q")||"";
  for(const [control,key] of [[type,"type"],[year,"year"],[researcher,"researcher"]]){if(control&&[...control.options].some(o=>o.value===params.get(key)))control.value=params.get(key);}
  const normalize=v=>v.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"");
  const filter=()=>{
    const term=normalize(q.value),category=type?type.value:"",selectedYear=year?year.value:"",author=researcher?normalize(researcher.value):"";
    let shown=0;
    for(const r of records){
      const authors=(r.dataset.authors||"").split(",").map(normalize);
      const match=(!term||term.split(/\s+/).every(word=>normalize(r.textContent).includes(word)))&&(!category||r.dataset.type===category)&&(!selectedYear||r.dataset.year===selectedYear)&&(!author||authors.includes(author));
      r.hidden=!match;if(match)shown++;
    }
    document.querySelectorAll("[data-year-group]").forEach(g=>{const active=[...g.querySelectorAll("[data-record]")].filter(r=>!r.hidden).length;g.hidden=active===0;const c=g.querySelector(".publication-year-count");if(c)c.textContent=active+" publication"+(active===1?"":"s")});
    const empty=document.querySelector("[data-no-results]");if(empty)empty.hidden=shown!==0;
    if(count)count.textContent=isPublication?shown+" of "+records.length+" academic works":records.length?shown+" of "+records.length+" results":"";
    if(clear)clear.hidden=!(term||category||selectedYear||author);
  };
  form.addEventListener("submit",e=>{e.preventDefault();filter()});q.addEventListener("input",filter);
  for(const control of [type,year,researcher])if(control)control.addEventListener("change",filter);
  form.addEventListener("reset",()=>setTimeout(filter,0));filter();
}
document.addEventListener("click",async e=>{const b=e.target.closest("[data-copy-bibtex]");if(!b)return;const scope=b.closest(".publication-record, .publication-hero-links");const code=scope?.querySelector("[data-bibtex]");const status=scope?.querySelector(".copy-status");if(!code)return;try{await navigator.clipboard.writeText(code.textContent);if(status)status.textContent="Copied";}catch{const d=scope.querySelector(".publication-bibtex");if(d)d.open=true;if(status)status.textContent="Select and copy the citation below.";}});
/* Progressive enhancement: without JavaScript, all sections remain accessible. */
document.querySelectorAll("[data-profile-tabs]").forEach(root=>{
  const bar=root.querySelector(".profile-tab-bar");
  const tabs=[...bar.querySelectorAll(".profile-tab")];
  const panels=tabs.map(tab=>document.getElementById(tab.hash.slice(1)));
  if(!tabs.length||panels.some(p=>!p||!root.contains(p)))return;
  bar.setAttribute("role","tablist");
  tabs.forEach((tab,i)=>{tab.setAttribute("role","tab");tab.setAttribute("aria-controls",panels[i].id);panels[i].setAttribute("role","tabpanel");panels[i].tabIndex=0;});
  const activate=(i,focus=false,update=false)=>{
    tabs.forEach((tab,j)=>{const active=i===j;tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;panels[j].hidden=!active;});
    if(focus)tabs[i].focus();
    if(update)history.replaceState(null,"",tabs[i].hash);
  };
  const matchHash=()=>panels.findIndex(p=>"#"+p.id===location.hash||[...p.querySelectorAll("[id]")].some(el=>"#"+el.id===location.hash));
  root.setAttribute("data-tabs-ready","");
  activate(Math.max(0,matchHash()));
  tabs.forEach((tab,i)=>{
    tab.addEventListener("click",e=>{e.preventDefault();activate(i,true,true);});
    tab.addEventListener("keydown",e=>{let j=i;if(e.key==="ArrowRight")j=(i+1)%tabs.length;else if(e.key==="ArrowLeft")j=(i+tabs.length-1)%tabs.length;else if(e.key==="Home")j=0;else if(e.key==="End")j=tabs.length-1;else if(e.key!==" ")return;e.preventDefault();activate(j,true,true);});
  });
  window.addEventListener("hashchange",()=>{const i=matchHash();if(i>=0)activate(i);});
});

/* Same-page photo viewer; native dialog keeps focus inside and Escape closes. */
document.querySelectorAll("[data-member-photo-collage]").forEach(gallery=>{
  const dialog=gallery.querySelector(".member-photo-dialog"),full=gallery.querySelector(".member-photo-full"),caption=gallery.querySelector(".member-photo-caption"),date=gallery.querySelector(".member-photo-date");
  if(!dialog||typeof dialog.showModal!=="function"||!full||!caption||!date)return;
  const close=gallery.querySelector(".member-photo-close");let opener=null;
  gallery.querySelectorAll("[data-member-photo]").forEach(tile=>tile.addEventListener("click",event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();opener=tile;
    full.src=tile.href;full.alt=tile.dataset.alt||"";caption.textContent=tile.dataset.caption||"";date.textContent=tile.dataset.date||"";
    dialog.showModal();
  }));
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener("close",()=>{full.removeAttribute("src");if(opener)opener.focus();});
});

/* Homepage and member research-interest links select a matching project portfolio. */
const projectPortfolio=document.querySelector("[data-research-projects]");
if(projectPortfolio){
  const areaNames=[...document.querySelectorAll("[data-research-area-names] [data-area-id]")];
  const requested=new URLSearchParams(location.search).get("area")||location.hash.slice(1);
  const selected=areaNames.find(el=>el.dataset.areaId===requested);
  if(selected){
    let count=0;
    projectPortfolio.querySelectorAll("[data-project-areas]").forEach(card=>{
      const match=card.dataset.projectAreas.split(/\s+/).includes(requested);card.hidden=!match;if(match)count++;
    });
    const status=document.querySelector("[data-research-area-status]");
    status.querySelector("[data-research-area-label]").textContent=selected.textContent+" · "+count+" project"+(count===1?"":"s");
    status.hidden=false;
    document.querySelector("[data-research-area-empty]").hidden=count!==0;
  }
}

/* Decorative video: never force playback for reduced-motion or data-saving visitors. */
const heroVideo=document.querySelector("[data-hero-video]"),heroMotion=document.querySelector("[data-hero-motion]");
if(heroVideo&&heroMotion){
  const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
  const syncMotion=()=>{heroMotion.textContent=heroVideo.paused?"Play video":"Pause video";};
  const stopForPreference=()=>{heroVideo.pause();heroVideo.classList.remove("is-visible");heroMotion.hidden=true;};
  const startMotion=()=>{
    if(reduceMotion.matches||navigator.connection?.saveData){stopForPreference();return;}
    heroVideo.muted=true;heroVideo.defaultMuted=true;
    if(!heroVideo.getAttribute("src"))heroVideo.src=heroVideo.dataset.src;
    heroVideo.play().catch(()=>{heroMotion.hidden=false;syncMotion();});
  };
  heroVideo.addEventListener("playing",()=>{if(reduceMotion.matches){stopForPreference();return;}heroVideo.classList.add("is-visible");heroMotion.hidden=false;syncMotion();});
  heroVideo.addEventListener("pause",syncMotion);
  heroVideo.addEventListener("error",()=>{heroVideo.classList.remove("is-visible");heroMotion.hidden=true;});
  heroMotion.addEventListener("click",()=>{if(heroVideo.paused)startMotion();else heroVideo.pause();});
  reduceMotion.addEventListener("change",()=>{if(reduceMotion.matches)stopForPreference();else startMotion();});
  startMotion();
}
