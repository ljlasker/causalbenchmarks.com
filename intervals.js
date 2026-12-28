"use strict";
function intervalView(){
 const sets={All:"All comparisons","Common support":"Same cases for 17 methods",within_trial_suite:"Original 16 trials",diet_followup:"Dietary follow-up",
  "Repeated diet":"Repeated diet only",salt_comparisons:"Thai salt trial",international_trials:"Ten international trials",
  "International earlier":"International · earlier marker","International concurrent":"International · concurrent marker",
  "Nutrition excluding coverage":"Exclude stroke, WASH and program coverage","No small flags":"Exclude small groups",nepal_trial:"Nepal · no cluster IDs"};
 const bars=(s,o,u,n)=>{
   if(!n)return "No intervals";
   return `<div class="ivBar" aria-hidden="true"><i style="width:${100*s/n}%"></i><i style="width:${100*u/n}%"></i><i style="width:${100*o/n}%"></i></div>`;
 };
 main.innerHTML=section("Which methods recover direction?","A method recovers direction only when its 95% interval and the arm difference interval exclude zero on the same side.")+`
 <div class="wrap salt iv">
 <div class="saltNav"><a href="#methods/suite">Original trial panels</a><a href="#methods/diet">Dietary follow-up</a><a href="#surveys/international/panels">International trials</a><a href="files/trial-intervals.zip" download>Intervals, results and code ↓</a></div>
 <article class="panel"><h2>Compare methods on the same records</h2>
 <p>Of 453 comparisons, 348 support inference. Ninety-seven have a clear assignment direction. Participants, exposures and outcomes recur, so these counts do not represent independent trials.</p>
 <div class="saltFilters">${choose("ivSet","Comparison set",sets,"All")}${choose("ivScale","Projection scale",{Main:"Split · prevalence shift",Dose:"Split · dose shift"},"Main")}</div>
 <div id="ivResults" aria-live="polite"></div>
 <details><summary>Intervals and exclusions</summary>
 <p>We refit the weighting, standardization, targeted, score and specification-median models in 999 bootstrap samples. We rematched without replacement of sampling units in 999 subsamples for both matching methods. Assignment, regression and augmented estimates retain influence-based intervals.</p>
 <p>We resampled people within assigned arms, whole clusters within arms or whole hospitals. We excluded comparisons lacking usable group identifiers (39), with fewer than 30 units (50) or too few events (16). Missing intervals do not count as failures. Small differences in these rates do not establish superiority.</p>
 <p>Changing the projection option affects split methods only. Continuous methods use the observed mean marker difference. The dose option rescales the split estimate using the high–low marker separation. The common set requires intervals for 17 broadly applicable methods. Trial-style weighting, group fixed effects, comparator-only estimates and the split median have additional eligibility rules.</p></details>
 </article></div>`;
 const fraction=(x,n)=>+n?`${x}/${n} (${Math.round(100*x/n)}%)`:"—";
 function draw(){
  const rows=atlas.directions.filter(r=>r.panel===$("#ivSet").value&&r.scale===$("#ivScale").value);
  const body=rows.map(r=>`<tr><th scope="row">${esc(r.method)}</th><td>${bars(+r.same,+r.opposite,+r.unresolved,+r.both)}</td>
   <td>${fraction(r.same,r.both)}</td><td>${r.unresolved}</td><td>${r.opposite}</td><td>${r.unavailable}</td>
   <td>${fraction(r.observation_directional,r.unclear_both)}</td></tr>`).join("");
  $("#ivResults").innerHTML=`<p class="ivLegend"><span>Same direction</span><span>Unresolved</span><span>Opposite</span></p>
   <div class="saltScroll"><table><thead><tr><th scope="col">Method</th><th>Directional assignments</th><th>Same</th><th>Unresolved</th><th>Opposite</th><th>Missing CI</th><th>Clear if arm unclear</th></tr></thead><tbody>${body}</tbody></table></div>
   <p>Same-direction rates use comparisons with a clear assignment result and an available prediction interval. The last column uses a different denominator: assignment intervals that include zero. These are not proven null effects.</p>`;
 }
 $("#ivSet").onchange=$("#ivScale").onchange=draw;
 draw();
}
