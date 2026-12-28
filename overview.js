"use strict";

const pairSlugs=["stadelmaier","cochrane","rct-duplicate","wang-2026"];
const overviewMethods={
  multiverse:"Multiverse",unadjusted:"Unadjusted",ols_simple:"OLS-simple",ols_rich:"OLS-rich",
  psm:"PSM",iptw:"IPTW",aipw:"AIPW",target_trial:"Target-trial-style analysis",household_fe:"Household FE"
};
const overviewState={nulls:false,method:"multiverse"};

const sourceReferences=[
 ["Stadelmaier","https://doi.org/10.1186/s12916-025-03860-2","54 binary pairs","Pooled ratio of risk ratios","NHANES multiverse","13 dietary proxies"],
 ["Cochrane","https://www.cochrane.org/evidence/MR000034_how-similar-are-estimates-treatment-effectiveness-derived-randomised-controlled-trials-and","34 reviews","Pooled ratio of ratios","MEPS & NHEFS","Estimates for 17 comparisons"],
 ["RCT-DUPLICATE","https://doi.org/10.1001/jama.2023.4221","32 trial pairs","Point inside trial CI","MEPS","Drug and exposure definitions"]
];

function replicationPanel(){
 return `<section class="panel replication" aria-labelledby="repTitle">
   <div class="overviewTitle"><h2 id="repTitle">Published studies and public data</h2>
    <div class="switch" role="group" aria-label="Direction agreement">
     <button data-score="strict" aria-pressed="true">Strict direction</button>
     <button data-score="sign" aria-pressed="false">Point sign</button>
    </div>
   </div>
   <div id="repRows" aria-live="polite">${replicationRows("strict")}</div>
   <details class="repNotes"><summary>Which results are comparable?</summary>
    <p>The reanalysis uses the same summary data as each publication. Stadelmaier pooled the trial risk ratio divided by the cohort risk ratio. Cochrane pooled ratios across reviews. For RCT-DUPLICATE, 21 emulation estimates fell inside the trial interval. Counting two unavailable estimates as failures gives 21/32 (66%); omitting them gives 21/30 (70%).</p>
    <p>The same rule defines directional agreement in both columns. The underlying targets and samples differ, so the percentages are descriptive, not head-to-head comparisons.</p>
    <p><strong>Stadelmaier.</strong> The 13 NHANES comparisons use exposure proxies. They do not correspond one-to-one with the 13 directional pairs from the published cohorts. For the multiverse, the median gives the sign and the 5th to 95th percentiles give the range, not a sampling interval.</p>
    <p><strong>Cochrane.</strong> The 147 published pairs are scored separately from the pool of 34 reviews. The public-data comparisons draw on two of those reviews. Of 36 comparisons with estimates, 17 had directional trials. Those 17 contribute 231 method results, not 231 trials. Odds ratios and risk ratios can agree on direction without sharing a magnitude scale.</p>
    <p><strong>RCT-DUPLICATE.</strong> The public-data analysis uses one preferred estimate per drug and exposure definition. It does not use the original claims data. Of 39 scale-aligned configurations, 8 estimates fell inside the trial interval. Eighteen configurations had directional trials; none matched log-effect magnitude within 20%.</p>
   </details>
 </section>`;
}

function replicationRows(score){
 const d=atlas.reproductions;
 const ratio=([v,lo,hi],n)=>`<b>${fmt(v,n)}</b><small>[${fmt(lo,n)}, ${fmt(hi,n)}]</small>`;
 const rate=(n,total)=>`<b>${Math.round(100*n/total)}%</b><small>${n} / ${total}</small>`;
 const result=(n,total)=>`<b>${n} <span>/ ${total}</span></b><i><i style="width:${100*n/total}%"></i></i>`;
 const records=sourceReferences.map(([study,url,size,metric,sample,units],i)=>{
   const pairs=atlas.pairs[i].filter(r=>r.observed!=null&&r.trialClass!=="null-compatible");
   const extension=d.extensions[i];
   return `<div class="repLine">
     <div class="repSource"><a href="${url}" rel="noopener" target="_blank">${study} ${icon("open",13)}</a><small>${size}</small></div>
     <div class="repOriginal"><span>Published result</span>${i<2?ratio(d.published[i],2):rate(d.contained,d.total)}<small>${metric}</small></div>
     <div class="repRepro"><span>Reanalysis</span>${i<2?ratio(d.reproduced[i],3):rate(d.contained,d.total)}<small>${i<2?"Pooled ratio":Math.round(100*d.contained/d.estimable)+"% of "+d.estimable+" estimable pairs"}</small></div>
     <a class="repMatch" href="#pairs/${pairSlugs[i]}/direction"><span>Published pairs</span>${result(pairs.filter(r=>r[score]).length,pairs.length)}<small>Study pairs ${icon("right",13)}</small></a>
     <a class="repMatch repExt" href="#trials/collection/${pairSlugs[i]}"><span>Public data</span>${result(extension[score],extension.n)}<small>${sample} ${icon("right",13)}</small><small>${units}</small></a>
    </div>`;
 }).join("");
 return `<div class="repLine repHeader"><span>Study</span><span>Published result</span><span>Reanalysis</span><span>Published pairs</span><span>Public data</span></div>
   ${records}
   <p class="repCaption"><strong>${score==="strict"?"Strict direction":"Point sign"}.</strong> For trials whose intervals exclude the null, ${score==="strict"?"the observational 95% CI or multiverse range must exclude the null on the same side.":"the observational point estimate must fall on the same side of the null."} The direction columns use different samples and denominators. Brackets show 95% CIs.</p>`;
}

document.addEventListener("click",e=>{
 const b=e.target.closest("[data-score]");if(!b)return;
 document.querySelectorAll("[data-score]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
 $("#repRows").innerHTML=replicationRows(b.dataset.score);
});

function studyOverview(){
 return `<div class="overview">
   <section class="panel overviewPanel">
    <div class="overviewTitle"><h2>Published pairs, rescored</h2>
     <div class="switch" aria-label="Trial result">
      <button data-set="direction" aria-pressed="${!overviewState.nulls}">Directional</button>
      <button data-set="null" aria-pressed="${overviewState.nulls}">Includes null</button>
     </div>
    </div>
    <div id="publishedSummary" aria-live="polite">${publishedSummary()}</div>
   </section>
   <section class="panel overviewPanel">
    <div class="overviewTitle"><h2>Across datasets</h2>
     ${choose("overviewMethod","Method across datasets",Object.fromEntries(Object.keys(overviewMethods).map(m=>[m,methods[m][0]])),overviewState.method)}
    </div>
    <div id="datasetSummary" aria-live="polite">${datasetSummary()}</div>
   </section>
 </div>`;
}

function publishedSummary(){
 const nulls=overviewState.nulls;
 const labels=nulls?["Includes null","Above null","Below null"]:["Same sign","Strict match","Within 20%"];
 const rows=atlas.pairs.map((src,i)=>{
   const sample=src.filter(r=>r.observed!=null&&(r.trialClass==="null-compatible")===nulls);
   const measures=nulls?["null-compatible","positive","negative"].map(c=>sample.filter(r=>r.obsClass===c).length):
     ["sign","strict","magnitude"].map(k=>sample.filter(r=>r[k]).length);
   const n=sample.length;
   return `<a class="studyLine" href="#pairs/${pairSlugs[i]}/${nulls?"null":"direction"}">
    <span class="studyName">${families[i]} ${icon("right",14)}<small>${n} of ${src.length} pairs</small></span>
    ${measures.map((v,j)=>`<span class="measure" aria-label="${labels[j]}: ${v} of ${n}"><b>${v}<span> / ${n}</span></b><i><i style="width:${100*v/n}%"></i></i></span>`).join("")}
   </a>`;
 }).join("");
 return `<p>${nulls?"When the trial interval included the null, where did the observational interval fall?":"When the trial interval excluded the null, how often did the observational estimate agree?"}</p>
  <div class="studyLines ${nulls?"nullSet":""}">
   <div class="studyLine studyLabels"><span>Source</span>${labels.map(l=>`<span>${l}</span>`).join("")}</div>${rows}
  </div>
  <p class="overviewNote">${nulls?"An interval that includes the null does not establish no effect.":"A strict match requires both intervals to exclude the null on the same side. The 20% comparison uses signed point estimates, with ratios on the log scale."}</p>
  <p class="overviewNote">Two RCT-DUPLICATE pairs lack estimates. Wang et al. (2026) include 29 RCT-DUPLICATE pairs.</p>`;
}

function datasetSummary(){
 const m=overviewState.method, name=overviewMethods[m],mv=m==="multiverse";
 const sample=keys.flatMap(k=>Object.values(atlas.surveys.survey[m][k]||{}));
 const same=sample.filter(([ratio])=>ratio>0).length;
 const near=sample.filter(([ratio])=>Math.abs(ratio-1)<=.5).length;
 const inside=sample.filter(([,v,t,l,h])=>l!=null&&h!=null&&Math.max(Math.abs(l-t),Math.abs(h-t))<=Math.abs(t)*.5).length;
 const ext=atlas.external,groups=[0,0,0];
 for(const [key,series] of Object.entries(ext.cells)){
   for(const fits of Object.values(series.survey_weighted)){
     if(fits[name])groups[externalSurveys.classify(key,fits[name])]++;
   }
 }
 const total=groups.reduce((a,b)=>a+b,0);
 const label=mv?"specification range":"95% CI";
 const line=(v,text)=>`<span><strong>${count(v)}</strong>${text}</span>`;
 return `<div class="dataBlock">
   <a class="link" href="#surveys/shared/${m}">${Object.keys(atlas.eras).length} survey samples or eras ${icon("arrow")}</a>
   <p>Nine benchmarks on the trial scale. ${sample.length} weighted estimates.</p>
   <div class="dataNumbers">${[same,near,inside].map((v,i)=>line(v,["Same sign","Within 50%","Full interval"][i])).join("")}</div>
   <p class="overviewNote">The last two counts use a ±50% band around the trial estimate, first for the point and then for the entire ${label}.</p>
  </div>
  <div class="dataBlock">
   <a class="link" href="#surveys/external/${m}">${Object.keys(ext.samples).length} survey samples or waves ${icon("arrow")}</a>
   <p>Broader proxies, direction only. ${count(total)} weighted estimates.</p>
   <div class="directionStrip" aria-hidden="true">${groups.map((v,i)=>`<i class="p${i}" style="width:${100*v/total}%"></i>`).join("")}</div>
   <div class="directionCounts">${groups.map((v,i)=>line(v,["Same direction","Includes zero","Opposite"][i])).join("")}</div>
   <p class="overviewNote">Direction requires the ${label} to exclude zero. Samples and targets repeat across analyses.</p>
  </div>`;
}

document.addEventListener("click",e=>{
 const b=e.target.closest("[data-set]");if(!b)return;
 overviewState.nulls=b.dataset.set==="null";
 document.querySelectorAll("[data-set]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
 $("#publishedSummary").innerHTML=publishedSummary();
});
document.addEventListener("change",e=>{
 if(e.target.id!=="overviewMethod")return;
 overviewState.method=e.target.value;
 $("#datasetSummary").innerHTML=datasetSummary();
});
