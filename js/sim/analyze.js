'use strict';
/* analyze.js — Анализ чертежа: масса, центр масс, инерция, аэродинамические поверхности, предупреждения */

/* геометрия деталей относительно центра клетки: y массы, нижняя точка контакта, хрупкость, сопротивление */
const GEO={
 cockpit:{ym:0,hy:-0.52,vlim:6,tlim:40,cdz:.06,cdl:.6},
 body:{ym:0,hy:-0.5,vlim:6,tlim:40,cdz:.05,cdl:.5},
 boom:{ym:0,hy:-0.2,vlim:4,tlim:15,cdz:.015,cdl:.12},
 wing:{ym:.09,hy:0,vlim:3.5,tlim:12,cdz:.004,cdl:.004},
 hstab:{ym:.08,hy:0,vlim:3.5,tlim:10,cdz:.003,cdl:.003},
 vstab:{ym:.68,hy:-0.05,vlim:3.5,tlim:10,cdz:.003,cdl:.003},
 prop:{ym:0,hy:-1.0,vlim:2.5,tlim:6,cdz:.04,cdl:.25,msg:'Винт задел землю'},
 jet:{ym:0,hy:-0.48,vlim:5,tlim:30,cdz:.06,cdl:.3},
 tank:{ym:0,hy:-0.5,vlim:6,tlim:40,cdz:.05,cdl:.5},
 gear:{ym:-0.3,hy:-1.425,vlim:9,tlim:99,cdz:.07,cdl:.25},
 rotor:{ym:.6,hy:-0.41,vlim:5,tlim:30,cdz:.08,cdl:.5},
 tail:{ym:.15,hy:-0.4,vlim:3,tlim:6,cdz:.02,cdl:.1,msg:'Хвостовой винт задел землю'},
 cargo:{ym:0,hy:-0.6,vlim:6,tlim:40,cdz:.07,cdl:.7}
};
function analyze(cells){
  const A={errors:[],warnings:[]},cnt={};
  for(const k in PARTS)cnt[k]=0;
  const cx=(GW-1)/2;
  let M=0,mx=0,mz=0,cost=0;
  for(const c of cells){const p=PARTS[c.t];cnt[c.t]++;M+=p.mass;mx+=p.mass*(c.x-cx);mz+=p.mass*c.z;cost+=p.price;}
  A.cnt=cnt;A.cost=cost;A.n=cells.length;A.mass=M;A.sm=[0,0];A.znp=0;
  A.pm=[];A.surf=[];A.drag=[];A.eng=[];A.wheels=[];A.hull=[];
  if(!cells.length){A.errors.push('Чертёж пуст');A.comX=A.comZ=0;A.valid=false;A.kind='plane';A.size=10;A.wingArea=0;A.propPower=A.jetPower=A.rotorPower=0;A.fuelCap=0;A.gear=0;A.cargo=0;A.bottom=0.6;A.twr=0;return A;}
  A.comX=mx/M*CELL;A.comZ=mz/M*CELL;
  const map=new Map();for(const c of cells)map.set(c.x+','+c.z,c);
  const ck=cells.filter(c=>c.t==='cockpit');
  if(ck.length!==1)A.errors.push(ck.length?'Кабина должна быть одна':'Нужна кабина');
  else{const seen=new Set([ck[0].x+','+ck[0].z]),st=[ck[0]];
    while(st.length){const c=st.pop();for(const d of D4){const k=(c.x+d[0])+','+(c.z+d[1]);if(map.has(k)&&!seen.has(k)){seen.add(k);st.push(map.get(k));}}}
    if(seen.size!==cells.length)A.errors.push('Оторванные детали: '+(cells.length-seen.size)+'. Всё должно касаться кабины гранью.');}
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,bottom=0.5;
  for(const c of cells){
    const t=c.t,g=GEO[t],X=(c.x-cx)*CELL-A.comX,Z=c.z*CELL-A.comZ;
    x0=Math.min(x0,X);x1=Math.max(x1,X);z0=Math.min(z0,Z);z1=Math.max(z1,Z);
    A.pm.push({x:X,y:g.ym,z:Z,m:PARTS[t].mass,fc:t==='tank'?100:t==='cockpit'?25:0,cg:t==='cargo'?1:0});
    const spin=c.x<cx?1:c.x>cx?-1:1;
    if(t==='wing')A.surf.push({t:'wing',x:X,y:0.09,z:Z,A:WING_AREA,slope:4.2,stall:.28,cl0:.1,cd0:.03,kE:.3,kA:.7,kR:0});
    else if(t==='hstab')A.surf.push({t:'hstab',x:X,y:0.08,z:Z,A:1.5,slope:3.6,stall:.3,cl0:0,cd0:.025,kE:.9,kA:.2,kR:0});
    else if(t==='vstab')A.surf.push({t:'vstab',x:X,y:0.68,z:Z,A:1.8,slope:2.8,stall:.35,cl0:0,cd0:.02,kE:0,kA:0,kR:.9});
    A.drag.push({x:X,y:g.ym,z:Z,cdz:g.cdz,cdl:g.cdl});
    if(t==='prop')A.eng.push({k:'prop',x:X,y:0,z:Z,spin});
    else if(t==='jet')A.eng.push({k:'jet',x:X,y:0,z:Z,spin:0});
    else if(t==='rotor')A.eng.push({k:'rotor',x:X,y:1.17,z:Z,spin});
    else if(t==='tail')A.eng.push({k:'tail',x:X+0.33,y:0.15,z:Z,spin:0});
    if(t==='gear'){A.wheels.push({x:X,y:g.hy,z:Z});bottom=Math.max(bottom,-g.hy);}
    else{A.hull.push({x:X,y:g.hy,z:Z,vlim:g.vlim,tlim:g.tlim,msg:g.msg||(t==='wing'||t==='hstab'||t==='vstab'?'Крыло задело землю':'Жёсткое приземление')});bottom=Math.max(bottom,-g.hy);}
  }
  A.bottom=bottom;
  A.wingArea=cnt.wing*WING_AREA;
  A.propPower=cnt.prop*1300;A.jetPower=cnt.jet*2600;A.rotorPower=cnt.rotor*3200;
  A.fuelCap=25+100*cnt.tank;A.gear=cnt.gear;A.cargo=cnt.cargo;
  A.kind=cnt.rotor>0?'heli':'plane';
  A.size=Math.max(x1-x0,z1-z0)+CELL;
  const wFull=(M+A.fuelCap*FUEL_MASS)*G;
  A.twr=(A.propPower+A.jetPower+A.rotorPower)/wFull;
  /* центр масс с топливом и без, фокус крыльев */
  const cgz=(ff,cg)=>{let m=0,s=0;for(const p of A.pm){const mm=p.m+p.fc*ff*FUEL_MASS+p.cg*(cg||0)*CARGO_MASS;m+=mm;s+=mm*p.z;}return s/m;};
  const cgx=(ff,cg)=>{let m=0,s=0;for(const p of A.pm){const mm=p.m+p.fc*ff*FUEL_MASS+p.cg*(cg||0)*CARGO_MASS;m+=mm;s+=mm*p.x;}return s/m;};
  let sa=0,sz=0;for(const s of A.surf){if(s.t==='vstab')continue;const w=s.A*s.slope*(s.t==='hstab'?0.85:1);sa+=w;sz+=w*s.z;}
  if(sa>0){A.znp=sz/sa;const all=[];for(const ff of [0,1])for(const cg of [0,1])all.push((A.znp-cgz(ff,cg))/CELL);A.sm=[Math.min(...all),Math.max(...all)];}
  if(A.kind==='plane'){
    if(A.propPower+A.jetPower<=0)A.errors.push('Нет мотора');
    if(cnt.wing<2)A.errors.push('Нужно хотя бы два крыла');
    else{
      const lo=A.sm[0],hi=A.sm[1];
      if(lo<0.1)A.warnings.push('Центр масс позади фокуса крыльев (запас '+lo.toFixed(1)+' кал. с полным баком или грузом): самолёт неустойчив по тангажу. Подвинь крылья назад или тяжёлое вперёд');
      else if(hi>2.6)A.warnings.push('Центр масс слишком далеко впереди (запас '+hi.toFixed(1)+' кал.): рулей не хватит поднять нос. Подвинь крылья вперёд');
    }
    if(!cnt.hstab)A.warnings.push('Нет стабилизатора: нет руля высоты, тангаж почти не управляется');
    if(!cnt.vstab)A.warnings.push('Нет киля: нет руля направления, курс держится плохо');
    if(A.twr<0.3&&A.errors.length===0)A.warnings.push('Слабая тяга для такой массы');
    const ex=A.eng.filter(e=>e.k==='prop'||e.k==='jet');if(ex.length){const ax=ex.reduce((s,e)=>s+e.x,0)/ex.length-cgx(0.5);if(Math.abs(ax)>0.4)A.warnings.push('Моторы стоят не по оси: тяга будет разворачивать машину');}
  }else{
    if(A.rotorPower<M*G)A.errors.push('Винты не поднимут даже пустую машину');
    else if(A.rotorPower<wFull*1.05)A.warnings.push('С полным баком винтов едва хватает');
    const rs=A.eng.filter(e=>e.k==='rotor'),tl=cnt.tail;
    const spin=rs.reduce((s,e)=>s+e.spin,0);
    if(Math.abs(spin)>0&&!tl&&rs.every(e=>Math.abs(e.x)<0.6))A.warnings.push('Реактивный момент не погашен: поставь хвостовой винт или второй винт с другой стороны');
    else if(Math.abs(spin)>0&&!tl)A.warnings.push('Винты вращаются в одну сторону: нужен хвостовой винт');
    const rx=rs.reduce((s,e)=>s+e.x,0)/rs.length,rz=rs.reduce((s,e)=>s+e.z,0)/rs.length;
    const off=Math.hypot(rx-cgx(0.5),rz-cgz(0.5));
    if(off>0.8)A.warnings.push('Центр масс сдвинут от центра винтов на '+off.toFixed(1)+' м: машина будет висеть с наклоном');
  }
  if(cnt.gear<2)A.warnings.push('Меньше двух колёс: взлёт и посадка на брюхо'+(cnt.prop?', винт заденет землю':''));
  else{
    const pts=A.wheels.map(w=>[w.x,w.z]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const lo=[],up=[];for(const p of pts){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=1e-9)lo.pop();lo.push(p);}
    for(const p of pts.slice().reverse()){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=1e-9)up.pop();up.push(p);}
    const hull=lo.slice(0,-1).concat(up.slice(0,-1));
    let bad=hull.length<3;
    if(!bad){for(const ff of [0,1])for(const cgo of [0,1]){const c=[cgx(ff,cgo),cgz(ff,cgo)];for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length];if(cr(a,b,c)<0.15){bad=true;}}}}
    if(bad)A.warnings.push('Центр масс вне опоры шасси: машина встанет на нос или хвост. Расставь колёса в два ряда: одни впереди центра масс, другие позади');
  }
  A.valid=A.errors.length===0;
  return A;
}
function clFun(a,slope,stall,cl0){
  // a в (-pi,pi]
  const ax=Math.abs(a);
  if(ax<=stall)return cl0+slope*a;
  const sg=a>0?1:-1,top=cl0+slope*stall;
  let g;if(ax<0.6){g=top+(1.1*Math.sin(1.2)-top)*(ax-stall)/(0.6-stall);}else g=1.1*Math.sin(2*ax);
  return sg>0?g:-(g-2*cl0);
}
