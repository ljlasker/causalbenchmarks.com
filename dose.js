"use strict";
function doseView(){
 const [,,,suite,cell]=location.hash.split("/");
 const within=location.hash.split("/")[2]==="within";
 const data=atlas.dose;
 const field=within?"within":"external";
 const list=data[field];
 const specific=within&&list.find(r=>r.source_suite===suite&&r.cell===cell);
 const label={
   post_nuts_ldl:"Nuts → LDL",post_nuts_tc:"Nuts → total cholesterol",post_nuts_trig:"Nuts → triglycerides",
   post_protein_lbm_low:"Protein → lean mass, lower intake",post_protein_lbm_high:"Protein → lean mass, higher intake",
   post_calcium_total_bmd:"Calcium → total BMD",post_calcium_spine_bmd:"Calcium → spine BMD",
   heldout_vitd_25ohd:"Vitamin D → 25(OH)D",heldout_folate_serum:"Folic acid → serum folate",
   heldout_b12_serum:"B12 → serum B12",heldout_b12_mma:"B12 → methylmalonic acid",heldout_zinc_serum:"Zinc → serum zinc",
   objective_bp_vitc_sbp:"Vitamin C → systolic BP",objective_bp_vitc_dbp:"Vitamin C → diastolic BP",
   objective_bp_magnesium_sbp:"Magnesium → systolic BP",objective_bp_magnesium_dbp:"Magnesium → diastolic BP",
   objective_bp_calcium_sbp:"Calcium → systolic BP",objective_bp_calcium_dbp:"Calcium → diastolic BP"
 };
 const panels=within?{
   all:"All dose comparisons",nonprogram:"Excluding assigned coverage",program:"Assigned coverage only",
   supported:"Arm interval excludes zero",clean:"Restricted sample",nepal:"Nepal substudy"
 }:{
   core:"Six core targets · 17 surveys",surveys:"All 15 targets · 17 surveys",Main:"Nine pooled targets",
   Transport:"Trial-matched populations",Candidates:"Six pooled candidates","Post-Cochrane":"Post-Cochrane targets",
   "Post-analogue":"Post-Cochrane trial analogues","Supplement BP":"Supplements and blood pressure",
   Biomarkers:"Vitamin D and folate",B12:"Vitamin B12",Zinc:"Zinc",Profiles:"Biomarker subgroups",
   limited:"Core · omit collinear designs",block:"Core · rich without dietary controls"
 };
 if(specific)panels.cell="Selected comparison";
 const sel={panel:specific?"cell":within?"all":"core",method:within&&!specific?"Cross-fit AIPW":"*",target:"*",scheme:"*"};
 const blocks=data.controls.filter(r=>r.family==="Surveys"&&r.sensitivity==="diet_block_removed"&&/^bench_(sfa|sodium|potassium)_/.test(r.effect_id));
 function panelRows(){
   const p=sel.panel;
   if(p==="block")return blocks.map(r=>({...r,target:r.effect_id}));
   return list.filter(r=>within?(
     p==="all"||p==="cell"&&r.source_suite===suite&&r.cell===cell||p==="nonprogram"&&r.family!=="Program coverage"||
     p==="program"&&r.family==="Program coverage"||p==="supported"&&r.supported==="True"||
     p==="clean"&&r.clean==="True"||p==="nepal"&&r.source_suite==="nepal_trial"
   ):p==="core"||p==="limited"?r.family==="Surveys"&&r.tier==="core"&&(p!=="limited"||!r.sensitivity):
     p==="surveys"?r.family==="Surveys":r.family===p);
 }
 const methodName=k=>within?k:methods[k]?.[0]||k;
 const targetName=k=>within?k:targets[k]||label[k]||k;
 const weights={survey:"Survey weighted",unweighted:"Unweighted",raked:"Raked",maic:"MAIC",eligible:"Eligible"};
 const first=within?"Prevalence":"Scaled split", second=within?"Mean shift":"Direct dose";
 main.innerHTML=section("Does modeling dose help?",within?
   "Keep the fitted high–low contrast. Change how it predicts the difference between randomized arms.":
   "Compare a scaled high–low contrast with a continuous slope on the same records, with identical controls and weights.")+`
   <div class="wrap doseView">
   <div class="doseTabs"><a href="#methods/dose" aria-current="${!within}">Survey benchmarks</a>
   <a href="#methods/dose/within" aria-current="${within}">Within trials</a></div>
   <article class="panel"><div id="doseFilters"></div><div id="doseSummary" aria-live="polite"></div>
   <div class="doseLinks"><a class="link" href="files/supplement.pdf#page=${data.pages.S15}">Methods · S15 ${icon("open")}</a>
   <a class="link" download href="files/dose_recovery.zip">Code &amp; results ${icon("save")}</a>
   ${within?'<a class="link" download href="files/nepal_thresholds.csv">Nepal thresholds</a>':""}</div></article>
   <div class="heading"><h2>Matched estimates</h2>${saveBtn()}</div>
   <div id="doseRows"></div></div>`;
 let page=0,active=[];
 function option(k,name,options){
    return `<label>${name}<select id="dose-${k}">${Object.entries(options).map(([v,t])=>`<option value="${esc(v)}" ${sel[k]===v?"selected":""}>${esc(t)}</option>`).join("")}</select></label>`;
 }
 function update(){
   const group=panelRows();
   const target=within?"trial":"target";
   const pick=(k,name,col,describe,rows)=>{
     const opts=Object.fromEntries([...new Set(rows.map(r=>r[col]))].sort().map(v=>[v,describe(v)]));
     if(!Object.hasOwn(opts,sel[k]))sel[k]="*";
     return option(k,name,{"*":"All",...opts});
   };
   let filters=option("panel","Comparison set",panels)+pick("target",within?"Trial":"Target",target,targetName,group);
   let matches=group.filter(r=>sel.target==="*"||r[target]===sel.target);
   if(!within){
      filters+=pick("scheme","Weights","scheme",k=>weights[k]||k,matches);
      matches=matches.filter(r=>sel.scheme==="*"||r.scheme===sel.scheme);
   }
   filters+=pick("method","Estimator","method",methodName,matches);
   $("#doseFilters").innerHTML=filters;
   active=matches.filter(r=>sel.method==="*"||r.method===sel.method).map(r=>{
     const t=Number(within?r.assignment:r.trial), x=Number(within?r.prevalence:r.split),y=Number(within?r.dose:r.direct);
     const a=Math.abs(x-t),b=Math.abs(y-t),m=.5*Math.abs(t);
     return {r,x,y,t,closer:a-b>1e-9*Math.max(1,a+b),point:[a<=m,b<=m],pass:within?
       [r.old_paired_band==="True",r.new_paired_band==="True"]:[a+Number(r.split_hw)<=m,b+Number(r.direct_hw)<=m],
       known:!within||r.old_paired_band!==""};
   });
   const n=active.length;
   const known=active.filter(v=>v.known);
   const metric=(title,k,arr)=>{
     const lines=[first,second].map((name,i)=>{
       const num=arr.filter(v=>v[k][i]).length;
       return `<div><span>${name}</span><i><b style="width:${100*num/arr.length}%"></b></i><strong>${count(num)} / ${count(arr.length)}</strong></div>`;
     });
     return `<section><h3>${title}</h3>${arr.length?lines.join(""):"<p>No eligible intervals in this selection.</p>"}</section>`;
   };
   $("#doseSummary").innerHTML=`<div class="doseLead"><strong>${count(active.filter(v=>v.closer).length)} <span>/ ${count(n)}</span></strong><p>estimates moved closer to the ${within?"arm difference":"trial target"}</p></div>
     <div class="doseMetrics">${metric("Point inside ±50%","point",active)}${metric(within?"Paired recovery":"Entire 95% CI inside ±50%","pass",known)}</div>
     <p class="note">${within?"Paired recovery accounts for shared participants. The paired recovery metric uses the original AIPW subset. See direction recovery for intervals across methods. Coverage includes assignment by construction. The restricted sample excludes coverage, weak or small groups, sparse events and alternate coding.":"Both estimates use trial units. The split interval includes uncertainty in the dose gap. Both models exclude covariates that duplicate saturated-fat intake. Survey rows and pooled results overlap."} Counts describe correlated estimates, not independent trials.</p>`;
   const columns=Object.keys(active[0].r);
   exportData=[columns,...active.map(({r})=>columns.map(k=>r[k]))];
   page=0;
   draw();
 }
 function draw(){
   const num=x=>fmt(+x,3);
   const estimate=(v,lo,hi)=>`${num(v)}${lo===""?"":`<small>${num(lo)} to ${num(hi)}</small>`}`;
   const list=active.slice(page*12,page*12+12).map(({r,x,y,t,closer,pass,known})=>{
     const name=within?r.marker+" → "+r.outcome:targetName(r.target);
     const sub=within?[r.trial,r.contrast,r.unit,"ID "+r.cell]:[r.dataset,r.effect_id!==r.target?r.effect_id.split("_").pop():"",weights[r.scheme]||r.scheme];
     return `<tr><th scope="row">${esc(name)}<small>${esc(sub.filter(Boolean).join(" · "))}</small><small>${esc(methodName(r.method))} · n = ${count(+r.n)}</small></th>
     <td>${within?estimate(t,r.trial_lo,r.trial_hi):num(t)}</td>
     <td>${within?estimate(x,r.lo,r.hi):estimate(x,x-r.split_hw,x+Number(r.split_hw))}</td>
     <td>${within?estimate(y,r.linear_lo,r.linear_hi):estimate(y,y-r.direct_hw,y+Number(r.direct_hw))}</td>
     <td>${known?(pass[0]&&pass[1]?"Both":pass[0]?first:pass[1]?second:"Neither"):"Not assessed"}<small>${closer?"Closer":Math.abs(y-t)>Math.abs(x-t)+1e-9?"Farther":"Tied"}</small></td></tr>`;
   });
   $("#doseRows").innerHTML=`<div class="panel doseTable" tabindex="0"><table><thead><tr><th>Comparison</th><th>${within?"Assignment":"Target"}</th><th>${first}</th><th>${second}</th><th>${within?"Paired recovery":"Full recovery"}</th></tr></thead>
   <tbody>${list.join("")}</tbody></table></div><div class="dosePager"><span>${1+page*12}–${page*12+list.length} of ${count(active.length)}</span>
   <button class="square" aria-label="Previous estimates" id="dosePrev" ${page?"":"disabled"}>${icon("left")}</button>
   <button class="square" aria-label="Next estimates" id="doseNext" ${(page+1)*12>=active.length?"disabled":""}>${icon("right")}</button></div>`;
   for(const [key,step] of [["#dosePrev",-1],["#doseNext",1]])$(key).onclick=()=>{page+=step;draw();$("#doseRows").scrollIntoView({block:"start"})};
 }
 $("#doseFilters").onchange=e=>{
   const key=e.target.id.slice(5);
   sel[key]=e.target.value;
   if(key==="panel"){sel.target="*";sel.scheme="*";sel.method=within?"Cross-fit AIPW":"*"}
   update();$("#dose-"+key).focus({preventScroll:true});
 };
 update();
}
