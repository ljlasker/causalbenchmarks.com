"use strict";
function cohortView(){
 const {estimates,spread,gaps,page}=atlas.cohorts;
 const options={Adjusted:"Adjusted regression",Matched:"Exact cell matching","Common mix":"Common population",IPTW:"IPTW",Unweighted:"Unweighted raw means"};
 const notes={Adjusted:"Regression compares the two groups within the same cells, with a common slope.",
  Matched:"All higher-exposure participants are compared with lower-exposure participants in their cell. Each sample keeps the composition of its higher-exposure group.",
  "Common mix":"Every cell gets equal weight in every sample. This describes the same synthetic population, not the local survey population.",
  IPTW:"Weighting by the inverse of each cell’s exposure probability targets the full local sample.",
  Unweighted:"Both columns are unadjusted. Only the first uses survey weights."};
 const questions={school:"Soft drinks and current BMI",grade1:"Activity and grade 1 BMI",grade5:"Activity and grade 5 BMI"};
 const interval=r=>`${fmt(+r.estimate,2)} [${fmt(+r.lo,2)}, ${fmt(+r.hi,2)}]`;
 main.innerHTML=section("Same analysis, different samples","Read down a column to compare samples. Read across to see what the method changes. Each row uses the same participants for both estimates.")+surveyTabs("protocol")+`
 <div class="wrap panel pad rp">
 <div class="rpExamples">${choose("ccPanel","Comparison",questions,"school")}${choose("ccMethod","Method",options,"Matched")}${saveBtn()}</div>
 <div id="ccRows"></div>
 <div class="rpExamples">${figLink("10","All comparisons · Figure 10")} <a class="link" href="files/supplement.pdf#page=${page}">How the samples were matched</a> <a class="link" href="files/cohort-contrasts.zip">Data and analysis code</a></div>
 </div>`;
 function draw(){
  const panel=$("#ccPanel").value,method=$("#ccMethod").value;
  const school=panel==="school",limit=school?1.8:.8;
  const pos=x=>50+48*(+x)/limit;
  const rows=estimates.filter(r=>r.panel===panel);
  const raw=rows.filter(r=>r.method==="Crude").sort((a,b)=>a.site.localeCompare(b.site)||a.year.localeCompare(b.year));
  const series=raw.map(r=>[r,rows.find(s=>s.sample===r.sample&&s.method===method)]);
  const band=(r,j)=>`<td><div class="rpBand" style="color:${j?"#007265":"#9c491e"}" aria-hidden="true"><i style="left:50%"></i>
    <span style="left:${pos(r.lo)}%;width:${pos(r.hi)-pos(r.lo)}%"></span><b style="left:${pos(r.estimate)}%;border:2px solid currentColor;${r.lo*r.hi<=0?"background:white":""}"></b></div>
    <div class="rpNums">${interval(r)}</div></td>`;
  function info(m){
   if(school){
    const s=spread.find(r=>r.panel===panel&&r.method===m);
    return `Span <strong>${fmt(+s.span,2)}</strong> · I² ${fmt(+s.i2,1)}% · Q test p = ${fmt(+s.Q_p,3)}`;
   }
   const g=gaps.find(r=>r.panel===panel&&r.method===m&&r.quantity==="Earlier minus later");
   return `Cohort gap <strong>${interval(g)}</strong>`;
  }
  $("#ccRows").innerHTML=`<h2>${questions[panel]}</h2>
  <p>${school?"Seven separate school surveys of 13–17-year-olds. Daily versus less frequent nondiet soft drinks in the past week. Cells combine age in years and sex.":"Two US kindergarten cohorts. Activity on at least five versus at most two days per week. Cells combine sex with kindergarten BMI bands cut at 15, 17 and 19."}</p>
  <p>${notes[method]}</p>
  <div class="rpScroll"><table><thead><tr><th>Sample</th>${["Crude · survey weighted",options[method]].map(m=>`<th>${m}<div class="rpAxis"><span>−${limit}</span><span>0</span><span>+${limit}</span></div></th>`).join("")}</tr></thead>
  <tbody>${series.map(pair=>`<tr><th>${esc(pair[0].site)}<small>${pair[0].year} · n = ${count(+pair[0].n)}</small></th>${pair.map(band).join("")}</tr>`).join("")}
  <tr><th>${school?"Site differences":"Earlier minus later"}</th><td>${info("Crude")}</td><td>${info(method)}</td></tr></tbody></table></div>
  <p>Higher minus lower exposure in kg/m² [95% CI]. Hollow points include zero. ${school?"The span is the highest minus the lowest point estimate. The Q test asks whether the estimates differ more than expected from sampling uncertainty.":"A gap near zero can still have a wide interval."} Matching measured characteristics does not remove unmeasured differences.</p>
  <details><summary>Group means and sample sizes</summary>
  <div class="rpScroll"><table><thead><tr><th>Sample</th><th>Method</th><th>High n</th><th>Low n</th><th>High mean</th><th>Low mean</th></tr></thead><tbody>${series.flat().map(r=>`<tr><th>${esc(r.site)} ${r.year}</th><td>${r.method}</td><td>${count(+r.high)}</td><td>${count(r.n-r.high)}</td><td>${fmt(+r.high_mean,2)}</td><td>${fmt(+r.low_mean,2)}</td></tr>`).join("")}</tbody></table></div>
  <p>Counts are unweighted. Means use each method’s implied weights. The adjusted regression uses the same overlap-weighted cell mix for both groups.</p></details>`;
  const columns=Object.keys(raw[0]);
  exportData=[columns,...series.flat().map(r=>columns.map(k=>r[k]))];
 }
 $("#ccPanel").onchange=draw;$("#ccMethod").onchange=draw;draw();
}
