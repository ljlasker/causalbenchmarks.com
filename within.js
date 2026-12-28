"use strict";
function withinTrials(){
 const {trials,checks,survey,swaps}=atlas.mechanisms;
 const info={
  "St Carlos":["0185873","Mediterranean diet in pregnancy","Change in the diet score through diabetes screening. GDM is gestational diabetes; pp means percentage points."],
  "Low carbohydrate":["0258507","Low-carbohydrate diet in diabetic kidney disease","Change in carbohydrate intake over 12 weeks. One implausible systolic value of 10 mmHg was excluded from that outcome."],
  "Botswana":["0117123","Vitamin D supplementation","7,000 versus 4,000 IU per day. Estimated intake equals assigned dose times adherence measured by pill count."],
  "Thai salt":["0311908","Salt reduction in hypertension","24-hour urinary sodium at entry and 12 weeks. The program targeted more than sodium. Village identifiers were unavailable."],
  "Skills for Change":["0304639","Diabetes education and lifestyle","Dietary intake and clinical changes across seven centers. SFA means saturated fat as a percentage of energy."],
  "SMART Eating":["0225892","Food choices after dietary counseling","Change in fruit and vegetable consumption versus changes in other foods. No clinical endpoints in the public file. 64 dropouts excluded."],
  "Nutrient bar":["0240437","Nutrient bars and exercise","Serum vitamin D as an adherence marker, plus reported intake on a food-frequency questionnaire. Neither represents the whole intervention."]
 };
 const num=x=>fmt(+x,Math.abs(+x)<0.1?3:2);
 const interval=(r,k)=>`${num(r[k])}${r[k+"_lo"]?`<small> (${num(r[k+"_lo"])}, ${num(r[k+"_hi"])})</small>`:""}`;
 const file=(key,title)=>`<a class="link" download href="files/mechanism-${key}.csv">${icon("save")} ${title}</a>`;
 const table=(heads,body)=>`<div class="scroll" tabindex="0"><table><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
 const row=(label,items)=>`<tr><th scope="row">${label}</th>${items.map(x=>`<td>${x}</td>`).join("")}</tr>`;
 const target=x=>x.effect.slice(6).replace("sfa","Saturated fat").replace("sodium","Sodium").replace("potassium","Potassium").replace(/_(.*)/,(_,t)=>" / "+t.toUpperCase());
 main.innerHTML=section("Inside the trials","What changes when the same participants, follow-up and outcomes are used for both analyses? These seven additional trials test achieved exposure. They are separate from the two Bath trials and the primary recovery score.")+`
 <div class="wrap why">
 <article class="panel">
 <a class="link" href="#methods/suite">Compare methods across 16 trials ${icon("arrow")}</a>
 <div class="heading"><label for="ipdStudy">Trial</label><select id="ipdStudy">${Object.keys(info).map(k=>`<option>${k}</option>`).join("")}</select>${file("trials","All 32 comparisons")}</div>
 <div id="ipdResults" aria-live="polite"></div>
 <details><summary>What do these estimates compare?</summary><p>Assignment is the intervention minus control difference in outcome change among the people with all required records. Predictions multiply the observed arm difference in exposure change by a slope estimated from those same people. Crude uses only exposure change. Adjusted controls for baseline measures and available covariates. Within arm also controls for assignment, so only differences among people in the same arm inform the slope.</p><p>Assignment can change several behaviors. The exposure measure may reflect adherence, illness or reporting error. The prediction is not a per-protocol effect. Repeating an outcome with several exposure definitions does not create independent evidence.</p></details></article>
 <article class="panel"><div class="kicker">Timing / St. Carlos</div>
 <h2>Diagnosis can change the diet we measure</h2>
 <p>At screening, the intervention group had fewer cases of gestational diabetes. After screening, women diagnosed in either arm received advice to eat olive oil and nuts. Their later diet scores may reflect treatment of the condition.</p>
 <img class="ipdImage" src="fig/9.png" alt="St. Carlos assignment and diet score predictions, followed by changes before and after diagnosis.">
 ${figLink("9","View Figure 9")}
 <p>Among 467 women with three observations, a one-point higher score at screening was associated with 0.32 percentage points higher diabetes risk (95% CI −1.81 to 2.45). The <strong>later</strong> score was associated with 8.59 points higher risk (6.69 to 10.48). That score could not cause an earlier diagnosis.</p>
 <p class="wNote">The timing analysis uses a selected subset. Reweighting for observed follow-up changed the difference in diet score changes from 1.60 to 1.63. The comparison is exploratory and does not explain the entire discrepancy at screening.</p>
 <details><summary>What happens around the fasting glucose threshold?</summary>
 <p>We compared local trends on either side of 92 mg/dL. The score change is from screening to the later visit. Glucose was recorded in whole units; other tests also contributed to diagnosis. These checks do not establish a causal discontinuity.</p>
 ${table(["Values per side","Participants","Jump in score change","95% CI"],checks.filter(r=>r.test==="Fasting cutoff change").map(r=>row(r.group,[r.n,num(r.estimate),num(r.lower)+" to "+num(r.upper)])).join(""))}</details></article>
 <article class="panel"><div class="kicker">Measurement / NHANES</div>
 <h2>Urine and recall give different answers</h2><p>Blood pressure in mmHg per gram/day, adults aged 20–69. The 2013–14 recall slopes and published 2014 urinary estimates use different samples and models. This is not a paired test of the instruments.</p>
 ${table(["Target","Two recalls (95% CI)","Usual excretion (95% CI)","Trial"],survey.filter(r=>r.urinary).map(r=>row(target(r),[interval(r,"era"),interval(r,"urinary"),num(r.trial)])).join(""))}
 <a class="link" href="https://doi.org/10.1161/CIRCULATIONAHA.117.029193" target="_blank" rel="noopener">Jackson et al., Circulation ${icon("open")}</a>
 <h3>What if we just lost precision?</h3><p>Each row compares the eligible slope with 500 random subsets of the same size from the pre-screening pool. The random range describes this sampling exercise, not a confidence interval.</p>
 ${table(["Target","Pool","Kept","Pool slope","Screened","Random 95% range","Partial R²"],survey.map(r=>row(target(r),[count(+r.observed_n),count(+r.eligible_n),num(r.observed),num(r.eligible),num(r.random_lo)+" to "+num(r.random_hi),fmt(100*r.partial_R2,1)+"%"])).join(""))}
 <p class="wNote">Partial R² refers to the full model before screening. It is the strength a single omitted factor would need with both exposure and outcome, after adjustment, to bridge the entire trial gap under the equal-strength linear model. It is not an observed bias.</p>
 <details><summary>What does saturated fat replace?</summary>
 <p>Change in blood lipids in mg/dL as saturated fat replaces one percentage point of energy from each source.</p>
 ${table(["Outcome","Replaced source","Adults","Estimate","95% CI"],swaps.map(r=>row(r.endpoint,[({CARB:"Carbohydrate",PROT:"Protein",MFAT:"Monounsaturated fat",PFAT:"Polyunsaturated fat"})[r.replace],count(+r.n),num(r.estimate),num(r.lower)+" to "+num(r.upper)])).join(""))}</details></article>
 <article class="panel"><h2>More tests and data</h2><p>The 2011 SELECT announcement was not followed by a clear sex-specific change in dedicated vitamin E use. Adult height, but not the weekend status of a later recall day, showed residual associations with some exposures or outcomes. See Supplement S12 for interpretation and limitations.</p>
 <div class="wLinks"><a href="files/mechanism-analysis.zip" class="link" download>${icon("save")} Code & aggregate results</a>${file("checks","Timing and feeding checks")}${file("baseline_controls","Temporal controls")}${file("survey","Survey diagnostics")}${file("swaps","Substitutions")}${file("publicity","Publicity")}${file("sources","Trial sources")}</div>
 <div class="wLinks"><a class="link" href="#methods/disagreement">Adjustment and matching ${icon("arrow")}</a>${figLink("S43","Bath trials")}<a class="link" href="files/supplement.pdf">Supplement ${icon("arrow")}</a></div></article>
 </div>`;
 function renderStudy(){
   const k=$("#ipdStudy").value;
   const [id,title,desc]=info[k],a=trials.filter(r=>r.trial===k);
   const hasCI=!!a[0].assignment_lo;
   $("#ipdResults").innerHTML=`<h2>${title}</h2><p>${desc}</p>
   ${table(["Outcome","Marker","N","Assignment","Crude","Adjusted","Within arm"],a.map(r=>row(esc(r.outcome)+" ("+esc(r.unit)+")",[esc(r.exposure),r.n,...["assignment","crude","pooled","within"].map(key=>interval(r,key))])).join(""))}
   <p class="wNote">${hasCI?"Parentheses show pointwise 95% bootstrap intervals, resampling participants within each arm.":"Descriptive only. We do not treat clustered participants as independent for interval estimates."} The estimates use identical complete cases within each row.</p>
   <details><summary>Paired gaps and exposure differences</summary>
   ${table(["Outcome","Marker","Arm gap in marker","Adjusted − assignment","Within − assignment"],a.map(r=>row(esc(r.outcome),[esc(r.exposure),...["exposure_gap","pooled_minus_assignment","within_minus_assignment"].map(key=>interval(r,key))])).join(""))}</details>
   <a class="link" href="https://doi.org/10.1371/journal.pone.${id}" target="_blank" rel="noopener">Trial report and public data ${icon("open")}</a>`;
   for(const grid of document.querySelectorAll("#ipdResults table")){
     const headers=grid.tHead.rows[0].cells;
     for(const cell of grid.querySelectorAll("tbody td"))cell.dataset.column=headers[cell.cellIndex].textContent;
   }
 }
 $("#ipdStudy").addEventListener("change",renderStudy);
 renderStudy();
}
