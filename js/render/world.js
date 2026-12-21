'use strict';
/* world.js — Мир: планета, небо, трасса, деревья, кольца */

/* ---------- мир ---------- */
function hash(i,j,k){let h=(i*374761393+j*668265263+k*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function vnoise(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi;const f=t=>t*t*(3-2*t),u=f(xf),v=f(yf),w=f(zf);
  const l=(a,b,t)=>a+(b-a)*t;
  return l(l(l(hash(xi,yi,zi),hash(xi+1,yi,zi),u),l(hash(xi,yi+1,zi),hash(xi+1,yi+1,zi),u),v),l(l(hash(xi,yi,zi+1),hash(xi+1,yi,zi+1),u),l(hash(xi,yi+1,zi+1),hash(xi+1,yi+1,zi+1),u),v),w);}
function fbm(x,y,z){return(vnoise(x,y,z)*0.55+vnoise(x*2.1,y*2.1,z*2.1)*0.3+vnoise(x*4.3,y*4.3,z*4.3)*0.15)*2-1;}
const BASE=new V3(0,1,0),FWD=new V3(0,0,-1),RGT=new V3(1,0,0);
function terrain(d){
  const n=fbm(d.x*3+7,d.y*3,d.z*3),e=fbm(d.x*14,d.y*14+3,d.z*14),ang=d.angleTo(BASE);
  const nn=ang<0.45?Math.max(n,0.05)*(ang/0.45)+0.05*(1-ang/0.45):n;
  return{n:nn,e};
}
function terrainColor(d){
  const t=terrain(d),c=new THREE.Color();
  if(d.y<-0.88)return c.setHex(0xe9f1f7).offsetHSL(0,0,t.e*0.03);
  if(WINTER){   // зима: лёд вместо воды, снег вместо травы
    if(t.n<-0.33)c.setHex(0xa9cde3);else if(t.n<-0.24)c.setHex(0xe4edf3);
    else if(t.n<0.3)c.setHex(0xeef3f8);else if(t.n<0.5)c.setHex(0xd2dee8);else c.setHex(0x8f959e);
    c.offsetHSL(0,0,t.e*0.04);return c;
  }
  if(t.n<-0.33)c.setHex(0x86c3df);
  else if(t.n<-0.24)c.setHex(0xd9c68e);
  else if(t.n<0.3)c.setHex(0x73b05c);
  else if(t.n<0.5)c.setHex(0x3f8a4c);
  else c.setHex(0x8d9199);
  c.offsetHSL(0,0,t.e*0.05);return c;
}
const W={ready:false};
function makeStrip(c,f,len,wid,h,color,lit){
  const segs=Math.max(1,Math.ceil(len/20)),pos=[];const ps=[];
  for(let i=0;i<=segs;i++){const s=-len/2+len*i/segs,th=s/R_PLANET;
    const d=c.clone().multiplyScalar(Math.cos(th)).addScaledVector(f,Math.sin(th));
    const t=c.clone().multiplyScalar(-Math.sin(th)).addScaledVector(f,Math.cos(th));
    const r=new V3().crossVectors(t,d).normalize();
    ps.push([d.clone().multiplyScalar(R_PLANET).addScaledVector(r,-wid/2).normalize().multiplyScalar(R_PLANET+h),d.clone().multiplyScalar(R_PLANET).addScaledVector(r,wid/2).normalize().multiplyScalar(R_PLANET+h)]);}
  for(let i=0;i<segs;i++){const a=ps[i],b=ps[i+1];pos.push(a[0],a[1],b[0],a[1],b[1],b[0]);}
  const arr=[];pos.forEach(p=>arr.push(p.x,p.y,p.z));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));return m;
}
function makeDisc(c,r,h,color){
  const e1=new V3().crossVectors(c,Math.abs(c.y)>0.9?new V3(1,0,0):new V3(0,1,0)).normalize(),e2=new V3().crossVectors(c,e1).normalize();
  const arr=[],N=28,P=i=>{const a=i/N*Math.PI*2;return c.clone().multiplyScalar(R_PLANET).addScaledVector(e1,Math.cos(a)*r).addScaledVector(e2,Math.sin(a)*r).normalize().multiplyScalar(R_PLANET+h);};
  const C=c.clone().multiplyScalar(R_PLANET+h);
  for(let i=0;i<N;i++){const a=P(i),b=P(i+1);arr.push(C.x,C.y,C.z,a.x,a.y,a.z,b.x,b.y,b.z);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
}
const dirAt=(h,d)=>{const th=d/R_PLANET,hr=h*Math.PI/180;const t=FWD.clone().multiplyScalar(Math.cos(hr)).addScaledVector(RGT,Math.sin(hr));return BASE.clone().multiplyScalar(Math.cos(th)).addScaledVector(t,Math.sin(th)).normalize();};
function buildWorld(){
  const sc=new THREE.Scene();W.sc=sc;
  W.sky=new THREE.Color(0x8cc4ef);sc.background=W.sky.clone();sc.fog=new THREE.Fog(0x8cc4ef,500,2200);
  addLights(sc);
  const geo=new THREE.IcosahedronGeometry(R_PLANET,22);const p=geo.attributes.position,col=[];
  for(let i=0;i<p.count;i+=3){const cen=new V3().set((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3).normalize();const c=terrainColor(cen);for(let k=0;k<3;k++)col.push(c.r,c.g,c.b);}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
  sc.add(new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true})));
  // полоса
  sc.add(makeStrip(BASE,FWD,270,16,0.14,0x3a3f48));
  const dash=new THREE.Group();for(let s=-120;s<=120;s+=24){const th=s/R_PLANET;const d=BASE.clone().multiplyScalar(Math.cos(th)).addScaledVector(FWD,Math.sin(th)).normalize();const t=BASE.clone().multiplyScalar(-Math.sin(th)).addScaledVector(FWD,Math.cos(th));dash.add(makeStrip(d,t,10,0.7,0.2,0xf2f2f2));}
  sc.add(dash);
  // ангар и вышка
  const mkB=(w,h,d,col,hd,dist)=>{const dir=dirAt(hd,dist),m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:col}));m.position.copy(dir).multiplyScalar(R_PLANET+h/2);m.quaternion.setFromUnitVectors(new V3(0,1,0),dir);sc.add(m);return m;};
  {const dir=dirAt(90,60),h=makeHangar(),t=BASE.clone().addScaledVector(dir,-BASE.dot(dir)).normalize(),z=new V3().crossVectors(t,dir);
    h.position.copy(dir).multiplyScalar(R_PLANET);h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t,dir,z));sc.add(h);}mkB(5,16,5,0xe5e9ee,90,95);mkB(7,3,7,0xffb23e,90,95).translateY(8);
  // секретная вышка (открывает скрытую миссию h1, см. story.js)
  mkB(4,SECRET.height,4,0xe5e9ee,SECRET.h,SECRET.d);
  mkB(6,5,6,0xff6b5e,SECRET.h,SECRET.d).translateY(SECRET.height-8);
  mkB(2,2,2,0xffd36b,SECRET.h,SECRET.d).translateY(SECRET.height+1);
  // деревья и камни
  const trees=[],rocks=[];let tries=0;
  const pads=[];MISSIONS.forEach(m=>m.wp.forEach(w=>{if(w.k==='land')pads.push(dirAt(w.h,w.d));}));
  let seed=12345;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  while(trees.length<900&&tries++<6000){
    const d=new V3(rnd()*2-1,rnd()*2-1,rnd()*2-1);if(d.lengthSq()>1||d.lengthSq()<0.01)continue;d.normalize();
    if(d.angleTo(BASE)<0.34)continue;if(pads.some(q=>q.angleTo(d)<0.065))continue;
    const t=terrain(d);if(d.y<-0.88)continue;
    if(t.n>-0.18&&t.n<0.5)trees.push(d);else if(t.n>=0.5&&rocks.length<160)rocks.push(d);
  }
  const tm=new THREE.InstancedMesh(new THREE.ConeGeometry(1.7,6,6),new THREE.MeshLambertMaterial({color:WINTER?0x24593f:0x2f7a3f}),trees.length),dm=new THREE.Object3D();
  trees.forEach((d,i)=>{const k=0.7+rnd()*0.9;dm.position.copy(d).multiplyScalar(R_PLANET+3*k);dm.quaternion.setFromUnitVectors(new V3(0,1,0),d);dm.scale.set(k,k,k);dm.updateMatrix();tm.setMatrixAt(i,dm.matrix);});
  sc.add(tm);
  const rm=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.4,0),new THREE.MeshLambertMaterial({color:0x8a8e96}),rocks.length);
  rocks.forEach((d,i)=>{const k=0.6+rnd()*1.6;dm.position.copy(d).multiplyScalar(R_PLANET+0.6*k);dm.quaternion.setFromUnitVectors(new V3(0,1,0),d);dm.scale.set(k,k*0.8,k);dm.updateMatrix();rm.setMatrixAt(i,dm.matrix);});
  sc.add(rm);
  // облака
  const cm=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.92}),46);
  for(let i=0;i<46;i++){const d=new V3(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize();dm.position.copy(d).multiplyScalar(R_PLANET+110+rnd()*110);dm.quaternion.setFromUnitVectors(new V3(0,1,0),d).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0),rnd()*6));dm.scale.set(22+rnd()*26,6+rnd()*5,14+rnd()*20);dm.updateMatrix();cm.setMatrixAt(i,dm.matrix);}
  sc.add(cm);
  W.dyn=new THREE.Group();sc.add(W.dyn);W.snow=WINTER?makeSnow(sc):null;W.ready=true;
}
