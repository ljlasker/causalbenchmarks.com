"use strict";
function internationalPanels(){
 const {cells,models,page}=atlas.panels;
 const choices=Object.fromEntries([...new Set(cells.map(c=>c.trial))].map(k=>[k,k]));
 const key=c=>[c.outcome,c.marker,c.period].join(" · ");
 const options=trial=>Object.fromEntries(cells.filter(c=>c.trial===trial).map(c=>[c.cell,key(c)]));
 main.innerHTML=section("Inside ten randomized trials","Each comparison uses the same people for both estimates. Assignment contrasts entire interventions. A measured marker may capture only one pathway.")+
 surveyTabs("international")+`<div class="wrap salt">
 <div class="saltNav"><a href="#surveys/international">International electrolytes</a><a href="#surveys/international/trials">Salt trials</a><a href="#surveys/international/panels" aria-current="true">Ten other trials</a></div>
 <section class="panel"><h2>Assignment and prediction</h2>
 <p>Of 143 comparisons, 85 measured the marker before the outcome. Only 30 of these had a statistically clear arm difference. Flexible regression recovered 16 of those directions and came within 20% of the assigned difference twice. Twenty of the 30 comparisons came from two Malawian iron trials.</p>
 <div class="saltFilters">${choose("ipStudy","Trial panel",choices,"REVAMP-TT")}<span id="ipChoices">${choose("ipCell","Outcome, marker and window",options("REVAMP-TT"),27)}</span></div>
 <div id="ipGraph" aria-live="polite"></div>
 <div class="saltFilters">${choose("ipScale","Split prediction",{split:"Split · prevalence shift",dose:"Split · dose shift"},"split")}</div>
 <div id="ipResults"></div>
 <details><summary>Interpreting the estimates</summary>
 <p>The chart uses continuous markers. A green diamond marks the observed assignment difference. Lines show nominal 95% intervals, including a bootstrap interval for the specification median. No interval is inferred when unavailable. The table lists all supported methods; gap means prediction minus assignment.</p>
 <p>Flexible regression pools the two arms. The within-arm model adjusts for assignment. Comparator only fits the slope without outcomes from the active arm. The dose option rescales split contrasts by the mean marker shift divided by the high–low separation. Missing family identifiers prevent interval estimation for infant outcomes.</p>
 <p>REVAMP Extended and REVAMP infants are follow-ups of REVAMP. Complete cases can differ from the randomized population. Multiple visits, outcomes and markers are correlated, and a mediator such as weight is not a dietary dose. These exploratory results are separate from the primary benchmarks.</p></details>
 </section><div class="saltNav"><a href="#methods/intervals">Direction recovery</a><a href="files/supplement.pdf#page=${page}">Methods and sources · S16a ↗</a><a href="files/international-trials.zip" download>Download aggregate data and methods ↓</a></div></div>`;
 const range=(x,a,b)=>a==null?fmt(x):`${fmt(x)} (${fmt(a)}, ${fmt(b)})`;
 function renderPanel(){
  const c=cells.find(r=>r.cell===Number($("#ipCell").value));
  const rows=models.filter(r=>r.cell===c.cell);
  const dose=$("#ipScale").value==="dose";
  const selected=["Crude","Flexible","Within arm","Comparator only","Specification median"].map(k=>rows.find(r=>r.method===k));
  const points=[["Assignment",c.assignment,c.trial_lo,c.trial_hi],
   ...selected.map(r=>[r.method,r.estimate,r.lo,r.hi])];
  const bounds=points.flatMap(a=>a.slice(1)).filter(Number.isFinite);
  const left=Math.min(0,...bounds),right=Math.max(0,...bounds);
  const pos=x=>5+90*(x-left)/(right-left||1);
  const outside=selected[3].active_outside;
  $("#ipGraph").innerHTML=`<div class="saltResult"><b>${esc(c.outcome)} · ${esc(c.unit)}</b> · ${c.n} complete cases · ${c.timing==="Earlier"?"Marker before outcome":"Concurrent marker"}</div>
  <p>${esc(c.marker)} · ${esc(c.period)}. ${fmt(100*outside,1)}% of active-arm marker values or changes were outside the comparator range.</p>
  ${points.map(([label,x,a,b],i)=>`<div class="saltRow"><span>${label}</span><div class="saltTrack" aria-hidden="true">
   <u style="left:${pos(0)}%"></u><u style="left:${pos(c.assignment)}%"></u>
   ${a==null?"":`<b style="left:${pos(a)}%;width:${pos(b)-pos(a)}%"></b>`}
   <em class="${i?"":"hit"}" style="left:${pos(x)}%"></em></div><span>${range(x,a,b)}</span></div>`).join("")}
  <p>Dashed line: assignment. Intervals: 95% confidence intervals where available, including the bootstrap interval for the median.</p>`;
  $("#ipResults").innerHTML=`<div class="saltScroll"><table><thead><tr><th>Method</th><th>Prediction</th><th>Gap</th></tr></thead><tbody>
  ${rows.map(r=>{
   const linear=dose&&r.binary==="True";
   const x=linear?r.linear_scale:r.estimate;
   return `<tr><th scope="row">${esc(r.method)}</th><td>${linear?range(x,r.linear_lo,r.linear_hi):range(x,r.lo,r.hi)}</td><td>${fmt(x-c.assignment)}</td></tr>`;
  }).join("")}</tbody></table></div>`;
 }
 $("#ipStudy").onchange=()=>{
  const opts=options($("#ipStudy").value);
  $("#ipChoices").innerHTML=choose("ipCell","Outcome, marker and window",opts,Object.keys(opts)[0]);
  $("#ipCell").onchange=renderPanel;
  renderPanel();
 };
 $("#ipCell").onchange=$("#ipScale").onchange=renderPanel;
 renderPanel();
}
