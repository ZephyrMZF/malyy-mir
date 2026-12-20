'use strict';
/* tabs.js — Вкладки приложения и перерисовка текущей вкладки */

/* ---------- вкладки ---------- */
let tab='hangar';
function go(t){if(tab==='editor'&&t!=='editor')edAutoDraft();tab=t;$$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));if(t!=='editor')pvStop();render();}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(b.dataset.tab);});
function render(){
  money();pvStop();
  const v=$('#view');
  if(tab==='hangar')v.innerHTML=vHangar();
  else if(tab==='shop')v.innerHTML=vShop();
  else if(tab==='missions')v.innerHTML=vMissions();
  else {v.innerHTML=vEditor();edInit();}
}
$('#view').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const a=b.dataset.act,id=b.dataset.id;
  const armed=()=>{if(b.dataset.arm)return true;b.dataset.arm='1';const t=b.textContent;b.textContent='Точно?';setTimeout(()=>{if(b.isConnected){b.textContent=t;delete b.dataset.arm;}},2800);return false;};
  if(a==='pick'){S.active=id;saveS();render();}
  else if(a==='edit'){openEditor(id);}
  else if(a==='sell'){if(!armed())return;const c=S.crafts.find(x=>x.id===id);S.money+=Math.floor(c.paid*0.6);S.crafts=S.crafts.filter(x=>x.id!==id);ensureCraft();saveS();render();}
  else if(a==='buy'){const bp=BP.find(x=>x.id===id),pr=bpPrice(bp);if(S.money<pr){toast('Не хватает '+fmt(pr-S.money)+' кр');return;}S.money-=pr;const c=mkCraft(bp.name,cellsFrom(bp.rows));c.paid=pr;S.crafts.push(c);S.active=c.id;saveS();toast('«'+bp.name+'» в ангаре');render();}
  else if(a==='fly'){startFlight(id==='free'?null:id);}
  else if(a==='newcraft'){openEditor(null);}
  else if(a==='dopen'){draftOpen(id);}
  else if(a==='ddel'){if(!armed())return;draftDelete(id);render();}
  else if(a==='reset'){if(!armed())return;const st=S.settings;S=newSave();S.settings=st;saveS();render();}
});