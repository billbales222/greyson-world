(() => {
  'use strict';
  // All distances are in the ride's own coordinates. The caller supplies the slope.
  const paths = new Map();
  const velvet = '#321e2b', ivory = '#fff6dd', amber = '#ffc031';
  const sin = Math.sin, tau = 2 * Math.PI;
  function mix(color, amount) {
    const short = color.slice(1);
    const n = parseInt(short.length === 3 ? short.replace(/./g, x => x + x) : short, 16);
    return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(x =>
      Math.round(x * (1 - Math.abs(amount)) + 255 * Math.max(amount, 0))).join(',') + ')';
  }
  function brush(c) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    const path = (d, fill, edge, width = 1.5) => {
      let p = paths.get(d);
      if (!p) paths.set(d, p = new Path2D(d));
      if (fill) { c.fillStyle = fill; c.fill(p); }
      if (edge) { c.lineWidth = width; c.strokeStyle = edge; c.stroke(p); }
    };
    const oval = (x,y,rx,ry,col,angle = 0) => {
      c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,tau); c.fillStyle = col; c.fill();
    };
    const fade = (start,end,...colors) => {
      const g = c.createLinearGradient(0,start,0,end);
      colors.forEach((color,i) => g.addColorStop(i / (colors.length-1),color));
      return g;
    };
    return {c, path, oval, fade};
  }
  function expression(b, t, bunny) {
    const {c, oval:o, path:p, fade:f} = b;
    const blink = (t + (bunny ? 2.2 : 0)) % 3.82;
    for (const x of [-6,26]) {
      if (blink > 3.69) {
        c.save(); c.translate(x,0); p('M-4 1Q0 -4 4 1',null,velvet,2.6); c.restore();
      } else {
        const w = x > 0 ? 4.4 : 5;
        o(x,-1,w,7.5,'#2c1621',-.23); o(x+.4,-1,w-.8,6.8,f(-7,6,'#484057','#130f1e','#713827'),-.23);
        o(x+.55,-4,1.95,2.15,'#fff'); o(x-1,2,.8,.8,'#deb29b');
      }
    }
    p('M1 11Q11 16 24 10C23 33 4 36 1 11Z',f(11,27,'#380e18','#881828'),'#651821',1);
    p('M5 21C9 18 16 19 19 23Q12 33 5 21Z',f(20,27,'#f34c5f','#ff9193'));
    p('M13 6L13 10Q7 15 1 10M13 10Q19 14 24 9',null,bunny?'#b67867':'#ca7742',1.3);
    p('M7 4C7 .5 18 -1 19.5 3Q19 6 14 8Q10 8 7 4Z',bunny?'#c76163':f(0,7,'#814136',velvet));
    o(12,2.4,2.3,.9,'#ffffffba',-.1);
  }
  function foxHead(b, t, helmet) {
    const {c,oval:o,path:p,fade:f}=b;
    const fur = f(-36,32,'#ffb523','#ff8919','#f4690e','#bc3713');
    const cream = f(0,34,ivory,'#ffe0a8','#eba86f');
    const edge = '#c85510';
    // Far ear, then the close one.
    c.save(); c.translate(19,-22); c.rotate(.055*sin(3.7*t));
    p('M-11 0Q2 -22 11 -23Q17 -16 15 13Z',fur,edge);
    p('M0 -6L9 -17Q13 -12 11 0Z','#87351a'); p('M1 -4L8 -13L10 0Z','#ffb684'); c.restore();
    c.save(); c.translate(-23,-20); c.rotate(-.05*sin(t*4.1));
    p('M-14 10Q-22 -13 -19 -25Q-9 -29 15 -8Z',fur,edge);
    p('M-12 4Q-18 -12 -15 -21Q-5 -19 8 -10Z','#953816');
    p('M-9 1Q-14 -10 -13 -16Q-3 -15 4 -7Z',f(-16,0,'#ffab7c','#ffe0af'));
    c.restore();
    p('M-37 -3Q-34 -30 -7 -33C13 -36 31 -28 37 -7Q39 -2 46 -2L42 5L46 6Q43 17 36 20Q28 35 5 36Q-24 36 -38 20L-44 19L-39 15Q-47 12 -48 5L-41 7L-45 0Z',fur,edge);
    if (!helmet) {
      p('M-19 -26Q-22 -30 -31 -31Q-28 -35 -15 -35L-23 -41Q-8 -41 -1 -35Q-6 -39 -5 -44Q5 -41 11 -31Z',f(-43,-27,'#ffbd34','#ff9b1c'));
      p('M-23 -17Q-18 -24 -11 -24M9 -27Q17 -28 20 -25',null,'#ffdc77',2.6);
    }
    p('M-44 9C-29 13 -23 -1 -10 5Q-3 8 4 4Q14 -3 23 4Q27 7 34 3L44 1C42 23 27 35 6 35Q-19 35 -35 20L-31 18Q-39 16 -44 9Z',cream);
    p('M-15 -12Q-12 -16 -7 -15M19 -15Q22 -18 25 -16',null,'#a53911',2.25);
    o(-15,12,6,2.8,'#ffab78'); o(33,9,4,2.6,'#ffa176');
    expression(b,t,false);
    if (helmet) {
      const dark = mix(helmet,-.5);
      p('M-37 -13Q-15 -33 18 -26Q35 -26 43 -15Q22 -25 -17 -11Q-27 -8 -26 11Q-25 23 -36 22Q-47 20 -45 -5Z','#102746');
      p('M-37 -15Q-18 -41 12 -35Q36 -32 43 -17C36 -24 -8 -21 -25 -9Q-32 -3 -30 11Q-30 21 -37 21Q-50 20 -46 -11L-42 -19Z',f(-34,21,mix(helmet,.5),helmet,dark),dark);
      p('M-12 -34Q-6 -36 -2 -36Q10 -33 14 -21L4 -20Q-1 -30 -12 -34Z','#fff');
      p('M3 -36L8 -35Q18 -31 23 -22L18 -21Q13 -31 3 -36Z','#fff');
      p('M-37 -14Q-18 -35 11 -34M-34 -2Q-27 -22 25 -22',null,'#ffffff8c',2);
      o(-39,8,4,5,'#243b69');o(-39,7,3.35,4,'#bcd9f5');o(-40,6,1.4,1.6,'white');
    }
  }
  function bunnyHead(b,t) {
    const {c,oval:o,path:p,fade:f}=b;
    for (let i=0; i<2; i++) {
      c.save(); c.translate(i?9:-13,-20); c.scale(1,.84); c.rotate((i?-.18:-.68)+.07*sin(t*4+i));
      o(0,-16,10,26,'#efbeac'); o(0,-16,9.2,25.3,'#fffaf0');o(0,-18,5.4,19,f(-37,0,'#ff938b','#ffc8bd'));
      c.restore();
    }
    o(0,2,40,35,'#deae99'); o(0,1.5,39,34.8,f(-30,35,'white','#fffaf0','#f0c9ab'));
    o(-18,10,8,5,'#ffb6a9');o(32,8,5,4,'#ffb6a9'); expression(b,t,true);
  }
  function passenger(b,t,car,bunny,color,miner) {
    const {c,oval:o,path:p,fade:f} = b;
    const coat=bunny?'#ffe8cf':'#ef6c10', paw=bunny?'#fffaf0':'#773521';
    if (!bunny) {
      c.save(); c.translate(-30,-54); c.rotate(.08*sin(4*t));
      p('M5 11Q-39 7 -31 -22Q-32 -27 -40 -28Q-4 -39 5 11Z',f(-25,10,'#ffa126','#e95c0e','#aa3710'),'#cb5415');
      p('M-40 -28Q-23 -35 -12 -21L-20 -23L-17 -17L-25 -21L-26 -14L-31 -18Q-31 -25 -40 -28Z',ivory);c.restore();
    }
    o(-8,-60,24,27,coat);o(-4,-59,12,21,ivory);
    function wave(x,y,a) {
      c.save(); c.translate(x,y); c.rotate(a);
      p('M-14 20L-5 -4Q0 -10 8 -3C15 10 8 29 -3 34Z',f(0,29,coat,bunny?'#ffccab':'#ab380b'));
      o(2,-2,11,12,paw); o(3,1,4.8,4.3,bunny?'#ffb0aa':'#ffc793');
      for(const i of [-1,0,1])o(2+i*5,-6+2*i*i,1.9,2.3,bunny?'#ffb0aa':'#ffc793');
      c.restore();
    }
    if(!car) wave(39,-77+sin(t*4),.37+.08*sin(t*4));
    c.save();c.translate(-6,(bunny?-94:(car?-94:-92))+1.2*sin(t*3.2));c.rotate(.035*sin(t*3.2)+ (car?-.03:-.11));
    c.scale(bunny?.79:.91,bunny?.79:.91);
    if(bunny) bunnyHead(b,t); else foxHead(b,t,miner?'#ffb620':car?color:null);
    if(miner){
      p('M-31 -18Q7 -27 46 -17',null,'#a44d13',7);
      p('M-31 -19Q7 -28 46 -18',null,'#ffd43e',4);
      o(11,-29,12,12,'#283450');o(11,-29,9,9,'#c6d5f1');o(11,-29,7,7,'#fff9ac');o(9,-31,4,4,'#fff');
    }
    c.restore();
    if (!car) wave(-40,-78+2*sin(t*4),-.54+.09*sin(t*4));
    else {
      p('M25 -48L19 -68M12 -64L29 -73',null,'#232238',7);
      p('M14 -65L28 -73',null,'#6a7284',2);
      p('M-20 -56Q-7 -54 11 -65',null,'#d55312',15);
      p('M-17 -59Q-6 -57 10 -67',null,'#ff9226',9);
      o(29,-73,6,6,ivory); o(12,-66,9,8,f(-73,-58,ivory,'#ffcc8c'),-.4);
      p('M11 -62L9 -66M15 -64L13 -68',null,'#edac70',1.2);
    }
  }
  function tire(b,x,motion,car) {
    const {c,oval:o,path:p,fade:f}=b;
    const r=car?23:10;
    c.save();c.translate(x,-r); c.scale(r/23,r/23);
    o(0,0,22.5,22.5,f(-23,23,'#54566b','#252634','#15111e'));
    c.save();c.rotate((motion/r)%tau);
    if(car){
      for(let i=0;i<14;i++) {
        p('M-3 -20L-2 -22L3 -22',null,'#282737',2.8);
        c.rotate(tau/14);
      }
    }
    c.restore();
    o(0,0,16,16,'#17141f');o(0,0,13.5,13.5,f(-14,14,'#fff9ac',amber,'#dc6810'));
    o(0,0,10,10,f(-10,10,'#c45912',amber));o(0,0,5,5,'#ffdc61');
    o(-1,-1,3.4,3.4,f(-5,2,'#fff','#bbc5d6'));
    c.rotate((motion/r)%tau);
    for(let i=0;i<5;i++) {o(0,-7.5,1.6,1.7,'#8c3a0c');c.rotate(tau/5);}
    c.restore();
  }
  function ride(c,type,color,t,motion,bunny) {
    c.save();
    const b = brush(c), {oval:o,path:p,fade:f}=b, car = type==='car';
    const deep = mix(color,-.54), bright = mix(color,.48);
    const paint = f(-60,-12,bright,color,color,mix(color,-.29));
    const gold = f(-45,-22,'#fff390','#ffbd26','#ec7513');
    if(car) {
      p('M-63 -40L-56 -81Q-54 -87 -44 -87L-24 -87',null,'#384368',9);
      p('M-63 -41L-56 -82Q-55 -88 -44 -88L-24 -88',null,'#c2cfdb',5);
      p('M-64 -43L-57 -83Q-56 -89 -47 -89',null,'#fff',1.6);
    }
    p('M-53 -61Q-52 -71 -45 -71L-31 -71L-16 -52H57V-19H-57Z',deep);
    passenger(b,t,car,bunny,color,type==='mine');
    if(type==='mine'){
      tire(b,-37,motion,false);tire(b,37,motion,false);
      p('M-66 -58H66L52 -15H-52Z',paint,deep,3);
      const steel=f(-62,-50,'#fff','#ccd9f1','#8591b7');
      p('M-68 -62H68V-51H-68ZM-54 -21H54V-13H-54Z',steel,'#3c3853',2.4);
      for(const x of [-1,1]){
        p('M'+(x*52)+' -49L'+(x*44)+' -23',null,deep,5);
        for(const y of [-44,-29])o(x*(y===-44?51:46),y,2.6,2.6,'#e9f7ff');
      }
      p('M-18 -39L-11 -48H11L18 -39L0 -23Z',gold,'#fff6a2',2);
      p('M-17 -39H17M-6 -39L0 -48L6 -39L0 -24Z',null,'#fffaab',1.4);
    }else if(car){
      p('M-69 -36Q-68 -56 -45 -56L-17 -54L-7 -49L24 -53Q62 -68 70 -37L69 -19L-63 -15Z',paint,deep,2);
      p('M-65 -42Q-49 -61 -22 -51M27 -53Q55 -62 65 -44',null,'#ffffffaa',2.5);
      p('M-21 -27H20L18 -18H-19Z',deep);
      p('M-16 -24H16',null,'#b9d4e5',4);
      p('M-2 -46H13L3 -37H10L-9 -28L-1 -37H-11Z','#fff7bf');
      p('M39 -55Q56 -52 61 -36L67 -37Q59 -54 49 -56Z','white');
      p('M56 -28H71Q77 -28 72 -20H55M-59 -26H-70Q-76 -26 -72 -18H-59',f(-28,-18,'#fff','#75869b'),'#3e4b6e',1.5);
      o(65,-43,6.8,8.5,'#e87808');o(65,-44,5.5,7,'#ffde33');o(66,-45,4,5,'#fff7b4');o(67,-47,2,2,'white');
      p('M-68 -41H-61',null,'#ed2a28',7);p('M-68 -42H-62',null,'#ffa388',2.5);
      tire(b,-43,motion,true); tire(b,43,motion,true);
    } else {
      tire(b,-43,motion,false); tire(b,43,motion,false);
      p('M-47 -45Q-49 -61 -37 -62L26 -65Q45 -66 45 -48',null,'#9a4713',10);
      p('M-47 -45Q-49 -61 -37 -62L26 -65Q45 -66 45 -48',null,amber,7);
      p('M-47 -54Q-46 -62 -37 -63L26 -66Q40 -67 43 -57',null,'#ffeb93',2.5);
      p('M-67 -57Q-68 -64 -58 -64Q-45 -64 -37 -53L20 -53Q65 -70 69 -34L68 -21Q68 -13 56 -13H-57Q-68 -13 -68 -26Z',paint,deep,2);
      p('M-63 -60Q-54 -65 -39 -51L21 -51Q54 -65 64 -44',null,'#ffffff9c',2.8);
      p('M-65 -22H66',null,'#a53f13',7);
      p('M-65 -23H66',null,amber,5);p('M-63 -24H64',null,'#fff3a8',1.7);
      p('M7 -51L12 -41L23 -40L15 -33L17 -23L7 -28L-3 -23L-1 -33L-9 -40L2 -41Z',gold,'#ffed84',1.5);
      o(64,-26,8,8,'#ad5015');o(64,-27,7,7,gold);o(62,-30,2.8,2.2,'#fffaaf');
      p('M-56 -39L-41 -39',null,amber,6);
    }
    c.restore();
  }
  window.drawFox=(ctx,clock=0)=>{ctx.save();ctx.translate(0,4);foxHead(brush(ctx),clock,null);ctx.restore();};
  window.drawRide=(ctx,type,color,clock=0,motion=0)=>ride(ctx,type,color,clock,motion,false);
  window.drawBuddy=(ctx,color,clock=0,motion=0)=>ride(ctx,'coaster',color,clock,motion,true);
})();
