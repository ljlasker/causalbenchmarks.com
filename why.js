"use strict";
function disagreement(){
 const {estimates,transport,covariates}=atlas.why;
 const labels={sodium_dbp:"Sodium / diastolic",sodium_sbp:"Sodium / systolic",potassium_dbp:"Potassium / diastolic",potassium_sbp:"Potassium / systolic",sfa_ldl:"Saturated fat / LDL",sfa_tc:"Saturated fat / total cholesterol"};
 const keys=Object.keys(labels);
 const value=(key,test)=>estimates.find(r=>r.effect_id==="bench_"+key && r.test===test);
 const ci=r=>`${fmt(+r.estimate)} <small>(${fmt(+r.lower)}, ${fmt(+r.upper)})</small>`;
 const table=(heads,body)=>`<div class="scroll" tabindex="0"><table><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
 const row=(k,cells)=>`<tr><th scope="row">${labels[k]??k}</th>${cells.map(x=>`<td>${x}</td>`).join("")}</tr>`;
 const link=(name,title)=>`<a class="link" download href="files/why-${name}.csv">${icon("save")} ${title}</a>`;
 const sodium="sodium_dbp";
 const start=covariates.find(x=>x.effect_id==="bench_"+sodium);
 const trial=+value(sodium,"full_mean").trial;
 const plot=[["Other controls only","without_energy"],["Add calories","full_mean"],["Add potassium instead","joint_without_energy"],["Add both","joint_with_energy"]];
 const at=x=>100*(+x+.8)/2.2;
 const chart=plot.map(([label,test])=>{
   const r=value(sodium,test);
   return `<div class="wRow"><span>${label}</span><div class="wTrack" aria-hidden="true"><i style="left:${at(r.lower)}%;width:${at(r.upper)-at(r.lower)}%"></i><b style="left:${at(r.estimate)}%"></b></div><span>${ci(r)}</span></div>`;
 }).join("");
 const pairs=transport.filter(r=>r.suite==="core"&&r.all_stages==="True");
 const steps=[["full_eligible","Full to eligible"],["eligible_raked","Eligible to raked"],["eligible_maic","Eligible to MAIC"],["full_raked","Full to raked"],["full_maic","Full to MAIC"]];
 const med=a=>{a.sort((x,y)=>x-y);return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2};
 const rows=steps.map(([step,title])=>{
   const a=pairs.filter(r=>r.transition===step);
   const changes=keys.map(k=>med(a.filter(r=>r.effect_id==="bench_"+k).map(r=>+r.delta_gap)));
   return `<tr><th scope="row">${title}</th><td>${a.filter(r=>+r.delta_gap<0).length} / ${a.length}</td><td>${changes.filter(x=>x<0).length} / 6</td><td>${fmt(100*med(a.map(r=>+r.delta_gap)),1)}%</td></tr>`;
 }).join("");
 main.innerHTML=section("Why do estimates differ?","Four analyses examine adjustment, health advice, population differences and the timing of trial reports. These exploratory analyses explain shifts in estimates, not the causes of disease.")+`
 <div class="wrap why">
 <a class="link" href="#methods/within">Inside seven additional randomized trials ${icon("arrow")}</a>
 <article class="panel">
 <div class="kicker">01 &nbsp; / &nbsp; Same 24,568 adults</div>
 <h2>Adjusting for calories moves the sodium estimate away from the trial</h2>
 <p>Diastolic blood pressure, in mmHg per additional gram of daily sodium. Dots show two-day NHANES estimates and lines show 95% confidence intervals. The orange line marks the trial benchmark.</p>
 <div class="wPlot">
 <div class="wRow wAxis"><span></span><div><span style="left:${at(0)}%">0</span><span style="left:${at(trial)}%">Trial +${fmt(trial)}</span></div><span>Estimate (95% CI)</span></div>
 ${chart}</div>
 <p>The unadjusted slope was ${fmt(+start.start)}. With age, sex, race and ethnicity, income, survey cycle, smoking, activity and BMI held constant, adding calories shifted the slope by ${ci(value(sodium,"energy_shift"))}. When potassium was also held constant, the shift was ${ci(value(sodium,"joint_energy_shift"))}.</p>
 <p>Comparing diets with equal calories changes which foods and people are being compared. Neither contrast necessarily isolates a change in sodium intake. The same adjustment moves potassium closer to its benchmark.</p>
 ${table(["Blood pressure","Without calories","With calories","Paired shift (95% CI)","Trial"],keys.slice(0,4).map(k=>row(k,[fmt(+value(k,"without_energy").estimate),fmt(+value(k,"full_mean").estimate),ci(value(k,"energy_shift")),fmt(+value(k,"full_mean").trial)])).join(""))}
 <p class="wNote">Other controls are fixed; the other mineral is omitted. Across all 64 subsets of the six other adjustment blocks, adding calories lowered the sodium–diastolic slope. These are related models, not 64 replications.</p>
 </article>
 <article class="panel"><div class="kicker">02 &nbsp; / &nbsp; Advice and behavior</div>
 <h2>Does a diagnosis change what people report eating?</h2>
 <p>In 2011–2016, people advised to reduce salt reported 105 mg/day more sodium after adjustment (95% CI 40 to 170). Higher intake could have prompted the advice. We cannot observe what they ate before it.</p>
 <p>These columns compare the same people before and after adding reported advice, current efforts to change diet and their interaction to the model. No shift survived Holm correction across six targets.</p>
 ${table(["Target","Adults","Before","After","Paired shift (95% CI)","Trial"],keys.map(k=>row(k,[count(+value(k,"advice_sample").n),fmt(+value(k,"advice_sample").estimate),fmt(+value(k,"advice_adjusted").estimate),ci(value(k,"advice_shift")),fmt(+value(k,"full_mean").trial)])).join(""))}
 <p class="wNote">Salt questions for both minerals, not potassium-specific advice. Fat/calorie questions for saturated fat. Blood pressure is in mmHg per gram/day; lipids in mg/dL per percentage point of energy. The advice sample covers fewer years than the chart above.</p>
 <h3>Who answered the medication question?</h3>
 <p>For sodium and systolic pressure, only 972 participants explicitly said they were not taking medication. All had been told they had high blood pressure and advised to take medication. Their slope was ${ci(value("sodium_sbp","explicit_no_mean"))}, versus ${ci(value("sodium_sbp","never_told_mean"))} among 15,437 never told they had high blood pressure. A skipped question is not a “no.”</p>
 </article>
 <article class="panel"><div class="kicker">03 &nbsp; / &nbsp; Matched comparisons</div>
 <h2>Raking helped most after eligibility restrictions had widened the gap</h2>
 <p>We followed the same 62 target–method pairs across all four stages. Restricting NHANES to approximate trial eligibility retained a median 11% of the original analytic sample. Raking matches selected population margins; matching-adjusted indirect comparison (MAIC) uses weights to match selected moments.</p>
 ${table(["Comparison","Pairs closer","Targets closer","Median change in gap"],rows)}
 <p class="wNote">Gap = absolute distance from the trial divided by the absolute trial estimate. Negative changes mean closer, expressed as a percentage of the benchmark. Target counts use each target’s median paired change. Methods share data; sample size, exposure separation and precision can change across stages.</p>
 <p>Among five Stadelmaier proxy targets with all four stages, full-to-raked distance narrowed for one. Two additional targets lack raking comparisons. Proxy estimates do not reproduce the original interventions.</p>
 </article>
 <article class="panel" id="publication">
 <div class="kicker">04 &nbsp; / &nbsp; Trial reports and supplement use</div>
 <h2>Did the people taking vitamins change after the news?</h2>
 <p><a class="link" href="#methods/health">Explore mortality, cardiovascular markers, diabetes and more across 42 measures</a></p>
 <p>Vitamin E searches jumped 247% in November 2004 compared with the previous six months. After a favorable report on calcium and vitamin D in 2007, vitamin D use rose especially among people with some college education or no history of regular smoking. Neither episode showed a clear change in the BMI difference between users and nonusers.</p>
 <a href="files/publication_timeline.pdf"><img loading="lazy" style="display:block;width:100%;max-width:960px;margin:1rem auto" alt="Search interest, reported use and the education and smoking gradient for vitamins E and D over time" src="files/publication_timeline.png"></a>
 <p>Each marker adds one point: some college, or having smoked fewer than 100 cigarettes. The use gradient is the difference in use per point, adjusted for age, sex, race and ethnicity and survey period. A steeper gradient need not mean users became healthier relative to nonusers.</p>
 ${atlas.why.reports.map(e=>{
   const cells=atlas.why.timing.filter(r=>r.event===e.event);
   return `<details style="margin:1rem 0"><summary style="cursor:pointer"><strong>${e.date.slice(0,7)} · ${e.event} · Vitamin ${e.product}</strong></summary>
   <p>Search change: ${fmt(+e.change_pct,1)}% (rank ${e.rank} of ${e.months_compared}). <a class="link" href="${e.reference}">Research report</a> · <a class="link" href="${e.coverage}">Public coverage</a></p>
   <p>${({"E safety":"1999–2002 versus 2007–10. The safety episode spans a meta-analysis and HOPE-TOO.","Lappe":"2003–06 versus 2009–12. The trial tested calcium plus vitamin D. Only 60 users of dedicated vitamin D products contributed before the report.","SELECT":"2007–10 versus 2013–16. Use was declining before the prostate cancer warning.","VITAL":"2013–16 versus 2021–23. The comparison spans the pandemic and a change in the survey interview."})[e.event]}</p>
   ${table(["Measure","Before","After","Change (95% CI)"],cells.map(r=>row(({use:"Use (%)",selection:"User composition (points)",bmi:"BMI gap (kg/m²)",bmi_component:"BMI component (kg/m²)",gradient:"Use gradient (pp)"})[r.metric],[fmt(+r.before),fmt(+r.after),fmt(+r.estimate)+" ("+fmt(+r.lo)+" to "+fmt(+r.hi)+")"])).join(""))}
   </details>`;
 }).join("")}
 <p class="wNote">User composition measures the adjusted gap in markers between users and nonusers on a 0–100 scale. The BMI component is the part of the BMI gap removed by controlling for the markers. These are repeated samples, not observed individual decisions. Search activity does not tell us who saw the news. Intervals are nominal.</p>
 <h3>Fifteen more comparisons across seven supplements</h3>
 <p>In seven comparisons the share taking the supplement changed clearly. Only one showed a clear shift in the absolute use gradient, and none showed a clear shift in the odds ratio, user composition or BMI gap after correction for multiple testing.</p>
 <a href="files/publication_more.pdf"><img loading="lazy" style="display:block;width:100%;max-width:960px;margin:1rem auto" alt="Fifteen comparisons of use, education and smoking gradients, composition and BMI with 95% intervals" src="files/publication_more.png"></a>
 <p>Open a product to compare reports. The odds ratio measures the relative odds of use per additional marker. Its change is a ratio, with 1 meaning no change. Other changes are differences, with 0 meaning no change.</p>
 ${[...new Set(atlas.why.more.map(r=>r.label))].sort().map(label=>`<details style="margin:1rem 0"><summary style="cursor:pointer"><strong>${label}</strong></summary>
 ${atlas.why.more.filter(r=>r.label===label).map(r=>{
   const p=atlas.why.scale.find(x=>x.event===r.event&&x.product===r.product);
   const metrics={use:"Use (%)",gradient:"Use gradient (pp)",log_odds:"Odds ratio",selection:"User composition",bmi:"BMI gap (kg/m²)",bmi_component:"BMI component (kg/m²)"};
   return `<h3>${r.date} · ${r.event}</h3><p>${r.message}. ${r.before} vs. ${r.after}. ${r.attention1?"Search change: "+fmt(+r.attention1,1)+"%.":"No search series."} <a class="link" href="${r.article}">Research</a> · <a class="link" href="${r.news}">Coverage</a></p>
   ${table(["Measure","Before","After","Change (95% CI)","Adjusted p"],Object.entries(metrics).map(([m,title])=>{
    const n=k=>fmt(+r[m+"_"+k],2);
    return r[m+"_estimate"]?row(title,[n("before"),n("after"),n("estimate")+" ("+n("lo")+" to "+n("hi")+")",+r[m+"_q_additional"]<.001?"<0.001":fmt(+r[m+"_q_additional"],3)]):row(title,["","","Not estimable",""]);
   }).join(""))}
   ${p.delta_projected?`<p class="wNote">Changing only overall use in the earlier model predicted a gradient change of ${fmt(+p.delta_projected)} points, compared with ${fmt(+p.delta_observed)} observed.</p>`:""}`;
 }).join("")}</details>`).join("")}
 <p class="wNote">The tests share participants, dates and sometimes trials. Adjusted values cover 89 estimable tests across the 15 comparisons. The projection holds the earlier sample and log-odds slopes fixed, then changes the intercept to match later prevalence. It illustrates scale dependence, not a causal effect.</p>
 <div class="wLinks"><a class="link" href="files/publication_more.pdf">Comparison PDF</a></div>
 <div class="wLinks"><a class="link" href="files/publication_timeline.pdf">Timeline PDF</a><a class="link" href="files/publication-analysis.zip">Estimates, sources and code</a></div>
 </article>
 <article class="panel"><h2>Inspect the evidence</h2>
 <p>The recall analyses use continuous two-day intakes and linearized survey intervals. The population comparisons use the study’s high-versus-low contrasts scaled per unit. Neither is an experiment on why studies disagree.</p>
 <div class="wLinks"><a class="link" download href="files/why-notes.md">${icon("save")} Analysis notes</a>${link("estimates","Estimates & contrasts") }${link("covariates","Covariate contributions")}${link("medication_audit","Questionnaire counts")}${link("transport","Population comparisons")}${link("sources","Input sources")}</div>
 <div class="wLinks"><a class="link" href="#explorer">Trial recovery ${icon("arrow")}</a><a class="link" href="#methods">Methods & sources ${icon("arrow")}</a></div></article></div>`;
}
