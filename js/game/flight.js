'use strict';
/* flight.js — Игровой цикл полёта: старт, шаг физики, камера, HUD, финиш, пауза */

/* ---------- полёт ---------- */
let gl=null,cam=null,fl=null,craftG=null,mis=null,wps=[],boom=null;
const FLY={running:false,paused:false,far:false,t:0,ended:false,hint:0,camUp:new V3(0,1,0)};
const MS={x:0,y:0,seen:false};
const IN={pitch:0,roll:0,yaw:0,tUp:0,tDown:0,keys:{},touchPitch:0,touchRoll:0,touchYaw:0};
function ensureGL(){
  if(gl)return true;
  try{gl=new THREE.WebGLRenderer({canvas:$('#gl'),antialias:true});}catch(e){toast('Для полёта нужен WebGL, а он недоступен в этом браузере');return false;}
  gl.setPixelRatio(Math.min(devicePixelRatio||1,2));cam=new THREE.PerspectiveCamera(65,1,0.3,6000);
  if(!W.ready){applyWinter();buildWorld();}
  addEventListener('resize',resizeGL);resizeGL();return true;
}
function resizeGL(){if(!gl)return;const w=innerWidth,h=innerHeight;gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
function clearDyn(){while(W.dyn.children.length){const o=W.dyn.children.pop();o.traverse&&o.traverse(x=>{if(x.geometry)x.geometry.dispose();});}craftG=null;wps=[];boom=null;}
function startFlight(mid){
  const c=activeCraft();if(!c)return;const an=analyze(c.cells);if(!an.valid){toast('Эта машина не готова к полёту');return;}
  if(!ensureGL())return;
  clearDyn();
  mis=mid?MISSIONS.find(m=>m.id===mid):null;
  fl=new Flight(an,mis?mis.cargo:0);fl.craft=c;fl.sas=ST().sas!==false;
  const th=-110/R_PLANET,dir=BASE.clone().multiplyScalar(Math.cos(th)).addScaledVector(FWD,Math.sin(th)).normalize();
  const tg=BASE.clone().multiplyScalar(-Math.sin(th)).addScaledVector(FWD,Math.cos(th)).normalize();
  fl.place(dir,tg);
  craftG=buildCraft(c.cells,an);W.dyn.add(craftG);
  // путевые точки
  let prev=fl.pos.clone();
  if(mis)mis.wp.forEach((w,i)=>{
    const d=dirAt(w.h,w.d),o=new THREE.Group(),land=w.k==='land';
    const pos=d.clone().multiplyScalar(R_PLANET+(land?0:w.a));
    const mat=new THREE.MeshBasicMaterial({color:0xffb23e,transparent:true,opacity:0.9});
    const beamH=land?120:w.a+90;
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,beamH,6),new THREE.MeshBasicMaterial({color:0xffb23e,transparent:true,opacity:0.22,depthWrite:false}));
    beam.position.copy(d).multiplyScalar(R_PLANET+beamH/2);beam.quaternion.setFromUnitVectors(new V3(0,1,0),d);o.add(beam);
    let r=18;
    if(land&&w.d===0){r=24;}
    else if(land){const f=new V3().crossVectors(d,Math.abs(d.y)>0.9?new V3(1,0,0):new V3(0,1,0)).normalize();
      const a=makeDisc(d,24,0.16,0xe8a93c),b=makeDisc(d,19.5,0.2,0x2f3540);o.add(a,b);
      const h1=makeStrip(d,f,12,2,0.24,0xf2f2f2),t2=new V3().crossVectors(d,f).normalize();o.add(h1,makeStrip(d,t2,12,2,0.24,0xf2f2f2));r=24;}
    else{const ring=new THREE.Mesh(new THREE.TorusGeometry(r,0.9,8,36),mat);ring.position.copy(pos);const t=pos.clone().sub(prev).normalize();if(t.lengthSq()<0.1)t.set(0,0,1);ring.quaternion.setFromUnitVectors(new V3(0,0,1),t);o.add(ring);}
    W.dyn.add(o);wps.push({k:w.k,pos:land?d.clone().multiplyScalar(R_PLANET):pos,dir:d,r,grp:o,mat,beam});
    prev=pos;
  });
  mis&&(mis.i=0);
  FLY.i=0;FLY.t=0;FLY.hold=0;FLY.ended=false;FLY.paused=false;FLY.strand=0;FLY.hint=12;
  wpState();
  document.body.classList.add('flying');
  $('#app').style.display='none';$('#gl').style.display='block';$('#hud').hidden=false;
  const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;$('#touch').hidden=!touch;$('#hud').classList.toggle('tc',touch);
  $('#hint').innerHTML=an.kind==='heli'
   ?'Мышь ведёт машину к курсору (W/A/S/D/Q/E отключают её, шевельни мышь чтобы вернуть) · <kbd>Shift</kbd>/<kbd>C</kbd> общий шаг · <kbd>M</kbd> мышь вкл/выкл · <kbd>W</kbd><kbd>S</kbd><kbd>A</kbd><kbd>D</kbd> ручной режим · <kbd>Q</kbd><kbd>E</kbd> поворот · <kbd>T</kbd> автостабилизация'
   :'Мышь ведёт самолёт к курсору (W/A/S/D/Q/E отключают её, шевельни мышь чтобы вернуть) · <kbd>Shift</kbd> газ · <kbd>C</kbd> меньше · <kbd>Пробел</kbd> тормоз · <kbd>M</kbd> мышь вкл/выкл · <kbd>W</kbd><kbd>S</kbd><kbd>A</kbd><kbd>D</kbd> ручной режим · <kbd>V</kbd> камера';
  if(touch)$('#hint').innerHTML='Слева стик: наклон и крен. Справа рычаг газа, ⟲ ⟳ руль, SAS автостабилизация.';
  $('#hint').style.display='block';
  FLY.camUp.set(0,1,0);MOUSE.active=false;setMouse(ST().mouse!==false&&!touch,false);
  updateCraftMesh(0);updateCam(0,true);
  MEN.on=false;MEN.id++;$('#menu').hidden=true;SCREEN='fly';AUD.startFlight(an.kind==='heli'?'heli':(an.jetPower>an.propPower?'jet':'prop'));applyMusic();
  FLY.running=true;last=performance.now();acc=0;const my=++loopId;requestAnimationFrame(t=>loop(t,my));
}
function wpState(){wps.forEach((w,i)=>{w.grp.visible=i>=FLY.i;const act=i===FLY.i;if(w.mat)w.mat.opacity=act?0.95:0.3;w.beam.material.opacity=act?0.3:0.08;});}
function endFlight(){
  FLY.running=false;document.body.classList.remove('flying');MOUSE.active=false;
  $('#app').style.display='';$('#gl').style.display='none';$('#hud').hidden=true;$('#ov').style.display='none';
  for(const k in IN.keys)IN.keys[k]=false;
  AUD.stopFlight();SCREEN='app';applyMusic();
  go(mis?'missions':'hangar');
}
function showOv(html){$('#ovbox').innerHTML=html;$('#ov').style.display='flex';}
function finish(ok,reason){
  if(FLY.ended)return;FLY.ended=true;S.stats=S.stats||{};if(ok)AUD.win();
  let txt='',pay=0;
  if(ok){const first=!S.done[mis.id];pay=first?mis.reward:Math.round(mis.reward*0.4);S.money+=pay;S.done[mis.id]=true;S.streak=(S.streak||0)+1;if(S.streak>=3)unlockHidden('h2');achAfterMission();if(mis.id==='ny')ach('santa');txt=`<h2 style="color:var(--green)">Миссия выполнена</h2><p class="mut">${esc(mis.name)}</p><div class="big" style="color:var(--amber)">+${fmt(pay)} кр</div>${storyAfter(mis.id,first)}`;}
  else{S.streak=0;const c=fl.craft;let fee=0;if(fl.crashed){fee=Math.max(100,Math.round(c.paid*0.08));fee=Math.min(fee,S.money);S.money-=fee;}
    txt=`<h2 style="color:var(--red)">${fl.crashed?'Авария':'Миссия провалена'}</h2><p>${esc(reason)}</p>${fee?`<div class="big" style="color:var(--red)">−${fmt(fee)} кр</div><p class="note">Стоимость ремонта</p>`:''}`;}
  saveS();
  const delay=fl.crashed?900:0;setTimeout(()=>showOv(`${txt}<div class="btns"><button class="btn pri" id="ovok">В ангар</button><button class="btn" id="ovagain">Ещё раз</button></div>`),delay);
  setTimeout(()=>{const a=$('#ovok'),b=$('#ovagain');if(a)a.onclick=endFlight;if(b)b.onclick=()=>{$('#ov').style.display='none';const id=mis?mis.id:null;FLY.running=false;startFlight(id);};},delay+50);
}
function missionTick(dt){
  if(!mis||FLY.ended)return;
  FLY.t+=dt;
  if(mis.limit&&FLY.t>mis.limit){finish(false,'Время вышло.');return;}
  if(fl.crashed){finish(false,fl.reason+'.');return;}
  const w=wps[FLY.i];
  if(w.k==='ring'){if(fl.pos.distanceTo(w.pos)<w.r)advance();}
  else{
    const arc=Math.acos(clamp(fl.pos.clone().normalize().dot(w.dir),-1,1))*R_PLANET;
    if(fl.onGround&&arc<w.r&&fl.spd<1.3){FLY.hold+=dt;if(FLY.hold>0.8)advance();}else FLY.hold=0;
    if(fl.fuel<=0&&fl.onGround&&fl.spd<0.8){FLY.strand+=dt;if(FLY.strand>2.5)finish(false,'Топливо кончилось вдали от цели.');}else FLY.strand=0;
  }
}
function advance(){AUD.ring();FLY.i++;FLY.hold=0;if(FLY.i>=wps.length){finish(true);return;}wpState();toast('Точка пройдена');}
let last=0,acc=0,loopId=0;const HS=1/240;
function loop(ts,id){
  if(!FLY.running||id!==loopId)return;requestAnimationFrame(t=>loop(t,id));
  const dt=Math.min(0.05,(ts-last)/1000||0);last=ts;
  if(!FLY.paused){acc+=dt;let n=0;while(acc>=HS&&n++<20){simStep(HS);acc-=HS;}}
  draw(dt);
}
function simStep(h){
  const k=IN.keys;
  const pitch=((k.KeyS||k.ArrowDown?1:0)-(k.KeyW||k.ArrowUp?1:0))*(IN.inv?-1:1)+IN.touchPitch;
  const roll=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+IN.touchRoll;
  const yaw=(k.KeyE?1:0)-(k.KeyQ?1:0)+IN.touchYaw;
  const tu=(k.ShiftLeft||k.ShiftRight||k.KeyR?1:0)-(k.KeyC||k.KeyF?1:0);
  fl.thr=clamp(fl.thr+tu*0.5*h,0,1);
  const ma=mouseAimDemand();
  const mp=pitch+ma.p,mr=roll+ma.r,my=yaw;
  fl.brake=!!k.Space;
  if(fl.crashed&&!FLY.ended&&!mis){FLY.ended=true;setTimeout(()=>showOv('<h2 style="color:var(--red)">Авария</h2><p>'+esc(fl.reason)+'</p><div class="btns"><button class="btn pri" id="ovok">В ангар</button></div>'),900);setTimeout(()=>{const a=$('#ovok');if(a)a.onclick=endFlight;},950);}
  fl.step(h,{pitch:clamp(mp,-1,1),roll:clamp(mr,-1,1),yaw:clamp(my,-1,1)});
  if(fl.crashed&&!boom){boom=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),new THREE.MeshBasicMaterial({color:0xff8a2a,transparent:true,opacity:0.9}));boom.position.copy(fl.pos);boom.userData.t=0;W.dyn.add(boom);craftG.visible=false;AUD.crash();}
  missionTick(h);
}
function updateCraftMesh(dt){
  craftG.position.copy(fl.refPos);craftG.quaternion.copy(fl.q);
  const a=craftG.userData.anim,t=fl.fuel>0?fl.thr:0;
  a.props.forEach(p=>p.rotation.z+=dt*(8+t*80));a.rotors.forEach(p=>p.rotation.y+=dt*(t>0.02?(10+t*26):2));a.tails.forEach(p=>p.rotation.x+=dt*(t>0.02?30:0));
  a.flames.forEach(f=>{f.visible=t>0.05;f.scale.set(1,1+t*0.6+Math.random()*0.2,1);});
}
function updateCam(dt,snap){
  const s=Math.max(1,fl.an.size/12),back=(FLY.far?30:16)*s,upH=(FLY.far?10:5.5)*s;
  const des=fl.pos.clone().add(new V3(0,upH,back).applyQuaternion(fl.q));
  cam.position.lerp(des,snap?1:1-Math.exp(-7*dt));
  const up=fl.pos.clone().normalize();
  // камера почти не кренится вслед за самолётом, так мышь работает корректно
  const cu=new V3(0,1,0).applyQuaternion(fl.q).lerp(up,0.65).normalize();
  FLY.camUp.lerp(cu,snap?1:1-Math.exp(-5*dt)).normalize();cam.up.copy(FLY.camUp);
  cam.lookAt(fl.pos.clone().add(new V3(0,0.4*s,-10*s).applyQuaternion(fl.q)));
  if(cam.position.length()<R_PLANET+2)cam.position.setLength(R_PLANET+2);
}
const skyLo=new THREE.Color(0x8cc4ef),skyHi=new THREE.Color(0x050914);
function draw(dt){
  updateCraftMesh(dt);updateCam(dt,false);snowTick(dt,cam);achFlightTick(dt);hiddenTick();
  AUD.flightTick(fl);AUD.intensity(clamp(fl.spd/60,0,1));
  if(boom){boom.userData.t+=dt;const t=boom.userData.t;boom.scale.setScalar(2+t*14);boom.material.opacity=Math.max(0,0.9-t*0.8);}
  const f=clamp(fl.hgt/520,0,1);W.sc.background.copy(skyLo).lerp(skyHi,Math.pow(f,0.8));W.sc.fog.color.copy(W.sc.background);W.sc.fog.far=2200+f*2000;
  gl.render(W.sc,cam);
  // HUD
  $('#gs').textContent=fmt(fl.spd);$('#ga').textContent=fmt(Math.max(0,fl.hgt));
  $('#gt').textContent=Math.round(fl.thr*100)+'%';$('#gtb').style.width=fl.thr*100+'%';
  const fp=fl.fuel/fl.an.fuelCap;$('#gf').textContent=Math.round(fp*100)+'%';$('#gfb').style.width=fp*100+'%';$('#gfb').style.background=fp<0.15?'var(--red)':'';
  $('#thri').style.height=fl.thr*100+'%';
  $('#tsas').style.background=fl.sas?'rgba(255,178,62,.5)':'rgba(255,255,255,.12)';
  if(FLY.hint>0){FLY.hint-=dt;if(FLY.hint<=0)$('#hint').style.display='none';}
  const ot=$('#otitle'),ox=$('#otext'),mkEl=$('#mk');
  if(mis&&!FLY.ended){
    const w=wps[FLY.i];const dist=fl.pos.distanceTo(w.pos);
    ot.textContent=mis.name;
    ox.textContent=(w.k==='ring'?'Кольцо ':'Посадка ')+(FLY.i+1)+' из '+wps.length+' · '+fmt(dist)+' м'+(w.k==='land'?(FLY.hold>0?' · стой':(fl.onGround&&fl.spd>1.3?' · тормоз: Пробел':'')):'');
    $('#timer').textContent=mis.limit?Math.max(0,Math.ceil(mis.limit-FLY.t))+' с':Math.floor(FLY.t/60)+':'+String(Math.floor(FLY.t%60)).padStart(2,'0');
    const tp=w.pos.clone();if(w.k==='land')tp.addScaledVector(w.dir,8);
    const v=tp.clone().project(cam);let sx=v.x,sy=v.y;if(v.z>1){sx=-sx;sy=-sy;}
    const W2=innerWidth,H2=innerHeight,m=46;let px=(sx*0.5+0.5)*W2,py=(-sy*0.5+0.5)*H2;
    px=clamp(px,m,W2-m);py=clamp(py,m+50,H2-m-90);mkEl.style.display='block';mkEl.style.left=px+'px';mkEl.style.top=py+'px';$('#mkd').textContent=fmt(dist)+' м';
  }else if(!mis){ot.textContent='Свободный полёт';ox.textContent='Планета Кроха, Ø 1000 м. Длина экватора около 3,1 км.';mkEl.style.display='none';$('#timer').textContent='';}
  else mkEl.style.display='none';
}
