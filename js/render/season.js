'use strict';
/* season.js — Зимний режим: цвета мира, снегопад и отсчёт до Нового года.
   Режим «авто» включает зиму с 1 декабря по 20 января по часам игрока. */

let WINTER=false;
const SKY_SUMMER=0x8cc4ef,SKY_WINTER=0xc3d5e5;

/* Зима по дате: декабрь и первые 20 дней января */
function winterAuto(d=new Date()){const m=d.getMonth();return m===11||(m===0&&d.getDate()<=20);}

/* Читает настройку («auto», «on», «off») и выставляет WINTER. Возвращает true, если режим сменился. */
function applyWinter(){
  const mode=(S&&S.settings&&S.settings.winter)||'auto';
  const now=mode==='on'?true:mode==='off'?false:winterAuto();
  const changed=now!==WINTER;WINTER=now;
  skyLo.set(WINTER?SKY_WINTER:SKY_SUMMER);
  return changed;
}

/* Применить зиму сразу: пересобрать мир, если он уже был построен */
function reloadWorld(){
  if(!W.ready)return;
  buildWorld();
  if(MEN.on&&MEN.g)W.dyn.add(MEN.g);
}

/* ---------- снегопад ----------
   Снежинки лежат в мире и обёрнуты вокруг камеры коробкой SNOW_BOX, поэтому при полёте
   они проносятся мимо. Падают к центру планеты. */
const SNOW_N=900,SNOW_BOX=70;
function makeSnow(scene){
  const pos=new Float32Array(SNOW_N*3);
  for(let i=0;i<pos.length;i++)pos[i]=(Math.random()-0.5)*SNOW_BOX*2;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  // круглая снежинка: радиальный градиент на маленьком canvas
  const cv=document.createElement('canvas');cv.width=cv.height=32;const cx=cv.getContext('2d'),gr=cx.createRadialGradient(16,16,1,16,16,15);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.5,'rgba(255,255,255,0.8)');gr.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=gr;cx.fillRect(0,0,32,32);
  const m=new THREE.PointsMaterial({color:0xffffff,size:0.6,map:new THREE.CanvasTexture(cv),transparent:true,opacity:0.9,depthWrite:false,fog:false});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.userData.t=0;scene.add(p);
  return p;
}
const _snowDown=new THREE.Vector3();
function snowTick(dt,camera){
  const p=W.snow;if(!p)return;
  const a=p.geometry.attributes.position,arr=a.array,B=SNOW_BOX*2;
  p.userData.t+=dt;const t=p.userData.t;
  _snowDown.copy(camera.position).normalize().multiplyScalar(-4*dt);   // 4 м/с вниз по местной вертикали
  const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;
  for(let i=0;i<SNOW_N;i++){
    const k=i*3,sw=Math.sin(t*0.7+i)*0.6*dt;
    let x=arr[k]+_snowDown.x+sw,y=arr[k+1]+_snowDown.y,z=arr[k+2]+_snowDown.z+sw;
    // держим снежинку в коробке вокруг камеры (координаты мировые)
    x=cx+((x-cx+SNOW_BOX)%B+B)%B-SNOW_BOX;y=cy+((y-cy+SNOW_BOX)%B+B)%B-SNOW_BOX;z=cz+((z-cz+SNOW_BOX)%B+B)%B-SNOW_BOX;
    arr[k]=x;arr[k+1]=y;arr[k+2]=z;
  }
  a.needsUpdate=true;
}

/* ---------- отсчёт до Нового года ---------- */
function nyText(now=new Date()){
  const y=now.getFullYear();
  if(now.getMonth()===0)return 'С Новым '+y+' годом!';
  const left=new Date(y+1,0,1)-now;if(left<=0)return 'С Новым годом!';
  const d=Math.floor(left/864e5),h=Math.floor(left/36e5)%24,m=Math.floor(left/6e4)%60,s=Math.floor(left/1e3)%60;
  const p=n=>String(n).padStart(2,'0');
  return 'До Нового года: '+d+' дн. '+p(h)+':'+p(m)+':'+p(s);
}
