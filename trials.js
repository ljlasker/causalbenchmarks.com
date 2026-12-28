"use strict";
const trialLibrary = (() => {
 const items=atlas.library;
 const entries=Object.entries;
 const stages=a=>Object.keys(a.stages);
 const rows=a=>entries(a.stages).flatMap(([stage,s])=>entries(s.fits).map(([m,fit])=>({stage,m,fit})));
 const total=items.reduce((n,a)=>n+rows(a).length,0);
 const groups=[...new Set(items.map(a=>a.group))];
 const available=items.filter(a=>stages(a).length).length;
 const modelNames={
   household_fixed_effects:"Household FE",household_fe:"Group fixed effects",target_trial_style:"Trial-style analysis",
   g_computation:"G-computation",overlap_weighting:"Overlap weighting",entropy_balancing:"Entropy balancing",
   binary_cf_dml:"Cross-fit DML",cf_dml:"Cross-fit DML",gps_ipw:"GPS weighting",tmle:"TMLE",
   partialling:"Partialling out",day1_rich:"Day 1 · rich OLS",survey_rich:"Survey · rich OLS",two_day_rich:"Two days · rich OLS",
   two_day_mean:"Two-day mean",regression_calibration:"Regression calibration",joint_replicate_iv:"Joint replicate IV",
   full_adjusted:"Adjusted",full_unadjusted:"Unadjusted",eligible_adjusted:"Adjusted",eligible_iptw:"IPTW",eligible_aipw:"AIPW"
 };
 const model=m=>{
   const root=m.replace(/^(substitution_|transport_)/,"").replace(/^cont_/,"").replace(/^svy_/,"");
   const title=modelNames[root]||methods[root]?.[0]||root.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
   return (m.startsWith("cont_")||m.startsWith("transport_")?"Dose · ":"")+(m.includes("svy_")?"Survey · ":"")+title;
 };
 const spread=m=>m.includes("multiverse");
 const digits=x=>Math.abs(x)<.025?4:Math.abs(x)<1?3:2;
 const num=(x,n=digits(x))=>x==null?"–":(Math.abs(x)>9999||x!==0&&Math.abs(x)<.0001)?x.toExponential(2):fmt(x,n);
 const interval=([v,l,h],n)=>num(v,n)+(l==null?"":` [${num(l,n)}, ${num(h,n)}]`);
 const reference=a=>!stages(a).length?"Unavailable":a.refText?"Direction only":a.ref[1]==null?"Point target":direction(a,a.ref)?"Directional":"Includes null";
 const direction=(a,[,lo,hi])=>lo>Number(a.ratio)?1:hi<Number(a.ratio)?-1:0;
 const note=a=>a.group.startsWith("Cochrane")?a.source.split(" · ")[0]+" · "+a.scale+" "+num(a.ref[0]):a.sample;
 let current,stage,method,byMethod=false,query="",group="all",status="all",matched=[],shown=[];
 function matches(a){
   if(group==="Stadelmaier"?!a.group.startsWith("Stadelmaier "):group!=="all"&&group!==a.group)return false;
   if(status==="scale"?!stages(a).length||!a.comparable:status==="separate"?a.comparable||!stages(a).length:status!=="all"&&status!==reference(a))return false;
   const haystack=[a.name,a.group,a.sample,a.source,a.scale,a.note,...stages(a)].join(" ").toLowerCase();
   return query.toLowerCase().trim().split(/\s+/).every(word=>haystack.includes(word));
 }
 function render(){
   const [,id,collection]=location.hash.split("/");
   if(id==="collection"&&["stadelmaier","cochrane","rct-duplicate"].includes(collection)){
     query="";status="all";group="all";
     group=collection==="stadelmaier"?"Stadelmaier":groups.find(g=>g.toLowerCase().startsWith(collection+" "));
   }
   current=items.find(a=>a.id===id)||items.find(a=>a.id==="nutrition-post_nuts_ldl");
   if(id==="collection")current=items.find(matches)||current;
   if(!matches(current)){query="";group="all";status="all"}
   stage=stages(current)[0];method=null;byMethod=false;
   main.innerHTML=`<div class="wrap libHead"><div>
    <h1>Trial library</h1><p>Each entry compares one exposure and outcome. Several methods and samples can share the same trial reference.</p>
    <a href="#surveys/external" class="link libraryLink">Direction of effect across ${Object.keys(atlas.external.samples).length} survey samples ${icon("arrow")}</a></div>
    <div class="libTotals"><div><b>${count(total)}</b>Method comparisons</div><div><b>${available}</b>Entries with results</div><div><b>${items.length-available}</b>Unavailable</div></div></div>
    <div class="wrap libBody"><aside class="panel libraryNav">
    <div class="libTools">${search("trialSearch",query,"Search trials and outcomes")}
    ${choose("collection","Collection",{all:"All collections",Stadelmaier:"Stadelmaier (all 21)",...Object.fromEntries(groups.map(g=>[g,g+" ("+items.filter(a=>a.group===g).length+")"]))},group)}
    ${choose("trialStatus","Reference filter",{all:"All reference types",Directional:"Trial interval excludes null","Includes null":"Trial interval includes null","Point target":"Point targets only","Direction only":"Direction only (no point)",scale:"Shared numerical scale",separate:"Separate scales or contrasts",Unavailable:"Unavailable in MEPS"},status)}
    <div class="heading"><span id="libCount" aria-live="polite"></span><button class="link" data-lib="reset">Reset</button></div></div>
    <div id="libList"></div><div id="libMobile"></div>
    <button class="link libAll" data-lib="all">${icon("save")} Export filtered entries</button>
    </aside><article id="libView" class="panel"></article></div>`;
   list(true);
 }
 function list(scroll=false){
   matched=items.filter(matches);
   if(!matched.includes(current)){current=matched[0];stage=null;method=null;byMethod=false}
   $("#libCount").textContent=matched.length+" of "+items.length+" entries";
   $("#libList").innerHTML=groups.map(g=>{
     const set=matched.filter(a=>a.group===g);
     return !set.length?"":`<h3>${esc(g)} <span>${set.length}</span></h3>`+set.map(a=>`<button data-lib="open" data-key="${esc(a.id)}" aria-pressed="${a===current}">
       ${esc(a.name)}<small>${esc(note(a))} · ${rows(a).length||"No"} estimates</small></button>`).join("");
   }).join("");
   $("#libMobile").innerHTML=current?choose("libChoice","Select comparison",Object.fromEntries(matched.map(a=>[a.id,a.name+" · "+note(a)])),current.id):"";
   $('[data-lib="all"]').disabled=!matched.length;
   if(scroll){
     const b=$('#libList [aria-pressed="true"]');if(b)$("#libList").scrollTop=Math.max(0,b.offsetTop-125);
   }else $("#libList").scrollTop=0;
   detail();
 }
 function detail(){
   const a=current,view=$("#libView");
   if(!a){view.innerHTML='<div class="libEmpty"><h2>No matching entries</h2><p>Try another outcome or reset the filters.</p><button class="button" data-lib="reset">Reset filters</button></div>';return}
   if(location.hash!=="#trials/"+a.id)history.replaceState(null,"","#trials/"+a.id);
   const all=rows(a),names=stages(a),models=[...new Set(all.map(r=>r.m))];
   if(!names.includes(stage))stage=names[0];
   if(!models.includes(method))method=models[0];
   shown=all.filter(r=>byMethod?r.m===method:r.stage===stage);
   const source=a.source.split("; ").map(t=>t.startsWith("https://doi.org/")?`<a href="${esc(t)}" target="_blank" rel="noopener">${esc(t.slice(16))} ${icon("open",13)}</a>`:esc(t)).join(" · ");
   const meta=`<div class="libMeta"><p>${esc(a.note)}</p>${source?`<p>Source: ${source}</p>`:""}
    ${a.original?`<p>Published estimate: <strong>${interval(a.original,3)}</strong></p>`:""}</div>`;
   const top=`<div class="heading libTop"><div class="kicker">${esc(a.group)}</div><div class="arrows">
   ${matched.indexOf(a)+1} / ${matched.length}
   <button data-lib="prev" aria-label="Previous comparison" class="square">${icon("left")}</button>
   <button data-lib="next" aria-label="Next comparison" class="square">${icon("right")}</button></div></div>
   <h2>${esc(a.name)}</h2>`;
   if(!all.length){
     view.innerHTML=top+`<div class="libWarning">MEPS did not support this comparison. No effect was estimated.</div>`+meta;
     return;
   }
   const options=byMethod?Object.fromEntries(models.map(k=>[k,model(k)])):Object.fromEntries(names.map(k=>[k,k]));
   const detail=byMethod?"Only samples with an estimate for this method are shown.":a.stages[stage].detail;
   const shared=a.comparable;
   const cls=reference(a);
   view.innerHTML=top+`<p class="libScale">${esc(a.sample)} · ${esc(a.scale)}</p>
    ${!shared?`<div class="libWarning">Different measures or contrasts. The trial is shown separately; do not compare magnitudes.</div>`:""}
    <div class="libRef"><strong>${a.original&&shared?"Mapped target":"Trial reference"}</strong>
    <b>${esc(a.refText||interval(a.ref,digits(a.ref[0])))}</b><span>${cls==="Direction only"?cls:cls==="Point target"?"Point only":cls==="Directional"?"CI excludes null":"CI includes null"}</span></div>
    <details class="libInfo"><summary>Comparison notes &amp; sources${a.original?" · Published "+interval(a.original,3):""}</summary>${meta}</details>
    <div class="libSwitch">${names.length>1?`<div class="switch"><button data-lib="models" aria-pressed="${!byMethod}">Compare methods</button><button data-lib="samples" aria-pressed="${byMethod}">Compare samples</button></div>`:""}
    <button data-lib="csv" class="button small">${icon("save")} CSV</button></div>
    ${names.length>1?choose("libStage",byMethod?"Fixed method":"Sample or analysis",options,byMethod?method:stage):`<strong>${esc(stage)}</strong>`}
    ${detail?`<p class="libDesc">${esc(detail)}</p>`:""}
    ${forest(a)}
    <div class="libEnd"><span>Select a row for sample size and precision.</span>${a.fig?figLink(a.fig,"Related figure "+a.fig):""}</div>`;
 }
 function forest(a){
   const log=a.ratio,trans=x=>log?Math.log(x):x,inv=x=>log?Math.exp(x):x;
   const t=trans(a.ref[0]),n=a.comparable?digits(a.ref[0]):4;
   const data=shown.map(r=>r.fit);
   if(a.comparable)data.push(a.ref);
   const values=data.flatMap(x=>x.slice(0,3)).filter(x=>x!=null).map(trans);
   // Cap only the display of extreme ratio intervals; every number stays available.
   let lo=Math.min(0,...values),hi=Math.max(0,...values);
   if(log){lo=Math.max(-Math.log(100),lo);hi=Math.min(Math.log(100),hi)}
   const pad=(hi-lo||1)*.065;
   lo-=pad;hi+=pad;
   const pos=x=>Math.max(0,Math.min(100,100*(x-lo)/(hi-lo)))+"%";
   const cropped=values.some(v=>v<lo||v>hi);
   const range=shown.some(r=>spread(r.m));
   const row=(label,[v,l,h],idx,band)=>{
     const ref=idx===null;
     const x=trans(v),left=trans(l??v),right=trans(h??v);
     const bar=`<span class="libPlot" aria-hidden="true"><i style="left:${pos(0)}"></i>
       ${a.comparable?`<i class="targetLine" style="left:${pos(t)}"></i>`:""}
       <span class="libWhisker" style="left:${pos(left)};right:calc(100% - ${pos(right)})"></span>
       ${left<lo?'<b class="truncLeft">‹</b>':""}${right>hi?'<b class="truncRight">›</b>':""}
       ${x<lo||x>hi?"":`<span class="libPoint" style="left:${pos(x)}"></span>`}</span>`;
     const tag=ref?"div":"button";
     return `<${tag} class="libRow ${ref?"libTrial":band?"libSpread":""}" ${ref?"":'data-lib="inspect" data-key="'+idx+'"'}><span>${esc(label)}${band?" *":""}</span>${bar}<span>${interval([v,l,h],n)}</span></${tag}>`;
   };
   return `<div class="libChart"><div class="libRow libLabels"><span>${byMethod?"Sample":"Method"} · ${shown.length}</span><span>${log?"Log axis":"Linear axis"} · null = ${Number(log)}</span><span>Estimate [95% CI]</span></div>
     ${a.comparable?row(a.original?"Mapped target":"Trial reference",a.ref,null):""}
     ${shown.map((r,i)=>row(byMethod?r.stage:model(r.m),r.fit,i,spread(r.m))).join("")}
     <div class="libRow libAxis"><span></span><span>${[0,.25,.5,.75,1].map(z=>`<i style="left:${z*100}%">${num(inv(lo+(hi-lo)*z),Math.max(1,Math.min(5,1-Math.floor(Math.log10((hi-lo)/4)))))}</i>`).join("")}</span><span></span></div>
     ${range?"<p>* Multiverse median and specification range, not a confidence interval.</p>":""}
     ${cropped?"<p>Arrows mark values beyond the displayed range. The numerical columns are not truncated.</p>":""}
     </div>`;
 }
 function inspect(r){
   const a=current,[v,l,h,n]=r.fit;
   const dir=direction(a,r.fit);
   const description=dir>0?"Above null":dir<0?"Below null":"Includes null";
   show(`<div class="explain"><div class="kicker">${esc(a.name)}</div><h2>${esc(model(r.m))}</h2>
    <p>${esc(a.sample)} · ${esc(r.stage)}</p><dl>
    <dt>Analytic N</dt><dd>${count(n)}</dd><dt>Estimate</dt><dd>${num(v,6)}</dd>
    <dt>${spread(r.m)?"Specification range":"95% CI"}</dt><dd>${num(l,6)} to ${num(h,6)}</dd>
    <dt>Interval</dt><dd>${description}</dd><dt>Reference</dt><dd>${esc(a.refText||interval(a.ref,5))}</dd>
    ${a.comparable?`<dt>Contains target point</dt><dd>${l<=a.ref[0]&&h>=a.ref[0]?"Yes":"No"}</dd>`:""}
    </dl><p>${esc(a.scale)}. ${a.comparable?"Including the target is not evidence of equivalence.":"Different contrasts; no magnitude score."}</p><p>${esc(a.stages[r.stage].detail)}</p></div>`);
 }
 function exportRows(set,onlyView){
   const csv=[["id","collection","comparison","sample","scale","source","reference_class","shared_scale","target","target_low","target_high","published","published_low","published_high","stage","method","estimate","low","high","n","interval_type","note","stage_note"]];
   for(const a of set){
     const prefix=[a.id,a.group,a.name,a.sample,a.scale,a.source,reference(a),a.comparable&&!!stages(a).length,a.refText||a.ref[0],...a.ref.slice(1),...(a.original||[null,null,null])];
     if(!stages(a).length)csv.push([...prefix,...Array(7).fill(null),a.note,null]);
     for(const r of (onlyView?shown:rows(a)))csv.push([...prefix,r.stage,r.m,...r.fit,spread(r.m)?"Specification range":"95% CI",a.note,a.stages[r.stage].detail]);
   }
   download(csv);
 }
 document.addEventListener("input",e=>{if(e.target.id==="trialSearch"){query=e.target.value;list()}});
 document.addEventListener("change",e=>{
   const {id,value}=e.target;
   if(id==="collection"){group=value;list()}
   if(id==="trialStatus"){status=value;list()}
   if(id==="libChoice"){current=matched.find(a=>a.id===value);method=stage=null;byMethod=false;detail()}
   if(id==="libStage"){if(byMethod)method=value;else stage=value;detail();$("#libStage").focus({preventScroll:true})}
 });
 document.addEventListener("click",e=>{
   const b=e.target.closest("[data-lib]");if(!b)return;
   const {lib:action,key}=b.dataset;
   if(action==="reset"){query="";group=status="all";render();return}
   if(action==="all")return exportRows(matched,false);
   if(action==="csv")return exportRows([current],true);
   if(action==="inspect")return inspect(shown[+key]);
   if(action==="models"||action==="samples"){
     byMethod=action==="samples";detail();$('[data-lib="'+action+'"]').focus({preventScroll:true});return;
   }
   const i=matched.indexOf(current);
   current=action==="open"?matched.find(a=>a.id===key):matched[(i+matched.length+(action==="next"?1:-1))%matched.length];
   byMethod=false;stage=method=null;
   document.querySelectorAll("#libList button").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.key===current.id)));
   $("#libChoice").value=current.id;
   detail();
   const active=$('#libList [aria-pressed="true"]');
   if(action!=="open"){
     const list=$("#libList");
     if(active.offsetTop<list.scrollTop||active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=Math.max(0,active.offsetTop-42);
     $('[data-lib="'+action+'"]').focus({preventScroll:true});
   }
   if($("#libView").getBoundingClientRect().top<0)$("#libView").scrollIntoView({block:"start"});
 });
 return {render,total};
})();
function trials(){trialLibrary.render()}
