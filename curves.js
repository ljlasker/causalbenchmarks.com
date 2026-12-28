"use strict";
const curveBank=Object.create(null);
const contrastNotes={
 sodium:"The benchmark changes sodium intake over time. A high versus low recall contrast also changes the mix of foods. Per-gram scaling cannot supply duration or adherence.",
 potassium:"Supplementation assigns potassium. Recalled dietary potassium tracks foods, other nutrients and health behaviors. Equal milligrams do not make these the same treatment.",
 sfa:"In a feeding trial, increasing saturated fat displaces a specified energy source. A higher recalled share does not fix what it replaced. Diet controls change that comparison.",
 fiber:"Total dietary fiber is a proxy for soluble fiber. The trial reference assumes a soluble fraction of 0.27. Neither that conversion nor a common unit identifies the same intervention.",
 omega3:"A gram from recalled food intake is not an assigned supplement dose. Exposure range, duration and baseline triglycerides can differ."
};
function contrastNote(k){
 return contrastNotes[k.split("_")[1]]||"This is a descriptive dietary association. No commensurate randomized benchmark is assigned.";
}
function curveSummary(rows){
 const q=p=>{
  const at=(rows.length-1)*p, i=Math.floor(at);
  return rows[i][0]+(at-i)*(rows[Math.ceil(at)][0]-rows[i][0]);
 };
 return rows.length?{median:q(.5),low:q(.05),high:q(.95),positive:rows.filter(r=>r[1]>0).length,negative:rows.filter(r=>r[2]<0).length}:null;
}
function curveView(){
 const {items,labels,keys}=atlas.curves;
 const wanted=location.hash.split("/")[2];
 const k=Object.hasOwn(items,wanted)?wanted:"bench_sodium_sbp";
 const item=items[k], trial=item.trial;
 const titles=Object.fromEntries(Object.keys(items).sort().map(id=>[id,targets[id]||items[id].exposure+" / "+items[id].outcome]));
 main.innerHTML=section("Which specifications belong together?","Compare a broad set of choices with models fitted on exactly the same people. Tightening the question can narrow a curve without bringing it closer to a trial.")+`
 <div class="wrap panel pad rp cv"><div class="cvQuestion">${choose("cvQuestion","Research question",titles,k)}</div>
 <p><strong>${esc(item.exposure)} · ${esc(item.outcome)}</strong></p>
 <div class="rpMeta"><b>${trial==null?"No trial comparison":"Trial reference: "+fmt(trial,3)+" "+esc(atlas.replication.groups.find(g=>g.p==="shared"&&g.e===k).unit)}</b><p>${contrastNote(k)}</p></div>
 <div id="cvData">Loading coefficients…</div>
 <details><summary>What cannot be estimated?</summary>
 <p>An age group with no exposure contrast, a treatment perfectly explained by controls or an outcome adjusted for its own definition cannot answer the intended question. The pipeline checks support, excludes outcome-derived controls and tests identification. Duplicate designs are counted once. Failed designs have no interpretable coefficient to plot.</p>
 <p>For this broad curve, the fit log records ${item.notEstimable} non-estimable fits and ${item.nonfinite} nonfinite exclusions. These counts do not include combinations skipped before fitting. A different population or substitution is a different question, not a mathematical impossibility.</p>
 <p><a class="link" href="https://www.pnas.org/doi/10.1073/pnas.2521917122">Auspurg (2025)</a> distinguishes justified from unjustified analyses. Here the broad grid maps sensitivity. The common-sample grid fixes rows, energy, cycle indicators and the exclusion of body controls. It does not assign treatment.</p></details>
 </div>`;
 $("#cvQuestion").onchange=()=>{location.hash="#methods/curves/"+$("#cvQuestion").value};
 const host=$("#cvData");
 function ready(){
  if(host!==$("#cvData"))return;
  const {choices,rows}=curveBank[k];
  const sets=[rows.filter(r=>r[4]<2),rows.filter(r=>r[4]===1),rows.filter(r=>r[4]===2)];
  const names=["Broad grid","Plausibility screen","Common sample"];
  let selected=0, filters=labels.map(()=>""), fitTrial=false;
  function draw(focus){
   const visible=sets[selected].filter(r=>filters.every((v,i)=>v===""||r[i+5]===Number(v)));
   const summary=curveSummary(visible);
   const human=v=>String(v).replaceAll("_"," ").replace("demographics ses","Demographics + SES");
   const values=r=>choices.map((a,i)=>a[r[i+5]]);
   const opts=labels.map((name,i)=>{
    const kept=new Set(sets[selected].map(r=>r[i+5]));
    const options=Object.fromEntries(choices[i].flatMap((v,j)=>kept.has(j)?[["v"+j,human(v)]]:[]));
    return `<div><small>${name}</small>${choose("cvF"+i,name,{"":"Any",...options},filters[i]===""?"":"v"+filters[i])}</div>`;
   });
   host.innerHTML=`<div class="cvSets">${sets.map((set,i)=>{
    const stats=curveSummary(set);
    return `<button id="cvSet${i}" aria-pressed="${i===selected}">${names[i]}<strong>${fmt(stats.median,3)}</strong><small>${count(set.length)} fits · P5–95 [${fmt(stats.low,3)}, ${fmt(stats.high,3)}]</small></button>`;
   }).join("")}</div>
   <p>${["These fits can change the population, diet contrast and covariates. The median describes analytic choices, not a single causal effect.","These 30 broad-grid fits keep all adults, energy adjustment, at least socioeconomic controls and no body controls. Analytic rows can still vary.","Nine separately fitted models cross three control sets with three age splines on the same "+count(item.common)+" participants."][selected]}</p>
   <div class="rpControls">${opts.join("")}</div>
   <div class="rpPages"><button class="button small" id="cvReset">Clear filters</button>${trial===null?"":`<button id="cvTrial" class="button small" aria-pressed="${fitTrial}">${fitTrial?"Fit models":"Include trial on axis"}</button>`}${summary?saveBtn():""}</div>
   <div aria-live="polite">${summary?`<strong>${count(visible.length)} fits · median ${fmt(summary.median,3)} · P5–95 [${fmt(summary.low,3)}, ${fmt(summary.high,3)}]</strong>
   <p>95% CIs above zero: ${count(summary.positive)} · below: ${count(summary.negative)} · include zero: ${count(visible.length-summary.positive-summary.negative)}. Models share observations. These counts are not independent tests.</p>`:"No fit has this combination. It may not be in this grid. Clear filters to start again."}</div>
   ${summary?`<div class="cvPlot">${curvePlot(visible,trial,fitTrial)}</div>
   <small>Ordered by estimate. Vertical lines: model 95% CIs. Dots: negative (red), positive (teal) or unresolved (gray) intervals. Gold: trial reference when on scale. The specification range is not a confidence interval.</small>
   <label class="cvRange">Inspect rank <input type="range" min="1" max="${visible.length}" value="${Math.ceil(visible.length/2)}" id="cvRank"></label>
   <div class="rpMeta" id="cvRead"></div>`:""}`;
   exportData=[["effect","grid","trial","estimate","ci_lo","ci_hi","n",...keys],...visible.map(r=>[k,names[selected],trial,...r.slice(0,4),...values(r)])];
   if(summary){
    const inspect=()=>{
     const j=Number($("#cvRank").value)-1,r=visible[j];
     $("#cvRead").innerHTML=`<strong>${count(j+1)} / ${count(visible.length)} · ${fmt(r[0],4)} [${fmt(r[1],4)}, ${fmt(r[2],4)}] · n = ${count(r[3])}</strong><p>${values(r).map((v,i)=>labels[i]+": "+esc(human(v))).join(" · ")}</p>`;
     $("#cvMarker").setAttribute("transform","translate("+(80+(j+.5)*800/visible.length)+",0)");
    };
    $("#cvRank").oninput=inspect;inspect();
   }
   sets.forEach((_,i)=>$("#cvSet"+i).onclick=()=>{selected=i;filters.fill("");draw("cvSet"+i)});
   labels.forEach((_,i)=>$("#cvF"+i).onchange=()=>{filters[i]=$("#cvF"+i).value.slice(1);draw("cvF"+i)});
   $("#cvReset").onclick=()=>{filters.fill("");draw("cvReset")};
   if(trial!==null)$("#cvTrial").onclick=()=>{fitTrial=!fitTrial;draw("cvTrial")};
   if(focus)$("#"+focus).focus({preventScroll:true});
  }
  draw();
 }
 if(curveBank[k])ready();
 else{
  const script=document.createElement("script");
  script.src="curves/"+k+".js";script.onload=ready;
  script.onerror=()=>{host.textContent="Could not load this question. Check the local curves folder."};
  document.head.append(script);
 }
}
function curvePlot(rows,trial,expand){
 const lower=Math.min(0,...rows.map(r=>r[1]),expand?trial:0),upper=Math.max(0,...rows.map(r=>r[2]),expand?trial:0);
 const y=v=>(24+260*(upper-v)/(upper-lower||1)).toFixed(2);
 const colors=["#b34435","#007165","#708089"],dots=["","",""];
 let ci="";
 rows.forEach(([v,l,h],i)=>{
  const x=(80+(i+.5)*800/rows.length).toFixed(2);
  ci+=`M${x} ${y(l)}V${y(h)}`;
  dots[h<0?0:l>0?1:2]+=`M${x} ${y(v)}h.02`;
 });
 return `<svg viewBox="0 0 905 312" role="img" aria-label="Sorted coefficients and 95% confidence intervals">
 ${Array.from({length:5},(_,i)=>{
  const tick=lower+(upper-lower)*i/4;
  return `<path d="M80 ${y(tick)}h800" stroke="#dce5e2"/><text x="70" y="${y(tick)}" dy="5" text-anchor="end">${fmt(tick,2)}</text>`;
 }).join("")}
 <path d="${ci}" stroke="#618296" opacity="${rows.length>150?.14:.58}" fill="none" stroke-width="${rows.length>150?.7:2}"/>
 <path d="M80 ${y(0)}h800" stroke="#364e56" stroke-dasharray="4 3"/>
 ${trial!==null&&trial>=lower&&trial<=upper?`<path d="M80 ${y(trial)}h800" stroke="#b37a13" stroke-width="2.5"/>`:""}
 ${dots.map((p,i)=>`<path d="${p}" stroke="${colors[i]}" stroke-width="${rows.length>150?3.2:8}" stroke-linecap="round"/>`).join("")}
 <path id="cvMarker" d="M0 12V296" stroke="#122f33" stroke-width="1.6"/></svg>`;
}
