/* ================= الشاشات (١) ================= */
function parseHash(){
  const h=location.hash||'';
  const m=h.match(/^#\/c\/([a-zA-Z0-9]+)\/([A-Za-z0-9]+)/);
  return m?{id:m[1],key:m[2]}:null;
}
function setHash(id,key){try{history.replaceState(null,'','#/c/'+id+'/'+key)}catch(e){}}

async function boot(){
  const h=parseHash();
  if(h){CID=h.id;CKEY=h.key;LOC.c[CID]=LOC.c[CID]||{};LOC.c[CID].key=CKEY;LOC.last=CID;saveLoc()}
  else if(LOC.last&&LOC.c[LOC.last]&&LOC.c[LOC.last].key){CID=LOC.last;CKEY=LOC.c[CID].key}
  if(!CID){renderLanding();return}
  KEY=await deriveKey(CID,CKEY);
  let row=null;
  try{row=await sbGet(CID)}catch(e){$('#app').innerHTML='<div class="card">⚠️ مفيش اتصال بالسحابة. جرّب تحدّث الصفحة.</div>';return}
  if(!row){$('#app').innerHTML='<div class="card">اللينك ده مش موجود أو اتشال. <a class="b" href="#" data-act="home">الرئيسية</a></div>';return}
  REV=row.rev;
  try{S=await dec(row.payload)}catch(e){$('#app').innerHTML='<div class="card">اللينك ناقص أو غلط — مفتاح الشركة مش مطابق.</div>';return}
  if(!S||!S.company){$('#app').innerHTML='<div class="card">بيانات الشركة مش مقروءة.</div>';return}
  S.u=S.u||{};S.del=S.del||{};COLS.forEach(c=>S[c]=S[c]||[]);
  initSnap();
  const sess=LOC.c[CID]&&LOC.c[CID].uid;
  if(sess&&S.users.some(u=>u.id===sess&&u.active!==false)){ME=sess;setHash(CID,CKEY);renderApp();startSync()}
  else renderLogin();
}

function renderLanding(msg){
  document.getElementById('hd').innerHTML='<div><h1>🏢 منصة الشركات</h1><small>CRM عقاري متعدد الشركات</small></div>';
  document.getElementById('nav').innerHTML='';
  const list=Object.keys(LOC.c).map(id=>{
    const c=LOC.c[id];return `<div class="mem" data-act="openco" data-id="${esc(id)}"><div class="av">🏢</div><div style="flex:1"><div class="name">${esc(c.name||id)}</div><div class="mut" style="font-size:12px">اضغط للدخول</div></div><span class="mut">›</span></div>`;
  }).join('');
  document.getElementById('app').innerHTML=`
  <div class="hero">
    <h1>منصة الشركات</h1>
    <p>كل شركة ليها لينك لوحدها، وجوّاها يوزرات (مالك / تيم ليدر / بروكر)، وكل واحد بيشتغل على ليدزه. وانت من حسابك بتشوف شغل كل واحد: مكالماته، مراحله، متابعاته، وتقرير لكل واحد.</p>
  </div>
  ${msg?`<div class="card late">${esc(msg)}</div>`:''}
  ${list?`<h2>شركات على الجهاز ده</h2>${list}`:''}
  <h2>شركة جديدة</h2>
  <div class="card">
    <label>اسم الشركة</label><input id="nc_name" placeholder="مثال: أركس للتطوير العقاري">
    <label>اسمك (المالك)</label><input id="nc_owner" placeholder="مثال: مصطفى زهران">
    <div class="row" style="gap:8px">
      <div style="flex:1"><label>اسم المستخدم</label><input id="nc_user" placeholder="mustafa" dir="ltr"></div>
      <div style="flex:1"><label>كلمة السر</label><input id="nc_pass" type="password" placeholder="6 حروف على الأقل"></div>
    </div>
    <div class="row" style="margin-top:12px"><button class="b gold" data-act="createco">إنشاء الشركة واللينك</button></div>
    <div class="mut" style="font-size:12px;margin-top:8px">هيتولّد لينك خاص بالشركة، ده اللي تبعته للفريق. البيانات متشفرة بمفتاح الشركة.</div>
  </div>
  <h2>عندك لينك شركة؟</h2>
  <div class="card">
    <label>الصق اللينك هنا</label><input id="join_link" placeholder="https://…/#/c/xxxxx/key" dir="ltr">
    <div class="row" style="margin-top:10px"><button class="b" data-act="joinlink">فتح</button></div>
  </div>`;
}

function renderLogin(msg){
  document.getElementById('hd').innerHTML=`<div><h1>🏢 ${esc(S.company.name)}</h1><small>تسجيل الدخول</small></div>`;
  document.getElementById('nav').innerHTML='';
  document.getElementById('app').innerHTML=`
  <div class="card" style="max-width:460px;margin:24px auto">
    <h2 style="margin-top:0">🔐 دخول ${esc(S.company.name)}</h2>
    ${msg?`<div class="late" style="font-size:13px;margin-bottom:6px">${esc(msg)}</div>`:''}
    <label>اسم المستخدم</label><input id="lg_u" dir="ltr" autocomplete="username">
    <label>كلمة السر</label><input id="lg_p" type="password" autocomplete="current-password">
    <div class="row" style="margin-top:12px"><button class="b gold" data-act="login">دخول</button></div>
    <div class="mut" style="font-size:12px;margin-top:10px">مش عندك حساب؟ اطلب من مالك الشركة يضيفك من صفحة «الفريق».</div>
  </div>`;
}

function renderApp(){
  const m=me();
  if(!m){renderLogin();return}
  const tabs=[['today','📅','النهارده'],['leads','👥','الليدز'],['work','🗂','شغلي'],['reports','📊',m.role==='broker'?'تقريري':'التقارير'],['more','⚙️','المزيد']];
  if(!tabs.some(t=>t[0]===UI.tab))UI.tab='today';
  document.getElementById('hd').innerHTML=`
    <div style="min-width:0">
      <h1 style="font-size:16px">🏢 ${esc(S.company.name)}</h1>
      <small>${esc(m.name)} · ${ROLES[m.role]} <span id="sy" class="sy" data-act="syncnow"></span></small>
    </div>
    <div class="row"><button class="b sm gold" data-act="newlead">+ ليد</button></div>`;
  document.getElementById('nav').innerHTML=tabs.map(t=>`<button data-act="tab" data-tab="${t[0]}" class="${UI.tab===t[0]?'on':''}"><b>${t[1]}</b>${t[2]}</button>`).join('');
  render();
}

function render(){
  if(!S)return;
  const el=document.getElementById('app');
  if(!el)return;
  let f={today:viewToday,leads:viewLeads,work:viewWork,team:viewTeam,reports:viewReports,more:viewMore}[UI.tab]||viewToday;
  if(UI.tab==='reports'&&UI.member)f=viewMember;
  el.innerHTML=f();
}

/* ---------- النهارده ---------- */
function myLeadSet(){return visibleLeads()}
function dueLeads(){
  const t=dayISO();
  return myLeadSet().filter(l=>l.followUp&&l.followUp<=t&&l.stage!=='done').sort((a,b)=>(a.followUp||'').localeCompare(b.followUp||''));
}
function callsSince(ts){return S.calls.filter(c=>new Date(c.at)>=new Date(ts))}
function callsToday(uid){const t=dayISO();return S.calls.filter(c=>c.userId===uid&&dayISO(c.at)===t).length}

function viewToday(){
  const m=me(),t=dayISO();
  const mine=myLeadSet();
  const due=dueLeads();
  const myCalls=S.calls.filter(c=>c.userId===m.id&&dayISO(c.at)===t).length;
  const newToday=mine.filter(l=>dayISO(l.createdAt)===t).length;
  const over=due.filter(l=>l.followUp<t).length;
  const feed=(m.role==='broker'?S.log.filter(x=>x.userId===m.id):S.log.filter(x=>teamIds().includes(x.userId))).slice(0,12);
  const feedHTML=feed.length?feed.map(x=>{
    const u=userById(x.userId);
    return `<div class="feed"><span class="t">${fmtDT(x.at)}</span><div style="flex:1"><b>${esc(u?u.name:'—')}</b> ${esc(x.text)}</div></div>`;
  }).join(''):'<div class="empty">مفيش نشاط لسه.</div>';
  return `
  <div class="grid">
    <div class="stat"><b>${nf(myCalls)}</b><span>مكالمات النهارده</span></div>
    <div class="stat"><b class="${over?'late':''}">${nf(due.length)}</b><span>متابعات مستحقة</span></div>
    <div class="stat"><b>${nf(mine.length)}</b><span>${m.role==='broker'?'ليدز عندي':'ليدز في نطاقي'}</span></div>
    <div class="stat"><b>${nf(newToday)}</b><span>جديد النهارده</span></div>
  </div>
  <h2>📞 متابعات النهارده والمتأخرة</h2>
  ${due.length?due.slice(0,40).map(l=>leadCard(l,true)).join(''):'<div class="card empty">مفيش متابعات مستحقة 👌</div>'}
  <h2>✅ مهامي النهارده</h2>
  ${todayTasks()}
  <h2>📍 معاينات قريبة</h2>
  ${upcomingViewings()}
  <h2>🕒 ${m.role==='broker'?'آخر نشاطي':'نشاط الفريق'}</h2>
  <div class="card">${feedHTML}</div>`;
}

/* ---------- كارت ليد ---------- */
function leadCard(l,showOwner){
  const s=stg(l.stage);
  const t=dayISO();
  const fu=l.followUp?(l.followUp<t?`<span class="late">متأخر ${fmtD(l.followUp)}</span>`:l.followUp===t?`<span class="today">متابعة النهارده</span>`:`<span>متابعة ${fmtD(l.followUp)}</span>`):'';
  const ow=userById(l.ownerId);
  return `<div class="lead" data-act="openlead" data-id="${esc(l.id)}">
    <div class="top">
      <div style="min-width:0">
        <div class="name">${esc(leadTitle(l))}</div>
        <div class="ph">${esc(l.phone||'')}</div>
      </div>
      <span class="badge" style="color:${s.c};border-color:${s.c}44;background:${s.c}14">${esc(s.n)}</span>
    </div>
    ${l.comment?`<div class="cm">${esc(l.comment).slice(0,140)}</div>`:''}
    <div class="meta">
      ${quickBtns(l)}
      ${l.project?`<span>🏗 ${esc(l.project)}</span>`:''}
      ${showOwner&&ow?`<span>👤 ${esc(ow.name)}</span>`:''}
      ${l.lastActionAt?`<span>آخر إجراء ${fmtD(l.lastActionAt)}</span>`:''}
      ${fu}
    </div>
  </div>`;
}

/* ---------- الليدز ---------- */
function viewLeads(){
  const m=me();
  let list=myLeadSet();
  const q=UI.q.trim().toLowerCase();
  if(q)list=list.filter(l=>[l.name,l.phone,l.project,l.comment,l.notes].join(' ').toLowerCase().includes(q));
  if(UI.own!=='all')list=list.filter(l=>l.ownerId===UI.own);
  const counts={};
  STAGES.forEach(s=>counts[s.k]=0);
  myLeadSet().forEach(l=>{counts[l.stage]=(counts[l.stage]||0)+1});
  if(UI.st!=='all')list=list.filter(l=>l.stage===UI.st);
  list=list.slice().sort(UI.sort==='name'
    ?(a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ar')
    :(a,b)=>String(b.lastActionAt||b.updatedAt||b.createdAt||'').localeCompare(String(a.lastActionAt||a.updatedAt||a.createdAt||'')));
  const chips=[['all','الكل',myLeadSet().length]].concat(STAGES.map(s=>[s.k,s.n,counts[s.k]||0]));
  const owners=isBoss()?`<select id="ownfilter" style="max-width:180px">
      <option value="all">كل الفريق</option>
      <option value="${esc(m.id)}" ${UI.own===m.id?'selected':''}>بتاعي أنا</option>
      ${users().filter(u=>u.id!==m.id).map(u=>`<option value="${esc(u.id)}" ${UI.own===u.id?'selected':''}>${esc(u.name)}</option>`).join('')}
    </select>`:'';
  return `
  <div class="card" style="padding:10px">
    <div class="row"><input id="lq" placeholder="ابحث بالاسم أو الرقم أو المشروع…" value="${esc(UI.q)}" style="flex:1;min-width:160px">
    <button class="b sm" data-act="sorttoggle">${UI.sort==='last'?'⇅ آخر إجراء':'⇅ الاسم'}</button></div>
    <div class="row" style="margin-top:8px">${owners}
      ${isBoss()?`<button class="b sm" data-act="assign">👥 توزيع ليدز</button>`:''}
      ${isBoss()?`<button class="b sm" data-act="import">⬇️ استيراد</button>`:''}
    </div>
  </div>
  <div class="chips" style="margin-bottom:10px">${chips.map(c=>`<button class="chip ${UI.st===c[0]?'on':''}" data-act="stagefilter" data-st="${c[0]}">${esc(c[1])}<span class="c">${nf(c[2])}</span></button>`).join('')}</div>
  ${list.length?list.slice(0,300).map(l=>leadCard(l,true)).join(''):'<div class="card empty">مفيش ليدز مطابقة. ضيف ليد جديد أو استورد من إكسل.</div>'}
  ${list.length>300?'<div class="mut" style="text-align:center;font-size:12px">بيظهر أول 300 — استخدم البحث للتصفية.</div>':''}`;
}


/* ---------- بلوكات النهارده ---------- */
function todayTasks(){
  const t=dayISO();
  const list=S.tasks.filter(x=>x.userId===ME&&!x.done&&x.due&&x.due<=t).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
  if(!list.length)return '<div class="card empty">مفيش مهام مستحقة 👌</div>';
  return '<div class="card">'+list.map(x=>{
    const l=x.leadId?S.leads.find(y=>y.id===x.leadId):null;
    return `<div style="display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--line)">
      <button class="chk" style="width:24px;height:24px;border-radius:8px;border:1px solid var(--line);background:var(--card2);color:var(--mut);cursor:pointer" data-act="toggletask" data-id="${esc(x.id)}"></button>
      <div style="flex:1"><div style="font-size:13.5px">${esc(x.title)}</div>
      <div class="mut" style="font-size:11.5px"><span class="${x.due<t?'late':''}">${fmtD(x.due)}</span> ${x.time?esc(x.time):''} ${l?'· '+esc(leadTitle(l)):''}</div></div>
      ${l?quickBtns(l):''}
    </div>`}).join('')+'</div>';
}
function upcomingViewings(){
  const now=new Date().toISOString().slice(0,16);
  const list=S.viewings.filter(v=>v.userId===ME&&v.status==='scheduled').sort((a,b)=>String(a.at).localeCompare(String(b.at))).slice(0,5);
  if(!list.length)return '<div class="card empty">مفيش معاينات محددة.</div>';
  return '<div class="card">'+list.map(v2=>{
    const l=S.leads.find(x=>x.id===v2.leadId);
    return `<div style="display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--line)">
      <div style="flex:1"><div style="font-size:13.5px">${esc(l?leadTitle(l):'—')}</div>
      <div class="mut" style="font-size:11.5px">🗓 ${esc(String(v2.at||'').replace('T',' '))} ${v2.place?'· '+esc(v2.place):''}</div></div>
      ${l?quickBtns(l):''}
    </div>`}).join('')+'</div>';
}
