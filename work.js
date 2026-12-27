/* ================= شغل السيلز: مهام / معاينات / صفقات / وحدات ================= */
const DEAL_ST={reservation:'حجز',contract:'تعاقد',done:'تم البيع',cancelled:'ملغي'};
const DEAL_C={reservation:'#f06595',contract:'#4da3ff',done:'#37b24d',cancelled:'#ff6b6b'};
const UNIT_ST={available:'متاحة',reserved:'محجوزة',sold:'مباعة'};
const UNIT_C={available:'#3ecf8e',reserved:'#d4a84b',sold:'#8b97a8'};

const myTasks=()=>S.tasks.filter(t=>t.userId===ME).sort((a,b)=>String(a.due||'').localeCompare(String(b.due||'')));
const myViewings=()=>S.viewings.filter(v=>v.userId===ME).sort((a,b)=>String(a.at||'').localeCompare(String(b.at||'')));
const myDeals=()=>S.deals.filter(d=>d.userId===ME);
function monthSales(uid){
  const m=dayISO().slice(0,7);
  return S.deals.filter(d=>d.userId===uid&&String(d.date||'').slice(0,7)===m&&(d.status==='contract'||d.status==='done')).reduce((s2,d)=>s2+Number(d.price||0),0);
}
function money(n){const v=Number(n||0);if(!v)return'—';return v.toLocaleString('en-US')}

function taskDone(id){
  const t=S.tasks.find(x=>x.id===id);if(!t)return;
  t.done=!t.done;t.doneAt=t.done?nowISO():null;t.updatedAt=nowISO();
  logAdd('task',(t.done?'خلّص مهمة: ':'رجّع مهمة: ')+t.title,t.leadId);
  save();render();
}
function delTask(id){S.tasks=S.tasks.filter(t=>t.id!==id);save();render();toast('اتشالت')}

function taskModal(leadId){
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">مهمة جديدة</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <label>المهمة</label><input id="tk_title" placeholder="مثال: أتصل بيه الساعة ٥">
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>اليوم</label><input id="tk_due" type="date" value="${dayISO()}"></div>
    <div style="flex:1"><label>الوقت</label><input id="tk_time" type="time"></div>
  </div>
  <label>مرتبطة بليد (اختياري)</label><select id="tk_lead"><option value="">—</option>${myLeadSet().map(l=>`<option value="${esc(l.id)}" ${leadId===l.id?'selected':''}>${esc(leadTitle(l))}</option>`).join('')}</select>
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="savetask">إضافة</button></div>`);
}
function saveTask(){
  const title=v('tk_title');if(!title){toast('اكتب المهمة');return}
  S.tasks.push({id:uid('t'),title,userId:ME,leadId:v('tk_lead')||null,due:v('tk_due')||dayISO(),time:v('tk_time')||'',done:false,createdAt:nowISO(),updatedAt:nowISO()});
  logAdd('task','ضاف مهمة: '+title,v('tk_lead')||null);
  save();closeModal();render();toast('المهمة اتضافت');
}

function viewingModal(leadId){
  const l=leadId?S.leads.find(x=>x.id===leadId):null;
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">معاينة جديدة</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <label>العميل</label><select id="vw_lead">${myLeadSet().map(x=>`<option value="${esc(x.id)}" ${leadId===x.id?'selected':''}>${esc(leadTitle(x))}</option>`).join('')}</select>
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>التاريخ والوقت</label><input id="vw_at" type="datetime-local"></div>
  </div>
  <label>المكان</label><input id="vw_place" value="${esc(l&&l.project?l.project:'')}" placeholder="المعرض / المشروع">
  <label>ملاحظة</label><input id="vw_note">
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="saveviewing">إضافة</button></div>`);
}
function saveViewing(){
  const leadId=v('vw_lead');if(!leadId){toast('اختار عميل');return}
  const at=v('vw_at');if(!at){toast('حدد التاريخ');return}
  S.viewings.push({id:uid('v'),leadId,userId:ME,at,place:v('vw_place'),status:'scheduled',note:v('vw_note'),createdAt:nowISO(),updatedAt:nowISO()});
  const l=S.leads.find(x=>x.id===leadId);
  if(l){l.lastActionAt=nowISO();l.updatedAt=nowISO()}
  logAdd('viewing','حدد معاينة '+(l?leadTitle(l):''),leadId);
  save();closeModal();render();toast('المعاينة اتحددت');
}
function setViewing(id,st){
  const x=S.viewings.find(v2=>v2.id===id);if(!x)return;
  x.status=st;x.updatedAt=nowISO();logAdd('viewing','معاينة '+st,x.leadId);save();render();
}

function dealModal(leadId){
  const l=leadId?S.leads.find(x=>x.id===leadId):null;
  const units=S.units.filter(u=>u.status!=='sold');
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">حجز / تعاقد</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <label>العميل</label><select id="dl_lead">${myLeadSet().map(x=>`<option value="${esc(x.id)}" ${leadId===x.id?'selected':''}>${esc(leadTitle(x))}</option>`).join('')}</select>
  <label>الوحدة (اختياري)</label><select id="dl_unit"><option value="">—</option>${units.map(u=>`<option value="${esc(u.id)}">${esc(u.project)} · ${esc(u.code)} · ${money(u.price)}</option>`).join('')}</select>
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>المشروع</label><input id="dl_proj" value="${esc(l&&l.project?l.project:'')}"></div>
    <div style="flex:1"><label>السعر</label><input id="dl_price" type="number" inputmode="numeric"></div>
  </div>
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>المقدم</label><input id="dl_dep" type="number" inputmode="numeric"></div>
    <div style="flex:1"><label>العمولة</label><input id="dl_comm" type="number" inputmode="numeric"></div>
  </div>
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>الحالة</label><select id="dl_st">${Object.keys(DEAL_ST).map(k=>`<option value="${k}">${DEAL_ST[k]}</option>`).join('')}</select></div>
    <div style="flex:1"><label>التاريخ</label><input id="dl_date" type="date" value="${dayISO()}"></div>
  </div>
  <label>ملاحظة</label><input id="dl_note">
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="savedeal">حفظ</button></div>`);
}
function saveDeal(){
  const leadId=v('dl_lead');if(!leadId){toast('اختار عميل');return}
  const unitId=v('dl_unit');
  const d={id:uid('d'),leadId,userId:ME,project:v('dl_proj'),unitCode:'',price:Number(v('dl_price')||0),deposit:Number(v('dl_dep')||0),commission:Number(v('dl_comm')||0),status:v('dl_st'),date:v('dl_date')||dayISO(),note:v('dl_note'),createdAt:nowISO(),updatedAt:nowISO()};
  if(unitId){const u=S.units.find(x=>x.id===unitId);if(u){d.unitCode=u.code;d.project=d.project||u.project;if(!d.price)d.price=u.price;u.status=d.status==='reservation'?'reserved':(d.status==='cancelled'?'available':'sold');u.updatedAt=nowISO()}}
  S.deals.push(d);
  const l=S.leads.find(x=>x.id===leadId);
  if(l){l.lastActionAt=nowISO();l.updatedAt=nowISO();if(d.status==='reservation')l.stage='reservation';if(d.status==='contract'||d.status==='done')l.stage='done'}
  logAdd('deal','حجز/تعاقد — '+(l?leadTitle(l):'')+' · '+money(d.price),leadId);
  save();closeModal();render();toast('اتحفظ');
}
function setDealStatus(id,st){
  const d=S.deals.find(x=>x.id===id);if(!d)return;
  d.status=st;d.updatedAt=nowISO();logAdd('deal','تغيير حالة صفقة لـ '+DEAL_ST[st],d.leadId);save();render();
}

function unitModal(id){
  const u=id?S.units.find(x=>x.id===id):null;
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">${u?'تعديل وحدة':'وحدة جديدة'}</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <label>المشروع</label><input id="un_proj" value="${esc(u?u.project:'')}">
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>الكود</label><input id="un_code" value="${esc(u?u.code:'')}" placeholder="A-12"></div>
    <div style="flex:1"><label>المساحة</label><input id="un_area" value="${esc(u?u.area:'')}" placeholder="120"></div>
  </div>
  <label>السعر</label><input id="un_price" type="number" value="${u?u.price:''}">
  <label>الحالة</label><select id="un_st">${Object.keys(UNIT_ST).map(k=>`<option value="${k}" ${u&&u.status===k?'selected':''}>${UNIT_ST[k]}</option>`).join('')}</select>
  <label>ملاحظة</label><input id="un_note" value="${esc(u?u.note:'')}">
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="saveunit" data-id="${esc(u?u.id:'')}">حفظ</button>
  ${u?`<button class="b bad sm" data-act="delunit" data-id="${esc(u.id)}">حذف</button>`:''}</div>`);
}
function saveUnit(id){
  const o={project:v('un_proj'),code:v('un_code'),area:v('un_area'),price:Number(v('un_price')||0),status:v('un_st'),note:v('un_note'),updatedAt:nowISO()};
  if(!o.code&&!o.project){toast('اكتب كود أو مشروع');return}
  if(id){Object.assign(S.units.find(x=>x.id===id),o)}
  else S.units.push(Object.assign({id:uid('un'),createdAt:nowISO()},o));
  logAdd('unit','وحدة '+o.code+' ('+UNIT_ST[o.status]+')');
  save();closeModal();render();toast('اتحفظ');
}
function delUnit(id){S.units=S.units.filter(u=>u.id!==id);save();closeModal();render()}

/* ---------- شاشة الشغل ---------- */
function viewWork(){
  const w=UI.work||'tasks';
  const chips=[['tasks','✅ المهام'],['viewings','📍 المعاينات'],['deals','💰 الصفقات'],['units','🏢 الوحدات']];
  return `
  <div class="chips" style="margin-bottom:10px">${chips.map(c=>`<button class="chip ${w===c[0]?'on':''}" data-act="work" data-w="${c[0]}">${c[1]}</button>`).join('')}</div>
  ${w==='tasks'?workTasks():w==='viewings'?workViewings():w==='deals'?workDeals():workUnits()}`;
}
function workTasks(){
  const t=myTasks(),open=t.filter(x=>!x.done),done=t.filter(x=>x.done).slice(0,15);
  const row=x=>{
    const l=x.leadId?S.leads.find(y=>y.id===x.leadId):null;
    const late=!x.done&&x.due&&x.due<dayISO();
    return `<div class="task" style="display:flex;gap:8px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--line)">
      <button class="chk" style="width:26px;height:26px;border-radius:8px;border:1px solid var(--line);background:var(--card2);color:${x.done?'var(--ok)':'var(--mut)'};cursor:pointer" data-act="toggletask" data-id="${esc(x.id)}">${x.done?'✓':''}</button>
      <div style="flex:1">
        <div style="font-size:14px;${x.done?'text-decoration:line-through;color:var(--mut)':''}">${esc(x.title)}</div>
        <div class="mut" style="font-size:11.5px">${x.due?`<span class="${late?'late':''}">${fmtD(x.due)}</span>`:''} ${x.time?esc(x.time):''} ${l?'· '+esc(leadTitle(l)):''}</div>
      </div>
      ${l?quickBtns(l):''}
      <button class="b sm gh" data-act="deltask" data-id="${esc(x.id)}">✕</button>
    </div>`;
  };
  return `<div class="row sp" style="margin-bottom:8px"><h2 style="margin:0">مهامي (${nf(open.length)})</h2><button class="b sm gold" data-act="newtask">+ مهمة</button></div>
  <div class="card">${open.length?open.map(row).join(''):'<div class="empty">مفيش مهام مفتوحة.</div>'}</div>
  ${done.length?`<h2>خلصتها</h2><div class="card">${done.map(row).join('')}</div>`:''}`;
}
function workViewings(){
  const vs=myViewings();
  const up=vs.filter(v=>v.status==='scheduled');
  const row=v2=>{const l=S.leads.find(x=>x.id===v2.leadId);const late=v2.status==='scheduled'&&v2.at&&new Date(v2.at)<new Date();
    return `<div class="card" style="padding:10px">
      <div class="row sp"><b>${esc(l?leadTitle(l):'—')}</b><span class="pill">${v2.status==='scheduled'?(late?'متأخرة':'محددة'):(v2.status==='done'?'تمت':'ملغية')}</span></div>
      <div class="mut" style="font-size:12.5px;margin-top:4px">🗓 ${esc(String(v2.at||'').replace('T',' '))} ${v2.place?'· 📍 '+esc(v2.place):''}</div>
      ${v2.note?`<div class="mut" style="font-size:12px">${esc(v2.note)}</div>`:''}
      <div class="row" style="margin-top:8px">${l?quickBtns(l):''}
        ${v2.status==='scheduled'?`<button class="b sm ok" data-act="viewingst" data-id="${esc(v2.id)}" data-st="done">تمت</button><button class="b sm" data-act="viewingst" data-id="${esc(v2.id)}" data-st="cancelled">إلغاء</button>`:''}
      </div></div>`};
  return `<div class="row sp" style="margin-bottom:8px"><h2 style="margin:0">المعاينات (${nf(up.length)})</h2><button class="b sm gold" data-act="newviewing">+ معاينة</button></div>
  ${up.length?up.map(row).join(''):'<div class="card empty">مفيش معاينات جاية.</div>'}
  ${vs.filter(v2=>v2.status!=='scheduled').length?`<h2>اللي فات</h2>${vs.filter(v2=>v2.status!=='scheduled').slice(0,10).map(row).join('')}`:''}`;
}
function workDeals(){
  const ds=myDeals().slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const total=ds.filter(d=>d.status==='contract'||d.status==='done').reduce((s,d)=>s+Number(d.price||0),0);
  const comm=ds.filter(d=>d.status==='contract'||d.status==='done').reduce((s,d)=>s+Number(d.commission||0),0);
  const row=d=>{const l=S.leads.find(x=>x.id===d.leadId);
    return `<div class="card" style="padding:10px">
      <div class="row sp"><b>${esc(l?leadTitle(l):'—')}</b><span class="badge" style="color:${DEAL_C[d.status]};border-color:${DEAL_C[d.status]}55">${DEAL_ST[d.status]}</span></div>
      <div class="mut" style="font-size:12.5px;margin-top:4px">${d.project?esc(d.project)+' · ':''}${d.unitCode?'وحدة '+esc(d.unitCode)+' · ':''}${money(d.price)} جنيه${d.deposit?' · مقدم '+money(d.deposit):''}${d.commission?' · عمولة '+money(d.commission):''}</div>
      <div class="mut" style="font-size:11.5px">${fmtD(d.date)}</div>
      <div class="row" style="margin-top:8px">${l?quickBtns(l):''}
        ${d.status==='reservation'?`<button class="b sm ok" data-act="dealst" data-id="${esc(d.id)}" data-st="contract">تعاقد</button>`:''}
        ${d.status==='contract'?`<button class="b sm ok" data-act="dealst" data-id="${esc(d.id)}" data-st="done">تم البيع</button>`:''}
      </div></div>`};
  return `<div class="grid"><div class="stat"><b>${nf(ds.length)}</b><span>صفقاتي</span></div>
    <div class="stat"><b>${money(total)}</b><span>قيمة التعاقدات</span></div>
    <div class="stat"><b>${money(comm)}</b><span>عمولاتي</span></div>
    <div class="stat"><b>${money(ds.filter(d=>d.status==='reservation').length)}</b><span>حجوزات</span></div></div>
  <div class="row sp" style="margin:12px 0 8px"><h2 style="margin:0">الصفقات</h2><button class="b sm gold" data-act="newdeal">+ حجز/تعاقد</button></div>
  ${ds.length?ds.map(row).join(''):'<div class="card empty">مفيش صفقات لسه.</div>'}`;
}
function workUnits(){
  const us=S.units.slice().sort((a,b)=>String(a.project||'').localeCompare(String(b.project||'')));
  const row=u=>`<div class="card" style="padding:10px">
    <div class="row sp"><b>${esc(u.project||'—')} ${u.code?'· '+esc(u.code):''}</b><span class="badge" style="color:${UNIT_C[u.status]};border-color:${UNIT_C[u.status]}55">${UNIT_ST[u.status]}</span></div>
    <div class="mut" style="font-size:12.5px;margin-top:4px">${u.area?esc(u.area)+' م · ':''}${money(u.price)} جنيه${u.note?' · '+esc(u.note):''}</div>
    <div class="row" style="margin-top:8px"><button class="b sm" data-act="editunit" data-id="${esc(u.id)}">تعديل</button></div></div>`;
  const av=us.filter(u=>u.status==='available').length;
  return `<div class="grid"><div class="stat"><b>${nf(us.length)}</b><span>وحدات</span></div>
    <div class="stat"><b>${nf(av)}</b><span>متاحة</span></div>
    <div class="stat"><b>${nf(us.filter(u=>u.status==='reserved').length)}</b><span>محجوزة</span></div>
    <div class="stat"><b>${nf(us.filter(u=>u.status==='sold').length)}</b><span>مباعة</span></div></div>
  <div class="row sp" style="margin:12px 0 8px"><h2 style="margin:0">الوحدات</h2><button class="b sm gold" data-act="newunit">+ وحدة</button></div>
  ${us.length?us.map(row).join(''):'<div class="card empty">ضيف وحدات المشاريع عشان تربطها بالحجوزات.</div>'}`;
}

/* ---------- أزرار سريعة ---------- */
function quickBtns(l){
  const wa=waPhone(l.phone);
  if(!wa&&!l.phone)return'';
  const txt=waText(l);
  return `<span class="row" style="gap:4px;flex:0 0 auto">
    ${l.phone?`<a class="b sm" style="padding:4px 8px" href="tel:${esc(l.phone)}" title="اتصال" onclick="event.stopPropagation()">📞</a>`:''}
    ${wa?`<a class="b sm" style="padding:4px 8px" href="https://wa.me/${esc(wa)}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener" title="واتساب" onclick="event.stopPropagation()">💬</a>`:''}
  </span>`;
}
function fillTpl(tpl,l){
  const m=me()||{};
  return String((tpl&&tpl.text)||'').replace(/\{name\}/g,(l&&l.name)||'').replace(/\{project\}/g,(l&&l.project)||'المشروع').replace(/\{me\}/g,m.name||'').replace(/\{company\}/g,(S.company&&S.company.name)||'').replace(/\{when\}/g,'').replace(/\{place\}/g,(l&&l.project)||'');
}
function waText(l){
  const list=(S.settings&&S.settings.templates)||[];
  return fillTpl(list[0]||{text:'أهلاً {name}'},l);
}
function tplModal(id){
  const t=id?S.settings.templates.find(x=>x.id===id):null;
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">${t?'تعديل قالب':'قالب جديد'}</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <label>اسم القالب</label><input id="tp_name" value="${esc(t?t.name:'')}" placeholder="مثال: تفاصيل مشروع">
  <label>نص الرسالة</label><textarea id="tp_text" style="min-height:110px">${esc(t?t.text:'')}</textarea>
  <div class="mut" style="font-size:11.5px;margin-top:6px">متاح: {name} اسم العميل · {project} المشروع · {me} اسمك · {company} الشركة</div>
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="savetpl" data-id="${esc(t?t.id:'')}">حفظ</button>
  ${t?`<button class="b bad sm" data-act="deltpl" data-id="${esc(t.id)}">حذف</button>`:''}</div>`);
}
function saveTpl(id){
  const name=v('tp_name'),text=v('tp_text');
  if(!name||!text){toast('اكتب اسم ونص');return}
  S.settings=S.settings||{templates:[]};
  S.settings.templates=S.settings.templates||[];
  if(id){const t=S.settings.templates.find(x=>x.id===id);if(t){t.name=name;t.text=text}}
  else S.settings.templates.push({id:uid('tpl'),name,text});
  save();closeModal();render();toast('اتحفظ');
}
function delTpl(id){S.settings.templates=S.settings.templates.filter(x=>x.id!==id);save();closeModal();render()}
