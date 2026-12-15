/* Shared data access. Production never falls back to local demo data. */
'use strict';
const cfg = window.EDP_CONFIG || {};
const DEMO = cfg.mode === 'demo';
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>[...r.querySelectorAll(s)];
const esc = s => String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
const fold = s => String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
const matches = (obj,q) => {
  const clean=fold(q); if(!clean)return true;
  const str=fold(obj), compact=str.replaceAll(' ','');
  return clean.split(' ').every(w=>str.includes(w)||compact.includes(w));
};
function safeUrl(s) {
  try{const u=new URL(s);return u.protocol==='https:' && !u.username && !u.password ?u.href:''}catch{return ''}
}
function day(delta=0){
  const z = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Luxembourg'}).format(new Date());
  const d=new Date(z+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+Number(delta));return d.toISOString().slice(0,10)
}
const nice=d=>d?d.slice(0,10).split('-').reverse().join('.'):'—';
const uid=()=>crypto.randomUUID();
const asPhoto=s=>/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(s)?s:'';
const contactEmail='contact@eaudepetrole.com';
const marks={
  menu:'M2 5h20M2 12h20M2 19h20',close:'M5 5l14 14M19 5L5 19',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8z',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  people:'M15 21v-2a6 5 0 0 0-13 0v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7M17 14q5 1 5 7',
  calendar:'M3 5h18v16H3zM8 3v4M16 3v4M3 10h18M8 15l3 3 5-5',
  car:'M3 18v-6l3-7h12l3 7v6zM4 11h16M6 14h2M16 14h2M5 18v2M19 18v2M2 9h2M20 9h2',
  camera:'M2 7h5l1-3h8l1 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  tv:'M2 4h20v13H2zM12 17v3M7 20h10',plus:'M4 12h16M12 4v16',check:'M4 12l5 5L20 6',
  mail:'M2 5h20v14H2zM3 6l9 7 9-7',phone:'M4 3h5l1 5-3 2q2 5 7 7l2-3 5 1v5Q6 23 3 4z',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20z',
  edit:'M4 15L17 2l5 5L9 20l-6 1zM14 5l5 5', lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  full:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',refresh:'M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-15-3M4 13a8 8 0 0 0 15 3',
  download:'M4 16v5h16v-5M12 3v13M7 11l5 5 5-5',file:'M5 2h10l4 4v16H5zM14 2v5h5M9 12h6M9 16h6',
  mobile:'M5 2h14v20H5zM10 5h4M11 19h2',office:'M4 21V3h11v18M15 10h5v11M2 21h20M8 7h3M8 11h3M8 15h3',
  pin:'M19 9c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 14 0M14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
};
const ico=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${marks[k]}"/></svg>`;
function saveFile(file,body,type='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(body instanceof Blob?body:new Blob([body],{type}));a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
let db;
function must(result){
 if(result.error)throw new Error(result.error.message||'Erreur de synchronisation');
 return result.data
}
function connect(){
 if(DEMO||db)return;
 if(cfg.mode!=='supabase'|| !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url)||!/^sb_publishable_[\w-]+$/.test(cfg.publishableKey)||location.protocol!=='https:')throw Error('Configuration Supabase manquante ou adresse non sécurisée. Accès fermé.');
 db=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}})
}
function qrData(url) {
 if(!safeUrl(url))return '';
 try{const qr=qrcode(0,'M');qr.addData(safeUrl(url));qr.make();return qr.createDataURL(6,24)}catch{return ''}
}
