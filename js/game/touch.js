'use strict';
/* touch.js — Сенсорное управление для телефона */

/* сенсорное управление */
(function(){
  const st=$('#stick'),kn=$('#knob');let sid=null;
  const mv=e=>{const r=st.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}kn.style.transform=`translate(${dx*40}px,${dy*40}px)`;IN.touchRoll=dx;IN.touchPitch=dy;};
  st.addEventListener('pointerdown',e=>{sid=e.pointerId;st.setPointerCapture(sid);mv(e);});
  st.addEventListener('pointermove',e=>{if(e.pointerId===sid)mv(e);});
  const up=e=>{if(e.pointerId!==sid)return;sid=null;kn.style.transform='';IN.touchRoll=IN.touchPitch=0;};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  const th=$('#thr');let tid=null;
  const tm=e=>{const r=th.getBoundingClientRect();if(fl)fl.thr=clamp(1-(e.clientY-r.top)/r.height,0,1);};
  th.addEventListener('pointerdown',e=>{tid=e.pointerId;th.setPointerCapture(tid);tm(e);});
  th.addEventListener('pointermove',e=>{if(e.pointerId===tid)tm(e);});
  th.addEventListener('pointerup',()=>tid=null);th.addEventListener('pointercancel',()=>tid=null);
  const hold=(id,v)=>{const b=$(id);const on=e=>{b.setPointerCapture(e.pointerId);IN.touchYaw=v;};const off=()=>IN.touchYaw=0;b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);};
  hold('#yl',-1);hold('#yr',1);
  $('#tsas').addEventListener('click',()=>{if(fl)fl.sas=!fl.sas;});
  $('#tcam').addEventListener('click',()=>{FLY.far=!FLY.far;});
  const br=$('#tbrk');br.addEventListener('pointerdown',e=>{br.setPointerCapture(e.pointerId);IN.keys.Space=true;});
  const bo=()=>{IN.keys.Space=false;};br.addEventListener('pointerup',bo);br.addEventListener('pointercancel',bo);
})();

/* Подсказка «Поверни телефон»: в портрете полёт ставим на паузу и просим перевернуть экран */
(function(){
  if(!matchMedia('(pointer:coarse)').matches)return;
  const d=document.createElement('div');d.id='rot';
  d.innerHTML='<div class="ico">📱</div><h2>Поверни телефон</h2><p>Управление рассчитано на горизонтальный экран: так видно приборы и хватает места для пальцев.</p><button class="btn" id="rotgo">Лететь так</button>';
  document.body.appendChild(d);
  let skip=false;
  $('#rotgo').addEventListener('click',()=>{skip=true;d.style.display='none';});
  const chk=()=>{
    const flying=!$('#hud').hidden;
    if(!flying){skip=false;d.style.display='none';return;}
    const portrait=innerHeight>innerWidth;
    if(portrait&&!skip){
      if(d.style.display!=='flex'){d.style.display='flex';if(FLY.running&&!FLY.paused)pause(true);}
    }else d.style.display='none';
  };
  addEventListener('resize',chk);addEventListener('orientationchange',chk);setInterval(chk,400);
})();
