'use strict';
(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), tau=2*Math.PI;
const colors={red:'#ed3744',blue:'#1976ed',purple:'#9653df'};
const count=20, step=166, length=count*step;
// Each creature can move within one stretch of track. Leave room to
// clear a crate, finish a fork and see the next prompt before stopping.
const zones={
  mine:[[290,465,700],[1410,1610,1870],[2590,2820,3030]],
  car:[[330,515,790],[1390,1710,2030],[2630,2810,3030]],
  coaster:[[290,515,1080],[1350,1710,2000],[2320,2810,3030]]
};
// Keep both sets of pins. Returning to three brings back every original
// position. The five-pin layout stays clear of both forks and all crates.
const moreZones={
  mine:[[400,430,465],[685,695,715],[1650,1740,1860],[2590,2640,2720],[2940,2970,2990]],
  car:[[540,655,795],[1700,1740,1790],[2020,2050,2080],[2630,2670,2720],[2940,2970,2990]],
  coaster:[[440,515,630],[950,1070,1220],[1690,1810,1940],[2190,2310,2430],[2730,2850,2990]]
};
const pinZones=g=>(g.moreMeanies===true?moreZones:zones)[g.kind];
const pinKey=g=>g.moreMeanies===true?'morePlaces':'places';
function positions(g){
  const points=g[pinKey(g)];
  return pinZones(g).map(([low,base,high],i)=>Number.isFinite(points?.[i])?clamp(points[i],low,high):base);
}
const powers=['jump','speed','party','swapSky','shield'];
function rulebook(g){
  const r=g.rules||{}, result={};
  for(const k of ['pickup','tunnel','button'])result[k]=powers.includes(r[k])?r[k]:'none';
  result.monsters=['purple','teal','none'].includes(r.monsters)?r.monsters:'mixed';
  result.place=['middle','end'].includes(r.place)?r.place:'start';
  return result;
}
function passage(g){
  const rules=rulebook(g);
  if(rules.tunnel==='none')return null;
  const start={start:64,middle:1352,end:3000}[rules.place];
  return {start,end:start+168};
}
function monster(g,i){
  const choice=rulebook(g).monsters;
  return choice==='teal'?1:choice==='purple'?0:i%2;
}
function profile(big,kind){
  const wave=kind==='mine'?[.98,.92,.72,.59,.55,.5,.45,.42,.45,.36,.59,.43,.34,.31,.28,.24,.18,.32,.16,.06,.04]:kind==='car'?[.1,.1,.44,.09,.45,.35,.06,.52,.05,.07,.37,.55,.13,.39,.45,.05,.48,.08,.4,.11,.11]:
    [.18,.18,.65,.99,.15,.09,.54,.23,.16,.97,.92,.13,.4,.19,.74,.79,.13,.98,.67,.15,.15];
  return wave.map(h=>.045+h*(big?1:.38));
}
function ground(g,x){
  let n=clamp(x/step,0,count), i=Math.floor(n),f=n-i;
  const pick=j=>g.heights[clamp(j,0,count)], a=pick(i),b=pick(i+1);
  const v=(b-pick(i-1))*.5, w=(pick(i+2)-a)*.5;
  return clamp(a+f*(v+f*(3*(b-a)-2*v-w+f*(2*(a-b)+v+w))),0,1.02);
}
// Drops followed by short plateaus. Keep fork approaches level enough to read both rails.
// Use the same profile for camera pitch and for changes in speed, even on drawn tracks.
const drops=[[86,368,129],[483,796,167],[1010,1378,130],[1460,1770,162],
             [1840,2005,40],[2210,2530,163],[2610,2825,78],[2880,3230,184]];
function altitude(g,s){
  let descent=s*.018;
  for(const [start,end,loss] of drops){
    if(s<=start)break;
    const t=Math.min(1,(s-start)/(end-start));
    descent+=loss*t*t*(3-2*t);
  }
  return ground(g,s)*50-(g.big===false?.58:1)*descent;
}
function sky(c,h,stops) {
  const g=c.createLinearGradient(0,0,0,h);
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
  return g;
}
function dot(c,x,y,r,fill,ry=r){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);c.fill();
}
function path(c,pts,col,size){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.strokeStyle=col;c.lineWidth=size;c.stroke();
}
function star(c,x,y,r,a=0){
  c.save();c.translate(x,y);c.rotate(a);
  c.beginPath();for(let i=0;i<10;i++){
    const v=i%2?r*.58:r;
    c.lineTo(v*Math.sin(i*Math.PI/5),-v*Math.cos(i*Math.PI/5));
  }
  c.closePath();c.lineJoin='round';c.strokeStyle='#e38a0b';c.lineWidth=r*.32;c.stroke();
  c.strokeStyle='#fff9c4';c.lineWidth=r*.17;c.stroke();c.fillStyle='#ffdb23';c.fill();
  dot(c,-r*.26,-r*.21,r*.15,'#fffcd3',r*.09);c.restore();
}
function pine(c,x,y,s,n){
  c.save();c.translate(x,y);c.scale(s,s);
  c.fillStyle=n?'#383261':'#855432';c.fillRect(-4,-32,8,34);
  for(let k=0;k<3;k++){
    const w=32-6*k, b=-10-18*k;
    c.beginPath();c.moveTo(-w,b-8);
    c.quadraticCurveTo(-w*1.25,b+6,0,b+4);
    c.quadraticCurveTo(w*1.24,b+6,w,b-8);
    c.lineTo(5,b-48+k*3);c.quadraticCurveTo(0,b-57+k*3,-5,b-48+k*3);c.closePath();
    c.fillStyle=(n?['#10375a','#145268','#217585']:['#148c66','#24b561','#80d547'])[k];c.fill();
    c.beginPath();c.moveTo(-w,b-8);c.lineTo(-3,b-48+k*3);c.lineTo(-w*.3,b-8);c.closePath();
    c.fillStyle='#ffffff25';c.fill();
  }c.restore();
}
function clouds(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let i=0;i<2;i++){
    const f=i?'#ffffff':'#d6f6ff';const d=i?-6:0;
    dot(c,2,d,65,f,14);dot(c,-34,d-8,21,f);dot(c,-3,d-20,30,f);dot(c,28,d-9,22,f);
  }c.restore();
}
function background(c,w,h,scroll,night,t,theme){
  if(theme==='everest')return everestBackdrop(c,w,h,scroll,night,t,.12);
  if(['island','canyon','snow'].includes(theme))return sideScenery(c,w,h,scroll,night,t,theme);
  c.fillStyle=sky(c,h,night?['#171447','#41449c','#d673a6']:['#33bcfc','#a6efff','#fff9ca']);c.fillRect(0,0,w,h);
  const x=w*.8, y=h*.235;
  if(night){
    for(let k=0;k<58;k++){
      const px=((k*.618034)%1)*w,py=((k*.3813+.017*k*k)%1)*h*.6;
      dot(c,px,py,.9+.55*Math.sin(k+t*2),'#fffcea');
    }
    dot(c,x,y,44,'#fffad11d');dot(c,x,y,36,'#fff4bf');dot(c,x-9,y+12,7,'#f9dc99');dot(c,x+10,y-14,5,'#f9dc99');
  } else {
    dot(c,x,y,61,'#fffbc92a');dot(c,x,y,48,'#fffec960');dot(c,x,y,39,'#fff4ae');dot(c,x,y,34,'#ffdc4c');
    const a=scroll*.12+5*t;
    for(let i=Math.floor(a/265)-1;i<=(w+a)/265+1;i++)
      clouds(c,i*265-a+64,85+36*(1+Math.sin(i*5)),.8+.16*Math.sin(i*13));
  }
  for(let l=0;l<3;l++){
    const off=scroll*(.13+l*.15),baseline=h*(.49+.09*l),amp=h*(.081-.016*l);
    const bank=x=>baseline+amp*(Math.sin(x/119+3*l)+.38*Math.sin(x/60-2));
    c.beginPath();c.moveTo(0,h);for(let x=0;x<w+10;x+=9)c.lineTo(x,bank(x+off));
    c.lineTo(w,h);c.closePath();c.fillStyle=(night?['#534a94','#364b89','#196073']:['#79d7d2','#65d6a1','#a0de54'])[l];c.fill();
    if(l===2){
      for(let i=Math.floor(off/92)-1;i<(w+off)/92+1;i++){
        const x=i*92+14*Math.sin(i*14);pine(c,x-off,bank(x)+8,.74+.29*Math.cos(i*4),night);
        if(i%3===0)pine(c,x-off+26,bank(x+26)+6,.53,night);
      }
    }
  }
  if(!night){
    const u=((w*.64-scroll*.18+2*w+600)%(w+160)+w+160)%(w+160)-80,v=h*.282+9*Math.sin(t*.8);
    path(c,[u-10,v+16,u-6,v+37,u+6,v+37,u+10,v+16],'#9c623c',2);
    c.fillStyle='#b16b41';c.fillRect(u-7,v+34,14,9);
    dot(c,u,v,23,'#ff634f',26);dot(c,u,v,14,'#fff5cc',26);dot(c,u,v,6,'#ff634f',26);
  }
}
function track(c,w,h,origin,Y,car,night,mini=false){
  c.lineJoin='round';c.lineCap='round';
  function trace(d){
    c.beginPath();
    for(let x=-18;x<w+27;x+=mini?3:5)c.lineTo(x,Y(x+origin)+d);
  }
  if(car){
    trace(4);c.lineTo(w+30,h);c.lineTo(-18,h);c.closePath();
    c.fillStyle=sky(c,h,night?['#53468b','#41467d','#1a234a']:['#ffdc79','#e49647','#b96234']);c.fill();
    for(let i=Math.floor(origin/42);i<=(origin+w)/42+1;i++){
      const x=i*42-origin,y=Y(i*42);
      for(let j=0;j<6;j++){
        dot(c,x+8*Math.sin(i+j*10),y+51+j*33+7*Math.sin(i+j),4+Math.sin(i)*2,'#ffffff26',3);
      }
    }
    if(!mini){
      trace(17);c.lineWidth=22;c.strokeStyle=night?'#357463':'#4aa836';c.stroke();
      trace(12);c.lineWidth=20;c.strokeStyle=night?'#37ab8d':'#9be14c';c.stroke();
    }
    trace(6);c.lineWidth=mini?8:18;c.strokeStyle='#865538';c.stroke();
    trace(3);c.lineWidth=mini?6:14;c.strokeStyle='#ffca6c';c.stroke();
    trace(0);c.lineWidth=mini?3:5;c.strokeStyle='#fff1ac';c.stroke();
  }else{
    for(let i=Math.floor(origin/83)-1;i<(origin+w)/83+1;i++){
      const x=i*83-origin, y=Y(x+origin)+10, next=Y(x+origin+83)+10;
      if(!mini){
        for(let z=Math.max(y,next)+6;z<h;z+=85){
          path(c,[x,z,x+83,z+84,x,z+84,x+83,z],night?'#34315f':'#b66b4d',5);
        }
      }
      path(c,[x,y,x,h],night?'#44356d':'#a7543e',mini?4:11);
      path(c,[x-2,y,x-2,h],night?'#8569ab':'#ffba75',mini?2:5);
    }
    trace(15);c.strokeStyle='#922437';c.lineWidth=mini?4:7;c.stroke();
    for(let i=Math.floor(origin/19)-1;i<(origin+w)/19+1;i++){
      const x=i*19-origin, y=Y(i*19);
      path(c,[x,y+2,x,y+15],'#ffb638',mini?3:6);
    }
    trace(3);c.lineWidth=mini?8:12;c.strokeStyle='#a81d35';c.stroke();
    trace(0);c.lineWidth=mini?6:9;c.strokeStyle='#fc3c3c';c.stroke();
    trace(-3);c.lineWidth=mini?2:3;c.strokeStyle='#ffaea1';c.stroke();
  }
}
function finishFlag(c,x,y){
  path(c,[x,y,x,y-155],'#243855',7);
  path(c,[x-1,y-2,x-1,y-154],'#fff8d9',3);dot(c,x,y-157,7,'#ffc638');
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    c.fillStyle=(i+j)%2?'white':'#152e51';c.fillRect(x+3+i*11,y-149+j*11,11.5,11.5);
  }
}
// Save the child's strokes in a small square coordinate system. Render a badge
// once per drawing so the ride only needs one image operation per frame.
const inks=['#ff3558','#ff9900','#15b779','#1882ef','#8c3ae1','#183a68'];
const badgeCache=new WeakMap();
function paintBadge(c,lines){
  c.save();
  c.scale(c.canvas.width/240,c.canvas.height/240);
  c.fillStyle='#fff';c.fillRect(0,0,240,240);
  c.lineCap='round';c.lineJoin='round';c.lineWidth=13;
  let budget=12000;
  for(const stroke of lines.slice(0,256)){
    if(!Array.isArray(stroke)||stroke.length<3||!inks[stroke[0]]||budget<=0)continue;
    const coords=stroke.slice(1,1+budget);
    budget-=coords.length;
    if(!coords.every(n=>Number.isFinite(n)&&n>=0&&n<=240))continue;
    c.strokeStyle=inks[stroke[0]];
    c.beginPath();c.moveTo(coords[0],coords[1]);c.lineTo(coords[0]+.01,coords[1]);
    for(let i=2;i<coords.length-1;i+=2)c.lineTo(coords[i],coords[i+1]);
    c.stroke();
  }
  c.restore();
}
function badge(c,g,x,y,r){
  if(!Array.isArray(g.badge)||!g.badge.length)return false;
  let image=badgeCache.get(g.badge);
  if(!image){
    image=document.createElement('canvas');image.width=image.height=260;
    paintBadge(image.getContext('2d'),g.badge);
    badgeCache.set(g.badge,image);
  }
  c.save();c.translate(x,y);
  dot(c,0,r*.045,r*1.05,'#904124');
  dot(c,0,0,r,'#ffd63f');
  dot(c,0,0,r*.875,'#fff');
  const size=r*1.21;
  c.drawImage(image,-size*.5,-size*.5,size,size);
  c.restore();return true;
}
function stamp(c,g,x,y,s,a,t,d,buddy=false){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  if(g.kind==='car'&&g.truck&&window.TruckArt)TruckArt.draw(c,{paint:g.paint,tires:g.truck.tires,angle:0,wheel:0,squash:0,air:0,turbo:false,night:g.sky==='moon'});
  else if(buddy)window.drawBuddy(c,colors[g.paint],t,d/s);
  else {
    window.drawRide(c,g.kind,colors[g.paint],t,d/s);
    badge(c,g,g.kind==='coaster'?7:0,-36,g.kind==='car'?14:17);
  }
  c.restore();
}
class World{
  constructor(canvas,events){
    this.el=canvas;this.c=canvas.getContext('2d');this.events=events;this.mode='off';this.clock=0;
    this.reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.frame=this.frame.bind(this);this.reset();
    window.addEventListener('resize',()=>{this.size();if(this.mode!=='off')this.render()});
    const touch=(e)=>{
      const r=canvas.getBoundingClientRect(),i=clamp(Math.round(((e.clientX-r.left)/r.width*this.w-this.edge)/(this.w-2*this.edge)*count),0,count),
        value=clamp((this.h*.71-(e.clientY-r.top)*this.h/r.height)/(this.h*.41),.01,1);
      const old=this.drag;
      if(old?.monster!==undefined){
        const [lo,,hi]=pinZones(this.g)[old.monster];
        this.g[pinKey(this.g)][old.monster]=Math.round(clamp(old.at+(e.clientX-old.x)*this.w/r.width*length/(this.w-2*this.edge),lo,hi));
        this.events.draw();return;
      }
      if(old&&i!==old.i){
        const d=i>old.i?1:-1;
        for(let j=old.i+d;j!==i;j+=d)this.g.heights[j]=old.value+(value-old.value)*(j-old.i)/(i-old.i);
      }
      this.g.heights[i]=value;this.drag={i,value,id:e.pointerId};this.events.draw();
    };
    canvas.addEventListener('pointerdown',e=>{
      if(this.mode==='play'){
        if(!e.isPrimary)return;
        const rect=canvas.getBoundingClientRect();
        this.events.action(e.clientX-rect.left<rect.width/2?-1:1);return
      }
      if(this.mode!=='edit'||this.drag||!e.isPrimary)return;
      canvas.setPointerCapture(e.pointerId);
      const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*this.w/r.width,y=(e.clientY-r.top)*this.h/r.height;
      const pin=this.pins?.find(m=>Math.hypot(x-m.x,y-m.y)<m.r+4);
      this.events.before(!!pin);
      if(pin){
        const places=positions(this.g);this.g[pinKey(this.g)]=places;
        this.drag={monster:pin.i,at:places[pin.i],x:e.clientX,id:e.pointerId};
        this.events.sfx('tap');
      }else touch(e);
    });
    canvas.addEventListener('pointermove',e=>{if(this.drag?.id===e.pointerId)touch(e)});
    const up=e=>{if(this.drag?.id===e.pointerId){this.drag=null;this.events.save()}};
    canvas.addEventListener('pointerup',up);canvas.addEventListener('lostpointercapture',up);
    canvas.addEventListener('pointercancel',up);requestAnimationFrame(this.frame);
  }
  size(){
    const cw=this.el.clientWidth,ch=this.el.clientHeight;if(!cw||!ch)return;
    // The text and controls stay at native resolution. Spend fewer pixels
    // on moving scenery only when the device cannot keep up.
    const mountain=this.g?.theme==='everest'&&this.mode!=='edit'&&this.mode!=='ask';
    const budget=(mountain?[2250000,1050000,568000]:[3400000,1240000,640000])[this.detail||0];
    const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(budget/(cw*ch)));
    this.el.width=Math.round(cw*ratio);this.el.height=Math.round(ch*ratio);
    this.h=clamp(635*ch/cw,550,960);this.w=this.h*cw/ch;
    this.edge=Math.max(20,Math.min(58,this.w*.063));this.c.setTransform(this.el.width/this.w,0,0,this.el.height/this.h,0,0);
  }
  reset(){
    this.truck=null;
    this.skyFlipped=false;this.lastSky=-20;this.rockets=[];this.shield=false;this.tunnelDone=false;
    this.queued=[];this.jumpAge=9;this.gate=null;this.course=[];this.index=0;this.rescueTime=0;this.trail={};this.popTime=0;this.aim=null;
    this.shot=null;this.flurry=0;this.whizz=0;this.slowFrames=0;this.detail=0;
    this.cameraLift=0;this.d=0;this.speed=114;this.lift=0;this.fly=0;this.boost=0;this.points=0;this.bits=[];
  }
  show(mode,g,restart=false){
    const el=this.el;
    if(this.mode==='play')this.events.mount?.(0,this.d,false);
    if(this.drag){this.drag=null;this.events.save()}
    if(mode==='off'){this.mode='off';el.style.display='none';return}
    el.style.display='block';
    if(restart){
      this.reset();
      if(mode==='play'){
        if(g.kind==='mine'){
          if(g.theme==='everest')this.speed=47;
          const seed=Math.floor(g.id)%4;
          [910,2090].forEach((at,i)=>{
            const left=((seed)&1)?'gem':'star',target=((seed>>1)+i)%2?'star':'gem';
            this.course.push({at,type:'fork',left,target,safe:left===target?-1:1});
          });
        }
        if(g.meanies!==false&&rulebook(g).monsters!=='none'){
          const places=positions(g);
          places.forEach((at,i)=>this.course.push({at,type:'meanie',variant:monster(g,i)}));
        }
        if(g.kind==='car'&&!g.truck&&g.meanies!==false)[1090,2330].forEach(at=>this.course.push({at,type:'crate'}));
        this.course.sort((a,b)=>a.at-b.at);
      }
    }
    this.last=performance.now();
    this.g=g;this.mode=mode;this.rules=rulebook(g);this.tunnel=passage(g);this.size();
    if(g.kind==='car'&&g.truck&&window.TruckRide){
      if(this.truck?.game!==g)this.truck=new window.TruckRide(this);
    }else this.truck=null;
    this.render();
  }
  burst(x,y,n,party=false){
    for(let j=0;j<n;j++){
      const k=Math.random()*tau,v=42+Math.random()*163;
      if(this.bits.length>=280)this.bits.shift();this.bits.push({x,y,vx:v*Math.cos(k)*(party?2:1),vy:v*Math.sin(k)-(party?215:0),life:party?2.1:.64,col:['#ff4e63','#fff392','#ffb926','#4cf4e1','#fff'][j%5],party});
    }
  }
  get night(){
    return (this.g.sky==='moon')!==(this.mode!=='ask'&&this.mode!=='edit'&&this.skyFlipped);
  }
  launch(velocity,height,trigger){
    // Keep the highest arc below the roof of the first-person tunnel.
    this.highArc=trigger&&(typeof this.g.jumpSizes?.[trigger]==='boolean')?this.g.jumpSizes[trigger]:this.g.bigJump===true;
    if(this.truck){this.truck.launch(this.highArc?610:velocity,'bounce');return}
    this.fly=this.highArc?636:velocity;
    this.lift=height;this.jumpAge=0;this.events.sfx('jump');
  }
  // A rule can only dispatch one of the illustrated game actions. Nothing a
  // player says or types is ever run as code. Game state resets on replay.
  magic(trigger,friendEffect){
    if(this.mode!=='play'||this.rescueTime)return;
    // A friend lends a power without editing this vehicle’s own button.
    const effect=friendEffect??this.rules[trigger];
    if(!powers.includes(effect))return;
    if(this.gate){if(trigger!=='button')this.queued.push(trigger);return}
    if(effect==='jump'){
      if(this.lift>8&&trigger==='button')return;
      this.launch(536,5,trigger);
      this.burst(this.w*(this.front?.5:.32),this.h*.71,20);
    }else if(effect==='speed'){
      this.action(true);
    }else if(effect==='swapSky'){
      if(this.clock-this.lastSky<.75)return;
      this.lastSky=this.clock;this.skyFlipped=!this.skyFlipped;
      this.burst(this.w*.68,this.h*.23,29,true);this.events.sfx('sky');
    }else if(effect==='party'){
      this.rockets=[0,.28,.56].map((delay,i)=>({age:-delay,x:[.22,.76,.48][i],y:[.35,.32,.22][i],color:['#ff477e','#ffae00','#8755fc'][i]}));
      this.events.sfx('spark');
    }else if(effect==='shield'){
      if(this.shield)return;
      this.shield=true;this.events.sfx('shield');
    }
    this.events.power?.(trigger,effect);
  }
  get everest(){return this.g?.kind==='mine'&&this.g.theme==='everest'}
  get front(){return this.g.kind==='mine'||(this.g.kind==='coaster'&&this.g.front!==false)}
  get next(){return this.course[this.index]}
  get stopDistance(){return this.next?.type==='fork'?70:this.front?54:Math.min(158,this.w*.34)}
  resolve(side){
    if(this.mode!=='play'||!this.gate||this.rescueTime)return;
    const e=this.gate;
    this.gate=null;
    this.shot=null;
    if(e.type==='fork'){
      this.trail[e.at]=side;
      if(side!==e.safe){
        this.rescueTime=.001;this.events.sfx('oops');this.events.rescue();return;
      }
      this.events.sfx('win');this.burst(this.w*.5,this.h*.38,32);
    }else if(e.type==='crate'){
      this.launch(500,4);this.boost=.6;
    }else{
      this.popTime=.59;
      if(this.everest)this.flurry=.48;
      this.popAt=this.aim||[this.w*.52,this.h*.49];
      this.burst(...this.popAt,63);this.events.sfx('pop');
    }
    this.index++;this.speed=e.type==='crate'?294:122;this.events.ready();
    for(const k of this.queued.splice(0))this.magic(k);
  }
  action(boost=false){
    if(this.gate||this.rescueTime)return;

    if(this.mode!=='play')return;
    if(!boost&&this.everest){
      if(this.shot)return;
      const next=this.next,lock=next?.type==='meanie'&&next.at-this.d<=330;
      this.shot={age:0,hit:lock?next:null,life:lock?.225:.46};
      this.events.sfx('throw');return;
    }
    if(this.truck&&!boost){this.truck.action();return}
    if(!boost&&this.g.kind==='car'){
      if(this.lift<2)this.launch(432,3);
      return;
    }
    if(!boost){
      this.burst(this.w*(.37+Math.random()*.47),this.h*.36,38,true);this.events.sfx('spark');return;
    }
    this.boost=1.65;this.events.sfx('boost');
  }
  frame(now){
    requestAnimationFrame(this.frame);const dt=clamp((now-(this.last||now))/1000,0,.125);this.last=now;
    if(this.mode==='off'||this.mode==='pause'||document.hidden)return;
    if(this.mode==='play'&&!this.gate&&!this.rescueTime&&this.detail<2){
      this.slowFrames=dt>(this.detail===1?.062:.045)?this.slowFrames+1:Math.max(0,this.slowFrames-2);
      if(this.slowFrames>=8){
        this.slowFrames=0;this.detail++;this.size();
      }
    }
    this.clock+=dt;
    this.jumpAge+=dt;
    for(const b of this.rockets)b.age+=dt;
    this.rockets=this.rockets.filter(b=>b.age<1.22);
    const play=this.mode==='play',preview=this.mode==='ask',g=this.g,h=this.h;
    this.popTime=Math.max(0,this.popTime-dt);
    this.flurry=Math.max(0,this.flurry-dt);
    if(this.shot&&play){
      const shot=this.shot;
      shot.age+=dt;
      if(shot.age>=shot.life){
        this.shot=null;
        if(shot.hit&&shot.hit===this.next&&!this.gate){
          this.gate=shot.hit;
          const speed=this.speed;
          this.resolve();this.speed=speed;
        }else if(!this.gate){
          this.burst(this.w*.5,this.h*.44,15);
        }
      }
    }
    if(this.rescueTime&&play){
      this.rescueTime+=dt;
      if(this.rescueTime>3.55){
        this.rescueTime=0;delete this.trail[this.next.at];this.gate=this.next;this.events.gate(this.gate);
      }
    }else if((play||preview)&&!this.gate){
      const next=play&&this.next;
      const remaining=next?next.at-this.d-this.stopDistance:Infinity;
      const turbo=g.fast&&g.turbo===true;
      if(this.truck){
        this.truck.advance(dt,remaining,preview);
      }else if(play&&this.everest){
        // Gravity along the tangent, rolling friction, then automatic braking.
        const slope=(altitude(g,this.d-10)-altitude(g,this.d+10))/20;
        const tangent=Math.hypot(1,slope);
        const scale=(turbo?1.29:g.fast?1:.68)*(this.w<600?.85:1);
        let v=this.speed/scale;
        const push=this.boost>0?485:0;
        const acceleration=124+355*slope/tangent+push-.006*v*v;
        v=clamp(v+acceleration*dt,65,this.boost>0?395:303);
        const brake=Math.sqrt(38*38+2*214*Math.max(0,remaining));
        this.speed=Math.min(v*scale,brake,this.d<92&&this.boost<=0?57+this.d*.85:400);
        this.d+=this.speed*dt/tangent;
        this.whizz+=this.speed*dt;
      }else{
        const slope=(ground(g,this.d-5)-ground(g,this.d+5))*h*.026;
        const target=(this.boost>0?398:turbo?302:g.fast?234:144)*(1+clamp(slope,-.38,.6))*(preview?.78:1)*(this.w<600?.79:1);
        const limit=remaining<120?Math.max(69,remaining*1.8):Infinity;
        this.speed+=(Math.min(target,limit)-this.speed)*dt*3;
        this.d+=this.speed*dt/Math.sqrt(1+slope*slope);
      }
      this.boost=Math.max(0,this.boost-dt);
      if(!this.truck&&this.lift>0){
        this.fly-=990*dt;this.lift=Math.max(0,this.lift+this.fly*dt);
      }
      if(next&&this.d>=next.at-this.stopDistance){
        if(this.shield&&next.type==='meanie'&&this.shot?.hit!==next){
          this.shield=false;this.gate=next;
          const speed=this.speed;this.resolve();this.speed=Math.max(154,speed);
          this.events.power?.('saved','shield');
        }else if(this.shot?.hit===next){
          this.gate=next;
          const speed=this.speed;this.resolve();this.speed=Math.max(144,speed);
        }else if(next.type==='crate'&&this.lift>12&&this.fly>0){
          this.index++;this.speed=320;this.boost=.55;this.events.sfx('coin');
        }else {
          this.shot=null;this.d=next.at-this.stopDistance;this.boost=0;this.lift=0;this.speed=0;this.truck?.settle();this.gate=next;
          this.events.gate(next);
        }
      }
      if(play&&this.tunnel&&!this.tunnelDone&&this.d>=this.tunnel.end){
        this.tunnelDone=true;this.magic('tunnel');
      }
      if(play && this.points<10 && this.d>=(this.points+.57)*length/10-15){
        this.points++;this.events.point(this.points);this.magic('pickup');
        this.burst(this.w*(this.front?.5:.34),this.front?h*.61:this.y(this.d)-55-this.lift,12);
      }
      if(this.d>=length+50){
        if(preview){
          this.reset();
          if(g.kind==='car'&&g.truck&&window.TruckRide)this.truck=new window.TruckRide(this);
        }
        else{
          this.shot=null;this.boost=0;this.speed=0;this.shield=false;this.lift=0;
          this.truck?.settle();this.mode='finish';this.burst(this.w*.34,h*.47,78,true);this.burst(this.w*.69,h*.47,72,true);this.events.end();
          if(this.mode==='off')return;
        }
      }
    }
    if(play)this.events.mount?.(this.speed,this.d,this.mode==='play'&&!this.gate&&!this.rescueTime);
    for(const b of this.bits){b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=dt*(b.party?370:160)}
    this.bits=this.bits.filter(b=>b.life>0);
    if(this.everest&&(this.gate||this.mode==='finish')&&this.bits.length===0){
      if(this.clock-(this.lastIdle||0)<.041)return;
      this.lastIdle=this.clock;
    }
    this.render();
  }
  y(x){return this.h*(.69-.282*ground(this.g,x))+this.cameraLift}
  render(){
    const {c,w,h,d,g,mode,clock:t}=this;if(!w||!g)return;
    const editing=mode==='edit',car=g.kind==='car',night=this.night,X=w*(w<550?.37:.32),origin=d-X;
    if(this.rescueTime&&mode!=='edit'&&mode!=='ask'){drawRescue(this);return}
    if(this.front&&!editing&&mode!=='ask'){
      frontSeat(this);this.particles();return;
    }
    background(c,w,h,editing?0:origin,night,t,g.theme);
    if(editing){
      this.editor();return;
    }
    const Y=x=>this.y(x), s=clamp(w/690,.68,1.04);
    // Let the side camera follow a high jump over a crest. The track
    // and every object on it move together, leaving Fox's ears on screen.
    this.cameraLift=0;
    if(this.highArc&&this.lift>0){
      const top=car?Y(d):Math.min(Y(d),Y(d-s*149));
      this.cameraLift=Math.min(this.lift,Math.max(0,166*s+this.lift-top));
    }
    track(c,w,h,origin,Y,car,night);
    this.truck?.course(c,origin,Y);
    if(this.tunnel)MagicTunnel.side(c,x=>x-origin,Y,this.tunnel.start,this.tunnel.end,night,t,s);
    if(mode!=='ask'){
      finishFlag(c,length-origin,Y(length));
      for(let i=this.points;i<10;i++){
        const st=(i+.57)*length/10;
        if(st-origin>w+25)break;
        star(c,st-origin,Y(st)-58+4*Math.sin(i+t*3),20,Math.sin(t*3+i)*.13);
      }
    }
    if(mode!=='ask'&&this.next&&this.next.type!=='fork'){
      const e=this.next,px=e.at-origin,py=Y(e.at);
      if(px<w+70){
        const size=e.type==='crate'?67:102;
        this.aim=[px,py-size*.48];c.save();c.translate(px,py-3);
        dot(c,0,2,size*.39,'#49263a46',6);
        c.scale(size/100,size/100);rideProp(c,e.type,t,e.variant);c.restore();
      }
    }
    const vehicle=(x,buddy=false)=>{
      const q=43*s;
      let a=Math.atan2(Y(x+q)-Y(x-q),2*q);
      for(let j=0;j<2;j++){
        const dx=q*Math.cos(a);
        a=Math.atan2(Y(x+dx)-Y(x-dx),2*dx);
      }
      const dx=q*Math.cos(a),y=(Y(x-dx)+Y(x+dx))*.5-4;
      const lift=this.lift;
      if(car)dot(c,x-origin,y+2,64*s,'#763a274f',5);
      if(this.boost>0&&!buddy){
        for(let j=0;j<7;j++){
          const z=(t*2.6+j/7)%1;
          star(c,x-origin-52*s-117*z,y-lift-40-14*Math.sin(j*4),9*(1-z)+1,t+j);
        }
      }
      stamp(c,g,x-origin,y-lift,s,a*clamp(1-lift/120,.22,1)-lift*.001,t,x,buddy);
    };
    if(!car&&g.kind!=='mine'){
      const rear=d-s*149;
      path(c,[rear-origin,Y(rear)-18*s-this.lift,d-origin,Y(d)-18*s-this.lift],'#673245',9*s);
      vehicle(rear,true);
    }
    if(this.truck)this.truck.draw(c,origin,Y);else vehicle(d);
    this.particles();
  }
  particles(){
    const {c,clock:t}=this;
    // The track drops away under a first-person jump. A short trail at
    // the screen edges makes the leap clear without hiding the next fork.
    if(this.highArc&&this.lift>0&&!this.reducedMotion?.matches){
      const {w,h,d,lift,front}=this,unit=Math.min(w,h);
      const x0=w*(w<550?.37:.32),y0=this.y(d)-lift;
      c.save();
      for(let i=0;i<12;i++){
        const u=(this.jumpAge*1.44+i*.618)%1;
        const x=front?w*((i%2?.865:.135)+.079*Math.sin(i*3.8)):x0+unit*(.072*Math.cos(i*3.4)-.18*u);
        const y=front?h*(.19+.62*u):y0+lift*u*.87;
        const r=unit*(.017+.005*Math.cos(i*3));
        c.globalAlpha=Math.min(1,lift/84)*Math.sin(u*Math.PI);
        path(c,[x,y,x-(front?0:r*.7),y+2.8*r],'#ffef95',r*.35);
        star(c,x,y,r,i+u*3);
      }
      c.restore();
    }
    if(this.shield){
      c.save();
      const h=this.h,w=this.w,r=Math.min(w*.26,h*.24);
      const x=this.front?w/2:w*(w<550?.37:.32),y=this.front?h*.9:this.y(this.d)-this.lift-60;
      c.translate(x,y);if(this.front)c.scale(1.6,1);
      const aura=c.createRadialGradient(0,0,r*.43,0,0,r);
      aura.addColorStop(0,'#7cf8ff00');aura.addColorStop(.94,'#4afaff47');aura.addColorStop(1,'#9fffffed');
      dot(c,0,0,r,aura);c.strokeStyle='#3078d9';c.lineWidth=2;c.stroke();
      star(c,Math.cos(t*2)*r,Math.sin(t*2)*r,8,.15);c.restore();
    }
    for(const b of this.rockets){
      if(b.age<0)continue;
      const u=b.age/1.22;
      c.save();c.translate(this.w*b.x,this.h*b.y);c.globalAlpha=Math.min(1,2*(1-u));
      for(let j=0;j<17;j++){
        const a=tau*j/17,q=(j%2?.13:.19)*Math.min(this.w,this.h),r=q*(1-(1-u)**3);
        const x=r*Math.cos(a),y=r*Math.sin(a)+q*u*u*.55;
        path(c,[x*.7,y*.7,x,y],(j%2)?b.color:'#fffbc0',Math.max(.6,5*(1-u)));
        dot(c,x,y,4*(1-u)+1,'#fff');
      }
      star(c,0,0,17*(1-u)+2,u);c.restore();
    }
    if(this.popTime>0){
      const v=1-this.popTime/.59;
      c.save();c.translate(...this.popAt);c.globalAlpha=1-v;
      star(c,0,0,22+70*v,v*2.8);
      for(let j=0;j<10;j++){
        c.rotate(tau/10);path(c,[0,49+80*v,0,82+100*v],j%2?'#fff5a2':'white',8*(1-v));
      }
      c.restore();
    }
    for(const b of this.bits){
      c.save();c.globalAlpha=Math.min(1,b.life*3);c.translate(b.x,b.y);c.rotate(b.x*.1+t*5);
      c.fillStyle=b.col;c.fillRect(-4,-6,8,b.party?14:9);c.restore();
    }
  }
  editor(){
    const {c,w,h,edge:e,g}=this, span=w-2*e, Y=x=>h*(.71-.41*ground(g,(x-e)*length/span));
    c.fillStyle='#f9fcff44';c.fillRect(0,h*.26,w,h*.495);
    for(let j=0;j<3;j++){
      c.setLineDash([6,9]);path(c,[0,h*(.3+j*.205),w,h*(.3+j*.205)],'#ffffff90',2);c.setLineDash([]);
    }
    track(c,w,h,0,Y,g.kind==='car',g.sky==='moon',true);
    for(let i=0;i<=count;i++){
      const x=e+i/count*span,y=Y(x),r=this.drag?.i===i?14:clamp(span/count*.31,6,11);
      dot(c,x,y,r+2,'#124279');dot(c,x,y,r,'white');dot(c,x,y,r*.69,'#ffc42d');
    }
    this.pins=[];
    if(this.tunnel){
      const a=this.tunnel.start+(this.tunnel.end-this.tunnel.start)*.5,px=e+span*a/length;
      c.save();c.translate(px,Y(px)+5);c.scale(.52,.52);MagicTunnel.badge(c,this.clock);c.restore();
    }
    if(g.meanies!==false&&this.rules.monsters!=='none'){
      const r=g.moreMeanies===true?clamp(span*.033,19,30):clamp(w*.05,24,30);
      positions(g).forEach((at,i)=>{
        const active=this.drag?.monster===i;
        const x=e+span*at/length;
        let y=Math.max(.224*h,Y(x)-r-19);
        // Stagger crowded pin heads on narrow screens without moving the
        // track location. Every pin always has its own touch target.
        const prev=this.pins[i-1];
        if(prev&&Math.hypot(x-prev.x,y-prev.y)<2*r+8){
          y=prev.y-Math.sqrt((2*r+8)**2-(x-prev.x)**2);
        }
        this.pins.push({x,y,r,i});
        const [a,,b]=pinZones(g)[i];
        if(active){
          const ends=[e+span*a/length,y,e+span*b/length,y];
          path(c,ends,'#123e70',13);path(c,ends,'#ffcf30',7);
        }
        path(c,[x,y,x,Y(x)-11],'#163454',4);
        dot(c,x,y+2,r+2,'#25446b');dot(c,x,y,r,active?'#ffe064':'white');
        c.save();c.translate(x,y+r*.81);c.scale(r*.017,r*.017);rideProp(c,'meanie',this.clock,monster(g,i));c.restore();
      });
    }
    const s=clamp(w/1600,.36,.6);
    stamp(c,g,e,Y(e)-7,s,0,this.clock,0);
    c.save();c.translate(w-e,Y(w-e)-8);c.scale(-.69,.69);finishFlag(c,0,0);c.restore();
  }
}
function snapshot(el,g){
  const w=el.width,h=el.height,c=el.getContext('2d'),night=g.sky==='moon';
  c.save();c.scale(w/560,h/270);background(c,560,270,0,night,0,g.theme);
  const Y=x=>222-88*ground(g,(x-151)*length/407);
  track(c,560,270,0,Y,g.kind==='car',night,true);
  if(g.kind==='car'&&g.truck&&window.TruckRide)window.TruckRide.preview(c,g,Y);
  const tun=passage(g);
  if(tun){
    const x=151+(tun.start+84)*407/length;
    c.save();c.translate(x,Y(x));c.scale(.82,.82);MagicTunnel.badge(c,0);c.restore();
  }
  const p=clamp(Math.round(g.heights[3]*8),0,8);
  if(!badge(c,g,217,57,49)){star(c,348,48,17,.22);star(c,298,68,13,-.24)}
  stamp(c,g,92,Y(92)-3,Math.min(1.16,(Y(92)-15)/148),0,p*.09,0);c.restore();
}
window.World=World;window.RideData={badge,paintBadge,inks,powers,rulebook,passage,profile,snapshot,colors,star,ground,sky,path,dot,background,length,altitude};
})();
