"use strict";
function crossRates(rows,samples){
 const sign=r=>r[2]>0?1:r[3]<0?-1:0;
 const z={pairs:0,same:0,opposite:0,one:0,neither:0,forward:0,earlier:0,across:0,conflict:0};
 rows.forEach((r,i)=>{
  const a=samples[r[0]],x=sign(r);
  for(let j=0;j<i;j++){
   const s=rows[j],b=samples[s[0]],y=sign(s);
   z.pairs++;
   z[x*y>0?"same":x*y<0?"opposite":x||y?"one":"neither"]++;
   if(a[3]!==b[3]){
    if(x*y)z.across++;
    if(x*y<0)z.conflict++;
   }else if(a[2]===b[2]&&a[4]!=null&&b[4]!=null&&a[4]!==b[4]&&(a[4]<b[4]?x:y)){
    z.earlier++;
    if(x*y>0)z.forward++;
   }
  }
 });
 z.both=z.same+z.opposite;
 z.starts=2*z.both+z.one;
 return z;
}
function crossView(){
 const {groups,samples,page}=atlas.replication;
 const panels={proxies:"Stadelmaier proxies",broader:"Broader associations",shared:"Common-unit US surveys",salt:"International electrolytes"};
 const weights={survey:"Survey weighted",unweighted:"Unweighted",as_analyzed:"As analyzed"};
 const name=m=>m==="household_fe"?"Group fixed effects":m==="target_trial"?"Trial-style weighting":atlas.methods[m];
 const ratio=(a,b)=>b?fmt(100*a/b,1)+"%":"—";
 const fraction=(a,b)=>b?`<strong>${ratio(a,b)}</strong> <small>${count(a)} / ${count(b)}</small>`:"—";
 const vars={panel:"proxies",effect:"st_ext_sugar_bmi",weight:"survey",first:"aipw",second:"unadjusted",area:"all",time:"all",pick:"primary",sort:"area"};
 let start=0;
 function draw(focus){
  const controls=[];
  function select(k,title,opts){
   if(!Object.hasOwn(opts,vars[k]))vars[k]=Object.keys(opts)[0];
   controls.push(`<div><small>${title}</small>${choose("rp_"+k,title,opts,vars[k])}</div>`);
  }
  select("panel","Collection",panels);
  const pool=groups.filter(g=>g.p===vars.panel);
  select("effect","Association",Object.fromEntries(pool.map(g=>[g.e,targets[g.e]||g.title])));
  const one=pool.filter(g=>g.e===vars.effect);
  select("weight","Weighting",Object.fromEntries(one.map(g=>[g.w,weights[g.w]])));
  const candidates=one.filter(g=>g.w===vars.weight);
  const picks={primary:"One per sample block",variants:"All versions · inspect only"};
  if(candidates.some(g=>g.rows.some(r=>r[6])))picks.common="Seven methods in common";
  if(candidates.some(g=>g.rows.some(r=>r[7])))picks.matched="Both BMI questions · seven methods";
  select("pick","Samples",picks);
  const inspect=vars.pick==="variants";
  const eligible=r=>inspect||r[{primary:5,common:6,matched:7}[vars.pick]];
  const found=candidates.filter(g=>g.rows.some(eligible));
  const options=Object.fromEntries(found.map(g=>[g.m,name(g.m)]));
  select("first","First method",options);
  select("second","Compare with",{none:"No comparison",...Object.fromEntries(Object.entries(options).filter(([m])=>m!==vars.first))});
  const info=found.flatMap(g=>g.rows.filter(eligible).map(r=>samples[r[0]]));
  const unique=v=>Array.from(new Set(v)).sort();
  select("area","Country or territory",{all:"All areas",...Object.fromEntries(unique(info.map(s=>s[3])).map(a=>[a,a]))});
  const decade=s=>Math.floor(s[4]/10)*10+"s";
  select("time","Survey start",{all:"All periods",...Object.fromEntries(unique(info.filter(s=>s[4]!=null).map(decade)).map(t=>[t,t]))});
  select("sort","Order",{area:"Area, then year",year:"Most recent first",size:"Largest sample first"});
  const data=found.map(g=>{
   const rows=g.rows.filter(r=>{
    const s=samples[r[0]];
    return eligible(r)&&(vars.area==="all"||s[3]===vars.area)&&(vars.time==="all"||decade(s)===vars.time);
   });
   const meta=vars.area==="all"&&vars.time==="all"?g.meta[vars.pick]:null;
   return {...g,rows,meta,byId:new Map(rows.map(r=>[r[0],r])),z:inspect?null:crossRates(rows,samples)};
  });
  const shown=[vars.first,vars.second].map(m=>data.find(g=>g.m===m)).filter(Boolean);
  const g=shown[0],z=g.z,proxy=g.trial==null;
  const ids=Array.from(new Set(shown.flatMap(g=>g.rows.map(r=>r[0]))));
  const size=id=>Math.max(...shown.map(g=>g.byId.get(id)?.[4]||0));
  ids.sort((i,j)=>{
   const a=samples[i],b=samples[j];
   return (vars.sort==="size"?size(j)-size(i):vars.sort==="year"?b[4]-a[4]:a[3].localeCompare(b[3])||a[4]-b[4])||a[1].localeCompare(b[1]);
  });
  const total=ids.length,take=18;
  const interval=m=>m==="multiverse"?"Specification range":"95% CI";
  const vals=shown.flatMap(d=>d.rows.flatMap(r=>r.slice(1,4))).filter(Number.isFinite);
  const lo=Math.min(0,g.trial??0,...vals),hi=Math.max(0,g.trial??0,...vals);
  const pos=x=>3+94*(x-lo)/(hi-lo||1);
  function cell(r){
   if(!r)return "<td>Not available</td>";
   const [,v,l,h,n]=r;
   const side=l>0?"positive":h<0?"negative":"unclear";
   const limits=l==null?"Limits unavailable":`[${fmt(l,3)}, ${fmt(h,3)}]`;
   const ref=g.trial==null?"":`<i class="rpTrial" style="left:${pos(g.trial)}%"></i>`;
   return `<td><div class="rpBand ${side}" aria-hidden="true"><i style="left:${pos(0)}%"></i>${ref}
   ${l==null?"":`<span style="left:${pos(l)}%;width:${pos(h)-pos(l)}%"></span>`}<b style="left:${pos(v)}%"></b></div>
   <div class="rpNums"><strong>${fmt(v,3)}</strong> ${limits} <small>n = ${count(n)}</small></div></td>`;
  }
  const meta=shown.filter(x=>x.meta).map(d=>{
   const [mu,l,h,pl,ph,i2,tau]=d.meta;
   return `<p><b>${name(d.m)}</b> · Mean ${fmt(mu,3)} [${fmt(l,3)}, ${fmt(h,3)}] · 95% prediction interval [${fmt(pl,3)}, ${fmt(ph,3)}] · I² ${fmt(i2,1)}% · τ² ${fmt(tau,4)}</p>`;
  }).join("");
  const cards=inspect?"":`<h2>${name(g.m)} · ${count(g.rows.length)} samples</h2>
   <div class="rpCards">${[["Confirmed after a clear result",2*z.same,z.starts],["Opposite among all pairs",z.opposite,z.pairs],["Opposite if both clear",z.opposite,z.both]].map(([title,a,b])=>`<div>${title}<div>${fraction(a,b)}</div></div>`).join("")}</div>
   <p>Of ${count(z.pairs)} pairs, ${count(z.same)} agreed clearly, ${count(z.opposite)} opposed, ${count(z.one)} had one clear result and ${count(z.neither)} had none. ${g.m==="multiverse"?"Clear means the specification band excludes zero, not statistical significance.":"Clear means the 95% CI excludes zero."} Both orders count for confirmation. Pairs reuse samples.</p>
   ${z.earlier?`<p>Within a program and area, later waves confirmed ${count(z.forward)} of ${count(z.earlier)} clear earlier results (${ratio(z.forward,z.earlier)}).</p>`:""}
   ${z.across?`<p>Across areas, ${count(z.conflict)} of ${count(z.across)} pairs with two clear results disagreed (${ratio(z.conflict,z.across)}).</p>`:""}`;
  const compare=inspect?"":`<h2>How often does each method repeat?</h2><p>Sample coverage can differ. Select seven methods in common to hold survey identifiers fixed. The specification range tests stability, not sampling uncertainty.</p>
   <div class="rpScroll"><table><thead><tr><th>Method</th><th>Samples</th><th>Confirmed after clear</th><th>Opposite / all</th><th>Opposite / both clear</th></tr></thead>
   <tbody>${data.map(({m,z,rows})=>`<tr><th>${name(m)}${m==="multiverse"?" (band)":""}</th><td>${rows.length}</td><td>${fraction(2*z.same,z.starts)}</td><td>${fraction(z.opposite,z.pairs)}</td><td>${fraction(z.opposite,z.both)}</td></tr>`).join("")}</tbody></table></div>`;
  main.innerHTML=section("Does the association repeat?","Compare the same question across surveys and cohorts. A second clear result in the same direction counts as confirmation, whether or not that direction matches a trial.")+surveyTabs("replication")+`
   <div class="wrap panel pad rp">
   <a class="link" href="#surveys/sweep">Explore all 19 methods across samples</a>
   <a class="link" href="#surveys/protocol">Compare samples with identical matching rules ${icon("arrow")}</a>
   <div class="rpExamples"><button class="button small" id="rpSugar">Sugar and BMI · matched</button><button class="button small" id="rpActivity">Activity and BMI · matched</button><button class="button small" id="rpFiber">Fiber vs. trial</button></div>
   <div class="rpControls">${controls.join("")}</div>
   ${cards||"<p>All versions include overlapping definitions and samples. Pair counts and pooled results are disabled.</p>"}
   <h2>${esc(targets[g.e]||g.title)}</h2>
   <p>${proxy?"Source contrasts differ in dose and measurement. Read direction, not relative magnitude. No pooled estimate or trial line is appropriate.":esc(g.unit)+" · Dashed orange line: trial "+fmt(g.trial,3)+". "+(g.p==="salt"?"Dietary and urinary markers are not pooled.":"")} Solid line: zero. Teal indicates positive, red negative and gray unresolved intervals.</p>
   ${meta?`<div class="rpMeta">${meta}<small>Random-effects means [95% CI] and intervals for the underlying association in a comparable survey. Prediction is uncertain with few samples. Trial overlap is not equivalence.</small></div>`:""}
   <div class="rpPages"><span>${total?`${start+1}–${Math.min(total,start+take)} of ${total}`:"No samples match these filters"}</span>
   <button class="button small" id="rpPrev" ${start===0?"disabled":""}>Previous</button><button class="button small" id="rpNext" ${start+take>=total?"disabled":""}>Next</button>${saveBtn()}</div>
   <div class="rpScroll"><table><thead><tr><th>Survey sample</th>${shown.map(d=>`<th>${name(d.m)} · ${interval(d.m)}<div class="rpAxis"><span>${fmt(lo,3)}</span><span>${fmt(hi,3)}</span></div></th>`).join("")}</tr></thead>
   <tbody>${ids.slice(start,start+take).map(id=>`<tr><th>${esc(samples[id][1])}<small>${esc(samples[id][3])}</small></th>${shown.map(d=>cell(d.byId.get(id))).join("")}</tr>`).join("")}</tbody></table></div>
   ${compare}
   <p>Samples include repeated cross-sections, not just longitudinal cohorts. Collections overlap. Main comparisons use one estimate per source block; CSV covers both displayed methods across all filtered pages. Dashes indicate no eligible denominator.</p>
   <div class="rpExamples"><a class="link" href="files/supplement.pdf#page=${page}">Methods and tables · S17</a><a class="link" href="files/cross-replication.zip">Estimates, analyses and code</a></div></div>`;
  exportData=[["collection","target","weight","method","selection","source_id","sample","program","area","year","estimate","lower","upper","n","interval","unit","trial"],...shown.flatMap(d=>d.rows.map(r=>[d.p,d.e,d.w,d.m,vars.pick,...samples[r[0]],...r.slice(1,5),interval(d.m),d.unit,d.trial]))];
  for(const k of Object.keys(vars))$("#rp_"+k).onchange=()=>{
   vars[k]=$("#rp_"+k).value;
   if(["panel","effect","weight","pick"].includes(k)){vars.area=vars.time="all";if(k!=="pick")vars.pick="primary"}
   if(k==="panel")vars.weight="survey";
   start=0;draw("rp_"+k);
  };
  for(const [id,e] of [["rpSugar","x_sugar_bmi"],["rpActivity","x_activity_bmi"],["rpFiber","bench_fiber_tc"]]){
   $("#"+id).onclick=()=>{
    const shared=id==="rpFiber";
    Object.assign(vars,{panel:shared?"shared":"broader",effect:e,pick:shared?"primary":"matched",weight:"survey",area:"all",time:"all",first:"aipw",second:"unadjusted"});
    start=0;draw(id);
   };
  }
  $("#rpNext").onclick=()=>{if(start+take<total){start+=take;draw("rpNext")}};
  $("#rpPrev").onclick=()=>{start=Math.max(0,start-take);draw("rpPrev")};
  if(focus)$("#"+focus)?.focus?.({preventScroll:true});
 }
 draw();
}
