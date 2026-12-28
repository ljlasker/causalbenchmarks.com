"use strict";
const saltSamples = {
 Korea_recall:"Korea · dietary recall", Korea_spot:"Korea · Tanaka",
 Zhejiang_24h:"Zhejiang · 24 h", Japan_24h:"Japan · 24 h",
 Vietnam_spot:"Vietnam · Tanaka", Vietnam_Kawasaki:"Vietnam · Kawasaki"
};
const saltTargets = {
 bench_sodium_sbp:"Sodium → systolic",bench_sodium_dbp:"Sodium → diastolic",
 bench_potassium_sbp:"Potassium → systolic",bench_potassium_dbp:"Potassium → diastolic"
};
const saltMethods = {
 multiverse:"Specification median",unadjusted:"Unadjusted",ols_simple:"Simple regression",ols_rich:"Rich regression",
 psm:"Propensity matching",iptw:"IPTW",aipw:"AIPW",target_trial:"Trial-style weighting",household_fe:"Household fixed effects",
 cont_unadjusted:"Continuous · unadjusted",cont_ols_simple:"Continuous · simple",cont_ols_rich:"Continuous · rich",
 cont_partialling:"Continuous · partialling out",cont_cf_dml:"Continuous · cross-fitted",cont_gps_ipw:"Continuous · propensity weights"
};
function internationalView(tab){
 if(tab==="panels")return internationalPanels();
 const data=atlas.salt, trial=tab==="trials";
 const range=(x,a,b)=>a==null?fmt(x):`${fmt(x)} (${fmt(a)}, ${fmt(b)})`;
 const table=(headers,rows)=>`<div class="saltScroll"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead>
  <tbody>${rows.map(row=>`<tr>${row.map((c,i)=>i?`<td>${c}</td>`:`<th scope="row">${c}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
 main.innerHTML=section("Salt and blood pressure","Four international samples, a separate validation study and two trials. These exploratory comparisons do not enter the main NHANES score.")+
 surveyTabs("international")+`<div class="wrap salt">
 <div class="saltNav"><a href="#surveys/international" aria-current="${!trial}">Exposure measures</a>
 <a href="#surveys/international/trials" aria-current="${trial}">Salt trials</a>
 <a href="#surveys/international/panels">Ten other trials</a></div>
 <div id="saltBody"></div>
 <div class="saltNav"><a href="#methods/intervals">Direction recovery</a><a href="files/supplement.pdf#page=${data.page}">Methods and sources · S16 ↗</a>
 <a href="fig/S47.pdf">Figure S47 ↗</a><a href="files/international-electrolytes.zip" download>Aggregate data and report ↓</a></div></div>`;
 const body=$("#saltBody");
 if(trial){
  const options=Object.fromEntries(data.cells.map(c=>[c.cell,
   [c.endpoint.toUpperCase(),c.exposure==="months_1_2"?"Months 1 & 2":"Month 3",c.screen==="main"?"Main":"Restricted"].join(" · ")]));
  const china=data.checks.filter(r=>r.trial==="Changzhi");
  body.innerHTML=`<section class="panel"><h2>Thailand · Low-salt diet in kidney disease</h2>
  <p>Among 143 patients with complete early measurements, the intervention group’s systolic pressure fell 6.02 mmHg more than the control group’s. Changes in urinary sodium predicted a median fall of 0.80 mmHg. The comparison was imprecise.</p>
  <div class="saltFilters">${choose("saltCell","Outcome, exposure window and screen",options,1)}
  ${choose("saltScale","Projection for split models",{split:"Split · prevalence shift",dose:"Split · dose shift"},"split")}</div>
  <div id="saltTrial" aria-live="polite"></div>
  <details><summary>How to read the projections</summary><p>Each row predicts the three-month difference in blood-pressure change on the same records used for assignment. For continuous models the slope is multiplied by the arm difference in mean sodium change. For split models, choose the difference in high-exposure prevalence or the mean dose shift divided by the high–low gap. The latter assumes linearity. A missing interval means a point estimate only.</p>
  <p>Of 194 participants, only those with the required measurements enter each analysis. Early sodium is the mean of both first and second months; month three is concurrent with the outcome. The main screen accepts 1–600 mmol/day and the restricted screen 20–400. We excluded an implausible systolic reading of 1,220 rather than guessing its value. These are sensitivity analyses of one trial, not independent replications.</p></details></section>
  <section class="panel"><h2>Changzhi · Salt substitute</h2><p>Among 516 participants, the salt-substitute group had larger falls in pressure. The public data lack family IDs and achieved intake, so we cannot estimate family-clustered intervals or project an effect from intake.</p>
  ${table(["Pressure","Intervention change","Control change","Difference (mmHg)"],china.map(r=>[r.endpoint.toUpperCase(),fmt(r.treated_change),fmt(r.control_change),fmt(r.difference)]))}</section>`;
  function updateTrial(){
   const c=data.cells.find(row=>row.cell===Number($("#saltCell").value));
   const dose=$("#saltScale").value==="dose";
   const rows=data.models.filter(r=>r.cell===c.cell).map(r=>{
    const linear=dose&&r.binary==="True";
    const b=linear?r.linear_scale:r.estimate;
    const ci=linear?[r.linear_lo,r.linear_hi]:[r.lo,r.hi];
    return [esc(r.method),range(b,...ci),fmt(b-c.assignment)];
   });
   $("#saltTrial").innerHTML=`<div class="saltResult"><b>Assignment: ${range(c.assignment,c.trial_lo,c.trial_hi)} mmHg</b> · ${c.n} complete cases</div>
    <p>Intervention minus control. Parentheses show 95% intervals, including bootstrap intervals for the median. Gap is prediction minus assignment.</p>
    ${table(["Method","Prediction (mmHg)","Gap"],rows)}`;
  }
  $("#saltCell").onchange=$("#saltScale").onchange=updateTrial;
  updateTrial();
  return;
 }
 const v=data.validation;
 const paired=data.paired.filter(p=>p.sample==="Korea"&&p.model==="rich");
 body.innerHTML=`<section class="panel"><h2>Which estimates match the trial?</h2>
 <p>Of 256 estimates, 15 met the recovery rule. Thirteen came from one spot-urine formula in Korea. The same people contribute to multiple rows and methods.</p>
 <div class="saltFilters">${choose("saltTarget","Electrolyte and blood pressure",saltTargets,"bench_sodium_sbp")}
 ${choose("saltMethod","Method",saltMethods,"multiverse")}</div>
 <div id="saltChart" aria-live="polite"></div>
 <details><summary>Coverage and recovery criteria</summary><p>The 18 curves include 1,376 specifications. Three bands and 12 of 238 fixed-method intervals fell entirely within 50% of the signed target. Household IDs were available only in Korea. Two generalized propensity fits for Vietnam’s Kawasaki estimates were unavailable. Only supported estimates are shown.</p>
 <p>Tanaka and Kawasaki estimate excretion from a spot sample. Zhejiang and Japan measured 24-hour excretion directly. Excretion and reported intake are not identical doses.</p></details></section>
 <section class="panel"><h2>Two markers in the same 15,603 Korean adults</h2>
 <p>Holding people, weights and adjustment fixed, the systolic slope differed by 1.90 mmHg per gram. The difference persisted after adjusting for the height and weight used by the formula.</p>
 ${table(["Pressure","Recall (95% CI)","Spot (95% CI)","Paired difference (95% CI)"],["SBP","DBP"].map(y=>{
   const a=paired.find(p=>p.outcome===y&&p.measure==="DR1TSODI");
   const b=paired.find(p=>p.outcome===y&&p.measure==="spot");
   return [y,range(a.slope,a.lo,a.hi),range(b.slope,b.lo,b.hi),range(b.diff,b.diff_lower,b.diff_upper)];
 }))}
 <p>All slopes are in mmHg per gram of sodium per day. A match in one population does not validate a formula for individual intake.</p></section>
 <section class="panel"><h2>Spot estimates versus 24-hour collections</h2><p>In Vietnam and Bangladesh, the Tanaka formula underestimated average sodium and Kawasaki overestimated it. Bias is estimated minus measured excretion.</p>
 ${table(["Sample","Formula","People","Pearson r","Bias (g/day)","Mean absolute error (g/day)"],v.map(r=>[esc(r.sample),r.formula==="intersalt"?"INTERSALT":esc(r.formula[0].toUpperCase()+r.formula.slice(1)),r.n,fmt(r.pearson_r),fmt(r.bias_g),fmt(r.mae_g)]))}
 <a class="link" href="#surveys/international/trials">Compare assignment and achieved exposure ${icon("arrow")}</a></section>`;
 function update(){
  const method=$("#saltMethod").value;
  const rows=data.estimates.filter(r=>r.effect_id===$("#saltTarget").value&&r.method===method);
  const target=rows[0].trial_per_unit, a=target-Math.abs(target)/2, b=target+Math.abs(target)/2;
  const lo=Math.floor(Math.min(0,a,...rows.map(r=>r.ci_lo_per_unit))-.1);
  const hi=Math.ceil(Math.max(0,b,...rows.map(r=>r.ci_hi_per_unit))+.1);
  const pos=x=>100*(x-lo)/(hi-lo);
  const bar=(l,h)=>`left:${pos(l)}%;width:${pos(h)-pos(l)}%`;
  $("#saltChart").innerHTML=`<div class="saltResult"><b>Trial target: ${fmt(target)} mmHg per g/day</b> · ${rows.filter(r=>r.interval_in_soei==="True").length} of ${rows.length} inside tolerance</div>
  <p>Green shading marks the target range. Lines show ${method==="multiverse"?"the central 90% of specifications, not confidence intervals":"95% confidence intervals"}. A diamond indicates full recovery.</p>
  ${rows.map(r=>`<div class="saltRow">
    <span>${saltSamples[r.analysis_dataset]}</span>
    <div class="saltTrack" aria-hidden="true"><i style="${bar(a,b)}"></i><u style="left:${pos(0)}%"></u><u style="left:${pos(target)}%"></u>
    <b style="${bar(r.ci_lo_per_unit,r.ci_hi_per_unit)}"></b><em class="${r.interval_in_soei==="True"?"hit":""}" style="left:${pos(r.estimate_per_unit)}%"></em></div>
    <span>${range(r.estimate_per_unit,r.ci_lo_per_unit,r.ci_hi_per_unit)}<small>${r.interval_in_soei==="True"?"Inside":"Outside"}</small></span>
   </div>`).join("")}
   <div class="saltRow saltAxis"><span></span><div class="saltTrack">${[lo,0,hi].map(x=>`<span style="left:${pos(x)}%">${fmt(x,0)}</span>`).join("")}</div><span></span></div>`;
 }
 $("#saltTarget").onchange=$("#saltMethod").onchange=update;
 update();
}
