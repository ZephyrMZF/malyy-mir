'use strict';
/* hangar.js — Вкладка «Ангар» */

/* ---------- ангар ---------- */
function vHangar(){
  const list=S.crafts.map(c=>{const an=analyze(c.cells);const act=c.id===S.active;
    return `<div class="card ${act?'act':''}"><div class="row"><img src="${thumb(c.cells,6)}" alt="">
      <div style="min-width:0"><h3>${esc(c.name)}</h3>${kindTag(an)} ${an.valid?'':'<span class="tag bad">не летает</span>'}<div class="kv">${statRows(an)}</div></div></div>
      <div class="btns"><button class="btn ${act?'':'pri'} sm" data-act="pick" data-id="${c.id}" ${act?'disabled':''}>${act?'Выбрана':'Выбрать'}</button>
      <button class="btn sm" data-act="edit" data-id="${c.id}">Изменить</button>
      <button class="btn sm warn" data-act="sell" data-id="${c.id}">Продать за ${fmt(c.paid*0.6)}</button></div></div>`;}).join('');
  return `<div class="head"><h2>Ангар</h2><p class="mut">Здесь стоят твои машины. Выбранная вылетит на миссию. Продажа возвращает 60% вложенного.</p></div>
  <div class="cards">${list}<div class="card" style="justify-content:center;align-items:center;min-height:180px"><button class="btn pri" data-act="newcraft">+ Собрать новую</button><button class="btn" data-act="fly" data-id="free" ${activeCraft()?'':'disabled'}>Свободный полёт</button></div></div>
  ${vDrafts()}
  <p class="note" style="margin-top:22px"><button class="btn sm warn" data-act="reset">Начать игру заново</button> &nbsp;Прогресс хранится в этом браузере.</p>`;
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
