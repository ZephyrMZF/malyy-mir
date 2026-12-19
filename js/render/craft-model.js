'use strict';
/* craft-model.js — 3D-модель машины из блоков (Three.js) */

/* ---------- 3D модель машины ---------- */
function buildCraft(cells,an){
  const g=new THREE.Group(),cx=(GW-1)/2,s=CELL,mats={},anim={props:[],rotors:[],tails:[],flames:[]};
  const mat=c=>mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c}));
  const box=(w,h,d,col,x,y,z,par)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(col));m.position.set(x,y,z);par.add(m);return m;};
  const cyl=(r,l,col,x,y,z,par,rx,rz)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,12),mat(col));m.position.set(x,y,z);m.rotation.x=rx||0;m.rotation.z=rz||0;par.add(m);return m;};
  for(const c of cells){
    const p=PARTS[c.t],cell=new THREE.Group();
    cell.position.set((c.x-cx)*s-an.comX,0,c.z*s-an.comZ);g.add(cell);
    switch(c.t){
      case 'cockpit':box(.86*s,.7*s,1.05*s,p.c,0,0,0,cell);box(.6*s,.4*s,.62*s,0x8fdcff,0,.4*s,-.1*s,cell);break;
      case 'body':box(.8*s,.66*s,s,p.c,0,0,0,cell);break;
      case 'boom':box(.22*s,.22*s,s,p.c,0,0,0,cell);break;
      case 'wing':box(s,.1*s,1.15*s,p.c,0,.06*s,0,cell);break;
      case 'hstab':box(s,.08*s,.7*s,p.c,0,.05*s,0,cell);break;
      case 'vstab':box(.09*s,.95*s,.95*s,p.c,0,.45*s,.05*s,cell);break;
      case 'tank':box(.82*s,.66*s,s,p.c,0,0,0,cell);box(.84*s,.12*s,.3*s,0xffd2b8,0,.1*s,0,cell);break;
      case 'cargo':box(.9*s,.8*s,1.05*s,p.c,0,0,0,cell);box(.92*s,.1*s,.2*s,0x6d4b2a,0,0,0,cell);break;
      case 'gear':box(.5*s,.3*s,.8*s,0x4a5260,0,-.05*s,0,cell);box(.08*s,.7*s,.08*s,0x9aa4b3,0,-.5*s,0,cell);cyl(.25*s,.16*s,p.c,0,-.7*s,0,cell,0,Math.PI/2);break;
      case 'prop':{box(.5*s,.5*s,.8*s,p.c,0,0,0,cell);const pg=new THREE.Group();pg.position.set(0,0,-.5*s);box(.1*s,1.6*s,.04*s,0xe9edf2,0,0,0,pg);box(1.6*s,.1*s,.04*s,0xe9edf2,0,0,0,pg);cell.add(pg);anim.props.push(pg);break;}
      case 'jet':{cyl(.32*s,.95*s,p.c,0,0,0,cell,Math.PI/2);cyl(.2*s,.1*s,0x15191f,0,0,.5*s,cell,Math.PI/2);
        const f=new THREE.Mesh(new THREE.ConeGeometry(.2*s,1.2*s,8),new THREE.MeshBasicMaterial({color:0xffa640,transparent:true,opacity:.85}));f.rotation.x=-Math.PI/2;f.position.set(0,0,1.1*s);f.visible=false;cell.add(f);anim.flames.push(f);break;}
      case 'rotor':{box(.7*s,.55*s,.8*s,0x2f9d90,0,0,0,cell);cyl(.07*s,.5*s,0x1c2a35,0,.5*s,0,cell);const rg=new THREE.Group();rg.position.set(0,.78*s,0);box(2.4*s,.03*s,.14*s,0xdfe7ef,0,0,0,rg);box(.14*s,.03*s,2.4*s,0xdfe7ef,0,0,0,rg);cell.add(rg);anim.rotors.push(rg);break;}
      case 'tail':{box(.22*s,.22*s,s,0x2a6d66,0,0,0,cell);const tg=new THREE.Group();tg.position.set(.22*s,.1*s,0);box(.03*s,1.1*s,.1*s,0xdfe7ef,0,0,0,tg);box(.03*s,.1*s,1.1*s,0xdfe7ef,0,0,0,tg);cell.add(tg);anim.tails.push(tg);break;}
    }
  }
  g.userData.anim=anim;g.userData.mats=mats;return g;
}
function disposeGroup(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose();});if(g.userData.mats)Object.values(g.userData.mats).forEach(m=>m.dispose());}
function addLights(sc){sc.add(new THREE.HemisphereLight(0xcfe4ff,0x3b4a3a,0.75));const d=new THREE.DirectionalLight(0xfff3dd,0.9);d.position.set(5,8,4);sc.add(d);}
