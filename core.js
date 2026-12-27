/* ================= منصة الشركات — النواة ================= */
const SB_URL='https://oabswerasgqvzeldycoz.supabase.co';
const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hYnN3ZXJhc2dxdnplbGR5Y296Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzODkyNTUsImV4cCI6MjExMzk2NTI1NX0.Ru1qechmM9uFb-tEtpc7aQ8hovrNMhOj0uiXxM4h8Go';
const TB='crm_companies';
const LS='crm_v1';
const STAGES=[
 {k:'fresh',n:'Fresh',c:'#4da3ff'},
 {k:'cold',n:'Cold Calls',c:'#8b97a8'},
 {k:'noanswer',n:'1st call no answer',c:'#b07cff'},
 {k:'following',n:'Following',c:'#d4a84b'},
 {k:'interested',n:'Interested',c:'#3ecf8e'},
 {k:'aftermeeting',n:'Follow after meeting',c:'#2ec4b6'},
 {k:'meeting',n:'Meeting',c:'#ffa94d'},
 {k:'potential',n:'Potential',c:'#ffd43b'},
 {k:'reservation',n:'Reservation',c:'#f06595'},
 {k:'done',n:'Done deal',c:'#37b24d'},
 {k:'cancel',n:'Cancellation',c:'#ff6b6b'},
 {k:'none',n:'بدون مرحلة',c:'#6c7a89'}
];
const OUTCOMES=[['رد','✅ رد','answered'],['مردش','📵 مردش','noanswer'],['مشغول','⏳ مشغول',''],['مهتم','🔥 مهتم','interested'],['مش مهتم','❌ مش مهتم',''],['رقم غلط','⚠️ رقم غلط','']];
const ROLES={owner:'مالك',leader:'تيم ليدر',broker:'بروكر'};
const COLS=['users','leads','calls','log','tasks','viewings','deals','units'];
const stg=k=>STAGES.find(s=>s.k===k)||STAGES[STAGES.length-1];
const stgByName=n=>{const t=String(n||'').trim().toLowerCase();const f=STAGES.find(s=>s.n.toLowerCase()===t);return f?f.k:'none'};

/* ---------- state ---------- */
let LOC=loadLoc();
let CID=null,CKEY=null,KEY=null,S=null,REV=0,ME=null;
let UI={tab:'today',q:'',st:'all',own:'all',sort:'last',period:'7',member:null,admin:false};
let syncing=false,dirty=false,pushT=null,snap={},pullT=null;

/* ---------- utils ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>(p||'x')+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
const nowISO=()=>new Date().toISOString();
const dayISO=(d)=>new Date(d||Date.now()).toISOString().slice(0,10);
const nf=n=>Number(n||0).toLocaleString('en-US');
const fmtD=d=>{if(!d)return'';const x=new Date(d);if(isNaN(x))return'';return x.toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'short'})};
const fmtDT=d=>{if(!d)return'';const x=new Date(d);if(isNaN(x))return'';return x.toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'short'})+' · '+x.toLocaleTimeString('ar-EG-u-nu-latn',{hour:'2-digit',minute:'2-digit'})};
const daysAgo=ts=>Math.floor((Date.now()-new Date(ts).getTime())/86400000);
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2200)}
function waPhone(p){let d=String(p||'').replace(/[^\d]/g,'');if(!d)return'';if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='20'+d.slice(1);if(d.length===10&&d.startsWith('1'))d='20'+d;return d}

/* ---------- local ---------- */
function loadLoc(){try{const o=JSON.parse(localStorage.getItem(LS)||'{}');return {c:o.c||{},last:o.last||null}}catch(e){return {c:{},last:null}}}
function saveLoc(){try{localStorage.setItem(LS,JSON.stringify(LOC))}catch(e){}}

/* ---------- crypto ---------- */
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const unb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function deriveKey(id,secret){
  const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:new TextEncoder().encode('crm-v1:'+id),iterations:120000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function enc(obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},KEY,new TextEncoder().encode(JSON.stringify(obj)));return JSON.stringify({v:1,iv:b64(iv),ct:b64(new Uint8Array(ct))})}
async function dec(txt){const o=JSON.parse(txt);if(!o.ct)return null;const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},KEY,unb64(o.ct));return JSON.parse(new TextDecoder().decode(pt))}
async function hashPass(pass,salt){
  const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},km,256);
  return b64(new Uint8Array(bits));
}
function randKey(n){const a='abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';const b=crypto.getRandomValues(new Uint8Array(n));for(let i=0;i<n;i++)s+=a[b[i]%a.length];return s}

function defaultTemplates(){
  return [
    {id:'t1',name:'تفاصيل مشروع',text:'أهلاً {name}، معاك {me} من {company}. مشروع {project} فيه وحدات متاحة وأسعار كويسة — تحب أبعتلك التفاصيل؟'},
    {id:'t2',name:'تحديد ميعاد',text:'أهلاً {name}، بتابع معاك بخصوص {project}. تحب نحدد ميعاد تشوف الوحدة على الطبيعة؟'},
    {id:'t3',name:'تذكير ميعاد',text:'فاكر ميعادنا {when} في {place}. مستني تأكيدك يا {name}.'}
  ];
}

/* ---------- store ---------- */
function emptyState(name,id){
  return {v:1,company:{id,name,createdAt:nowISO()},users:[],leads:[],calls:[],log:[],tasks:[],viewings:[],deals:[],units:[],settings:{templates:defaultTemplates()},u:{},del:{}};
}
async function sbGet(id){
  const r=await fetch(`${SB_URL}/rest/v1/${TB}?id=eq.${encodeURIComponent(id)}&select=payload,rev`,{headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY},cache:'no-store'});
  if(!r.ok)throw new Error('http '+r.status);
  const a=await r.json();
  return a.length?a[0]:null;
}
async function sbPatch(id,rev,payload){
  const r=await fetch(`${SB_URL}/rest/v1/${TB}?id=eq.${encodeURIComponent(id)}&rev=eq.${rev}`,{
    method:'PATCH',
    headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'Content-Type':'application/json',Prefer:'return=representation'},
    body:JSON.stringify({payload,rev:rev+1})});
  if(!r.ok)throw new Error('http '+r.status);
  const a=await r.json();
  return a.length?a[0]:null;
}
async function sbInsert(id,payload){
  const r=await fetch(`${SB_URL}/rest/v1/${TB}`,{
    method:'POST',
    headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'Content-Type':'application/json',Prefer:'return=representation'},
    body:JSON.stringify({id,payload,rev:1})});
  if(!r.ok){const t=await r.text();throw new Error(t||('http '+r.status))}
  const a=await r.json();
  return a[0];
}

/* ---------- merge ---------- */
function initSnap(){snap={};COLS.forEach(c=>(S[c]||[]).forEach(r=>snap[r.id]=JSON.stringify(r)))}
function track(){
  const now=Date.now(),seen={};
  COLS.forEach(c=>{(S[c]||[]).forEach(r=>{seen[r.id]=1;const t=JSON.stringify(r);if(snap[r.id]!==t){S.u[r.id]=now;snap[r.id]=t;delete S.del[r.id]}})});
  Object.keys(snap).forEach(id=>{if(!seen[id]){S.del[id]=now;delete snap[id];delete S.u[id]}});
}
const sig=o=>{const ids=[];COLS.forEach(c=>(o[c]||[]).forEach(r=>ids.push(r.id+':'+((o.u||{})[r.id]||0))));return ids.sort().join(',')+'|'+Object.keys(o.del||{}).sort().join(',')};
function merge(R){
  const before=sig(S);
  if(!R)return{changedLocal:false,needPush:true};
  const del=Object.assign({},S.del);Object.keys(R.del||{}).forEach(id=>{del[id]=Math.max(del[id]||0,R.del[id])});
  const nu={},cols={};
  COLS.forEach(c=>{
    const m=new Map();
    (S[c]||[]).forEach(r=>m.set(r.id,{r,u:S.u[r.id]||0}));
    (R[c]||[]).forEach(r=>{const u=(R.u||{})[r.id]||0;const e=m.get(r.id);if(!e||u>e.u)m.set(r.id,{r,u})});
    const out=[];m.forEach((e,id)=>{if((del[id]||0)>e.u)return;out.push(e.r);nu[id]=e.u});
    cols[c]=out;
  });
  const cut=Date.now()-90*864e5;Object.keys(del).forEach(id=>{if(del[id]<cut)delete del[id]});
  COLS.forEach(c=>S[c]=cols[c]);S.u=nu;S.del=del;initSnap();
  const after=sig(S);
  return {changedLocal:after!==before,needPush:after!==sig(R)};
}

/* ---------- sync ---------- */
function setSy(k){const e=$('#sy');if(!e)return;e.textContent={ok:'☁️ متزامن',sync:'⏳ بيزامن',off:'⚠️ مفيش نت',bad:'🔒'}[k]||''}
function save(){
  track();
  dirty=true;
  if(KEY){clearTimeout(pushT);pushT=setTimeout(()=>syncNow(true),1200)}
}
async function syncNow(doPush){
  if(!KEY||!CID)return;
  if(syncing)return;
  syncing=true;setSy('sync');
  try{
    const row=await sbGet(CID);
    if(!row){setSy('off');return}
    REV=row.rev;
    let R=null;
    try{R=await dec(row.payload)}catch(e){setSy('bad');return}
    const m=merge(R);
    if(m.changedLocal){
      const busy=document.querySelector('#modal .ov')||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'');
      if(!busy)render();
    }
    if(doPush||m.needPush||dirty){
      dirty=false;
      const ok=await sbPatch(CID,REV,await enc(S));
      if(!ok){dirty=true;setSy('off');syncing=false;setTimeout(()=>syncNow(true),2500);return}
      REV=REV+1;
    }
    setSy('ok');
  }catch(e){setSy('off')}
  finally{syncing=false}
}
function startSync(){
  clearInterval(pullT);
  pullT=setInterval(()=>{if(document.visibilityState==='visible')syncNow(false)},20000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow(false)});
}

/* ---------- helpers on data ---------- */
const users=()=>S.users.filter(u=>u.active!==false);
const userById=id=>S.users.find(u=>u.id===id);
const me=()=>userById(ME);
const isBoss=()=>me()&&(me().role==='owner'||me().role==='leader');
const teamIds=()=>{
  const m=me();if(!m)return[];
  if(m.role==='owner')return users().map(u=>u.id);
  return [m.id].concat(users().filter(u=>u.leaderId===m.id).map(u=>u.id));
};
function visibleLeads(){
  const m=me();if(!m)return[];
  if(m.role==='owner')return S.leads;
  if(m.role==='leader'){const t=teamIds();return S.leads.filter(l=>t.includes(l.ownerId))}
  return S.leads.filter(l=>l.ownerId===m.id);
}
function logAdd(type,text,leadId){
  S.log.unshift({id:uid('lg'),at:nowISO(),userId:ME,type,text:text||'',leadId:leadId||null});
  if(S.log.length>600)S.log.length=600;
}
function leadTitle(l){return l.name||l.phone||'بدون اسم'}
