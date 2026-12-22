'use strict';
/* stats.js — Анонимная статистика игры (отправка событий в Supabase).
   Что отправляется: случайный номер игрока и сессии, тип устройства и браузера,
   сколько времени игрок реально играет, какие миссии запускал и прошёл, ошибки кода.
   Чего НЕТ: имён, почты, IP-адресов (сервер игры их не сохраняет), содержимого сохранения.
   Игрок может выключить сбор: Меню → Настройки → «Анонимная статистика».
   Любая ошибка отправки молча игнорируется и никогда не мешает игре. */

const STATS_URL='https://lpasvkzvqdsklucdndqi.supabase.co';
const STATS_KEY='sb_publishable_n8wxMV6tBazMqjoelflJGw_8qoRp3QM';   // публичный ключ: только запись событий
const STATS_VER='2.3.0';

const STAT={on:false,pid:'',sid:'',q:[],sent:0,errs:0,lastInput:Date.now(),lastHb:Date.now(),started:false};

function statEnabled(){try{return !!(S&&S.settings&&S.settings.stats!==false);}catch(e){return false;}}
function statId(n){let s='';const a='abcdefghijklmnopqrstuvwxyz0123456789';for(let i=0;i<n;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}

/* Поставить событие в очередь. type — до 32 символов, data — небольшой объект */
function stat(type,data){
  if(!STAT.on||!statEnabled()||STAT.sent+STAT.q.length>=400)return;
  STAT.q.push({pid:STAT.pid,sid:STAT.sid,type:String(type).slice(0,32),data:data||{}});
  if(STAT.q.length>=20)statFlush();
}
/* Отправить очередь одним запросом */
function statFlush(){
  if(!STAT.q.length)return;
  const rows=STAT.q.splice(0,60);STAT.sent+=rows.length;
  try{
    fetch(STATS_URL+'/rest/v1/events',{method:'POST',keepalive:true,
      headers:{'apikey':STATS_KEY,'Content-Type':'application/json','Prefer':'return=minimal'},
      body:JSON.stringify(rows)}).catch(()=>{});
  }catch(e){}
}
/* Метка источника: ссылка вида .../malyy-mir/?src=shorts. Запоминается при первом заходе. */
function statSrc(){
  try{
    let s=(new URLSearchParams(location.search).get('src')||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,20);
    const old=localStorage.getItem('maly-mir-src')||'';
    if(s&&!old){localStorage.setItem('maly-mir-src',s);return s;}
    return old||s;
  }catch(e){return '';}
}
function statDevice(){
  const ua=navigator.userAgent||'';
  const os=/Android/i.test(ua)?'Android':/iPhone|iPad|iPod/i.test(ua)?'iOS':/Windows/i.test(ua)?'Windows':/Mac/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'другая';
  const br=/Edg\//.test(ua)?'Edge':/OPR\/|Opera/.test(ua)?'Opera':/YaBrowser/.test(ua)?'Яндекс':/Firefox\//.test(ua)?'Firefox':/Chrome\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':'другой';
  const touch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
  const mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(ua)||(touch&&matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900);
  return{dev:mobile?'mobile':'desktop',os,br,w:innerWidth,h:innerHeight,dpr:+(devicePixelRatio||1).toFixed(2),lang:(navigator.language||'').slice(0,8),touch,src:statSrc()||undefined};
}
function statInit(){
  if(STAT.started)return;STAT.started=true;
  try{
    let pid=localStorage.getItem('maly-mir-pid');
    if(!pid){pid=statId(16);localStorage.setItem('maly-mir-pid',pid);}
    STAT.pid=pid;
  }catch(e){STAT.pid='tmp'+statId(12);}
  STAT.sid=statId(14);
  /* однократное уведомление */
  if(S&&S.settings&&S.settings.statsNote===undefined){S.settings.statsNote=1;saveS();if(statEnabled())toast('Игра собирает анонимную статистику: устройство, время игры, прогресс. Отключить можно в Меню → Настройки.');}
  STAT.on=statEnabled();
  if(STAT.on){const d=statDevice();d.ver=STATS_VER;d.money=Math.round((S&&S.money)||0);d.done=S?Object.keys(S.done||{}).length:0;d.crafts=S?S.crafts.length:0;stat('start',d);}
  /* активность: считаем время, пока вкладка видна и был ввод за последние 2 минуты */
  ['pointerdown','keydown','touchstart','wheel'].forEach(ev=>addEventListener(ev,()=>{STAT.lastInput=Date.now();},{passive:true,capture:true}));
  setInterval(()=>{
    const now=Date.now(),dt=Math.min(30,Math.round((now-STAT.lastHb)/1000));STAT.lastHb=now;
    if(document.hidden||!STAT.on)return;
    const idle=now-STAT.lastInput>120000,flying=typeof FLY!=='undefined'&&FLY.running;
    if(!idle||flying)stat('hb',{a:dt,scr:typeof SCREEN==='string'?SCREEN:''});
    statFlush();
  },30000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)statFlush();else STAT.lastHb=Date.now();});
  addEventListener('pagehide',statFlush);
  /* ошибки кода (не больше 5 за сессию) */
  addEventListener('error',e=>{if(STAT.errs++<5)stat('err',{m:String(e.message||'').slice(0,160),f:String(e.filename||'').split('/').pop().slice(0,40),l:e.lineno||0});});
  addEventListener('unhandledrejection',e=>{if(STAT.errs++<5)stat('err',{m:String((e.reason&&e.reason.message)||e.reason||'').slice(0,160),f:'promise',l:0});});
}


/* ---------- снимок прогресса (для карточки игрока в пульте) ---------- */
function statSnap(){
  if(!STAT.on||!statEnabled()||!S)return;
  stat('snap',{money:Math.round(S.money),done:Object.keys(S.done||{}).filter(k=>S.done[k]),ach:Object.keys(S.ach||{}),hid:Object.keys(S.hid||{}),
    streak:S.streak||0,drafts:(S.drafts||[]).length,
    crafts:S.crafts.slice(0,8).map(c=>({n:String(c.name).slice(0,20),p:Math.round(c.paid||0),k:(c.cells||[]).length}))});
}

/* ---------- подарки от автора ----------
   Пульт кладёт подарок в таблицу gifts, игра забирает его функцией claim_gifts (по номеру игрока)
   и сразу применяет. В полёте не опрашиваем, чтобы не прерывать игру. */
function statGifts(){
  if(!STAT.on||!statEnabled()||STAT.giftBusy||(typeof FLY!=='undefined'&&FLY.running))return;
  STAT.giftBusy=true;
  fetch(STATS_URL+'/rest/v1/rpc/claim_gifts',{method:'POST',headers:{'apikey':STATS_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_pid:STAT.pid})})
    .then(r=>r.ok?r.json():[]).then(list=>{if(Array.isArray(list)&&list.length)applyGifts(list);}).catch(()=>{}).then(()=>{STAT.giftBusy=false;});
}
function applyGifts(list){
  const lines=[];let msg=null;
  for(const g of list){
    try{
      if(g.kind==='money'){const n=Math.max(0,Math.min(1000000,parseInt(g.value)||0));if(n){S.money+=n;lines.push('+'+fmt(n)+' кр');}}
      else if(g.kind==='bp'){const b=BP.find(x=>x.id===g.value);if(b){const c=mkCraft(b.name,cellsFrom(b.rows));c.paid=0;S.crafts.push(c);lines.push('чертёж «'+b.name+'» в ангаре');}}
      else if(g.kind==='hid'){if(['h1','h2','h3'].includes(g.value)){S.hid=S.hid||{};S.hid[g.value]=1;const m=MISSIONS.find(x=>x.id===g.value);lines.push('открыта миссия «'+(m?m.name:g.value)+'»');}}
      else if(g.kind==='msg'){msg=String(g.value).slice(0,200);}
      stat('gift',{id:g.id,kind:g.kind});
    }catch(e){}
  }
  saveS();money();
  if(typeof menuInfo==='function'){try{menuInfo();}catch(e){}}
  if(typeof tab!=='undefined'&&tab!=='editor'&&SCREEN==='app'){try{render();}catch(e){}}
  if(lines.length)toast('Подарок от автора: '+lines.join(', '));
  if(msg&&typeof cutscene==='function')setTimeout(()=>cutscene('От автора',msg,()=>{}),lines.length?3800:200);
  else if(msg)toast(msg);
  statSnap();
}

/* ---------- перехват нужных мест игры (чтобы не править другие файлы) ---------- */
(function(){
  const _start=startFlight;
  startFlight=function(mid){stat('fly',{id:mid||'free'});return _start.apply(this,arguments);};
  const _finish=finish;
  finish=function(ok,reason){
    const was=FLY.ended;_finish.apply(this,arguments);
    if(!was&&FLY.ended)stat('mission',{id:mis?mis.id:'free',ok:!!ok,t:Math.round(FLY.t),why:ok?'':String(reason||'').slice(0,60),crash:!!(fl&&fl.crashed)});
    if(!was&&FLY.ended)setTimeout(statSnap,1500);
  };
  const _ach=ach;
  ach=function(id){const had=!!(S&&S.ach&&S.ach[id]);const r=_ach.apply(this,arguments);if(!had&&S.ach&&S.ach[id])stat('ach',{id});return r;};
})();
setTimeout(statInit,0);   // после main.js, когда S уже загружен
setTimeout(()=>{statSnap();statGifts();},4000);
setInterval(()=>{if(!document.hidden){statSnap();}},300000);
setInterval(()=>{if(!document.hidden)statGifts();},90000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(statGifts,1500);});
