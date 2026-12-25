'use strict';
(()=>{
const {ground,altitude,dot,path,background,length,star,colors}=RideData;
const min=Math.min,max=Math.max,abs=Math.abs,sin=Math.sin,cos=Math.cos;
const clamp=(x,a,b)=>min(max(x,a),b);
const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x));
const cache=new Map();
function prop(c,name,x,y,size,t=0,variant=0){
  if(!Number.isFinite(size)||size<1)return;
  if(name==='meanie'||name==='balloon'){
    c.save();c.translate(x,y);c.scale(size/100,size/100);rideProp(c,name,t,variant);c.restore();return;
  }
  let img=cache.get(name);
  if(!img){
    img=document.createElement('canvas');img.width=img.height=320;
    const q=img.getContext('2d');q.translate(160,320);q.scale(3.2,3.2);rideProp(q,name,0);cache.set(name,img);
  }
  c.drawImage(img,x-size*.5,y-size,size,size);
}
function poly(c,color,...pts){
  c.fillStyle=color;c.beginPath();for(const p of pts)c.lineTo(p.x,p.y);c.closePath();c.fill();
}
function seat(c,w,h,g,t,speed){
  const mine=g.kind==='mine',half=min(w*.46,h*.62),j=sin(t*14)*min(1,speed/160);
  c.save();c.translate(w/2,h*.90+j);c.scale(half/300,half/300);
  c.beginPath();c.moveTo(-326,150);c.lineTo(-282,-10);
  c.quadraticCurveTo(-267,-49,-208,-46);c.quadraticCurveTo(0,-33,208,-46);
  c.quadraticCurveTo(267,-49,282,-10);c.lineTo(326,150);c.closePath();
  const grad=c.createLinearGradient(0,-48,0,80);
  const red=g.paint==='red',purple=g.paint==='purple';
  [purple?'#d49bff':red?'#ff9d85':'#64d9ff',colors[g.paint],purple?'#4b2179':red?'#af152c':'#184ca2'].forEach((col,i)=>grad.addColorStop(i*.5,col));
  c.lineWidth=9;c.strokeStyle=mine?'#46415d':'#682841';c.stroke();c.fillStyle=grad;c.fill();
  path(c,[-229,-39,0,-32,229,-39],mine?'#dedee7':'#ffedb3',6);
  for(const s of [-1,1]){
    const x=s*184;
    dot(c,x,0,32,'#4b3651',21);dot(c,x,-5,29,'#afb3c5',16);dot(c,x,-10,23,'#464661',12);
    dot(c,x*1.24,-17,7,'#453958');dot(c,x*1.24,-19,5,'#f1eced');
  }
  c.beginPath();c.moveTo(-184,0);c.quadraticCurveTo(-184,-73,-130,-73);c.lineTo(130,-73);c.quadraticCurveTo(184,-73,184,0);
  c.lineCap='round';
  for(const [s,k] of [[25,'#493447'],[19,mine?'#babfcd':'#ffb11e'],[9,mine?'#f8f9fd':'#ffe973']]){c.strokeStyle=k;c.lineWidth=s;c.stroke()}
  for(const side of [-1,1]){
    c.save();c.translate(104*side,-70);c.rotate(side*.06);
    dot(c,0,48,25,'#bf4e1c',46);dot(c,0,45,22,'#ff8a1e',45);
    dot(c,0,12,30,'#9a401d',26);dot(c,0,11,27,'#ed7424',24);
    for(let k=-1;k<2;k++){
      dot(c,k*18,k===0?-5:-2,11,'#993817',17);
      dot(c,k*18,k===0?-5:-2,9.5,'#ff9030',14.7);
      dot(c,k*18-2,k===0?-13:-10,5,'#ffd278',3.8);
    }
    c.restore();
  }
  if(!RideData.badge(c,g,0,1,29)){if(mine)prop(c,'gem',0,24,48);else star(c,0,0,23)}
  c.restore();
}
// Small reusable illustrations on ledges beside the mountain railway.
function landmark(c,name,p,size,t,variant){
  if(size<2||!Number.isFinite(size))return;
  if(name==='yak'){
    c.save();c.translate(p.x,p.y);c.scale(size/100,size/100);
    alpineProp(c,name,t,variant);c.restore();return;
  }
  const key='alpine_'+name+'_'+variant;
  let stamp=cache.get(key);
  if(!stamp){
    stamp=document.createElement('canvas');stamp.width=360;stamp.height=222;
    const ctx=stamp.getContext('2d');ctx.translate(180,210);ctx.scale(2,2);
    alpineProp(ctx,name,0,variant);cache.set(key,stamp);
  }
  c.drawImage(stamp,p.x-size*.9,p.y-size*1.05,size*1.8,size*1.11);
}
function snow(c,w,h,world,bank){
  const {clock:t,d,speed,whizz,gate,shot,flurry}=world;
  const spray=clamp((speed-55)/215,0,1);
  const mist=(ease((d-550)/155)-ease((d-725)/110))+(ease((d-1680)/130)-ease((d-1850)/147));
  c.save();
  if(mist>0&&!gate){
    const haze=c.createLinearGradient(0,0,0,h);
    haze.addColorStop(0,'#faffff22');haze.addColorStop(.4,'#f6ffff9a');haze.addColorStop(.9,'#cfefff10');
    c.globalAlpha=mist*.82;c.fillStyle=haze;c.fillRect(0,0,w,h);
  }
  const intensity=gate?.18:clamp(1.18-d/3000,.32,1);
  for(let i=0;i<64;i++){
    const u=(i*.754877666+whizz/288+t*.087)%1, angle=i*2.4;
    const dx=cos(angle)*w*.72,dy=sin(angle)*h*.78;
    const x=w*.5+dx*u+sin(i+t*.9)*27+bank*u*98;
    const y=h*.41+dy*u+u*39;
    if(x<0||x>w||y<0||y>h)continue;
    c.globalAlpha=intensity*ease(u*3)*(.78+.17*sin(t+i));
    const size=.7+u*(1+i%3)*.93;
    if(spray>.45)path(c,[x,y,x-dx*u*.016*spray,y-dy*u*.016*spray],'#fff',size);
    else dot(c,x,y,size,'#fff');
  }
  c.globalAlpha=1;
  if(shot){
    const k=clamp(shot.age/shot.life,0,1),target=shot.hit&&world.aim?world.aim:[w*.5,h*.44];
    for(let i=3;i>=0;i--){
      const u=max(0,k-i*.06),x=w*.61+(target[0]-w*.61)*u;
      const y=h*.85+(target[1]-h*.85)*u-h*.21*sin(Math.PI*u);
      const r=(1-u*.75)*min(w,h)*.069/(1+i*.34);
      c.globalAlpha=1/(i+1);dot(c,x,y,r+1.7,'#53bcf3');dot(c,x,y,r,'#c2f5ff');dot(c,x-r*.07,y-r*.13,r*.86,'white');
    }
  }
  if(flurry>0&&world.popAt){
    const k=1-flurry/.48;
    for(let i=0;i<17;i++){
      const a=i*2.4,r=24+k*(54+(i%5)*24),x=world.popAt[0]+cos(a)*r,y=world.popAt[1]+sin(a)*r+56*k*k;
      c.globalAlpha=1-k;dot(c,x,y,(1-k)*23+2,'#9fe8ff');dot(c,x,y-2,(1-k)*21+2,'#fff');
    }
  }
  c.restore();
}
// The rails, fork branches, props and pickups share one camera along the edited track.
window.frontSeat=function(world){
  const {c,w,h,d,g,clock:t,course,trail}=world, mine=g.kind==='mine',night=world.night;
  const mountain=world.everest,tunnel=world.tunnel;
  const forks=course.filter(e=>e.type==='fork');
  // Several rails, ties and props reuse the same centerline samples.
  const heights=new Map(),bends=new Map();
  function center(s){
    if(!mountain)return mine?22*sin(s/245)+12*sin(s/119):46*sin(s/205)+23*sin(s/103);
    const curve=41*sin((s-62)/154)+20*sin((s+85)/91)+13*sin((s-38)/71);
    // Straighten the approach just ahead of the two switches so that the
    // left and right branches occupy their own halves of the screen.
    const dist=min(abs(s-976),abs(s-2156));
    return curve*(.13+.87*ease((dist-142)/234));
  }
  function x0(s){
    if(!mountain)return center(s);
    let v=bends.get(s);
    if(v===undefined){v=center(s);bends.set(s,v)}
    return v;
  }
  function y0(s){
    if(!mountain)return ground(g,s)*(mine?51:77)-(mine?.115*s:0);
    let v=heights.get(s);
    if(v===undefined){v=altitude(g,s);heights.set(s,v)}
    return v;
  }
  const split=(s,k)=>{const p=(s-k.at)/430;return p>0&&p<1?76*sin(p*Math.PI)**2:0};
  const trackX=(s,side=0)=>{
    let x=x0(s);for(const k of forks)x+=(side||trail[k.at]||0)*split(s,k);return x;
  };
  const eyeX=trackX(d),eyeY=y0(d)+17+world.lift*.107;
  const yaw=Math.atan2(trackX(d+33)-trackX(d-20),53);
  const pitch=mountain?clamp(Math.atan2(y0(d+62)-y0(d-10),Math.hypot(72,trackX(d+62)-trackX(d-10)))*.89-.117,-.798,.22):clamp(Math.atan2(y0(d+43)-y0(d-16),59)*.78-.103,-.426,.322);
  const f=min(h*.78,w*.94),cx=w*.5,cy=h*.492;
  const C=cos(yaw),S=sin(yaw),cp=cos(pitch),sp=sin(pitch);
  const bank=mountain?clamp((trackX(d+44)-2*eyeX+trackX(d-44))*.011*min(1,world.speed/154),-.137,.137):clamp((trackX(d+41)-2*eyeX+trackX(d-41))*.009,-.075,.075);
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  function pt(x,y,z){
    const dx=x-eyeX,dy=y-eyeY,dz=z-d,k=dx*S+dz*C,depth=max(.5,k*cp+dy*sp),scale=f/depth;
    return {x:cx+(dx*C-dz*S)*scale,y:cy-(dy*cp-k*sp)*scale,s:scale};
  }
  function on(s,u=0,v=0,side=0){return pt(trackX(s,side)+u,y0(s)+v,s)}
  c.save();c.translate(cx,cy);c.rotate(reduced?0:bank);c.translate(-cx,-cy);
  const horizon=mountain?clamp(cy+f*Math.tan(pitch)*.57,h*.27,h*.59):clamp(cy+f*Math.tan(pitch),h*.16,h*.78);
  c.save();
  const ah=h*1.36,ay=horizon-ah*.455;
  c.fillStyle=night?'#211743':g.theme==='canyon'?'#ff8958':'#35bafa';c.fillRect(-w,-h,w*3,h*3);
  c.translate(-w*.13,ay);
  if(mountain&&(world.detail>0||world.gate)){
    // Cache slow-moving distant mountains separately from fast-moving track.
    const offset=d*.29+yaw*470,view=world.vista||(world.vista={el:document.createElement('canvas')});
    const width=min(world.el.width*1.13,1600),scale=width/(w*1.26);
    if(view.w!==w||view.h!==h||view.width!==width||view.night!==night||
        abs(offset-view.offset)>80||abs(d-view.d)>60||t-view.t>.27){
      if(view.w!==w||view.h!==h||view.width!==width){
        view.el.width=Math.ceil(width);view.el.height=Math.ceil(ah*1.15*scale);
      }
      const ctx=view.el.getContext('2d');
      ctx.setTransform(scale,0,0,scale,0,0);
      everestBackdrop(ctx,w*1.26,ah,offset,night,t,d/length);
      Object.assign(view,{w,h,width,night,offset,t,d});
    }
    c.drawImage(view.el,clamp((view.offset-offset)*.075,-w*.03,w*.03),0,w*1.26,ah*1.15);
  }else if(mountain)everestBackdrop(c,w*1.26,ah,d*.29+yaw*470,night,t,d/length);
  else background(c,w*1.26,ah,d*.29+yaw*470,night,t,g.theme);
  c.restore();
  const sides=[-1,1],forest=({snow:'ice',island:'palm',canyon:'cactus'})[g.theme]||'pine';
  const wood=mine?'#865031':'#d57745',rail=mine?'#41475c':'#b5203c';
  function segment(a,b,side){
    const A=on(a,0,0,side),B=on(b,0,0,side);
    if(A.s>f*.6||B.s>f*.6)return;
    const close=(dx,dy=0)=>on(a,dx,dy,side),far=(dx,dy=0)=>on(b,dx,dy,side);
    const i=Math.round(b/8);
    if(i%4===0&&(!mountain||b-d<340||i%8===0)){
      for(const s of sides){
        const p=far(s*10,-2),foot=far(s*12,-108);
        path(c,[p.x,p.y,foot.x,foot.y],night?'#503459':wood,clamp(B.s*2.1,.35,26));
        if(i%8===0){const q=far(s*-11,-27);path(c,[p.x,p.y,q.x,q.y],night?'#754264':'#ae593a',clamp(B.s*1.6,.3,22))}
      }
    }
    if(mountain&&b-d>340){
      poly(c,'#8b503b',close(-12),far(-12),far(12),close(12));
      for(const sign of sides){
        const p=close(sign*9),q=far(sign*9);
        path(c,[p.x,p.y,q.x,q.y],'#bcd8ee',max(1,p.s*1.75));
      }
      return;
    }
    if(mine){
      poly(c,'#684034',close(-12,-1.8),far(-12,-1.8),far(12,-1.8),close(12,-1.8));
    }else{
      poly(c,'#a91c30',close(-2.5,-2),far(-2.5,-2),far(2.5,-2),close(2.5,-2));
    }
    const tie=(dx,dy=0)=>on(a+3.35,dx,dy,side);
    poly(c,mine?'#542e27':'#b25b1d',close(-13,-2.35),close(13,-2.35),close(13,-.85),close(-13,-.85));
    poly(c,mine?(i%2?'#d58f50':'#f6b46f'):'#ffca38',close(-13,-.85),close(13,-.85),tie(13,-.85),tie(-13,-.85));
    for(const s of sides){
      const u=s*9;
      poly(c,rail,close(u-1.1,-1),close(u+1.1,-1),far(u+1.1,-1),far(u-1.1,-1));
      poly(c,mine?'#aab3c3':'#ff473b',close(u-1),close(u+1),far(u+1),far(u-1));
      const p=close(u-.53,.05),q=far(u-.53,.05);
      path(c,[p.x,p.y,q.x,q.y],mine?'#fbfbff':'#ffcb9d',clamp((p.s+q.s)*.19,.55,10));
      if(A.s>1.7){const r=close(s*11.7,-.8);dot(c,r.x,r.y,.36*r.s,'#865032',.21*r.s)}
    }
  }
  // The track runs above a bank of ice. Alternating gaps open onto the clouds.
  function ridge(a,b){
    const i=Math.round(b/8), fork=forks.some(k=>b>k.at-25&&b<k.at+482);
    if(fork||b>length+235)return;
    const fwd=b-d;
    function mark(spot,offset,drop){
      return pt(x0(spot)+offset,y0(spot)-drop,spot);
    }
    if(i%4===0&&fwd>24){
      for(const side of sides){
        if((b>112&&b<363)||(b>1440&&b<1560)||(b>2770&&b<3010))continue;
        const lip=z=>24+8*(1+sin(z*.025+side*4.5)),ledge=lip(b);
        const start=b-32;
        const wall=(z,u,dy)=>mark(z,side*u,dy);
        const p=wall(b,ledge,12),q=wall(start,lip(start),12);
        if(p.s>f*.14||q.s>f*.14)continue;
        const corner=wall(start,lip(start)+6,180);
        poly(c,night?'#555597':'#70b7ec',p,q,corner,wall(b,ledge+6,180));
        poly(c,night?'#656fb0':'#addcff',p,q,wall(start+16,ledge+2,30+7*sin(i)));
        poly(c,night?'#adcdf9':'#f8fcff',p,q,wall(start,lip(start)+74,13),wall(b,ledge+74,13));
        const v=Math.abs(Math.floor(i/4+side*4)), end=b>3010;
        let type=end?(v%3===0?'tent':v%3===1?'pine':'yak'):b<1760?'ice':(v%3!==0?'pine':'ice');
        if((b===480&&side===1)||(b===1600&&side===-1)||(b===2752&&side===1))type='yak';
        if(!end&&type!=='yak'&&v%4===2)continue;
        if(end&&v%2===1&&b<3220)continue;
        const height=type==='tent'?32:type==='yak'?24:type==='pine'?42+sin(i)*11:23+9*sin(v*2.1);
        const pos=wall(b-8,ledge+height*.52,11);
        const size=height*pos.s;
        if(pos.x<-size||pos.x>w+size||pos.y<0||size>w*.98||pos.s>f*.05)continue;
        if(side*(pos.x-w*.5)<size*.51+min(w*.06,24))continue;
        dot(c,pos.x,pos.y,size*.43,night?'#32437573':'#538bd352',size*.06);
        landmark(c,type,pos,size,t,v%3);
      }
    }
  }
  // Cloth pennants sweep overhead as the car passes each milestone.
  function flags(b){
    const palette=['#1868e8','#fff','#fa4035','#08b47a','#ffcd26'];
    const high=45;
    for(const side of sides){
      const base=on(b,side*17,-6),top=on(b,side*17,high+3);
      if(top.s>f*.08||base.s>f*.08)return;
      path(c,[base.x,base.y,top.x,top.y],'#663640',max(1,top.s*1.65));
      path(c,[base.x-1,base.y,top.x-1,top.y],'#ed9a46',max(.55,top.s*.91));
      dot(c,top.x,top.y,top.s*1.6,'#ffba14');
    }
    const point=(a,z=0)=>on(b,(a/10-.5)*34,high-4.3*sin(a*Math.PI/10)-z);
    for(let j=0;j<10;j++){
      const p=point(j),q=point(j+1),h0=6.5+sin(t*3+j);
      path(c,[p.x,p.y,q.x,q.y],'#6a4566',max(.75,p.s*.28));
      const flutter=.32*sin(t*3+j);
      poly(c,palette[j%5],point(j+.05),point(j+.89),point(j+.95+flutter,h0),point(j+.09+flutter,h0+.45));
    }
  }
  function arch(b){
    // Each rib sits square across the selected track, curved in perspective.
    const rw=28,top=38;
    const span=(j,r)=>on(b,cos(j*Math.PI/10)*(rw+r),top-23+sin(j*Math.PI/10)*(23+r));
    const shell=night?['#7476e1','#9a88f3','#61b4f6','#d2cfff']:['#76b6ef','#3b88d9','#9de5ff','#f4ffff'];
    const size=on(b).s;if(size>f*.07)return;
    for(const side of sides){
      const p=on(b,side*rw,-4),q=on(b,side*rw,15);
      const base=on(b,side*rw,-185),outside=on(b,side*(rw+40),-183);
      poly(c,shell[1],p,base,outside,on(b,side*(rw+15),-4));
      poly(c,shell[0],p,base,on(b,side*(rw+10),-4));
      poly(c,shell[0],p,on(b,side*10,-4),on(b,side*10,-7),on(b,side*rw,-23));
      path(c,[p.x,p.y,base.x,base.y],shell[2],size*1.4);
      poly(c,shell[0],p,q,on(b,side*(rw+11),15),on(b,side*(rw+15),-4));
      path(c,[p.x,p.y,q.x,q.y],shell[3],size*1.5);
    }
    for(let j=0;j<10;j++){
      const a=span(j,0),z=span(j+1,0),p=span(j,11),q=span(j+1,11);
      poly(c,shell[j%2],p,q,z,a);poly(c,shell[2],p,z,a);
      path(c,[a.x,a.y,z.x,z.y],shell[3],max(.7,size*1.5));
      if(j>1&&j<8){
        const tip=span(j+.46,-(2+j%3*1.5));
        poly(c,shell[3],a,z,tip);
      }
    }
  }
  function scenery(b){
    const i=Math.floor(b/8);
    if(i%5!==0)return;
    for(const s of sides){
      const j=i*s;
      const o=39+14*(1+sin(j*1.08)),height=33+12*Math.cos(j*4);
      const p=pt(x0(b)+s*o,Math.min(y0(b)-24-6*sin(i),eyeY-36),b);
      const size=height*p.s;
      if(size>w*1.5||p.x<-size||p.x>w+size||p.y<-10)continue;
      if(forks.some(k=>b>k.at-35&&b<k.at+485))continue;
      const name=forest==='cactus'&&i%3!==0?'rock':forest;
      prop(c,name,p.x,p.y,name==='rock'?size*1.65:size,t);
    }
  }
  function banner(s){
    const bottom=on(s),p=on(s,-16,36),q=on(s,16,36);
    for(const dir of sides){
      const a=on(s,16*dir,36),b=on(s,16*dir,-4);
      path(c,[a.x,a.y,b.x,b.y],'#1f385e',max(.8,bottom.s*1.5));
    }
    for(let i=0;i<10;i++)for(let j=0;j<3;j++){
      const u=-16+3.2*i,v=36-j*3.2;
      poly(c,(i+j)%2?'#172851':'#fffcf0',on(s,u,v),on(s,u+3.3,v),on(s,u+3.3,v-3.3),on(s,u,v-3.3));
    }
  }
  c.lineCap='round';c.lineJoin='round';
  // Painter's order keeps the downhill rails behind the next hillcrest.
  for(let b=(Math.floor(d/8)+74)*8;b>d+11;b-=8){
    const a=b-8, fork=forks.find(k=>b>k.at&&a<k.at+430);
    const inside=tunnel&&b>tunnel.start&&a<tunnel.end;
    if(mountain){
      c.globalAlpha=1-ease((b-d-310)/277);
      if(!inside)ridge(a,b);
    }else if(!inside)scenery(b);
    if(fork) {
      const taken=trail[fork.at];
      for(const side of sides)if(!taken||taken===side||a<fork.at+210)segment(a,b,side);
    }else segment(a,b,0);
    if(inside)MagicTunnel.ring(c,on,a,b,tunnel.start,tunnel.end,night,t);
    if(!inside&&mountain&&(b===96||b===592||b===1456||b===1864||b===2704||b===3072||b===3240))flags(b);
    if(mountain&&trail[2090]&&(b===2304||b===2368||b===2432))arch(b);
    if(a<=length&&b>length)banner(length);
    for(let i=world.points;i<10;i++){
      const st=(i+.57)*length/10;if(st>b)break;
      if(st>a&&st-d>13&&!forks.some(k=>!trail[k.at]&&st>k.at&&st<k.at+430)){
        const p=on(st,0,10+sin(i+t*3));
        if(p.s>f*.1||st-d<20||(world.gate&&st-d<115))continue;
        if(mine)prop(c,'gem',p.x,p.y+p.s*4.2,8.4*p.s);
        else star(c,p.x,p.y,3.65*p.s,sin(t*3+i)*.13);
      }
    }
    const e=world.next;
    if(e?.type==='meanie'&&e.at>a&&e.at<=b){
      const p=on(e.at,0,.3),size=min(h*.41,p.s*25);
      world.aim=[p.x,p.y-size*.5];dot(c,p.x,p.y,size*.39,'#32245348',size*.09);prop(c,'meanie',p.x,p.y,size,t,e.variant);
    }
  }
  c.restore();
  if(mountain)snow(c,w,h,world,reduced?0:bank);
  if(world.boost>0&&!reduced){
    c.save();c.globalAlpha=.6;
    for(let k=0;k<23;k++){
      const n=(t*1.4+k/23)%1,a=k*2.4,x=cos(a)*w,y=sin(a)*h;
      path(c,[cx+x*(.38+.18*n),cy+y*(.38+.18*n),cx+x*(.42+.21*n),cy+y*(.42+.21*n)],'#fff',2.5);
    }c.restore();
  }
  c.save();
  if(world.lift>0)c.translate(0,Math.min(h*.09,world.lift*.32));
  seat(c,w,h,g,t,world.speed);
  c.restore();
};
window.drawRescue=function(world){
  const {c,w,h,g,clock:t,rescueTime:r}=world;
  if(world.everest)everestBackdrop(c,w,h,world.d*.29+r*18,world.night,t,world.d/length);
  else background(c,w,h,950+r*18,world.night,t,g.theme);
  const edge=w*.38,top=h*.40;
  c.save();
  c.beginPath();c.moveTo(0,top);c.lineTo(edge,top);c.lineTo(edge-5,top+36);
  c.lineTo(edge-40,top+48);c.lineTo(edge-66,h*.76);c.lineTo(edge-93,h*.80);c.lineTo(edge-101,h);c.lineTo(0,h);c.closePath();
  c.fillStyle=world.everest?'#447fc7':'#be5b38';c.fill();c.clip();
  for(let i=0;i<9;i++)path(c,[0,top+i*43,w,top+i*47],world.everest?(i===0?'#f6ffff':i%2?'#7ad7ff':'#609fe9'):i%2?'#ffb35b':'#cf7245',i%2?12:25);
  c.restore();
  path(c,[0,top+4,edge,top+4],'#6a3e31',17);path(c,[0,top-5,edge,top-5],'#535371',9);path(c,[0,top-7,edge,top-7],'#eee',3);
  const launch=ease(r/1),drop=ease((r-.58)/.84),rise=ease((r-1.54)/1.94);
  const x=w*(.14+.51*launch-.48*rise),y=top-10+h*(.36*drop-.37*rise)-sin(launch*Math.PI)*27;
  const s=min(h/495,w/535);
  c.save();c.translate(x,y);c.rotate(.43*sin(drop*Math.PI)-.1*rise);c.scale(s,s);
  if(r>1.1){
    const size=143*ease((r-1.1)/.48);
    path(c,[-44,-59,-64,-113,30,-59],'#796147',2);prop(c,'balloon',-64,-113,size,t);
  }
  drawRide(c,'mine',colors[g.paint],t,launch*330);c.restore();
};
})();
