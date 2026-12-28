"use strict";
function trialSuite(diet=false){
 const {cells,models}=diet?atlas.diet:atlas.suite;
 const initial=cells.find(c=>c.cell===location.hash.split("/")[2])||cells.find(c=>c.cell===(diet?"115":"3"));
 const num=x=>fmt(+x,Math.abs(+x)<.1?3:2);
 const names={hws:"Handwashing",hwsws:"Handwashing",latseal:"Latrine seal",imp_lat:"Improved latrine",freechl:"Chlorine",waz:"Weight for age",laz:"Length / height for age",bruise7d:"Bruising",paee:"Activity expenditure",GDM:"Gestational diabetes",free_sugar:"Free sugar"};
 const label=x=>esc(names[x]||x.replaceAll("_"," "));
 const title=c=>diet?`${label(c.marker)} → ${label(c.outcome)} · ${esc(c.timing)} · ${esc(c.contrast)}`:label(c.marker)+" → "+label(c.outcome)+(c.trial.startsWith("Bath")?" · "+esc(c.contrast):c.contrast.includes("recent")?" · No recent use":"");
 const files=diet?[["diet-followup.zip","Code and results"],["diet-joined.csv","All estimates"],["diet-specs.csv","Specification curves"],["diet-coding.csv","Outcome definitions"],["diet-sources.csv","Sources"]]:[["within-trial-suite.zip","Code and results"],["suite-cells.csv","Comparisons"],["suite-models.csv","All methods"],["suite-specs.csv","Specification curves"],["suite-directions.csv","Directions"],["suite-inputs.csv","Data sources"]];
 main.innerHTML=(diet?section("Diet before follow-up","Five trials measured diet more than once before the final outcome visit. Explore those comparisons separately from feeding surveys, alternate outcome codes and coverage measures that partly reuse assignment."):section("Inside 16 trials","What if the trial and the observational analysis used the same people? Compare the arm difference with predictions based on what participants actually did or what was measured after assignment."))+`
 <div class="wrap why ipSuite">
 <article class="panel">
 <div class="wLinks"><a class="link" href="#methods/intervals">Direction recovery and intervals</a><a class="link" href="#surveys/international/trials">Salt trials</a><a class="link" href="#methods/dose/within">Compare dose projections</a>${diet?'<a class="link" href="#methods/suite">Assignment in 16 trials</a><a class="link" href="#methods/diet/115">Births</a><a class="link" href="#methods/diet/164">Five-food index</a><a class="link" href="#methods/diet/247">Program coverage</a>':'<a class="link" href="#methods/diet">Diet before follow-up: 176 comparisons</a>'}</div>
 <div class="ipControls"><label>Trial<select id="suTrial">${diet?[...new Set(cells.map(c=>c.trial))].sort().map(t=>`<option>${esc(t)}</option>`).join(""):["Nutrition","WASH","Stroke"].map(f=>`<optgroup label="${f}">${[...new Set(cells.filter(c=>c.family===f).map(c=>c.trial))].sort().map(t=>`<option>${esc(t)}</option>`).join("")}</optgroup>`).join("")}</select></label>
 <label>Exposure and outcome<select id="suCell"></select></label></div>
 <div id="suChart" aria-live="polite"></div>
 </article>
 <article class="panel"><h2>How to read the comparison</h2>
 <p>Each projection uses the observed difference in exposure between trial arms. A regression slope is multiplied by the change in the marker. Binary methods use the change in the fraction exposed. A weak shift can give a small projection even with a large high–low contrast.</p>
 ${diet?`<p>There are 104 repeated-diet rows, 24 linked growth comparisons, 28 program-coverage rows, five feeding proxies, six concurrent measurements and nine coding checks. These share participants and do not count toward primary trial recovery.</p>`:` <p>The 75 nutrition comparisons include dietary reports, biomarkers and related behaviors. The 21 water, sanitation and hygiene comparisons and 14 stroke comparisons test other interventions. Repeated outcomes and subsets share participants. None enter the primary trial recovery score.</p>`}
 <details><summary>When is each method applicable?</summary><p>Matching uses a 0.2 SD logit caliper without replacement. The trial-style model requires propensity scores of 0.05 to 0.95, at least 500 records and 200 per group. These criteria were met in ${diet?44:47} comparisons. Fixed effects use centers, clusters or hospitals in ${diet?33:43} comparisons, not households. Specification medians vary baseline adjustment and age form. The split curve is separate from the native marker curve.</p><p>Whiskers are approximate pointwise 95% intervals. Regression and augmentation use influence intervals, matching uses subsampling, and the remaining methods use bootstrap intervals. We omit intervals for missing group IDs, unstable resampling or fewer than 30 independent units. For diet before follow-up, we also omit intervals when either arm has fewer than five final events. A missing interval does not mean zero uncertainty. Estimates from different methods can coincide.</p></details>
 <div class="wLinks"><a class="link" href="#methods/within">Timing and diagnosis ${icon("arrow")}</a><a class="link" href="files/supplement.pdf#page=${atlas.dose.pages[diet?"S14":"S13"]}">Supplement ${diet?"S14":"S13"} ${icon("open")}</a></div>
 <div class="wLinks">${files.map(([k,v])=>`<a class="link" download href="files/${k}">${icon("save")} ${v}</a>`).join("")}</div></article></div>`;
 const trial=$("#suTrial"),input=$("#suCell");
 function populate(){
   input.innerHTML=cells.filter(c=>c.trial===trial.value).map(c=>`<option value="${c.cell}">${title(c)}</option>`).join("");
 }
 function plot(){
   const c=cells.find(x=>x.cell===input.value);
   history.replaceState(null,"",(diet?"#methods/diet/":"#methods/suite/")+c.cell);
   const a=models.filter(m=>m.cell===c.cell);
   const reference={method:"Assignment",estimate:c.assignment,lo:c.trial_lo,hi:c.trial_hi};
   const core=["Crude","Adjusted","PSM","IPTW","Trial-style IPTW","AIPW","Cross-fit AIPW","Group FE","Specification median"];
   const rows=[reference,...core.map(k=>a.find(m=>m.method===k)).filter(Boolean),...a.filter(m=>!core.includes(m.method))];
   const points=[0,...rows.flatMap(m=>[m.estimate,m.lo,m.hi].filter(Boolean).map(Number))];
   const low=Math.min(...points),high=Math.max(...points),span=high-low||1;
   const pos=x=>4+92*(x-low)/span;
   const draw=(m,i)=>`<div class="ipRow ${m===reference?"ipRef":""}">
   <div>${esc(m.method)}${m.method==="PSM"?`<small>${count(m.retained/2)} pairs</small>`:""}</div>
   <div class="ipTrack"><i style="left:${pos(0)}%"></i><b style="left:${pos(c.assignment)}%"></b>
   ${m.lo?`<em style="left:${pos(m.lo)}%;width:${pos(m.hi)-pos(m.lo)}%"></em>`:""}
   <span style="left:${pos(m.estimate)}%"></span></div>
   <div>${num(m.estimate)}${m.lo?`<small>${num(m.lo)} to ${num(m.hi)}</small>`:""}</div></div>`;
   const cf=a.find(m=>m.method==="Cross-fit AIPW");
   const note=diet?(({"Program coverage":"Coverage includes assignment by construction. It is not independently measured intake in controls.","Feeding proxy":"These feeding histories are not repeated intake measures. Early illness may influence feeding.","Coding sensitivity":"This is an alternative coding check, not an independent outcome.","Concurrent":"Diet and weight were measured at the same visit.","Linked growth":"Original prenatal trial codes linked to the nearest growth visit within 31 days."})[c.family]||""):({"iLiNS Ghana":"First food at six months is a related behavior, not a measured dose of supplement.",PRECONCEPT:"Prenatal ferritin is a biomarker, not randomized iron intake.","International Stroke":"Receipt was recorded through day 14, discharge or death. Early events can affect receipt."})[c.trial]||"";
   $("#suChart").innerHTML=`<div class="kicker">${esc(c.family)} / ${esc(c.contrast)} · ID ${c.cell}</div><h2>${title(c)}</h2>
   <p>${count(+c.n)} records · ${esc(c.unit==="pp"?"percentage points":c.unit)} · ${esc(c.timing)}. ${note}</p>
   ${diet&&c.trial==="St Carlos births"&&/small|large/i.test(c.outcome)?"<p><strong>Conflicting outcome fields.</strong> The published small and large flags disagree with the alternate three-level classification, even on the same records. The outcome definitions file documents both classifications.</p>":""}
   ${c.sparse_events==="True"?"<p><strong>Few events.</strong> Fewer than five events in at least one arm. No direction call.</p>":""}
   ${c.small==="True"?"<p><strong>Small or sparse groups.</strong> Treat these fits as diagnostics only.</p>":""}
   <div class="ipRow ipHead"><div>Method</div><div>Arm-scale projection</div><div>Estimate / 95% CI</div></div>
   ${rows.slice(0,1+rows.filter(r=>core.includes(r.method)).length).map(draw).join("")}
   <details><summary>Other estimators and sensitivity checks</summary>${rows.filter(m=>m!==reference&&!core.includes(m.method)).map(draw).join("")}</details>
   <p>Cross-fitted AIPW minus assignment: <strong>${num(cf.gap)}</strong>${cf.gap_lo?` (95% interval ${num(cf.gap_lo)} to ${num(cf.gap_hi)})`:""}. Native specification range (5th–95th): ${num(c.spec_p05)} to ${num(c.spec_p95)} across ${c.spec_n} models.</p>
   ${c.split!=="Observed"?`<p><a class="link" href="#methods/dose/within/${diet?"diet_followup":"within_trial_suite"}/${c.cell}">Compare dose projections for this outcome ${icon("arrow")}</a></p>`:""}
   <p class="wNote">Binary exposure: ${esc(c.split)}. Arm difference in prevalence: ${num(c.high_shift*100)} percentage points. ${c.protocol_ok==="False"?"Trial-style support requirements not met.":""}</p>
   ${c.shuffle_lo?`<p>Keeping exposure rates fixed but shuffling exposure within arms gave a central 95% range of ${num(c.shuffle_lo)} to ${num(c.shuffle_hi)}. The actual crude binary projection was ${num(c.unshuffled)}. This is a diagnostic, not a confidence interval.</p>`:""}`;
 }
 trial.value=initial.trial;populate();input.value=initial.cell;plot();
 trial.onchange=()=>{populate();plot()};input.onchange=plot;
}
