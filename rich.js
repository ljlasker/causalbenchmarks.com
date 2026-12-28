"use strict";
let richActive=null;
function richLoad(key,data){
 if(richActive?.key===key&&$("#richOutput"))richActive.open(data);
}
function richView(){
 const R=atlas.rich,Q=atlas.sweep.questions,M=R.methods;
 const groups={dose:"Nutrient benchmarks",cycle:"NHANES extensions",survey:"Survey proxies",school:"School indicators",meps:"MEPS · Cochrane",active:"MEPS · active comparators",other:"Birth cohorts and other studies"};
 const list=(items)=>Object.fromEntries(items.map(v=>[v,v]));
 main.innerHTML=section("Does adding controls help?","Compare the original estimates with two fits on the same retained records. The middle column isolates the effect of changing the sample.")+surveyTabs("adjustment")+`
 <div class="wrap panel pad rp sweep">
 <h2>Trial recovery and consistency</h2><a class="link" href="files/rich-comparison.pdf">View the one-page comparison</a>
 <p>Counts within 50% of the trial effect for nine nutrient benchmarks across continuous NHANES cycles. The final column asks a different question: how often did richer controls reduce the standard deviation across samples, across all eligible series?</p>
 <div class="rpScroll"><table><thead><tr><th>Method</th><th>Original</th><th>Retained</th><th>Rich</th><th>Smaller spread</th></tr></thead>
 <tbody>${Object.entries(M).map(([key,title])=>{
  const a=R.recovery.find(v=>v.method===key),b=R.summary.find(v=>v.method===key);
  return `<tr><th>${esc(title)}</th><td>${a.original_within50}/${a.n}</td><td>${a.demo_within50}/${a.n}</td><td><strong>${a.within50}/${a.n}</strong></td><td>${b.smaller}/${b.series}</td></tr>`;
 }).join("")}</tbody></table></div>
 <p>Numerators and denominators count repeated comparisons, not independent trials. For each median, the demographic comparator is the age and sex curve.</p>
 <details><summary>Historical NHANES, HHANES and international studies</summary>
 <p>Primary nutrient references only. Where one sample offered multiple measures, we used 24-hour urine in preference to recall, then spot estimates. Historical surveys and international studies cover a different mix of questions. Direction requires a 95% interval excluding zero on the reference side.</p>
 <div class="rpScroll"><table><thead><tr><th>Method</th><th>Original</th><th>Retained</th><th>Rich</th><th>Direction: retained</th><th>Direction: rich</th></tr></thead>
 <tbody>${R.external.map(a=>`<tr><th>${esc(M[a.method])}</th><td>${a.original_within50}/${a.n}</td><td>${a.demo_within50}/${a.n}</td><td>${a.within50}/${a.n}</td><td>${a.demo_same}/${a.n}</td><td>${a.same}/${a.n}</td></tr>`).join("")}</tbody></table></div></details>
 <details><summary>What changes if the model choices stay fixed?</summary>
 <p>Each pair uses the same age formula, weights and participants. We compare age and sex with the largest supported set in each category. The table summarizes the medians of these paired fits. The last two columns count estimates within 50% of the reference.</p>
 <div class="rpScroll"><table><thead><tr><th>Controls</th><th>Sample</th><th>Smaller spread</th><th>Age and sex</th><th>Added controls</th></tr></thead><tbody>
 ${R.blocks.map(b=>`<tr><th>${({nonclinical:"Nonclinical",nondiet:"Including clinical",maximal:"Most extensive"})[b.method]}</th><td>${b.scope==="all"?"Full sample":"Including subgroups"}</td><td>${b.smaller}/${b.series}</td><td>${b.demo_hit}/${b.primary}</td><td>${b.rich_hit}/${b.primary}</td></tr>`).join("")}</tbody></table></div></details>
 <h2>Compare estimates</h2>
 <div class="rpExamples">${choose("richGroup","Collection",groups,"dose")}<div id="richTargets" style="max-width:100%"></div></div>
 <div id="richOutput" aria-live="polite"></div>
 <div class="rpExamples"><a class="link" href="files/supplement.pdf#page=${R.page}">Analysis rules and limitations</a><a class="link" href="https://github.com/ljlasker/causalbenchmarks.com/releases/download/v1.0/rich-analysis.zip">All fits, decisions and code</a></div></div>`;
 const targets=()=>{
  const g=$("#richGroup").value;
  const pairs=Object.keys(R.catalog).filter(k=>Q[k].suite===g).map(k=>[k,Q[k].title]).sort((a,b)=>a[1].localeCompare(b[1]));
  $("#richTargets").innerHTML=choose("richQuestion","Question",Object.fromEntries(pairs),g==="dose"?"dose:bench_sodium_sbp":pairs[0][0]);
  $("#richQuestion").onchange=load;load();
 };
 function load(){
  const key=$("#richQuestion").value;
  richActive={key,open:data=>show(key,data)};
  $("#richOutput").innerHTML="<p>Loading estimates…</p>";
  const script=document.createElement("script");script.src="adjustment/"+R.catalog[key]+".js";
  script.onerror=()=>{if(richActive?.key===key)$("#richOutput").textContent="Could not load this question. The aggregate files are available below.";};
  document.head.appendChild(script);
 }
 function show(key,data){
  const q=Q[key],samples=q.samples.map(row=>({...Object.fromEntries(atlas.sweep.keys.map((k,i)=>[k,row[i]])),...data.samples[row[0]]}));
  const programs=[...new Set(samples.map(s=>s.series))];
  const ids=Object.keys(M).filter(k=>samples.some(s=>s.fits[k]));
  if(!ids.length){$("#richOutput").textContent="No supported richer comparison. "+[...new Set(samples.map(s=>s.status))].join("; ");return;}
  $("#richOutput").innerHTML=`<div class="rpExamples">${choose("richMethod","Method",Object.fromEntries(ids.map(k=>[k,M[k]])),ids.includes("All participants")?"All participants":ids[0])}
  ${choose("richSeries","Series",{"all":"All files",...list(programs)},programs.includes("Continuous NHANES")?"Continuous NHANES":"all")}
  ${q.scaled_unit?choose("richUnits","Units",{dose:"Per dose",raw:"Observed difference"},"dose"):""}${saveBtn()}</div>
  <div id="richRows"></div><h2>Specification curve</h2><div id="richChoice" class="rpExamples"></div><div id="richDetails"></div>`;
  function draw(){
   const series=$("#richSeries").value,rows=samples.filter(s=>series==="all"||s.series===series),m=$("#richMethod").value;
   const scaled=q.scaled_unit&&$("#richUnits").value==="dose",val=scaled?"scaled":"estimate",suffix=scaled?"scaled_":"";
   const unit=scaled?q.scaled_unit:q.unit==="pp"?"percentage points":q.unit;
   const f=v=>v==null?"Not available":fmt(v,3);
   const head=["Original","Retained","Rich"],prefix=["original_","demo_",""];
   const value=(r,p)=>r?.[p+val];
   const anchor=scaled?rows.find(s=>s.fits[m]?.anchor!=null)?.fits[m].anchor:null;
   const cell=(r,p)=>{
    if(value(r,p)==null)return "<td>Not estimable</td>";
    const lo=r[p+suffix+"lo"],hi=r[p+suffix+"hi"];
    const ci=lo==null?`P5–95: ${f(r[p+suffix+"p05"])} to ${f(r[p+suffix+"p95"])}`:`95% CI: ${f(lo)} to ${f(hi)}`;
    return `<td><strong style="color:${p?"#86472a":"#007265"}">${f(value(r,p))}</strong><small>${ci} · n = ${count(r[p+"n"])}</small></td>`;
   };
   $("#richRows").innerHTML=`<p>${esc(unit)}${anchor==null?"":" · Reference: "+f(anchor)}. Methods can further restrict the retained sample. Percentiles describe the spread of models, not a confidence interval.</p>
    <div class="rpScroll"><table><thead><tr><th>Sample</th>${head.map(a=>`<th>${a}</th>`).join("")}</tr></thead><tbody>
    ${rows.map(s=>`<tr><th>${esc(s.label)}<small>${count(s.eligible)} eligible · ${count(s.n)} retained</small></th>${s.fits[m]?prefix.map(p=>cell(s.fits[m],p)).join(""):`<td colspan="3">${esc(s.status==="ok"?"Not estimable with these controls":s.status)}</td>`}</tr>`).join("")}</tbody></table></div>
    <p>Trial-style weighting cannot supply missing treatment initiation or follow-up. Group fixed effects use reconstructed groups in continuous NHANES. Survey proxies can differ in measurement.</p>`;
   exportData=[["question","method","sample","unit","eligible","retained","adjustment","estimate","lo","hi","p05","p95","fit_n","controls"],...rows.flatMap(s=>prefix.map((p,i)=>{
    const r=s.fits[m];return [q.title,m,s.label,unit,s.eligible,s.n,head[i],value(r,p)??"",r?.[p+suffix+"lo"]??"",r?.[p+suffix+"hi"]??"",r?.[p+suffix+"p05"]??"",r?.[p+suffix+"p95"]??"",r?.[p+"n"]??"",p?"age and sex":m==="Full grid"||m==="All participants"?s.grid:s.controls];
   }))];
   const files=rows.filter(s=>s.specs.length);
   $("#richChoice").innerHTML=files.length?choose("richFile","File",Object.fromEntries(files.map(s=>[s.dataset,s.label])),files[0].dataset):"No supported curve for this selection.";
   if(!files.length){$("#richDetails").innerHTML="";return;}
   function select(){
    const s=files.find(a=>a.dataset===$("#richFile").value);
    const groups=list([...new Set(s.specs.map(a=>a[1]))]);groups.all="All retained participants";groups.every="Include all subgroups";
    $("#richDetails").innerHTML=`<div class="rpExamples">${choose("richSub","Subgroup",groups,"all")}${choose("richWeight","Weights",{both:"Both weightings",analysis:"Analysis weights",unit:"Unit weights"},"both")}</div>
    <p>Fixed rich controls: ${esc(s.controls.replaceAll("; ",", ").replaceAll(";",", ")||"Not supported")}</p><div id="richCurve"></div>`;
    function plot(){
     const sub=$("#richSub").value,w=$("#richWeight").value;
     const offset=scaled?6:3;
     const fits=s.specs.filter(a=>(sub==="every"||a[1]===sub)&&(w==="both"||data.forms[a[0]][1]===w)&&a[offset]!=null).sort((a,b)=>a[offset]-b[offset]);
     if(!fits.length){$("#richCurve").textContent="No estimates for this combination.";return;}
     const extent=fits.flatMap(a=>a.slice(offset+1,offset+3)),lo=Math.min(0,...extent),hi=Math.max(0,...extent);
     const pos=v=>20+200*(hi-v)/(hi-lo||1);
     const x=i=>100+740*(i+.5)/fits.length;
     const color=a=>data.forms[a[0]][1]==="analysis"?"#007265":"#984821";
     const fields=[...new Set(fits.flatMap(a=>data.forms[a[0]][2].split(";")))].filter(v=>v!=="constant");
     const labels=["unit weights",...fields];
     const h=265+labels.length*15;
     const sets=fits.map(a=>new Set(data.forms[a[0]][2].split(";").concat(color(a)==="#007265"?[]:["unit weights"])));
     const show=(i)=>{
      const a=fits[i],[age,weight,cols]=data.forms[a[0]];
      $("#richPoint").textContent=`Model ${i+1} of ${fits.length}: ${f(a[offset])} [${f(a[offset+1])}, ${f(a[offset+2])}] · ${unit} · n = ${count(a[2])} · ${a[1]} · ${age} age · ${weight} weights · ${cols.replaceAll(";",", ")}`;
     };
     $("#richCurve").innerHTML=`<p>${count(fits.length)} models sorted by estimate · teal: analysis weights · rust: unit weights. Vertical lines show 95% intervals. Move the slider to inspect any model.</p>
     <input id="richIndex" type="range" aria-label="Ranked model" style="width:100%;accent-color:#007265" min="0" max="${fits.length-1}" value="${Math.floor(fits.length/2)}"><p id="richPoint" style="overflow-wrap:anywhere"></p>
     <div class="rpScroll"><svg viewBox="0 0 860 ${h}" style="min-width:780px;width:100%" role="img" aria-label="Ordered estimates, confidence intervals and included controls">
     ${[...new Set([lo,0,hi])].map(v=>`<text x="92" y="${pos(v)+4}" text-anchor="end" font-size="12">${f(v)}</text><path stroke="${v?"#dbe4e3":"#627173"}" d="M100 ${pos(v)}H840"/>`).join("")}
     ${fits.map((a,i)=>`<path stroke="${color(a)}" opacity="${fits.length>200?.22:.6}" d="M${x(i)} ${pos(a[offset+1])}V${pos(a[offset+2])}"/>`).join("")}
     ${fits.map((a,i)=>`<circle fill="${color(a)}" cx="${x(i)}" cy="${pos(a[offset])}" r="${fits.length>200?1.3:2.5}"/>`).join("")}
     ${labels.map((v,j)=>{
      let path="",start=-1;
      for(let i=0;i<=sets.length;i++){
       if(sets[i]?.has(v)){if(start<0)start=i;}
       else if(start>=0){path+=`M${100+740*start/sets.length} ${248+j*15}H${100+740*i/sets.length}`;start=-1;}
      }
      return `<text x="94" y="${251+j*15}" text-anchor="end" font-size="10">${esc(v.length>18?v.slice(0,17)+"…":v)}</text><path stroke="#42786f" stroke-width="8" d="${path}"/>`;
     }).join("")}<path id="richMarker" stroke="#b87224" stroke-width="1.5"/></svg></div>`;
     const move=()=>{const i=+$("#richIndex").value;show(i);$("#richMarker").setAttribute("d",`M${x(i)} 8V${h}`);};
     $("#richIndex").oninput=move;move();
    }
    $("#richSub").onchange=plot;$("#richWeight").onchange=plot;plot();
   }
   $("#richFile").onchange=select;select();
  }
  $("#richMethod").onchange=draw;$("#richSeries").onchange=draw;if(q.scaled_unit)$("#richUnits").onchange=draw;draw();
 }
 $("#richGroup").onchange=targets;targets();
}
