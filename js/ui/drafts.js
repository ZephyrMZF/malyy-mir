'use strict';
/* drafts.js — Черновики конструктора: машина, которую ещё не собрал, хранится бесплатно.
   Черновик можно сохранить кнопкой, он также сохраняется сам при выходе из конструктора. */

const MAX_DRAFTS=12;
const draftById=id=>S.drafts.find(d=>d.id===id)||null;

/* Сохраняет текущее содержимое конструктора. auto=true: тихое автосохранение при выходе. */
function draftSave(auto){
  const cells=edCellsArr();
  if(!cells.length){if(!auto)toast('Пустой чертёж не сохраняю');return null;}
  const name=(ED.name||'Без имени').trim()||'Без имени';
  let d=ED.draftId?draftById(ED.draftId):null;
  if(!d){
    if(S.drafts.length>=MAX_DRAFTS){
      if(!auto){toast('Черновиков уже '+MAX_DRAFTS+'. Удали ненужные в ангаре');return null;}
      // автосохранение не должно терять работу: вытесняем самый старый черновик
      const old=S.drafts.reduce((a,b)=>b.upd<a.upd?b:a);S.drafts=S.drafts.filter(x=>x!==old);
      toast('Лимит черновиков: самый старый «'+old.name+'» удалён');
    }
    d={id:'d'+Math.random().toString(36).slice(2,8)};S.drafts.push(d);
  }
  d.name=name;d.cells=cells;d.from=ED.editId||null;d.upd=Date.now();
  ED.draftId=d.id;ED.dirty=false;saveS();
  if(!auto)toast('Черновик «'+name+'» сохранён');
  return d;
}

/* Автосохранение при выходе из конструктора, если были несохранённые правки */
function edAutoDraft(){
  if(!ED.dirty||!ED.cells.size)return;
  const full=S.drafts.length>=MAX_DRAFTS&&!ED.draftId;
  if(draftSave(true)&&!full)toast('Черновик сохранён автоматически');
}

/* Открывает черновик в конструкторе. Если он был создан из готовой машины, правки применятся к ней. */
function draftOpen(id){
  const d=draftById(id);if(!d)return;
  ED.cells=new Map();for(const k of d.cells)ED.cells.set(k.x+','+k.z,{...k});
  ED.name=d.name;ED.editId=(d.from&&S.crafts.find(c=>c.id===d.from))?d.from:null;
  ED.draftId=d.id;ED.dirty=false;go('editor');
}

function draftDelete(id){
  S.drafts=S.drafts.filter(d=>d.id!==id);
  if(ED.draftId===id)ED.draftId=null;
  saveS();
}

/* Блок «Черновики» на вкладке «Ангар» */
function vDrafts(){
  if(!S.drafts.length)return '';
  const list=[...S.drafts].sort((a,b)=>b.upd-a.upd).map(d=>{
    const an=analyze(d.cells),src=d.from?S.crafts.find(c=>c.id===d.from):null;
    return `<div class="card draft"><div class="row"><img src="${thumb(d.cells,6)}" alt="">
      <div style="min-width:0"><h3>${esc(d.name)}</h3><span class="tag">черновик</span> ${src?`<span class="tag">правка «${esc(src.name)}»</span>`:''}
      <div class="kv"><span>Деталей</span><span>${d.cells.length}</span><span>Цена деталей</span><span>${fmt(an.cost)} кр</span><span>Состояние</span><span>${an.valid?'можно собрать':'не готов'}</span></div></div></div>
      <div class="btns"><button class="btn pri sm" data-act="dopen" data-id="${d.id}">Продолжить</button>
      <button class="btn sm warn" data-act="ddel" data-id="${d.id}">Удалить</button></div></div>`;}).join('');
  return `<div class="head" style="margin-top:26px"><h2>Черновики</h2><p class="mut">Незаконченные машины. Они бесплатны и хранятся в этом браузере.</p></div><div class="cards">${list}</div>`;
}

/* Выход из страницы или сворачивание: тоже не теряем правки */
addEventListener('pagehide',()=>{if(tab==='editor')edAutoDraft();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tab==='editor')edAutoDraft();});
