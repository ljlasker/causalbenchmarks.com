"use strict";
function sweepView(){
 const {questions,keys,methods,page,total}=atlas.sweep;
 const groups={dose:"Nutrients and blood markers",cycle:"NHANES extensions",survey:"Survey proxies",
  school:"School indicators",meps:"MEPS · Cochrane",active:"MEPS · active comparators",other:"PISA and prospective cohorts"};
 const names={Unweighted:"Unweighted means",Crude:"Crude means",Adjusted:"Adjusted regression",
  Matched:"Exact cell matching",IPTW:"IPTW","Common mix":"Equal cell weights"};
 Object.assign(names,Object.fromEntries(methods.slice(6).map(k=>[k,k])));
 Object.assign(names,{"Trial weighting":"Trial-style IPW","Household FE":"Household / proxy FE","Curve median":"Specification median","PS-IPTW":"Propensity IPTW","PSM":"Propensity matching"});
 const notes={Unweighted:"No weights or covariates.",Crude:"Uses the supplied analysis weights where available.",
  Adjusted:"A common slope with separate intercepts for each age and sex cell.",
  Matched:"The lower-exposure group takes the cell distribution of the higher-exposure group in each sample.",
  IPTW:"The exposure groups take the cell distribution of the local sample.",
  "Common mix":"Each retained cell has the same weight. Only identical cell sets have the same target mix."};
 Object.assign(notes,{
  "PSM":"One control per exposed participant, without replacement. At least 200 pairs within a 0.2 SD logit caliper. Intervals condition on the pairs.",
  "Spline OLS":"Age modeled with a natural cubic spline where supported, with additive sex adjustment.",
  "Flexible OLS":"Separate four-basis age curves by sex.",
  "PS-IPTW":"Inverse treatment weighting from a flexible age and sex propensity model.",
  "Overlap":"Weighting toward participants who could plausibly be in either exposure group.",
  "Entropy":"Reweights controls to match exposed participants on age and sex model terms.",
  "AIPW":"Outcome standardization plus inverse-propensity-weighted residuals.",
  "G-computation":"Average predicted difference from separate models in the two arms.",
  "DML":"Cross-fitted regression of outcome residuals on exposure residuals, with whole clusters held out.",
  "TMLE":"Cross-fitted outcome regression with a targeted identity-link update.",
  "Household FE":"Within discordant groups only. Continuous NHANES uses reconstructed household proxies, not verified households.",
  "Trial weighting":"Stabilized weights with support restrictions and truncation. Not a full target-trial emulation: treatment initiation and prospective time zero are often unavailable.",
  "Curve median":"Median across distinct age, sex and weighting specifications. Brackets give approximate 95% uncertainty for the median, not the range across models."
 });
 const unpack=q=>q.samples.map(row=>({...Object.fromEntries(keys.map((k,i)=>[k,row[i]])),fits:row.at(-1)}));
 const options=items=>Object.fromEntries(items.map(k=>[k,names[k]]));
 const label=q=>q.suite==="dose" || q.suite==="survey" || q.suite==="school"?q.title:q.category+" · "+q.title;
 const cells=id=>id.slice(1).split("").map(i=>["<12","12–17","18–39","40–59","60+"][i>>1]+(i%2?" F":" M")).join(", ");
 main.innerHTML=section("How far apart are the estimates?","Compare samples down each column and methods across each row. All methods start from the same eligible sample. Matching, support restrictions and group comparisons can change who contributes.")+surveyTabs("sweep")+`
 <div class="wrap panel pad rp sweep">
 <div class="rpExamples">${choose("swGroup","Collection",groups,"dose")}<div id="swTargets"></div></div>
 <div class="rpExamples" id="swFilters"></div>
 <div class="rpExamples">${choose("swLeft","First method",options(methods),"Crude")}${choose("swRight","Second method",options(methods),"AIPW")}${saveBtn()}</div>
 <div id="swOutput"></div>
 <div id="swCurve"></div>
 <div class="rpExamples"><a href="files/supplement.pdf#page=${page}" class="link">Methods and sensitivity checks</a>
 <a class="link" href="files/protocol-sweep.zip">All ${count(total)} main estimates, exclusions and code</a></div>
 </div>`;
 let q,samples,sets;
 function targets(){
  const group=$("#swGroup").value;
  const pairs=Object.entries(questions).filter(([,v])=>v.suite===group).sort((a,b)=>label(a[1]).localeCompare(label(b[1])));
  const preferred={dose:"dose:bench_sodium_sbp",survey:"survey:x_activity_bmi",other:"other:moderate_activity_days",cycle:"cycle:st_dairy_sbp"};
  const pick=pairs.find(([id])=>id===preferred[group])||pairs.reduce((a,b)=>a[1].samples.length>b[1].samples.length?a:b);
  $("#swTargets").innerHTML=choose("swQuestion","Question",Object.fromEntries(pairs.map(([id,v])=>[id,label(v)])),pick[0]);
  $("#swQuestion").onchange=filters;filters();
 }
 function filters(){
  q=questions[$("#swQuestion").value];samples=unpack(q);
  const by=new Map();
  for(const r of samples.filter(r=>r.selected)){
   const id=[r.series,r.support,r.weights==="unit"?"unit":"weighted"].join("|");
   if(!by.has(id))by.set(id,[]);
   by.get(id).push(r);
  }
  sets=[...by.values()].sort((a,b)=>Number(b[0].series==="Continuous NHANES")-Number(a[0].series==="Continuous NHANES")||b.length-a.length);
  if(["dose","survey"].includes(q.suite)){
   const pool=new Map();
   for(const r of samples.filter(r=>r.selected)){
    const measure=q.suite==="dose"?r.series.split(" / ")[1]||"Recall":"Proxy";
    const id=[measure,r.support,r.weight_type].join("|");
    if(!pool.has(id))pool.set(id,[]);
    pool.get(id).push(r);
   }
   for(const a of pool.values()){
    if(new Set(a.map(r=>r.family)).size<2)continue;
    const largest=[...a].sort((x,y)=>y.n-x.n||x.dataset.localeCompare(y.dataset)).filter((r,i,arr)=>arr.findIndex(s=>s.family===r.family)===i);
    a.caption="Across programs";largest.caption="Largest per program";
    sets.push(a,largest);
   }
  }
  const opts=Object.fromEntries(sets.map((s,i)=>["s"+i,(s.caption||s[0].series)+" · "+s.length+" samples · "+s[0].support+(s[0].weights==="unit"?" · unit weights":"")]));
  opts.all="All files · "+samples.length+" (different populations)";
  $("#swFilters").innerHTML=choose("swSet","Series and support",opts,"s0")+(q.scaled_unit?choose("swScale","Units",{dose:"Per dose",raw:"Observed difference"},"dose"):"");
  $("#swSet").onchange=draw;if(q.scaled_unit)$("#swScale").onchange=draw;draw();
 }
 function draw(){
  const key=$("#swSet").value,all=key==="all",rows=all?samples:sets[+key.slice(1)];
  const scale=q.scaled_unit&&$("#swScale").value==="dose",unit=scale?q.scaled_unit:q.unit==="pp"?"percentage points":q.unit;
  const sel=[$("#swLeft").value,$("#swRight").value];
  const raw=(r,m)=>r.fits[methods.indexOf(m)];
  const values=(r,m)=>{
   const a=raw(r,m);
   if(!Array.isArray(a))return [];
   const v=a.slice(scale?3:0,scale?6:3);
   return v.length===3&&v.every(Number.isFinite)?v:[];
  };
  const shared=rows.filter(r=>sel.every(m=>values(r,m).length));
  const limit=Math.max(0,...rows.flatMap(r=>sel.flatMap(m=>values(r,m).map(Math.abs))))*1.06||1;
  const pos=v=>50+50*v/limit;
  const f=v=>fmt(v,limit<1?3:2);
  const info=m=>{
   if(rows.caption){
    let same=0,opp=0,total=0;
    const direction=([,l,h])=>l>0?1:h<0?-1:0;
    for(const r of shared){
     const first=direction(values(r,m));
     if(!first)continue;
     for(const s of shared){
      if(s.family===r.family)continue;
      const second=direction(values(s,m));total++;
      if(first===second)same++;
      if(first===-second)opp++;
     }
    }
    return `<p>Clear first: ${count(total)}<br><small>${count(same)} same · ${count(opp)} opposite · ${count(total-same-opp)} unresolved</small></p>`;
   }
   if(all||shared.length<2)return "";
   const v=shared.map(r=>values(r,m)),x=v.map(a=>a[0]);
   const n=v.filter(a=>a[1]>0).length,b=v.filter(a=>a[2]<0).length;
   return `<p>Span <strong>${f(Math.max(...x)-Math.min(...x))}</strong><br><small>${n} positive · ${b} negative · ${x.length-n-b} unresolved</small></p>`;
  };
  const band=(r,m,j)=>{
   const a=raw(r,m);
   if(!values(r,m).length)return `<td><small>${esc(typeof a==="string"?a:"No positive adjusted dose gap")}</small></td>`;
   const n=a[7]??r.n;
   const spread=m==="Curve median"?a.slice(scale?10:8,scale?12:10):[];
   const [x,l,h]=values(r,m);
   return `<td><div class="rpBand" style="color:${j?"#007265":"#9c491e"}" aria-hidden="true"><i style="left:50%"></i><span style="left:${pos(l)}%;width:${pos(h)-pos(l)}%"></span><b style="left:${pos(x)}%;border:2px solid currentColor;${l<=0&&h>=0?"background:white":""}"></b></div><div class="rpNums">${f(x)} [${f(l)}, ${f(h)}]</div><small>${n!==r.n?"Retained "+count(n)+" · ":""}${spread.length===2?"P5–95: "+f(spread[0])+" to "+f(spread[1]):""}</small></td>`;
  };
  const caution={survey:"Survey instruments, cutoffs and timing can differ. Treat this as a comparison of proxies, not identical exposures.",
    school:"Named school indicators in older files. Age, sex and anthropometry rely on coding checks; questionnaire equivalence is not guaranteed.",
    dose:"Cutoffs are fixed across surveys. Recall, measured urine and predicted excretion are different exposure measures.",
    active:"A one-year active-comparator risk difference is not a randomized trial ratio. Panel groups reuse the annual records.",
    meps:"A one-year risk difference is not a randomized trial ratio. Panel groups reuse the annual records.",
    cycle:"Cycles share a protocol, not necessarily identical instruments or follow-up. Historical measurements are proxies.",
    other:"Birth cohorts use sex at birth; PISA uses one adolescent band. Different follow-up ages are not interchangeable."};
  $("#swOutput").innerHTML=`<h2>${esc(q.title)}</h2><p>${esc(unit)} · ${all?"Mixed support and possibly overlapping samples. No pooled summary.":"Cells: "+esc(cells(rows[0].support))+". "+esc(rows[0].definition)}</p>
   <p>${caution[q.suite]} ${scale?"Each contrast is divided by its own dose gap. Small gaps can amplify dispersion.":""}</p>
   <p><strong>${shared.length} of ${rows.length} files</strong> support both methods. Summaries use this intersection. Rows and CSV retain unavailable results and reasons.</p>
   <div class="rpScroll"><table><thead><tr><th>${rows.length} sample${rows.length===1?"":"s"}<small>Estimate [95% CI]</small></th>
   ${sel.map(m=>`<th>${names[m]}${info(m)}<div class="rpAxis"><span>${f(-limit)}</span><span>0</span><span>+${f(limit)}</span></div></th>`).join("")}</tr></thead>
   <tbody>${rows.map(r=>`<tr><th>${esc(r.label)}<small>n = ${count(r.n)} · ${esc(r.weights==="unit"?"no survey weight":r.weights)}${all?" · "+esc(r.support):""}</small></th>${sel.map((m,i)=>band(r,m,i)).join("")}</tr>`).join("")}</tbody></table></div>
   ${rows.caption?"<p>Counts compare ordered pairs from different programs only. Both directions are considered. A first interval must exclude zero; the second can confirm, oppose or remain unresolved. Multiple waves can share a program.</p>":""}
   <p>Hollow points have intervals including zero. Direction counts use intervals, not point signs. The span is the largest minus the smallest estimate.</p>
   ${[...new Set(sel)].map(m=>`<p><strong>${names[m]}.</strong> ${notes[m]}</p>`).join("")}
   <p>For a common series, one file per sampling block is retained. “All files” includes alternate codings. A consistent result need not agree with a trial.</p>`;
  const curves=rows.filter(r=>q.specs?.[r.dataset]?.length);
  $("#swCurve").innerHTML=curves.length?`<h2>Model by model</h2>
  <p>One sample, sorted by estimate. Lines mark approximate 95% intervals. Analysis weights use the source weights when available; unit weights give everyone equal weight.</p>
  <div class="rpExamples">${choose("swFile","Sample for specification curve",Object.fromEntries(curves.map(r=>[r.dataset,r.label])),curves[0].dataset)}</div><div id="swPlot"></div>`:"";
  function plot(){
   const data=q.specs[$("#swFile").value].map(a=>[a[0],a[1],...a.slice(scale?5:2,scale?8:5)]).filter(a=>a.slice(2).every(Number.isFinite)).sort((a,b)=>a[2]-b[2]);
   if(!data.length){$("#swPlot").innerHTML="No estimable dose gap.";return;}
   const low=Math.min(0,...data.map(a=>a[3])),high=Math.max(0,...data.map(a=>a[4]));
   const Y=v=>20+180*(high-v)/(high-low||1);
   const labels=[...new Set(data.map(a=>a[0].split(" ")[0])),"by sex","analysis weight"];
   const height=250+labels.length*18;
   $("#swPlot").innerHTML=`<div class="rpScroll"><svg viewBox="0 0 820 ${height}" style="width:100%;min-width:620px" role="img" aria-label="Sorted estimates with intervals and model choices">
   <g font-size="13" fill="#394f55">${[...new Set([low,0,high])].map(v=>`<text x="126" y="${Y(v)+4}" text-anchor="end">${f(v)}</text><path d="M140 ${Y(v)}H806" stroke="${v?"#e0e8e6":"#738b8e"}"/>`).join("")}
   ${labels.map((a,j)=>`<text x="126" y="${237+18*j}" text-anchor="end">${esc(a)}</text>`).join("")}</g>
   ${data.map(([form,weight,x,l,h],i)=>{
    const X=140+666*(i+.5)/data.length,c=weight==="unit"?"#994923":"#007265";
    return `<g fill="${c}"><title>${esc(form)} · ${weight}: ${f(x)} [${f(l)}, ${f(h)}]</title>
    <path d="M${X} ${Y(l)}V${Y(h)}" stroke="${c}" stroke-width="2"/><circle cx="${X}" cy="${Y(x)}" r="4"/>
    ${labels.map((a,j)=>`<circle cx="${X}" cy="${233+18*j}" r="4.5" opacity="${a===form.split(" ")[0]||a==="by sex"&&form.includes(a)||a==="analysis weight"&&weight==="analysis"?1:.09}"/>`).join("")}</g>`;
   }).join("")}</svg></div><p>${data.length} distinct specifications · ${esc(unit)}. Fewer than three specifications do not receive a median.</p>`;
  }
  if(curves.length){$("#swFile").onchange=plot;plot();}
  exportData=[["question","sample","series","support","definition","method","eligible_n","eligible_high_n","unit","estimate","lo","hi","gap_in_dose_units","retained_n","status"],
   ...rows.flatMap(r=>[...new Set(sel)].map(m=>{
    const a=raw(r,m),v=values(r,m);
    return [q.title,r.label,r.series,r.support,r.definition,m,r.n,r.high,unit,...(v.length?v:["","",""]),Array.isArray(a)?a[6]??"":"",Array.isArray(a)?a[7]??r.n:"",v.length?"ok":typeof a==="string"?a:"No positive dose gap"];
   }))];
 }
 $("#swGroup").onchange=targets;$("#swLeft").onchange=draw;$("#swRight").onchange=draw;targets();
}
