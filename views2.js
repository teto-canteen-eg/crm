/* ================= الشاشات (٢) ================= */
function statFor(uid,days){
  const since=Date.now()-days*864e5;
  const cs=S.calls.filter(c=>c.userId===uid&&new Date(c.at).getTime()>=since);
  const answered=cs.filter(c=>c.outcome==='رد'||c.outcome==='مهتم').length;
  const interested=cs.filter(c=>c.outcome==='مهتم').length;
  const ls=S.leads.filter(l=>l.ownerId===uid);
  const t=dayISO();
  const due=ls.filter(l=>l.followUp&&l.followUp<=t&&l.stage!=='done').length;
  const last=[].concat(cs.map(c=>c.at),S.log.filter(x=>x.userId===uid).map(x=>x.at)).sort().pop();
  return {calls:cs.length,answered,interested,leads:ls.length,due,last:last||null};
}

function viewTeam(){
  const m=me();
  const ids=m.role==='owner'?users().map(u=>u.id):[m.id].concat(users().filter(u=>u.leaderId===m.id).map(u=>u.id));
  const rows=ids.map(id=>{
    const u=userById(id);if(!u)return'';
    const s=statFor(id,7);
    const today=callsToday(id);
    const st={};S.leads.filter(l=>l.ownerId===id).forEach(l=>st[l.stage]=(st[l.stage]||0)+1);
    return `<div class="mem" data-act="openmember" data-id="${esc(id)}">
      <div class="av">${esc((u.name||'?').slice(0,2))}</div>
      <div style="flex:1;min-width:0">
        <div class="name">${esc(u.name)} ${id===m.id?'<span class="pill">أنا</span>':''}</div>
        <div class="mut" style="font-size:12px">${ROLES[u.role]} · ${nf(s.calls)} مكالمة (٧ أيام) · ${nf(s.leads)} ليد</div>
        <div class="mut" style="font-size:11.5px;margin-top:3px">${s.last?'آخر نشاط '+fmtDT(s.last):'مفيش نشاط'}</div>
        ${u.target?`<div class="bar" style="margin-top:5px"><i style="width:${Math.min(100,Math.round(monthSales(id)/u.target*100))}%"></i></div><div class="mut" style="font-size:10.5px">${money(monthSales(id))} من ${money(u.target)} تارجت الشهر</div>`:''}
      </div>
      <div style="text-align:center">
        <div style="color:var(--gold);font-weight:700">${nf(today)}</div>
        <div class="mut" style="font-size:10.5px">النهارده</div>
      </div>
    </div>`;
  }).join('');
  return `
  <div class="grid">
    <div class="stat"><b>${nf(users().length)}</b><span>أعضاء الفريق</span></div>
    <div class="stat"><b>${nf(S.calls.filter(c=>dayISO(c.at)===dayISO()).length)}</b><span>مكالمات الشركة النهارده</span></div>
    <div class="stat"><b>${nf(S.leads.length)}</b><span>كل الليدز</span></div>
    <div class="stat"><b>${nf(S.leads.filter(l=>l.followUp&&l.followUp<=dayISO()&&l.stage!=='done').length)}</b><span>متابعات مستحقة</span></div>
  </div>
  <h2>🧑‍💼 الفريق — اضغط على أي حد تشوف شغله</h2>
  ${rows||'<div class="card empty">مفيش أعضاء.</div>'}
  ${m.role==='owner'?'<div class="row" style="margin-top:10px"><button class="b gold" data-act="adduser">+ إضافة يوزر للشركة</button></div>':''}`;
}

function viewMember(){
  const m=me(),u=userById(UI.member);
  if(!u)return '<div class="card empty">العضو مش موجود.</div>';
  const p=UI.period||'7';
  const days=p==='today'?1:Number(p);
  const s=statFor(u.id,days);
  const leads=S.leads.filter(l=>l.ownerId===u.id);
  const calls=S.calls.filter(c=>c.userId===u.id).sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,30);
  const feed=S.log.filter(x=>x.userId===u.id).slice(0,30);
  const st={};leads.forEach(l=>st[l.stage]=(st[l.stage]||0)+1);
  const stageHTML=STAGES.filter(x=>st[x.k]).map(x=>`<span class="badge" style="color:${x.c};border-color:${x.c}44;background:${x.c}14">${esc(x.n)} ${nf(st[x.k])}</span>`).join(' ')||'<span class="mut">مفيش ليدز</span>';
  return `
  <div class="row sp" style="margin-bottom:10px"><button class="b sm" data-act="backteam">‹ الفريق</button>
    <span class="mut" style="font-size:12px">${ROLES[u.role]}</span></div>
  <div class="card">
    <div class="row"><div class="av">${esc((u.name||'?').slice(0,2))}</div><div><div class="name">${esc(u.name)}</div><div class="mut" style="font-size:12px">@${esc(u.user||'')} ${u.phone?'· '+esc(u.phone):''}</div></div></div>
    <div class="chips" style="margin-top:10px">
      ${[['today','النهارده'],['7','٧ أيام'],['30','٣٠ يوم']].map(x=>`<button class="chip ${UI.period===x[0]?'on':''}" data-act="period" data-p="${x[0]}">${x[1]}</button>`).join('')}
    </div>
  </div>
  <div class="grid">
    <div class="stat"><b>${nf(s.calls)}</b><span>مكالمات</span></div>
    <div class="stat"><b>${nf(s.answered)}</b><span>رد</span></div>
    <div class="stat"><b>${nf(s.interested)}</b><span>مهتم</span></div>
    <div class="stat"><b>${nf(s.leads)}</b><span>ليدز</span></div>
  </div>
  <h2>📊 توزيع مراحل ليدزه</h2>
  <div class="card">${stageHTML}</div>
  <h2>📞 آخر مكالماته</h2>
  <div class="card">${calls.length?calls.map(c=>{const l=S.leads.find(x=>x.id===c.leadId);return `<div class="kv"><div><b>${esc(l?leadTitle(l):'—')}</b> <span class="mut" style="font-size:12px">${esc(c.outcome||'')}</span>${c.note?`<div class="mut" style="font-size:12px">${esc(c.note)}</div>`:''}</div><span class="mut" style="font-size:11px;white-space:nowrap">${fmtDT(c.at)}</span></div>`}).join(''):'<div class="empty">مفيش مكالمات في الفترة دي.</div>'}</div>
  <h2>👥 ليدزه (${nf(leads.length)})</h2>
  ${leads.slice(0,40).map(l=>leadCard(l,false)).join('')||'<div class="card empty">مفيش ليدز مسندة ليه.</div>'}
  <h2>🕒 سجل نشاطه</h2>
  <div class="card">${feed.length?feed.map(x=>`<div class="feed"><span class="t">${fmtDT(x.at)}</span><div style="flex:1">${esc(x.text)}</div></div>`).join(''):'<div class="empty">مفيش نشاط.</div>'}</div>`;
}

function viewReports(){
  const m=me();
  if(isBoss()&&UI.rep==='team')return viewTeam();
  const p=UI.period||'7';
  const days=p==='today'?1:Number(p);
  const since=Date.now()-days*864e5;
  const scope=m.role==='owner'?S.leads:visibleLeads();
  const cs=S.calls.filter(c=>new Date(c.at).getTime()>=since&&(m.role==='owner'||teamIds().includes(c.userId)));
  const answered=cs.filter(c=>c.outcome==='رد'||c.outcome==='مهتم').length;
  const interested=cs.filter(c=>c.outcome==='مهتم').length;
  const rate=cs.length?Math.round(answered/cs.length*100):0;
  const newLeads=scope.filter(l=>new Date(l.createdAt||0).getTime()>=since).length;
  const ids=m.role==='owner'?users().map(u=>u.id):teamIds();
  const rows=ids.map(id=>{const u=userById(id);if(!u)return'';const s=statFor(id,days);return `<tr><td>${esc(u.name)}</td><td>${nf(s.calls)}</td><td>${nf(s.answered)}</td><td>${nf(s.interested)}</td><td>${nf(s.leads)}</td><td>${nf(s.due)}</td></tr>`}).join('');
  const st={};scope.forEach(l=>st[l.stage]=(st[l.stage]||0)+1);
  const max=Math.max(1,...Object.values(st));
  const funnel=STAGES.map(s=>{const n=st[s.k]||0;return `<div style="margin-bottom:7px"><div class="row sp" style="font-size:12.5px"><span>${esc(s.n)}</span><b>${nf(n)}</b></div><div class="bar"><i style="width:${Math.round(n/max*100)}%;background:${s.c}"></i></div></div>`}).join('');
  return `
  ${isBoss()?`<div class="chips" style="margin-bottom:8px"><button class="chip ${UI.rep!=='team'?'on':''}" data-act="rep" data-r="sum">ملخص</button><button class="chip ${UI.rep==='team'?'on':''}" data-act="rep" data-r="team">الفريق</button></div>`:''}
  <div class="chips" style="margin-bottom:10px">${[['today','النهارده'],['7','٧ أيام'],['30','٣٠ يوم']].map(x=>`<button class="chip ${UI.period===x[0]?'on':''}" data-act="period" data-p="${x[0]}">${x[1]}</button>`).join('')}</div>
  <div class="grid">
    <div class="stat"><b>${nf(cs.length)}</b><span>مكالمات</span></div>
    <div class="stat"><b>${nf(answered)}</b><span>رد</span></div>
    <div class="stat"><b>${nf(interested)}</b><span>مهتم</span></div>
    <div class="stat"><b>${nf(rate)}%</b><span>نسبة الرد</span></div>
  </div>
  <div class="grid" style="margin-top:8px">
    <div class="stat"><b>${nf(scope.length)}</b><span>إجمالي الليدز</span></div>
    <div class="stat"><b>${nf(newLeads)}</b><span>ليدز جديدة في الفترة</span></div>
    <div class="stat"><b>${nf(scope.filter(l=>l.stage==='done').length)}</b><span>Done deal</span></div>
    <div class="stat"><b>${nf(scope.filter(l=>l.stage==='reservation').length)}</b><span>Reservation</span></div>
  </div>
  ${m.role!=='broker'?`<h2>👥 تقرير كل واحد</h2><div class="card" style="overflow:auto"><table class="tbl"><tr><th>العضو</th><th>مكالمات</th><th>رد</th><th>مهتم</th><th>ليدز</th><th>متابعات</th></tr>${rows}</table></div>`:''}
  <h2>📊 المراحل</h2>
  <div class="card">${funnel}</div>
  <div class="row" style="margin-top:10px"><button class="b" data-act="exportcsv">⬇️ تصدير CSV</button></div>`;
}

function viewMore(){
  const m=me();
  const link=location.origin+location.pathname+'#/c/'+CID+'/'+CKEY;
  const us=users().map(u=>`<div class="kv"><div><b>${esc(u.name)}</b> <span class="mut" style="font-size:12px">@${esc(u.user||'')} · ${ROLES[u.role]}</span></div>
    ${m.role==='owner'&&u.id!==m.id?`<span class="row" style="gap:6px"><button class="b sm" data-act="edituser" data-id="${esc(u.id)}">تعديل</button></span>`:''}</div>`).join('');
  return `
  <h2>🔗 لينك الشركة</h2>
  <div class="card">
    <div class="linkbox">${esc(link)}</div>
    <div class="row" style="margin-top:8px"><button class="b gold" data-act="copy" data-txt="${esc(link)}">📋 نسخ اللينك</button>
    <button class="b" data-act="share" data-txt="${esc(link)}">مشاركة</button></div>
    <div class="mut" style="font-size:12px;margin-top:8px">ابعت اللينك ده لأي حد في الشركة. كل واحد بيدخل باسم المستخدم وكلمة السر بتاعته.</div>
  </div>
  ${m.role==='owner'?`<h2>👥 يوزرات الشركة</h2><div class="card">${us}<div class="row" style="margin-top:8px"><button class="b gold" data-act="adduser">+ إضافة يوزر</button></div></div>`:''}
  ${isBoss()?`<h2>📥 الليدز</h2><div class="card"><div class="row"><button class="b" data-act="import">⬇️ استيراد من إكسل/CSV</button><button class="b" data-act="assign">👥 توزيع ليدز</button></div></div>`:''}
  <h2>💬 قوالب الواتساب</h2>
  <div class="card">
    ${((S.settings&&S.settings.templates)||[]).map(t=>`<div class="kv"><div><b>${esc(t.name)}</b><div class="mut" style="font-size:11.5px;white-space:pre-wrap">${esc(t.text).slice(0,90)}…</div></div>${isBoss()?`<button class="b sm" data-act="edittpl" data-id="${esc(t.id)}">تعديل</button>`:''}</div>`).join('')}
    ${isBoss()?'<div class="row" style="margin-top:8px"><button class="b" data-act="newtpl">+ قالب جديد</button></div>':'<div class="mut" style="font-size:11.5px;margin-top:6px">التعديل متاح للمالك والتيم ليدر.</div>'}
  </div>
  <h2>⚙️ الجهاز</h2>
  <div class="card">
    <div class="kv"><span>الحساب</span><b>${esc(m.name)} — ${ROLES[m.role]}</b></div>
    <div class="kv"><span>المزامنة</span><span id="sy2" class="mut">شغالة</span></div>
    <div class="row" style="margin-top:10px"><button class="b" data-act="syncnow">🔄 زامن دلوقتي</button><button class="b" data-act="exportjson">💾 نسخة احتياطية</button><button class="b bad" data-act="logout">خروج</button></div>
  </div>
  <div class="mut" style="text-align:center;font-size:11.5px;margin:18px 0">منصة الشركات · نسخة ١</div>`;
}

/* ---------- المودالات ---------- */
function closeModal(){document.getElementById('modal').innerHTML=''}
function openModal(html){document.getElementById('modal').innerHTML=`<div class="ov" data-act="backdrop"><div class="md">${html}</div></div>`}

function leadModal(id){
  const l=S.leads.find(x=>x.id===id);
  if(!l){toast('الليد مش موجود');return}
  const calls=S.calls.filter(c=>c.leadId===id).sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,8);
  const wa=waPhone(l.phone);
  const owners=isBoss()?`<label>مسؤول الليد</label><select id="lm_owner">${users().map(u=>`<option value="${esc(u.id)}" ${l.ownerId===u.id?'selected':''}>${esc(u.name)}</option>`).join('')}</select>`:'';
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">${esc(leadTitle(l))}</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <div class="ph" style="direction:ltr;text-align:right;color:var(--blue);margin:4px 0 10px">${esc(l.phone||'')}</div>
  <div class="row" style="margin-bottom:6px">
    ${l.phone?`<a class="b sm gold" href="tel:${esc(l.phone)}" onclick="event.stopPropagation()">📞 اتصال</a>`:''}
    ${wa?`<a class="b sm ok" href="https://wa.me/${esc(wa)}?text=${encodeURIComponent(waText(l))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">💬 واتساب</a>`:''}
    <span class="badge" style="color:${stg(l.stage).c};border-color:${stg(l.stage).c}55">${esc(stg(l.stage).n)}</span>
  </div>
  <div class="row" style="gap:6px;margin-bottom:8px">
    <button class="b sm" data-act="newtask" data-lead="${esc(l.id)}">✅ مهمة</button>
    <button class="b sm" data-act="newviewing" data-lead="${esc(l.id)}">📍 معاينة</button>
    <button class="b sm" data-act="newdeal" data-lead="${esc(l.id)}">💰 حجز/تعاقد</button>
  </div>
  <label>قالب الواتساب</label>
  <div class="row" style="gap:6px"><select id="lm_tpl" style="flex:1">${((S.settings&&S.settings.templates)||[]).map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select>
  <button class="b sm" data-act="watpl" data-id="${esc(l.id)}">إرسال بالقالب</button></div>
  <label>المرحلة</label>
  <select id="lm_stage">${STAGES.map(s=>`<option value="${s.k}" ${l.stage===s.k?'selected':''}>${esc(s.n)}</option>`).join('')}</select>
  <div class="row" style="gap:8px;margin-top:8px">
    <div style="flex:1"><label>متابعة يوم</label><input id="lm_fu" type="date" value="${esc(l.followUp||'')}"></div>
    <div style="flex:1"><label>المشروع</label><input id="lm_proj" value="${esc(l.project||'')}"></div>
  </div>
  <label>آخر كومنت</label><textarea id="lm_comment">${esc(l.comment||'')}</textarea>
  <label>ملاحظاتي</label><textarea id="lm_notes">${esc(l.notes||'')}</textarea>
  ${owners}
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="savelead" data-id="${esc(l.id)}">حفظ</button>
    <button class="b bad sm" data-act="dellead" data-id="${esc(l.id)}">حذف</button></div>
  <h3>تسجيل مكالمة</h3>
  <div class="chips">${OUTCOMES.map(o=>`<button class="chip" data-act="logcall" data-id="${esc(l.id)}" data-oc="${esc(o[0])}">${o[1]}</button>`).join('')}</div>
  <label style="margin-top:8px">ملاحظة المكالمة (اختياري)</label><input id="lm_callnote" placeholder="مثال: طلب يبعت الأسعار">
  <h3>آخر المكالمات</h3>
  <div>${calls.length?calls.map(c=>{const u=userById(c.userId);return `<div class="kv"><div><b>${esc(c.outcome||'')}</b> <span class="mut" style="font-size:12px">${esc(u?u.name:'')}</span>${c.note?`<div class="mut" style="font-size:12px">${esc(c.note)}</div>`:''}</div><span class="mut" style="font-size:11px;white-space:nowrap">${fmtDT(c.at)}</span></div>`}).join(''):'<div class="mut" style="font-size:13px">مفيش مكالمات لسه.</div>'}</div>
  <h3>سجل الليد</h3>
  <div>${S.log.filter(x=>x.leadId===id).slice(0,15).map(x=>{const u=userById(x.userId);return `<div class="feed"><span class="t">${fmtDT(x.at)}</span><div style="flex:1">${esc(x.text)} <span class="mut" style="font-size:11px">${esc(u?u.name:'')}</span></div></div>`}).join('')||'<div class="mut" style="font-size:13px">مفيش سجل.</div>'}</div>
  <div class="row" style="margin-top:12px"><button class="b" data-act="closemodal">إغلاق</button></div>`);
}

function userModal(id){
  const u=id?userById(id):null;
  const leaders=users().filter(x=>x.role!=='broker'||x.id===(u&&u.leaderId));
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">${u?'تعديل يوزر':'يوزر جديد'}</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <label>الاسم</label><input id="um_name" value="${esc(u?u.name:'')}">
  <label>اسم المستخدم (للدخول)</label><input id="um_user" dir="ltr" value="${esc(u?u.user:'')}">
  <label>${u?'كلمة سر جديدة (اتركها فاضية لو مش هتتغير)':'كلمة السر'}</label><input id="um_pass" type="password">
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>الدور</label><select id="um_role">
      ${Object.keys(ROLES).map(r=>`<option value="${r}" ${u&&u.role===r?'selected':''}>${ROLES[r]}</option>`).join('')}
    </select></div>
    <div style="flex:1"><label>التيم ليدر (للبروكر)</label><select id="um_leader"><option value="">—</option>
      ${users().filter(x=>x.role!=='broker').map(x=>`<option value="${esc(x.id)}" ${u&&u.leaderId===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}
    </select></div>
  </div>
  <label>الموبايل</label><input id="um_phone" dir="ltr" value="${esc(u?u.phone:'')}">
  <label>تارجت الشهر (قيمة مبيعات بالجنيه)</label><input id="um_target" type="number" inputmode="numeric" value="${u&&u.target?u.target:''}">
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="saveuser" data-id="${esc(u?u.id:'')}">حفظ</button>
  ${u&&u.role!=='owner'?`<button class="b bad sm" data-act="deluser" data-id="${esc(u.id)}">${u.active===false?'تفعيل':'إيقاف'}</button>`:''}</div>`);
}

function importModal(){
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">استيراد ليدز</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <div class="mut" style="font-size:12.5px;line-height:1.7">الصق صفوف من إكسل (اسم، موبايل، مرحلة، مشروع، بروكر، كومنت) أو اختار ملف CSV. الأعمدة بتتعرّف من العناوين: name / mobile / stage / project / broker / comment / last action.</div>
  <label>اختيار ملف CSV</label><input id="imp_file" type="file" accept=".csv,text/csv">
  <label>أو الصق هنا</label><textarea id="imp_text" style="min-height:120px" placeholder="الاسم	الموبايل	المرحلة	المشروع"></textarea>
  <div class="row" style="margin-top:10px"><button class="b gold" data-act="doimport">استورد</button></div>
  <div id="imp_out" class="mut" style="font-size:12.5px;margin-top:8px"></div>`);
}

function assignModal(){
  const t=dayISO();
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">توزيع ليدز على الفريق</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <div class="mut" style="font-size:12.5px">هيتم توزيع ليدز مش مسندة لأي حد (أو حسب المرحلة) بالتساوي على الأعضاء المختارين.</div>
  <label>المرحلة</label><select id="as_stage"><option value="any">كل المراحل</option>${STAGES.map(s=>`<option value="${s.k}">${esc(s.n)}</option>`).join('')}</select>
  <label>عدد الليدز</label><input id="as_n" type="number" value="50" min="1">
  <label>الأعضاء</label><div class="chips" id="as_users">${users().map(u=>`<button class="chip on" data-act="astoggle" data-id="${esc(u.id)}" data-on="1">${esc(u.name)}</button>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="doassign">وزّع</button></div>`);
}
