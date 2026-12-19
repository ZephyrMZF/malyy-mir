'use strict';
/* thumb.js — Миниатюра чертежа (рисуется на canvas) */

/* ---------- миниатюра чертежа ---------- */
function thumb(cells,px){
  const cv=document.createElement('canvas');cv.width=GW*px;cv.height=GH*px;const c=cv.getContext('2d');
  c.fillStyle='#0b1522';c.fillRect(0,0,cv.width,cv.height);
  for(const k of cells){c.fillStyle='#'+PARTS[k.t].c.toString(16).padStart(6,'0');c.fillRect(k.x*px,k.z*px,px,px);}
  return cv.toDataURL();
}
const smTxt=an=>(an.sm[0]).toFixed(2)+'…'+(an.sm[1]).toFixed(2);
function statRows(an){
  const r=[['Масса',fmt(an.mass)+' кг'],['Тяга / вес',an.twr.toFixed(2)],['Крылья',an.wingN!==undefined?'':fmt(an.wingArea)+' м²'],['Топливо',fmt(an.fuelCap)],['Груз',an.cargo+' ед.']];
  if(an.kind==='plane'&&an.wingArea)r.push(['Запас устойчивости',smTxt(an)]);
  r[2]=['Крылья',fmt(an.wingArea)+' м²'];
  return r.map(x=>`<span>${x[0]}</span><span>${x[1]}</span>`).join('');
}
const kindTag=an=>`<span class="tag ${an.kind}">${an.kind==='heli'?'вертолёт':'самолёт'}</span>`;
