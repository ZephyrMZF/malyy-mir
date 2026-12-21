'use strict';
/* save.js — Сохранение в localStorage, машины игрока, уведомления, цена чертежа */

const SAVE_KEY='maly-mir-v1';
let S=null;
function loadS(){try{const j=JSON.parse(localStorage.getItem(SAVE_KEY));if(j&&Array.isArray(j.crafts))return j;}catch(e){}return null;}
function saveS(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}}
function mkCraft(name,cells){const an=analyze(cells);return{id:'c'+Math.random().toString(36).slice(2,8),name,cells,paid:an.cost};}
function newSave(){const c=mkCraft(BP[0].name,cellsFrom(BP[0].rows));return{money:1500,crafts:[c],active:c.id,done:{},drafts:[],ach:{},seen:{},hid:{},streak:0};}
function activeCraft(){return S.crafts.find(c=>c.id===S.active)||S.crafts[0]||null;}
function ensureCraft(){
  if(!S.crafts.length&&S.money<700){const c=mkCraft(BP[0].name,cellsFrom(BP[0].rows));c.paid=0;S.crafts.push(c);S.active=c.id;toast('Тебе выдали учебный «Колибри», чтобы не остаться без самолёта');}
  if(!S.crafts.find(c=>c.id===S.active))S.active=S.crafts[0]?S.crafts[0].id:null;
}
let toastT=0;
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>e.style.display='none',3600);}
function money(){$('#money').textContent=fmt(S.money);}
function bpPrice(b){return Math.round(analyze(cellsFrom(b.rows)).cost*1.3/10)*10;}
