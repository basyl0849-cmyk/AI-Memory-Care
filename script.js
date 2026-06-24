/* Main script for AI Memory Care prototype
   Handles demo data, rendering, CRUD, slideshow, reminders, AI simulation.
*/

(function(){
  const STORAGE_KEY = 'aimc_data_v1';
  const state = {data:null};

  function nowISO(){ return new Date().toISOString(); }

  function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data)); }
  function load(){ const raw = localStorage.getItem(STORAGE_KEY); return raw? JSON.parse(raw): null }

  function ensureDemoData(){
    let data = load();
    if(!data){
      data = {
        patient: {id:1,name:'Aisha',age:78,notes:'Comfort with photos and familiar voices',photo:'images/patient.svg'},
        family:[
          {id:1,name:'Mohamed',relation:'Son',photo:'images/family1.svg',voice:'Hello Aisha, it is Mohamed.'},
          {id:2,name:'Fatima',relation:'Daughter',photo:'images/family2.svg',voice:'Hi, it is Fatima.'},
          {id:3,name:'Khaled',relation:'Spouse',photo:'images/family3.svg',voice:'We love you.'},
          {id:4,name:'Layla',relation:'Sibling',photo:'images/family4.svg',voice:'Remember the garden? '},
          {id:5,name:'Omar',relation:'Grandson',photo:'images/family5.svg',voice:'Hi Grandma!'}
        ],
        memories: [
          // 10 demo memories
        ],
        medications:[
          {id:1,name:'Donepezil',dose:'5mg',time:'09:00',notes:'After breakfast',status:'pending'},
          {id:2,name:'Vitamin D',dose:'1000IU',time:'12:00',notes:'With food',status:'pending'},
          {id:3,name:'Aspirin',dose:'81mg',time:'20:00',notes:'Evening',status:'pending'}
        ],
        reminders:[],
        created: nowISO()
      };

      // add 10 memory images
      for(let i=1;i<=10;i++) data.memories.push({id:i,title:`Memory ${i}`,category:i%3===0?'holiday':(i%3===1?'family':'home'),img:`images/memory${i}.svg`,tags:['family'],date:nowISO()});

      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      data = load();
    }
    state.data = data;
    return data;
  }

  /* Utilities */
  function qs(sel,root=document){return root.querySelector(sel)}
  function qsa(sel,root=document){return Array.from(root.querySelectorAll(sel))}

  /* Page-specific inits */
  function initIndex(){
    qs('#startDemo').addEventListener('click',()=>{ ensureDemoData(); location.href='dashboard.html'; });
    qs('#darkToggle').addEventListener('click',toggleDark);
    qs('#rtlToggle').addEventListener('click',toggleRTL);
  }

  function initDashboard(){
    ensureDemoData();
    renderDashboard();
    qs('#startDemo2').addEventListener('click',()=>{ localStorage.removeItem(STORAGE_KEY); ensureDemoData(); renderDashboard(); });
    qs('#darkToggleSide').addEventListener('click',toggleDark);
    qs('#rtlToggleSide').addEventListener('click',toggleRTL);
  }

  function renderDashboard(){
    const d = ensureDemoData();
    qs('#patientInfo').innerHTML = `<strong>${d.patient.name}</strong><div>${d.patient.age} years</div><div>${d.patient.notes}</div>`;
    qs('#familyCount').textContent = d.family.length;
    const medsToday = d.medications.slice(0,5);
    qs('#todayMeds').innerHTML = medsToday.map(m=>`<li>${m.name} • ${m.time}</li>`).join('');
    qs('#memoryStats').innerHTML = `<div>${d.memories.length} memories</div>`;

    // Recent activity
    const act = d.memories.slice(-5).reverse().map(m=>`<div class="item">Added: ${m.title}</div>`).join('');
    qs('#recentActivity').innerHTML = act;

    // AI panel simulation
    const sampleFace = d.family[0];
    const aiHtml = `
      <div><strong>Face recognized:</strong> 95%</div>
      <div><strong>Person identified:</strong> ${sampleFace.name} (${sampleFace.relation})</div>
      <div><strong>Memory confidence:</strong> 0.87</div>
      <div><strong>Recommendations:</strong>
        <ul><li>Play voice message from ${sampleFace.name}</li><li>Show memories from 2018</li></ul>
      </div>
    `;
    qs('#aiPanel').innerHTML = aiHtml;
  }

  function initFamily(){
    ensureDemoData(); renderFamily();
    qs('#addMemberBtn').addEventListener('click',()=>openMemberModal());
    // modal controls
    qs('#cancelModal').addEventListener('click',closeModal);
    qs('#memberPhoto').addEventListener('change',previewPhoto);
    qs('#memberForm').addEventListener('submit',saveMember);
  }

  function renderFamily(){
    const d = ensureDemoData();
    const grid = qs('#membersGrid'); grid.innerHTML='';
    d.family.forEach(m=>{
      const el = document.createElement('div'); el.className='card fade-in';
      el.innerHTML = `<img src="${m.photo}" alt="${m.name}" style="width:100%;border-radius:10px;margin-bottom:8px"><h4>${m.name}</h4><div class="muted">${m.relation}</div><p style="margin-top:8px">${m.voice||''}</p>`;
      grid.appendChild(el);
    });
  }

  function openMemberModal(){ qs('#modal').classList.remove('hidden'); qs('#modalTitle').textContent='Add Family Member'; }
  function closeModal(){ qs('#modal').classList.add('hidden'); qs('#memberForm').reset(); qs('#photoPreview').src=''; }

  function previewPhoto(e){
    const f = e.target.files[0]; if(!f) return; const reader = new FileReader(); reader.onload = ev=> qs('#photoPreview').src = ev.target.result; reader.readAsDataURL(f);
  }

  function saveMember(e){
    e.preventDefault(); const d = ensureDemoData();
    const name = qs('#memberName').value; const relation = qs('#memberRelation').value; const voice = qs('#memberVoice').value; const photo = qs('#photoPreview').src||'images/family1.svg';
    const id = Date.now(); d.family.push({id,name,relation,voice,photo}); save(); renderFamily(); closeModal();
  }

  function initMemories(){ ensureDemoData(); renderMemories(); qs('#memSearch').addEventListener('input',renderMemories); qs('#memFilter').addEventListener('change',renderMemories); }
  function renderMemories(){
    const d = ensureDemoData(); const q = (qs('#memSearch')?qs('#memSearch').value.toLowerCase():''); const f = (qs('#memFilter')?qs('#memFilter').value:'all');
    const grid = qs('#memoriesGrid'); grid.innerHTML='';
    d.memories.filter(m=> (m.title.toLowerCase().includes(q) || q==='') && (f==='all'||m.category===f)).forEach(m=>{
      const el = document.createElement('div'); el.className='card fade-in';
      el.innerHTML = `<img src="${m.img}" alt="${m.title}" style="width:100%;border-radius:10px;margin-bottom:8px"><h4>${m.title}</h4><small class="muted">${m.category}</small>`;
      grid.appendChild(el);
    });
  }

  function initMeds(){ ensureDemoData(); renderMeds(); qs('#addMedBtn').addEventListener('click',()=>openMedModal()); qs('#medCancel').addEventListener('click',closeMedModal); qs('#medForm').addEventListener('submit',saveMed); }
  function renderMeds(){ const d=ensureDemoData(); const list=qs('#medList'); list.innerHTML=''; d.medications.forEach(m=>{ const el=document.createElement('div'); el.className='card fade-in'; el.innerHTML = `<h4>${m.name}</h4><div>${m.dose||''} • ${m.time}</div><div class="muted">${m.notes||''}</div><div style="margin-top:8px"><button class="btn" data-id="${m.id}" onclick="editMed(${m.id})">Edit</button> <button class="btn" data-id="${m.id}" onclick="deleteMed(${m.id})">Delete</button></div>`; list.appendChild(el); });
  }

  window.editMed = function(id){ const d=ensureDemoData(); const m=d.medications.find(x=>x.id===id); if(!m) return; openMedModal(m); }
  window.deleteMed = function(id){ const d=ensureDemoData(); d.medications = d.medications.filter(x=>x.id!==id); save(); renderMeds(); }

  function openMedModal(m){ qs('#medModal').classList.remove('hidden'); qs('#medModalTitle').textContent = m? 'Edit Medication':'Add Medication'; if(m){ qs('#medName').value=m.name; qs('#medDose').value=m.dose; qs('#medTime').value=m.time; qs('#medNotes').value=m.notes; qs('#medForm').dataset.edit = m.id } }
  function closeMedModal(){ qs('#medModal').classList.add('hidden'); qs('#medForm').reset(); delete qs('#medForm').dataset.edit; }

  function saveMed(e){ e.preventDefault(); const d=ensureDemoData(); const name=qs('#medName').value; const dose=qs('#medDose').value; const time=qs('#medTime').value; const notes=qs('#medNotes').value; if(qs('#medForm').dataset.edit){ const id = Number(qs('#medForm').dataset.edit); const m=d.medications.find(x=>x.id===id); Object.assign(m,{name,dose,time,notes}); } else { d.medications.push({id:Date.now(),name,dose,time,notes,status:'pending'}); } save(); closeMedModal(); renderMeds(); }

  /* Patient mode */
  function initPatient(){ ensureDemoData(); const d=state.data; const photos = d.family.map(f=>({img:f.photo,caption:`${f.name} — ${f.relation}`})); let idx=0; const imgEl=qs('#patientPhoto'); const capEl=qs('#patientCaption'); const voiceBtn = qs('#voiceBtn'); const prev=qs('#prevBtn'); const next=qs('#nextBtn'); const pause=qs('#pauseSlides'); let playing=true; let timer=null;
    function show(i){ const p=photos[i]; imgEl.src=p.img; capEl.textContent=p.caption; }
    function nextSlide(){ idx = (idx+1)%photos.length; show(idx); }
    function prevSlide(){ idx = (idx-1+photos.length)%photos.length; show(idx); }
    function start(){ timer = setInterval(()=>{ if(playing) nextSlide() },30000); }
    function stop(){ clearInterval(timer); }
    show(idx); start();
    next.addEventListener('click',()=>{ nextSlide(); }); prev.addEventListener('click',()=>{ prevSlide(); }); pause.addEventListener('click',()=>{ playing = !playing; pause.textContent = playing? 'Pause':'Play' });
    voiceBtn.addEventListener('click',()=>{ const text = `Hello, this is ${photos[idx].caption}`; if('speechSynthesis' in window){ const ut = new SpeechSynthesisUtterance(text); speechSynthesis.speak(ut); } else alert(text); });

    // medication reminders: check every 10s for demo
    setInterval(()=>{
      const now = new Date(); const hh = String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
      const meds = d.medications.filter(m=>m.time===hh);
      if(meds.length){ meds.forEach(m=> showReminder(`Time for ${m.name} (${m.time})`)); }
    },10000);
  }

  function showReminder(text){ const el=qs('#medReminder'); if(!el) return; el.textContent = text; el.classList.remove('hidden'); setTimeout(()=>el.classList.add('hidden'),8000); }

  /* Dark / RTL toggles */
  function toggleDark(){ document.body.classList.toggle('dark'); localStorage.setItem('aimc_dark', document.body.classList.contains('dark')); }
  function toggleRTL(){ const cur = document.documentElement.getAttribute('dir'); if(cur==='rtl'){ document.documentElement.removeAttribute('dir'); localStorage.setItem('aimc_rtl','0'); } else { document.documentElement.setAttribute('dir','rtl'); localStorage.setItem('aimc_rtl','1'); } }

  function applyPreferences(){ if(localStorage.getItem('aimc_dark')==='true') document.body.classList.add('dark'); if(localStorage.getItem('aimc_rtl')==='1') document.documentElement.setAttribute('dir','rtl'); }

  /* Init dispatcher */
  function init(){ applyPreferences(); const path = location.pathname.split('/').pop(); if(path===''||path==='index.html') initIndex(); if(path==='dashboard.html') initDashboard(); if(path==='family.html') initFamily(); if(path==='memories.html') initMemories(); if(path==='medications.html') initMeds(); if(path==='patient.html') initPatient(); }

  // Expose minimal API for inline onclick handlers
  window.ensureDemoData = ensureDemoData; window.showReminder = showReminder;
  // initialize
  document.addEventListener('DOMContentLoaded', init);

})();
