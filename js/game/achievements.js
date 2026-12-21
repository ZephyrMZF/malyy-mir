'use strict';
/* achievements.js — Достижения: список, выдача награды и вкладка «Награды».
   Открытые хранятся в S.ach = {id: время}. Скрытые показываются как «???», пока не открыты. */

const ACH=[
 {id:'first',name:'Первый вылет',desc:'Выполни любую миссию.',rw:200},
 {id:'builder',name:'Конструктор',desc:'Собери свою машину в конструкторе.',rw:200},
 {id:'fleet',name:'Авиапарк',desc:'Держи в ангаре четыре машины.',rw:300},
 {id:'high',name:'Выше облаков',desc:'Поднимись на 250 метров.',rw:300},
 {id:'rich',name:'Копилка',desc:'Накопи 10 000 кредитов.',rw:500},
 {id:'all',name:'Налётано',desc:'Выполни все девять обычных миссий.',rw:1000},
 {id:'santa',name:'Дед Мороз',desc:'Развези все новогодние подарки.',rw:800,winter:true},
 {id:'seek',name:'Искатель',desc:'Найди и выполни все скрытые миссии.',rw:1500},
 {id:'low',name:'Бреющий полёт',desc:'Лети на скорости выше 35 м/с ниже 4 метров над землёй четыре секунды подряд.',rw:600,hidden:true},
 {id:'nyeve',name:'Новый год в небе',desc:'Встреть первый час нового года за штурвалом.',rw:1500,hidden:true,winter:true}
];
const achById=id=>ACH.find(a=>a.id===id);

/* Открывает достижение один раз, начисляет награду */
function ach(id){
  const a=achById(id);if(!a||!S||(S.ach&&S.ach[id]))return;
  S.ach=S.ach||{};S.ach[id]=Date.now();S.money+=a.rw;saveS();
  money();toast('Достижение: «'+a.name+'»  +'+fmt(a.rw)+' кр');AUD.win();
  if(id==='low')unlockHidden('h3');
}

/* Проверки по состоянию. Вызываются из мест, где оно меняется. */
function achCheckState(){
  if(S.crafts.length>=4)ach('fleet');
  if(S.money>=10000)ach('rich');
  if(S.ach&&S.ach.low)unlockHidden('h3');   // «Бреющий полёт» открывает скрытую миссию
}
function achAfterMission(){
  ach('first');
  if(MISSIONS.filter(m=>!m.event&&!m.hidden).every(m=>S.done[m.id]))ach('all');
  if(MISSIONS.filter(m=>m.hidden).every(m=>S.done[m.id]))ach('seek');
}

/* Проверки в полёте, раз в кадр */
const ACHF={low:0,date:0};
function achFlightTick(dt){
  if(!fl||fl.crashed||FLY.paused||FLY.ended)return;
  if(fl.hgt>=250)ach('high');
  if(!fl.onGround&&fl.hgt<4&&fl.hgt>-1&&fl.spd>35){ACHF.low+=dt;if(ACHF.low>=4)ach('low');}else ACHF.low=0;
  ACHF.date-=dt;
  if(ACHF.date<=0){ACHF.date=5;const n=new Date();if(n.getMonth()===0&&n.getDate()===1&&n.getHours()===0)ach('nyeve');}
}

function vAch(){
  const got=ACH.filter(a=>S.ach&&S.ach[a.id]).length,pct=Math.round(got/ACH.length*100);
  const list=ACH.map(a=>{
    const ok=!!(S.ach&&S.ach[a.id]),hide=a.hidden&&!ok;
    const st=ok?'получено':hide?'скрытое':'не получено';
    return `<div class="card ach ${ok?'got':''} ${hide?'hid':''}">
      <div class="abadge" aria-hidden="true">${ok?'★':hide?'?':'☆'}</div>
      <div class="abody">
        <h3>${hide?'???':esc(a.name)}</h3>
        <div class="arow"><span class="astate">${st}</span>${a.winter&&!hide?'<span class="tag">зима</span>':''}</div>
        <p>${hide?'Скрытое достижение. Подсказка: иногда нужно просто полетать по-особому.':esc(a.desc)}</p>
        <div class="areward"><span>Награда</span><b>${ok?'получено':'+'+fmt(a.rw)+' кр'}</b>${ok?`<i>${fmt(a.rw)} кр</i>`:''}</div>
      </div></div>`;}).join('');
  return `<div class="head"><h2>Награды</h2>
    <div class="aprog"><div class="note">Открыто <b>${got}</b> из ${ACH.length}. За каждое достижение начисляются кредиты.</div><div class="abar"><i style="width:${pct}%"></i></div></div></div>
    <div class="cards achs">${list}</div>`;
}
