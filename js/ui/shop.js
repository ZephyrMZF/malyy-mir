'use strict';
/* shop.js — Вкладка «Чертежи» (магазин) */

/* ---------- магазин ---------- */
function vShop(){
  const list=BP.map(b=>{const cells=cellsFrom(b.rows),an=analyze(cells),pr=bpPrice(b),diy=an.cost;
    return `<div class="card"><div class="row"><img src="${thumb(cells,6)}" alt="">
      <div style="min-width:0"><h3>${b.name}</h3>${kindTag(an)}<p class="note" style="margin:6px 0 0">${b.blurb}</p><div class="kv">${statRows(an)}</div></div></div>
      <div class="note">Из деталей выйдет на ${fmt(diy)} кр, если собрать самому.</div>
      <div class="btns"><span class="price" style="align-self:center">${fmt(pr)} кр</span><button class="btn pri sm" style="margin-left:auto" data-act="buy" data-id="${b.id}" ${S.money<pr?'disabled':''}>Купить чертёж</button></div></div>`;}).join('');
  return `<div class="head"><h2>Чертежи</h2><p class="mut">Готовые проверенные машины. Покупка сразу ставит её в ангар. Собрать самому дешевле примерно на четверть, но тут не нужно возиться с центровкой.</p></div><div class="cards">${list}</div>`;
}
