'use strict';
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem('lq_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){localStorage.setItem('lq_'+k,JSON.stringify(v))}};
const taka=n=>'৳'+Number(n).toLocaleString('en-IN');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(msg){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),3600)}
async function hashPw(pw,salt){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pw));return[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}
const session=()=>store.get('session',null), users=()=>store.get('users',[]);
const cart=()=>store.get('cart',[]), saved=()=>store.get('saved',[]), bookings=()=>store.get('bookings',[]);

/* ---------- Catalogue ---------- */
/* p = report parameters [name, unit, low, high, decimals] */
const TESTS=[
{id:'cbc',name:'Complete Blood Count (CBC)',cat:'Blood',price:400,sample:'Blood',fasting:'No fasting needed',hrs:6,pop:1,desc:'Counts red cells, white cells and platelets — the first test for infection, anaemia and general health screening.',p:[['Hemoglobin','g/dL',12,15.5,1],['WBC Count','×10⁹/L',4,11,1],['Platelet Count','×10⁹/L',150,400,0],['ESR','mm/hr',0,20,0]]},
{id:'esr',name:'ESR (Erythrocyte Sedimentation Rate)',cat:'Blood',price:250,sample:'Blood',fasting:'No fasting needed',hrs:6,desc:'Measures inflammation in the body; supports diagnosis of infection and autoimmune conditions.',p:[['ESR','mm/hr',0,20,0]]},
{id:'bloodgroup',name:'Blood Group & Rh Factor',cat:'Blood',price:300,sample:'Blood',fasting:'No fasting needed',hrs:4,pop:1,desc:'Your ABO blood group and Rh factor, certified for hospital admission, surgery and donation records.',p:[]},
{id:'fbs',name:'Fasting Blood Sugar (FBS)',cat:'Diabetes',price:200,sample:'Blood',fasting:'8–10 hours fasting',hrs:4,pop:1,desc:'Blood glucose after an overnight fast — the standard screen for diabetes and pre-diabetes.',p:[['Fasting Glucose','mmol/L',3.9,5.5,1]]},
{id:'rbs',name:'Random Blood Sugar (RBS)',cat:'Diabetes',price:200,sample:'Blood',fasting:'No fasting needed',hrs:4,desc:'Blood glucose at any time of day, useful for quick checks and symptom review.',p:[['Random Glucose','mmol/L',3.9,7.8,1]]},
{id:'hba1c',name:'HbA1c (Glycated Hemoglobin)',cat:'Diabetes',price:1200,sample:'Blood',fasting:'No fasting needed',hrs:12,pop:1,desc:'Average blood sugar over the last 3 months — the key test for diabetes control.',p:[['HbA1c','%',4,5.6,1],['Estimated Average Glucose','mg/dL',70,117,0]]},
{id:'ogtt',name:'OGTT (Oral Glucose Tolerance Test)',cat:'Diabetes',price:900,sample:'Blood',fasting:'8–10 hours fasting',hrs:12,desc:'Glucose measured fasting and 2 hours after a measured glucose drink; used in pregnancy screening.',p:[['Fasting Glucose','mmol/L',3.9,5.5,1],['2-Hour Glucose','mmol/L',3.9,7.8,1]]},
{id:'lipid',name:'Lipid Profile',cat:'Heart & Lipids',price:1400,sample:'Blood',fasting:'10–12 hours fasting',hrs:12,pop:1,desc:'Cholesterol and triglycerides — total, LDL, HDL and VLDL — for heart-risk assessment.',p:[['Total Cholesterol','mg/dL',125,200,0],['LDL Cholesterol','mg/dL',0,100,0],['HDL Cholesterol','mg/dL',40,60,0],['Triglycerides','mg/dL',0,150,0]]},
{id:'hscrp',name:'hs-CRP (High-Sensitivity C-Reactive Protein)',cat:'Heart & Lipids',price:900,sample:'Blood',fasting:'No fasting needed',hrs:12,desc:'Sensitive inflammation marker that helps estimate cardiovascular risk.',p:[['hs-CRP','mg/L',0,3,1]]},
{id:'creatinine',name:'Serum Creatinine',cat:'Kidney',price:400,sample:'Blood',fasting:'No fasting needed',hrs:6,pop:1,desc:'The main marker of kidney function, reported with eGFR.',p:[['Creatinine','mg/dL',0.6,1.3,2],['eGFR','mL/min/1.73m²',90,120,0]]},
{id:'urea',name:'Blood Urea',cat:'Kidney',price:350,sample:'Blood',fasting:'No fasting needed',hrs:6,desc:'Waste product cleared by the kidneys; raised levels can signal kidney strain or dehydration.',p:[['Blood Urea','mg/dL',15,40,0]]},
{id:'uricacid',name:'Uric Acid',cat:'Kidney',price:450,sample:'Blood',fasting:'No fasting needed',hrs:8,desc:'Checks for gout risk and kidney stone tendency.',p:[['Uric Acid','mg/dL',3.5,7.2,1]]},
{id:'electrolytes',name:'Serum Electrolytes',cat:'Kidney',price:1000,sample:'Blood',fasting:'No fasting needed',hrs:8,desc:'Sodium, potassium and chloride — essential in vomiting, diarrhoea, kidney and heart care.',p:[['Sodium','mmol/L',135,145,0],['Potassium','mmol/L',3.5,5.1,1],['Chloride','mmol/L',98,107,0]]},
{id:'lft',name:'Liver Function Test (LFT)',cat:'Liver',price:1500,sample:'Blood',fasting:'8 hours fasting preferred',hrs:12,pop:1,desc:'Full liver panel: bilirubin, ALT, AST, ALP, albumin and total protein.',p:[['Total Bilirubin','mg/dL',0.2,1.2,2],['ALT (SGPT)','U/L',7,56,0],['AST (SGOT)','U/L',10,40,0],['Albumin','g/dL',3.5,5,1]]},
{id:'alt',name:'ALT / SGPT',cat:'Liver',price:400,sample:'Blood',fasting:'No fasting needed',hrs:8,desc:'Liver enzyme that rises with fatty liver, hepatitis and medicine effects.',p:[['ALT (SGPT)','U/L',7,56,0]]},
{id:'bilirubin',name:'Serum Bilirubin (Total & Direct)',cat:'Liver',price:350,sample:'Blood',fasting:'No fasting needed',hrs:8,desc:'Jaundice assessment — total and direct bilirubin fractions.',p:[['Total Bilirubin','mg/dL',0.2,1.2,2],['Direct Bilirubin','mg/dL',0,0.3,2]]},
{id:'tsh',name:'TSH (Thyroid Stimulating Hormone)',cat:'Thyroid & Hormones',price:700,sample:'Blood',fasting:'Morning collection preferred',hrs:12,pop:1,desc:'First-line thyroid screen for weight change, fatigue, hair fall and palpitations.',p:[['TSH','mIU/L',0.4,4.2,2]]},
{id:'ft4',name:'Free T4 (FT4)',cat:'Thyroid & Hormones',price:900,sample:'Blood',fasting:'No fasting needed',hrs:12,desc:'Active thyroid hormone level, read together with TSH.',p:[['Free T4','ng/dL',0.8,1.8,2]]},
{id:'thyroidprofile',name:'Thyroid Profile (T3, T4, TSH)',cat:'Thyroid & Hormones',price:2200,sample:'Blood',fasting:'Morning collection preferred',hrs:24,desc:'Complete thyroid panel for diagnosis and dose monitoring.',p:[['Total T3','ng/mL',0.8,2,2],['Total T4','µg/dL',5.1,14.1,1],['TSH','mIU/L',0.4,4.2,2]]},
{id:'prolactin',name:'Prolactin',cat:'Thyroid & Hormones',price:1400,sample:'Blood',fasting:'Morning, rested 30 minutes',hrs:24,desc:'Hormone test for irregular periods, infertility and pituitary review.',p:[['Prolactin','ng/mL',4.8,23.3,1]]},
{id:'psa',name:'PSA (Prostate Specific Antigen)',cat:'Thyroid & Hormones',price:1800,sample:'Blood',fasting:'No fasting needed',hrs:24,desc:'Prostate screening marker for men, usually from age 45–50.',p:[['Total PSA','ng/mL',0,4,2]]},
{id:'vitd',name:'Vitamin D (25-OH)',cat:'Vitamins & Iron',price:3500,sample:'Blood',fasting:'No fasting needed',hrs:24,pop:1,desc:'Bone, immunity and muscle health — deficiency is very common in Bangladesh.',p:[['25-OH Vitamin D','ng/mL',30,100,1]]},
{id:'b12',name:'Vitamin B12',cat:'Vitamins & Iron',price:2800,sample:'Blood',fasting:'8 hours fasting preferred',hrs:24,desc:'For anaemia, tingling, memory and vegetarian-diet review.',p:[['Vitamin B12','pg/mL',200,900,0]]},
{id:'ferritin',name:'Serum Ferritin',cat:'Vitamins & Iron',price:1600,sample:'Blood',fasting:'Morning collection preferred',hrs:24,desc:'Iron stores — the clearest test for iron-deficiency anaemia and hair fall.',p:[['Ferritin','ng/mL',15,150,0]]},
{id:'iron',name:'Iron Profile',cat:'Vitamins & Iron',price:1800,sample:'Blood',fasting:'8 hours fasting preferred',hrs:24,desc:'Serum iron, TIBC and transferrin saturation for anaemia work-up.',p:[['Serum Iron','µg/dL',60,170,0],['TIBC','µg/dL',240,450,0],['Transferrin Saturation','%',20,50,0]]},
{id:'dengue',name:'Dengue NS1 Antigen',cat:'Infection',price:1200,sample:'Blood',fasting:'No fasting needed',hrs:6,pop:1,desc:'Early dengue detection in the first days of fever — same-day report.',p:[]},
{id:'widal',name:'Widal Test (Typhoid)',cat:'Infection',price:600,sample:'Blood',fasting:'No fasting needed',hrs:12,desc:'Antibody test supporting typhoid fever diagnosis.',p:[]},
{id:'hbsag',name:'HBsAg (Hepatitis B Surface Antigen)',cat:'Infection',price:800,sample:'Blood',fasting:'No fasting needed',hrs:12,desc:'Hepatitis B screening for health checks, pregnancy and pre-surgery.',p:[]},
{id:'hcv',name:'Anti-HCV (Hepatitis C Antibody)',cat:'Infection',price:1200,sample:'Blood',fasting:'No fasting needed',hrs:24,desc:'Hepatitis C screening antibody test.',p:[]},
{id:'urine',name:'Urine Routine Examination (R/E)',cat:'Urine',price:350,sample:'Urine',fasting:'First morning urine preferred',hrs:6,pop:1,desc:'Physical, chemical and microscopic urine analysis for infection, kidney and diabetes clues.',p:[['Urine pH','',4.6,8,1],['Specific Gravity','',1.005,1.03,3]]},
{id:'urineculture',name:'Urine Culture & Sensitivity',cat:'Urine',price:1000,sample:'Urine',fasting:'Mid-stream clean catch',hrs:72,desc:'Grows the exact bacteria and lists which antibiotics work against it.',p:[]},
{id:'betahcg',name:'Beta-hCG (Pregnancy Test, Blood)',cat:'Women\u2019s Health',price:1000,sample:'Blood',fasting:'No fasting needed',hrs:12,desc:'Quantitative pregnancy hormone level — earlier and more precise than urine kits.',p:[['Beta-hCG','mIU/mL',0,5,1]]}
];
const PACKAGES=[
{id:'pkg-basic',name:'Basic Health Check',price:1999,was:3200,img:'images/hero.jpg',for:'Adults 18+ · annual screen',fasting:'10–12 hours fasting',hrs:12,tests:['cbc','fbs','lipid','creatinine','alt','urine'],desc:'The essential annual screen: blood count, sugar, cholesterol, kidney, liver and urine in one visit.'},
{id:'pkg-diabetes',name:'Diabetes Care Panel',price:2499,was:3900,img:'images/bp.jpg',for:'Diabetes & pre-diabetes',fasting:'8–10 hours fasting',hrs:12,tests:['fbs','hba1c','lipid','creatinine','urine'],desc:'Everything your doctor asks for at a diabetes review — sugar control, lipids, kidney and urine.'},
{id:'pkg-heart',name:'Heart Guard Panel',price:3999,was:6100,img:'images/stethoscope.jpg',for:'Age 35+ · family history',fasting:'10–12 hours fasting',hrs:24,tests:['lipid','hscrp','hba1c','creatinine','electrolytes','cbc'],desc:'Cardiovascular risk panel combining lipids, inflammation, sugar and kidney markers.'},
{id:'pkg-women',name:'Women\u2019s Wellness Panel',price:4499,was:7300,img:'images/doctor.jpg',for:'Women 20–50',fasting:'8 hours fasting preferred',hrs:24,tests:['cbc','tsh','ferritin','vitd','fbs','urine'],desc:'Thyroid, iron stores, vitamin D, blood count and sugar — the tests women most often need together.'},
{id:'pkg-senior',name:'Senior Complete Panel',price:5999,was:9400,img:'images/consult.jpg',for:'Age 55+',fasting:'10–12 hours fasting',hrs:24,tests:['cbc','fbs','hba1c','lipid','lft','creatinine','electrolytes','tsh','urine'],desc:'A thorough panel for parents: diabetes, heart, liver, kidney, thyroid and urine, with home collection included.'},
{id:'pkg-full',name:'Full Body Advance Panel',price:7999,was:12800,img:'images/analyser.jpg',for:'Complete yearly review',fasting:'10–12 hours fasting',hrs:24,tests:['cbc','hba1c','lipid','lft','creatinine','uricacid','thyroidprofile','vitd','b12','urine'],desc:'Our most complete check — 60+ parameters across blood, sugar, heart, liver, kidney, thyroid and vitamins.'}
];
const CENTRES=[
{id:'dhanmondi',name:'LabQuick Dhanmondi — Main Laboratory',city:'Dhaka',address:'House 42, Road 7, Dhanmondi, Dhaka 1205',hours:'6:30am–10:00pm, every day',phone:'09612-345678',home:1,areas:'Dhanmondi, Mohammadpur, Lalmatia, Hazaribagh',note:'Full analyser lab, ECG & ultrasound desk'},
{id:'uttara',name:'LabQuick Uttara',city:'Dhaka',address:'House 8, Road 13, Sector 6, Uttara, Dhaka 1230',hours:'7:00am–10:00pm, every day',phone:'09612-345679',home:1,areas:'Uttara, Airport, Tongi, Bashundhara R/A',note:'Home collection from 6:00am'},
{id:'mirpur',name:'LabQuick Mirpur',city:'Dhaka',address:'Plot 3, Road 2, Mirpur 10, Dhaka 1216',hours:'7:00am–10:00pm, every day',phone:'09612-345680',home:1,areas:'Mirpur, Pallabi, Kafrul, Cantonment',note:'Walk-ins welcome, token in 5 minutes'},
{id:'banani',name:'LabQuick Banani',city:'Dhaka',address:'House 71, Road 11, Banani, Dhaka 1213',hours:'7:00am–9:30pm, every day',phone:'09612-345681',home:1,areas:'Banani, Gulshan, Baridhara, Mohakhali',note:'Corporate health-check desk'},
{id:'khulshi',name:'LabQuick Khulshi, Chattogram',city:'Chattogram',address:'Road 3, Khulshi, Chattogram 4225',hours:'7:00am–10:00pm, every day',phone:'09612-345682',home:1,areas:'Khulshi, Nasirabad, GEC, Agrabad',note:'Regional processing laboratory'},
{id:'khulna',name:'LabQuick Khulna',city:'Khulna',address:'KDA Avenue, Khulna 9100',hours:'7:00am–9:30pm, every day',phone:'09612-345683',home:1,areas:'Sonadanga, Khalishpur, Daulatpur',note:'Same-day reports for routine tests'},
{id:'rajshahi',name:'LabQuick Rajshahi',city:'Rajshahi',address:'Greater Road, Laxmipur, Rajshahi 6000',hours:'7:00am–9:30pm, every day',phone:'09612-345684',home:1,areas:'Laxmipur, Shaheb Bazar, Vodra',note:'Home collection across the city'},
{id:'sylhet',name:'LabQuick Sylhet',city:'Sylhet',address:'Zindabazar, Sylhet 3100',hours:'7:00am–9:30pm, every day',phone:'09612-345685',home:1,areas:'Zindabazar, Upashahar, Amberkhana',note:'NRB family report sharing support'},
{id:'barishal',name:'LabQuick Barishal',city:'Barishal',address:'Sadar Road, Barishal 8200',hours:'7:00am–9:00pm, every day',phone:'09612-345686',home:0,areas:'Centre visit only',note:'Reports by SMS and online portal'},
{id:'cumilla',name:'LabQuick Cumilla',city:'Cumilla',address:'Kandirpar, Cumilla 3500',hours:'7:00am–9:00pm, every day',phone:'09612-345687',home:1,areas:'Kandirpar, Race Course, Kotbari',note:'Home collection 7:00am–7:00pm'}
];
const GUIDES=[
{id:'fasting',title:'Fasting before a blood test: the simple rules',cat:'Preparation',img:'images/hero.jpg',mins:3,body:['Fasting means no food and no drinks except plain water for the hours stated on your test — usually 8–12 hours for sugar and lipid tests.','Take your regular medicines unless your doctor told you otherwise, and tell the phlebotomist what you took.','A morning slot is easiest: eat dinner by 9pm, sleep, and give blood before breakfast. Tea with milk, juice and chewing gum all break a fast.']},
{id:'home',title:'Home sample collection: what happens at your door',cat:'Home collection',img:'images/vial.jpg',mins:3,body:['Our phlebotomist arrives in the slot you chose, shows a LabQuick ID card, and confirms your booking reference and test list before starting.','A fresh, sealed needle and vacuum tubes are opened in front of you. Each tube is labelled with your name and reference at your side.','You receive an SMS when the sample reaches the laboratory and another when your report is ready.']},
{id:'report',title:'Reading your report: flags, ranges and what to do next',cat:'Reports',img:'images/reports.jpg',mins:4,body:['Every result is printed beside its reference range. An H or L flag means the value sits outside that range — it is a prompt to talk to a doctor, not a diagnosis by itself.','Ranges vary by age, sex and method, which is why the same test from two laboratories can print slightly different ranges.','Bring previous reports to your doctor visit; trends over time usually matter more than a single value.']},
{id:'diabetes',title:'FBS, RBS and HbA1c: which sugar test do you need?',cat:'Diabetes',img:'images/bp.jpg',mins:4,body:['Fasting blood sugar is a snapshot after an overnight fast and is the standard screening test.','Random blood sugar can be taken any time and is useful when symptoms need a quick check.','HbA1c shows your average sugar over roughly three months and is how diabetes control is judged. Most reviews ask for HbA1c plus a fasting sample.']},
{id:'thyroid',title:'Thyroid tests without the confusion',cat:'Thyroid',img:'images/research.jpg',mins:3,body:['TSH is the first test. If it is abnormal, Free T4 (and sometimes T3) shows how much hormone the thyroid is actually producing.','Give blood in the morning and, if you take thyroid medicine, ask your doctor whether to take the dose before or after collection.','Biotin supplements can distort thyroid results — mention them when you book.']},
{id:'urine',title:'Urine tests: clean catch, done right',cat:'Preparation',img:'images/bench.jpg',mins:3,body:['Wash hands, then collect the middle part of the stream in the sterile container — not the first or last part.','First morning urine is best for routine examination. For culture, a clean catch matters even more, because skin bacteria can spoil the result.','Deliver the container within two hours, or keep it refrigerated and tell the centre.']},
{id:'dengue',title:'Fever in dengue season: NS1, CBC and timing',cat:'Infection',img:'images/microscope.jpg',mins:4,body:['Dengue NS1 antigen is most useful in the first days of fever. Later, antibody tests take over.','A CBC tracks platelet count and hematocrit, which doctors watch closely during dengue.','Seek hospital care urgently for severe abdominal pain, vomiting, bleeding, or extreme weakness — do not wait for a report.']},
{id:'children',title:'Blood tests for children: a calmer visit',cat:'Family',img:'images/clinic.jpg',mins:3,body:['Tell your child honestly, in simple words, that there will be a quick pinch. Surprises make the next visit harder.','A numbing cream applied 45 minutes before helps; ask our team when booking.','Bring a favourite toy, keep the child seated on your lap, and plan a small treat afterwards.']}
];
const REVIEWS=[
{name:'Nasrin Sultana',area:'Dhanmondi, Dhaka',stars:5,text:'Booked my father\u2019s senior panel at 9pm, phlebotomist arrived at 7:10 next morning. Report was on my phone before lunch, with every value explained.'},
{name:'Ariful Islam',area:'Uttara, Dhaka',stars:5,text:'HbA1c and lipid profile prices were exactly as shown, no extra charges at the door. The fasting reminder SMS the night before was a nice touch.'},
{name:'Dr. Sharmin Rahman',area:'Khulshi, Chattogram',stars:5,text:'I send patients here because reports arrive on time and reference ranges are printed properly. Critical values are phoned through, which matters.'},
{name:'Tanvir Ahmed',area:'Mirpur, Dhaka',stars:4,text:'Dengue NS1 during my fever came back in five hours. Home collection saved me a trip when I could barely stand.'},
{name:'Fatema Begum',area:'Sylhet',stars:5,text:'My son abroad booked and paid for my thyroid tests; I only had to open the door. He saw the report online the same evening.'},
{name:'Rezaul Karim',area:'Khulna',stars:5,text:'Clean centre, token in minutes, and the urine culture report listed exactly which antibiotics would work. Very professional.'}
];
const PROMOS={'LAB10':10,'FIRST15':15,'FAMILY20':20};
const SLOTS=['6:30 AM','7:00 AM','7:30 AM','8:00 AM','8:30 AM','9:00 AM','10:00 AM','11:00 AM','12:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM','6:00 PM','7:00 PM','8:00 PM'];
const testById=id=>TESTS.find(t=>t.id===id), pkgById=id=>PACKAGES.find(p=>p.id===id);
function itemInfo(key){if(key.startsWith('pkg:')){const p=pkgById(key.slice(4));return p?{key,name:p.name,price:p.price,hrs:p.hrs,fasting:p.fasting}:null}const t=testById(key);return t?{key,name:t.name,price:t.price,hrs:t.hrs,fasting:t.fasting}:null}

/* ---------- Chrome ---------- */
function renderChrome(){
  const page=document.body.dataset.page||'';
  const links=[['tests.html','Tests'],['packages.html','Health packages'],['book.html','Book a test'],['reports.html','Reports'],['centres.html','Centres'],['guides.html','Guides'],['about.html','About'],['faq.html','FAQ'],['contact.html','Contact']];
  const s=session();
  const h=$('#siteHeader'); if(h)h.innerHTML=`
  <div class="topbar"><div class="wrap"><span>Home sample collection in Dhaka, Chattogram, Khulna, Rajshahi, Sylhet &amp; Cumilla — from 6:30am</span><span>Helpline: <a href="tel:+8809612345678">09612-345678</a> · 6:30am–10pm daily</span></div></div>
  <header class="site"><div class="wrap nav"><a class="logo" href="index.html"><span class="logo-mark">⚗</span>Lab<em>Quick</em></a>
  <button class="icon-btn burger" id="burger" aria-label="Open menu">☰ Menu</button>
  <nav id="mainNav">${links.map(l=>`<a href="${l[0]}" class="${page===l[0].replace('.html','')?'active':''}">${l[1]}</a>`).join('')}</nav>
  <a class="icon-btn cart-link" href="book.html" style="text-decoration:none">🧪 Selected <span class="cart-count" id="cartCount">${cart().length}</span></a>
  <button class="icon-btn" id="themeBtn">${document.documentElement.dataset.theme==='dark'?'☀ Light':'☾ Dark'}</button>
  ${s?`<a class="btn small" href="dashboard.html">${esc(s.name.split(' ')[0])} · Dashboard</a>`:`<a class="icon-btn" href="login.html" style="text-decoration:none">Log in</a><a class="btn small" href="signup.html">Sign up</a>`}
  </div></header>`;
  const f=$('#siteFooter'); if(f)f.innerHTML=`<footer class="site"><div class="wrap"><div class="cols">
  <div><a class="logo" href="index.html" style="color:#fff"><span class="logo-mark">⚗</span>Lab<em>Quick</em></a>
  <p>Accurate diagnostic testing with home sample collection across Bangladesh. Reports online, by SMS and in print — with reference ranges on every value.</p>
  <p class="mono">Helpline 09612-345678<br>care@labquick.com.bd</p></div>
  <div><h4>Tests &amp; packages</h4><p><a href="tests.html">All tests &amp; prices</a><br><a href="packages.html">Health packages</a><br><a href="book.html">Book home collection</a><br><a href="reports.html">Download a report</a></p></div>
  <div><h4>LabQuick</h4><p><a href="about.html">About us</a><br><a href="centres.html">Our centres</a><br><a href="guides.html">Preparation guides</a><br><a href="faq.html">FAQ</a><br><a href="contact.html">Contact</a></p></div>
  <div><h4>Your account</h4><p><a href="signup.html">Create account</a><br><a href="login.html">Log in</a><br><a href="dashboard.html">Dashboard</a><br><a href="forgot.html">Reset password</a></p></div>
  </div><div class="foot-note">© ${new Date().getFullYear()} LabQuick Diagnostics Ltd. · House 42, Road 7, Dhanmondi, Dhaka 1205 · Trade licence TRAD/DNCC/012345/2024. If you have chest pain, severe bleeding or trouble breathing, call 999 or go to the nearest hospital — do not wait for a test report.</div></div></footer>`;
  const burger=$('#burger'); if(burger)burger.onclick=()=>$('#mainNav').classList.toggle('open');
  const tb=$('#themeBtn'); if(tb)tb.onclick=()=>{const d=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=d;store.set('theme',d);tb.textContent=d==='dark'?'☀ Light':'☾ Dark'};
}
function refreshCartBadge(){const el=$('#cartCount');if(el)el.textContent=cart().length}
function toggleCart(key,btn){
  let c=cart(); const i=c.indexOf(key);
  if(i>=0){c.splice(i,1);toast('Removed from your selection')}else{c.push(key);toast('Added — book when you are ready, or keep browsing')}
  store.set('cart',c);refreshCartBadge();
  $$(`[data-add="${key}"]`).forEach(b=>{b.textContent=c.includes(key)?'✓ Selected — tap to remove':'Add to booking';b.classList.toggle('ghost',c.includes(key))});
  if(window.onCartChange)window.onCartChange();
}
function toggleSaved(id,btn){let s=saved();const i=s.indexOf(id);if(i>=0){s.splice(i,1);toast('Removed from saved tests')}else{s.push(id);toast('Saved to your list')}store.set('saved',s);$$(`[data-save="${id}"]`).forEach(b=>{b.classList.toggle('on',s.includes(id));b.textContent=s.includes(id)?'♥':'♡'});if(window.onSavedChange)window.onSavedChange()}
document.addEventListener('click',e=>{
  const add=e.target.closest('[data-add]'); if(add){toggleCart(add.dataset.add,add);return}
  const sv=e.target.closest('[data-save]'); if(sv){toggleSaved(sv.dataset.save,sv);return}
  const det=e.target.closest('[data-details]'); if(det){showTestModal(det.dataset.details);return}
});
function testCard(t){
  const inCart=cart().includes(t.id), isSaved=saved().includes(t.id);
  return `<article class="card"><div class="flex between"><span class="tag">${esc(t.cat)}</span><button class="heart ${isSaved?'on':''}" data-save="${t.id}" aria-label="Save ${esc(t.name)}">${isSaved?'♥':'♡'}</button></div>
  <h3>${esc(t.name)}</h3><p class="muted">${esc(t.desc)}</p>
  <div class="meta"><span>Sample <b>${esc(t.sample)}</b></span><span>Report in <b>${t.hrs} hrs</b></span><span><b>${esc(t.fasting)}</b></span></div>
  <div class="flex between mt"><span class="price">${taka(t.price)}</span><span class="flex"><button class="btn ghost small" data-details="${t.id}">Details</button><button class="btn small ${inCart?'ghost':''}" data-add="${t.id}">${inCart?'✓ Selected — tap to remove':'Add to booking'}</button></span></div></article>`;
}
function pkgCard(p){
  const key='pkg:'+p.id, inCart=cart().includes(key);
  const names=p.tests.map(id=>testById(id)?.name).filter(Boolean);
  return `<article class="card"><img class="thumb" src="${p.img}" alt="${esc(p.name)} at LabQuick"><span class="tag">${esc(p.for)}</span>
  <h3>${esc(p.name)}</h3><p class="muted">${esc(p.desc)}</p>
  <p class="small"><b>Includes ${names.length} tests:</b> ${names.map(esc).join(' · ')}</p>
  <div class="meta"><span>Report in <b>${p.hrs} hrs</b></span><span><b>${esc(p.fasting)}</b></span><span>Home collection <b>available</b></span></div>
  <div class="flex between mt"><span><span class="price">${taka(p.price)}</span> <span class="was">${taka(p.was)}</span></span>
  <button class="btn small ${inCart?'ghost':''}" data-add="${key}">${inCart?'✓ Selected — tap to remove':'Add package'}</button></div></article>`;
}
function showTestModal(id){
  const t=testById(id); if(!t)return;
  let m=$('#modalBg'); if(!m){m=document.createElement('div');m.id='modalBg';m.className='modal-bg';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open')})}
  const inCart=cart().includes(t.id);
  m.innerHTML=`<div class="modal" role="dialog" aria-label="${esc(t.name)}"><div class="flex between"><span class="tag">${esc(t.cat)}</span><button class="icon-btn" onclick="document.querySelector('#modalBg').classList.remove('open')">✕ Close</button></div>
  <h2>${esc(t.name)}</h2><p>${esc(t.desc)}</p>
  <div class="kv"><div>Price<b>${taka(t.price)}</b></div><div>Sample type<b>${esc(t.sample)}</b></div><div>Preparation<b>${esc(t.fasting)}</b></div><div>Report ready in<b>${t.hrs} hours</b></div></div>
  ${t.p.length?`<h3>What your report will show</h3><table><tr><th>Parameter</th><th>Unit</th><th>Reference range</th></tr>${t.p.map(x=>`<tr><td>${esc(x[0])}</td><td class="mono">${esc(x[1])}</td><td class="mono">${x[2]} – ${x[3]}</td></tr>`).join('')}</table>`:`<p class="muted">Your report will state the result clearly with the method used and the laboratory reference note.</p>`}
  <p class="small muted">Home collection fee is ৳100, free when your test total is ৳1,500 or more. Visiting a centre is always free of collection charges.</p>
  <div class="flex mt"><button class="btn ${inCart?'ghost':''}" data-add="${t.id}">${inCart?'✓ Selected — tap to remove':'Add to booking'}</button><a class="btn ghost" href="book.html">Go to booking</a></div></div>`;
  m.classList.add('open');
}
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);

/* ---------- Catalogue pages ---------- */
function initHome(){
  const pop=$('#popularTests'); if(pop)pop.innerHTML=TESTS.filter(t=>t.pop).slice(0,6).map(testCard).join('');
  const pk=$('#homePackages'); if(pk)pk.innerHTML=PACKAGES.slice(0,3).map(pkgCard).join('');
  const rv=$('#homeReviews'); if(rv)rv.innerHTML=REVIEWS.map(r=>`<article class="card"><p style="color:var(--amber);font-size:1.1rem;margin:0">${stars(r.stars)}</p><p>“${esc(r.text)}”</p><p class="small muted"><b>${esc(r.name)}</b> · ${esc(r.area)}</p></article>`).join('');
  const gd=$('#homeGuides'); if(gd)gd.innerHTML=GUIDES.slice(0,3).map(g=>`<article class="card"><img class="thumb" src="${g.img}" alt="${esc(g.title)}"><span class="tag">${esc(g.cat)} · ${g.mins} min read</span><h3>${esc(g.title)}</h3><p class="muted">${esc(g.body[0])}</p><a href="guides.html#${g.id}">Read the guide →</a></article>`).join('');
  const ff=$('#finderForm'); if(ff)ff.onsubmit=e=>{e.preventDefault();const q=$('#finderInput').value.trim();location.href='tests.html'+(q?'?q='+encodeURIComponent(q):'')};
  const rf=$('#quickReportForm'); if(rf)rf.onsubmit=e=>{e.preventDefault();location.href=`reports.html?ref=${encodeURIComponent($('#qrRef').value.trim())}&phone=${encodeURIComponent($('#qrPhone').value.trim())}`};
}
function initTests(){
  const grid=$('#testGrid'); if(!grid)return;
  const cats=['All',...new Set(TESTS.map(t=>t.cat))];
  $('#catChips').innerHTML=cats.map((c,i)=>`<button class="chip ${i===0?'on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  const params=new URLSearchParams(location.search);
  if(params.get('q'))$('#testSearch').value=params.get('q');
  let cat='All';
  function draw(){
    const q=$('#testSearch').value.trim().toLowerCase(), sample=$('#sampleFilter').value, sort=$('#testSort').value, max=Number($('#priceRange').value);
    $('#priceLabel').textContent='Up to '+taka(max);
    let list=TESTS.filter(t=>(cat==='All'||t.cat===cat)&&(sample==='All'||t.sample===sample)&&t.price<=max&&(!q||(t.name+' '+t.cat+' '+t.desc).toLowerCase().includes(q)));
    if(sort==='price-asc')list.sort((a,b)=>a.price-b.price); else if(sort==='price-desc')list.sort((a,b)=>b.price-a.price);
    else if(sort==='fast')list.sort((a,b)=>a.hrs-b.hrs); else if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
    else list.sort((a,b)=>(b.pop||0)-(a.pop||0));
    $('#testCount').textContent=list.length+' of '+TESTS.length+' tests';
    grid.innerHTML=list.length?list.map(testCard).join(''):`<div class="card empty" style="grid-column:1/-1"><h3>No test matches that search</h3><p>Try a shorter word — for example “sugar”, “thyroid” or “vitamin” — or clear the filters.</p><button class="btn" id="clearFilters">Clear all filters</button></div>`;
    const cf=$('#clearFilters'); if(cf)cf.onclick=()=>{$('#testSearch').value='';$('#sampleFilter').value='All';$('#priceRange').value=4000;cat='All';$$('#catChips .chip').forEach((c,i)=>c.classList.toggle('on',i===0));draw()};
  }
  $$('#catChips .chip').forEach(c=>c.onclick=()=>{cat=c.dataset.cat;$$('#catChips .chip').forEach(x=>x.classList.toggle('on',x===c));draw()});
  ['testSearch','sampleFilter','testSort','priceRange'].forEach(id=>$('#'+id).addEventListener('input',draw));
  draw();
}
function initPackages(){const g=$('#packageGrid');if(g)g.innerHTML=PACKAGES.map(pkgCard).join('')}
function initCentres(){
  const g=$('#centreGrid'); if(!g)return;
  function draw(){
    const q=$('#centreSearch').value.trim().toLowerCase(), homeOnly=$('#homeOnly').checked;
    const list=CENTRES.filter(c=>(!homeOnly||c.home)&&(!q||(c.name+' '+c.city+' '+c.address+' '+c.areas).toLowerCase().includes(q)));
    $('#centreCount').textContent=list.length+' centres';
    g.innerHTML=list.length?list.map(c=>`<article class="card"><span class="tag">${esc(c.city)}${c.home?' · home collection':''}</span><h3>${esc(c.name)}</h3>
    <p class="muted">${esc(c.address)}</p><div class="meta"><span>Open <b>${esc(c.hours)}</b></span><span>Phone <b>${esc(c.phone)}</b></span></div>
    <p class="small"><b>Home collection areas:</b> ${esc(c.areas)}<br><span class="muted">${esc(c.note)}</span></p>
    <div class="flex mt"><a class="btn small" href="book.html?centre=${c.id}">Book at this centre</a><a class="btn ghost small" href="tel:+880${c.phone.replace(/[^0-9]/g,'').slice(1)}">Call centre</a></div></article>`).join('')
    :`<div class="card empty" style="grid-column:1/-1"><h3>No centre matches</h3><p>Try a city name like Dhaka or Sylhet.</p></div>`;
  }
  $('#centreSearch').addEventListener('input',draw);$('#homeOnly').addEventListener('change',draw);draw();
}
function initGuides(){
  const g=$('#guideGrid'); if(!g)return;
  function draw(){
    const q=$('#guideSearch').value.trim().toLowerCase();
    const list=GUIDES.filter(x=>!q||(x.title+' '+x.cat+' '+x.body.join(' ')).toLowerCase().includes(q));
    g.innerHTML=list.length?list.map(x=>`<article class="card" id="${x.id}"><img class="thumb" src="${x.img}" alt="${esc(x.title)}"><span class="tag">${esc(x.cat)} · ${x.mins} min read</span><h3>${esc(x.title)}</h3>${x.body.map(p=>`<p class="muted">${esc(p)}</p>`).join('')}<a href="tests.html">Browse related tests →</a></article>`).join('')
    :`<div class="card empty" style="grid-column:1/-1"><h3>No guide matches</h3><p>Try “fasting”, “thyroid” or “dengue”.</p></div>`;
  }
  $('#guideSearch').addEventListener('input',draw);draw();
  if(location.hash){const el=$(location.hash);if(el)setTimeout(()=>el.scrollIntoView({behavior:'smooth'}),150)}
}
function initFaq(){
  const list=$$('.faq-item'); if(!list.length)return;
  list.forEach(item=>{item.querySelector('.faq-q').onclick=()=>item.classList.toggle('open')});
  const s=$('#faqSearch'); if(s)s.addEventListener('input',()=>{const q=s.value.trim().toLowerCase();let shown=0;list.forEach(i=>{const hit=!q||i.textContent.toLowerCase().includes(q);i.style.display=hit?'':'none';if(hit)shown++});$('#faqCount').textContent=shown+' questions'});
}
function initContact(){
  const f=$('#contactForm'); if(!f)return;
  f.onsubmit=e=>{e.preventDefault();
    const name=$('#cName').value.trim(),phone=$('#cPhone').value.trim(),msg=$('#cMsg').value.trim();
    if(name.length<2)return toast('Please write your name');
    if(!/^01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g,'')))return toast('Please write a valid Bangladeshi mobile number, like 01712345678');
    if(msg.length<10)return toast('Please write a little more so we can help properly');
    const msgs=store.get('messages',[]);const ref='MSG-'+Math.random().toString(36).slice(2,8).toUpperCase();
    msgs.push({ref,name,phone,topic:$('#cTopic').value,msg,at:new Date().toISOString()});store.set('messages',msgs);
    f.reset();$('#contactDone').innerHTML=`<div class="card" style="border-color:var(--teal)"><h3>✓ Message received — reference <span class="mono">${ref}</span></h3><p class="muted">Our care team replies within one working day, usually much sooner between 6:30am and 10pm. For anything urgent, call <a href="tel:+8809612345678">09612-345678</a>.</p></div>`;
    toast('Message sent. Reference '+ref);
  };
}

/* ---------- Booking ---------- */
function initBook(){
  const root=$('#bookRoot'); if(!root)return;
  let step=1, mode='home', slot='', promoPct=0, promoCode='';
  const today=new Date(); const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const dateEl=$('#bkDate'); dateEl.min=iso(today); const maxD=new Date(today);maxD.setDate(maxD.getDate()+14);dateEl.max=iso(maxD);dateEl.value=iso(today);
  const params=new URLSearchParams(location.search);
  $('#bkCentre').innerHTML=CENTRES.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  if(params.get('centre')&&CENTRES.some(c=>c.id===params.get('centre'))){$('#bkCentre').value=params.get('centre');mode='lab'}
  const s=session(); if(s){$('#bkName').value=s.name;$('#bkPhone').value=s.phone||'';$('#bkEmail').value=s.email}
  function totals(){
    const items=cart().map(itemInfo).filter(Boolean);
    const subtotal=items.reduce((a,i)=>a+i.price,0);
    const discount=Math.round(subtotal*promoPct/100);
    const fee=mode==='home'?(subtotal-discount>=1500||subtotal===0?0:100):0;
    return{items,subtotal,discount,fee,total:subtotal-discount+fee};
  }
  function drawSlots(){
    const taken=new Set(bookings().filter(b=>b.date===dateEl.value&&b.status!=='Cancelled').map(b=>b.slot));
    const nowH=new Date().getHours();
    $('#slotGrid').innerHTML=SLOTS.map(sl=>{
      const isToday=dateEl.value===iso(new Date());
      const hour=parseInt(sl)+(sl.includes('PM')&&parseInt(sl)!==12?12:0);
      const past=isToday&&hour<=nowH;
      const full=taken.has(sl)&&bookings().filter(b=>b.date===dateEl.value&&b.slot===sl&&b.status!=='Cancelled').length>=3;
      return `<button type="button" class="slot ${slot===sl?'on':''}" data-slot="${sl}" ${past||full?'disabled':''}>${sl}${full?' · full':''}</button>`;
    }).join('');
    $$('#slotGrid .slot').forEach(b=>b.onclick=()=>{slot=b.dataset.slot;drawSlots();drawSummary()});
  }
  function drawCart(){
    const{items}=totals();
    $('#cartList').innerHTML=items.length?items.map(i=>`<div class="flex between" style="padding:11px 0;border-bottom:1px solid var(--line)"><span><b>${esc(i.name)}</b><br><span class="small muted">${esc(i.fasting)} · report in ${i.hrs} hrs</span></span><span class="flex"><span class="price" style="font-size:1.05rem">${taka(i.price)}</span><button class="icon-btn" data-add="${i.key}" aria-label="Remove ${esc(i.name)}">✕</button></span></div>`).join('')
    :`<div class="empty"><p style="font-size:2rem;margin:0">🧪</p><h3>No tests selected yet</h3><p>Add tests or a health package and they will appear here with a running total.</p><a class="btn" href="tests.html">Browse tests &amp; prices</a> <a class="btn ghost" href="packages.html">Health packages</a></div>`;
    const addSel=$('#quickAdd');
    addSel.innerHTML='<option value="">Add another test…</option>'+TESTS.filter(t=>!cart().includes(t.id)).map(t=>`<option value="${t.id}">${esc(t.name)} — ${taka(t.price)}</option>`).join('');
    drawSummary();
  }
  function drawSummary(){
    const t=totals();
    $('#summaryBox').innerHTML=`<h3>Booking summary</h3>
    <table><tr><td>Tests &amp; packages (${t.items.length})</td><td class="mono" style="text-align:right">${taka(t.subtotal)}</td></tr>
    ${t.discount?`<tr><td>Promo ${esc(promoCode)} (−${promoPct}%)</td><td class="mono" style="text-align:right">−${taka(t.discount)}</td></tr>`:''}
    <tr><td>${mode==='home'?'Home collection':'Centre visit'}</td><td class="mono" style="text-align:right">${t.fee?taka(t.fee):'Free'}</td></tr>
    <tr><td><b>Total to pay</b></td><td class="mono" style="text-align:right"><b>${taka(t.total)}</b></td></tr></table>
    <p class="small muted">${mode==='home'?'Home collection is ৳100, free at ৳1,500+. Pay by bKash, Nagad, card or cash to the phlebotomist.':'No collection fee at a centre. Pay at the desk by bKash, Nagad, card or cash.'}</p>
    ${slot?`<p class="small">Slot: <b class="mono">${esc(dateEl.value)} · ${esc(slot)}</b></p>`:''}`;
  }
  function setMode(m){mode=m;$$('.radio-card').forEach(c=>c.classList.toggle('on',c.dataset.mode===m));$('#addressField').style.display=m==='home'?'':'none';$('#centreField').style.display=m==='lab'?'':'none';drawSummary()}
  $$('.radio-card').forEach(c=>c.onclick=()=>setMode(c.dataset.mode));
  $('#quickAdd').onchange=e=>{if(e.target.value)toggleCart(e.target.value)};
  $('#promoBtn').onclick=()=>{
    const code=$('#promoInput').value.trim().toUpperCase();
    if(PROMOS[code]){promoCode=code;promoPct=PROMOS[code];toast(`Promo applied: ${promoPct}% off your tests`)}
    else{promoCode='';promoPct=0;toast('That promo code is not active. Try LAB10 for 10% off.')}
    drawSummary();
  };
  dateEl.onchange=()=>{slot='';drawSlots();drawSummary()};
  function goto(n){step=n;[1,2,3].forEach(i=>{$('#step'+i).style.display=i===n?'':'none'});$$('#bookProgress span').forEach((el,i)=>el.classList.toggle('on',i<n));window.scrollTo({top:0,behavior:'smooth'})}
  $('#toStep2').onclick=()=>{if(!cart().length)return toast('Select at least one test or package first');goto(2)};
  $('#backStep1').onclick=()=>goto(1); $('#backStep2').onclick=()=>goto(2);
  $('#toStep3').onclick=()=>{
    const name=$('#bkName').value.trim(),phone=$('#bkPhone').value.replace(/[\s-]/g,''),age=Number($('#bkAge').value);
    if(name.length<2)return toast('Please write the patient\u2019s full name');
    if(!/^01[3-9]\d{8}$/.test(phone))return toast('Please write a valid mobile number, like 01712345678 — your report SMS goes there');
    if(!age||age<1||age>120)return toast('Please write the patient\u2019s age');
    if(mode==='home'&&$('#bkAddress').value.trim().length<10)return toast('Please write the full home address for collection');
    if(!dateEl.value)return toast('Please choose a date');
    if(!slot)return toast('Please choose a time slot');
    const t=totals();const centre=CENTRES.find(c=>c.id===$('#bkCentre').value);
    $('#reviewBox').innerHTML=`<div class="kv"><div>Patient<b>${esc(name)}, ${age} yrs</b></div><div>Mobile<b>${esc(phone)}</b></div>
    <div>${mode==='home'?'Home collection':'Centre visit'}<b>${mode==='home'?esc($('#bkAddress').value.trim()):esc(centre.name)}</b></div>
    <div>Date &amp; slot<b>${esc(dateEl.value)} · ${esc(slot)}</b></div><div>Payment<b>${esc($('#bkPayment').value)}</b></div><div>Total<b>${taka(t.total)}</b></div></div>
    <table><tr><th>Test / package</th><th>Preparation</th><th style="text-align:right">Price</th></tr>
    ${t.items.map(i=>`<tr><td>${esc(i.name)}</td><td>${esc(i.fasting)}</td><td class="mono" style="text-align:right">${taka(i.price)}</td></tr>`).join('')}
    ${t.discount?`<tr><td>Promo ${esc(promoCode)}</td><td></td><td class="mono" style="text-align:right">−${taka(t.discount)}</td></tr>`:''}
    <tr><td>${mode==='home'?'Home collection':'Centre visit'}</td><td></td><td class="mono" style="text-align:right">${t.fee?taka(t.fee):'Free'}</td></tr></table>`;
    goto(3);
  };
  $('#confirmBtn').onclick=()=>{
    const t=totals(); if(!t.items.length)return toast('Your selection is empty');
    const ref='LQ-'+new Date().getFullYear()+'-'+Math.random().toString(36).slice(2,7).toUpperCase();
    const centre=CENTRES.find(c=>c.id===$('#bkCentre').value);
    const booking={ref,name:$('#bkName').value.trim(),phone:$('#bkPhone').value.replace(/[\s-]/g,''),email:$('#bkEmail').value.trim(),age:Number($('#bkAge').value),gender:$('#bkGender').value,mode,centre:mode==='lab'?centre.name:'',address:mode==='home'?$('#bkAddress').value.trim():'',date:dateEl.value,slot,items:t.items.map(i=>({key:i.key,name:i.name,price:i.price})),subtotal:t.subtotal,discount:t.discount,fee:t.fee,total:t.total,promo:promoCode,payment:$('#bkPayment').value,notes:$('#bkNotes').value.trim(),status:'Confirmed',owner:session()?.email||'',created:new Date().toISOString()};
    const all=bookings();all.unshift(booking);store.set('bookings',all);
    store.set('cart',[]);refreshCartBadge();
    $('#step3').innerHTML=`<div class="card" style="text-align:center;border-color:var(--teal)"><p style="font-size:2.6rem;margin:0">✓</p>
    <h2>Booking confirmed</h2><p>Your booking reference is</p><p class="mono" style="font-size:1.7rem;font-weight:900;color:var(--cobalt)">${ref}</p>
    <p class="muted">${esc(booking.name)} · ${esc(booking.date)} at ${esc(booking.slot)} · ${mode==='home'?'Home collection at '+esc(booking.address):esc(booking.centre)}<br>
    Total ${taka(booking.total)} by ${esc(booking.payment)}. We will SMS ${esc(booking.phone)} to confirm${t.items.some(i=>/fast/i.test(i.fasting||''))?' — remember the fasting instruction for your tests':''}.</p>
    <div class="flex" style="justify-content:center"><a class="btn" href="reports.html?ref=${ref}&phone=${encodeURIComponent(booking.phone)}">Track &amp; view report</a>
    <a class="btn ghost" href="dashboard.html">My dashboard</a><a class="btn ghost" href="tests.html">Book more tests</a></div></div>`;
    toast('Booking confirmed: '+ref);
  };
  window.onCartChange=drawCart;
  setMode(mode);drawSlots();drawCart();goto(1);
}

/* ---------- Reports ---------- */
function seedRand(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return()=>{h=Math.imul(h^h>>>15,2246822507);h^=h>>>13;return((h>>>0)%10000)/10000}}
function bookingReady(b){
  if(b.status==='Cancelled')return false;
  const when=new Date(b.date+'T12:00:00'); const now=new Date();
  return when<=now;
}
function reportHTML(b){
  const ready=bookingReady(b);
  const stages=b.status==='Cancelled'?['Booking cancelled']:ready?['Booking confirmed','Sample collected','In laboratory','Report ready']:['Booking confirmed','Sample collection scheduled','In laboratory','Report ready'];
  const doneCount=b.status==='Cancelled'?1:ready?4:1;
  let results='';
  if(ready){
    const testIds=[];
    b.items.forEach(i=>{if(i.key.startsWith('pkg:')){const p=pkgById(i.key.slice(4));if(p)testIds.push(...p.tests)}else testIds.push(i.key)});
    results=[...new Set(testIds)].map(id=>{
      const t=testById(id); if(!t)return'';
      const rnd=seedRand(b.ref+id);
      let rows;
      if(id==='bloodgroup')rows=`<tr><td>Blood Group</td><td class="mono"><b>${['A','B','O','AB'][Math.floor(rnd()*4)]} ${rnd()>0.25?'Positive':'Negative'}</b></td><td class="mono">—</td><td class="flag-n">Recorded</td></tr>`;
      else if(['dengue','widal','hbsag','hcv','urineculture'].includes(id)){
        const neg=rnd()>0.12;
        rows=`<tr><td>${esc(t.name)} — Result</td><td class="mono"><b>${neg?'Negative':'Positive'}</b></td><td class="mono">Negative</td><td class="${neg?'flag-n':'flag-h'}">${neg?'Normal':'Please see a doctor'}</td></tr>`;
      }else rows=t.p.map(x=>{
        const span=x[3]-x[2]; let v=x[2]+span*(0.18+rnd()*0.64);
        if(rnd()>0.88)v=x[3]+span*0.12; /* occasional flagged value */
        const val=Number(v.toFixed(x[4]));
        const flag=val>x[3]?['H ↑','flag-h']:val<x[2]?['L ↓','flag-h']:['Normal','flag-n'];
        return `<tr><td>${esc(x[0])}</td><td class="mono"><b>${val}</b> ${esc(x[1])}</td><td class="mono">${x[2]} – ${x[3]} ${esc(x[1])}</td><td class="${flag[1]}">${flag[0]}</td></tr>`;
      }).join('');
      return `<h3 style="margin-top:24px">${esc(t.name)}</h3><table><tr><th>Parameter</th><th>Result</th><th>Reference range</th><th>Flag</th></tr>${rows}</table>`;
    }).join('');
  }
  return `<div class="timeline">${stages.map((s,i)=>`<div class="${i<doneCount?'done':''}">${i<doneCount?'✓':'○'}<br>${s}</div>`).join('')}</div>
  <div class="report-sheet" id="reportSheet">
  <div class="flex between"><span class="logo" style="font-size:1.25rem"><span class="logo-mark">⚗</span>Lab<em>Quick</em></span><span class="mono small">Report · ${esc(b.ref)}</span></div>
  <div class="kv"><div>Patient<b>${esc(b.name)}${b.age?', '+b.age+' yrs':''}${b.gender?', '+esc(b.gender):''}</b></div><div>Mobile<b>${esc(b.phone)}</b></div>
  <div>Collection<b>${esc(b.date)} · ${esc(b.slot)}</b></div><div>${b.mode==='home'?'Home collection':'Centre'}<b>${b.mode==='home'?esc(b.address):esc(b.centre)}</b></div>
  <div>Status<b>${b.status==='Cancelled'?'Cancelled':ready?'Report ready':'Awaiting collection'}</b></div><div>Total<b>${taka(b.total)} (${esc(b.payment)})</b></div></div>
  <table><tr><th>Booked test / package</th><th style="text-align:right">Price</th></tr>${b.items.map(i=>`<tr><td>${esc(i.name)}</td><td class="mono" style="text-align:right">${taka(i.price)}</td></tr>`).join('')}</table>
  ${ready?results:`<p class="muted" style="margin-top:20px">Your report will appear here after sample collection and laboratory processing. Routine tests are ready within 6–24 hours of collection; culture tests take up to 72 hours. We SMS ${esc(b.phone)} the moment it is ready.</p>`}
  <p class="small muted" style="margin-top:24px">Verified by: Dr. Farhana Chowdhury, MBBS, MPhil (Pathology), Consultant Pathologist, LabQuick Diagnostics Ltd. Reference ranges are method- and age-dependent. Please discuss flagged values with your doctor; a single result is not a diagnosis. Helpline 09612-345678.</p>
  </div>
  <div class="flex mt no-print">${ready?'<button class="btn" onclick="window.print()">🖨 Print / save report</button>':''}<a class="btn ghost" href="book.html">Book another test</a><a class="btn ghost" href="guides.html#report">How to read this report</a></div>`;
}
function initReports(){
  const f=$('#reportForm'); if(!f)return;
  const params=new URLSearchParams(location.search);
  if(params.get('ref'))$('#rpRef').value=params.get('ref');
  if(params.get('phone'))$('#rpPhone').value=params.get('phone');
  function lookup(){
    const ref=$('#rpRef').value.trim().toUpperCase(), phone=$('#rpPhone').value.replace(/[\s-]/g,'');
    if(!ref||!phone)return toast('Write your booking reference and mobile number');
    const b=bookings().find(x=>x.ref.toUpperCase()===ref&&x.phone.replace(/[\s-]/g,'')===phone);
    $('#reportResult').innerHTML=b?reportHTML(b):`<div class="card empty"><h3>No booking found with that reference and number</h3><p>Check the reference on your confirmation SMS — it looks like <span class="mono">LQ-2026-ABC12</span> — and use the same mobile number you booked with. Still stuck? Call <a href="tel:+8809612345678">09612-345678</a>.</p><a class="btn" href="book.html">Book a test</a></div>`;
    if(b)$('#reportResult').scrollIntoView({behavior:'smooth'});
  }
  f.onsubmit=e=>{e.preventDefault();lookup()};
  if(params.get('ref')&&params.get('phone'))lookup();
}

/* ---------- Auth ---------- */
function initAuth(){
  const su=$('#signupForm');
  if(su)su.onsubmit=async e=>{e.preventDefault();
    const name=$('#suName').value.trim(),email=$('#suEmail').value.trim().toLowerCase(),phone=$('#suPhone').value.replace(/[\s-]/g,''),pw=$('#suPw').value,pw2=$('#suPw2').value;
    if(name.length<2)return toast('Please write your full name');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return toast('Please write a valid email address');
    if(!/^01[3-9]\d{8}$/.test(phone))return toast('Please write a valid Bangladeshi mobile number');
    if(pw.length<8)return toast('Password must be at least 8 characters');
    if(pw!==pw2)return toast('The two passwords do not match');
    const all=users(); if(all.some(u=>u.email===email))return toast('An account with this email already exists — please log in');
    const salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
    all.push({name,email,phone,salt,hash:await hashPw(pw,salt),created:new Date().toISOString()});store.set('users',all);
    store.set('session',{name,email,phone});toast('Welcome to LabQuick, '+name.split(' ')[0]);location.href='dashboard.html';
  };
  const li=$('#loginForm');
  if(li)li.onsubmit=async e=>{e.preventDefault();
    const email=$('#liEmail').value.trim().toLowerCase(),pw=$('#liPw').value;
    const u=users().find(x=>x.email===email);
    if(!u||await hashPw(pw,u.salt)!==u.hash)return toast('Email or password is incorrect');
    store.set('session',{name:u.name,email:u.email,phone:u.phone});
    toast('Welcome back, '+u.name.split(' ')[0]);
    location.href=new URLSearchParams(location.search).get('next')||'dashboard.html';
  };
  const fg=$('#forgotForm');
  if(fg)fg.onsubmit=async e=>{e.preventDefault();
    const email=$('#fgEmail').value.trim().toLowerCase(),phone=$('#fgPhone').value.replace(/[\s-]/g,''),pw=$('#fgPw').value;
    const all=users();const u=all.find(x=>x.email===email);
    if(!u)return toast('No account found with that email');
    if(u.phone!==phone)return toast('That mobile number does not match the account');
    if(pw.length<8)return toast('New password must be at least 8 characters');
    u.salt=Math.random().toString(36).slice(2)+Date.now().toString(36);u.hash=await hashPw(pw,u.salt);store.set('users',all);
    toast('Password updated — please log in');location.href='login.html';
  };
}

/* ---------- Dashboard ---------- */
function initDashboard(){
  const root=$('#dashRoot'); if(!root)return;
  const s=session();
  if(!s){root.innerHTML=`<div class="card empty"><p style="font-size:2.4rem;margin:0">🔐</p><h2>Log in to see your dashboard</h2><p>Your bookings, reports and saved tests live here. Reports can also be opened any time with a booking reference and mobile number.</p><a class="btn" href="login.html?next=dashboard.html">Log in</a> <a class="btn ghost" href="signup.html">Create account</a> <a class="btn ghost" href="reports.html">Open a report</a></div>`;return}
  $('#dashName').textContent=s.name;
  let tab='bookings';
  function myBookings(){return bookings().filter(b=>b.owner===s.email||b.phone===s.phone)}
  function draw(){
    $$('#dashTabs .chip').forEach(c=>c.classList.toggle('on',c.dataset.tab===tab));
    const box=$('#dashBox'); const mine=myBookings();
    if(tab==='bookings'){
      box.innerHTML=mine.length?mine.map(b=>`<article class="card mb"><div class="flex between"><span class="mono"><b>${esc(b.ref)}</b></span><span class="tag">${esc(b.status)}${bookingReady(b)?' · report ready':''}</span></div>
      <p><b>${b.items.map(i=>esc(i.name)).join(' · ')}</b></p>
      <div class="meta"><span>${b.mode==='home'?'Home collection':'Centre visit'} <b>${esc(b.date)} · ${esc(b.slot)}</b></span><span>Total <b>${taka(b.total)}</b></span><span>Patient <b>${esc(b.name)}</b></span></div>
      <div class="flex"><a class="btn small" href="reports.html?ref=${b.ref}&phone=${encodeURIComponent(b.phone)}">${bookingReady(b)?'View report':'Track booking'}</a>
      <button class="btn ghost small" data-rebook="${b.ref}">Book again</button>
      ${b.status!=='Cancelled'&&!bookingReady(b)?`<button class="btn ghost small" data-cancel="${b.ref}">Cancel booking</button>`:''}</div></article>`).join('')
      :`<div class="card empty"><h3>No bookings yet</h3><p>When you book a test it will appear here with its report.</p><a class="btn" href="tests.html">Browse tests</a></div>`;
    }else if(tab==='reports'){
      const ready=mine.filter(bookingReady);
      box.innerHTML=ready.length?ready.map(b=>`<article class="card mb"><div class="flex between"><span class="mono"><b>${esc(b.ref)}</b></span><span class="tag">Report ready</span></div><p><b>${b.items.map(i=>esc(i.name)).join(' · ')}</b></p><p class="muted small">Collected ${esc(b.date)} · ${esc(b.name)}</p><a class="btn small" href="reports.html?ref=${b.ref}&phone=${encodeURIComponent(b.phone)}">Open report</a></article>`).join('')
      :`<div class="card empty"><h3>No reports ready yet</h3><p>Reports appear here as soon as the laboratory releases them.</p><a class="btn" href="book.html">Book a test</a></div>`;
    }else if(tab==='saved'){
      const list=saved().map(testById).filter(Boolean);
      box.innerHTML=list.length?`<div class="grid c2">${list.map(testCard).join('')}</div>`:`<div class="card empty"><h3>No saved tests</h3><p>Tap the heart on any test to keep it here for next time.</p><a class="btn" href="tests.html">Browse tests</a></div>`;
    }else{
      box.innerHTML=`<div class="card"><h3>Profile</h3>
      <div class="field"><label for="pfName">Full name</label><input id="pfName" value="${esc(s.name)}"></div>
      <div class="field"><label for="pfPhone">Mobile number</label><input id="pfPhone" value="${esc(s.phone||'')}"></div>
      <div class="field"><label>Email</label><input value="${esc(s.email)}" disabled></div>
      <button class="btn" id="pfSave">Save profile</button>
      <h3 class="mt">Change password</h3>
      <div class="field"><label for="pfPw">New password (8+ characters)</label><input id="pfPw" type="password" autocomplete="new-password"></div>
      <div class="flex"><button class="btn ghost" id="pfPwSave">Update password</button><button class="btn danger" id="logoutBtn">Log out</button></div></div>`;
      $('#pfSave').onclick=()=>{
        const name=$('#pfName').value.trim(),phone=$('#pfPhone').value.replace(/[\s-]/g,'');
        if(name.length<2)return toast('Please write your full name');
        if(!/^01[3-9]\d{8}$/.test(phone))return toast('Please write a valid mobile number');
        const all=users();const u=all.find(x=>x.email===s.email);if(u){u.name=name;u.phone=phone;store.set('users',all)}
        store.set('session',{name,email:s.email,phone});toast('Profile saved');setTimeout(()=>location.reload(),600);
      };
      $('#pfPwSave').onclick=async()=>{
        const pw=$('#pfPw').value; if(pw.length<8)return toast('Password must be at least 8 characters');
        const all=users();const u=all.find(x=>x.email===s.email);
        u.salt=Math.random().toString(36).slice(2)+Date.now().toString(36);u.hash=await hashPw(pw,u.salt);store.set('users',all);
        $('#pfPw').value='';toast('Password updated');
      };
      $('#logoutBtn').onclick=()=>{localStorage.removeItem('lq_session');toast('Logged out');location.href='index.html'};
    }
    $$('[data-cancel]').forEach(b=>b.onclick=()=>{
      const all=bookings();const bk=all.find(x=>x.ref===b.dataset.cancel);
      if(bk){bk.status='Cancelled';store.set('bookings',all);toast('Booking '+bk.ref+' cancelled');draw()}
    });
    $$('[data-rebook]').forEach(b=>b.onclick=()=>{
      const bk=myBookings().find(x=>x.ref===b.dataset.rebook);
      if(bk){store.set('cart',bk.items.map(i=>i.key));refreshCartBadge();location.href='book.html'}
    });
  }
  $$('#dashTabs .chip').forEach(c=>c.onclick=()=>{tab=c.dataset.tab;draw()});
  window.onSavedChange=()=>{if(tab==='saved')draw()};
  draw();
}

/* ---------- Init ---------- */
document.documentElement.dataset.theme=store.get('theme','light');
document.addEventListener('DOMContentLoaded',()=>{
  renderChrome();initHome();initTests();initPackages();initCentres();initGuides();initFaq();initContact();initBook();initReports();initAuth();initDashboard();
});
