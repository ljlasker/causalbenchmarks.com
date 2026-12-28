"use strict";
function reportHealth(){
 const H=atlas.health;
 const B=H.breaks;
 const simNames={raw:"Before vs after",subtract:"Subtract earlier change",calendar:"Scale by elapsed time",local:"Local step",full:"All-wave step",separate:"Separate slopes"};
 const simConditions={tracking:"All changes · flat background",reports:"Report transitions only",linear:"Linear background",curved:"Curved background",mixed_trends:"Random trend reversals",fluctuations:"Serial fluctuations"};
 const simInfo={tracking:"The health gap tracks all uptake changes. At zero it is flat within each wave.",reports:"Only changes spanning report periods carry the effect. Use at other times still enters the analysis.",linear:"Each product has its fitted linear health trend, plus the injected signal.",curved:"Each product has its fitted quadratic health trend, plus the injected signal.",mixed_trends:"Each fitted curve is independently reversed or retained in each draw.",fluctuations:"The gap also fluctuates independently of use, with a 0.02 SD spread and 0.6 correlation between consecutive waves."};
 const simCases={};
 for(const r of B.sim){
   if(r.method!=="raw"||!simConditions[r.scenario])continue;
   const k=r.scenario+":"+r.beta;
   simCases[k]=simConditions[r.scenario]+" · "+(+r.beta>0?"+":"")+r.beta+" SD";
 }
 function showSim(){
   const [scenario,level]=$("#simCase").value.split(":");
   const zero=+level===0;
   const percent=v=>fmt(+v*100,2)+"%";
   const body=Object.entries(simNames).map(([method,title])=>{
      const r=B.sim.find(v=>v.scenario===scenario&&v.beta===level&&v.method===method);
      return `<tr><th scope="row">${title}</th><td>${r.n}</td><td>${fmt(+r.mean,3)}</td><td>${fmt(+r.rmse,3)}</td><td>${percent(r.coverage)}</td><td><strong>${percent(zero?r.reject:r.correct)}</strong></td></tr>`;
   }).join("");
   $("#simResult").innerHTML=`<p>${simInfo[scenario]} Target: <b>${fmt(+level,3)} SD per five points of use</b>.</p>
   <div class="scroll" tabindex="0"><table><thead><tr><th>Method</th><th>Pairs</th><th>Mean estimate</th><th>RMSE</th><th>95% coverage</th><th>${zero?"False positives":"Correct detections"}</th></tr></thead><tbody>${body}</tbody></table></div>
   <p class="wNote">RMSE is root mean squared error in SD. Coverage counts intervals containing the target. ${zero?"False positives count intervals excluding zero when the injected effect is zero. A background trend can still create an association.":"Correct detections require a 95% interval entirely on the correct side of zero, not just a matching sign."}</p>`;
 }
 const names={age:"Age (years)",female:"Women (pp)",college:"Any college (pp)",never:"Fewer than 100 lifetime cigarettes (pp)",bmi:"BMI (kg/m²)",co_use:"Another tracked product (pp)"};
 const refs={common_main:"Five outcomes",common_prior:"Five, subtract earlier change",focus_main:"Available outcomes",focus_prior:"Available, subtract earlier change",step:"Fitted step, five outcomes"};
 const optionNames=Object.fromEntries(B.points.map((r,i)=>[i,r.date+" · "+r.event+" · "+r.label]));
 const interval=(r,n=2)=>r.status==="insufficient waves"?"Too few waves":fmt(+r.b,n)+" ("+fmt(+r.lo,n)+" to "+fmt(+r.hi,n)+")";
 function viewReport(){
    const v=B.points[+$("#brReport").value];
    const included=r=>r.event===v.event&&r.product===v.product;
    const trends=B.trends.filter(included),markers=B.composition.filter(included);
    const tr=(design,measure)=>trends.find(r=>r.design===design&&r.measure===measure);
    const sections=Object.entries({step1:"Common trend · step",level2:"Separate trends · step",slope2:"Separate trends · annual slope change"});
    const td=(k,kind)=>{const r=markers.find(w=>w.marker===k&&w.kind===kind);return interval(r)};
    $("#brResult").innerHTML=`<h3>${v.event} · ${v.label}</h3>
    <p>Observed change in use: <b>${fmt(+v.use_pp)} percentage points</b>. Change in relative health: <b>${fmt(+v.health_sd,3)} SD</b> across ${v.outcomes} outcomes. Positive health values favor users.</p>
    <div class="scroll" tabindex="0"><table><thead><tr><th>Interrupted trend</th><th>Use (points)</th><th>Health gap (SD)</th><th>Health waves, before / after</th></tr></thead>
    <tbody>${sections.map(([k,title])=>{const r=tr(k,"health");return `<tr><th scope="row">${title}</th><td>${interval(tr(k,"use"))}</td><td>${interval(r,3)}</td><td>${r.pre} / ${r.post}</td></tr>`}).join("")}</tbody></table></div>
    <p class="wNote">Trend models use five common measures. Each series uses its supported waves; the pooled comparison uses only shared waves. Intervals reflect survey sampling, not uncertainty about the underlying trend.</p>
    <div class="scroll" tabindex="0"><table><thead><tr><th>Characteristic</th><th>Before → after among users</th><th>Change among users</th><th>Change in gap vs nonusers</th></tr></thead>
    <tbody>${Object.entries(names).map(([k,title])=>{const r=markers.find(w=>w.marker===k&&w.kind==="users");return `<tr><th scope="row">${title}</th><td>${fmt(+r.before)} → ${fmt(+r.after)}</td><td>${td(k,"users")}</td><td>${td(k,"gap")}</td></tr>`}).join("")}</tbody></table></div>
    <p class="wNote">pp = percentage points. Nominal 95% intervals. Another tracked product means any of the other six categories. These are different survey samples, not individual transitions.</p>`;
 }
 const pooled=Object.fromEntries(H.pool.map(r=>[r.test,r]));
 const poolRow=(k,title)=>{
   const r=pooled[k],f=v=>fmt(+v,3);
   return `<tr><th scope="row">${title}</th><td>${r.aligned_n} of ${r.n}</td><td>${f(r.estimate)} (${f(r.lo)} to ${f(r.hi)})</td><td>${+r.p<.001?"&lt;0.001":f(r.p)}</td></tr>`;
 };
 const models={demographic:"Demographic adjustment",crude:"Unadjusted",adjusted:"Demographics + education and smoking",
   demographic_component:"Crude minus demographic",component:"Demographic minus additional controls"};
 const opts=Object.fromEntries(H.targets.map(t=>[t.target,t.family+" · "+t.outcome]));
 const form=v=>v===""||v==null?"n/a":fmt(+v,2);
 main.innerHTML=section("Health associations before and after the news","Compare the health of supplement users and nonusers across 19 reporting episodes and products. Each row tests a change in the association, not an effect of reading the news.")+`
 <div class="wrap why">
 <a class="link" href="#methods/disagreement">Return to report dates, coverage and supplement use</a>
 <article class="panel">
 <h2>What changed when supplement use actually rose?</h2>
 <p>Across all 19 comparisons, a five-point increase in use corresponded to a 0.009 SD improvement in users’ relative health (95% CI −0.019 to 0.037). Use and relative health moved together in nine comparisons. The clearest change in who used a supplement was less use of other tracked products: −5.25 percentage points (−7.00 to −3.50).</p>
 <a href="files/publication_uptake.pdf"><img src="files/publication_uptake.png" alt="Nineteen changes in use and users’ relative health. The correlation was 0.22." style="width:100%;height:auto"></a>
 <h3>Inspect a single report</h3>
 <div class="rpExamples">${choose("brReport","Report and supplement",optionNames,"0")}</div><div id="brResult" aria-live="polite"></div>
 <details><summary>Compare user composition across all reports</summary>
 <p>Change per five-point increase in use. User shares of women and people taking another tracked product fell, but neither association survived correction when comparing reports about the same product.</p>
 <div class="scroll" tabindex="0"><table><thead><tr><th>Characteristic</th><th>Users</th><th>Gap vs nonusers</th><th>Users, within product</th></tr></thead><tbody>
 ${Object.entries(names).map(([k,title])=>`<tr><th scope="row">${title}</th>${[["composition","users"],["composition","gap"],["within product","users"]].map(([family,kind])=>`<td>${interval(B.slopes.find(r=>r.family===family&&r.target===k&&r.kind===kind))}</td>`).join("")}</tr>`).join("")}
 </tbody></table></div></details>
 <div class="wLinks"><a class="link" href="files/publication_uptake.pdf">Open scatterplot</a><a class="link" href="files/publication-analysis.zip">All estimates and code</a></div>
 </article>
 <article class="panel">
 <h2>Do the dates explain the pattern?</h2>
 <p>Subtracting the change between the two earlier surveys made 15 of 17 comparisons line up. But those earlier changes cover a different span of time. Fitting a separate step at the report date, against a common linear trend, gave −0.018 SD per five points of uptake (95% CI −0.062 to 0.026). Allowing separate trends also gave no clear evidence of healthier users.</p>
 <a href="files/publication_health_breaks.pdf"><img loading="lazy" src="files/publication_health_breaks.png" alt="Estimates under alternative time models and distributions of slopes at placebo dates" style="width:100%;height:auto"></a>
 <p>Ten of 19 uptake steps survived correction when only survey sampling uncertainty was counted. Only the vitamin E safety episode did when using residual variation around the trend instead. Sparse waves, overlapping reports and secular changes limit attribution.</p>
 <h3>Why the earlier subtraction stands out</h3>
 <p>The interval between the before and after averages spans three to four times the earlier interval. Subtracting one earlier change therefore leaves much of a steady trend intact. Across the 17 comparisons, larger increases in use went with <em>earlier</em> declines in relative health (r = −0.435). Subtracting those declines made the apparent improvement larger.</p>
 <p>At 30 other product windows, adding the earlier change improved forecasts of use but raised average absolute error for relative health from 0.033 to 0.051 SD. We would not treat that correction as a reliable estimate of a break at publication.</p>
 <details><summary>Same 17 comparisons, five outcomes and 3,386 matched schedules</summary>
 <div class="scroll" tabindex="0"><table><thead><tr><th>Rule</th><th>Same sign</th><th>SD per five points (95% CI)</th><th>Slopes at least as high</th></tr></thead><tbody>
 ${[["common raw","matched raw","Before vs after"],["common subtract","common_prior","Subtract one earlier change"],["common calendar","time scaled","Scale by elapsed time"],["local step","local trend","Step on local waves"],["full step","all waves","Step on all supported waves"]].map(([m,p,label])=>{const v=B.audit.find(r=>r.method===m),s=B.schedules.find(r=>r.panel===p&&r.metric==="slope5");return `<tr><th scope="row">${label}</th><td>${+v.same} / 17</td><td>${interval(v,3)}</td><td>${count(+s.as_large)} / ${count(+s.schedules)}</td></tr>`;}).join("")}
 </tbody></table></div>
 <p>The paired difference between one-change subtraction and the all-wave step was 0.046 SD (95% CI −0.005 to 0.097). The two estimates are imprecise, not evidence of opposite effects.</p>
 <p>We reassigned the observed reporting slots, retaining the number of episodes in each period, their order within product, joint reports and the outcomes available. With the original mix of outcomes only 87 schedules were feasible: 3 matched or exceeded the slope and 15 reached at least 15 aligned signs. The observed schedule is included. These ranks describe the calendar; publication was not randomized.</p>
 </details>
 <p><b>Why zero placebo matches can mislead.</b> With strict date exclusions and the five common outcomes, even the most favorable schedule could align only 10 signs, fewer than the 13 observed after subtraction. The matched calendar check above allows the actual dates.</p>
 <details><summary>Compare 10,000 alternative schedules per analysis</summary>
 <p>We moved the omitted wave, keeping joint reports together. Window comparisons retain their lengths in waves; trend fits use all supported waves. The main comparison skips other known reports for that product. The wider set allows those dates. Counts are simulations reaching or exceeding the observed slope, not causal p-values. Some episodes have only one eligible alternative.</p>
 <div class="scroll" tabindex="0"><table><thead><tr><th>Analysis</th><th>Comparisons</th><th>SD per five points</th><th>Median at other dates</th><th>At least as high</th></tr></thead><tbody>
 ${B.placebos.filter(r=>r.test==="slope5").map(r=>`<tr><th scope="row">${refs[r.panel.replace("_relaxed","")]}${r.panel.endsWith("_relaxed")?" · wider set":""}</th><td>${r.n}</td><td>${fmt(+r.observed,4)}</td><td>${fmt(+r.median,4)}</td><td>${count(Math.round(r.draws*r.tail))} / 10,000</td></tr>`).join("")}
 </tbody></table></div></details>
 <div class="wLinks"><a class="link" href="files/publication_health_breaks.pdf">Open timing figure</a><a class="link" href="files/supplement.pdf#page=${B.page}">Design, assumptions and results</a></div>
 </article>
 <article class="panel">
 <h2>Does the direction of the news matter?</h2>
 <p>After favorable news we expected more people to use the supplement and users to look healthier relative to nonusers. After discouraging news we expected the opposite. Use moved as predicted in 13 of 19 comparisons, but the health gap did so in only nine.</p>
 <p>Average use rose 3.79 percentage points after the four favorable reports and fell 0.35 points across the other 15 comparisons. The corresponding health profiles shifted by −0.026 and −0.010 standard deviations. The difference was −0.016 SD (95% CI −0.072 to 0.041).</p>
 <a href="files/publication_health_direction.pdf"><img src="files/publication_health_direction.png" alt="Use shifted in the predicted direction more often than the health gap. The pooled change in the health gap was close to zero." style="width:100%;height:auto"></a>
 <div class="wLinks"><a class="link" href="files/publication_health_direction.pdf">Open figure</a><a class="link" href="files/publication-analysis.zip">Results and analysis code</a></div>
 <details><summary>See pooled tests by outcome and message classification</summary>
 <p>Positive estimates favor the prediction. Changes are in standard deviations except for use, in percentage points. Counts describe signs, not significance. Intervals are 95% survey intervals for these reports. The tests are two-sided and nominal.</p>
 <div class="scroll" tabindex="0"><table><thead><tr><th>Measure</th><th>Predicted sign</th><th>Change (95% CI)</th><th>p</th></tr></thead><tbody>
 ${poolRow("uptake pp","Use (points)")}${poolRow("focus","Health · ten outcomes")}
 ${["death3","sbp","dbp","ldl","hdl","tc","tg","a1c","glucose","diabetes"].map(k=>poolRow(k,H.targets.find(t=>t.target===k).outcome)).join("")}
 ${poolRow("exclude mixed","Exclude mixed reports")}${poolRow("benefit or harm","Benefit or possible harm only")}${poolRow("common","Five common outcomes")}${poolRow("broad","Broader panel")}
 </tbody></table></div>
 <p>The pooled health score averages available full-window outcomes within each comparison, then weights comparisons equally. Higher HDL and lower values for the other nine markers count as favorable. Shared survey observations are accounted for in the intervals.</p>
 <p>Reports of no clear benefit are grouped with discouraging news, not evidence of harm. We counted WHI as discouraging and PHS II cancer as favorable. Omitting both gave a similar result. Of 330 possible ways to label four episodes favorable while keeping joint reports together and preserving product counts, 10 matched or exceeded the observed uptake shift and 253 the health shift. Preserving survey windows left just nine assignments, with two and five as large, respectively. These exploratory comparisons do not establish a response to publicity.</p>
 </details></article>
 <article class="panel">
 <h2>Can these methods recover a known effect?</h2>
 <p>We kept NHANES supplement use, demographics and survey weights, and changed the health measurements to create known associations. Each condition uses 10,000 draws. Compare what happens when the signal is absent, small or large.</p>
 <div class="rpExamples">${choose("simCase","Simulation and imposed effect",simCases,"tracking:0.0")}</div>
 <div id="simResult" aria-live="polite"></div>
 <a href="files/publication_health_simulation.pdf"><img src="files/publication_health_simulation.png" loading="lazy" alt="Before and after comparisons detect many shifts but are vulnerable to false positives from curved trends." style="width:100%;height:auto"></a>
 <details><summary>How unusual were the 15 aligned signs?</summary>
 <p>For the original outcome mix, including deaths and diagnoses, we simulated joint changes in estimates rather than modifying binary records. At least 15 of 17 signs aligned in 5 of 10,000 flat-null draws, 4 with random trend reversals and 13 with serial fluctuations. Those simulations model survey noise and selected backgrounds. The calendar check instead holds the observed histories fixed and changes the reporting dates. Neither accounts for choosing a rule after looking at the data.</p></details>
 <div class="wLinks"><a class="link" href="files/publication_health_simulation.pdf">Open simulation figure</a><a class="link" href="files/supplement.pdf#page=${B.simPage}">Simulation design</a><a class="link" href="files/publication-analysis.zip">All results and code</a></div>
 </article>
 <article class="panel">
 <h2>When only the later estimate looks convincing</h2>
 <p>Across 636 comparisons with complete survey windows, 81 adjusted associations excluded zero only after a report. Just nine of those 81 changed significantly at the nominal 5% level. No demographic change passed correction across the 636 tests.</p>
 <p>For example, after the GISSI-HF report, fish oil users appeared to have lower three-year mortality. The interval for the change still included zero. These samples overlap and may differ in ways unrelated to reporting.</p>
 <div class="rpExamples">${choose("phOutcome","Outcome",opts,"death3")}${choose("phModel","Adjustment",models,"demographic")}${saveBtn()}</div>
 <div id="phTable" aria-live="polite"></div>
 <p class="wNote">Intervals are nominal 95% intervals. The last column adjusts change tests across the 636 full-window comparisons for that model. For shorter windows, the value uses all 681 supported comparisons. A shorter survey window never shortens the follow-up horizon.</p>
 <details><summary>How to read the models</summary><p>Each period compares users minus nonusers. The demographic model controls for age, sex, their interaction, survey cycle and race/ethnicity. The additional model includes education and smoking history. The two subtraction options test what changes when adding controls on the same records. They preserve the correlation between fits.</p>
 <p>Diagnoses are prevalent, not incident. Mortality follow-up starts at examination and can cross report dates. Public linkage ends in 2019. Heart disease excludes stroke. Measurement methods and participation changed across surveys. The data do not show who saw a report.</p></details>
 </article>
 <article class="panel"><h2>Mortality and cardiometabolic outcomes</h2>
 <a href="files/publication_health_matrix.pdf"><img src="files/publication_health_matrix.png" loading="lazy" alt="Changes across 19 comparisons for ten health outcomes" style="width:100%;height:auto"></a>
 <div class="wLinks"><a class="link" href="files/publication_health_matrix.pdf">Outcome matrix</a><a class="link" href="files/publication_health_mortality.pdf">Mortality figure</a><a class="link" href="files/publication-analysis.zip">All tests, sources and code</a><a class="link" href="files/supplement.pdf#page=${H.page}">Supplement</a></div>
 </article></div>`;
 function render(){
   const key=$("#phOutcome").value,model=$("#phModel").value;
   const rows=H.cells.filter(r=>r.target===key);
   const selected=rows.map(r=>r.fits[model]).filter(Boolean);
   const extent=Math.max(0.001,...selected.flatMap(v=>[Math.abs(+v.lo),Math.abs(+v.hi)]));
   const x=v=>80+78*v/extent;
   const ci=(v,p)=>`<strong>${form(v[p+"estimate"])}</strong><br><small>${form(v[p+"lo"])} to ${form(v[p+"hi"])}</small>`;
   const body=rows.map(r=>{
     const v=r.fits[model];
     const label=`<th scope="row">${r.event} · ${r.label}<br><small>${r.date}</small></th>`;
     if(!v)return `<tr>${label}<td colspan="5">Not estimated: ${["pre","post"].filter(p=>r[p+"_status"]!=="ok").map(p=>(p==="pre"?"before":"after")+" · "+r[p+"_status"]).join("; ")}</td></tr>`;
     const q=r.full==="True"?v.q_full:v.q_main;
     const color=+v.estimate<0?"#a44122":"#006c66";
     const plot=`<svg width="160" height="26" aria-hidden="true"><path stroke="#99a9ab" d="M80 0v26"/><path d="M${x(+v.lo)} 13H${x(+v.hi)}" stroke="${color}" stroke-width="2"/><circle fill="${color}" cx="${x(+v.estimate)}" cy="13" r="4"/></svg>`;
     return `<tr>${label}<td>${ci(v,"pre_")}<br><small>${r.before} · n=${count(+r.pre_n)}</small></td>
     <td>${ci(v,"post_")}<br><small>${r.after} · n=${count(+r.post_n)}</small></td><td>${plot}</td>
     <td>${ci(v,"")}${r.full==="True"?"":"<br><small>Shorter window</small>"}</td><td>${+q<.001?"&lt;0.001":fmt(+q,3)}</td></tr>`;
   }).join("");
   $("#phTable").innerHTML=`<h3>${rows[0].outcome} · ${rows[0].unit==="pp"?"percentage points":rows[0].unit}</h3>
   <p>${selected.length} of 19 comparisons available. ${selected.length?"The center line is zero; horizontal intervals share a scale from −"+form(extent)+" to +"+form(extent)+".":""}</p>
   <div class="scroll" tabindex="0"><table><thead><tr><th>Report · product</th><th>Before</th><th>After</th><th>Change</th><th>After − before</th><th>Adjusted p</th></tr></thead><tbody>${body}</tbody></table></div>`;
   const fields=["event","product","date","target","outcome","unit","full","before","after","pre_status","post_status","pre_n","post_n","pre_users","post_users","model",...H.keys];
   exportData=[fields,...rows.map(r=>fields.map(f=>f==="model"?model:r[f]??r.fits[model]?.[f]??""))];
 }
 $("#brReport").onchange=viewReport;viewReport();
 $("#simCase").onchange=showSim;showSim();
 $("#phOutcome").onchange=render;$("#phModel").onchange=render;render();
}
