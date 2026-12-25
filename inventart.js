// Original picture vocabulary. Icons share a transparent 120 by 100 artboard
// whose origin is its centre. Animated poses keep the same cached paths.
(()=>{
'use strict';
const paths=new Map(), {sin,cos,PI}=Math;
const white='#fff',gold='#ffca17',pink='#fa266b',blue='#1666dd';
function inventArt(c,key,t=0){
  c.save();c.lineJoin=c.lineCap='round';
  function shape(d){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    return paths.get(d);
  }
  function p(d,fill,edge,w=1.8){
    const a=shape(d);
    if(fill){c.fillStyle=fill;c.fill(a)}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(a)}
  }
  const l=(d,col,w)=>p(d,null,col,w);
  function o(x,y,w,h,col,ang=0){
    c.beginPath();c.ellipse(x,y,w,h,ang,0,PI*2);c.fillStyle=col;c.fill();
  }
  function grad(g,cols){cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g}
  const v=(y,b,...cols)=>grad(c.createLinearGradient(0,y,0,b),cols);
  const h=(x,b,...cols)=>grad(c.createLinearGradient(x,0,b,0),cols);
  const ball=(x,y,r,...cols)=>grad(c.createRadialGradient(x,y,0,x,y,r),cols);
  function place(x,y,angle,s,draw){
    c.save();c.translate(x,y);if(angle)c.rotate(angle);c.scale(s,s);draw();c.restore();
  }
  function twinkle(x,y,r,col=white){
    place(x,y,0,r*(1+.11*sin(x+t*4)),()=>p('M0 -1Q.13 -.13 .84 0Q.13 .12 0 1Q-.13 .14 -.84 0Q-.13 -.13 0 -1',col));
  }
  const starPath='M-1.7 -18.7Q0 -22 1.7 -18.7L6.7 -9.1L17.7 -7.7Q21 -7.1 18.7 -4.4L11 3.7L12.5 14.4Q13 18.8 9.3 16.9L0 12.1L-9.5 17Q-13 18.8 -12.6 14.8L-10.9 3.7L-18.8 -4.3Q-21.4 -7.2 -17.7 -7.8L-6.7 -9.2Z';
  function star(x,y,r,angle=0,col,edge){
    place(x,y,angle,r/20,()=>{
      p(starPath,col||v(-20,17,'#fffbbb','#ffde1d','#ff9100'),edge||'#d3590e',2.2);
      if(!col){
        p('M0 -18L0 0L-6 -8ZM0 0L16.5 -6.8L10 3ZM0 0L11 15L0 11ZM0 0L-11 15L-10 3ZM0 0L-17 -6L-6 -7Z','#fff69485');
        l('M-15 -5.5L-5.3 -7L-.6 -16', '#ffffdb',1.9);
      }
    });
  }
  function wand(){
    place(-7,7,.79,1,()=>{
      p('M-7 -14V42A7 7 0 0 0 7 42V-14Z',h(-7,7,'#7743eb','#efbaff','#a859ee','#5a2bb2'),'#451984',2.1);
      for(const y of [-3,11,25]){
        c.save();c.translate(0,y);
        p('M-6 5Q0 4 6 -2V4Q0 10 -6 11Z',h(-6,6,'#f99ef6','#fff5fe','#dc8af3'));
        c.restore();
      }
      for(const y of [-12,40]){
        c.save();c.translate(0,y);
        p('M-8 -3Q0 -1 8 -3V3Q0 6 -8 3Z',h(-8,8,'#ff900e','#fff98a','#ffbf18','#eb7900'),'#a94219',1.4);c.restore();
      }
    });
    star(16,-15,30,.16);
    twinkle(21,-32,6);twinkle(-26,-19,14,'#26c8ff');twinkle(43,14,12,'#ff50a3');
    twinkle(-3,30,9,'#9d4dff');twinkle(-9,-38,6,'#ee4dda');
    o(-45,4,3.7,3.7,gold);o(17,19,3.4,3.4,'#21cce6');o(45,-35,3,3,pink);
  }
  function jump(){
    c.save();c.translate(-6,0);
    o(0,37,32,10,'#0b3680');
    p('M-31 31H31V37C31 48 -31 48 -31 37Z',h(-31,31,'#1879c1','#99f9ff','#118bde','#13389f'),'#123a9a');
    o(0,31,31,9,'#184fa1');o(0,30,29.6,8.6,'#7ce6ff');o(0,30,23,6,'#1261b6');
    const bounce=1+.075*sin(5*t);
    c.translate(0,30);c.scale(1,bounce);c.translate(0,-30);
    for(const y of [28,15]){
      c.save();c.translate(0,y);
      const back='M16 -7Q24 -9 -1 -11Q-26 -13 -17 -17';
      l(back,'#9c3817',8);l(back,'#c55113',5.8);c.restore();
    }
    for(const y of [28,15]){
      c.save();c.translate(0,y);
      const coil='M-17 0C-22 -3 -11 -3 0 -4Q24 -6 16 -9';
      l(coil,'#ab4111',10.5);l(coil,'#ff8d00',8);l(coil,'#ffbc0f',5.4);
      l('M-15 -2Q-9 -5 0 -5L6 -6','#fff8aa',2.7);c.restore();
    }
    p('M-34 -5H34V2C34 14 -34 14 -34 2Z',h(-34,34,'#ea5311','#ffb107','#ff6823','#dc2a0c'),'#9d3516',2);
    o(0,-5,35,10.7,'#ae321a');o(0,-5.6,33.8,9.7,v(-15,4,'#fff779','#ffbc0f'));
    o(0,-6,27.5,7,'#d6431f');o(0,-5,26,6,v(-10,1,'#f84d1f','#ff9939'));
    l('M-28 -10Q-19 -14 3 -13','#ffffcc',2.2);
    c.restore();
    for(let i=0;i<12;i++){
      const u=i/11;
      o(-19+68*u,-21+20*u-26*sin(PI*u),2.3,2.3,blue);
    }
    star(10,-32+1.4*sin(t*5),13.4,.24);
    twinkle(-43,-23,10,'#ee42ab');twinkle(32,22,9,'#ffb30c');
    l('M-39 15L-47 18M-39 23L-44 28','#ff8a0d',3.4);
  }
  function rocket(){
    twinkle(-37,-10,8,'#ffc019');twinkle(32,24,10,'#2bbcf5');twinkle(-13,-37,6,'#be59fa');
    l('M-46 10L-26 -10M-25 39L-7 21','#35bbff',3.2);
    place(5,-4,.795,1,()=>{
      c.save();c.translate(0,24);c.scale(1,.94+.06*sin(t*19));
      p('M-10 0Q-16 7 -13 19L-9 15Q-7 26 0 35Q7 27 9 15L13 20Q16 10 10 0Z',v(0,33,'#f83224','#ff8c0b','#ffba0e'),'#e35d03');
      p('M-7 2Q-8 17 0 27Q9 14 7 1Z','#ffef62');p('M-4 2Q-4 11 0 17Q4 12 4 2Z','#fffde0');c.restore();
      const hot=v(-2,31,'#ff8253','#ff2521','#b40b3f'),ink='#961f3a';
      p('M-14 -1Q-32 10 -29 32L-14 21H14L29 32Q32 9 14 -1Z',hot,ink,2.3);
      l('M-26 21Q-25 13 -19 8','#ffc683',2.5);
      p('M-11 15L-12.5 24Q0 28 12.5 24L11 15Z',h(-12,12,'#394987','#95b9ef','#425289'),'#1d2958',2.2);
      p('M-12 17C-27 -14 -10 -46 0 -49C10 -46 27 -14 12 17Q0 21 -12 17Z',h(-19,19,'#809fe1',white,'#fffeef','#91c7fa','#6968cc'),'#263c8c',2.1);
      p('M-14 -27Q-10 -43 0 -49Q10 -43 14 -27Q0 -21 -14 -27Z',h(-13,13,'#ff4e2d','#ff8245','#fd252a','#b41340'),ink);
      l('M-9 -31Q-7 -38 -3 -41','#ffeeb6',2.8);
      p('M-15 10Q0 14 15 10L12 18Q0 22 -12 18Z',hot,ink,1.7);
      o(0,-6,12,12,'#233679');o(0,-6,10.5,10.5,v(-17,4,white,'#9abef7'));
      o(0,-6,8.6,8.6,ball(-4,-11,13,'#9dffff','#22cdff','#174acb'));
      o(-3,-9,3.6,2.2,white,-.74);
    });
  }
  function party(){
    function burst(x,y,r,a,b,phase){
      place(x,y,phase,r/32,()=>{
        const q=sin(t*3+phase*5);
        for(let j=0;j<12;j++){
          c.save();c.rotate(j*PI/6);c.scale(1,(j%2?.77:1)+q*.051);
          const col=j%2?a:b;
          l('M0 -9Q-2 -17 1 -24',col,4);
          o(2,-30,2.6,2.6,col);
          c.restore();
        }
        star(0,0,8,.09,'#ffdc35','#ff8d08');
      });
    }
    burst(-32,11,23.2,'#14cbef','#3263e2',.04);
    burst(3,-13,31.5,'#fa2761','#ff6832',.51);
    burst(33,19,20.5,'#943cf2','#dc55fa',.79);
    l('M-17 42Q-20 35 -8 34Q-1 33 -5 27Q-11 22 -16 29','#ff9832',3.9);
    l('M-45 -24Q-49 -33 -39 -29L-35 -37','#a03cec',4.1);
    twinkle(45,-19,10,'#ffb709');twinkle(-42,39,6,pink);twinkle(7,35,9,'#18c7eb');
    for(const [x,y,col] of [[-20,-33,'#00beed'],[35,-39,'#23b6f4'],[-48,-7,'#fba414'],[54,0,pink],[26,44,'#ffb309']]){
      place(x,y,.58+sin(t*3+x)*.24,1,()=>{c.fillStyle=col;c.fillRect(-2.4,-3.6,4.8,7.2)});
    }
  }
  function sky(){
    o(0,1,45,45,'#243b81');o(0,-.5,43.6,43.6,v(-43,43,white,'#72e0ff','#6880f0'));
    o(0,-1,40.8,40.8,v(-42,40,'#32208a','#5441cb','#c674f7'));
    c.save();c.beginPath();c.arc(0,-1,40.8,0,PI*2);c.clip();
    p('M6 -44C-11 -22 14 10 -7 42H-44V-44Z',v(-40,40,'#129af5','#5ae8fa','#ffe995'));
    place(-18,-3,t*.27,1,()=>{
      for(let i=0;i<10;i++){c.rotate(PI/5);l('M0 -16L0 -20','#ffe735',3.7)}
      o(0,0,13.8,13.8,'#f89004');o(0,0,12.3,12.3,ball(-6,-8,21,'#fff978','#ffdf23','#ffad09'));
      o(-5,-6,4.6,2.5,'#fffad8',-.57);
    });
    p('M-46 25Q-47 15 -35 16Q-30 6 -21 15Q-13 14 -13 21Q-7 21 -6 28H-46Z',v(11,29,white,'#e7fbff','#9bdafa'));
    p('M21 -24C-2 -15 6 15 27 11Q33 10 36 4C18 8 10 -11 21 -24Z',v(-24,11,'#ffffc5','#ffef71','#ffad0d'),'#f8bc46',1.4);
    l('M15 -18Q10 -14 10 -8','#fffde0',2.1);
    twinkle(11,-31,5);twinkle(28,-12,6);twinkle(8,21,6);twinkle(18,29,3.7,'#fff198');
    o(27,17,2.4,2.4,gold);o(37,-2,1.2,1.2,white);
    c.restore();
    l('M-32 -27Q-22 -40 -5 -42','#ffffffe0',2.3);
  }
  function button(){
    const edge='#192653';
    o(0,22,49.4,22.5,edge);
    p('M-49 10V23C-49 50 49 50 49 23V10Z',h(-48,48,'#355592','#90bff4','#4b6bc9','#313170','#31498b'),edge,2);
    o(0,11,50,23.8,edge);o(0,10,48,22.5,v(-13,32,white,'#aeceff','#739ce9'));
    o(0,10,43,19.8,'#923128');o(0,9,42,18.7,v(-10,27,'#ff9d10','#fffd70','#ffaf09'));
    o(0,8,38,17,'#68122f');
    c.save();c.translate(0,1.5*sin(t*4));
    p('M-36 6C-36 26 36 26 36 6V-12H-36Z',h(-36,36,'#bd0d3a','#ff593b','#ff1329','#b00833','#ec2541'),'#93173b',1.6);
    o(0,-11,36.6,18.3,'#b01231');o(0,-12,35,17,v(-29,5,'#ffaea1','#ff664d','#ff2b28'));
    o(0,-10,31.5,13.8,v(-24,4,'#ff7c63','#ff352a','#f4082b'));
    l('M-30 -17Q-24 -24 -10 -24','#fff9d9',3.7);
    c.save();c.translate(2,-11);c.scale(1,.72);star(0,0,15.8,.05,white,'#ffc2b5');c.restore();
    l('M-29 4L-29 9','#ff9e7e',3.1);c.restore();
    l('M-25 -32L-30 -40M-2 -36V-45M22 -32L28 -40','#ffb209',4.9);
  }
  function flag(){
    // The rows follow the same waving edge as the pennant.
    place(7,-41,.13+.025*sin(t*3),1,()=>{
      const cloth='M0 5C18 -6 28 7 47 0V35C28 42 18 29 0 40Z';
      p(cloth,white);
      c.save();c.clip(shape(cloth));c.fillStyle='#193456';
      for(let j=0;j<4;j++)for(let k=j%2;k<5;k+=2){
        const y=5+j*8.75;
        c.save();c.translate(0,y);c.beginPath();
        for(const dir of [0,1])for(let i=0;i<=6;i++){
          const u=(k+(dir?1-i/6:i/6))/5,v=1-u;
          c.lineTo(54*u*v*v+84*u*u*v+47*u*u*u,8.75*dir-33*u*v*v+6*u*u*v-5*u*u*u);
        }
        c.closePath();c.fill();c.restore();
      }
      c.restore();l(cloth,'#1b3456',2);
      l('M0 0V68','#253557',5.4);l('M-1 0V67','#d8edff',1.9);
      o(0,-2,4,4,'#bd5b15');o(0,-2,3.2,3.2,gold);
    });
    c.save();c.translate(-15,2);
    const edge='#a3490f',metal=h(-24,24,'#f17d04','#fff597','#ffca0d','#f48503','#ffcd30');
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const handle='M19 -17H33Q40 -17 38 -10Q37 5 18 8';
      l(handle,edge,8);l(handle,'#ffb807',5);l('M25 -18H34Q38 -18 37 -11','#fff287',1.9);c.restore();
    }
    p('M-5 9Q0 24 -10 26L-15 29H15L10 26Q0 24 5 9Z',metal,edge);
    p('M-25 -22H25Q22 15 0 16Q-22 15 -25 -22Z',metal,edge,2);
    p('M-24 -18Q-19 13 0 16Q17 14 22 -10Q17 4 4 7Q-13 9 -24 -18Z','#ed800065');
    l('M-19 -15Q-18 -7 -15 -4','#ffffe2',3.2);
    p('M-27 -25Q0 -28 27 -25V-20Q0 -17 -27 -20Z',metal,edge,1.7);
    star(1,-4,12,.12,'#fff9a8','#d36a05');
    p('M-19 28H19L23 41H-23Z',v(28,42,'#5364a9','#19345d'),'#1b274f');
    p('M-11 31H11V38H-11Z',metal,'#ffb614',1);
    l('M-24 42H24','#20294a',3.5);
    twinkle(-18,-22,8);c.restore();
    twinkle(-41,-36,8,'#ffb511');twinkle(33,21,11,'#fea806');
  }
  function shield(){
    const rim='M0 -44Q15 -34 36 -32C37 9 33 26 0 44C-33 26 -37 9 -36 -32Q-15 -34 0 -44Z';
    p(rim,v(-42,43,'#fbffff','#96eeff','#147fbf','#b2faff'),'#143999',2.7);
    p('M-34 -30Q-17 -32 0 -42L0 39Q-34 25 -34 -30Z','#e9ffff86');
    c.save();c.scale(.845,.852);
    p(rim,v(-43,43,'#58fff3','#00bfdf','#0077d9','#3a41c7'),'#1464b2',2.3);
    p('M0 -43Q15 -33 35 -31C36 9 32 26 0 43Z',v(-42,40,'#21e4e9','#0376dc','#133cb3'));
    l('M-31 -27Q-16 -29 -3 -37M-31 -22Q-30 -7 -28 -2','#c8ffff',2.7);
    l('M5 34Q23 24 27 9','#76f6ff',2.1);
    c.restore();
    star(0,-1,23,0,'#1257ad','#0b42a1');
    star(0,-4,22.6);
    twinkle(-28,-31,9);twinkle(41,-3,11,'#ffae08');twinkle(-44,13,8,'#15bdec');twinkle(-7,-12,4);
  }
  switch(key){
    case 'wand':wand();break;
    case 'shield':shield();break;
    case 'jump':jump();break;
    case 'speed':rocket();break;
    case 'party':party();break;
    case 'swapSky':sky();break;
    case 'button':button();break;
    case 'flag':flag();break;
  }
  c.restore();
}
window.inventArt=inventArt;
})();
