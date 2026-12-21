'use strict';
/* menu.js — Главное меню с живым 3D-фоном, панели настроек и справки */

/* ---------- главное меню с живым фоном ---------- */
const MEN={on:false,id:0,t:0,g:null,anim:null,kindThr:0.5};
function menuCraft(){
  const c=activeCraft();if(!c)return null;const an=analyze(c.cells);if(!an.valid)return null;
  const g=buildCraft(c.cells,an);return {g,an};
}
function animCraft(g,dt,thr){
  const a=g.userData.anim;if(!a)return;
  a.props.forEach(p=>p.rotation.z+=dt*(8+thr*80));a.rotors.forEach(p=>p.rotation.y+=dt*(10+thr*26));a.tails.forEach(p=>p.rotation.x+=dt*30);
  a.flames.forEach(f=>{f.visible=thr>0.05;f.scale.set(1,1+thr*0.6+Math.random()*0.2,1);});
}
function showMenu(){
  if(tab==='editor')edAutoDraft();
  if(FLY.running){FLY.running=false;}
  SCREEN='menu';MEN.on=true;$('#app').style.display='none';$('#hud').hidden=true;$('#ov').style.display='none';
  $('#menu').hidden=false;mpanel(null);menuInfo();
  AUD.stopFlight();
  if(ensureGL()){clearDyn();const mc=menuCraft();if(mc){MEN.g=mc.g;MEN.an=mc.an;W.dyn.add(mc.g);}$('#gl').style.display='block';MEN.t=0;const my=++MEN.id;requestAnimationFrame(t=>menuLoop(t,my,t));}
  applyMusic();
}
function hideMenu(){
  MEN.on=false;MEN.id++;$('#menu').hidden=true;$('#gl').style.display='none';
  if(W.ready&&W.dyn)clearDyn();MEN.g=null;$('#app').style.display='';SCREEN='app';applyMusic();
}
function menuLoop(ts,id,prev){
  if(!MEN.on||id!==MEN.id)return;requestAnimationFrame(t=>menuLoop(t,id,ts));
  const dt=Math.min(0.05,(ts-prev)/1000||0.016);MEN.t+=dt;
  const ny=$('#ny');if(ny&&(MEN.t*2|0)!==MEN.nyT){MEN.nyT=MEN.t*2|0;ny.textContent=nyText();}   // отсчёт обновляется дважды в секунду
  if(!MEN.g)return;
  const T=MEN.t,phi=T*30/R_PLANET+0.02,h=60+Math.sin(T*0.2)*10;
  const dir=BASE.clone().multiplyScalar(Math.cos(phi)).addScaledVector(FWD,Math.sin(phi)).normalize();
  const fwd=BASE.clone().multiplyScalar(-Math.sin(phi)).addScaledVector(FWD,Math.cos(phi)).normalize();
  const pos=dir.clone().multiplyScalar(R_PLANET+h);
  const right0=new V3().crossVectors(fwd,dir).normalize(),bank=Math.sin(T*0.35)*0.25;
  const up=dir.clone().multiplyScalar(Math.cos(bank)).addScaledVector(right0,Math.sin(bank)).normalize();
  const right=new V3().crossVectors(fwd,up).normalize();
  const m=new THREE.Matrix4().makeBasis(right,up,fwd.clone().negate());
  MEN.g.position.copy(pos);MEN.g.quaternion.setFromRotationMatrix(m);
  animCraft(MEN.g,dt,MEN.an.kind==='heli'?0.6:0.55);
  const D=Math.max(14,MEN.an.size*1.5)*(cam.aspect<1?1.7:1),a=T*0.15+0.6;
  const off=right.clone().multiplyScalar(Math.sin(a)*D).addScaledVector(fwd,-Math.cos(a)*D).addScaledVector(dir,D*0.22+2);
  cam.position.copy(pos).add(off);cam.up.copy(dir);cam.lookAt(pos.clone().addScaledVector(dir,0.6));
  const f=clamp(h/520,0,1);W.sc.background.copy(skyLo).lerp(skyHi,0.12+f);W.sc.fog.color.copy(W.sc.background);
  snowTick(dt,cam);gl.render(W.sc,cam);
}
function menuInfo(){const c=activeCraft();$('#minfo').innerHTML=`<span class="mono">${fmt(S.money)} кр</span> · <span>${c?esc(c.name):'нет машины'}</span>${WINTER?'<div id="ny" class="mono" style="margin-top:6px;color:var(--amber)">'+nyText()+'</div>':''}`;}
function mpanel(kind){
  const p=$('#mpanel');if(!kind){p.hidden=true;p.innerHTML='';$('#mbtns').hidden=false;return;}
  $('#mbtns').hidden=true;p.hidden=false;const s=ST();
  if(kind==='settings'){
    p.innerHTML=`<h2>Настройки</h2>
    <label class="srow"><span>Музыка</span><input type="range" id="smus" min="0" max="1" step="0.05" value="${s.mus}"></label>
    <label class="srow"><span>Звуки</span><input type="range" id="ssfx" min="0" max="1" step="0.05" value="${s.sfx}"></label>
    <label class="srow chk"><input type="checkbox" id="smute" ${s.mute?'checked':''}><span>Выключить всё (клавиша N в полёте)</span></label>
    <label class="srow chk"><input type="checkbox" id="smouse" ${s.mouse?'checked':''}><span>Самолёт идёт за мышью</span></label>
    <label class="srow chk"><input type="checkbox" id="ssas" ${s.sas?'checked':''}><span>Автостабилизация при старте полёта</span></label>
    <label class="srow chk"><input type="checkbox" id="sinv" ${s.inv?'checked':''}><span>Инвертировать тангаж (W вверх)</span></label>
    <label class="srow chk"><input type="checkbox" id="scut" ${s.cuts!==false?'checked':''}><span>Показывать заставки перед миссиями</span></label>
    <label class="srow chk"><input type="checkbox" id="sstat" ${s.stats!==false?'checked':''}><span>Анонимная статистика (устройство, время игры, прогресс; без имён и IP)</span></label>
    <label class="srow"><span>Зима</span><select class="btn" id="swin"><option value="auto" ${s.winter==='auto'?'selected':''}>По дате (с декабря по 20 января)</option><option value="on" ${s.winter==='on'?'selected':''}>Всегда</option><option value="off" ${s.winter==='off'?'selected':''}>Выключена</option></select></label>
    <div class="btns"><button class="btn pri" data-m="back">Назад</button><button class="btn warn" id="sreset">Сбросить прогресс</button></div>`;
    $('#smus').oninput=e=>{s.mus=+e.target.value;applyVol();saveS();};
    $('#ssfx').oninput=e=>{s.sfx=+e.target.value;applyVol();saveS();};
    $('#ssfx').onchange=()=>AUD.ring();
    $('#smute').onchange=e=>{s.mute=e.target.checked;applyVol();saveS();};
    $('#smouse').onchange=e=>{s.mouse=e.target.checked;saveS();};
    $('#ssas').onchange=e=>{s.sas=e.target.checked;saveS();};
    $('#sinv').onchange=e=>{s.inv=e.target.checked;IN.inv=s.inv;saveS();};
    $('#scut').onchange=e=>{s.cuts=e.target.checked;saveS();};
    $('#sstat').onchange=e=>{s.stats=e.target.checked;STAT.on=e.target.checked;if(!e.target.checked)STAT.q.length=0;saveS();};
    $('#swin').onchange=e=>{s.winter=e.target.value;saveS();if(applyWinter())reloadWorld();menuInfo();};
    let arm=false;$('#sreset').onclick=e=>{if(!arm){arm=true;e.target.textContent='Точно? Нажми ещё раз';setTimeout(()=>{arm=false;if(e.target.isConnected)e.target.textContent='Сбросить прогресс';},3000);return;}
      const st=S.settings,dr=S.drafts,ac=S.ach;S=newSave();S.settings=st;S.drafts=dr;S.ach=ac;saveS();menuInfo();e.target.textContent='Сброшено';};
  }else{
    p.innerHTML=`<h2>Управление</h2><div class="help">
    <span>Мышь</span><span>машина разворачивается к курсору (как в War Thunder)</span>
    <span>Shift / C</span><span>газ больше / меньше · Z полный · X ноль</span>
    <span>W A S D</span><span>ручной тангаж и крен · S на себя</span>
    <span>Q / E</span><span>руль направления · у вертолёта поворот</span>
    <span>Пробел</span><span>тормоз колёс</span>
    <span>T</span><span>автостабилизация (SAS) вкл/выкл</span>
    <span>V · M · I · N</span><span>камера · мышь · инверсия · звук</span>
    <span>Esc / P</span><span>пауза</span></div>
    <p class="note">Теперь физика настоящая: твёрдое тело с тензором инерции, каждое крыло и стабилизатор считаются отдельно. Центр масс должен быть чуть впереди центра подъёма, шасси ставь треугольником. В конструкторе смотри «Запас устойчивости».</p>
    <div class="btns"><button class="btn pri" data-m="back">Назад</button></div>`;
  }
}
$('#menu').addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
  if(m==='back')mpanel(null);
  else if(m==='settings'||m==='help')mpanel(m);
  else if(m==='free'){const c=activeCraft();if(!c||!analyze(c.cells).valid){toast('Нужна исправная машина');return;}hideMenu();startFlight(null);}
  else{hideMenu();if(m==='editor')openEditor(null);else go(m);}
});
$('#menubtn').addEventListener('click',()=>{if(FLY.running)return;showMenu();});
