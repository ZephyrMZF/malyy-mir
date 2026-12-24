'use strict';
/* editor.js — Конструктор: сетка, детали, статистика, предупреждения */

/* ---------- конструктор ---------- */
const ED={cells:new Map(),tool:'wing',sym:true,name:'Новая машина',editId:null,draftId:null,dirty:false};
function openEditor(id){
  ED.editId=id;ED.cells=new Map();ED.draftId=null;ED.dirty=false;
  if(id){const c=S.crafts.find(x=>x.id===id);ED.name=c.name;for(const k of c.cells)ED.cells.set(k.x+','+k.z,{...k});}
  else{ED.name='Новая машина';}
  go('editor');
}
function vEditor(){
  const pal=ORDER.map(k=>`<button class="part ${ED.tool===k?'on':''}" data-p="${k}"><i style="background:#${PARTS[k].c.toString(16).padStart(6,'0')}"></i><span>${PARTS[k].n}</span><em>${PARTS[k].price}</em></button>`).join('');
  const own=S.crafts.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const drs=[...S.drafts].sort((a,b)=>b.upd-a.upd).map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('');
  return `<div class="ed">
   <aside><div class="palette">${pal}<button class="part ${ED.tool==='erase'?'on':''}" data-p="erase"><i style="background:#0b1522"></i><span>Стереть</span><em>✕</em></button></div>
    <div class="pinfo" id="pinfo"></div>
    <label class="opt"><input type="checkbox" id="sym" ${ED.sym?'checked':''}> Зеркально по оси</label></aside>
   <div class="board"><canvas id="grid" width="450" height="630"></canvas></div>
   <aside><input id="nm" maxlength="24" value="${esc(ED.name)}" aria-label="Название машины">
    <div class="prev"><canvas id="prev"></canvas></div>
    <div class="stat" id="stats"></div><ul class="msgs" id="msgs"></ul>
    <div class="edbtns"><button class="btn pri" id="save">Собрать</button><button class="btn" id="clr">Очистить</button><button class="btn" id="dsave">В черновик</button><button class="btn warn" id="ddel" hidden>Удалить черновик</button>
     <select class="btn" id="tpl" aria-label="Взять за основу"><option value="">Взять за основу…</option>${own}</select>
     ${drs?`<select class="btn" id="drs" aria-label="Открыть черновик"><option value="">Открыть черновик…</option>${drs}</select>`:''}</div>
    <p class="note" id="dnote" style="margin:8px 0 0"></p>
    <p class="note" style="margin-bottom:0">Вид сверху. Нос машины наверху. Касание или ЛКМ ставит деталь, кнопка «Стереть» или ПКМ убирает. Все детали должны касаться кабины гранью.</p></aside></div>`;
}
function edCellsArr(){return [...ED.cells.values()];}
function edPlace(x,z,t){
  const ks=[[x,z]];if(ED.sym&&t!=='cockpit'&&x!==(GW-1)/2)ks.push([GW-1-x,z]);
  for(const [a,b] of ks){const k=a+','+b;
    if(t){if(t==='cockpit')for(const [kk,c] of ED.cells)if(c.t==='cockpit')ED.cells.delete(kk);ED.cells.set(k,{x:a,z:b,t});}
    else ED.cells.delete(k);}
}
function glyph(c,t,x,y,s){
  const col='#'+PARTS[t].c.toString(16).padStart(6,'0');c.fillStyle=col;const p=s*0.1;
  switch(t){
   case 'wing':c.fillRect(x,y+s*.15,s,s*.7);break;
   case 'hstab':c.fillRect(x,y+s*.3,s,s*.4);break;
   case 'vstab':c.fillRect(x+s*.38,y,s*.24,s);break;
   case 'boom':c.fillRect(x+s*.38,y,s*.24,s);break;
   case 'prop':case 'tail':c.beginPath();c.arc(x+s/2,y+s/2,s*.4,0,7);c.fill();c.strokeStyle='#0b1522';c.lineWidth=2;c.beginPath();c.moveTo(x+s*.2,y+s*.5);c.lineTo(x+s*.8,y+s*.5);c.stroke();break;
   case 'rotor':c.beginPath();c.arc(x+s/2,y+s/2,s*.44,0,7);c.fill();c.strokeStyle='#0b1522';c.lineWidth=2;c.beginPath();c.moveTo(x+s*.15,y+s*.15);c.lineTo(x+s*.85,y+s*.85);c.moveTo(x+s*.85,y+s*.15);c.lineTo(x+s*.15,y+s*.85);c.stroke();break;
   case 'jet':c.beginPath();c.moveTo(x+s*.5,y+p);c.lineTo(x+s*.9,y+s*.9);c.lineTo(x+s*.1,y+s*.9);c.fill();break;
   case 'gear':c.fillRect(x+s*.15,y+s*.15,s*.2,s*.7);c.fillRect(x+s*.65,y+s*.15,s*.2,s*.7);c.fillRect(x+s*.3,y+s*.45,s*.4,s*.1);break;
   case 'cockpit':c.beginPath();c.moveTo(x+s*.5,y+p);c.lineTo(x+s*.9,y+s*.4);c.lineTo(x+s*.8,y+s*.95);c.lineTo(x+s*.2,y+s*.95);c.lineTo(x+s*.1,y+s*.4);c.fill();break;
   case 'tank':c.fillRect(x+s*.12,y+s*.08,s*.76,s*.84);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+s*.12,y+s*.45,s*.76,s*.1);break;
   case 'cargo':c.fillRect(x+p,y+p,s-2*p,s-2*p);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=2;c.beginPath();c.moveTo(x+p,y+p);c.lineTo(x+s-p,y+s-p);c.moveTo(x+s-p,y+p);c.lineTo(x+p,y+s-p);c.stroke();break;
   default:c.fillRect(x+s*.1,y+s*.1,s*.8,s*.8);
  }
}
function drawGrid(){
  const cv=$('#grid');if(!cv)return;const c=cv.getContext('2d'),s=cv.width/GW;
  c.fillStyle='#0b1623';c.fillRect(0,0,cv.width,cv.height);
  c.lineWidth=1;
  for(let i=0;i<=GW;i++){c.strokeStyle=i%5===0?'#2c4a68':'#17304a';c.beginPath();c.moveTo(i*s+.5,0);c.lineTo(i*s+.5,cv.height);c.stroke();}
  for(let j=0;j<=GH;j++){c.strokeStyle=j%5===0?'#2c4a68':'#17304a';c.beginPath();c.moveTo(0,j*s+.5);c.lineTo(cv.width,j*s+.5);c.stroke();}
  c.setLineDash([8,6]);c.strokeStyle='#ffb23e';c.globalAlpha=.55;c.beginPath();c.moveTo(cv.width/2,0);c.lineTo(cv.width/2,cv.height);c.stroke();c.setLineDash([]);c.globalAlpha=1;
  c.fillStyle='#5d7a99';c.font='600 12px "IBM Plex Mono",monospace';c.fillText('НОС ↑',6,14);
  for(const k of ED.cells.values())glyph(c,k.t,k.x*s,k.z*s,s);
}
function edRefresh(){
  drawGrid();
  const cells=edCellsArr(),an=analyze(cells);
  const st=$('#stats');if(!st)return;
  st.innerHTML=`<span>Цена деталей</span><span>${fmt(an.cost)} кр</span><span>Тип</span><span>${cells.length?(an.kind==='heli'?'вертолёт':'самолёт'):'—'}</span><span>Масса</span><span>${fmt(an.mass)} кг</span><span>Тяга / вес</span><span>${cells.length?an.twr.toFixed(2):'—'}</span><span>Крылья</span><span>${fmt(an.wingArea)} м²</span><span>Топливо</span><span>${fmt(an.fuelCap)}</span><span>Груз</span><span>${an.cargo} ед.</span>${cells.length&&an.kind==='plane'&&an.wingArea?'<span>Запас устойчивости</span><span>'+smTxt(an)+'</span>':''}`;
  const ms=$('#msgs');ms.innerHTML=an.errors.map(e=>`<li class="e">${e}</li>`).join('')+an.warnings.map(e=>`<li>${e}</li>`).join('');
  const sv=$('#save');
  const old=ED.editId?(S.crafts.find(x=>x.id===ED.editId)||null):null;
  const diff=old?an.cost-analyze(old.cells).cost:an.cost;   // сравниваем с ценой деталей, а не с ценой покупки
  sv.textContent=old?(diff>0?`Сохранить · доплата ${fmt(diff)}`:diff<0?`Сохранить · вернётся ${fmt(-diff*0.5)}`:'Сохранить'):`Собрать · ${fmt(an.cost)} кр`;
  sv.disabled=!an.valid||(diff>0&&S.money<diff);
  $('#ddel').hidden=!ED.draftId;
  $('#dnote').textContent=ED.draftId?'Это черновик. Правки сохраняются сами, когда выходишь из конструктора.':(ED.dirty&&cells.length?'Не забудь собрать машину или сохранить черновик. При выходе из конструктора черновик сохранится сам.':'');
  pvUpdate(cells,an);
}
function edInit(){
  if(ED.editId&&!S.crafts.find(x=>x.id===ED.editId))ED.editId=null;
  const cv=$('#grid');let down=false,erase=false;
  const cellAt=e=>{const r=cv.getBoundingClientRect();return[clamp(Math.floor((e.clientX-r.left)/r.width*GW),0,GW-1),clamp(Math.floor((e.clientY-r.top)/r.height*GH),0,GH-1)];};
  let lx=-1,lz=-1;   /* прошлая клетка мазка: между ней и новой дорисовываем линию, чтобы палец не оставлял дыр */
  const apply=e=>{
    const [x,z]=cellAt(e),t=(erase||ED.tool==='erase')?null:ED.tool;
    if(lx<0)edPlace(x,z,t);
    else{let a=lx,b=lz;const dx=Math.abs(x-a),dz=Math.abs(z-b),sx=a<x?1:-1,sz=b<z?1:-1;let err=dx-dz;
      for(;;){edPlace(a,b,t);if(a===x&&b===z)break;const e2=2*err;if(e2>-dz){err-=dz;a+=sx;}if(e2<dx){err+=dx;b+=sz;}}}
    lx=x;lz=z;ED.dirty=true;edRefresh();
  };
  cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);down=true;erase=e.button===2;lx=-1;apply(e);});
  cv.addEventListener('pointermove',e=>{if(down)apply(e);});
  const end=()=>{down=false;lx=-1;};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  $$('.part').forEach(b=>b.addEventListener('click',()=>{ED.tool=b.dataset.p;$$('.part').forEach(x=>x.classList.toggle('on',x===b));pinfo();}));
  const pinfo=()=>{$('#pinfo').textContent=ED.tool==='erase'?'Стирает деталь под пальцем или курсором. На компьютере правая кнопка мыши делает то же с любой деталью.':PARTS[ED.tool].n+'. '+PARTS[ED.tool].info+' Масса '+PARTS[ED.tool].mass+' кг.';};
  pinfo();
  $('#sym').addEventListener('change',e=>ED.sym=e.target.checked);
  $('#nm').addEventListener('input',e=>{ED.name=e.target.value;ED.dirty=true;});
  $('#clr').addEventListener('click',()=>{ED.cells=new Map();ED.dirty=true;edRefresh();});
  $('#dsave').addEventListener('click',()=>{if(draftSave(false))render();});
  $('#ddel').addEventListener('click',e=>{const b=e.currentTarget;if(!b.dataset.arm){b.dataset.arm='1';b.textContent='Точно удалить?';setTimeout(()=>{if(b.isConnected){b.textContent='Удалить черновик';delete b.dataset.arm;}},2800);return;}draftDelete(ED.draftId);toast('Черновик удалён');render();});
  const drsel=$('#drs');if(drsel)drsel.addEventListener('change',e=>{const id=e.target.value;if(!id)return;edAutoDraft();draftOpen(id);});
  $('#tpl').addEventListener('change',e=>{const c=S.crafts.find(x=>x.id===e.target.value);if(!c)return;ED.cells=new Map();for(const k of c.cells)ED.cells.set(k.x+','+k.z,{...k});ED.editId=null;ED.draftId=null;ED.dirty=true;ED.name=c.name+' 2';$('#nm').value=ED.name;e.target.value='';edRefresh();toast('Чертёж скопирован как новый');});
  $('#save').addEventListener('click',()=>{
    const cells=edCellsArr(),an=analyze(cells);if(!an.valid)return;
    const name=(ED.name||'Без имени').trim()||'Без имени';
    if(ED.editId&&!S.crafts.find(x=>x.id===ED.editId))ED.editId=null;
    if(ED.editId){const c=S.crafts.find(x=>x.id===ED.editId),d=an.cost-analyze(c.cells).cost;if(d>0){if(S.money<d)return;S.money-=d;}else if(d<0)S.money+=Math.floor(-d*0.5);c.cells=cells;c.name=name;c.paid=Math.max(0,c.paid+d);S.active=c.id;}
    else{if(S.money<an.cost){toast('Не хватает кредитов');return;}S.money-=an.cost;const c=mkCraft(name,cells);S.crafts.push(c);S.active=c.id;ach('builder');}
    if(ED.draftId){S.drafts=S.drafts.filter(d=>d.id!==ED.draftId);ED.draftId=null;}
    ED.dirty=false;saveS();toast('Машина «'+name+'» готова и стоит в ангаре');go('hangar');
  });
  edRefresh();
}
