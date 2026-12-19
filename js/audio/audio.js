'use strict';
/* audio.js — Звук и музыка (WebAudio, всё синтезируется кодом) */

/* ---------- звук и музыка (WebAudio, всё синтезируется, файлов нет) ---------- */
const AUD=(()=>{
  let ctx=null,mst=null,sfx=null,mus=null,musDry=null,rev=null,noiseBuf=null,eng=null,wind=null,warn=null,scr=null;
  let started=false,paused=false;
  const vol={sfx:0.7,mus:0.5};
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  function impulse(sec){
    const n=ctx.sampleRate*sec|0,b=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6);}
    return b;
  }
  function init(){
    if(ctx){if(ctx.state==='suspended')ctx.resume();return true;}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
    try{ctx=new AC();}catch(e){ctx=null;return false;}
    mst=ctx.createGain();mst.gain.value=1;
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
    mst.connect(comp);comp.connect(ctx.destination);
    sfx=ctx.createGain();sfx.connect(mst);
    mus=ctx.createGain();musDry=ctx.createGain();mus.connect(musDry);musDry.connect(mst);
    rev=ctx.createConvolver();rev.buffer=impulse(2.6);const rg=ctx.createGain();rg.gain.value=0.55;mus.connect(rev);rev.connect(rg);rg.connect(mst);
    setVol('sfx',vol.sfx);setVol('mus',vol.mus);
    const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noiseBuf=b;
    started=true;return true;
  }
  function setVol(k,v){
    vol[k]=v;if(!ctx)return;
    const g=k==='sfx'?sfx:mus;g.gain.setTargetAtTime(v*(k==='mus'?0.9:1)*(paused&&k==='sfx'?0:1),ctx.currentTime,0.05);
  }
  function noiseSrc(){const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;return s;}
  function tone(f,dur,type,v,delay,slide,dest){
    if(!ctx)return;const t=ctx.currentTime+(delay||0),o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v||0.25,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g);g.connect(dest||sfx);o.start(t);o.stop(t+dur+0.05);
  }
  function burst(dur,f0,f1,v,type){
    if(!ctx)return;const t=ctx.currentTime,n=noiseSrc(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    f.type=type||'lowpass';f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    n.connect(f);f.connect(g);g.connect(sfx);n.start(t);n.stop(t+dur+0.05);
  }
  /* ----- звуки полёта ----- */
  function stopFlight(){
    if(!ctx)return;
    for(const o of [eng,wind,warn,scr]){if(!o)continue;try{o.out.gain.setTargetAtTime(0,ctx.currentTime,0.08);}catch(e){}
      const ns=o.nodes;setTimeout(()=>ns.forEach(n=>{try{n.stop();}catch(e){}}),600);}
    eng=wind=warn=scr=null;
  }
  function startFlight(kind){
    if(!init())return;stopFlight();
    const out=ctx.createGain();out.gain.value=0;out.connect(sfx);
    const nodes=[],lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=600;
    const e={kind,out,lp,nodes,osc:[],lfo:null};
    if(kind==='jet'){
      lp.connect(out);
      const n=noiseSrc(),bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=0.7;
      n.connect(bp);bp.connect(lp);n.start();nodes.push(n);e.band=bp;
      const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=110;const g=ctx.createGain();g.gain.value=0.22;o.connect(g);g.connect(lp);o.start();nodes.push(o);e.osc.push(o);
    }else{
      const mod=ctx.createGain();mod.gain.value=1;lp.connect(mod);mod.connect(out);
      [['sawtooth',0],['square',9]].forEach(([t,det])=>{const o=ctx.createOscillator();o.type=t;o.detune.value=det;const g=ctx.createGain();g.gain.value=0.3;o.connect(g);g.connect(lp);o.start();nodes.push(o);e.osc.push(o);});
      const lfo=ctx.createOscillator();lfo.type=kind==='heli'?'square':'sine';lfo.frequency.value=12;
      const lg=ctx.createGain();lg.gain.value=kind==='heli'?0.42:0.12;lfo.connect(lg);lg.connect(mod.gain);lfo.start();nodes.push(lfo);e.lfo=lfo;
      if(kind==='heli'){ // низкий гул редуктора
        const o=ctx.createOscillator();o.type='triangle';o.frequency.value=48;const g=ctx.createGain();g.gain.value=0.25;o.connect(g);g.connect(lp);o.start();nodes.push(o);e.sub=o;
      }
    }
    eng=e;
    const wo=ctx.createGain();wo.gain.value=0;wo.connect(sfx);
    const wn=noiseSrc(),wf=ctx.createBiquadFilter();wf.type='bandpass';wf.frequency.value=700;wf.Q.value=0.5;wn.connect(wf);wf.connect(wo);wn.start();
    wind={out:wo,filter:wf,nodes:[wn]};
    const so=ctx.createGain();so.gain.value=0;so.connect(sfx);
    const sw=ctx.createOscillator();sw.type='square';sw.frequency.value=900;const sg=ctx.createGain();sg.gain.value=0.07;sw.connect(sg);sg.connect(so);sw.start();
    warn={out:so,nodes:[sw]};
    const co=ctx.createGain();co.gain.value=0;co.connect(sfx);
    const cn=noiseSrc(),cf=ctx.createBiquadFilter();cf.type='bandpass';cf.frequency.value=1800;cf.Q.value=1.2;cn.connect(cf);cf.connect(co);cn.start();
    scr={out:co,filter:cf,nodes:[cn]};
  }
  function flightTick(fl){
    if(!ctx||!eng||!fl)return;
    const t=ctx.currentTime,th=fl.fuel>0&&!fl.crashed?fl.thr:0;
    eng.out.gain.setTargetAtTime(fl.crashed?0:0.10+0.26*th,t,0.08);
    if(eng.kind==='jet'){
      eng.band.frequency.setTargetAtTime(500+th*2200,t,0.1);
      eng.osc[0].frequency.setTargetAtTime(80+th*160,t,0.1);
      eng.lp.frequency.setTargetAtTime(700+th*2600,t,0.1);
    }else{
      const f=eng.kind==='heli'?34+th*22:42+th*75;
      eng.osc.forEach(o=>o.frequency.setTargetAtTime(f,t,0.12));
      eng.lp.frequency.setTargetAtTime(380+th*900,t,0.1);
      eng.lfo.frequency.setTargetAtTime(eng.kind==='heli'?9+th*13:18+th*38,t,0.1);
    }
    const w=Math.min(1,fl.spd/70),wg=fl.crashed?0:w*w*0.4;
    wind.out.gain.setTargetAtTime(wg,t,0.15);wind.filter.frequency.setTargetAtTime(350+w*1900,t,0.15);
    warn.out.gain.setTargetAtTime(fl.stall&&!fl.crashed&&(Math.floor(t*4)%2===0)?1:0,t,0.01);
    const sc=fl.onGround&&!fl.crashed?Math.min(1,fl.scrape*0.25):0,rl=fl.onGround&&!fl.crashed?Math.min(1,fl.rollv/30):0;
    scr.out.gain.setTargetAtTime(sc*0.5+rl*0.07,t,0.05);scr.filter.frequency.setTargetAtTime(500+rl*900,t,0.08);
    if(fl.evTouch>0){const v=fl.evTouch;fl.evTouch=0;touch(v);}
  }
  function touch(v){burst(0.18,700+Math.min(v,8)*90,120,Math.min(0.6,0.12+v*0.05));tone(70,0.2,'sine',Math.min(0.5,0.1+v*0.05),0,40);}
  function ring(){tone(660,0.12,'sine',0.25);tone(990,0.2,'sine',0.25,0.09);}
  function win(){[523,659,784,1047].forEach((f,i)=>tone(f,0.34,'triangle',0.26,i*0.12));}
  function crash(){burst(1.8,3200,70,0.9);tone(110,0.9,'sine',0.55,0,32);burst(0.5,6000,500,0.4,'highpass');if(eng)eng.out.gain.setTargetAtTime(0,ctx.currentTime,0.05);}
  function click(){tone(520,0.05,'square',0.06);}
  function hover(){tone(900,0.03,'sine',0.03);}
  function buy(){tone(784,0.08,'triangle',0.2);tone(1175,0.14,'triangle',0.2,0.07);}
  function deny(){tone(160,0.18,'sawtooth',0.12,0,110);}
  function pauseOn(on){paused=on;if(!ctx)return;sfx.gain.setTargetAtTime(on?0:vol.sfx,ctx.currentTime,0.05);mus.gain.setTargetAtTime(vol.mus*0.9*(on?0.35:1),ctx.currentTime,0.1);}
  function suspend(on){if(!ctx)return;if(on)ctx.suspend();else ctx.resume();}

  /* ----- музыка: генеративная, три настроения ----- */
  const MOODS={
    menu:{bpm:76,chords:[[57,60,64],[53,57,60],[48,55,60],[55,59,62]],bass:[45,41,36,43],arp:[0,2,1,2,0,2,1,2],pad:0.06,drums:0,lead:0.5},
    hangar:{bpm:88,chords:[[62,65,69],[58,62,65],[53,57,60],[60,64,67]],bass:[38,34,41,36],arp:[0,1,2,1,0,1,2,1],pad:0.05,drums:0,lead:0.25},
    flight:{bpm:108,chords:[[64,67,71],[60,64,67],[55,59,62],[62,66,69]],bass:[40,36,43,38],arp:[0,1,2,1,2,1,0,2],pad:0.045,drums:1,lead:0.7}
  };
  let mood=null,step=0,next=0,timer=null,intens=0,leadN=null;
  function bufTimer(){
    if(!ctx||!mood)return;
    const sp=60/mood.bpm/4;
    while(next<ctx.currentTime+0.35){sched(step,next,sp);step++;next+=sp;}
  }
  function pluck(f,t,d,v,type){
    const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
    o.type=type||'triangle';o.frequency.value=f;lp.type='lowpass';lp.frequency.setValueAtTime(2600,t);lp.frequency.exponentialRampToValueAtTime(500,t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    o.connect(lp);lp.connect(g);g.connect(mus);o.start(t);o.stop(t+d+0.05);
  }
  function padChord(ch,t,len,v){
    for(const m of ch){for(const det of [-6,6]){
      const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
      o.type='sawtooth';o.frequency.value=mtof(m-12);o.detune.value=det;lp.type='lowpass';lp.frequency.value=700;
      g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+len*0.35);g.gain.linearRampToValueAtTime(0.0001,t+len*1.25);
      o.connect(lp);lp.connect(g);g.connect(mus);o.start(t);o.stop(t+len*1.3);
    }}
  }
  function kick(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(38,t+0.14);g.gain.setValueAtTime(0.5,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.2);o.connect(g);g.connect(mus);o.start(t);o.stop(t+0.25);}
  function hat(t,v){const n=noiseSrc(),f=ctx.createBiquadFilter(),g=ctx.createGain();f.type='highpass';f.frequency.value=7000;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);n.connect(f);f.connect(g);g.connect(mus);n.start(t);n.stop(t+0.07);}
  function sched(s,t,sp){
    const M=mood,bar=Math.floor(s/16),inBar=s%16,ch=M.chords[bar%M.chords.length],bass=M.bass[bar%M.bass.length];
    if(inBar===0)padChord(ch,t,sp*16,M.pad);
    // бас
    if(M.drums){if(inBar%4===0||inBar%8===6)pluck(mtof(bass),t,sp*3,0.13,'sawtooth');}
    else if(inBar%8===0)pluck(mtof(bass),t,sp*7,0.16,'sine');
    // арпеджио
    const dense=M.drums?(inBar%2===0||intens>0.5):inBar%2===0;
    if(dense){const idx=M.arp[(inBar>>1)%M.arp.length],oct=(bar%4===3&&inBar>7)?12:0;pluck(mtof(ch[idx%3]+12+oct),t,sp*2.4,M.drums?0.045:0.04,'triangle');}
    // ударные: только в полёте и чем быстрее, тем плотнее
    if(M.drums&&intens>0.15){
      if(inBar%4===0)kick(t);
      if(inBar%4===2)hat(t,0.05+intens*0.05);
      if(intens>0.55&&inBar%2===1)hat(t,0.03);
    }
    // редкая мелодия
    if(inBar%4===0&&Math.random()<M.lead*(M.drums?0.3+intens*0.5:0.45)){
      const pent=[0,3,5,7,10],root=ch[0]+12,m=root+pent[Math.random()*5|0]+(Math.random()<0.4?12:0);
      pluck(mtof(m),t,sp*5,0.06,'sine');
    }
  }
  function setMood(name){
    if(!ctx||mood===MOODS[name])return;
    mood=MOODS[name];step=0;next=ctx.currentTime+0.1;
    if(!timer)timer=setInterval(bufTimer,120);
    bufTimer();
  }
  function stopMusic(){mood=null;if(timer){clearInterval(timer);timer=null;}}
  return{init,setVol,get vol(){return vol;},startFlight,stopFlight,flightTick,ring,win,crash,click,hover,buy,deny,touch,pauseOn,suspend,
    mood:n=>{if(init())setMood(n);},stopMusic,intensity:v=>{intens=v;},get ready(){return started;}};
})();
