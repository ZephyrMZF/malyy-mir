'use strict';
/* settings.js — Настройки игрока и запуск музыки после первого нажатия */

/* ---------- настройки ---------- */
const DEF={mus:0.5,sfx:0.7,mouse:true,sas:true,inv:false,mute:false,winter:'auto',cuts:true};
const ST=()=>S.settings;
function applyVol(){const s=ST();AUD.setVol('sfx',s.mute?0:s.sfx);AUD.setVol('mus',s.mute?0:s.mus);}
let SCREEN='menu';
function applyMusic(){AUD.mood(SCREEN==='menu'?'menu':SCREEN==='fly'?'flight':'hangar');applyVol();}
let unlocked=false;
function unlock(){if(unlocked)return;unlocked=true;if(AUD.init())applyMusic();}
addEventListener('pointerdown',unlock,{capture:true});
addEventListener('keydown',unlock,{capture:true});
document.addEventListener('visibilitychange',()=>AUD.suspend(document.hidden));
document.addEventListener('click',e=>{if(e.target.closest('button'))AUD.click();});
