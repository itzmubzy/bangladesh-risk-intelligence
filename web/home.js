"use strict";
let chosen=false, fetched=null, lang='bn', hz='rain', day=0, district=null, live=null, failed=false, sample=false, INFO, GEO, map, layer;
const $=s=>document.querySelector(s), t=a=>a[lang==='bn'?0:1];
const num=x=>Number(x).toLocaleString(lang==='bn'?'bn-BD':'en-GB',{maximumFractionDigits:1});
const HN={rain:['ভারী বৃষ্টি','Heavy rain'],wind:['ঝোড়ো হাওয়া','High wind'],heat:['তীব্র গরম','Heat'],flood:['হাওর বন্যা','Haor flood'],air:['বায়ু দূষণ','Air pollution']};
const ORDER=['rain','wind','heat','air','flood'];
const LV={high:['বেশি','High'],medium:['মাঝারি','Medium'],low:['কম','Low'],nodata:['তথ্য নেই','No data'],offseason:['মৌসুম নয়','Off season'],notapplicable:['আওতার বাইরে','Not covered']};
const UNIT={air:['AQI','AQI'],rain:['মিমি','mm'],flood:['মিমি','mm'],heat:['°সে.','°C'],wind:['কিমি/ঘ.','km/h']};
const DAYS=[['আজ','Today'],['আগামীকাল','Tomorrow'],['পরশু','Day 3']];
// general-public placeholder advice
const DO={
 air:{high:[['বাইরে ভারী কাজ ও দৌড়ঝাঁপ কমান; N95 বা KN95 মাস্ক পরুন।','Cut down on exercise outdoors; wear an N95 or KN95 mask.'],['শিশু, বয়স্ক ও শ্বাসকষ্টের রোগীদের ঘরে রাখুন।','Keep children, older people and anyone with breathing trouble indoors.']],medium:[['শিশু, বয়স্ক ও শ্বাসকষ্টের রোগীরা বাইরে কম থাকুন।','Children, older people and anyone with breathing trouble should spend less time outside.']]},
 rain:{high:[['জলাবদ্ধ ও নিচু রাস্তা এড়িয়ে চলুন।','Avoid flooded and low-lying roads.'],['বজ্রপাতের সময় ঘরে থাকুন।','Stay indoors during lightning.']],medium:[['পানি জমা রাস্তা এড়িয়ে চলুন; বাড়ির আশপাশের নালা দেখুন।','Avoid flooded roads and check drains near your home.'],['মেঘের ডাক শুনলে ঘরে যান।','Go indoors if you hear thunder.']]},
 wind:{high:[['সরে যেতে বলা হলে ঘূর্ণিঝড় আশ্রয়কেন্দ্রে যান।','If told to evacuate, go to a cyclone shelter.'],['ঘরে থাকুন, গাছ ও বিদ্যুতের তার থেকে দূরে থাকুন।','Stay in, away from trees and power lines.'],['নৌযাত্রা এড়িয়ে চলুন।','Avoid boat travel.'],['আবহাওয়া অধিদপ্তরের সংকেত মেনে চলুন।','Follow Meteorological Department signals.']],medium:[['খোলা জিনিস সরিয়ে রাখুন।','Secure loose items.'],['আবহাওয়া অধিদপ্তরের সংকেত মেনে চলুন।','Follow Meteorological Department signals.']]},
 heat:{high:[['দুপুরের রোদে বাইরে যাবেন না।','Avoid the midday sun.'],['পানি পান করুন; শিশু ও বয়স্কদের খেয়াল রাখুন।','Drink water; look after children and older people.'],['কেউ অজ্ঞান হলে বা আবোল-তাবোল বললে তার শরীর ঠান্ডা করুন, ৯৯৯-এ ফোন করুন।','If someone faints or is confused, cool them and call 999.']],medium:[['পানি পান করুন, ছায়ায় বিশ্রাম নিন।','Drink water and rest in shade.']]},
 flood:{high:[['হাওর ও নদীর পাড় থেকে দূরে থাকুন।','Stay away from haor and river banks.'],['জরুরি জিনিস উঁচু জায়গায় রাখুন।','Move essentials to higher ground.']],medium:[['পানির খবর রাখুন।','Keep watching the water.']]}};
const CALM={low:[['এই পূর্বাভাসে বড় ঝুঁকি দেখা যাচ্ছে না।','This forecast shows no major risk.']],nodata:[['ঝুঁকি কম বলে ধরে নেবেন না।','Do not assume the risk is low.']],offseason:[['১৫ মার্চ থেকে ১৫ মে পর্যন্ত দেখা হয়।','Checked from 15 March to 15 May.']],notapplicable:[['এই জেলায় পরীক্ষা করা হয়নি; এর মানে নিরাপদ নয়।','Not checked here; this does not mean safe.']]};
const SAMPLE=i=>[{rain:[12,102,40],heat:[31,36,34],feels:[35,42,38],wind:[20,46,30],air:[90,120,80]},{rain:[50,8,0],heat:[34,33,30],feels:[38,37,33],wind:[65,30,20],air:[165,155,110]},{rain:[3,0,6],heat:[29,30,31],feels:[32,33,34],wind:[15,18,22],air:[40,60,50]}][i%3];
const names=()=>Object.keys(INFO);
const iso=d=>d.toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'});
const dates=()=>sample?['2026-04-10','2026-04-11','2026-04-12']:live?live.days:[0,1,2].map(i=>iso(new Date(Date.now()+i*864e5)));
const weather=k=>sample?SAMPLE(names().indexOf(k)):live?live.by[k]:null;
const levels=(k,h)=>dayLevels(h,weather(k),dates(),k);
const nameOf=k=>INFO[k][lang];
const dateOf=i=>new Date(dates()[i]+'T00:00:00').toLocaleDateString(lang==='bn'?'bn-BD':'en-GB',{day:'numeric',month:'short'});
const COLORS={high:'#b3261e',medium:'#f6b93b',low:'#cfe8d6',nodata:'#cbd5e1',offseason:'#e2e8f0',notapplicable:'#f1f5f9'};

const MISS=['এই পূর্বাভাস অনেক ভারী বৃষ্টি ধরতে পারে না। “কম” মানে ভারী বৃষ্টি হবে না, তা নয়।','This forecast misses many heavy-rain days. “Low” does not mean heavy rain is unlikely.'];
const NOTE={rain:MISS,flood:['উজানের বৃষ্টি দেখা হয়নি, আর পূর্বাভাস অনেক ভারী বৃষ্টি ধরতে পারে না। “কম” মানে নিরাপদ নয়।','Upstream rain is not checked and the forecast misses many heavy-rain days. “Low” does not mean safe.'],
 wind:['জলোচ্ছ্বাস বা ঘূর্ণিঝড়ের পথ দেখা হয়নি।','Storm surge and cyclone tracks are not checked.'],
 heat:['তাপমাত্রা / অনুভূত তাপমাত্রা দেখানো হচ্ছে; যেটি খারাপ, সেটি ধরা হয়। “কম” হলেও গরমে অসুস্থ হওয়া সম্ভব; সীমাগুলো পরীক্ষামূলক।','Air temperature / feels-like are shown; the worse one counts. Heat can still make people ill when this says low; the limits are untested.'],
 air:['CAMS মডেলের হিসাব, মাপা নয়। “কম” মানে বাতাস পরিষ্কার নয়; ধূলিকণার হিসাব ২৪ ঘণ্টার গড়, তাই অল্প সময়ের বেশি দূষণ ধরা নাও পড়তে পারে।','A CAMS model estimate, not a measurement. “Low” is not clean air; particles are averaged over 24 hours, so short spikes can be hidden.']};
const AIR_MORE={201:['খুব খারাপ বাতাস: সবাই বাইরের ভারী কাজ ও ব্যায়াম বন্ধ রাখুন; বাইরে N95 বা KN95 মাস্ক পরুন।','Very unhealthy air: everyone should stop heavy work and exercise outdoors; wear an N95 or KN95 mask.'],301:['বিপজ্জনক বাতাস: সবাই যতটা সম্ভব ঘরের ভেতরে থাকুন।','Hazardous air: everyone should stay indoors as much as possible.']};
function card(k,h){
  const all=levels(k,h), v=verdict(all), w=valuesFor(h,weather(k));
  let tips=(v.level==='high'||v.level==='medium')?DO[h][v.level]:CALM[v.level];
  const tier=h==='air'&&v.level==='high'?airTier(w):0; if(tier) tips=[AIR_MORE[tier],...tips];
  if(h==='rain'&&v.level==='low') tips=[...tips,['মেঘের ডাক শুনলে ঘরে যান।','Go indoors if you hear thunder.']];
  const note=['offseason','notapplicable'].includes(v.level)?null:NOTE[h];
  return `<article class="hz ${v.level}"><h4>${t(HN[h])}</h4><span class="tag">${t(LV[v.level])}${v.day>=0?' · '+t(DAYS[v.day]):''}</span>
  <div class="days">${[0,1,2].map(i=>`<div>${t(DAYS[i])}<br><small>${dateOf(i)}</small><br><b>${['offseason','notapplicable'].includes(all[i])||typeof w?.[i]!=='number'?'—':num(w[i])+(h==='heat'&&typeof weather(k).feels?.[i]==='number'?'° / '+num(weather(k).feels[i]):'')+' '+t(UNIT[h])}</b></div>`).join('')}</div>
  <ul>${tips.map(x=>`<li>${t(x)}</li>`).join('')}</ul>${note?`<p class="caveat">${t(note)}</p>`:''}</article>`;
}
function render(){
  const f=document.activeElement, keep=f?.dataset?.d?`[data-d="${f.dataset.d}"]`:f?.dataset?.h?`#hazards [data-h="${f.dataset.h}"]`:f?.dataset?.day?`#days [data-day="${f.dataset.day}"]`:f?.matches?.('#detail h2')?'#detail h2':null;
  draw();
  if(keep) $(keep)?.focus({preventScroll:true});
}
function draw(){
  document.documentElement.lang=lang;
  $('#brand').textContent=t(['বাংলাদেশ ঝুঁকি','Bangladesh Risk']);
  $('#h1').innerHTML=t(['<span>আপনার জেলায়</span> কী ঝুঁকি?','What is the risk <span>in your district?</span>']);
  $('#sub').textContent=t(['আগামী ৩ দিনের বৃষ্টি, বাতাস, গরম, বায়ু দূষণ ও হাওর বন্যা। জেলা বেছে নিন।','Rain, wind, heat, air quality and haor flood for the next 3 days. Pick a district.']);
  $('#lang').textContent=t(['English','বাংলা']);
  $('#farmer').textContent=t(['কৃষকের পরামর্শ','Farmer advice']);
  $('#sample').textContent=t(['নমুনা দেখুন','Preview a sample']); $('#sample').setAttribute('aria-pressed',sample);
  $('#status').textContent=sample?t(['নমুনা তথ্য, আসল পূর্বাভাস নয়','Sample data, not a forecast']):failed?t(['পূর্বাভাস আনা যায়নি। তথ্য নেই মানে ঝুঁকি কম নয়।','Forecast not loaded. No data does not mean low risk.']):live?t(['আজকের পূর্বাভাস, আনা হয়েছে ','Today’s forecast, fetched '])+fetched.toLocaleTimeString(lang==='bn'?'bn-BD':'en-GB',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}):t(['পূর্বাভাস আনা হচ্ছে…','Loading the forecast…']);
  $('#warn').innerHTML=t(['পরীক্ষামূলক ডেমো। এটি সরকারি সতর্কবার্তা নয়। বিএমডি ও বন্যা পূর্বাভাস কেন্দ্রের সতর্কবার্তা অনুসরণ করুন।','An experimental demo, not an official warning. Follow BMD and Flood Forecasting and Warning Centre warnings.'])+' <a href="https://www.bmd.gov.bd/">BMD</a> · <a href="https://www.ffwc.gov.bd/">FFWC</a>';
  if(failed&&!sample) $('#status').innerHTML+=` <button id="retry">${t(['আবার চেষ্টা করুন','Try again'])}</button>`;
  $('#caveat').textContent=t(NOTE[hz]);
  if(!sample&&live?.airState==='loading') $('#status').innerHTML+=` · ${t(['বায়ুর তথ্য আসছে…','loading air data…'])}`;
  if(!sample&&live?.airState==='failed') $('#status').innerHTML+=` · ${t(['বায়ু দূষণের তথ্য আনা যায়নি','Air pollution data not loaded'])} <button id="retryair">${t(['আবার চেষ্টা করুন','Try again'])}</button>`;
  // high risk in a hazard the map is not showing must not stay hidden
  const also=['wind','flood','rain','heat'].map(h=>{
    if(h===hz&&names().some(k=>levels(k,h)[day]==='high')) return '';
    const hit=names().filter(k=>levels(k,h).includes('high'));
    if(!hit.length) return '';
    const first=Math.min(...hit.map(k=>levels(k,h).indexOf('high')));
    return `<button data-h="${h}" data-day="${first}">${t(HN[h])}: ${num(hit.length)} ${t(['জেলায় বেশি ঝুঁকি','districts at high risk'])}, ${t(DAYS[first])}</button>`;
  }).join('');
  $('#also').hidden=!also; $('#also').innerHTML=also?`<b>${t(['আরও সতর্কতা','Also high'])}</b> ${also}`:'';
  $('#find').placeholder=t(['জেলার নাম লিখুন','Type a district name']); $('#find').setAttribute('aria-label',$('#find').placeholder);
  $('#hazards').innerHTML=ORDER.map(h=>`<button data-h="${h}" aria-pressed="${h===hz}">${t(HN[h])}</button>`).join('');
  $('#days').innerHTML=DAYS.map((d,i)=>`<button data-day="${i}" aria-pressed="${i===day}">${t(d)}, ${dateOf(i)}</button>`).join('');
  const at=k=>levels(k,hz)[day];
  const q=$('#find').value.trim(), groups={};
  names().forEach(k=>{const p=INFO[k]; if(matchDistrict(k,p,q)) (groups[p.div]??=[]).push(k);});
  const DIV={'চট্টগ্রাম':'Chattogram','রাজশাহী':'Rajshahi','খুলনা':'Khulna','বরিশাল':'Barishal','সিলেট':'Sylhet','ঢাকা':'Dhaka','রংপুর':'Rangpur','ময়মনসিংহ':'Mymensingh'};
  const mark={high:' ▲▲',medium:' ▲',nodata:' ?'};
  $('#chips').innerHTML=Object.entries(groups).map(([d,ks])=>`<h3>${lang==='bn'?d:DIV[d]} ${t(['বিভাগ','division'])}</h3><div class="chips">${ks.map(k=>`<button data-d="${k}" data-l="${at(k)}" class="${k===district?'on':''}" title="${t(LV[at(k)])}">${nameOf(k)}${mark[at(k)]||''}</button>`).join('')}</div>`).join('')||`<p>${t(['কোনো জেলা মেলেনি।','No district matches.'])}</p>`;
  const all=names(), bad=all.filter(k=>['high','medium'].includes(at(k))).length, unknown=all.filter(k=>at(k)==='nodata').length;
  const checked=all.filter(k=>!['notapplicable','offseason','nodata'].includes(at(k))).length;
  $('#count').innerHTML=checked?`<b>${num(bad)}</b> / ${num(checked)}<br>${t(['জেলায় সতর্কতার ইঙ্গিত','districts flagged'])}<br>${t(HN[hz])}, ${t(DAYS[day])}`
      +(unknown?`<br>${num(unknown)} ${t(['জেলার তথ্য নেই','with no data'])}`:'')+(bad?'':`<br>${t(['নিরাপত্তার নিশ্চয়তা নয়','Not an all-clear'])}`)
    :unknown?`<b>?</b><br>${t(['তথ্য নেই','No data'])}`:`<b>—</b><br>${t(['মৌসুম নয়','Off season'])}`;
  $('.main').classList.toggle('searching',!!q);
  $('#legend').innerHTML=['high','medium','low','nodata',...(hz==='flood'?['offseason','notapplicable']:[])].map(l=>`<span><i style="background:${COLORS[l]}"></i>${t(LV[l])}${l==='high'?' ▲▲':l==='medium'?' ▲':''}</span>`).join('');
  layer?.eachLayer(l=>{const k=l.feature.properties.name, v=at(k);
    l.setStyle({fillColor:COLORS[v],fillOpacity:1,color:k===district?'#000':'#64748b',weight:k===district?4:.8,dashArray:v==='medium'&&k!==district?'4 3':null});
    l.setTooltipContent(`${nameOf(k)}: ${t(LV[v])}`);});
  $('#detail').hidden=!district;
  if(district) $('#detail').innerHTML=`<h2 tabindex="-1">${nameOf(district)}${sample?' '+t(['(নমুনা)','(sample)']):''}</h2><div class="four">${ORDER.map(h=>card(district,h)).join('')}</div><p>${t(['পরামর্শ খসড়া, বিশেষজ্ঞ যাচাই করেননি। ফলাফল পুরো জেলার।','Draft advice, not checked by an expert. Results are for the whole district.'])} <a href="farmer.html" data-farmer>${t(['কৃষকের পরামর্শ দেখুন','Farmer advice'])}</a></p>`;
  $('#foot').innerHTML=`${t(['উৎস','Sources'])}: <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0; NOAA GFS), CAMS, geoBoundaries (BBS/OCHA, CC BY 3.0 IGO) · <a href="https://www.bmd.gov.bd/">BMD</a> · <a href="https://www.ffwc.gov.bd/">FFWC</a> · <a href="research.html">${t(['গবেষণা ও তথ্যের উৎস','Research and data sources'])}</a>`;
}
const stored=()=>{try{return JSON.parse(localStorage.getItem('dhanB'))||{}}catch{return{}}};
function save(){try{localStorage.setItem('dhanB',JSON.stringify(mergeSaved(stored(),district,lang)))}catch{}}
function pick(k){
  district=k;save();render();
  $('#detail h2').focus({preventScroll:true});
  $('#detail').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-farmer]')) save();
  const b=e.target.closest('button'); if(!b) return;
  const d=b.dataset;
  if(!INFO) return;
  if(d.d) return pick(d.d);
  if(b.id==='retry'){$('#status').focus({preventScroll:true});return refresh();}
  if(b.id==='retryair'){$('#status').focus({preventScroll:true});return getAir();}
  if(d.h){hz=d.h;chosen=true;if(d.day) day=+d.day;} else if(d.day){day=+d.day;chosen=true;} else if(b.id==='lang'){lang=lang==='bn'?'en':'bn';save();} else if(b.id==='sample') sample=!sample; else return;
  render();
});
$('#find').addEventListener('input',()=>{if(INFO) render();});
// until the visitor chooses, show the most urgent hazard on the day it is urgent
function openOnDanger(){
  if(chosen) return;
  hz=worstHazard(); day=openingDay(names().map(k=>levels(k,hz)));
}
// open on the hazard that needs most attention today, unless the visitor already chose one
function worstHazard(){
  return openingHazard(h=>names().flatMap(k=>levels(k,h)));
}
let busy=false;
async function refresh(){
  if(busy) return;
  busy=true; failed=false; live=null; render();
  try{live=await loadForecast(names()); fetched=new Date(); openOnDanger();}
  catch(e){console.error(e);failed=true;}
  busy=false; render();
  if(live) await getAir();
}
async function getAir(){
  const mine=live, done=loadAir(mine,names());
  render(); await done;
  if(mine!==live) return;
  openOnDanger();
  render();
}
(async()=>{
  try{INFO=await getJSON('places.json');}
  catch(e){
    console.error(e);
    $('#status').textContent='পাতার তথ্য আনা যায়নি, আবার লোড করুন। The page data could not be loaded; please reload.';
    return;
  }
  const saved=stored(); if(saved.lang==='en') lang='en'; if(INFO[saved.d]) district=saved.d;
  render();
  // without the map library or its shapes, the district list still works
  try{
    GEO=await getJSON('districts.geojson');
    map=L.map('map',{scrollWheelZoom:false,zoomSnap:.25,attributionControl:false});
    layer=L.geoJSON(GEO,{onEachFeature:(f,l)=>{l.bindTooltip('');l.on('click',()=>pick(f.properties.name));}}).addTo(map);
    layer.eachLayer(l=>l.getElement()?.setAttribute('tabindex','-1'));
    map.fitBounds(layer.getBounds(),{padding:[8,8]});
  }catch(e){console.error(e);$('.mapbox').classList.add('nomap');}
  await refresh();
  const check=()=>{if(live&&live.days[0]!==iso(new Date())) refresh();};
  setInterval(check,600000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) check();});
})();
