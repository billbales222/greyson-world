(() => {
  'use strict';
  // Local ground at (0, 0). Cache constant paths, keep the moving parts articulated.
  const paths=new Map();
  function alpineProp(c,name,t=0,variant=0){
    const v=Math.abs(Math.trunc(variant))%4, white='#fff',ink='#37253e',sin=Math.sin;
    c.save();c.lineCap='round';c.lineJoin='round';
    function p(d,fill,edge,w=1.45){
      let q=paths.get(d);
      if(!q){q=new Path2D(d);paths.set(d,q)}
      if(fill){c.fillStyle=fill;c.fill(q)}
      if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(q)}
    }
    const l=(d,col,w)=>p(d,null,col,w);
    function o(x,y,w,h,col,a=0){
      c.beginPath();c.ellipse(x,y,w,h,a,0,2*Math.PI);c.fillStyle=col;c.fill();
    }
    function grad(g,colors){
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
    }
    const fade=(a,b,...cols)=>grad(c.createLinearGradient(0,a,0,b),cols);
    const glow=(a,b,r,...cols)=>grad(c.createRadialGradient(a,b,0,a,b,r),cols);
    function pair(fn){for(const k of [-1,1]){c.save();c.scale(k,1);fn(k);c.restore()}}
    function star(x,y,r){
      c.save();c.translate(x,y);c.scale(r,r);
      p('M0 -1Q.09 -.07 .8 0Q.08 .06 0 1Q-.08 .06 -.8 0Q-.09 -.07 0 -1Z',white);
      c.restore();
    }
    function ice(){
      if(v%2)c.scale(-1,1);
      function shard(x,scale,h,skew){
        c.save();c.transform(scale,0,skew,h,x,-2);
        p('M-18 -5L-13 -73L5 -97L18 -72L21 -20L14 -3L-9 0Z',fade(-96,0,'#c8feff','#5be7fc','#3099ec','#6177d8'),'#3d98d5',1.5);
        p('M-13 -73L5 -97L-3 -64L-8 -21L-18 -5Z',fade(-90,-11,white,'#9ffcff','#399eed'));
        p('M5 -97L18 -72L-3 -64Z','#b8ffff');
        p('M-3 -64L18 -72L8 -31L-9 0Z',fade(-72,0,'#64ecff','#0eafe7','#4f78dd'));
        p('M18 -72L21 -20L14 -3L8 -31Z','#4e77db');
        p('M18 -72L19 -46L8 -31Z','#8ec3ff');
        p('M-18 -5L-2 -43L18 -72L-2 -28Z','#efffff66');
        p('M-13 -73L5 -97L18 -72L10 -76L8 -72L4 -75L-2 -69L-5 -71L-12 -63Z',white);
        l('M-3 -64L-5 -52M-12 -58L-15 -31M4 -64L15 -68','#dcffff',1.6);
        c.restore();
      }
      shard(14,.77,v===1?.9:.72,-.22);
      shard(-17,v>=2?.9:.7,v===2?.79:.56,.22);
      shard(-4,1,1,v===3?.11:.02);
      shard(20,.68,.34,-.29);
      p('M-44 -5L-28 -19L-17 -9L-6 -15L12 -6L29 -11L44 -4L19 -1L-22 -1Z',fade(-19,0,white,'#80cdff'));
      p('M-44 -5L-28 -19L-17 -9L-26 -12L-29 -9L-32 -10ZM-18 -8L-6 -15L5 -9L-6 -10Z',white);
      star(-10,-72,5.2+1.5*sin(4*t+v));star(20,-36,3.6+1.8*sin(5*t+v));
    }
    function pine(){
      const dark=['#145489','#176589','#184f79','#21578f'][v];
      const tips=fade(-29,0,'#32bbb1','#1f9a9f',dark),snow=fade(-31,0,white,'#daf8ff','#83bdfd');
      p('M-4 -1L-3 -69H4L5 -1Z','#754f57','#47394d');l('M-2 -16L-2 -3','#bf7952',2.2);
      o(0,-2,12,1.8,'#e9fdff');
      const n=v%2?4:3;
      for(let j=0;j<n;j++){
        const q=j/(n-1);
        c.save();c.translate((v-1.5)*q*1.5,-9-q*54);c.scale((v<2?1.08:.91)*(1-q*.48),j===n-1?.99:n===4?.98:1.18);
        p('M0 -35Q13 -23 31 -11Q44 -4 33 -4L29 -4Q35 2 22 -2L14 -4Q19 1 7 -2L-1 -4Q-10 2 -15 -1L-14 -5Q-35 2 -29 -5Q-47 -4 -29 -12Q-11 -24 0 -35Z',tips,dark,1.6);
        p('M-34 -11Q-17 -21 -5 -34Q0 -38 5 -34Q16 -21 32 -12Q40 -7 30 -7L24 -8Q24 -4 16 -7L8 -9Q5 -5 -2 -8Q-10 -4 -13 -8Q-26 -5 -23 -9Q-42 -5 -34 -11Z',snow,'#79baf2',1.15);
        p('M-34 -11Q-17 -21 -5 -34Q0 -38 5 -34L16 -23Q4 -29 5 -24L10 -19Q-4 -24 -16 -15L-12 -20Z',white);
        c.restore();
      }
    }
    function tent(){
      const hem='#76322d', line='#463447';
      if(v%2)c.scale(-1,1);
      l('M-14 -61V-97',line,3);
      c.save();c.translate(-13,-96);c.rotate(sin(t*6)*.06);
      p('M0 0C13 6 19 -5 33 2L24 8L32 14C19 9 13 21 0 14Z','#ef3c43','#af2d39');
      p('M0 0C13 6 19 -5 33 2L25 5Q12 9 0 4Z','#ff8b54');c.restore();
      pair(()=>{
        l('M74 -5L43 -52',line,2.4);l('M73 -5L42 -52','#fff6b2',1.1);
        l('M72 -2L76 -10',line,3.8);l('M75 -10H78','#ff5e24',2.8);
      });
      p('M-61 -11Q-55 -74 -6 -76Q46 -78 62 -14L52 -7L-20 -2Z',glow(-23,-66,73,'#fff576','#ffd426','#ff9e14','#f26a14'),hem,2.3);
      p('M-61 -11Q-54 -66 -17 -74Q-38 -61 -30 -5Z',fade(-64,0,'#ffb228','#ff7815','#de4321'));
      p('M-25 -67Q20 -94 56 -32Q21 -78 -25 -67Z','#fff396');
      p('M-28 -5Q-24 -60 10 -60Q44 -60 51 -10Z','#ff8612','#bf401f',2);
      p('M-20 -6Q-17 -53 10 -53Q39 -53 45 -10Z',fade(-53,-9,'#251c3d','#503151','#8f483f'),'#ffe760',3);
      p('M10 -52Q25 -23 43 -29L45 -10L37 -10L34 -23Q21 -30 10 -52Z','#ffbc26','#d55016',1);
      p('M10 -52Q1 -27 -15 -23L-18 -8L-23 -8L-19 -29Q0 -33 10 -52Z','#ffbb14','#d55016',1);
      l('M-61 -11Q-56 -66 -17 -74Q-36 -58 -30 -5M-16 -74Q28 -84 52 -7',line,3);
      l('M-62 -13Q-57 -65 -18 -75M-16 -75Q25 -85 47 -26','#ffa96a',1.25);
      p('M-61 -13L-30 -9L62 -16L57 -7L-30 -1L-61 -6Z',line);
      l('M-57 -11L-30 -7L55 -13','#89717b',1.5);
      p('M-33 -66Q-16 -81 8 -74Q29 -70 35 -61L20 -64Q13 -59 5 -66L-9 -66L-14 -69Z',white,'#e0f6fb');
    }
    function yak(){
      const fur=fade(-54,0,'#ad5c39','#87482e','#603046','#45243a');
      // Little split hooves, winter coat, scarf, bell.
      pair(()=>{
        p('M9 -20L10 -4Q15 1 25 -3L24 -22Z',ink,ink,2);
        l('M13 -6L17 -6','#975460',2);
      });
      p('M-25 -42L-31 -25L-27 -26L-32 -10L-24 -14L-25 -8L-15 -12L-9 -8L-3 -12L4 -8L14 -11L22 -9L20 -15L31 -11L27 -21L32 -19L27 -43Z',fur,ink,1.9);
      c.save();c.translate(23,-33);c.rotate(.2*sin(5*t));
      p('M0 0Q11 3 23 -8L21 1L27 4Q14 13 0 8Z','#f3373c','#9f1e34');
      l('M14 -1L17 7','#ffbc39',2);c.restore();
      p('M-26 -41Q0 -36 26 -41Q35 -32 25 -27Q0 -18 -25 -27Q-33 -30 -26 -41Z',fade(-38,-23,'#bb152e','#ff3336','#eb1e3c'),'#8f1730',2);
      l('M-23 -30Q-12 -26 -5 -27','#ff8952',2);
      c.save();c.translate(0,-27);c.rotate(sin(t*6)*.14);
      o(0,11,3,3,ink);
      p('M-8 10Q-5 8 -5 3Q-4 -3 0 -3Q5 -3 5 4Q5 8 8 10Z',glow(-2,2,9,'#fffad0','#ffc40d','#f38911'),ink,1.2);
      l('M-7 10H7','#ffe56d',2.5);c.restore();
      c.save();c.translate(0,-59+sin(t*3)*.9);c.rotate(.051*sin(2.7*t));
      pair(()=>{
        p('M20 -18Q42 -15 44 -35Q45 -40 48 -37Q59 -12 30 -3Z',fade(-37,-2,'#fffbd7','#fbe7b5','#da9047'),ink,2);
        l('M45 -29Q45 -21 37 -17',white,2.3);
        p('M21 -6Q38 -9 46 3Q40 19 23 8Z',fur,ink,2);
        p('M31 -2Q41 -1 41 5Q34 9 31 4Z','#ee8987');
      });
      p('M-30 -8Q-28 -29 0 -28Q26 -29 30 -7L37 6L32 6L37 15L30 14Q25 23 11 23L0 25L-17 22L-30 18L-28 14L-36 16L-32 9L-36 8Z',glow(-6,-21,49,'#e78e43','#ac5936','#7f3d32','#5b3141'),ink,2);
      pair((k)=>{
        if(k===1&&(t+v*.35)%2.3<.54){
          l('M8 3Q13 -5 20 2',ink,3);
        }else{
          o(14,1,5.5,7.5,'#ffefd9');o(13.5,1.5,5,7,ink);o(13.5-k*1.5,-1.5,1.9,2.1,white);
          o(13+k*2,4.1,.95,1,white);
        }
        o(22,10,5.7,2.7,'#ff8682',-.14);
      });
      p('M-30 -11Q-29 -29 -16 -29L-19 -34L-7 -31L-5 -38L4 -33Q18 -34 17 -27Q28 -28 31 -8L25 -12L25 -7Q13 -8 12 -14Q7 -6 3 -4L3 -12Q-4 -4 -10 -6L-8 -13Q-18 -8 -23 -8L-21 -15Z',fade(-35,-5,'#ffd27c','#c87537','#9b4631'),'#793330',1.5);
      p('M-21 -18Q-15 -30 -4 -27L-4 -31L5 -27Q13 -28 14 -23Q5 -24 3 -20L3 -23Q-11 -26 -21 -18Z','#ffbf66');
      o(0,16,18,11,fade(6,27,'#fff3c7','#ffcd91','#dc855e'));o(-7,12,2.8,2.1,'#783f3a',.31);o(7,12,2.8,2.1,'#783f3a',-.31);
      p('M-8 17Q0 19 8 17Q6 25 0 25Q-7 25 -8 17Z',ink);
      p('M-5 22Q0 19 5 22Q1 26 -5 22Z','#ff7188');c.restore();
    }
    if(name==='ice')ice();
    if(name==='pine')pine();
    if(name==='tent')tent();
    if(name==='yak')yak();
    c.restore();
  }
  window.alpineProp=alpineProp;
})();
