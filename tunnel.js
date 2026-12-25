// A prism-lined mountain passage. All units follow the same camera and rail
// centerline as the rest of the ride, including hand-drawn hills.
(()=>{
'use strict';
const {PI,sin,cos,max,min}=Math;
const hues=['#ff4162','#ff9427','#ffde30','#3cdb8b','#20cfff','#8772fa','#bc4be8'];
const gems=['#fd7bcd','#f9d279','#76e9ff','#8eb5ff','#718efa','#a895ff','#b486ff'];
const ink='#362967',rim='#fff6d6';
const dayWalls=['#523583','#6a42a8','#6549aa','#5252b1','#415cc3','#5864d4','#5275db'];
const nightWalls=['#362162','#48297e','#433392','#414292','#3c448f','#493e9e','#4541a3'];
const n=14;
const arc=Array.from({length:n+1},(_,j)=>[cos(j*PI/n),sin(j*PI/n)]);
function poly(c,col,...pts){
  c.beginPath();for(const p of pts)c.lineTo(p.x,p.y);
  c.closePath();c.fillStyle=col;c.fill();
}
function dot(c,x,y,r,col,ry=r){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,ry,0,0,2*PI);c.fill();
}
function glow(c,x,y,r,t){
  c.save();c.translate(x,y);c.scale(r,r);c.rotate(sin(t*3)*.1);
  c.lineCap=c.lineJoin='round';
  c.beginPath();
  for(let j=0;j<10;j++){
    const k=j%2?.53:1;
    c.lineTo(k*sin(j*PI/5),-k*cos(j*PI/5));
  }
  c.closePath();
  c.lineWidth=.32;c.strokeStyle='#8e3d47';c.stroke();
  c.lineWidth=.17;c.strokeStyle='#fffacc';c.stroke();c.fillStyle='#ffd32e';c.fill();
  dot(c,-.2,-.31,.12,'white');c.restore();
}
function puff(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  for(const [p,q,z] of [[-.4,-.31,.48],[.11,-.53,.57],[.59,-.34,.4]]){
    dot(c,p,q,z,'#4597dc');dot(c,p,q-.08,z*.95,'#bbecff');dot(c,p-.04,q-.19,z*.78,'white');
  }
  dot(c,.02,-.23,.7,'#d3f5ff',.24);c.restore();
}
function arch(c,project,inner,outer,base,t,exit=false){
  // At the mouth the bright nested bands have a dark outside key line.
  const stripe=(r0,r1,color)=>{
    const inside=project(r0),outside=project(r1);
    const count=inside.length;
    let pts=[];
    for(let j=0;j<count;j++){
      if(inside[j].s>110||outside[j].s>110){
        if(pts.length>1)poly(c,color,...pts,...outside.slice(j-pts.length,j).reverse());
        pts=[];
      }else pts.push(inside[j]);
    }
    if(pts.length>1)poly(c,color,...pts,...outside.slice(-pts.length).reverse());
  };
  stripe(inner-.35,outer+.6,ink);
  const band=(outer-inner)/7;
  for(let i=0;i<7;i++)stripe(outer-(i+1)*band,outer-i*band+.15,hues[i]);
  stripe(outer-.4,outer+.15,'#ffefb2');stripe(inner-.05,inner+.5,'#ffe3ff');
  const p=project((outer+inner)/2);
  for(const j of [0,p.length-1]){
    const a=p[j];
    if(a.s<65)puff(c,a.x,a.y,a.s*base);
  }
  const top=p[n/2+1];
  if(!exit&&top.s<65)glow(c,top.x,top.y,top.s*base*.9,t);
}
function section(on,s,r){
  const p=[on(s,r,-3)];
  for(const [u,v] of arc)p.push(on(s,u*r,17+v*r));
  p.push(on(s,-r,-3));
  return p;
}
function ring(c,on,a,b,start,end,night,t){
  if(b<=start||a>=end||!(end>start))return;
  const front=max(a,start),back=min(b,end);
  const unit=on(front,0,17).s;
  if(!(unit>0&&unit<170))return;
  const near=section(on,front,24),far=section(on,back,24);
  const index=Math.floor(b/8),pulse=index%4===0;
  const walls=night?nightWalls:dayWalls;
  c.save();c.lineJoin=c.lineCap='round';
  if(back===end)arch(c,r=>section(on,end,r),24,34,7,t,true);
  for(let j=0;j<near.length-1;j++){
    const p=near[j],q=near[j+1],r=far[j+1],s=far[j];
    if(max(p.s,q.s,r.s,s.s)>124)continue;
    const k=max(0,min(6,j-1,n-j)),hue=gems[k];
    const fill=walls[k];
    poly(c,fill,p,q,r,s);
    c.lineWidth=.92;c.strokeStyle=fill;c.stroke();
    if((index+j)%3===1)poly(c,'#e4caff22',q,r,s);
    if(j===0||j===n+1){
      const side=(j===0?1:-1),a0=on(front,side*12,-3),b0=on(back,side*12,-3);
      if(max(a0.s,b0.s)<120){
        const left=side>0?p:q,right=side>0?s:r;
        poly(c,'#393477',a0,left,right,b0);
        poly(c,'#262a56',a0,left,b0);
      }
    }
    if(j===1||j===n){
      const f= j===1 ? p:q, z= j===1 ? s:r;
      c.beginPath();c.moveTo(f.x,f.y);c.lineTo(z.x,z.y);
      c.lineWidth=max(.7,f.s*.65);c.strokeStyle='#b396ff';c.stroke();
    }
    if(pulse&&front>start+9&&front<end-6){
      const tint=hues[Math.floor((front-start)/32)%7];
      c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);
      c.lineWidth=max(.88,(p.s+q.s)*.84);c.strokeStyle=tint;c.stroke();
      c.lineWidth=max(.42,(p.s+q.s)*.21);c.strokeStyle=rim;c.stroke();
      if(j%3===2){
        dot(c,p.x,p.y,p.s*1.18,hue);dot(c,p.x,p.y,p.s*(.55+.25*sin(4*t+j+index)),rim);
      }
    }
  }
  if(front===start)arch(c,r=>section(on,start,r),24,39,9.5,t);
  c.restore();
}
// The maker pin and the side-view arcade use the same striped decoration.
function badge(c,t=0){
  c.save();c.lineCap='round';
  for(let j=-1;j<8;j++){
    const radius=j<0?40:49-j*3;
    c.beginPath();c.moveTo(-radius,-8);c.lineTo(-radius,-37);
    c.arc(0,-37,radius,PI,2*PI);c.lineTo(radius,-8);
    c.lineWidth=j<0?26:j<7?3.65:1.5;c.strokeStyle=j<0?ink:j<7?hues[j]:rim;c.stroke();
  }
  puff(c,-38,-3,16);puff(c,38,-3,16);glow(c,0,-76,11,t);
  c.restore();
}
function side(c,X,Y,start,end,night,t,scale=1){
  const x0=X(start),x1=X(end);
  if(!(x1>x0)||x1<-64)return;
  const transform=c.getTransform?.();
  if(transform&&transform.a>0&&transform.a*(x0-64)+transform.e>c.canvas?.width)return;
  const mid=(start+end)/2,span=x1-x0,k=min(scale,span/94);
  const y0=Y(start),y1=Y(end);
  const apex=min(y0,y1,Y(mid),Y((start+mid)/2),Y((end+mid)/2))-164*k;
  c.save();
  const a=span*.5,center=x0+a;
  c.lineCap=c.lineJoin='round';
  const band=(inset,width,col)=>{
    const top=apex+inset;
    c.beginPath();c.moveTo(x0+inset,y0-4*k);
    c.lineTo(x0+inset,top+75*k);
    c.bezierCurveTo(x0+inset,top-14*k,x1-inset,top-14*k,x1-inset,top+75*k);
    c.lineTo(x1-inset,y1-4*k);
    c.strokeStyle=col;c.lineWidth=width;c.stroke();
  };
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x0,apex+75*k);
  c.bezierCurveTo(x0,apex-14*k,x1,apex-14*k,x1,apex+75*k);c.lineTo(x1,y1);
  for(let s=end;s>start;s-=4)c.lineTo(X(s),Y(s));
  const sky=c.createLinearGradient(0,apex,0,max(y0,y1));
  sky.addColorStop(0,night?'#232164':'#563393');sky.addColorStop(1,'#6065da65');
  c.fillStyle=sky;c.fill();
  band(0,47*k,ink);
  for(let j=0;j<7;j++)band((j-3)*6*k,6.6*k,hues[j]);
  band(-20*k,1.5*k,'#fff6e9');band(21*k,1.5*k,'#fff6e9');
  puff(c,x0,y0-6*k,30*k);puff(c,x1,y1-6*k,30*k);
  glow(c,center,apex+7*k,23*k,t);
  for(let j=0;j<6;j++){
    const u=(j*.618+.06*t)%1;
    const x=center+sin(j*12.51+3.1)*a*.59,y=apex+72*k+(Y(mid)-apex-100*k)*(1-u);
    dot(c,x,y,k*(2+sin(j+t*4)),'#fffcba');
  }
  c.restore();
}
window.MagicTunnel={ring,side,badge};
})();
