'use strict';
/* missions.js — Вкладка «Миссии»: список миссий и их описание */

/* ---------- миссии ---------- */
const mk=(k,h,d,a)=>({k,h,d,a:a||0});
const MISSIONS=[
 {id:'m1',name:'Первый вылет',desc:'Взлети с полосы, пройди три кольца над лугами и сядь обратно.',reward:500,req:'any',cargo:0,limit:0,wp:[mk('ring',0,300,24),mk('ring',35,620,32),mk('ring',100,700,32),mk('land',0,0)]},
 {id:'m2',name:'Почта на ферму',desc:'Отвези одну единицу груза на площадку у фермы и посади машину в круг.',reward:850,req:'any',cargo:1,limit:0,wp:[mk('ring',20,260,20),mk('land',60,520)]},
 {id:'m3',name:'Высотная проба',desc:'Поднимись до кольца на высоте 140 м. Воздух там вдвое реже. Потом вернись и сядь.',reward:1100,req:'any',cargo:0,limit:0,wp:[mk('ring',0,160,140),mk('land',0,0)]},
 {id:'m4',name:'Патруль маяков',desc:'Только вертолёты. Облети три маяка на малой высоте и сядь на дальней площадке.',reward:1300,req:'heli',cargo:0,limit:0,wp:[mk('ring',90,200,22),mk('ring',150,350,22),mk('ring',220,350,22),mk('land',270,260)]},
 {id:'m5',name:'Скоростной слалом',desc:'Только самолёты. Восемь колец по кругу за 95 секунд, затем посадка на полосе.',reward:1900,req:'plane',cargo:0,limit:95,wp:[0,45,90,135,180,225,270,315].map(h=>mk('ring',h,450,30)).concat([mk('land',0,0)])},
 {id:'m6',name:'Грузовой рейс',desc:'Три единицы груза на дальнюю площадку почти километр от базы.',reward:2400,req:'any',cargo:3,limit:0,wp:[mk('land',200,900)]},
 {id:'m7',name:'Облёт Крохи',desc:'Только самолёты. Десять колец вдоль большого круга Крохи за 150 секунд и посадка.',reward:4200,req:'plane',cargo:0,limit:150,wp:Array.from({length:10},(_,i)=>mk('ring',0,300*(i+1),35)).concat([mk('land',0,0)])},
 {id:'m8',name:'Спасение в горах',desc:'Только вертолёты. Забери и перевези две единицы груза через три площадки.',reward:3600,req:'heli',cargo:2,limit:0,wp:[mk('land',30,350),mk('land',160,700),mk('land',300,500)]},
 {id:'m9',name:'К антиподам',desc:'Долети до противоположной точки Крохи, сядь там и вернись на базу. Считай топливо.',reward:6000,req:'any',cargo:0,limit:0,wp:[mk('land',0,1570),mk('land',0,0)]},
 {id:'ny',event:true,name:'Новогодняя доставка',desc:'Только зимой. Развези подарки по трём площадкам и вернись на базу. Нужны три грузовых отсека, лучше всего подойдут «Сани».',reward:3000,req:'any',cargo:3,limit:420,wp:[mk('land',40,380),mk('land',150,560),mk('land',250,420),mk('land',0,0)]},
 // скрытые миссии: появляются в списке только после открытия (см. story.js)
 {id:'h1',hidden:true,name:'Одинокая вышка',desc:'Скрытая миссия. Пройди по кольцам вокруг вышки, которую ты нашёл, и сядь у её подножия.',reward:2200,req:'any',cargo:0,limit:0,wp:[mk('ring',205,690,32),mk('ring',190,820,45),mk('ring',222,820,45),mk('land',205,715)]},
 {id:'h2',hidden:true,name:'Чистый налёт',desc:'Скрытая миссия. Только самолёты. Шесть колец по большому кругу за 110 секунд и посадка на полосе.',reward:3200,req:'plane',cargo:0,limit:110,wp:[0,60,120,180,240,300].map(h=>mk('ring',h,520,35)).concat([mk('land',0,0)])},
 {id:'h3',hidden:true,name:'Под проводами',desc:'Скрытая миссия. Только самолёты. Пять колец на высоте десяти метров, затем посадка.',reward:3800,req:'plane',cargo:0,limit:100,wp:[mk('ring',0,200,10),mk('ring',12,420,10),mk('ring',352,640,10),mk('ring',0,860,10),mk('land',0,0)]}
];
function fitMission(m,an){
  if(!an)return 'Нет машины';
  if(!an.valid)return 'Машина не готова к полёту';
  if(m.req==='heli'&&an.kind!=='heli')return 'Нужен вертолёт';
  if(m.req==='plane'&&an.kind!=='plane')return 'Нужен самолёт';
  if(an.cargo<m.cargo)return 'Нужно грузовых отсеков: '+m.cargo;
  return '';
}
function vMissions(){
  const c=activeCraft(),an=c?analyze(c.cells):null;
  const list=MISSIONS.filter(m=>(!m.event||WINTER||S.done[m.id])&&(!m.hidden||(S.hid&&S.hid[m.id]))).map(m=>{const why=fitMission(m,an),done=S.done[m.id];
    const rw=done?Math.round(m.reward*0.4):m.reward;
    return `<div class="card mis"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><h3>${m.name}</h3><span class="rw">${fmt(rw)}</span></div>
     <div class="note">${m.hidden?'Скрытая · ':''}${done?'Выполнена. Повтор платит 40%':'Новая'} · ${m.req==='heli'?'вертолёт':m.req==='plane'?'самолёт':'любая машина'}${m.cargo?' · груз '+m.cargo:''}${m.limit?' · '+m.limit+' с':''}</div>
     <p style="margin:0">${m.desc}</p>
     <div class="btns"><button class="btn pri sm" data-act="fly" data-id="${m.id}" ${why?'disabled':''}>Лететь</button>${why?`<span class="note bad" style="align-self:center">${why}</span>`:''}</div></div>`;}).join('');
  return `<div class="head"><h2>Миссии</h2><p class="mut">Летит выбранная в ангаре машина${c?': <b style="color:var(--fg)">'+esc(c.name)+'</b>':''}. Награда падает на счёт после посадки. Авария стоит 8% от цены машины.</p></div>
   <div class="cards">${list}</div><p style="margin-top:18px"><button class="btn" data-act="fly" data-id="free" ${c&&an.valid?'':'disabled'}>Свободный полёт без заданий</button></p>`;
}
