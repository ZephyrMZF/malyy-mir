'use strict';
/* flight-model.js — Физика полёта: твёрдое тело, аэродинамика, двигатели, шасси, автостабилизация */

class Flight{
  constructor(an,cargoN){
    this.an=an;this.pos=new THREE.Vector3();this.q=new THREE.Quaternion();this.vel=new THREE.Vector3();this.refPos=new THREE.Vector3();
    this.wb=[0,0,0];this.thr=0;this.fuel=an.fuelCap;this.cargoUnits=cargoN||0;this.sas=true;this.brake=false;
    this.onGround=true;this.crashed=false;this.reason='';this.hgt=0;this.spd=0;this.vs=0;this.gs=0;this.rho=1;
    this.hold=false;this.gHold=0;this.mpT=0;this.nz=1;this.scrape=0;this.rollv=0;this.evTouch=0;this.evHard=false;this.stall=false;
    this.de=0;this.da=0;this.dr=0;this.cycP=0;this.cycR=0;this.kap=0;this.tailF=0;this.trimP=0;this.trimR=0;
    this.wasW=an.wheels.map(()=>false);this.wasH=an.hull.map(()=>false);
    this.massProps();
  }
  get mass(){return this.M;}
  massProps(){
    const an=this.an,ff=an.fuelCap>0?this.fuel/an.fuelCap:0,cs=an.cnt.cargo>0?Math.min(1,this.cargoUnits/an.cnt.cargo):0;
    const pm=an.pm;let M=0,sx=0,sy=0,sz=0;
    for(const p of pm){const m=p.m+p.fc*ff*FUEL_MASS+p.cg*cs*CARGO_MASS;p._m=m;M+=m;sx+=m*p.x;sy+=m*p.y;sz+=m*p.z;}
    const cx=sx/M,cy=sy/M,cz=sz/M;
    let Ixx=0,Iyy=0,Izz=0,Ixy=0,Ixz=0,Iyz=0;
    for(const p of pm){const m=p._m,x=p.x-cx,y=p.y-cy,z=p.z-cz,s=m*0.35;
      Ixx+=m*(y*y+z*z)+s;Iyy+=m*(x*x+z*z)+s;Izz+=m*(x*x+y*y)+s;Ixy-=m*x*y;Ixz-=m*x*z;Iyz-=m*y*z;}
    this.M=M;this.cx=cx;this.cy=cy;this.cz=cz;this.Ixx=Ixx;this.Iyy=Iyy;this.Izz=Izz;
    const a=Ixx,b=Ixy,c=Ixz,d=Iyy,e=Iyz,f=Izz;
    const det=a*(d*f-e*e)-b*(b*f-e*c)+c*(b*e-d*c);
    const id=1/det;
    this.inv=[(d*f-e*e)*id,(c*e-b*f)*id,(b*e-c*d)*id,(a*f-c*c)*id,(b*c-a*e)*id,(a*d-b*b)*id];// xx,xy,xz,yy,yz,zz
    this.I=[Ixx,Ixy,Ixz,Iyy,Iyz,Izz];
    const rel=(l)=>{for(const s of l){s.rx=s.x-cx;s.ry=s.y-cy;s.rz=s.z-cz;}};
    rel(an.surf);rel(an.drag);rel(an.eng);rel(an.wheels);rel(an.hull);
    // эффективность рулей
    let Ep=0,Ea=0,Er=0;
    for(const s of an.surf){
      const sz=clamp(s.rz/0.75,-1,1),sx=clamp(s.rx/0.75,-1,1);
      Ep+=s.A*s.kE*Math.abs(s.rz*sz);Ea+=s.A*s.kA*Math.abs(s.rx*sx);Er+=s.A*s.kR*Math.abs(s.rz*sz);
    }
    this.Ep=Ep;this.Ea=Ea;this.Er=Er;
    const nw=Math.max(1,an.wheels.length);
    this.kw=Math.max(8000,M*G/(nw*0.12));this.cw=2*0.7*Math.sqrt(this.kw*M/nw);
    this.kh=M*G*20;this.ch=Math.sqrt(this.kh*M);
    this.reach=an.size*0.6+3;
  }
  place(dir,fwd){
    const an=this.an;
    this.pos.copy(dir).multiplyScalar(R_PLANET+an.bottom+this.cy+0.02);
    const right=new THREE.Vector3().crossVectors(fwd,dir).normalize();
    this.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,dir.clone(),fwd.clone().negate()));
    this.vel.set(0,0,0);this.wb=[0,0,0];this.onGround=true;
    this.syncRef();
  }
  syncRef(){
    const q=this.q,qx=q.x,qy=q.y,qz=q.z,qw=q.w;
    const r00=1-2*(qy*qy+qz*qz),r01=2*(qx*qy-qz*qw),r02=2*(qx*qz+qy*qw),r10=2*(qx*qy+qz*qw),r11=1-2*(qx*qx+qz*qz),r12=2*(qy*qz-qx*qw),r20=2*(qx*qz-qy*qw),r21=2*(qy*qz+qx*qw),r22=1-2*(qx*qx+qy*qy);
    const cx=this.cx,cy=this.cy,cz=this.cz;
    this.refPos.set(this.pos.x-(r00*cx+r01*cy+r02*cz),this.pos.y-(r10*cx+r11*cy+r12*cz),this.pos.z-(r20*cx+r21*cy+r22*cz));
  }
  step(dt,inp){
    if(this.crashed)return;
    this.mpT-=dt;if(this.mpT<=0){this.massProps();this.mpT=0.1;}
    const an=this.an,q=this.q,M=this.M;
    const qx=q.x,qy=q.y,qz=q.z,qw=q.w;
    const r00=1-2*(qy*qy+qz*qz),r01=2*(qx*qy-qz*qw),r02=2*(qx*qz+qy*qw),
          r10=2*(qx*qy+qz*qw),r11=1-2*(qx*qx+qz*qz),r12=2*(qy*qz-qx*qw),
          r20=2*(qx*qz-qy*qw),r21=2*(qy*qz+qx*qw),r22=1-2*(qx*qx+qy*qy);
    const px=this.pos.x,py=this.pos.y,pz=this.pos.z,dist=Math.sqrt(px*px+py*py+pz*pz);
    const ux=px/dist,uy=py/dist,uz=pz/dist;
    const hAbs=Math.max(0,dist-R_PLANET);
    const rho=Math.max(0.03,Math.exp(-hAbs/220));this.rho=rho;
    const vx=this.vel.x,vy=this.vel.y,vz=this.vel.z;
    const vbx=r00*vx+r10*vy+r20*vz,vby=r01*vx+r11*vy+r21*vz,vbz=r02*vx+r12*vy+r22*vz;
    const V=Math.sqrt(vbx*vbx+vby*vby+vbz*vbz);
    const vs=vx*ux+vy*uy+vz*uz;
    const lux=r00*ux+r10*uy+r20*uz,luy=r01*ux+r11*uy+r21*uz,luz=r02*ux+r12*uy+r22*uz;
    const w=this.wb,wx=w[0],wy=w[1],wz=w[2];
    const thrE=this.fuel>0?this.thr:0;
    const kind=an.kind;
    /* ---------- СУ: что делают рули и циклический шаг ---------- */
    let de=0,da=0,dr=0,cycP=0,cycR=0,kap=0,tailF=0;
    const qd=0.5*rho*V*V,qe=Math.max(qd,40);
    const air=!this.onGround;
    if(kind==='plane'){
      if(this.sas){
        const bank=Math.atan2(-lux,luy),gam=Math.asin(clamp(vs/Math.max(V,1),-1,1));
        const alpha=V>3?Math.atan2(-vby,-vbz):0,beta=V>3?Math.atan2(vbx,-vbz):0;
        const kk=clamp((V-8)/14,0,1);
        let qc=0,pc=0,rc=0;
        if(air){
          if(Math.abs(inp.pitch)<0.04){
            if(!this.hold){this.hold=true;this.gHold=gam;}
            qc=clamp(1.6*(this.gHold-gam),-0.45,0.45);
          }else{this.hold=false;qc=inp.pitch*Math.min(1.6,5.5*G/Math.max(V,12));}
          if(qc>0&&alpha>0.2)qc*=clamp((0.29-alpha)/0.09,0,1);
          if(alpha>0.30)qc=Math.min(qc,-2.5*(alpha-0.30));
          if(qc<0&&alpha<-0.2)qc*=clamp((alpha+0.29)/0.09,0,1);
          let err=inp.roll*1.1-bank;if(err>Math.PI)err-=2*Math.PI;else if(err<-Math.PI)err+=2*Math.PI;
          pc=-clamp(3*err,-3,3);
          if(V>8){const ly=Math.max(luy,0.3),om=clamp(G*lux/(ly*Math.max(V,15))*TURNK,-2.2,2.2)*kk;rc+=om*luy;qc+=om*lux*1.05;}
          rc+=-inp.yaw*0.7*kk-2.0*beta*kk;
        }else{this.hold=false;qc=inp.pitch*0.9;}
        const Mx=this.Ixx*6*(qc-wx),Mz=this.Izz*8*(pc-wz),My=this.Iyy*5*(rc-wy);
        if(this.Ep>0)de=clamp(Mx/(qe*this.Ep),-1,1);
        if(this.Ea>0)da=clamp(Mz/(qe*this.Ea),-1,1);
        if(this.Er>0)dr=clamp(My/(qe*this.Er),-1,1);
      }else{this.hold=false;de=inp.pitch;da=-inp.roll;dr=-inp.yaw;}
    }else{
      let Tn=0,hubh=0,nr=0,react=0,armSum=0;
      for(const e of an.eng){if(e.k!=='rotor')continue;const T=3200*thrE*Math.pow(rho,0.8);Tn+=T;hubh+=e.ry+0.5;nr++;react+=-e.spin*0.16*T;armSum+=Math.abs(e.rx)*T;}
      hubh=nr?hubh/nr:1;
      let tailRz=0,ntail=0;for(const e of an.eng)if(e.k==='tail'){tailRz+=e.rz;ntail++;}
      if(ntail)tailRz/=ntail;
      const tmax=750*(0.4+0.6*thrE);
      if(this.sas){
        const th=Math.asin(clamp(-luz,-1,1)),ph=Math.atan2(-lux,luy),u=-vbz;
        if(this.onGround){this.trimP=0;this.trimR=0;}
        else{
          if(Math.abs(inp.pitch)<0.05)this.trimP=clamp(this.trimP+0.02*u*dt,-0.5,0.5);
          if(Math.abs(inp.roll)<0.05)this.trimR=clamp(this.trimR-0.02*vbx*dt,-0.5,0.5);
        }
        const kvP=Math.abs(inp.pitch)<0.05?0.03:0,kvR=Math.abs(inp.roll)<0.05?0.03:0;
        const wxc=clamp(2.2*(inp.pitch*0.45+this.trimP+clamp(kvP*u,-0.3,0.3)-th),-1.5,1.5),wzr=2.2*(inp.roll*0.5+this.trimR-clamp(kvR*vbx,-0.3,0.3)-ph);
        let rc=-inp.yaw*1.3+lux*clamp(u/18,-1,1)*1.4;
        const Mx=this.Ixx*6*(wxc-wx),Mz=this.Izz*6*(-wzr-wz),My=this.Iyy*5*(rc-wy);
        if(Tn>50){cycP=clamp(Mx/(Tn*hubh),-0.35,0.35);cycR=clamp(-Mz/(Tn*hubh),-0.35,0.35);}
        if(ntail&&Math.abs(tailRz)>0.5)tailF=clamp((My-react)/tailRz,-tmax,tmax);
        else if(armSum>1)kap=clamp((My-react)/armSum,-0.3,0.3);
      }else{
        cycP=inp.pitch*0.3;cycR=inp.roll*0.3;tailF=-inp.yaw*tmax*0.8;kap=-inp.yaw*0.25;
      }
    }
    this.de=de;this.da=da;this.dr=dr;this.cycP=cycP;this.cycR=cycR;
    /* ---------- силы и моменты в осях тела ---------- */
    let Fx=0,Fy=0,Fz=0,Tx=0,Ty=0,Tz=0;
    const hg=this.hgt;
    // несущие поверхности
    let stl=false;
    for(const s of an.surf){
      const rx=s.rx,ry=s.ry,rz=s.rz;
      const lvx=vbx+wy*rz-wz*ry,lvy=vby+wz*rx-wx*rz,lvz=vbz+wx*ry-wy*rx;
      let inY,span,dCL;
      if(s.t==='vstab'){inY=-lvx;span=lvy;dCL=-clamp(rz/0.75,-1,1)*s.kR*dr;}
      else{inY=lvy;span=lvx;dCL=-clamp(rz/0.75,-1,1)*s.kE*de+clamp(rx/0.75,-1,1)*s.kA*da;}
      const sp2=inY*inY+lvz*lvz,sp=Math.sqrt(sp2)+1e-6;
      const a=Math.atan2(-inY,-lvz);
      if(s.t==='wing'&&sp>12&&Math.abs(a)>s.stall*1.08)stl=true;
      let CL=clFun(a,s.slope,s.stall,s.cl0)+dCL;
      const sn=Math.sin(a),CD=s.cd0+0.07*CL*CL+1.1*sn*sn;
      const qp=0.5*rho*sp2,L=qp*s.A*CL,D=qp*s.A*CD;
      const fy=(L*(-lvz)+D*(-inY))/sp,fz=(L*inY+D*(-lvz))/sp;
      const fs=-0.5*rho*Math.abs(span)*span*s.A*0.05;
      let fx,fyy;
      if(s.t==='vstab'){fx=-fy;fyy=fs;}else{fx=fs;fyy=fy;}
      Fx+=fx;Fy+=fyy;Fz+=fz;
      Tx+=ry*fz-rz*fyy;Ty+=rz*fx-rx*fz;Tz+=rx*fyy-ry*fx;
    }
    this.stall=stl&&!this.onGround;
    // сопротивление корпуса
    for(const d of an.drag){
      const rx=d.rx,ry=d.ry,rz=d.rz;
      const lvx=vbx+wy*rz-wz*ry,lvy=vby+wz*rx-wx*rz,lvz=vbz+wx*ry-wy*rx;
      const sp=Math.sqrt(lvx*lvx+lvy*lvy+lvz*lvz);
      const k=-0.5*rho*sp;
      const fx=k*d.cdl*lvx,fy=k*d.cdl*lvy,fz=k*d.cdz*lvz;
      Fx+=fx;Fy+=fy;Fz+=fz;Tx+=ry*fz-rz*fy;Ty+=rz*fx-rx*fz;Tz+=rx*fy-ry*fx;
    }
    // двигатели и винты
    let burn=0;
    const gef=1+0.25*Math.max(0,1-hg/8);
    for(const e of an.eng){
      const rx=e.rx,ry=e.ry,rz=e.rz;
      const lvx=vbx+wy*rz-wz*ry,lvy=vby+wz*rx-wx*rz,lvz=vbz+wx*ry-wy*rx;
      if(e.k==='prop'){
        const u=-lvz,T=1300*thrE*Math.pow(rho,0.8)*clamp(1-Math.max(u,0)/85,0.12,1);
        Fz-=T;Tx+=0;Ty+=-rx*(-T);Tx+=ry*(-T);Tz+=0.05*T*e.spin;burn+=1.2*thrE;
      }else if(e.k==='jet'){
        const u=-lvz,T=2600*thrE*Math.pow(rho,0.7)*(0.65+0.35*clamp(u/60,0,1));
        Fz-=T;Tx+=ry*(-T);Ty+=-rx*(-T);burn+=3*thrE;
      }else if(e.k==='rotor'){
        const T=3200*thrE*Math.pow(rho,0.8)*gef;
        let dx=Math.sin(cycR),dz=Math.sin(cycP)-(rx>0?1:rx<0?-1:0)*kap*(Math.abs(rx)>0.5?1:0),dy=1;
        const dn=Math.sqrt(dx*dx+dy*dy+dz*dz);dx/=dn;dy/=dn;dz/=dn;
        let fx=T*dx,fy=T*dy,fz=T*dz;
        // авторотация: набегающий поток снизу крутит винт
        const va=-(lvx*dx+lvy*dy+lvz*dz);
        if(va>3){const f=0.5*rho*4.5*0.9*(va-3)*(va-3)*(1-0.8*thrE);fx+=f*dx;fy+=f*dy;fz+=f*dz;}
        // обдув диска сбоку
        const vh2=lvx*lvx+lvy*lvy+lvz*lvz-(lvx*dx+lvy*dy+lvz*dz)*(lvx*dx+lvy*dy+lvz*dz),vh=Math.sqrt(Math.max(0,vh2));
        const kd=-0.5*rho*0.35*vh;
        fx+=kd*(lvx-(lvx*dx+lvy*dy+lvz*dz)*dx);fy+=kd*(lvy-(lvx*dx+lvy*dy+lvz*dz)*dy);fz+=kd*(lvz-(lvx*dx+lvy*dy+lvz*dz)*dz);
        Fx+=fx;Fy+=fy;Fz+=fz;
        Tx+=ry*fz-rz*fy+0.5*T*dz;Ty+=rz*fx-rx*fz-e.spin*0.16*T;Tz+=rx*fy-ry*fx-0.5*T*dx;
        burn+=1.0*thrE;
      }else if(e.k==='tail'){
        const fx=tailF;Fx+=fx;Ty+=rz*fx;Tz+=-ry*fx;
      }
    }
    this.fuel=Math.max(0,this.fuel-dt*burn);
    /* ---------- земля ---------- */
    let touching=false,scrape=0,rollv=0;
    if(hAbs<this.reach){
      const steer=clamp(inp.yaw+(this.sas?inp.roll*0.7:0),-1,1);
      const gx=-r02,gy=-r12,gz=-r22;
      let frontW=false;for(const wl of an.wheels)if(wl.rz<-0.3){frontW=true;break;}
      const test=(it,i,wheel)=>{
        const rx=it.rx,ry=it.ry,rz=it.rz;
        const wxp=px+r00*rx+r01*ry+r02*rz,wyp=py+r10*rx+r11*ry+r12*rz,wzp=pz+r20*rx+r21*ry+r22*rz;
        const dd=Math.sqrt(wxp*wxp+wyp*wyp+wzp*wzp),pen=R_PLANET-dd;
        const was=wheel?this.wasW:this.wasH;
        if(pen<=0){was[i]=false;return;}
        const nx=wxp/dd,ny=wyp/dd,nz=wzp/dd;
        const lx=vbx+wy*rz-wz*ry,ly=vby+wz*rx-wx*rz,lz=vbz+wx*ry-wy*rx;
        const wvx=r00*lx+r01*ly+r02*lz,wvy=r10*lx+r11*ly+r12*lz,wvz=r20*lx+r21*ly+r22*lz;
        const vn=wvx*nx+wvy*ny+wvz*nz;
        const k=wheel?this.kw:this.kh,c=wheel?this.cw:this.ch;
        let N=k*Math.min(pen,0.8)-c*vn;if(N<0)N=0;
        const tx=wvx-vn*nx,ty=wvy-vn*ny,tz=wvz-vn*nz,ts=Math.sqrt(tx*tx+ty*ty+tz*tz);
        if(!was[i]){
          was[i]=true;
          const lim=wheel?9:it.vlim;
          if(-vn>1.5){this.evTouch=Math.max(this.evTouch,-vn);}
          if(-vn>lim){this.crashed=true;this.reason=wheel?'Жёсткое приземление':it.msg;}
        }
        if(!wheel&&pen>0.04&&ts>it.tlim){this.crashed=true;this.reason=it.msg+' на большой скорости';}
        let Fwx=N*nx,Fwy=N*ny,Fwz=N*nz;
        if(wheel){
          let fwx=gx-(gx*nx+gy*ny+gz*nz)*nx,fwy=gy-(gx*nx+gy*ny+gz*nz)*ny,fwz=gz-(gx*nx+gy*ny+gz*nz)*nz;
          const fl=Math.sqrt(fwx*fwx+fwy*fwy+fwz*fwz)||1;fwx/=fl;fwy/=fl;fwz/=fl;
          const sx=fwy*nz-fwz*ny,sy=fwz*nx-fwx*nz,sz=fwx*ny-fwy*nx;      // вправо: f x n
          let del=0;if(frontW&&it.rz<-0.3)del=steer*0.5;
          const cd=Math.cos(del),sd=Math.sin(del);
          const ax=fwx*cd+sx*sd,ay=fwy*cd+sy*sd,az=fwz*cd+sz*sd;
          const bx=ay*nz-az*ny,by=az*nx-ax*nz,bz=ax*ny-ay*nx;           // правая ось колеса
          const vlong=tx*ax+ty*ay+tz*az,vlat=tx*bx+ty*by+tz*bz;
          let brk=this.brake?1:0;
          if(!frontW)brk=Math.max(brk,Math.max(0,steer*(rx>0?1:rx<0?-1:0))*0.6);
          const fL=-N*(0.03+0.8*brk)*Math.tanh(vlong*4),fT=-N*1.0*Math.tanh(vlat*3);
          Fwx+=fL*ax+fT*bx;Fwy+=fL*ay+fT*by;Fwz+=fL*az+fT*bz;
          rollv=Math.max(rollv,ts);
        }else{
          if(ts>1e-4){const f=-N*0.8*Math.tanh(ts*3)/ts;Fwx+=f*tx;Fwy+=f*ty;Fwz+=f*tz;}
          scrape=Math.max(scrape,ts*(N>1?1:0));
        }
        const Fbx=r00*Fwx+r10*Fwy+r20*Fwz,Fby=r01*Fwx+r11*Fwy+r21*Fwz,Fbz=r02*Fwx+r12*Fwy+r22*Fwz;
        Fx+=Fbx;Fy+=Fby;Fz+=Fbz;Tx+=ry*Fbz-rz*Fby;Ty+=rz*Fbx-rx*Fbz;Tz+=rx*Fby-ry*Fbx;
        if(N>0)touching=true;
      };
      an.wheels.forEach((it,i)=>test(it,i,true));
      an.hull.forEach((it,i)=>test(it,i,false));
    }
    this.onGround=touching;this.scrape=scrape;this.rollv=rollv;
    /* ---------- интегрирование ---------- */
    this.nz=Fy/(M*G);
    // линейное: сила в мир + гравитация
    const Fwx=r00*Fx+r01*Fy+r02*Fz,Fwy=r10*Fx+r11*Fy+r12*Fz,Fwz=r20*Fx+r21*Fy+r22*Fz;
    this.vel.x+=(Fwx/M-G*ux)*dt;this.vel.y+=(Fwy/M-G*uy)*dt;this.vel.z+=(Fwz/M-G*uz)*dt;
    this.pos.x+=this.vel.x*dt;this.pos.y+=this.vel.y*dt;this.pos.z+=this.vel.z*dt;
    // угловое: I dw = T - w x (I w)
    const [Ixx,Ixy,Ixz,Iyy,Iyz,Izz]=this.I;
    const hx=Ixx*wx+Ixy*wy+Ixz*wz,hy=Ixy*wx+Iyy*wy+Iyz*wz,hz=Ixz*wx+Iyz*wy+Izz*wz;
    const ex=Tx-(wy*hz-wz*hy),ey=Ty-(wz*hx-wx*hz),ez=Tz-(wx*hy-wy*hx);
    const iv=this.inv;
    w[0]+=(iv[0]*ex+iv[1]*ey+iv[2]*ez)*dt;w[1]+=(iv[1]*ex+iv[3]*ey+iv[4]*ez)*dt;w[2]+=(iv[2]*ex+iv[4]*ey+iv[5]*ez)*dt;
    const wm=Math.sqrt(w[0]*w[0]+w[1]*w[1]+w[2]*w[2]);
    if(wm>9){const s=9/wm;w[0]*=s;w[1]*=s;w[2]*=s;}
    if(!(wm<1e5)){w[0]=w[1]=w[2]=0;}
    const ang=Math.sqrt(w[0]*w[0]+w[1]*w[1]+w[2]*w[2])*dt;
    if(ang>1e-8){const sn=Math.sin(ang/2)/(ang/dt),cs=Math.cos(ang/2);
      const dq=new THREE.Quaternion(w[0]*sn,w[1]*sn,w[2]*sn,cs);
      q.multiply(dq).normalize();}
    // выходные величины
    const d2=this.pos.length(),u2x=this.pos.x/d2,u2y=this.pos.y/d2,u2z=this.pos.z/d2;
    this.hgt=d2-R_PLANET-(an.bottom+this.cy);
    this.spd=this.vel.length();this.vs=this.vel.x*u2x+this.vel.y*u2y+this.vel.z*u2z;
    this.gs=Math.sqrt(Math.max(0,this.spd*this.spd-this.vs*this.vs));
    this.syncRef();
  }
}
