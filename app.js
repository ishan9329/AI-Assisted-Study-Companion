/**
 * StudyMind AI — app.js
 * White & Glass theme — localStorage per user
 */

const DEMO = { email: 'demo@studymind.ai', password: 'demo123', name: 'Demo Student' };
let _users = [];
try { _users = JSON.parse(localStorage.getItem('sm_users') || '[]'); } catch { _users = []; }
if (!_users.find(u => u.email === DEMO.email)) { _users.push(DEMO); saveUsers(); }
function saveUsers() { try { localStorage.setItem('sm_users', JSON.stringify(_users)); } catch {} }

let currentUser = null;
window._authRedirect = 'dashboard';

function userKey(k)      { return `sm_${currentUser.email}_${k}`; }
function getData(k, def) { try { const v = localStorage.getItem(userKey(k)); return v !== null ? JSON.parse(v) : def; } catch { return def; } }
function setData(k, v)   { try { localStorage.setItem(userKey(k), JSON.stringify(v)); } catch {} }

function getStats() {
  return getData('stats', {
    totalMinutes:0, tasksCompleted:0, streak:0, lastDate:'',
    weeklyMins:[0,0,0,0,0,0,0], subjectScores:{},
    todaySessions:0, todayMins:0, lastTimerDate:'', pomSessions:0
  });
}
function saveStats(s) { setData('stats', s); }
function getTasks()   { return getData('tasks', [{text:'Read Chapter 5 – Thermodynamics',done:false},{text:'Complete 20 integration problems',done:false},{text:'Watch recorded lecture – OS concepts',done:false}]); }
function saveTasks(t) { setData('tasks', t); }

/* ── Auth ── */
function requireAuth(page) { currentUser ? showPage(page) : (window._authRedirect = page, openAuth('login', page)); }
function openAuth(tab, rp) { window._authRedirect = rp||'dashboard'; showPage('auth'); switchTab(tab||'login'); document.getElementById('a-ok').className='a-ok'; }
function switchTab(tab) {
  ['login','signup'].forEach(t => {
    document.getElementById('tab-'+t[0]).className='a-tab'+(t===tab?' active':'');
    document.getElementById('form-'+t[0]).className='a-form'+(t===tab?' active':'');
  });
  clearAllFE();
}
function clearFieldError(id) { const e=document.getElementById(id); if(e)e.classList.remove('show'); }
function clearAllFE() { document.querySelectorAll('.fe,.ge').forEach(e=>e.classList.remove('show')); document.querySelectorAll('.a-in').forEach(e=>e.classList.remove('err')); }
function showFE(i,e) { const ie=document.getElementById(i),ee=document.getElementById(e); if(ie)ie.classList.add('err'); if(ee)ee.classList.add('show'); }
function togglePassword(id,btn) { const i=document.getElementById(id); i.type=i.type==='password'?'text':'password'; btn.textContent=i.type==='text'?'🙈':'👁'; }
function checkPasswordStrength(v) {
  const f=document.getElementById('str-fill'),l=document.getElementById('str-lbl');
  if(!v){f.style.width='0';l.textContent='Enter a password';l.style.color='var(--muted)';return;}
  let s=0; if(v.length>=6)s++;if(v.length>=10)s++;if(/[A-Z]/.test(v))s++;if(/[0-9]/.test(v))s++;if(/[^A-Za-z0-9]/.test(v))s++;
  const lv=[{w:'20%',c:'#ef4444',t:'Too weak'},{w:'40%',c:'#f97316',t:'Weak'},{w:'60%',c:'#f59e42',t:'Fair'},{w:'80%',c:'#22c9a8',t:'Good'},{w:'100%',c:'#5b6ef5',t:'Strong 💪'}][Math.min(s,4)];
  f.style.width=lv.w;f.style.background=lv.c;l.textContent=lv.t;l.style.color=lv.c;
}
function doLogin() {
  clearAllFE();
  const e=document.getElementById('l-email').value.trim(), p=document.getElementById('l-pass').value;
  let ok=true;
  if(!e||!/\S+@\S+\.\S+/.test(e)){showFE('l-email','l-email-err');ok=false;}
  if(!p){showFE('l-pass','l-pass-err');ok=false;}
  if(!ok)return;
  const b=document.getElementById('btn-login');
  b.innerHTML='<span class="spinner"></span> Signing in…';b.disabled=true;
  setTimeout(()=>{b.innerHTML='🚀 Sign In';b.disabled=false;const u=_users.find(x=>x.email===e&&x.password===p);if(!u){document.getElementById('l-gen-err').classList.add('show');return;}loginSuccess(u);},900);
}
function doSignup() {
  clearAllFE();
  const n=document.getElementById('s-name').value.trim(),e=document.getElementById('s-email').value.trim(),p=document.getElementById('s-pass').value,ag=document.getElementById('agree-terms').checked;
  let ok=true;
  if(!n){showFE('s-name','s-name-err');ok=false;}if(!e||!/\S+@\S+\.\S+/.test(e)){showFE('s-email','s-email-err');ok=false;}if(!p||p.length<6){showFE('s-pass','s-pass-err');ok=false;}if(!ag){document.getElementById('s-terms-err').classList.add('show');ok=false;}
  if(!ok)return;
  const b=document.getElementById('btn-signup');b.innerHTML='<span class="spinner"></span> Creating…';b.disabled=true;
  setTimeout(()=>{b.innerHTML='🎓 Create Account';b.disabled=false;const nu={name:n,email:e,password:p};_users.push(nu);saveUsers();loginSuccess(nu,true);},1100);
}
function socialLogin(pr,btn) { const o=btn.innerHTML;btn.innerHTML='<span class="spinner"></span>';btn.disabled=true;setTimeout(()=>{btn.innerHTML=o;btn.disabled=false;const u={name:pr+' User',email:pr.toLowerCase()+'@studymind.ai',password:''};if(!_users.find(x=>x.email===u.email)){_users.push(u);saveUsers();}loginSuccess(u);},1000); }
function loginSuccess(user,isNew=false) {
  currentUser=user;
  document.getElementById('form-l').className='a-form';document.getElementById('form-s').className='a-form';
  document.getElementById('a-ok').className='a-ok show';
  document.getElementById('ok-msg').textContent=isNew?`Welcome, ${user.name.split(' ')[0]}! Your data saves automatically.`:`Welcome back, ${user.name.split(' ')[0]}!`;
  updateNavUser(user);updateStreak();scheduleReminders();
  try{sessionStorage.setItem('sms',JSON.stringify({email:user.email}));}catch{}
  setTimeout(()=>showPage(window._authRedirect||'dashboard'),1500);
}
function updateNavUser(u) {
  document.getElementById('nav-auth-btns').style.display='none';document.getElementById('nav-user-area').style.display='flex';
  document.getElementById('nav-av').textContent=u.name.split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase();
  document.getElementById('nav-nm').textContent=u.name.split(' ')[0];
  const un=document.getElementById('user-name');if(un)un.textContent=u.name.split(' ')[0];
}
function logout() { currentUser=null;document.getElementById('nav-auth-btns').style.display='flex';document.getElementById('nav-user-area').style.display='none';stopTimer();try{sessionStorage.removeItem('sms');}catch{}showPage('home');notify('info','Logged out','See you next session! 👋'); }

/* ── Navigation ── */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  const p=document.getElementById('page-'+id); if(p)p.classList.add('active');
  window.scrollTo(0,0);
  document.querySelectorAll('[data-page]').forEach(a=>a.classList.toggle('active',a.dataset.page===id));
  document.querySelectorAll('.bi').forEach(b=>b.classList.toggle('active',b.id==='bn-'+id));
  if(id==='dashboard')initDashboard();
  if(id==='analytics')initAnalytics();
}

/* ── Notifications ── */
function notify(type,title,msg,dur=4000) {
  const icons={success:'✅',warning:'⚠️',info:'💡',fire:'🔥'};
  const c=document.getElementById('notif-container');
  const n=document.createElement('div');n.className=`notif ${type}`;
  n.innerHTML=`<div class="ni">${icons[type]||'📢'}</div><div class="nb"><div class="nt2">${title}</div><div class="nm2">${msg}</div></div><button class="nx" onclick="dismissNotif(this.parentElement)">✕</button>`;
  c.appendChild(n);setTimeout(()=>dismissNotif(n),dur);
}
function dismissNotif(n) { if(!n||!n.parentElement)return;n.classList.add('out');setTimeout(()=>n.remove(),300); }
function scheduleReminders() {
  setTimeout(()=>{if(!currentUser)return;const t=getTasks();const r=t.filter(x=>!x.done).length;if(r>0)notify('warning','📚 Study Reminder',`${r} task(s) remaining today!`,7000);},120000);
  setTimeout(()=>{if(currentUser){const s=getStats();notify('info','Welcome back!',`Your streak: ${s.streak} day(s) 🔥`,5000);}},2500);
}

/* ── Streak ── */
function updateStreak() {
  if(!currentUser)return;const s=getStats();const today=new Date().toDateString();const yest=new Date(Date.now()-86400000).toDateString();
  if(s.lastDate===today)return;s.streak=s.lastDate===yest?s.streak+1:1;s.lastDate=today;
  if(s.lastTimerDate!==today){s.todaySessions=0;s.todayMins=0;s.lastTimerDate=today;}saveStats(s);
}

/* ── Dashboard ── */
function initDashboard() {
  if(!currentUser)return;
  const d=new Date(),h=d.getHours();
  setText('time-greeting',h<12?'morning':h<17?'afternoon':'evening');
  setText('user-name',currentUser.name.split(' ')[0]);
  setText('dash-date',d.toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'}));
  window._tasks=getTasks();renderTasks();updateProgressRing();renderStreak();renderSubjectBars();updateTimerSessionsUI();
}
function updateProgressRing() {
  const tasks=getTasks(),total=tasks.length,done=tasks.filter(t=>t.done).length;
  const pct=total===0?0:Math.round((done/total)*100);
  setTimeout(()=>{
    const r=document.getElementById('ring-fill');if(r)r.style.strokeDashoffset=220-(pct/100)*220;
    animateValue('ring-pct',0,pct,800,v=>v+'%');setText('ring-detail',`${done}/${total} completed`);
  },150);
  const gf=document.getElementById('goal-fill');if(gf)gf.style.width=pct+'%';
  setText('goal-pct',pct+'%');
  setText('goal-msg',pct===100?'🎉 Daily goal achieved!':pct>=50?`${total-done} task(s) left — keep going!`:'Complete tasks to hit your goal!');
}
function renderStreak() {
  const s=getStats();setText('streak-num',s.streak);
  const days=['M','T','W','T','F','S','S'],today=new Date().getDay(),ti=today===0?6:today-1;
  const c=document.getElementById('streak-days');if(!c)return;c.innerHTML='';
  days.forEach((d,i)=>{const e=document.createElement('div');e.className='streak-day '+(i===ti?'today':i<ti&&s.streak>0?'done':'empty');e.textContent=d;c.appendChild(e);});
}
function renderSubjectBars() {
  const s=getStats(),sc=s.subjectScores||{};
  const defs=[{name:'Mathematics',color:'#5b6ef5'},{name:'Physics',color:'#f59e42'},{name:'Chemistry',color:'#22c9a8'},{name:'Computer Sci',color:'#ef4444'}];
  const sl=document.getElementById('subject-list');if(!sl)return;sl.innerHTML='';
  defs.forEach(sub=>{const x=sc[sub.name]||{correct:0,total:0};const pct=x.total===0?0:Math.round((x.correct/x.total)*100);sl.innerHTML+=`<div class="subj-row"><span class="subj-name">${sub.name}</span><div class="prog-bar"><div class="prog-fill" style="width:0%;background:${sub.color}" data-w="${pct}"></div></div><span class="subj-pct">${pct}%</span></div>`;});
  setTimeout(()=>sl.querySelectorAll('.prog-fill').forEach(e=>e.style.width=e.dataset.w+'%'),200);
}
function updateTimerSessionsUI() { if(!currentUser)return;const s=getStats();setText('timer-sessions',`Sessions today: ${s.todaySessions||0} · Total: ${s.totalMinutes||0} min`); }

/* ── Tasks ── */
function renderTasks() {
  const l=document.getElementById('task-list');if(!l)return;l.innerHTML='';
  window._tasks.forEach((t,i)=>{l.innerHTML+=`<div class="task-item ${t.done?'done':''}" onclick="toggleTask(${i})"><div class="task-check">${t.done?'✓':''}</div><span class="task-text">${escHtml(t.text)}</span><span class="task-delete" onclick="deleteTask(event,${i})">✕</span></div>`;});
}
function escHtml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function toggleTask(i){window._tasks[i].done=!window._tasks[i].done;saveTasks(window._tasks);const s=getStats();s.tasksCompleted=window._tasks.filter(t=>t.done).length;saveStats(s);renderTasks();updateProgressRing();if(window._tasks[i].done&&window._tasks.filter(t=>t.done).length===window._tasks.length)setTimeout(()=>notify('success','🎉 All tasks done!','Daily goal crushed!'),200);}
function deleteTask(e,i){e.stopPropagation();window._tasks.splice(i,1);saveTasks(window._tasks);renderTasks();updateProgressRing();}
function addTask(){const i=document.getElementById('task-input');if(!i||!i.value.trim())return;window._tasks.push({text:i.value.trim(),done:false});i.value='';saveTasks(window._tasks);renderTasks();updateProgressRing();}

/* ── Timer ── */
let _ti=null,_tr=false,_tt=25*60,_tl=25*60,_tm='Focus';
function stopTimer(){if(_ti){clearInterval(_ti);_ti=null;}_tr=false;}
function setTimerMode(btn,m,lbl){document.querySelectorAll('.mode-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');_tt=m*60;_tl=_tt;_tm=lbl;stopTimer();setText('timer-btn-text','▶ Start');setText('timer-label',lbl+' Session');updateTimerDisplay();}
function toggleTimer(){if(_tr){stopTimer();setText('timer-btn-text','▶ Resume');}else{_tr=true;setText('timer-btn-text','⏸ Pause');_ti=setInterval(()=>{if(_tl<=0){stopTimer();onTimerComplete();return;}_tl--;updateTimerDisplay();},1000);}}
function resetTimer(){stopTimer();_tl=_tt;setText('timer-btn-text','▶ Start');updateTimerDisplay();}
function updateTimerDisplay(){setText('timer-display',`${String(Math.floor(_tl/60)).padStart(2,'0')}:${String(_tl%60).padStart(2,'0')}`);}
function onTimerComplete(){if(!currentUser)return;const s=getStats(),mins=Math.round(_tt/60),today=new Date().toDateString(),di=new Date().getDay(),mi=di===0?6:di-1;if(_tm==='Focus'){s.totalMinutes=(s.totalMinutes||0)+mins;s.todaySessions=(s.todaySessions||0)+1;s.todayMins=(s.todayMins||0)+mins;s.weeklyMins[mi]=(s.weeklyMins[mi]||0)+mins;s.pomSessions=(s.pomSessions||0)+1;s.lastTimerDate=today;saveStats(s);notify('success','🎉 Focus done!',`+${mins} min logged. Sessions: ${s.todaySessions}`,5000);}else{notify('info','⏱ Break over!','Back to studying! 💪',4000);}updateTimerSessionsUI();}

/* ── Analytics ── */
function initAnalytics(){
  if(!currentUser)return;const s=getStats(),tasks=getTasks();
  const h=Math.floor((s.totalMinutes||0)/60),m=(s.totalMinutes||0)%60;
  setText('an-total-time',h>0?`${h}h ${m}m`:`${s.totalMinutes||0}m`);
  setText('an-tasks-done',tasks.filter(t=>t.done).length);
  setText('an-streak',s.streak||0);
  setText('an-quiz-avg',s.pomSessions||0);
  renderWeeklyChart(s.weeklyMins||[0,0,0,0,0,0,0]);
  renderPerfList(s.subjectScores||{});
}
function renderWeeklyChart(wm){
  const c=document.getElementById('weekly-chart');if(!c)return;
  const lbls=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const cols=['#5b6ef5','#8b5cf6','#f59e42','#22c9a8','#ef4444','#ec4899','#f97316'];
  const max=Math.max(...wm,1);c.innerHTML='';
  wm.forEach((v,i)=>{const pct=Math.round((v/max)*100);const col=document.createElement('div');col.className='bar-col';col.innerHTML=`<div class="bar" style="height:${Math.max(pct,3)}%;background:${cols[i]};opacity:${v>0?1:.22}" data-tip="${v} min"></div><div class="bar-lbl">${lbls[i]}</div>`;c.appendChild(col);});
}
function renderPerfList(sc){
  const c=document.getElementById('perf-list');if(!c)return;
  const defs=[{name:'Mathematics',color:'#5b6ef5'},{name:'Physics',color:'#f59e42'},{name:'Chemistry',color:'#22c9a8'},{name:'Computer Sci',color:'#ef4444'}];
  c.innerHTML='';defs.forEach(sub=>{const x=sc[sub.name]||{correct:0,total:0};const pct=x.total===0?0:Math.round((x.correct/x.total)*100);c.innerHTML+=`<div class="perf-row"><span class="perf-subj">${sub.name}</span><div class="perf-bar-wrap"><div class="perf-bar-fill" style="width:0%;background:${sub.color}" data-w="${pct}"></div></div><span class="perf-pct" style="color:${sub.color}">${pct}%</span></div>`;});
  setTimeout(()=>c.querySelectorAll('.perf-bar-fill').forEach(e=>e.style.width=e.dataset.w+'%'),200);
}

/* ── Study Plan ── */
const PC=['#5b6ef5','#f59e42','#22c9a8','#ef4444','#8b5cf6','#ec4899'];
const PT={Mathematics:['Algebra exercises','Integration problems','Past papers','Review formulas'],Physics:["Newton's Laws","Mechanics problems","Lab report","Optics revision"],Chemistry:['Balance equations','Periodic table quiz','Organic chemistry','Lab prep'],'Computer Science':['Code practice','Data structures','Algorithm problems','OS concepts'],English:['Essay practice','Grammar exercises','Reading comprehension','Vocabulary'],Biology:['Cell diagrams','Genetics problems','Ecology notes','Diagram practice']};
const PDAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const PSLOTS=[['7:00–8:00 AM','8:15–9:15 AM'],['9:30–10:30 AM','10:45–11:45 AM'],['2:00–3:00 PM','3:15–4:15 PM'],['5:00–6:00 PM','6:15–7:00 PM']];
function generateStudyPlan(){
  const name=document.getElementById('plan-name').value.trim()||currentUser.name||'Student';
  const raw=document.getElementById('plan-subjects').value.trim();const h=parseInt(document.getElementById('plan-hours').value);
  if(!raw){notify('warning','Missing subjects','Please enter at least one subject!');return;}
  const subs=raw.split(',').map(s=>s.trim()).filter(Boolean);
  const btn=document.getElementById('gen-btn');btn.innerHTML='<span class="spinner"></span> Generating…';btn.disabled=true;
  setTimeout(()=>{
    btn.innerHTML='✨ Generate My Study Plan';btn.disabled=false;
    const spd=Math.min(Math.ceil(h/1.5),4);
    let html=`<div style="margin-bottom:18px;font-family:'DM Serif Display',serif;font-size:1.05rem;color:var(--text)">📅 Weekly Plan for <span style="color:var(--accent)">${escHtml(name)}</span></div>`;
    PDAYS.slice(0,6).forEach((day,di)=>{
      html+=`<div class="plan-day"><div class="plan-day-title">${day}</div><div class="plan-slots">`;
      for(let i=0;i<spd;i++){const sub=subs[(di*spd+i)%subs.length];const clr=PC[subs.indexOf(sub)%PC.length];const tl=PT[sub]||['Study notes','Practice','Revision','Reading'];const task=tl[i%tl.length];const sl=PSLOTS[i]||PSLOTS[0];html+=`<div class="plan-slot" style="border-color:${clr}"><div class="slot-time">${sl[di%2]}</div><div class="slot-subj" style="color:${clr}">${escHtml(sub)}</div><div class="slot-task">${task}</div></div>`;}
      html+=`</div></div>`;
    });
    html+=`<div class="plan-day"><div class="plan-day-title">Sunday</div><div class="plan-slots"><div class="plan-slot" style="border-color:#22c9a8"><div class="slot-time">Flexible</div><div class="slot-subj" style="color:#22c9a8">Rest &amp; Revision</div><div class="slot-task">Light review of notes</div></div><div class="plan-slot" style="border-color:#f59e42"><div class="slot-time">Evening</div><div class="slot-subj" style="color:#f59e42">Self Assessment</div><div class="slot-task">Review weak areas</div></div></div></div>`;
    const op=document.getElementById('plan-output');op.innerHTML=html;op.style.display='none';
    setTimeout(()=>{op.classList.add('visible');op.scrollIntoView({behavior:'smooth',block:'start'});},50);
    notify('success','Study plan ready! 📅',`Plan created for ${name}`,4000);
  },1300);
}

/* ── Helpers ── */
function setText(id,val){const e=document.getElementById(id);if(e)e.textContent=val;}
function animateValue(id,from,to,dur,fmt){const e=document.getElementById(id);if(!e)return;const st=performance.now();const tick=(n)=>{const p=Math.min((n-st)/dur,1);e.textContent=fmt(Math.round(from+(to-from)*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);}

/* ── Init ── */
document.addEventListener('DOMContentLoaded',()=>{
  const dp=document.getElementById('plan-date');if(dp){const dt=new Date();dt.setDate(dt.getDate()+30);dp.value=dt.toISOString().split('T')[0];}
  try{const sv=sessionStorage.getItem('sms');if(sv){const{email}=JSON.parse(sv);const found=_users.find(u=>u.email===email);if(found){currentUser=found;updateNavUser(found);updateStreak();scheduleReminders();}}}catch{}
});
