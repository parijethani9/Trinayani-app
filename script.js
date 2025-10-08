// Trinayani Dummy App — script.js
// Runs fully client-side. Demo data stored in localStorage.

// ---------- Utility & Demo Data ----------
const INCIDENT_STORE_KEY = 'trinayani_incidents_demo_v1';
let incidents = JSON.parse(localStorage.getItem(INCIDENT_STORE_KEY) || '[]');

function saveIncidents(){ localStorage.setItem(INCIDENT_STORE_KEY, JSON.stringify(incidents)); }
function genId(){ return 'INC_' + Date.now(); }
function nowISO(){ return new Date().toISOString(); }
function addToast(title, msg){ 
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<b>${title}</b><div class="muted">${msg}</div>`; 
  document.body.appendChild(t);
  t.style.position='fixed'; t.style.right='18px'; t.style.top='18px'; t.style.padding='10px'; t.style.background='linear-gradient(90deg,#ff2e63,#7b2ff7)'; t.style.borderRadius='8px'; t.style.color='#fff';
  setTimeout(()=>{ t.remove(); }, 2600);
}

// ---------- DOM refs ----------
const sosBtn = document.getElementById('sosBtn');
const voiceBtn = document.getElementById('voiceBtn');
const disguiseBtn = document.getElementById('disguiseBtn');
const exportBtn = document.getElementById('exportAll');
const clearDB = document.getElementById('clearDB');
const simulateVol = document.getElementById('simulateVol');

const statusEl = document.getElementById('status');
const liveLinkEl = document.getElementById('liveLink');
const mapEl = document.getElementById('map');
const toastsEl = document.getElementById('toasts');
const riskNumEl = document.getElementById('riskNum');
const needleEl = document.getElementById('needle');

const incidentTableBody = document.querySelector('#incidentTable tbody');
const downloadCSV = document.getElementById('downloadCSV');
const clearLogBtn = document.getElementById('clearLog');

// ---------- Map pins demo ----------
function clearMapPins(){ mapEl.innerHTML = ''; }
function createPin(icon,x,y,cls='pin'){ const el = document.createElement('div'); el.className = 'pin '+cls; el.style.left = x+'%'; el.style.top = y+'%'; el.innerText = icon; mapEl.appendChild(el); return el; }
function seedMap(){ clearMapPins(); createPin('👩',50,40,'userPin'); createPin('🧍',70,30,'volPin'); createPin('🚓',20,60,'polPin'); }
seedMap();

// ---------- ML Risk (simulated) ----------
function computeRisk(lat,lng,timestamp){
  // deterministic-ish pseudo-ML: uses time + random
  const hour = new Date(timestamp || Date.now()).getHours();
  const base = Math.abs(Math.sin((lat||19.07)*13 + (lng||72.87)*7));
  const timeFactor = (hour >= 20 || hour <= 5) ? 1.1 : 0.75;
  let score = Math.min(0.99, base * timeFactor);
  score = Math.round(score * 100) / 100;
  return score; // 0..1
}
function setRiskUI(score){
  const val = Math.round(score*100);
  riskNumEl && (riskNumEl.innerText = val + '%');
  needleEl && (needleEl.style.transform = `rotate(${(val/100)*180 - 90}deg)`);
}

// ---------- Incident flow ----------
async function createIncident(trigger='manual'){
  const id = genId();
  const lat = 19.07 + (Math.random()*0.02 - 0.01);
  const lng = 72.87 + (Math.random()*0.02 - 0.01);
  const ts = nowISO();

  const risk = computeRisk(lat,lng,ts);
  setRiskUI(risk);

  const incident = {
    incident_id: id, user_id: 'user_demo', timestamp: ts, lat, lng, trigger, risk, status: 'RECEIVED'
  };
  incidents.unshift(incident);
  saveIncidents();
  renderTable();
  statusEl.innerText = `Status: SOS sent (${trigger})`;
  liveLinkEl.innerText = `Live link: https://tr.in/demo/${id}`;

  // place user pin
  clearMapPins(); createPin('👩',50,40,'userPin');
  createPin('🧍',55,60,'volPin'); createPin('🚓',30,20,'polPin');

  addToast('SOS Sent', `Incident ${id} created`);
  await notifyVolunteers(incident);
  await notifyPolice(incident);

  return incident;
}

function notifyVolunteers(incident){
  return new Promise(resolve=>{
    setTimeout(()=>{ addToast('Volunteer Alert', 'Nearby volunteer notified — ETA 3 min'); incidents[0].status='VOLUNTEER_NOTIFIED'; saveIncidents(); renderTable(); resolve(); }, 900);
  });
}
function notifyPolice(incident){
  return new Promise(resolve=>{
    setTimeout(()=>{ addToast('Police Alert', 'Police notified & dashboard updated'); incidents[0].status='POLICE_NOTIFIED'; saveIncidents(); renderTable(); resolve(); }, 1600);
  });
}

// ---------- Table rendering & export ----------
function renderTable(){
  incidentTableBody.innerHTML = '';
  incidents.forEach(it=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${it.incident_id}</td>
      <td>${(new Date(it.timestamp)).toLocaleString()}</td>
      <td>${it.lat.toFixed(5)}</td><td>${it.lng.toFixed(5)}</td>
      <td>${it.trigger}</td><td>${Math.round(it.risk*100)}%</td><td>${it.status}</td>`;
    incidentTableBody.appendChild(tr);
  });
}
function exportJSON(){
  const blob = new Blob([JSON.stringify(incidents, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='trinayani_incidents.json'; a.click(); URL.revokeObjectURL(url);
}
function downloadCSVfn(){
  if(!incidents.length){ alert('No incidents'); return; }
  const keys = Object.keys(incidents[0]);
  const rows = incidents.map(it => keys.map(k => `"${String(it[k]).replace(/"/g,'""')}"`).join(','));
  const csv = keys.join(',') + '\n' + rows.join('\n');
  const blob = new Blob([csv], {type:'text/csv'}); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='trinayani_incidents.csv'; a.click(); URL.revokeObjectURL(url);
}

// ---------- Charts (using Chart.js) ----------
function initCharts(){
  // Bar: top states
  const ctxBar = document.getElementById('barStates').getContext('2d');
  const states = ["Uttar Pradesh","Maharashtra","Rajasthan","West Bengal","Madhya Pradesh"];
  const cases = [66381,47101,45450,33738,31468];
  new Chart(ctxBar, { type: 'bar', data: { labels: states, datasets:[{label:'Cases (2023)', data:cases, backgroundColor:['#ff6b88','#ff2e63','#7b2ff7','#00d2ff','#ffb86b']}] }, options:{plugins:{legend:{display:false}},scales:{y:{ticks:{color:'#fff'},beginAtZero:true},x:{ticks:{color:'#fff'}}},responsive:true }});

  // Pie: crime types
  const ctxPie = document.getElementById('pieTypes').getContext('2d');
  const crimeLabels=["Cruelty by relatives","Kidnapping/Abduction","Assault/modesty","Rape","Others"];
  const crimeCounts=[133676,88605,83891,29670,112369];
  new Chart(ctxPie, { type:'pie', data:{labels:crimeLabels, datasets:[{data:crimeCounts, backgroundColor:['#ff2e63','#7b2ff7','#00d2ff','#ffb86b','#c28cff']}]}, options:{plugins:{legend:{position:'bottom',labels:{color:'#fff'}}},responsive:true}});

  // Line: trend 2021-2023
  const ctxLine = document.getElementById('trendLine').getContext('2d');
  new Chart(ctxLine, { type:'line', data:{labels:['2021','2022','2023'], datasets:[{label:'Total cases',data:[428278,445256,448211],borderColor:'#ff2e63',backgroundColor:'rgba(255,46,99,0.12)',fill:true}]}, options:{scales:{y:{ticks:{color:'#fff'},beginAtZero:false},x:{ticks:{color:'#fff'}}},plugins:{legend:{display:false}},responsive:true}});
}

// ---------- Event wiring ----------
sosBtn.addEventListener('click', ()=> createIncident('manual'));
document.addEventListener('keydown',(e)=>{ if(e.key.toLowerCase()==='s') createIncident('keyboard'); });
voiceBtn.addEventListener('click', ()=> {
  addToast('Voice', 'Listening (demo)...'); setTimeout(()=> createIncident('voice_keyword'),1600);
});
disguiseBtn.addEventListener('click', ()=> { document.getElementById('calcModal').classList.remove('hidden'); });
document.getElementById('closeCalc').addEventListener('click', ()=> { document.getElementById('calcModal').classList.add('hidden'); });
document.getElementById('calcSOS').addEventListener('click', ()=> { createIncident('disguise_calc'); document.getElementById('calcModal').classList.add('hidden'); });

exportBtn.addEventListener('click', exportJSON);
clearDB.addEventListener('click', ()=> { if(confirm('Clear demo data?')){ incidents=[]; saveIncidents(); renderTable(); addToast('Cleared','Demo data cleared'); } });
simulateVol.addEventListener('click', ()=> addToast('Volunteer','Volunteer accepted request — ETA 2 min'));

downloadCSV.addEventListener('click', downloadCSVfn);
clearLogBtn.addEventListener('click', ()=>{ if(confirm('Clear incidents?')){ incidents=[]; saveIncidents(); renderTable(); } });

// shake detection for demo (use S key or click)
if(window.DeviceMotionEvent){
  let lastAccel = null, shakeCount=0;
  window.addEventListener('devicemotion', (e)=>{
    const a = e.accelerationIncludingGravity;
    if(!a) return;
    if(lastAccel){
      const delta = Math.abs(a.x-lastAccel.x)+Math.abs(a.y-lastAccel.y)+Math.abs(a.z-lastAccel.z);
      if(delta > 25){ shakeCount++; if(shakeCount>1){ createIncident('shake'); shakeCount=0; } } else { shakeCount = Math.max(0, shakeCount-0.2); }
    }
    lastAccel = {x:a.x,y:a.y,z:a.z};
  });
}

// ---------- Init on load ----------
(function init(){
  renderTable();
  initCharts();
  setRiskUI(0.12);
  addToast('Ready','Trinayani demo ready. Click SOS to simulate.');
})();
