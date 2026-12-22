"use strict";
const BMD='https://www.bmd.gov.bd/', FFWC='https://www.ffwc.gov.bd/';
let INFO, GEO, live=null, failed=false, run=null, fetched=null; // live forecast: null while loading

/* ---------- words ---------- */
const T={
 title:['ধানের ঝুঁকি','Rice risk'], lang:['English','বাংলা'], up:['বড় করুন','Expand'], down:['ছোট করুন','Shrink'],
 key:['রঙের মানে','Map key'], sum:['নমুনা দেখুন','Preview a sample'], sl:['দেখানো হচ্ছে','Showing'], liveopt:['আজকের আসল পূর্বাভাস','Live forecast'], wl:['নমুনা তারিখ','Sample date'],
 today:['আজ','Today'], april:['১০ এপ্রিল (বোরো মৌসুম)','10 April (Boro season)'],
 district:['জেলা','District'], upazila:['উপজেলা','Upazila'], stage:['ধানের অবস্থা','Rice stage'],
 qd:['আপনার জেলা কোনটি?','Which is your district?'], hd:['মানচিত্রে চাপ দিন, অথবা নিচের তালিকা থেকে বেছে নিন।','Tap the map, or choose from the list below.'],
 qu:['কোন উপজেলা?','Which upazila?'], hu:['জেলা:','District:'],
 qs:['আপনার ধান এখন কেমন?','How is your rice now?'], hs:['ছবি দেখে বেছে নিন। ফসল: ধান।','Pick by picture. Crop: rice.'],
 what:['এখন কী করবেন','What to do now'], when:['কখন','When'], why:['কেন','Why'],
 warn:['পরীক্ষা করা হয়নি এমন ডেমো। এটি সরকারি সতর্কবার্তা নয়।','Untested demo, not an official warning.'],
 ph:['নমুনা পরামর্শ। কোনো কৃষি বিশেষজ্ঞ যাচাই করেননি।','Placeholder advice. Not checked by any agriculture expert.'],
 bmd:['আবহাওয়ার সরকারি সতর্কবার্তা: বিএমডি','Official weather warnings: BMD'], ffwc:['বন্যার সরকারি সতর্কবার্তা: এফএফডব্লিউসি','Official flood warnings: FFWC'],
 listen:['শুনুন','Listen'], again:['আবার শুরু','Start over'], novoice:['এই ফোনে বাংলা কণ্ঠ নেই।','This device has no voice for this language.'],
 map:['বাংলাদেশের ৬৪ জেলার মানচিত্র','Map of the 64 districts of Bangladesh'], sample:['নমুনা','sample'], research:['গবেষণা ও বন্যার রেকর্ড','Research and flood records']
};
const HN={flood:['হাওর বন্যা','Haor flood'],rain:['ভারী বৃষ্টি','Heavy rain'],wind:['ঝোড়ো হাওয়া','High wind'],air:['বায়ু দূষণ','Air pollution'],heat:['তীব্র গরম','Heat stress']};
const LV={high:['বেশি ঝুঁকি','High risk'],medium:['মাঝারি ঝুঁকি','Medium risk'],low:['কম ঝুঁকি','Low risk'],nodata:['তথ্য নেই','No data'],offseason:['মৌসুম নয়','Not in season'],notapplicable:['আওতার বাইরে','Not covered']};
const SHORT={high:['বেশি','High'],medium:['মাঝারি','Medium'],low:['কম','Low'],nodata:['তথ্য নেই','No data'],offseason:['মৌসুম নয়','Off season'],notapplicable:['আওতার বাইরে','Not covered']};
const ST={seedling:['চারা','Seedling','ছোট চারা','young plants'],tillering:['কুশি','Tillering','গোছা বাড়ছে','shoots spreading'],flowering:['ফুল','Flowering','শীষে ফুল','heads in flower'],mature:['পাকা','Mature','৮০% পেকেছে','80% ripe']};

// Placeholder advice: [bn,en]. No chemicals or doses.
const DO={
 flood:{high:[['হাওরে পানি ঢোকার খবর এখনই জেনে নিন।','Check now whether water is entering the haor.'],['কৃষি অফিসে যোগাযোগ করুন।','Contact the agriculture office.']],
        medium:[['বাঁধ ও নদীর পানির খবর রাখুন।','Watch the embankment and river level.'],['লোক ও নৌকার ব্যবস্থা ভেবে রাখুন।','Plan for labour and boats.']]},
 rain:{high:[['জমির পানি বের হওয়ার নালা পরিষ্কার করুন।','Clear the field drains.'],['বজ্রপাতের সময় মাঠে থাকবেন না।','Stay off the field during lightning.']],
       medium:[['জমির আইল ও নালা দেখে রাখুন।','Check field bunds and drains.'],['আগামীকাল আবার পূর্বাভাস দেখুন।','Check the forecast again tomorrow.']]},
 wind:{high:[['সরে যেতে বলা হলে ঘূর্ণিঝড় আশ্রয়কেন্দ্রে যান।','If told to evacuate, go to a cyclone shelter.'],['ঝড়ের সময় মাঠে যাবেন না।','Do not go to the field during the storm.'],['ঘূর্ণিঝড়ের সংকেত শুনুন।','Listen for cyclone signals.']],
       medium:[['খোলা জিনিসপত্র সরিয়ে রাখুন।','Secure loose items.'],['আবহাওয়া অধিদপ্তরের সংকেত মেনে চলুন।','Follow Meteorological Department signals.']]},
 heat:{high:[['জমিতে পানি আছে কিনা দেখুন।','Check that the field has water.'],['দুপুরের রোদে কাজ করবেন না।','Avoid working in the midday sun.'],['কেউ অজ্ঞান হলে বা আবোল-তাবোল বললে তার শরীর ঠান্ডা করুন, ৯৯৯-এ ফোন করুন।','If someone faints or is confused, cool them and call 999.']],
       medium:[['জমি শুকিয়ে যাচ্ছে কিনা দেখুন।','Watch that the field is not drying.'],['পানি খেয়ে ও ছায়ায় বিশ্রাম নিয়ে কাজ করুন।','Drink water and rest in shade.']]}
};
const RIPE={flood:['পাকা ধান যতটা পারেন আগে কেটে নিন।','Harvest ripe rice early if you can.'],rain:['পাকা ধান শুকনো আবহাওয়ায় কেটে ঘরে তুলুন।','Cut ripe rice in a dry spell and bring it in.'],wind:['ঝড়ের আগে নিরাপদ হলে পাকা ধান কেটে নিন।','If safe, cut ripe rice before the storm.'],heat:['পাকা ধান সকাল বা বিকালে কাটুন।','Cut ripe rice in the morning or late afternoon.']};
const STAGE={seedling:['চারা ডুবে বা শুকিয়ে যাচ্ছে কিনা দেখুন।','Check that seedlings are not drowning or drying.'],
 tillering:['কুশি বাড়ছে, গোছার গোড়ার পানি দেখুন।','Shoots are spreading: check the water around the clumps.'],
 flowering:['ধানে ফুল আছে, জমি রোজ দেখুন।','Rice is flowering: look at the field every day.']};
const CALM={low:[['স্বাভাবিক পরিচর্যা চালিয়ে যান।','Carry on with normal care.'],['প্রতিদিন পূর্বাভাস দেখুন।','Check the forecast daily.']],
 nodata:[['ঝুঁকি কম বলে ধরে নেবেন না।','Do not assume the risk is low.'],['নিচের সরকারি সতর্কবার্তা দেখুন।','See the official warnings below.']],
 offseason:[['এই সতর্কতা ১৫ মার্চ থেকে ১৫ মে পর্যন্ত চলে।','This check runs from 15 March to 15 May.']],
 notapplicable:[['হাওর বন্যার নমুনা শুধু সুনামগঞ্জ, নেত্রকোনা ও হবিগঞ্জের জন্য।','The haor flood demo covers only Sunamganj, Netrakona and Habiganj.'],['এর মানে আপনার এলাকা বন্যা থেকে নিরাপদ নয়।','This does not mean your area is safe from flood.']]};

/* ---------- icons ---------- */
const P={air:'M3 9h10a2.5 2.5 0 10-2.500-2.500M3 13h15M3 17h9M19 17v.200M16 9v.200M21 11v.200',
 flood:'M3 12l9-7 9 7M6 11v4M18 11v4M2 19q2.500-2 5 0t5 0 5 0 5 0',
 rain:'M7 15a4 4 0 010-8 5.500 5.500 0 0110.500 1.500A3.300 3.300 0 0117 15zM8 18l-1 3M13 18l-1 3M18 18l-1 3',
 wind:'M3 8h11a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h7a2.500 2.500 0 11-2.500 2.500',
 heat:'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19',
 high:'M8 2h8l6 6v8l-6 6H8l-6-6V8zM12 7v6M12 17v.200',
 medium:'M12 3l10 18H2zM12 10v5M12 18v.200',
 low:'M12 2a10 10 0 100 20 10 10 0 000-20zM7 12.500l3.500 3.500L17 9',
 nodata:'M12 2a10 10 0 100 20 10 10 0 000-20zM9 9a3 3 0 115 2c-1.500 1-2 1.500-2 3M12 17.500v.200',
 offseason:'M4 5h16v16H4zM4 10h16M8 2v5M16 2v5M9 15.500h6',
 notapplicable:'M12 2a10 10 0 100 20 10 10 0 000-20zM7 12h10',
 check:'M4 13l5 5L20 6', speak:'M3 9v6h4l5 4V5L7 9zM16 9a4 4 0 010 6M19 6a8 8 0 010 12', again:'M4 12a8 8 0 108-8H8M11 1L8 4l3 3'
};
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
// rice plant drawings, one per growth stage
function plant(s){
  const leaf=d=>`<path d="${d}" fill="none" stroke="#17672f" stroke-width="4" stroke-linecap="round"/>`;
  const grain=(x,y,c)=>`<ellipse cx="${x}" cy="${y}" rx="3" ry="5" fill="${c}" stroke="#5a4300" stroke-width="1" transform="rotate(25 ${x} ${y})"/>`;
  const head=(x,y,dx,c)=>[0,1,2,3,4].map(i=>grain(x+dx*i*4,y+i*(c==='#e8a900'?6:4),c)).join('');
  let b={seedling:leaf('M50 82Q48 68 38 60')+leaf('M50 82Q52 66 62 58')+leaf('M50 82V64'),
    tillering:[12,28,42,58,72,88].map((x,i)=>leaf(`M50 82Q${(50+x)/2} 55 ${x} ${[46,28,18,20,30,48][i]}`)).join(''),
    flowering:[leaf('M50 82Q30 55 14 50'),leaf('M50 82Q70 55 86 50'),leaf('M50 82Q42 45 36 20'),leaf('M50 82Q58 45 66 20'),leaf('M50 82V14'),head(36,16,-1,'#fff'),head(66,16,1,'#fff'),head(50,8,0,'#fff')].join(''),
    mature:[leaf('M50 82Q34 62 18 60'),leaf('M50 82Q40 30 20 26'),leaf('M50 82Q60 30 80 26'),leaf('M50 82Q50 30 58 16'),head(20,28,-1,'#e8a900'),head(80,28,1,'#e8a900'),head(60,18,1,'#e8a900')].join('')}[s];
  return `<svg viewBox="0 0 100 96" aria-hidden="true">${b}<path d="M8 84q10-5 21 0t21 0 21 0 21 0" fill="none" stroke="#0b4a5c" stroke-width="4"/></svg>`;
}

/* ---------- state ---------- */
const $=s=>document.querySelector(s);
const store={get(){try{return JSON.parse(localStorage.getItem('dhanB'))||{}}catch{return{}}},set(v){try{localStorage.setItem('dhanB',JSON.stringify(v))}catch{}}};
const saved=store.get();
const S={lang:saved.lang==='en'?1:0,d:null,u:null,s:null,hz:null,day:null,step:0,sample:'live',when:'today'};
const t=a=>a[S.lang];
const n=x=>S.lang?String(x):String(x).replace(/\d/g,c=>'০১২৩৪৫৬৭৮৯'[c]);
const dn=k=>INFO[k][S.lang?'en':'bn'];
const iso=d=>d.toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'});
const dates=()=>{
  if(S.sample==='live'&&live) return live.days;
  const from=S.sample!=='live'&&S.when==='april'?Date.UTC(2026,3,10):Date.now();
  return [0,1,2].map(i=>iso(new Date(from+i*864e5)));
};
const dayName=i=>t([['আজ','Today'],['আগামীকাল','Tomorrow'],['পরশু','Day 3']][i]);
const dateText=d=>new Date(d+'T00:00:00').toLocaleDateString(S.lang?'en-GB':'bn-BD',{day:'numeric',month:'short'});

// sample forecasts, fed through the same rules as the live one
const W={high:{rain:[12,102,40],heat:[33,36,34],feels:[38,42,39],wind:[30,46,35],air:[120,165,140]},medium:{rain:[10,52,8],heat:[31,34,30],feels:[36,38,35],wind:[25,46,20],air:[90,120,80]},low:{rain:[4,12,0],heat:[29,30,29],feels:[33,34,33],wind:[22,18,20],air:[40,60,55]},nodata:null};
function weather(k){
  if(S.sample==='live') return live?live.by[k]:null;
  if(S.sample==='nodata') return null;
  if(k===S.d) return W[S.sample];
  let h=0; for(const c of k) h=(h*31+c.charCodeAt(0))%997;
  return W[['low','medium','high'][h%3]];
}
const days=(k,h)=>dayLevels(h,weather(k),dates(),k);
const verdicts=k=>Object.fromEntries(HZ.map(h=>[h,verdict(days(k,h))]));
const activeHz=()=>S.hz||(S.d?headline(verdicts(S.d)):'rain');
// the chosen day, else the worst day of the chosen district
const activeDay=()=>S.day??Math.max(0,S.d?verdict(days(S.d,activeHz())).day:0);
const tag=()=>S.sample==='live'?'':` (${t(T.sample)})`;

/* ---------- map ---------- */
let map, geo, svg, pin;
const credit=()=>`<p class="tag"><a href="./">${t(['সবার জন্য মূল পাতা','Home page for everyone'])}</a> · <a href="research.html">${t(T.research)}</a></p><p class="tag">Weather: <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0). Air quality: CAMS (Copernicus) via Open-Meteo. Map: Leaflet. Boundaries: geoBoundaries (BBS/OCHA, CC BY 3.0 IGO). Upazila names: nuhil/bangladesh-geocode (MIT).</p>`;
const phone=()=>innerWidth<=760;
const pads=()=>phone()?{paddingTopLeft:[10,60],paddingBottomRight:[S.d?10:110,$('#panel').offsetHeight+4]}:{paddingTopLeft:[470,70],paddingBottomRight:[30,30]};
const layers={};
function makeMap(){
map=L.map('map',{zoomControl:false,zoomSnap:.25,minZoom:5,maxZoom:11,attributionControl:false});
geo=L.geoJSON(GEO,{style:{color:'#10262e',weight:.8,fillOpacity:1},onEachFeature(f,l){
  const k=f.properties.name; layers[k]=l;
  l.on('click',()=>{pickDistrict(k); l.closeTooltip();});
  l.bindTooltip('',{sticky:true});
}});
map.fitBounds(geo.getBounds(),pads()); geo.addTo(map);
geo.eachLayer(l=>l.getElement()?.setAttribute('tabindex','-1'));
// SVG fill patterns so levels differ by texture as well as colour
svg=map.getPane('overlayPane').querySelector('svg');
const pat=(id,bg,mark,rot=0,s=8)=>`<pattern id="p-${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})"><rect width="${s}" height="${s}" fill="${bg}"/>${mark}</pattern>`;
svg.insertAdjacentHTML('afterbegin','<defs>'+pat('low','#a8d5b0','')+pat('medium','#f7c531','<circle cx="3" cy="3" r="1.500" fill="#10262e"/>',0,7)
 +pat('high','#c4342b','<rect width="2.500" height="8" fill="#4a0b08"/>',45,7)+pat('nodata','#fff','<rect width="3" height="8" fill="#778187"/>',45)
 +pat('offseason','#e6ecee','<rect width="8" height="1.500" fill="#8fa1a8"/>',0,6)+pat('notapplicable','#f3f6f7','')+'</defs>');
}
function paintMap(){
  if(!geo) return;
  const hz=activeHz();
  const at=k=>S.d?days(k,hz)[activeDay()]:verdict(days(k,hz)).level;
  for(const k in layers){
    const lv=at(k), l=layers[k];
    l.setStyle({fillColor:`url(#p-${lv})`,color:k===S.d?'#000':'#10262e',weight:k===S.d?4:.8});
    l.setTooltipContent(`${dn(k)}: ${t(HN[hz])}, ${t(LV[lv])}${tag()}`);
  }
  pin&&pin.remove(); pin=null;
  if(S.d){
    layers[S.d].bringToFront();
    const lv=at(S.d);
    pin=L.marker(layers[S.d].getBounds().getCenter(),{interactive:false,keyboard:false,icon:L.divIcon({iconSize:[0,0],html:`<div class="pin ${lv}">${icon(lv)}${dn(S.d)}: ${t(SHORT[lv])}</div>`})}).addTo(map);
  }
  const keys=['high','medium','low','nodata',...(hz==='flood'?['offseason','notapplicable']:[])];
  $('#legend').innerHTML=`<b>${t(HN[hz])}${tag()}${S.d?', '+dayName(activeDay()):''}</b>`+keys.map(k=>`<div><i class="p-${k}"></i>${t(LV[k])}</div>`).join('');
}
function fit(){
  if(!geo) return;
  const b=S.d?layers[S.d].getBounds().pad(phone()?.1:1.2):geo.getBounds();
  map.fitBounds(b,{...pads(),animate:false});
}

/* ---------- panel ---------- */
function pickDistrict(k){ if(S.d!==k){S.d=k;S.u=null;} S.hz=null;S.day=null;S.step=1; render(true); }

const UNIT={air:['AQI','AQI'],rain:['মিমি','mm'],flood:['মিমি','mm'],heat:['° সে.','°C'],wind:['কিমি/ঘ.','km/h']};
const value=(hz,i)=>{const v=valuesFor(hz,weather(S.d))?.[i];const f=hz==='heat'?weather(S.d)?.feels?.[i]:null, num=x=>n(Math.floor(x*10)/10);
  return typeof v==='number'?`${num(v)} ${t(UNIT[hz])}`+(typeof f==='number'?` (${t(['অনুভূত','feels like'])} ${num(f)})`:''):'—';};
function why(hz,lv,day){
  if(lv==='nodata') return S.sample==='live'&&!failed&&(!live||(hz==='air'&&live.airState==='loading'))?t(['পূর্বাভাস আনা হচ্ছে…','Loading the forecast…']):t(['পূর্বাভাসের তথ্য পাওয়া যায়নি।','The forecast could not be read.']);
  if(lv==='offseason') return t(['তারিখটি হাওর বন্যার মৌসুমের বাইরে।','The date is outside the haor flood season.']);
  if(lv==='notapplicable') return t(['আপনার জেলা এই তিন হাওর জেলার মধ্যে নেই।','Your district is not one of these three haor districts.']);
  const [high,medium]=LIMITS[hz].map(n);
  const what={flood:['বৃষ্টি','rain'],rain:['বৃষ্টি','rain'],heat:['সর্বোচ্চ তাপমাত্রা','top temperature'],wind:['দমকা হাওয়া','wind gust'],air:['বায়ুমান সূচক','air quality index']}[hz];
  const text=S.lang?`${dayName(day)}: ${what[1]} ${value(hz,day)}. High from ${high}, medium from ${medium}.`
    :`${dayName(day)}: ${what[0]} ${value(hz,day)}। ${high} বা তার বেশি হলে বেশি ঝুঁকি, ${medium} বা তার বেশি হলে মাঝারি।`;
  if(hz==='heat') return text+' '+t([`অনুভূত তাপমাত্রা ${n(LIMITS.feels[0])} বা ${n(LIMITS.feels[1])} হলেও একই ঝুঁকি ধরা হয়।`,`Feels-like from ${LIMITS.feels[0]} is also high, from ${LIMITS.feels[1]} medium.`]);
  return hz==='flood'?text+' '+t(['শুধু জেলার বৃষ্টি দেখা হয়েছে। হাওরের বন্যা প্রায়ই উজানের (ভারতের) বৃষ্টি থেকে আসে, যা এখানে ধরা হয়নি।','Only rain in the district is checked. Haor floods often start with rain upstream in India, which is not included.']):text;
}
// days left to work: the hazard's worst day, or the first unsafe day if that comes sooner
const actBy=v=>{const u=unsafe(); return u>0&&u<v.day?u:v.day;};
function when(v,hz){
  if(hz==='air'&&(v.level==='high'||v.level==='medium')) return t([`${dayName(v.day)} (${dateText(dates()[v.day])})।`,`${dayName(v.day)} (${dateText(dates()[v.day])}).`]);
  if(unsafe()===0) return t(['আবহাওয়া ভালো না হওয়া পর্যন্ত নিরাপদে থাকুন।','Stay safe until the weather passes.']);
  if(v.level==='low'&&hz==='flood') return t(['প্রতিদিন আবার দেখুন, সরকারি সতর্কবার্তাও দেখুন।','Check again daily, and check official warnings.']);
  if(v.level==='high'||v.level==='medium'){
    if(v.day===0) return t(['এখনই। ঝুঁকির দিন আজ।','Now. The risky day is today.']);
    const k=actBy(v), d=dateText(dates()[k]);
    return t([`${dayName(k)} (${d})-এর আগেই কাজ শেষ করুন।`,`Finish before ${dayName(k).toLowerCase()} (${d}).`]);
  }
  return t({low:['আগামীকাল আবার দেখুন।','Look again tomorrow.'],nodata:['এখনই সরকারি খবর দেখুন।','Check official news now.'],offseason:['১৫ মার্চের পর আবার দেখুন।','Look again after 15 March.'],notapplicable:['অন্য ঝুঁকিগুলো উপরে দেখুন।','See the other hazards above.']}[v.level]);
}
function timeline(hz,v){
  const lv=days(S.d,hz), shown=activeDay();
  const k=actBy(v);
  const act=hz==='air'?'':unsafe()===0?t(['আজ মাঠে যাওয়া নিরাপদ নয়','Not safe to be in the field today']):k===0?t(['বিপদ আজই, এখনই কাজ করুন','Risk is today: act now']):k>0?t([`কাজের সময় আছে ${n(k)} দিন`,`${k} day${k>1?'s':''} to act`]):'';
  return (act?`<p class="act">${act}</p>`:'')+`<div class="days" role="group" aria-label="${t(['৩ দিনের পূর্বাভাস','3-day forecast'])}">`+
    dates().map((d,i)=>`<button data-day="${i}" aria-pressed="${i===shown}"><span>${dayName(i)}, ${dateText(d)}</span><b>${lv[i]==='offseason'||lv[i]==='notapplicable'?'—':value(hz,i)}</b><em class="${lv[i]}">${t(SHORT[lv[i]])}</em></button>`).join('')+`</div>`;
}
const unsafe=()=>unsafeDay(weather(S.d),dates(),S.d);
const SAFE=[['বৃষ্টি বা বাতাস না কমা পর্যন্ত মাঠে যাবেন না।','Stay out of the field until the rain or wind eases.'],['নিরাপদ জায়গায় থেকে সরকারি সতর্কবার্তা শুনুন।','Stay somewhere safe and follow official warnings.']];
const clock=d=>d.toLocaleString(S.lang?'en-GB':'bn-BD',{timeZone:'Asia/Dhaka',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function trust(hz){
  const unknown=t(['জানা যায়নি','Unknown']), w=weather(S.d);
  const complete=w&&(hz==='air'?['air']:['rain','heat','feels','wind']).every(k=>w[k]?.length===3&&w[k].every(x=>typeof x==='number'));
  const rows=S.sample!=='live'?[[['উৎস','Source'],t(['নমুনা তথ্য, কোনো পূর্বাভাস নয়','Sample data, not a forecast'])]]:[
    [['উৎস','Source'],'Open-Meteo'],
    [['মডেল','Model'],hz==='air'?t(['CAMS গ্লোবাল, প্রায় ৪৫ কিমি; মাপা নয়, হিসাব করা','CAMS global, about 45 km; modelled, not measured']):'NOAA GFS'],
    [['মডেল চালানোর সময়','Model run'],hz!=='air'&&run?clock(run):unknown],
    [['আনা হয়েছে','Fetched'],fetched&&live?clock(fetched):unknown],
    [['তথ্য','Data'],complete?t(['সম্পূর্ণ','Complete']):t(['অসম্পূর্ণ','Incomplete'])]];
  rows.push([['নির্ভরযোগ্যতা','Confidence'],t(['হিসাব করা হয়নি','Not estimated'])]);
  return `<div class="sec trust"><h3>${t(['এই তথ্য কোথা থেকে','Where this comes from'])}</h3><dl>${rows.map(([k,x])=>`<dt>${t(k)}</dt><dd>${x}</dd>`).join('')}</dl><p class="tag">${t(['ঝুঁকির সীমা পরীক্ষামূলক, এখনো যাচাই হয়নি। এটি মডেলের পূর্বাভাস, নিশ্চিত ঘটনা বা সরকারি সতর্কবার্তা নয়।','Risk limits are experimental and not yet verified. This is a model forecast, not a confirmed event or an official warning.'])} <a href="research.html#sources">${t(['তথ্যের উৎস','All sources'])}</a></p></div>`;
}
const errorBox=()=>failed?`<p class="err" role="alert">${t(['আজকের পূর্বাভাস আনা যায়নি। তথ্য না থাকা মানে ঝুঁকি কম নয়।','Today’s forecast could not be loaded. No data does not mean low risk.'])} <button data-retry>${t(['আবার চেষ্টা করুন','Try again'])}</button></p>`
  :live?.airState==='failed'&&S.sample==='live'?`<p class="err" role="alert">${t(['বায়ু দূষণের তথ্য আনা যায়নি।','Air pollution data could not be loaded.'])} <button data-retry>${t(['আবার চেষ্টা করুন','Try again'])}</button></p>`:'';
const AIR={high:[['বাইরে ভারী কাজ ও দৌড়ঝাঁপ কমান।','Cut down on heavy work and exercise outdoors.'],['বাইরে গেলে N95 বা KN95 মাস্ক পরুন।','Wear an N95 or KN95 mask outside.'],['শিশু, বয়স্ক ও শ্বাসকষ্টের রোগীদের ঘরে রাখুন।','Keep children, older people and anyone with breathing trouble indoors.']],
  medium:[['শিশু, বয়স্ক ও শ্বাসকষ্টের রোগীরা বাইরে কম থাকুন।','Children, older people and anyone with breathing trouble should spend less time outside.']],
  low:[['এই পূর্বাভাসে বাতাস নিয়ে বড় সমস্যা দেখা যাচ্ছে না।','This forecast shows no major air problem.']]};
const AIR_MORE={201:['খুব খারাপ বাতাস: সবাই বাইরের ভারী কাজ ও ব্যায়াম বন্ধ রাখুন; বাইরে N95 বা KN95 মাস্ক পরুন।','Very unhealthy air: everyone should stop heavy work and exercise outdoors; wear an N95 or KN95 mask.'],301:['বিপজ্জনক বাতাস: সবাই যতটা সম্ভব ঘরের ভেতরে থাকুন।','Hazardous air: everyone should stay indoors as much as possible.']};
function actionsFor(hz,lv){
  if(unsafe()===0) return days(S.d,'wind').some(x=>x==='high'||x==='medium')?[SAFE[0],['সরে যেতে বলা হলে ঘূর্ণিঝড় আশ্রয়কেন্দ্রে যান।','If told to evacuate, go to a cyclone shelter.'],SAFE[1]]:SAFE;
  if(hz==='air'){
    const tier=lv==='high'?airTier(weather(S.d)?.air):0;
    return tier?[AIR_MORE[tier],...AIR.high]:AIR[lv]||CALM[lv];
  }
  if(hz==='wind'&&lv==='low') return [['শুধু বাতাসের গতি দেখা হয়েছে। জলোচ্ছ্বাস বা ঘূর্ণিঝড়ের পথ দেখা হয়নি।','Only wind speed is checked, not storm surge or a cyclone’s path.'],['আবহাওয়া অধিদপ্তরের সংকেত শুনুন।','Follow Meteorological Department signals.']];
  // district rain says little about upstream water, so "low" flood never reads as all clear
  if(hz==='flood'&&lv==='low') return [['হাওরে পানি আসছে কিনা খবর রাখুন। উজানের বৃষ্টিতেও বন্যা হতে পারে।','Keep watching for water in the haor. Upstream rain can still flood it.'],['বন্যা পূর্বাভাস কেন্দ্রের সতর্কবার্তা দেখুন।','Check Flood Forecasting and Warning Centre warnings.']];
  if(CALM[lv]) return CALM[lv];
  const own=S.s==='mature'?RIPE[hz]:STAGE[S.s];   // stage line goes first so it shows on a phone
  const unread=['rain','wind'].some(h=>days(S.d,h)[0]==='nodata');
  return [...(unread?[['মাঠে যাওয়ার আগে আবহাওয়ার খবর দেখুন।','Check the weather before going to the field.']]:[]),own,...DO[hz][lv]];
}

function view(){
  const i=S.lang;
  const names=[S.d?dn(S.d):t(T.district), S.u!=null?INFO[S.d].up[S.u][i]:t(T.upazila), S.s?ST[S.s][i]:t(T.stage)];
  const steps=`<nav class="steps">`+names.map((x,k)=>`<button data-step="${k}" ${k===S.step?'aria-current="step"':''} class="${[S.d,S.u!=null,S.s][k]?'done':''}" ${(k===1&&!S.d)||(k===2&&S.u==null)?'disabled':''}>${n(k+1)}. ${x}</button>`).join('')+`</nav>`;
  const note=`<div class="note"><p class="demo-warn">${t(T.warn)} ${S.sample==='live'?'':t(['রঙ ও মাত্রা নমুনা তথ্য।','Colours and levels are sample data.'])}</p>${errorBox()}<p><a href="${BMD}" target="_blank" rel="noopener">${t(['বিএমডি সতর্কবার্তা','BMD warnings'])}</a><a href="${FFWC}" target="_blank" rel="noopener">${t(['এফএফডব্লিউসি সতর্কবার্তা','FFWC warnings'])}</a></p></div>`;
  const q=(a,h)=>`<h2 class="q" tabindex="-1">${t(a)}</h2><p class="hint">${h}</p>`+note;
  if(S.step===0){
    const by={}; Object.keys(INFO).forEach(k=>(by[INFO[k].div]??=[]).push(k));
    const EN={'চট্টগ্রাম':'Chattogram','রাজশাহী':'Rajshahi','খুলনা':'Khulna','বরিশাল':'Barishal','সিলেট':'Sylhet','ঢাকা':'Dhaka','রংপুর':'Rangpur','ময়মনসিংহ':'Mymensingh'};
    return steps+q(T.qd,t(T.hd))+`<input id="find" type="search" autocomplete="off" placeholder="${t(['জেলার নাম লিখুন','Type a district name'])}" aria-label="${t(['জেলা খুঁজুন','Find a district'])}">`+Object.entries(by).map(([v,ks])=>`<h3>${i?EN[v]:v} ${t(['বিভাগ','division'])}</h3><div class="grid">`+ks.sort((a,b)=>dn(a).localeCompare(dn(b),i?'en':'bn')).map(k=>`<button data-d="${k}">${dn(k)}</button>`).join('')+`</div>`).join('')+`<p id="none" hidden>${t(['কোনো জেলা মেলেনি।','No district matches.'])}</p>`;
  }
  if(S.step===1) return steps+q(T.qu,`${t(T.hu)} ${dn(S.d)}। ${t(['ফলাফল পুরো জেলার জন্য।','Results are for the whole district.'])}`)+`<div class="grid">`+INFO[S.d].up.map((u,k)=>`<button data-u="${k}">${u[i]}</button>`).join('')+`</div>`;
  if(S.step===2) return steps+q(T.qs,t(T.hs))+`<div class="grid">`+Object.entries(ST).map(([k,v])=>`<button class="stage" data-s="${k}">${plant(k)}<b>${v[i]}</b><small>${v[2+i]}</small></button>`).join('')+`</div>`;

  const lv=verdicts(S.d), hz=activeHz(), v=lv[hz], l=v.level, shown=activeDay(), bars={low:1,medium:2,high:3}[l]||0;
  const tabs=`<div class="tabs" role="group">`+HZ.map(h=>`<button data-hz="${h}" aria-pressed="${h===hz}">${icon(h)}<span>${t(HN[h])}</span><em class="${lv[h].level}">${t(SHORT[lv[h].level])}</em></button>`).join('')+`</div>`;
  return steps+tabs+`<section class="card ${l}">
    <div class="flag">${icon(l)}<div><h2 class="q" tabindex="-1">${t(LV[l])}</h2><p>${t(HN[hz])}, ${dn(S.d)}${tag()} · ${t(['পুরো জেলা','whole district'])}</p>${bars?`<div class="meter" aria-hidden="true">${[1,2,3].map(k=>`<i class="${k<=bars?'on':''}"></i>`).join('')}</div>`:''}</div></div>
    <p class="demo-warn">${t(T.warn)}${i?`<br><span lang="bn">${T.warn[0]}</span>`:''}</p>
    ${S.sample==='live'?errorBox():''}
    ${timeline(hz,v)}
    ${(hz==='rain'||hz==='flood')&&(l==='low'||l==='medium')?`<p class="err">${t(['এই পূর্বাভাস অনেক ভারী বৃষ্টি ধরতে পারে না। “কম” বা “মাঝারি” হলেও ভারী বৃষ্টি হতে পারে। মেঘের ডাক শুনলে মাঠ ছাড়ুন। বিএমডির খবর দেখুন।','This forecast misses many heavy-rain days, so heavy rain can come even when it says low or medium. Leave the field if you hear thunder. Check BMD.'])}</p>`:''}
    <div class="sec"><h3>${t(T.what)}</h3><ul class="todo">${actionsFor(hz,l).map(a=>`<li>${icon('check')}<span>${t(a)}</span></li>`).join('')}</ul><p class="tag">${hz==='air'?t(['খসড়া পরামর্শ। কোনো স্বাস্থ্য বিশেষজ্ঞ যাচাই করেননি।','Draft advice. Not checked by any health expert.']):t(T.ph)}</p></div>
    <div class="sec"><h3>${t(T.when)}</h3><p>${when(v,hz)}</p></div>
    <div class="sec"><h3>${t(T.why)}</h3><p>${why(hz,['high','medium','low'].includes(l)?days(S.d,hz)[shown]:l,shown)}</p></div>
    ${trust(hz)}
    <div class="links"><a href="${BMD}" target="_blank" rel="noopener">${t(T.bmd)}</a><a href="${FFWC}" target="_blank" rel="noopener">${t(T.ffwc)}</a></div>
  </section>
  <div class="actions"><button data-say>${icon('speak')}${t(T.listen)}</button><button data-reset>${icon('again')}${t(T.again)}</button></div><p id="say" role="status"></p>`;
}

function render(focus){
  const i=S.lang;
  document.documentElement.lang=i?'en':'bn';
  document.title=i?'Rice risk: untested demo':'ধানের ঝুঁকি: পরীক্ষামূলক ডেমো';
  $('#title').textContent=t(T.title); $('#lang').textContent=t(T.lang); $('#lang').lang=i?'bn':'en';
  const full=$('#panel').classList.contains('full');
  $('#handle').textContent=t(full?T.down:T.up);
  $('#keybtn').textContent=t(T.key); $('#keybtn').hidden=!phone();
  $('#map').setAttribute('aria-label',t(T.map));
  $('#demo summary').textContent=t(T.sum);
  const [a,b]=document.querySelectorAll('#demo label span'); a.textContent=t(T.sl); b.textContent=t(T.wl);
  $('#sample').innerHTML=['live','high','medium','low','nodata'].map(k=>`<option value="${k}">${k==='live'?t(T.liveopt):t(LV[k])+' ('+t(T.sample)+')'}</option>`).join(''); $('#sample').value=S.sample;
  $('#when').innerHTML=['today','april'].map(k=>`<option value="${k}">${t(T[k])}</option>`).join(''); $('#when').value=S.when; $('#when').disabled=S.sample==='live';
  $('#panel').classList.toggle('pick',S.step<3);
  $('#panel').classList.toggle('stages',S.step===2);
  const top=$('#body').scrollTop;
  // a late forecast or air answer must not wipe what is being typed in the district search
  const typed=focus?'':$('#find')?.value, typing=document.activeElement?.id==='find';
  $('#body').innerHTML=view()+credit(); $('#body').scrollTop=focus?0:top;
  if(typed&&$('#find')){$('#find').value=typed;$('#find').dispatchEvent(new Event('input',{bubbles:true}));}
  if(typing&&!focus) $('#find')?.focus({preventScroll:true});
  paintMap(); fit();
  store.set({d:S.d,u:S.u,s:S.s,lang:i?'en':'bn'});
  if(focus){
    $('#body .q')?.focus({preventScroll:true});
    if(S.step===3) $('#live').textContent=`${t(LV[verdicts(S.d)[activeHz()].level])}. ${t(HN[activeHz()])}. ${t(T.warn)}`;
  }
}

$('#body').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  const d=b.dataset;
  if(d.retry!==undefined) return refresh();
  if(d.say!==undefined){
    const synth=window.speechSynthesis, code=S.lang?'en':'bn';
    const voice=synth?.getVoices().find(v=>v.lang.toLowerCase().startsWith(code));
    if(!voice){$('#say').textContent=t(T.novoice);return;}
    const u=new SpeechSynthesisUtterance([...document.querySelectorAll('.card h2,.flag p,.card .demo-warn,.act,.sec h3,.sec li,.sec p')].map(x=>x.textContent).join('. '));
    u.voice=voice;u.lang=voice.lang;synth.cancel();synth.speak(u);return;
  }
  window.speechSynthesis?.cancel();
  if(d.d) return pickDistrict(d.d);
  if(d.u){S.u=+d.u;S.step=S.s?3:2;}
  else if(d.s){S.s=d.s;S.step=3;}
  else if(d.step){S.step=+d.step;}
  else if(d.day){S.day=+d.day;render();$(`[data-day="${d.day}"]`).focus();return;}
  else if(d.hz){S.hz=d.hz;S.day=null;render();$(`[data-hz="${d.hz}"]`).focus();return;}
  else if(d.reset!==undefined){Object.assign(S,{d:null,u:null,s:null,hz:null,day:null,step:0,sample:'live'});}
  render(true);
});
$('#body').addEventListener('input',e=>{
  if(e.target.id!=='find') return;
  const q=e.target.value.trim();
  document.querySelectorAll('#body [data-d]').forEach(b=>{const p=INFO[b.dataset.d]; b.hidden=!matchDistrict(b.dataset.d,p,q);});
  $('#none').hidden=[...document.querySelectorAll('#body [data-d]')].some(b=>!b.hidden);
  document.querySelectorAll('#body h3').forEach(h=>h.hidden=![...h.nextElementSibling.children].some(b=>!b.hidden));
});
$('#lang').onclick=()=>{S.lang^=1;render();};
$('#handle').onclick=()=>{$('#panel').classList.toggle('full');render();};
$('#keybtn').onclick=()=>$('#legend').classList.toggle('show');
$('#sample').onchange=e=>{S.sample=e.target.value;S.hz=null;S.day=null;render();};
$('#when').onchange=e=>{$('#demo').open=false;S.when=e.target.value;S.hz=null;S.day=null;render();};
window.speechSynthesis?.getVoices();   // Chrome loads voices lazily
addEventListener('resize',()=>{map?.invalidateSize();fit();});
$('#demo').open=false;

let busy=false;
async function refresh(){
  if(busy) return;
  busy=true; failed=false; live=null;
  const held=$('#body').contains(document.activeElement);
  try{
    live=await loadForecast(Object.keys(INFO)); fetched=new Date();
    render();
    const air=loadAir(live,Object.keys(INFO));
    run=await getJSON('https://api.open-meteo.com/data/ncep_gfs013/static/meta.json').then(m=>new Date(m.last_run_initialisation_time*1000)).catch(()=>null);
    render(); await air;
  }catch(e){console.error(e);failed=true;}
  busy=false; render();
  if(held) $('#body .q')?.focus({preventScroll:true});
  $('#live').textContent=failed?t(['পূর্বাভাস আনা যায়নি।','The forecast could not be loaded.']):t(['পূর্বাভাস হালনাগাদ হয়েছে।','Forecast updated.']);
}
(async function start(){
  try{
    INFO=await getJSON('places.json');
  }catch(e){
    console.error(e);
    $('#body').innerHTML='<p class="err" role="alert">পাতার তথ্য আনা যায়নি। আবার চেষ্টা করুন। সরকারি সতর্কবার্তার জন্য বিএমডি অনুসরণ করুন।<br>The page data could not be loaded. Please reload, and follow BMD warnings.</p>';
    return;
  }
  // without the map library or its shapes, the lists still work
  try{GEO=await getJSON('districts.geojson'); makeMap();}catch(e){console.error(e);}
  if(INFO[saved.d]){S.d=saved.d;S.step=1;
    if(ST[saved.s]) S.s=saved.s;
    if(INFO[S.d].up[saved.u]){S.u=saved.u;S.step=S.s?3:2;}}
  render();
  await refresh();
  const check=()=>{if(live&&live.days[0]!==iso(new Date())) refresh();};
  setInterval(check,600000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) check();});
})();
