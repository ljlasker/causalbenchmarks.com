"use strict";
const surveyTabs=external=>`<div class="wrap surveyTabs"><div class="switch"><a href="#surveys/adjustment" aria-current="${external==='adjustment'}">Rich adjustment</a><a href="#surveys/sweep" aria-current="${external==='sweep'}">All comparisons</a><a href="#surveys/protocol" aria-current="${external==='protocol'}">Same protocol</a><a href="#surveys/replication" aria-current="${external==='replication'}">Replication</a><a href="#surveys" aria-current="${!external}">Shared scales · 17</a><a href="#surveys/external" aria-current="${external===true}">Directional proxies · ${Object.keys(atlas.external.samples).length}</a><a href="#surveys/international" aria-current="${external==='international'}">International electrolytes</a></div></div>`;
const externalSurveys=(()=>{
 const {samples,registry,cells,total}=atlas.external;
 const methods=["Unadjusted","OLS-simple","OLS-rich","PSM","IPTW","AIPW","Target-trial-style analysis","Household FE","Multiverse"];
 const names=["Unadjusted","Simple OLS","Rich OLS","PSM","IPTW","AIPW","Trial-style","Group FE","Multiverse"];
 const classes=["Same direction","Includes zero","Opposite direction","Missing interval"];
 const size=14;
 let proxy="all",weight="survey_weighted",query="",method="AIPW",filter="all",page=0,visible=[];
 const classify=(key,fit)=>{
   if(!fit||fit[1]==null)return 3;
   const sign=fit[1]>0?"+":fit[2]<0?"-":null;
   return !sign?1:sign===registry[key].sign?0:2;
 };
 function render(selected){
   if(selected){method=selected;weight="survey_weighted";query="";proxy=filter="all";page=0;history.replaceState(null,"","#surveys/external")}
   main.innerHTML=section("Directional checks",`${count(total)} method estimates across ${Object.keys(samples).length} survey samples or waves. These broader proxies test direction, not trial effect size. The same survey can contribute several outcomes and weighting strategies.`)+surveyTabs(true)+`<div class="wrap panel pad proxy">
    <div class="toolbar"><div class="inputs">
    ${choose("proxy","Exposure and outcome",{all:"All nine proxies",...Object.fromEntries(entriesOfRegistry())},proxy)}
    ${choose("pWeight","Weighting",{survey_weighted:"Survey weighted",full:"Unweighted"},weight)}
    ${search("pFind",query,"Find a survey or country")}</div>${saveBtn()}</div>
    <div id="pSource"></div><div id="pStats"></div>
    <div class="pLegend">${classes.map((s,i)=>`<span><i class="p${i}"></i>${s}</span>`).join("")}</div>
    <p>Each bar uses that method’s available estimates. A 95% CI must exclude zero to count as directional. For the multiverse, the interval is a specification range instead. A sign match does not establish equivalence.</p>
    <div class="toolbar"><div class="inputs">${choose("pMethod","Inspect method",Object.fromEntries(methods.map((m,i)=>[m,names[i]])),method)}
    ${choose("pFilter","Direction",{all:"All directions",...Object.fromEntries(classes.map((x,i)=>[i,x]))},filter)}</div><span id="pCount" aria-live="polite"></span></div>
    <div id="pRows"></div></div>`;
   update();
 }
 function entriesOfRegistry(){
   return Object.entries(registry).map(([k,d])=>[k,d.name]);
 }
 function update(){
   const info=registry[proxy];
   $("#pSource").innerHTML=info?`<strong>Expected ${info.sign==="+"?"increase":"decrease"} · ${esc(info.source)}</strong><p>${esc(info.note)}</p>`:
   "Select a proxy to inspect its trial reference and expected direction. Select a method to see its individual survey estimates.";
   const base=[];
   for(const [key,series] of Object.entries(cells)){
     if(proxy!=="all"&&key!==proxy)continue;
     for(const [id,fits] of Object.entries(series[weight])){
       if(!samples[id].toLowerCase().includes(query.toLowerCase().trim()))continue;
       base.push({key,id,fits});
     }
   }
   const stats=methods.map((m,i)=>{
     const n=[0,0,0,0];
     for(const x of base)if(x.fits[m])n[classify(x.key,x.fits[m])]++;
     const total=n.reduce((a,b)=>a+b,0);
     return `<button data-proxy="${i}" class="pBar" aria-pressed="${m===method}" aria-label="${names[i]}: ${n[0]} same, ${n[1]} include zero, ${n[2]} opposite, ${n[3]} missing">
       <span>${names[i]}</span><span>${n.map((v,j)=>`<i class="p${j}" title="${classes[j]}: ${v}" style="width:${100*v/(total||1)}%">${v>total*.09?count(v):""}</i>`).join("")}</span>
       <span>${total?(100*n[0]/total).toFixed(1)+"%":"–"}</span><span>${count(total)}</span></button>`;
   }).join("");
   $("#pStats").innerHTML=`<div class="pBar pTitle"><span>Method</span><span>Interval direction</span><span>Same</span><span>Total</span></div>`+stats;
   visible=base.filter(x=>x.fits[method]&&(filter==="all"||classify(x.key,x.fits[method])===+filter))
     .sort((x,y)=>samples[x.id].localeCompare(samples[y.id]));
   exportData=[["survey_id","sample","proxy","source","expected_sign","weighting","method","estimate","low","high","n","specifications","interval_type","direction","mapping"],...visible.map(({key,id,fits})=>{
     const d=registry[key],fit=fits[method];
     return [id,samples[id],d.name,d.source,d.sign,weight,method,...fit,method==="Multiverse"?"Specification range":fit[1]==null?"Missing":"95% CI",classes[classify(key,fit)],d.note];
   })];
   table();
 }
 function table(){
   const start=page*size;
   $("#pCount").textContent=count(visible.length)+" estimates · CSV includes all filtered pages";
   const body=visible.slice(start,start+size).map(({id,key,fits})=>{
     const d=registry[key],fit=fits[method],[v,l,h,n,specs]=fit,c=classify(key,fit);
     return `<tr><td>${esc(samples[id])}</td><td>${esc(d.name)} <b>${d.sign==="+"?"↑":"↓"}</b><small>${esc(d.source)}</small></td>
       <td>${count(n)}${specs?"<small>"+count(specs)+" specs</small>":""}</td><td>${fmt(v,4)} ${l==null?"":"["+fmt(l,4)+", "+fmt(h,4)+"]"}</td><td><i class="p${c}"></i>${classes[c]}</td></tr>`;
   }).join("");
   $("#pRows").innerHTML=!body?"<p>No estimates match these filters.</p>":`<div class="scroll"><table><thead><tr><th>Survey sample</th><th>Proxy &amp; expected sign</th><th>N</th><th>Estimate [${method==="Multiverse"?"range":"95% CI"}]</th><th>Direction</th></tr></thead><tbody>${body}</tbody></table></div>
    <div class="pager"><span>${count(start+1)}–${count(Math.min(visible.length,start+size))} of ${count(visible.length)}</span><div>
    <button class="square" data-proxy="prev" aria-label="Previous survey page" ${page?"":"disabled"}>${icon("left")}</button>
    <button class="square" data-proxy="next" aria-label="Next survey page" ${start+size>=visible.length?"disabled":""}>${icon("right")}</button></div></div>`;
 }
 document.addEventListener("input",e=>{if(e.target.id==="pFind"){query=e.target.value;page=0;update()}});
 document.addEventListener("change",e=>{
   const {id,value}=e.target;
   if(id==="proxy")proxy=value;
   else if(id==="pWeight")weight=value;
   else if(id==="pMethod")method=value;
   else if(id==="pFilter")filter=value;
   else return;
   page=0;update();
 });
 document.addEventListener("click",e=>{
   const button=e.target.closest("[data-proxy]");if(!button)return;
   const value=button.dataset.proxy;
   if(value==="prev"||value==="next"){
     page+=value==="prev"?-1:1;table();$("#pRows").scrollIntoView();return;
   }
   method=methods[+value];$("#pMethod").value=method;
   page=0;update();$('[data-proxy="'+value+'"]').focus({preventScroll:true});
 });
 return {render,classify};
})();
