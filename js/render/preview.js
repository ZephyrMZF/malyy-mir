'use strict';
/* preview.js — Предпросмотр машины в ангаре и конструкторе */

/* ---------- предпросмотр ---------- */
const PV={r:null,sc:null,cam:null,g:null,on:false};
function pvStart(){
  const cv=$('#prev');if(!cv||PV.on)return;
  try{PV.r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}catch(e){cv.replaceWith(Object.assign(document.createElement('p'),{className:'note',textContent:'3D-просмотр недоступен: нет WebGL'}));return;}
  PV.sc=new THREE.Scene();addLights(PV.sc);PV.cam=new THREE.PerspectiveCamera(40,2,0.1,200);PV.on=true;PV.g=null;
  const loop=()=>{if(!PV.on)return;requestAnimationFrame(loop);const cv2=PV.r.domElement;const w=cv2.clientWidth,h=cv2.clientHeight;if(cv2.width!==w||cv2.height!==h){PV.r.setSize(w,h,false);PV.cam.aspect=w/h;PV.cam.updateProjectionMatrix();}
    if(PV.g){PV.g.rotation.y+=0.012;const a=PV.anim;if(a){a.props.forEach(p=>p.rotation.z+=.5);a.rotors.forEach(p=>p.rotation.y+=.4);a.tails.forEach(p=>p.rotation.x+=.5);}}
    PV.r.render(PV.sc,PV.cam);};
  loop();
}
function pvStop(){if(!PV.on)return;PV.on=false;if(PV.g){disposeGroup(PV.g);PV.g=null;}try{PV.r.dispose();PV.r.forceContextLoss();}catch(e){}PV.r=null;}
function pvUpdate(cells,an){
  if(!PV.on)pvStart();if(!PV.on)return;
  if(PV.g){PV.sc.remove(PV.g);disposeGroup(PV.g);PV.g=null;PV.anim=null;}
  if(!cells.length)return;
  const wrap=new THREE.Group();const m=buildCraft(cells,an);wrap.add(m);wrap.userData.mats=m.userData.mats;PV.g=wrap;PV.anim=m.userData.anim;PV.sc.add(wrap);
  const d=Math.max(8,an.size)*1.35;PV.cam.position.set(0,d*0.55,d);PV.cam.lookAt(0,0,0);
}
