"use strict";
const $ = q => document.querySelector(q);
const main = $("#main");
const esc = val => String(val??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const icon = (name, size=17) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+({
  down:"m6 9 6 6 6-6",right:"m9 6 6 6-6 6",left:"m15 6-6 6 6 6",arrow:"M4 12h16m-6-6 6 6-6 6",
  save:"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",info:"M12 11v5m0-9v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0",x:"M6 6l12 12M6 18 18 6",open:"M5 19 19 5M6 5h13v13",
  chart:"M2 5h12m4 0h4M7 12h15M2 19h6m4 0h8M14 2v6h4V2zM8 16v6h4v-6zM3 9v6h4V9z",
  search:"M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0",table:"M3 4h18v16H3zM3 10h18M3 15h18M10 4v16"
})[name]+'"/></svg>';
const methods = {
 unadjusted:["Unadjusted","Regression with the exposure alone."],
 ols_demo:["OLS · demographic","Regression adjusting for demographic factors."],
 ols_simple:["OLS · simple","Regression with the simpler covariate set."],
 ols_rich:["OLS · rich","Regression with the expanded covariate set."],
 psm:["Matching (PSM)","Compares participants with similar estimated probabilities of exposure."],
 iptw:["IPTW","Weights participants by the inverse probability of their observed exposure."],
 target_trial:["Trial-style analysis","A trial-inspired observational comparison. No randomized assignment or observed treatment initiation is implied."],
 aipw:["AIPW","Combines inverse probability weighting with an outcome regression."],
 household_fe:["Group fixed effects","Within-group analysis using demographic household proxies. These are not verified household links."],
 multiverse:["Multiverse","Median estimate across specifications. The band shows the 5th to 95th percentiles across model choices. It is not a sampling confidence interval."]
};
const targets = {
 bench_sodium_sbp:"Sodium → Systolic blood pressure",bench_sodium_dbp:"Sodium → Diastolic blood pressure",
 bench_potassium_sbp:"Potassium → Systolic blood pressure",bench_potassium_dbp:"Potassium → Diastolic blood pressure",
 bench_sfa_ldl:"Saturated fat → LDL cholesterol",bench_sfa_tc:"Saturated fat → Total cholesterol",
 bench_fiber_ldl:"Fiber proxy → LDL cholesterol",bench_fiber_tc:"Fiber proxy → Total cholesterol",bench_omega3_trig:"EPA + DHA → Triglycerides",
 bench_ext_alcohol_hdl:"Alcohol → HDL cholesterol",bench_ext_dietchol_ldl:"Dietary cholesterol → LDL",bench_ext_magnesium_sbp:"Magnesium → Systolic BP",
 bench_ext_magnesium_dbp:"Magnesium → Diastolic BP",bench_ext_calcium_sbp:"Calcium → Systolic BP",bench_ext_calcium_dbp:"Calcium → Diastolic BP"
};
const keys=Object.keys(atlas.benchmarks), families=["Stadelmaier","Cochrane","RCT-DUPLICATE","Wang et al. (2026)"];
const state = {target:keys[0],margin:.5,table:false,weight:"survey",method:"multiverse",pair:0,filter:"all",q:"",page:0,group:"all",fq:""};
const fmt=(x,n=2)=>x==null?"—":(x!==0 && Math.abs(x)<Math.pow(10,-n)/2?x.toPrecision(2):x.toFixed(n)).replace(/-/g,"−");
const count=x=>x==null?"—":x.toLocaleString("en-US");
const choose=(id,label,options,selected)=>`<label class="select"><select id="${id}" aria-label="${label}">${Object.entries(options).map(([k,v])=>`<option value="${esc(k)}" ${k==selected?"selected":""}>${esc(v)}</option>`).join("")}</select>${icon("down")}</label>`;
const btn=(action,label,content,cls="button")=>`<button class="${cls}" data-act="${action}" aria-label="${esc(label)}" title="${esc(label)}">${content}</button>`;
const saveBtn=()=>btn("save","Download current data as CSV",icon("save")+" CSV","button small");
const section=(title,lead)=>`<div class="intro wrap"><h1>${title}</h1><p>${lead}</p></div>`;
const figLink=(key,text)=>btn("fig:"+key,text,text+" "+icon("arrow"),"link");
const search=(id,value,placeholder)=>`<label class="search">${icon("search")}<input id="${id}" type="search" value="${esc(value)}" placeholder="${placeholder}" aria-label="${placeholder}"></label>`;
function download(rows){
 const safe = v => typeof v==="string" && /^[=+@-]/.test(v) ? "'"+v : v;
 const csv=rows.map(row=>row.map(v=>'"'+String(safe(v)??"").replaceAll('"','""')+'"').join(",")).join("\r\n");
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));a.download="trial-atlas-"+route()+".csv";a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
let exportData=[];
function show(html){
 $("#detail").innerHTML=btn("close","Close dialog",icon("x",21),"square close")+html;
 if(!$("#dialog").open)$("#dialog").showModal();
 $("#dialog").scrollTop=0;
}
function explorer(){
 main.innerHTML=`<div class="wrap explorer">
 <div class="heading homeTitle"><h1>Trial recovery</h1><a class="link" href="#trials">Trial library: ${count(trialLibrary.total)} method comparisons ${icon("arrow")}</a></div>
 <p class="primaryFinding">Across 17 survey samples or eras, the median estimate had the same sign as the trial effect in 95 of 132 comparisons. Not one of the 132 specification bands fell entirely within ±50% of the trial estimate. <a class="link" href="#methods/curves">Explore specification curves ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/dose">Does modeling dose help? ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/diet">Diet before follow-up ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/suite">Inside 16 trials ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/health">Health after trial reports ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/disagreement">Why do estimates differ? ${icon("arrow")}</a></p>
 ${replicationPanel()}
 <a class="panel intFeature" href="#surveys/adjustment">
  <div><span class="kicker">Matched samples · Full specification curves</span><strong>Does adding controls improve recovery?</strong>
  <p>Compare demographic and richer models on the same records, then see what changes when subgroups enter the curve.</p></div>
  ${icon("arrow",24)}</a>
 <a class="panel intFeature" href="#surveys/sweep">
  <div><span class="kicker">Across samples · 19 methods</span><strong>Does the estimate travel?</strong>
  <p>Matching narrowed the range in 11 of 15 nutrient comparisons. Follow each estimate across surveys, before and after adjustment.</p></div>
  ${icon("arrow",24)}</a>
 <a class="panel intFeature" href="#surveys/protocol">
  <div><span class="kicker">Two cohorts and seven school surveys</span><strong>When does matching narrow the gap?</strong>
  <p>The grade 5 BMI gap between cohorts shrank from 0.61 to 0.15 after matching. The spread across soft-drink surveys barely changed.</p></div>
  <img src="fig/10.png" alt=""><span class="link">Compare estimates ${icon("arrow")}</span>
 </a>
 <a class="panel intFeature" href="#surveys/replication">
  <div><span class="kicker">Across survey samples</span><strong>Does a clear association repeat?</strong>
  <p>In the same 30 samples, activity and BMI repeated in 62–83% of comparisons after a clear first result. For sugar or sugary drinks and BMI, the range was 19–32% across seven methods.</p></div>
  <span class="link">Compare samples ${icon("arrow")}</span>
 </a>
 ${studyOverview()}
 <a class="panel intFeature" href="#surveys/international/panels">
  <div><span class="kicker">Inside ten randomized trials</span><strong>Can the marker predict the intervention?</strong>
  <p>Compare 143 estimates of assignment with predictions from diet, blood measures and weight change on the same records.</p></div>
  <span class="link">Compare methods ${icon("arrow")}</span>
 </a>
 <a class="panel intFeature" href="#surveys/international">
  <div><span class="kicker">International comparisons</span><strong>Does the sodium measure matter?</strong>
  <p>Of 15 matches across 256 estimates, 13 came from one Korean spot-urine measure. Compare dietary recall, urine samples and two salt trials.</p></div>
  <img src="fig/S47.png" alt=""><span class="link">Explore results ${icon("arrow")}</span>
 </a>
 <a class="panel hzFeature" href="horizon.html">
  <div><span class="kicker">Prospective prediction</span><strong>Lp(a)HORIZON: forecast vs. trial</strong>
  <p>A model predicted fewer cardiovascular events with pelacarsen. Did the trial bear it out?</p></div>
  <span class="link">Compare estimates ${icon("arrow")}</span>
 </a>
 <div class="heading subsection"><h2>NHANES benchmarks</h2>${btn("help","How to read this chart",icon("info")+" Chart guide","link")}</div>
 <p class="nhanesLead">None of the 60 intervals across six core benchmarks fell entirely within ±50% of the trial estimate. Three additional benchmarks are shown separately.</p>
 <div id="results"></div>
 <section class="panel controls"><h2>Vitamin D and folic acid</h2><p>Across 36 methods per era, vitamin D dose often recovered the trial effect on serum 25(OH)D. Folic acid dose did not recover the primary serum folate target. Counts use the fixed 50% tolerance.</p>
 <div class="controlgrid">${["vitd","folate"].map((k,i)=>`<div><strong>${i?"Folic acid":"Vitamin D"}</strong>${["early","middle","late"].map(e=>{let r=atlas.controls.find(x=>x.effect_id.includes(k)&&x.effect_id.endsWith(e));return `<div class="controlrow"><span>${e}</span><div><i style="width:${100*r.n_soei_95_pass/r.n_methods}%"></i></div>${r.n_soei_95_pass} / ${r.n_methods}</div>`}).join("")}</div>`).join("")}</div>${figLink("2","View Figure 2")}</section></div>`;
 renderChart();
}
function bench(){
 let b=atlas.benchmarks[state.target], t=b.target, d=Math.abs(t)*state.margin;
 let rows=Object.keys(methods).map(key=>{
   let [v,lo,hi,n]=b.methods[key]||[];
   return {key,v,lo,hi,n,sign:v*t>0,point:Math.abs(v-t)<=d,pass:lo>=t-d&&hi<=t+d};
 });
 const unit=state.target.includes("sfa")?"mg/dL per 1% of energy":state.target.includes("fiber")||state.target.includes("omega3")?"mg/dL per 1 g/day":"mmHg per 1,000 mg/day";
 return {b,t,d,rows,unit};
}
function renderChart(){
 const {b,t,d,rows,unit}=bench(),valid=rows.filter(r=>r.v!=null);
 const low=Math.min(0,t-d,...valid.map(r=>r.lo)), high=Math.max(0,t+d,...valid.map(r=>r.hi));
 const step=Math.pow(10,Math.floor(Math.log10((high-low)/5)));
 const gap=[1,2,2.5,5,10].map(x=>x*step).find(x=>x>=(high-low)/6);
 const min=Math.floor((low-.025*(high-low))/gap)*gap,max=Math.ceil((high+.025*(high-low))/gap)*gap;
 const pos=x=>100*(x-min)/(max-min)+"%";
 const axis=Array.from({length:1+Math.round((max-min)/gap)},(_,i)=>min+i*gap);
 const idx=keys.indexOf(state.target);
 const bars=rows.map(({key,v,lo,hi,pass})=>`<button data-act="method:${key}" class="forestrow ${key==="multiverse"?"multi":""}" title="Inspect ${methods[key][0]}">
 <span>${methods[key][0]}</span><span class="plot">${v==null?'<small>Not estimable</small>':`<i class="ci" style="left:${pos(lo)};width:${100*(hi-lo)/(max-min)}%"></i><i class="dot" style="left:${pos(v)}"></i>`}</span><span>${fmt(v)}</span></button>`).join("");
 let sum=k=>valid.filter(r=>r[k]).length;
 const pct=state.margin*100;
 let grid=`<div class="forest"><div class="plotlines">${axis.map(x=>`<i class="${Math.abs(x)<1e-8?"zero":""}" style="left:${pos(x)}"><span>${Number(x.toFixed(3))}</span></i>`).join("")}<b style="left:${pos(t-d)};width:${200*d/(max-min)}%"></b><i class="anchor" style="left:${pos(t)}"></i></div>
 <div class="forestrow target"><span>Trial target</span><span class="plot"><i class="diamond" style="left:${pos(t)}"></i></span><span>${fmt(t)}</span></div>${bars}</div><div class="unit">${unit}</div>`;
 let table=`<div class="scroll"><table><thead><tr><th>Method</th><th>Estimate</th><th>Interval / spread</th><th>N</th><th>Pass</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${btn("method:"+r.key,methods[r.key][0],methods[r.key][0],"link")}</td><td>${fmt(r.v,3)}</td><td>${fmt(r.lo,3)} to ${fmt(r.hi,3)}</td><td>${count(r.n)}</td><td>${r.v==null?"NA":r.pass?"Yes":"No"}</td></tr>`).join("")}</tbody></table></div>`;
 $("#results").innerHTML=`<div class="toolbar"><div class="chooser">${choose("target","Exposure and outcome",Object.fromEntries(keys.map(k=>[k,targets[k]])),state.target)}<div class="arrows">${btn("prev","Previous target",icon("left"),"square")}${btn("next","Next target",icon("right"),"square")}</div></div>
 <div class="tolerance"><span>Tolerance</span><div class="switch">${[25,50,75].map(v=>`<button data-act="margin:${v}" aria-pressed="${v===pct}">±${v}%</button>`).join("")}</div></div></div>
 <div class="split"><div class="panel chart"><div class="charttop"><div><span class="badge">${idx<6?"Core":"Extended"} · ${idx+1} / 9</span><h3>Effect estimates</h3></div>
 <div class="actions"><div class="switch view">${btn("plot","Chart view",icon("chart"),!state.table?"on":"")}${btn("table","Table view",icon("table"),state.table?"on":"")}</div>${saveBtn()}</div></div>
 <div class="active-target">${targets[state.target]}</div><div class="legend"><span><i class="mark trial"></i>Trial target</span><span><i class="band"></i>Target band</span><span><i class="mark"></i>Estimate & 95% CI</span><span><i class="mark mv"></i>Multiverse spread</span></div>
 ${state.table?table:grid}<div class="chartfoot">Select a method for details. ${figLink(idx<6?"1":"S11","Figure "+(idx<6?"1":"S11"))}</div><p class="note">${contrastNote(state.target)} <a class="link" href="#methods/curves/${state.target}">Inspect this specification curve ${icon("arrow")}</a></p></div>
 <aside class="panel summary" aria-live="polite"><div class="kicker">Intervals within tolerance</div><div class="big">${sum("pass")} <span>/ ${valid.length}</span></div>
 <p>${sum("pass")?sum("pass")+" methods met":"No method met"} the ±${pct}% tolerance around the trial target.</p>
 ${[["sign","Same direction"],["point","Point in band"],["pass","Full interval in band"]].map(([k,l])=>`<div class="score"><div>${l}<strong>${sum(k)} / ${valid.length}</strong></div><div class="ticks">${valid.map((_,i)=>`<i class="${i<sum(k)?"hit":""}"></i>`).join("")}</div></div>`).join("")}
 <div class="limits"><span>Target band</span><strong>${fmt(t-d)} to ${fmt(t+d)}</strong></div><small>Fixed methods use 95% CIs. The multiverse uses the central 90% of ${count(b.specs)} estimates.${valid.length===9?" PSM could not be estimated.":""}</small></aside></div>`;
 exportData=[["target","unit","trial","tolerance","method","estimate","lower","upper","interval_kind","n","passes"],...valid.map(r=>[targets[state.target],unit,t,state.margin,r.key,r.v,r.lo,r.hi,r.key==="multiverse"?"P5-P95":"95% CI",r.n,r.pass])];
}
function methodDetail(key){
 let {t,d,rows,unit}=bench(),r=rows.find(r=>r.key===key);
 show(`<div class="explain"><div class="kicker">${targets[state.target]}</div><h2>${methods[key][0]}</h2><p>${methods[key][1]}</p>${r.v==null?"<p>Not estimable for this contrast.</p>":`<dl>${[["Estimate",fmt(r.v,4)],[key==="multiverse"?"5th–95th percentiles":"95% confidence interval",fmt(r.lo,4)+" to "+fmt(r.hi,4)],["Trial target",fmt(t,3)],["Tolerance band",fmt(t-d,3)+" to "+fmt(t+d,3)],["Analytic N",count(r.n)],["Full containment",r.pass?"Yes":"No"]].map(([label,val])=>`<dt>${label}</dt><dd>${val}</dd>`).join("")}</dl><p>Scale: ${unit}.</p>`}</div>`);
}
function surveys(){
 if(location.hash.split("/")[1]==="adjustment")return richView();
 if(location.hash.split("/")[1]==="sweep")return sweepView();
 if(location.hash.split("/")[1]==="protocol")return cohortView();
 if(location.hash.split("/")[1]==="replication")return crossView();
 const [,scope,m]=location.hash.split("/");
 const selected=Object.hasOwn(overviewMethods,m)?m:null;
 if(scope==="international")return internationalView(m);
 if(scope==="external")return externalSurveys.render(selected&&overviewMethods[selected]);
 if(scope==="shared"&&selected){state.method=selected;state.weight="survey"}
 main.innerHTML=section("Survey comparisons","Each cell shows the observational estimate divided by the trial estimate. A ratio of 1 indicates an exact match.")+surveyTabs(false)+`<div class="wrap panel pad">
 <div class="toolbar"><div class="inputs">${choose("method","Method",atlas.methods,state.method)}${choose("weight","Weighting",{survey:"Survey weighted",unweighted:"Unweighted"},state.weight)}</div>${saveBtn()}</div>
 <div id="matrix"></div><p class="note">Select a cell for its estimate and interval. Scroll horizontally to see all eras. The last six rows are exploratory candidates. Household effects use within-group dose gaps. Repeated samples and shared targets are not independent replications.</p>${figLink("3","See Figure 3")} &nbsp; <a class="link" href="#methods/dose">Compare matched dose estimates ${icon("arrow")}</a></div>
 <div class="wrap further"><h2>Beyond the NHANES eras</h2><p>Broader portability checks span up to 525 public datasets or waves. Their proxy contrasts support comparisons of direction only. ABIS and Cebu contribute prospective associations under different exposure definitions.</p>${figLink("4","Survey proxies")} ${figLink("8","Birth cohorts")} ${figLink("S43","Bath trials")} ${figLink("S44","PISA")}</div>`;
 renderSurvey();
}
const eras=Object.keys(atlas.eras).sort((a,b)=>atlas.eras[a].localeCompare(atlas.eras[b]));
const eraLabel=k=>k.includes("HHANES")?k.replace("HHANES_","HHANES ").replaceAll("_"," ").toLowerCase().replace(/\b\w/g,m=>m.toUpperCase()).replace("Hhanes","HHANES"):"NHANES "+atlas.eras[k];
function renderSurvey(){
 let data=atlas.surveys[state.weight][state.method], total=0, same=0, exact=0;
 exportData=[["method","weight","target","sample","period","ratio","estimate_per_unit","trial_per_unit","low","high","analytic_n"]];
 let body=Object.keys(targets).map((k,i)=>`<tr class="${i===6||i===9?"divider":""}"><th>${targets[k]}</th>${eras.map(d=>{
   let values=data[k]?.[d], x=values?.[0];
   if(x==null)return '<td class="missing" title="Unavailable">×</td>';
   exportData.push([state.method,state.weight,targets[k],d,atlas.eras[d],...values]);
   if(i<9){total++;same+=x>0;exact+=Math.abs(x-1)<=.5}
   let z=Math.min(1,Math.abs(x-1)/2);
   let fill=x<1?"15,98,121":"190,69,26";
   return `<td><button style="background:rgba(${fill},${.045+.95*z});color:${z>.64?"white":"#102c34"}" title="${targets[k]} · ${eraLabel(d)}" data-act="cell:${k}:${d}">${Math.abs(x)>=100?x.toPrecision(2):fmt(x, Math.abs(x)<.05?2:1)}</button></td>`
 }).join("")}</tr>`).join("");
 $("#matrix").innerHTML=`<div class="surveyStats"><span><b>${same} / ${total}</b> same sign</span><span><b>${exact} / ${total}</b> points within ±50%</span><small>Nine nutrition targets</small></div>
 <div class="scale"><i></i> Below 1 <b>1 = exact</b> Above 1 <span>× unavailable</span></div>
 <div class="scroll"><table class="matrix"><thead><tr><th>Exposure → outcome</th>${eras.map((k,i)=>`<th title="${eraLabel(k)}">${k.startsWith("HH")?["MA","CA","PR"][i-2]:atlas.eras[k].slice(0,4)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>
 <small>Columns show survey start years. MA, CA and PR denote Mexican American, Cuban American and Puerto Rican HHANES samples (1982–84). Negative ratios indicate reversal. Colors saturate at −1 and 3.</small>`;
}
function cell(k,d){
 let [ratio,v,t,lo,hi,n]=atlas.surveys[state.weight][state.method][k][d];
 show(`<div class="explain"><div class="kicker">${eraLabel(d)}</div><h2>${targets[k]}</h2><p>${atlas.methods[state.method]} · ${state.weight==="survey"?"Survey weighted":"Unweighted"}</p><dl><dt>Estimate / target</dt><dd>${fmt(ratio,3)}</dd><dt>Estimate per unit</dt><dd>${fmt(v,4)}</dd><dt>Trial target per unit</dt><dd>${fmt(t,4)}</dd><dt>${state.method==="multiverse"?"5th–95th percentiles":"95% CI"}</dt><dd>${fmt(lo,4)} to ${fmt(hi,4)}</dd><dt>Analytic N</dt><dd>${count(n)}</dd></dl><p>See Supplement S8j for the target definitions and units.</p></div>`);
}
function pairs(){
 const [,slug,f]=location.hash.split("/");
 const index=pairSlugs.indexOf(slug==="corrected-review"?"wang-2026":slug);
 if(index!==-1){state.pair=index;state.q="";state.page=0;state.filter=["direction","null"].includes(f)?f:"all"}
 main.innerHTML=section("Published study pairs","Wang et al. (2026) include 29 pairs from RCT-DUPLICATE. The two counts should not be added.")+`<div class="wrap panel pad">${state.pair===3?'<p class="note"><a class="link" href="https://doi.org/10.1136/bmj-2025-086810">Wang et al. (2026) · BMJ systematic review ↗</a>49 studies, 106 comparisons. We use the <a href="https://doi.org/10.1136/bmj-2026-100303"><u>published correction</u></a>.</p>':""}
 <div class="tabs">${families.map((v,i)=>`<button data-act="source:${i}" aria-pressed="${state.pair===i}">${v} <span>${atlas.pairs[i].length}</span></button>`).join("")}</div>
 <div class="toolbar"><div class="inputs">${search("q",state.q,"Search study or outcome")}${choose("filter","Randomized result",{all:"All trial results",direction:"Directional trials",null:"Null-compatible trials",discordant:"Null-compatible trial, directional observation"},state.filter)}</div>${saveBtn()}</div>
 <div id="pairRows"></div><p class="note">Values are shown on the analysis scale. Log ratios and differences both have a null of zero. Direction refers to the point sign. Strict agreement requires a directional observational interval. Magnitude compares the signed point estimates within 20% on that scale. A trial interval including zero is null-compatible, which does not establish no effect.</p>${figLink(["5","S20","S16","S16"][state.pair],"View source figure")}</div>`;
 pairRows();
}
function pairRows(){
 let src=atlas.pairs[state.pair], rows=src.filter(r=>{
  let n=r.trialClass==="null-compatible";
  return (r.name+" "+r.outcome).toLowerCase().includes(state.q.trim().toLowerCase())&&
   ({all:true,direction:!n,null:n,discordant:n&&r.observed!=null&&r.obsClass!=="null-compatible"})[state.filter];
 });
 const available=rows.filter(r=>r.observed!=null), pos=available.filter(r=>r.trialClass!=="null-compatible"), neg=available.filter(r=>r.trialClass==="null-compatible");
 const stats=[["Matching point sign","sign"],["Strict direction","strict"],["Magnitude within 20%","magnitude"]];
 const pages=Math.ceil(rows.length/15), start=state.page*15;
 const summary=state.filter==="null"||state.filter==="discordant"
   ? [["Includes null","null-compatible"],["Above null","positive"],["Below null","negative"]].map(([l,c])=>`<div><b>${neg.filter(r=>r.obsClass===c).length} / ${neg.length}</b>${l}</div>`).join("")
   : stats.map(([l,k])=>`<div><b>${pos.length?pos.filter(r=>r[k]).length+" / "+pos.length:"—"}</b>${l}</div>`).join("");
 $("#pairRows").innerHTML=`<div class="pairStats">${summary}</div><p>${state.filter==="null"||state.filter==="discordant"?"Counts classify observational intervals for the selected pairs.":"Counts above use "+pos.length+" directional trials with observational estimates."} ${rows.length>available.length?(rows.length-available.length)+" unavailable observational estimates excluded.":""} ${neg.length?"Among "+neg.length+" null-compatible trials, "+neg.filter(r=>r.obsClass!=="null-compatible").length+" observational intervals exclude the null.":""}</p>
 <div class="scroll"><table class="pairs"><thead><tr><th>Study / outcome</th><th>Scale</th><th>Trial</th><th>Observational</th><th>Within 20%</th></tr></thead><tbody>${rows.slice(start,start+15).map(r=>`<tr><td><b>${esc(r.name)}</b><small>${esc(r.outcome)}</small></td><td>${esc(r.scale)}</td><td>${fmt(r.trial,3)}<small>${esc(r.trialClass)}</small></td><td>${fmt(r.observed,3)}<small>${esc(r.obsClass)}</small></td><td>${r.observed==null||r.trialClass==="null-compatible"?"—":r.magnitude?'<b class="accent">Yes</b>':"No"}</td></tr>`).join("")}</tbody></table></div>
 <div class="pager">${rows.length?(start+1)+"–"+Math.min(start+15,rows.length)+" of "+rows.length:"No matches. Try another study name or filter."}<div><button class="square" data-act="back" aria-label="Previous page" ${state.page===0?"disabled":""}>${icon("left")}</button><button class="square" data-act="forward" aria-label="Next page" ${state.page+1>=pages?"disabled":""}>${icon("right")}</button></div></div>`;
 exportData=[["collection","study","outcome","scale","trial","observation","trial_class","obs_class","sign","strict_direction","within_20pct"],...rows.map(r=>[families[state.pair],r.name,r.outcome,r.scale,r.trial,r.observed,r.trialClass,r.obsClass,...(r.observed==null||r.trialClass==="null-compatible"?["","",""]:[r.sign,r.strict,r.magnitude])])];
}
function figures(){
 main.innerHTML=section("Figure library","Browse the article and supplement figures or compare the Lp(a)HORIZON forecast with the trial.")+`<div class="wrap"><div class="toolbar"><div class="inputs">${search("fq",state.fq,"Search figures")}${choose("group","Figure collection",{all:"All figures",forecast:"Prospective prediction",main:"Main article",supp:"Supplement",spec:"Specification curves"},state.group)}</div><a class="button" href="files/figure_atlas.pdf" target="_blank" rel="noopener">Figure atlas ${icon("open")}</a></div><div id="cards"></div></div>`;cards();
}
function cards(){
 let figs=atlas.figures.filter(([k,l])=>("figure "+k+" "+l).toLowerCase().includes(state.fq.toLowerCase())&&
 ({all:true,main:k[0]!=="S",supp:k[0]==="S",spec:k[0]==="S"&&((+k.slice(1)>=2&&+k.slice(1)<=8)||(+k.slice(1)>=26&&+k.slice(1)<=32))})[state.group]);
 const showHorizon=["all","forecast"].includes(state.group)&&"lp(a)horizon lpa horizon lipoprotein(a) pelacarsen mace forecast prediction vs trial cardiovascular events mechanistic simulation".includes(state.fq.trim().toLowerCase());
 const forecast=showHorizon?'<a class="panel card" href="horizon.html"><div><img src="fig/horizon.svg" alt=""></div><small>Prospective prediction</small><strong>Lp(a)HORIZON: forecast vs. trial</strong></a>':"";
 $("#cards").innerHTML=forecast+figs.map(([k,l])=>`<button class="panel card" data-act="fig:${k}"><div><img loading="lazy" src="fig/${k}.png" alt=""></div><small>Figure ${k}</small><strong>${l}</strong></button>`).join("")||"<p>No matching figures. Try another term.</p>";
}
function figure(k){
 const index=atlas.figures.findIndex(row=>row[0]===k), title=atlas.figures[index][1];
 const selected=Array.from(document.querySelectorAll("#cards .card"),el=>el.dataset.act.split(":")[1]);
 const list=selected.includes(k)&&selected.length>1?selected:atlas.figures.map(f=>f[0]);
 const go=delta=>list[(list.indexOf(k)+delta+list.length)%list.length];
 show(`<div class="viewer"><div class="kicker">Figure ${k}</div><h2>${title}</h2><div class="pager"><div>${btn("fig:"+go(-1),"Previous figure",icon("left"),"square")}${btn("fig:"+go(1),"Next figure",icon("right"),"square")}</div><a href="fig/${k}.pdf" target="_blank" rel="noopener">Open PDF ${icon("open")}</a><a href="fig/${k}.png" download>PNG ${icon("save")}</a></div><img src="fig/${k}.png" alt="${title}"></div>`);
}
const guide=`<h2>How to read the chart</h2><p>The orange diamond marks the trial target. The shaded region spans the selected percentage of the absolute target on either side of that value. The dashed line marks zero.</p><p>A point can have the expected sign and still be far from the trial estimate. A full pass requires both ends of the interval to lie inside the band.</p><p>Circles show fixed-method estimates with 95% confidence intervals. The square and thicker bar show the multiverse median and central 90% of specification estimates. That spread is descriptive, not a confidence interval.</p><p>The main analysis uses ±50%. The other settings are sensitivity checks, not clinical cutoffs. The trial estimate is treated as fixed.</p>`;
function learn(){
 if(location.hash.split("/")[1]==="curves")return curveView();
 if(location.hash.startsWith("#methods/intervals"))return intervalView();
 if(location.hash.startsWith("#methods/dose"))return doseView();
 if(location.hash.startsWith("#methods/diet"))return trialSuite(true);
 if(location.hash.startsWith("#methods/suite"))return trialSuite();
 if(location.hash==="#methods/within")return withinTrials();
 if(location.hash==="#methods/health")return reportHealth();
 if(location.hash==="#methods/disagreement")return disagreement();
 main.innerHTML=section("Methods & sources","The primary test asks whether the entire observational interval falls within 50% of the trial estimate.")+`<div class="wrap panel text">${guide}
 <a class="link" href="#methods/curves">Compare specification grids ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/intervals">Within-trial direction recovery ${icon("arrow")}</a> &nbsp;  <a class="link" href="horizon.html">Lp(a)HORIZON forecast vs. trial ${icon("arrow")}</a> &nbsp;  <a class="link" href="#methods/dose">Does modeling dose help? ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/diet">Diet before follow-up ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/suite">Inside 16 trials ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/health">Health after trial reports ${icon("arrow")}</a> &nbsp; <a class="link" href="#methods/disagreement">Why do estimates differ? ${icon("arrow")}</a><h2>What the study tested</h2><p>The six core targets cover sodium and potassium in relation to systolic and diastolic blood pressure, and saturated fat in relation to LDL and total cholesterol. Across ten approaches, none of these 60 correlated comparisons passed the primary screen. Repeated results share participants and intervention targets.</p>
 <p>Two fiber proxies and EPA + DHA are sensitivity targets. Matching was unavailable for EPA + DHA. Conventional equivalence tests passed in three of 80 fixed-method comparisons, all for that extended target. These tests use a 90% confidence interval at the 5% level. See Supplement S2b.</p>
 <h2>How the methods differ</h2>${Object.values(methods).map(([l,s])=>`<details><summary>${l}</summary><p>${s}</p></details>`).join("")}
 <h2>Trial library</h2><p>The <a href="#trials">trial library</a> shows fitted estimates, not additional randomized studies. A row is one model evaluated against one reference for one sample or analysis stage. Several rows can share participants, models, outcomes and trial evidence. A missing analysis is not a null result. Ratio comparisons use log scales. No pooled success rate is computed across collections.</p>
 <h2>Interpretation</h2><p>Common units make numerical comparison possible. They do not guarantee the same intervention, population, follow-up or outcome. An observational association that misses a trial target may reflect measurement error, confounding, differing causal questions or imprecision. Agreement does not by itself establish causation.</p>
 <p>The published comparisons use their own evidence and thresholds. The 20% magnitude metric for ratio outcomes operates on log effects. Directional trial results exclude the null at 95%. Study pairs are grouped by source and may share data.</p>
 <h2>Source documents</h2><p>Jordan Lasker, Texas Tech University. <cite>Benchmarking Nutritional Epidemiology: How Often Can We Recover Trial Estimates?</cite> The charts and downloads use aggregate results only.</p>
 <div class="downloads">${[["paper.pdf","Article"],["supplement.pdf","Supplement"],["figure_atlas.pdf","Figure atlas"],["sources.json","Input hashes"]].map(([k,v])=>`<a class="button" href="files/${k}" target="_blank" rel="noopener">${v} ${icon("open")}</a>`).join("")}</div></div>`;
}
const views={explorer,trials,surveys,pairs,figures,methods:learn};
function route(){let r=location.hash.slice(1).split("/")[0];return Object.hasOwn(views,r)?r:"explorer"}
function render(){
 $("#dialog").close();
 const r=route();
 document.querySelectorAll("nav a").forEach(a=>{if(a.hash==="#"+r)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 views[r]();window.scrollTo(0,0);
}
window.addEventListener("hashchange",render);
document.addEventListener("change",e=>{
 const id=e.target.id;
 if(!["target","method","weight","filter","group"].includes(id))return;
 state[id]=e.target.value; state.page=0;
 if(id==="filter")history.replaceState(null,"","#pairs/"+pairSlugs[state.pair]+"/"+state.filter);
 if((id==="method"||id==="weight")&&location.hash.startsWith("#surveys/shared/"))history.replaceState(null,"","#surveys");
 if(id==="target")renderChart();else if(id==="group")cards();else if(id==="filter")pairRows();else renderSurvey();
 const control=document.getElementById(id);if(control)control.focus({preventScroll:true});
});
document.addEventListener("input",e=>{
 if(e.target.id==="q"){state.q=e.target.value;state.page=0;pairRows()}
 if(e.target.id==="fq"){state.fq=e.target.value;cards()}
});
document.addEventListener("click",e=>{
 if(e.target.closest(".skip")){e.preventDefault();main.focus();return}
 if(e.target===$("#dialog"))return $("#dialog").close();
 const b=e.target.closest("[data-act]");if(!b)return;
 const [a,k,d]=b.dataset.act.split(":");
 if(a==="save")return download(exportData);
 if(a==="close")return $("#dialog").close();
 if(a==="fig")return figure(k);
 if(a==="cell")return cell(k,d);
 if(a==="help")return show('<div class="explain">'+guide+'</div>');
 if(a==="method")return methodDetail(k);
 if(a==="source"){
   const hash="#pairs/"+pairSlugs[k];
   if(location.hash===hash)pairs();else location.hash=hash;
   return;
 }
 if(a==="back"||a==="forward"){state.page+=a==="back"?-1:1;pairRows();$("#pairRows").scrollIntoView({block:"start"})}
 if(["prev","next","table","plot","margin"].includes(a)){
   if(a==="next"||a==="prev")state.target=keys[(keys.indexOf(state.target)+(a==="next"?1:-1)+keys.length)%keys.length];
   if(a==="table"||a==="plot")state.table=a==="table";
   if(a==="margin")state.margin=+k/100;
   renderChart();
 }
 document.querySelector('[data-act="'+b.dataset.act+'"]')?.focus({preventScroll:true});
});
render();
