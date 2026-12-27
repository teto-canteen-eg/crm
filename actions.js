/* ================= الأفعال ================= */
const v=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
const vRaw=id=>{const e=document.getElementById(id);return e?e.value:''};

function newLeadModal(){
  const m=me();
  openModal(`
  <div class="row sp"><div class="name" style="font-size:17px">ليد جديد</div><button class="b sm gh" data-act="closemodal">✕</button></div>
  <label>الاسم</label><input id="nl_name" placeholder="اسم العميل">
  <label>الموبايل</label><input id="nl_phone" dir="ltr" inputmode="tel" placeholder="01xxxxxxxxx">
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>المشروع</label><input id="nl_proj" placeholder="اسم المشروع"></div>
    <div style="flex:1"><label>المرحلة</label><select id="nl_stage">${STAGES.map(s=>`<option value="${s.k}" ${s.k==='fresh'?'selected':''}>${esc(s.n)}</option>`).join('')}</select></div>
  </div>
  <div class="row" style="gap:8px">
    <div style="flex:1"><label>متابعة يوم</label><input id="nl_fu" type="date"></div>
    <div style="flex:1"><label>المسؤول</label><select id="nl_owner">${users().map(u=>`<option value="${esc(u.id)}" ${u.id===m.id?'selected':''}>${esc(u.name)}</option>`).join('')}</select></div>
  </div>
  <label>كومنت</label><textarea id="nl_comment"></textarea>
  <div class="row" style="margin-top:12px"><button class="b gold" data-act="savenewlead">إضافة الليد</button></div>`);
}

async function createCompany(){
  const name=v('nc_name'),owner=v('nc_owner'),user=v('nc_user').toLowerCase(),pass=v('nc_pass');
  if(!name||!owner||!user||pass.length<6){toast('اكمل البيانات — كلمة السر ٦ حروف على الأقل');return}
  const id=randKey(10).toLowerCase(),key=randKey(22);
  CID=id;CKEY=key;KEY=await deriveKey(id,key);
  S=emptyState(name,id);
  const salt=randKey(12);
  const u={id:uid('u'),name:owner,user,pass:{salt,hash:await hashPass(pass,salt)},role:'owner',createdAt:nowISO(),active:true};
  S.users.push(u);ME=u.id;
  initSnap();track();
  try{
    const row=await sbInsert(id,await enc(S));REV=row.rev;
  }catch(e){toast('مش قادر أنشئ الشركة: '+e.message);return}
  LOC.c[id]={key,name};LOC.c[id].uid=ME;LOC.last=id;saveLoc();
  setHash(id,key);dirty=false;
  renderApp();startSync();
  toast('الشركة اتعملت — انسخ اللينك وابعته للفريق');
  UI.tab='more';render();
}

async function doLogin(){
  const u=v('lg_u').toLowerCase(),p=v('lg_p');
  const user=S.users.find(x=>String(x.user||'').toLowerCase()===u&&x.active!==false);
  if(!user){renderLogin('اسم المستخدم مش موجود');return}
  const h=await hashPass(p,user.pass.salt);
  if(h!==user.pass.hash){renderLogin('كلمة السر غلط');return}
  ME=user.id;LOC.c[CID]=LOC.c[CID]||{};LOC.c[CID].uid=ME;LOC.last=CID;saveLoc();
  setHash(CID,CKEY);
  logAdd('login','دخل النظام');save();
  renderApp();startSync();
}

function logout(){
  if(!confirm('تسجيل الخروج من الجهاز ده؟ البيانات هتفضل محفوظة على السحابة.'))return;
  LOC.c[CID].uid=null;saveLoc();ME=null;S=null;clearInterval(pullT);
  location.hash='';renderLanding();
}

async function openLead(id){leadModal(id)}

async function saveLead(id){
  const l=S.leads.find(x=>x.id===id);if(!l)return;
  const st=v('lm_stage'),fu=v('lm_fu'),proj=v('lm_proj'),cm=vRaw('lm_comment'),no=vRaw('lm_notes');
  const owEl=document.getElementById('lm_owner');
  const oldSt=l.stage;
  l.stage=st;l.followUp=fu||null;l.project=proj;l.comment=cm;l.notes=no;
  if(owEl&&owEl.value!==l.ownerId){const u=userById(owEl.value);l.ownerId=owEl.value;logAdd('assign','أسند ليد '+leadTitle(l)+' لـ '+(u?u.name:''),l.id)}
  if(oldSt!==st){l.lastActionAt=nowISO();logAdd('stage','نقل '+leadTitle(l)+' من '+stg(oldSt).n+' إلى '+stg(st).n,l.id)}
  l.updatedAt=nowISO();
  save();closeModal();render();toast('اتحفظ');
}

function delLead(id){
  if(!confirm('حذف الليد نهائي؟'))return;
  S.leads=S.leads.filter(l=>l.id!==id);
  S.calls=S.calls.filter(c=>c.leadId!==id);
  logAdd('delete','حذف ليد '+id);
  save();closeModal();render();
}

async function logCall(id,outcome){
  const l=S.leads.find(x=>x.id===id);if(!l)return;
  const note=v('lm_callnote');
  S.calls.push({id:uid('c'),leadId:id,userId:ME,at:nowISO(),outcome,note:note||''});
  const map={'مهتم':'interested','مردش':'noanswer','رد':'following'};
  const fresh=['fresh','cold','none'];
  if(map[outcome]&&(fresh.includes(l.stage)||outcome==='مهتم')){l.stage=map[outcome]}
  l.lastActionAt=nowISO();l.updatedAt=nowISO();
  if(note)l.comment=note;
  logAdd('call','مكالمة '+outcome+' — '+leadTitle(l),l.id);
  save();render();leadModal(id);toast('المكالمة اتسجلت');
}

async function saveNewLead(){
  const name=v('nl_name'),phone=v('nl_phone');
  if(!name&&!phone){toast('اكتب اسم أو رقم');return}
  const l={id:uid('l'),name,phone,project:v('nl_proj'),stage:v('nl_stage'),comment:v('nl_comment'),notes:'',followUp:v('nl_fu')||null,ownerId:v('nl_owner')||ME,createdBy:ME,createdAt:nowISO(),updatedAt:nowISO(),lastActionAt:null};
  S.leads.push(l);
  logAdd('new','ضاف ليد '+leadTitle(l),l.id);
  save();closeModal();render();toast('الليد اتضاف');
}

async function saveUser(id){
  const name=v('um_name'),user=v('um_user').toLowerCase(),pass=v('um_pass'),role=v('um_role'),leader=v('um_leader'),phone=v('um_phone');
  if(!name||!user){toast('الاسم واسم المستخدم مطلوبين');return}
  if(S.users.some(u=>u.id!==id&&String(u.user||'').toLowerCase()===user)){toast('اسم المستخدم مستخدم بالفعل');return}
  if(id){
    const u=userById(id);if(!u)return;
    u.name=name;u.user=user;u.role=role;u.leaderId=leader||null;u.phone=phone;u.target=Number(v('um_target')||0);u.updatedAt=nowISO();
    if(pass){if(pass.length<6){toast('كلمة السر ٦ حروف على الأقل');return}const salt=randKey(12);u.pass={salt,hash:await hashPass(pass,salt)}}
    logAdd('user','عدّل بيانات '+name);
  }else{
    if(!pass||pass.length<6){toast('كلمة السر ٦ حروف على الأقل');return}
    const salt=randKey(12);
    S.users.push({id:uid('u'),name,user,pass:{salt,hash:await hashPass(pass,salt)},role,leaderId:leader||null,phone,target:Number(v('um_target')||0),createdAt:nowISO(),active:true});
    logAdd('user','ضاف يوزر '+name+' ('+ROLES[role]+')');
  }
  save();closeModal();render();toast('اتحفظ');
}

function delUser(id){
  const u=userById(id);if(!u)return;
  u.active=u.active===false;
  logAdd('user',(u.active?'فعّل ':'أوقف ')+u.name);
  save();closeModal();render();
}

/* ---------- استيراد ---------- */
function parseRows(text){
  const lines=text.split(/\r?\n/).filter(x=>x.trim());
  if(!lines.length)return [];
  const delim=lines[0].includes('\t')?'\t':(lines[0].includes(';')?';':',');
  const split=line=>{
    const out=[];let cur='',q=false;
    for(let i=0;i<line.length;i++){const ch=line[i];
      if(ch==='"'){if(q&&line[i+1]==='"'){cur+='"';i++}else q=!q}
      else if(ch===delim&&!q){out.push(cur);cur=''}
      else cur+=ch}
    out.push(cur);return out.map(x=>x.trim());
  };
  const rows=lines.map(split);
  const head=rows[0].map(h=>h.toLowerCase());
  const find=(...names)=>{for(const n of names){const i=head.findIndex(h=>h.includes(n));if(i>=0)return i}return -1};
  const iName=find('name','اسم'),iPhone=find('mobile','phone','موبايل','رقم','تليفون'),iStage=find('stage','مرحل'),iProj=find('project','مشروع'),iBroker=find('broker','بروكر','source','مصدر'),iCm=find('comment','كومنت','ملاحظ'),iLast=find('last action','آخر');
  const hasHead=iName>=0||iPhone>=0;
  const body=hasHead?rows.slice(1):rows;
  return body.map(r=>({
    name:iName>=0?(r[iName]||''):(hasHead?'':(r[0]||'')),
    phone:iPhone>=0?(r[iPhone]||''):(hasHead?'':(r[1]||'')),
    stage:iStage>=0?stgByName(r[iStage]):'none',
    project:iProj>=0?(r[iProj]||''):'',
    broker:iBroker>=0?(r[iBroker]||''):'',
    comment:iCm>=0?(r[iCm]||''):'',
    last:iLast>=0?(r[iLast]||''):''
  })).filter(x=>x.name||x.phone);
}

function doImport(){
  const text=vRaw('imp_text');
  const rows=parseRows(text||'');
  if(!rows.length){document.getElementById('imp_out').textContent='مفيش صفوف مقروءة.';return}
  const byName={};users().forEach(u=>{byName[String(u.name).trim().toLowerCase()]=u.id});
  let added=0,dup=0;
  const seen=new Set(S.leads.map(l=>String(l.phone||'').replace(/\D/g,'')));
  rows.forEach(r=>{
    const key=String(r.phone||'').replace(/\D/g,'');
    if(key&&seen.has(key)){dup++;return}
    if(key)seen.add(key);
    const owner=byName[String(r.broker||'').trim().toLowerCase()]||ME;
    S.leads.push({id:uid('l'),name:r.name,phone:r.phone,project:r.project,stage:r.stage||'none',comment:r.comment,notes:'',followUp:null,ownerId:owner,createdBy:ME,createdAt:nowISO(),updatedAt:nowISO(),lastActionAt:r.last||null,source:r.broker||''});
    added++;
  });
  logAdd('import','استورد '+added+' ليد');
  save();closeModal();render();
  toast('اتضاف '+added+' ليد'+(dup?' — تجاهل '+dup+' مكرر':''));
}

function readCsvFile(){
  const f=document.getElementById('imp_file').files[0];
  if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>{document.getElementById('imp_text').value=String(rd.result||'')};
  rd.readAsText(f,'utf-8');
}

/* ---------- توزيع ---------- */
function doAssign(){
  const stage=v('as_stage'),n=Math.max(1,parseInt(v('as_n')||'0',10));
  const sel=[...document.querySelectorAll('#as_users .chip.on')].map(b=>b.dataset.id);
  if(!sel.length){toast('اختار عضو واحد على الأقل');return}
  let pool=S.leads.filter(l=>!l.ownerId&&(stage==='any'||l.stage===stage));
  if(!pool.length)pool=S.leads.filter(l=>stage==='any'||l.stage===stage);
  pool=pool.slice(0,n);
  pool.forEach((l,i)=>{l.ownerId=sel[i%sel.length];l.updatedAt=nowISO();l.lastActionAt=l.lastActionAt||nowISO()});
  logAdd('assign','وزّع '+pool.length+' ليد على '+sel.length+' عضو');
  save();closeModal();render();toast('اتوزع '+pool.length+' ليد');
}

/* ---------- تصدير ---------- */
function download(name,text,type){
  const b=new Blob([text],{type:type||'text/plain;charset=utf-8'});
  const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),2000);
}
function exportCsv(){
  const rows=[['الاسم','الموبايل','المرحلة','المشروع','المسؤول','آخر كومنت','آخر إجراء','متابعة']]
    .concat(visibleLeads().map(l=>{const u=userById(l.ownerId);return [l.name,l.phone,stg(l.stage).n,l.project,u?u.name:'',l.comment,l.lastActionAt||'',l.followUp||'']}));
  const csv='\ufeff'+rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');
  download('leads-'+dayISO()+'.csv',csv,'text/csv;charset=utf-8');
}

/* ---------- التفاعل ---------- */
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-act]');
  if(!t)return;
  const act=t.dataset.act;
  if(act==='backdrop'){if(e.target===t)closeModal();return}
  if(t.tagName==='A'&&t.getAttribute('href')&&t.getAttribute('href').startsWith('http'))return;
  switch(act){
    case 'tab':UI.tab=t.dataset.tab;UI.member=null;renderApp();break;
    case 'work':UI.work=t.dataset.w;render();break;
    case 'rep':UI.rep=t.dataset.r;UI.member=null;render();break;
    case 'newtask':taskModal(t.dataset.lead||null);break;
    case 'savetask':saveTask();break;
    case 'toggletask':taskDone(t.dataset.id);break;
    case 'deltask':delTask(t.dataset.id);break;
    case 'newviewing':viewingModal(t.dataset.lead||null);break;
    case 'saveviewing':saveViewing();break;
    case 'viewingst':setViewing(t.dataset.id,t.dataset.st);break;
    case 'newdeal':dealModal(t.dataset.lead||null);break;
    case 'savedeal':saveDeal();break;
    case 'dealst':setDealStatus(t.dataset.id,t.dataset.st);break;
    case 'newunit':unitModal(null);break;
    case 'editunit':unitModal(t.dataset.id);break;
    case 'saveunit':saveUnit(t.dataset.id||null);break;
    case 'delunit':delUnit(t.dataset.id);break;
    case 'newtpl':tplModal(null);break;
    case 'edittpl':tplModal(t.dataset.id);break;
    case 'savetpl':saveTpl(t.dataset.id||null);break;
    case 'deltpl':delTpl(t.dataset.id);break;
    case 'watpl':{const l2=S.leads.find(x=>x.id===t.dataset.id);if(!l2)break;const sel=document.getElementById('lm_tpl');const tpl=((S.settings&&S.settings.templates)||[]).find(x=>x.id===(sel&&sel.value))||((S.settings&&S.settings.templates)||[])[0];const wa2=waPhone(l2.phone);if(!wa2){toast('مفيش رقم');break}window.open('https://wa.me/'+wa2+'?text='+encodeURIComponent(fillTpl(tpl,l2)),'_blank');break}
    case 'openmember':UI.member=t.dataset.id;UI.period='7';UI.rep='team';render();break;
    case 'backteam':UI.member=null;UI.rep='team';render();break;
    case 'stagefilter':UI.st=t.dataset.st;render();break;
    case 'sorttoggle':UI.sort=UI.sort==='last'?'name':'last';render();break;
    case 'period':UI.period=t.dataset.p;render();break;
    case 'ownfilter':UI.own=t.value;render();break;
    case 'openlead':leadModal(t.dataset.id);break;
    case 'newlead':newLeadModal();break;
    case 'savenewlead':saveNewLead();break;
    case 'savelead':saveLead(t.dataset.id);break;
    case 'dellead':delLead(t.dataset.id);break;
    case 'logcall':logCall(t.dataset.id,t.dataset.oc);break;
    case 'closemodal':closeModal();break;
    case 'login':doLogin();break;
    case 'logout':logout();break;
    case 'createco':createCompany();break;
    case 'openco':{const id=t.dataset.id;const c=LOC.c[id];if(c&&c.key){CID=id;CKEY=c.key;location.hash='#/c/'+id+'/'+c.key;boot()}break}
    case 'joinlink':{const raw=v('join_link');const m=raw.match(/#\/c\/([A-Za-z0-9]+)\/([A-Za-z0-9]+)/);if(!m){toast('اللينك مش صح');return}location.hash='#/c/'+m[1]+'/'+m[2];boot();break}
    case 'home':location.hash='';renderLanding();break;
    case 'adduser':userModal(null);break;
    case 'edituser':userModal(t.dataset.id);break;
    case 'saveuser':saveUser(t.dataset.id||null);break;
    case 'deluser':delUser(t.dataset.id);break;
    case 'import':importModal();break;
    case 'doimport':doImport();break;
    case 'assign':assignModal();break;
    case 'astoggle':{const on=t.classList.toggle('on');t.dataset.on=on?'1':'0';break}
    case 'doassign':doAssign();break;
    case 'copy':{try{await navigator.clipboard.writeText(t.dataset.txt);toast('اتنسخ')}catch(err){toast('انسخه يدوي من المربع')}break}
    case 'share':{const txt=t.dataset.txt;if(navigator.share){navigator.share({title:'لينك الشركة',text:txt}).catch(()=>{})}else{try{await navigator.clipboard.writeText(txt);toast('اتنسخ — ابعته للفريق')}catch(err){toast('انسخه يدوي')}}break}
    case 'syncnow':syncNow(true);toast('بيزامن…');break;
    case 'exportcsv':exportCsv();break;
    case 'exportjson':download('crm-'+CID+'-'+dayISO()+'.json',JSON.stringify(S,null,1),'application/json');break;
  }
});

document.addEventListener('input',e=>{
  if(e.target.id==='lq'){UI.q=e.target.value;const pos=e.target.selectionStart;render();const el=document.getElementById('lq');if(el){el.focus();el.setSelectionRange(pos,pos)}}
});
document.addEventListener('change',e=>{
  if(e.target.id==='ownfilter'){UI.own=e.target.value;render()}
  if(e.target.id==='imp_file'){readCsvFile()}
});
