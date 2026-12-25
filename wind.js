(() => {
  'use strict';
  // Two small, locally synthesized samples, shared across replays.
  const samples = new WeakMap();
  let active, failed;
  function render(ctx) {
    const rate = 12000, breeze = ctx.createBuffer(1,rate*3,rate);
    const noise = breeze.getChannelData(0);
    for (let n=0;n<noise.length;n++) noise[n]=Math.random()*2-1;
    const wheels = ctx.createBuffer(1,rate*.21,rate), out=wheels.getChannelData(0);
    // A damped block struck by the two axles, a little lower on the second hit.
    for (const [offset,hz,volume] of [[0,292,.016],[.098,228,.011]]) {
      let tap=0;
      for (let n=0;n<rate*.11;n++) {
        const t=n/rate, phase=2*Math.PI*hz*t;
        tap=.66*tap+.34*(Math.random()*2-1);
        out[n+Math.round(offset*rate)] += volume*Math.min(1,t*950)*
          (Math.exp(-53*t)*Math.sin(phase)+.44*Math.exp(-85*t)*Math.sin(phase*2.28)+
           .58*Math.exp(-174*t)*tap);
      }
    }
    const pair={breeze,wheels};
    samples.set(ctx,pair);
    return pair;
  }
  function start(ctx,d) {
    const {breeze,wheels}=samples.get(ctx)||render(ctx);
    const wind=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    const level=ctx.createGain(), bus=ctx.createGain();
    wind.buffer=breeze;wind.loop=true;
    filter.type='lowpass';filter.frequency.value=235;filter.Q.value=-4;
    level.gain.value=0;
    wind.connect(filter);filter.connect(level);level.connect(bus);bus.connect(ctx.destination);
    wind.start();
    return {ctx,wind,filter,level,bus,wheels,last:-1,joint:Math.floor(d/104)};
  }
  function quiet() {
    if(!active)return;
    const {wind,bus,ctx}=active;
    active=null;
    const now=ctx.currentTime;
    bus.gain.setTargetAtTime(0,now,.012);
    // Also disconnect if the host suspends audio before the fade can finish.
    const timer=setTimeout(()=>bus.disconnect(),150);
    wind.onended=()=>{clearTimeout(timer);bus.disconnect()};
    wind.stop(now+.075);
  }
  window.mountainSound=(ctx,speed,d,allowed)=>{
    try {
      if(!allowed||!ctx||ctx===failed||ctx.state!=='running'||!(speed>2)||!Number.isFinite(d)){
        quiet();return;
      }
      if(active&&ctx!==active.ctx)quiet();
      const a=active||(active=start(ctx,d)), now=ctx.currentTime;
      const v=Math.min(1,speed/400);
      if(now-a.last>=.045){
        a.last=now;
        a.level.gain.setTargetAtTime((.003+.031*v*v)*(.92+.08*Math.sin(d*.023)),now,.09);
        a.filter.frequency.setTargetAtTime(210+430*v,now,.1);
      }
      // Cross a rail joint once, even when rendering skips frames.
      const joint=Math.floor(d/104);
      if(joint>a.joint){
        const pair=ctx.createBufferSource();
        pair.buffer=a.wheels;pair.playbackRate.value=.83+.31*v+.025*Math.sin(joint*4);
        pair.connect(a.bus);pair.onended=()=>pair.disconnect();pair.start();
      }
      a.joint=joint;
    }catch{
      // An unavailable audio graph must never interrupt a ride.
      failed=ctx;
      try{quiet()}catch{}
    }
  };
})();
