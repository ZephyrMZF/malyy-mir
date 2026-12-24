'use strict';
/* input.js — Ввод: клавиатура, мышь (наведение), полный экран */

/* ввод */
const TOUCH=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const MOUSE={x:0,y:0,active:false};
const AIMKEYS=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  MOUSE.x=(e.clientX/innerWidth)*2-1;MOUSE.y=(e.clientY/innerHeight)*2-1;
  if(FLY.running&&!FLY.paused&&FLY.mouse)MOUSE.active=true;
});
function mouseAimDemand(){
  if(TOUCH||!FLY.mouse||!MOUSE.active||fl.crashed)return{p:0,r:0};
  const dz=0.08;
  const dead=v=>Math.abs(v)<dz?0:(v-Math.sign(v)*dz)/(1-dz);
  const ax=dead(MOUSE.x),ay=dead(MOUSE.y);
  if(ax===0&&ay===0)return{p:0,r:0};
  ndc.set(MOUSE.x,-MOUSE.y);
  ray.setFromCamera(ndc,cam);
  const qi=fl.q.clone().invert();
  const t=ray.ray.direction.clone().applyQuaternion(qi);
  const pitchErr=Math.atan2(t.y,Math.max(0.15,-t.z));
  const rollErr=Math.atan2(t.x,Math.max(0.05,Math.hypot(t.y,t.z)));
  return{p:clamp(pitchErr*2.2,-1,1),r:clamp(rollErr*2.2,-1,1)};
}
function setMouse(on,keep=true){FLY.mouse=!!on;if(keep){ST().mouse=!!on;saveS();}$('#mbtn').classList.toggle('on',FLY.mouse);if(!FLY.mouse)MOUSE.active=false;}
$('#mbtn').addEventListener('click',()=>{setMouse(!FLY.mouse);toast('Мышь: '+(FLY.mouse?'вкл':'выкл'));});
const GAMEKEYS=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyR','KeyF','KeyC','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight']);
addEventListener('keydown',e=>{
  if(!FLY.running)return;
  if(e.ctrlKey||e.metaKey||e.altKey){e.preventDefault();return;}
  if(GAMEKEYS.has(e.code)){IN.keys[e.code]=true;e.preventDefault();}
  if(AIMKEYS.has(e.code))MOUSE.active=false;
  if(e.repeat)return;
  if(e.code==='KeyT'){fl.sas=!fl.sas;toast('Автостабилизация: '+(fl.sas?'вкл':'выкл'));}
  else if(e.code==='KeyV')FLY.far=!FLY.far;
  else if(e.code==='KeyM'){setMouse(!FLY.mouse);toast('Мышь: '+(FLY.mouse?'вкл':'выкл'));}
  else if(e.code==='KeyI'){IN.inv=!IN.inv;toast('Тангаж: '+(IN.inv?'W вверх, S вниз':'S на себя, W от себя'));}
  else if(e.code==='KeyN'){ST().mute=!ST().mute;applyVol();saveS();toast('Звук: '+(ST().mute?'выкл':'вкл'));}
  else if(e.code==='KeyZ')fl.thr=1;else if(e.code==='KeyX')fl.thr=0;
  else if(e.code==='Escape'||e.code==='KeyP')pause(!FLY.paused);
});
addEventListener('keyup',e=>{if(GAMEKEYS.has(e.code))IN.keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in IN.keys)IN.keys[k]=false;if(FLY.running&&!FLY.ended)pause(true);});
function pause(on){
  if(FLY.ended)return;FLY.paused=on;AUD.pauseOn(on);
  if(on){showOv('<h2>Пауза</h2><div class="btns"><button class="btn pri" id="pc">Продолжить</button><button class="btn" id="px">В ангар</button><button class="btn warn" id="pm">Главное меню</button></div>');$('#pc').onclick=()=>pause(false);$('#px').onclick=()=>{AUD.pauseOn(false);FLY.paused=false;endFlight();};   /* снимаем паузу у звука, иначе эффекты остаются выключенными */$('#pm').onclick=()=>{AUD.pauseOn(false);FLY.paused=false;FLY.ended=true;FLY.running=false;for(const k in IN.keys)IN.keys[k]=false;MOUSE.active=false;showMenu();};}
  else{$('#ov').style.display='none';last=performance.now();}
}
$('#pbtn').addEventListener('click',()=>pause(!FLY.paused));
addEventListener('beforeunload',e=>{if(FLY.running&&!FLY.ended){e.preventDefault();e.returnValue='';return '';}});
$('#fsbtn').addEventListener('click',async()=>{
  try{
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    await document.documentElement.requestFullscreen();
    if(navigator.keyboard&&navigator.keyboard.lock)await navigator.keyboard.lock(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyR','KeyF','KeyC','Escape']);
    toast('Полный экран: клавиши игры перехвачены, Ctrl+W больше не закроет вкладку');
  }catch(err){toast('Полный экран здесь недоступен');}
});
