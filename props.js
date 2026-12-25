(() => {
  'use strict';
  // Local coordinates put the center of the object's footprint at (0, 0).
  // Paths have fixed coordinates. Animated poses are transforms of those paths.
  const paths=new Map(), pi=Math.PI, TAU=2*pi;
  const purple=['#f8c1ff','#c971fa','#9243df','#6621ac','#42146e','#46206a'];
  const teal=['#bdfff1','#4ee8d7','#11abb5','#076397','#103b73','#174065'];
  const timber='#73351e', bright='#ffcf67', white='#fff', plum='#30173b';
  function rideProp(c,name,t=0,variant=0){
    c.save();c.lineJoin=c.lineCap='round';
    function path(d,fill,edge,width=1.65){
      let p=paths.get(d);
      if(!p){p=new Path2D(d);paths.set(d,p)}
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
    }
    const line=(d,s,w)=>path(d,null,s,w);
    function oval(x,y,w,h,fill,a=0){
      c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fillStyle=fill;c.fill();
    }
    function stops(g,cols){cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g}
    function grad(a,b,...cols){return stops(c.createLinearGradient(0,a,0,b),cols)}
    function cross(a,b,...cols){return stops(c.createLinearGradient(a,0,b,0),cols)}
    function ball(x,y,r,...cols){return stops(c.createRadialGradient(x,y,0,x,y,r),cols)}
    function mirror(fn){for(let k of [-1,1]){c.save();c.scale(k,1);fn(k);c.restore()}}
    function glint(x,y,r,color=white){
      c.save();c.translate(x,y);c.scale(r,r);
      path('M0 -1Q.11 -.13 .83 0Q.12 .13 0 1Q-.12 .13 -.83 0Q-.1 -.13 0 -1Z',color);
      c.restore();
    }
    function bolt(x,y,r=2.25){
      oval(x,y+.6,r+.4,r+.3,'#603026'); oval(x,y,r,r,'#3f414b');
      oval(x,y-.2,r*.86,r*.85,grad(y-r,y+r,'#ffeeb7','#e59342','#ae4f24'));
      oval(x-r*.29,y-r*.5,r*.32,r*.21,'#fffad2');
    }
    function coin(x,y,a=0,s=1){
      c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
      oval(0,1,6,3.8,'#a95002');oval(0,.35,5.7,3.35,cross(-6,6,'#ffae00','#fff37f','#ff8d00'));
      oval(0,-1.2,6,2.95,'#fff18b');oval(0,-1.2,4.5,2.1,'#ffb30a');oval(-1.3,-1.4,2.9,1.4,'#ffdc26');c.restore();
    }
    function aMeanie(){
      const colors=variant===1?teal:purple, [a,b,d,e,f,edge]=colors;
      const bob=Math.sin(t*6.8+variant*1.7),bounce=(bob+1)*2.35;
      mirror(()=>{
        oval(21,-8,13,7,edge,-.22);oval(21,-8.8,12,6,grad(-14,-3,b,e),-.22);
        line('M27 -11Q30 -11 31 -9',a,1.5);
      });
      c.save(); c.translate(0,-bounce);c.rotate(.026*bob);
      // Horns with orange ridges.
      mirror(()=>{
        path('M17 -72Q29 -76 32 -88Q33 -93 36 -89Q44 -73 33 -62Z',grad(-91,-64,'#ffe46b','#ffab18','#ed4212'),'#9e4316');
        line('M28 -77Q32 -73 39 -74M33 -82Q36 -80 38 -81','#e27615',1.4);
        line('M33 -86L32 -82','#fff7b2',2.2);
      });
      path('M-33 -66Q-34 -73 -29 -75L-26 -72Q-18 -79 -8 -78L-13 -84Q-4 -85 1 -82L0 -89Q11 -89 16 -80L23 -82Q24 -78 21 -74Q31 -73 36 -64L40 -66Q43 -58 40 -54Q47 -51 47 -43L43 -45Q44 -39 47 -37Q46 -33 41 -32Q42 -26 45 -23Q40 -20 35 -22Q31 -12 18 -10L18 -7Q8 -6 2 -9L-1 -5L-6 -9Q-11 -6 -19 -7L-17 -11Q-29 -11 -34 -20L-40 -18Q-42 -22 -40 -27Q-46 -31 -47 -38L-42 -36Q-46 -44 -46 -49L-41 -47Q-43 -55 -40 -62L-36 -60Z',ball(-9,-75,75,a,b,d,e,f),edge,2);
      path('M-39 -51Q-37 -68 -25 -69L-27 -66Q-17 -75 -6 -74L-9 -78Q-3 -78 4 -74L4 -82Q8 -80 11 -73Q9 -67 1 -65L4 -70Q-11 -61 -20 -62L-17 -65Q-31 -62 -39 -51',a+'a0');
      mirror(()=>{
        path('M26 -24Q33 -24 36 -30L35 -24L39 -25Q36 -17 22 -16L25 -19Q21 -17 15 -18Z',b+'85');
        oval(17,-45,15.4,16.2,f,.21);
        oval(17,-46,14,14.5,grad(-61,-32,'#ecc8ef',white,'#e6ddff'),.21);
      });
      for(const k of [-1,1]){
        const x=k*14.7+Math.sin(t*2.5)*1.4;
        if((t+variant*.53)%3.23>3.08){
          oval(k*17,-46,14.4,15.1,d);
          c.save();c.translate(k*17,-46);line('M-9 2Q0 -4 9 2',plum,3.2);c.restore();
        }else{
          oval(x,-44,7.35,9.6,plum);oval(x+.12,-43.7,6.1,8.2,grad(-52,-35,'#21133b','#170f2e','#803f84'));
          oval(x-2.3,-48,2.7,3.15,white);oval(x+2,-41.8,1.3,1.5,white);
        }
        oval(k*30,-32,5.5,2.6,'#ff95ac',k*-.27);
      }
      mirror(()=>{
        path('M4 -55Q4 -60 12 -61L28 -67Q34 -68 35 -64Q35 -59 26 -56Q4 -45 4 -55Z',grad(-66,-51,'#5d2b68','#22112e'),plum,1.1);
        line('M10 -57L26 -63','#c181b5',1.4);
      });
      path('M-14 -23Q-11 -31 1 -31Q11 -31 14 -24Q16 -20 11 -21Q-1 -25 -11 -20Q-16 -19 -14 -23Z',plum);
      path('M-11 -26Q-8 -29 -5 -29L-7 -23Q-9 -21 -11 -26M5 -29Q8 -29 11 -26Q9 -21 7 -23Z','#fff8db');
      oval(0,-16,6,1.5,b+'ad');c.restore();
    }
    function crate(){
      path('M-42 -78L-30 -88H31L42 -79V-6L36 -2H-36L-42 -6Z',grad(-88,-5,'#ffce74','#dc8038','#be5a22'),timber,2.3);
      path('M-40 -79L-29 -87H30L40 -79Z','#ffde81');
      for(const x of [-21,0,21]){c.save();c.translate(x,0);line('M0 -80V-2','#91431d',2);line('M2 -76V-5','#ffe8a4a0',1.4);c.restore()}
      for(const d of ['M-34 -72L34 -8','M34 -72L-34 -8']){
        line(d,'#9b4823',14);line(d,'#f79e42',11);c.save();c.translate(-1,-2);line(d,'#ffca69',5);c.restore();
      }
      path('M-39 -78H39V-5H-39ZM-30 -68V-15H30V-68Z',grad(-78,-4,'#ffcf6c','#fa9d35','#d46b19'),timber,1.9);
      line('M-37 -76H37M-37 -72V-9M-31 -13H30','#ffea9a',2);
      mirror(()=>{for(const y of [-72,-10])bolt(34.5,y,2.7)});
      path('M0 -66L8 -51L25 -48L13 -36L16 -19L0 -27L-16 -19L-13 -36L-25 -48L-8 -51Z',grad(-66,-19,'#fff9ac','#ffed29','#ffb100'),'#a6500a',4);
      line('M-17 -47L-6 -49L0 -60L5 -50','#fffedf',2.5);
      glint(22,-50,8);
    }
    function gem(){
      const pulse=.99+.02*Math.sin(t*3);
      c.save();c.translate(0,-4);c.scale(pulse,pulse);
      path('M-46 -58L-25 -82H25L46 -58L0 -4Z',grad(-81,0,'#8ffff5','#00e7e9','#0478db'),'#075197',4);
      path('M-45 -58L-24 -81L-15 -58Z','#bbfff9');
      path('M-24 -81H22L0 -76Z','#fff');
      path('M-15 -58L0 -76L16 -58Z','#78ffea');
      path('M16 -58L24 -80L44 -58Z','#03a9f4');
      path('M-44 -58L0 -6L-15 -58Z','#05a3fb');
      path('M0 -6L16 -58L44 -58Z','#1469c9');
      line('M-45 -58H45M-15 -58L0 -6L16 -58M-24 -80L-15 -58L0 -76L16 -58L24 -80','#d6fffc',1.8);
      glint(-18,-61,15);glint(30,-41,7);c.restore();
    }
    function balloons(){
      const group=[[-29,-50,-.35,'#ed3658','#ffc2a2','#bc1a53'],[28,-53,.39,'#326de5','#6feaff','#483cbe'],[0,-74,0,'#ffb916','#fffba1','#ea6414'],[-5,-44,-.16,'#1bc7a4','#b4ff99','#087fa1']];
      for(const [x,y] of group){
        c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(x*.49+Math.sin(t*2)*3,y*.4,x,y+15);
        c.lineWidth=1.35;c.strokeStyle='#384974';c.stroke();
      }
      for(const [x,y,a,mid,light,dark] of group){
        c.save();c.translate(x,y+Math.sin(t*3+x)*1.25);c.rotate(a+.04*Math.cos(t*2+x));
        path('M0 17L-4 25Q0 27 4 25Z',dark);path('M0 22C-12 18 -18 6 -18 -4C-18 -29 18 -29 18 -4C18 6 12 18 0 22Z',ball(-8,-14,35,light,mid,dark),dark,1.1);
        oval(-8,-12,3.4,6.6,'#ffffffcc',.6);oval(-11,-4,1.6,1.9,'#ffffffc0');c.restore();
      }
    }
    function mine(){
      path('M-47 -3L-48 -54L-40 -78L-25 -93L17 -97L38 -84L47 -63L48 -3Z',grad(-98,0,'#e28e4a','#944028','#552631'),'#773021',1.6);
      path('M-40 -79L-25 -92L16 -96L39 -81L7 -87Z','#ffcd85');
      path('M-34 -2L-34 -66Q-1 -87 34 -66L34 -2Z',grad(-77,-1,'#381621','#150b24','#311936','#4d263b'));
      path('M-21 -2L-16 -46Q0 -57 16 -46L24 -2Z','#160f22');
      mirror(()=>{
        path('M25 -3L29 -76H41L39 -3Z',cross(25,40,'#91441b','#d28a3f','#9c471d'),timber,1.8);
        line('M31 -74L28 -5',bright,1.5);
        line('M15 -72L32 -53',timber,11);line('M15 -72L32 -53','#efa041',8);
        bolt(31,-54);
        for(const [x,y,s] of [[38,-3,1],[27,-2,.61],[45,-2,.44]]){
          c.save();c.translate(x,y);c.scale(s,s);
          path('M-12 0L-10 -11L-4 -15L7 -14L10 -8L10 0Z','#80536a','#542939',1.3);
          path('M-10 -10L-3 -15L6 -13L2 -8Z','#e1a68f');
          path('M2 -8L6 -13L10 -7L10 0H5Z','#583453');c.restore();
        }
        line('M21 -58V-46','#402131',1.5);
        oval(21,-41,13,13,ball(21,-41,13,'#ffcc37','#ff9d0110'));
        path('M17 -46H25L26 -37H16Z',grad(-46,-37,'#ff9303','#fffbd6','#ffcb21'),'#89340d',1.3);
        line('M16 -47H26M17 -36H25','#45222a',2.6);
      });
      path('M-45 -83L44 -84V-70L-44 -68Z',grad(-84,-68,'#ffdb82','#df8833','#b65720'),timber,2);
      line('M-42 -80L42 -82','#ffe593',1.7);bolt(-35,-76,3);bolt(35,-76,3);
      path('M0 -87L11 -76L0 -65L-11 -76Z','#ffcd1a',timber,1.5);
      line('M-5 -74L0 -79L5 -74',timber,2.1);
    }
    function pine(snow){
      path('M-8 -3L-6 -39H5L9 -3Q5 1 -8 -3Z',cross(-8,9,'#b5642c','#e4923a','#814223'),timber);
      for(let i=0;i<3;i++){
        c.save();c.translate(0,-17-21*i);c.scale(1-i*.17,1-i*.11);
        const cols=snow?['#3ab5b2','#197b93','#16436a']:i===2?['#bbf363','#6ecb32','#269343']:['#80de49','#2eaf49','#067656'];
        path('M-40 -8Q-23 -25 -7 -47Q0 -55 7 -47Q23 -25 40 -8Q45 -1 33 1Q24 4 14 1Q3 9 -12 2Q-20 6 -34 2Q-46 -1 -40 -8Z',ball(-14,-40,59,...cols),snow?'#213e6b':'#197443',1.7);
        path('M-35 -9Q-19 -25 -3 -46L-13 -19L-18 -20L-22 -10Z','#ffffff35');
        if(snow){
          path('M-39 -14Q-21 -32 -8 -48Q0 -56 8 -48Q18 -34 35 -19Q43 -11 38 -8Q35 -5 27 -9Q22 -11 22 -5Q18 1 13 -6Q11 -14 4 -9Q-4 -3 -10 -9Q-20 -16 -28 -8Q-39 -3 -41 -9Q-42 -11 -39 -14Z',grad(-40,-5,'#f7fcff','#fdfcff','#8ed6ff'),'#79b4e2');
          line('M-27 -16Q-18 -24 -13 -31',white,4);
        }
        c.restore();
      }
    }
    function palm(){
      path('M-11 -2Q6 -33 -2 -69L6 -69Q21 -38 6 -2Z',cross(-11,14,'#974f24','#f2ad54','#aa541f'),timber);
      line('M-5 -11L8 -9M0 -26L12 -23M2 -42L12 -40M2 -55L9 -54','#9e5023',2.5);
      line('M-3 -15L6 -13M1 -30L10 -28M3 -45L10 -43','#ffcf77',2);
      for(const [side,angle,scale] of [[-1,.56,.9],[1,-.44,.91],[-1,-.1,1.05],[1,.17,1],[-1,-.65,.9],[1,.83,.82]]){
        c.save();c.translate(0,-68);c.rotate(angle);c.scale(side*scale,scale);
        path('M-2 1Q9 -17 32 -8Q43 -4 45 10Q33 4 24 4L21 -1L19 4L9 2L6 -2L5 2Z',grad(-13,8,'#dafc63','#7cd636','#0c974e'),'#16763d',1.4);
        line('M1 0Q21 -8 39 3','#eaff7588',1.75);c.restore();
      }
      for(const [x,y] of [[-5,-66],[5,-64],[-2,-59]])oval(x,y,5.5,6,ball(x-1,y-3,8,'#eeb563','#995024','#733122'));
    }
    function cactus(){
      mirror(k=>{
        c.save();c.translate(0,k===1?4:-9);
        line('M0 -34H20Q32 -34 32 -48V-57','#14775e',22);
        line('M0 -34H20Q32 -34 32 -48V-57',cross(0,42,'#147d67','#81d33a','#29ae60'),18);
        line('M20 -31Q28 -33 29 -47V-56','#c5f373',2);c.restore();
      });
      line('M0 -16V-80','#197455',32);line('M0 -16V-80',cross(-15,15,'#44bc6b','#a1e756','#56b840','#118d61'),28);
      line('M-7 -10V-76Q-7 -88 0 -91','#dbff91',2.6);line('M5 -9V-81','#239947',2.4);
      for(let j=0;j<5;j++){
        const y=-18-13*j;
        oval(-2,y,1.6,1.8,'#fff3a3');oval(11,y-5,1.1,1.6,'#d7ff82');
      }
      for(let k=0;k<5;k++){const a=k*TAU/5;oval(30+6*Math.cos(a),-64+6*Math.sin(a),5,5,'#ff5871')}
      oval(30,-64,5,5,'#f99b08');oval(29,-65,3.7,3.7,'#ffef57');
    }
    function rock(){
      const levels=[[0,1.06],[-19,.79],[-36,.55],[-52,.47],[-67,.59],[-82,.87]];
      for(let i=0;i<levels.length;i++){
        const [y,s]=levels[i];
        c.save();c.translate(i===5?-3:Math.sin(i*4)*3,y);c.scale(s,i===5?.82:1);
        path('M-43 -3L-39 -12L-34 -18L-12 -20L28 -19L40 -14L42 -4L35 -1L-29 -1Z',cross(-43,42,'#b24b24','#e87432','#e4682d','#983322'),'#8e3520',1.35);
        path('M-39 -11L-34 -18L-12 -20L28 -19L40 -14L14 -15L-23 -14Z','#ffc173');
        path('M14 -14L34 -14L40 -10L42 -5L17 -3Z','#8f2e23a8');
        path('M-27 -13L3 -14L-3 -9L-31 -8Z','#fca354');
        line('M-34 -4L-13 -4','#b74921',1.3);c.restore();
      }
    }
    function chest(){
      path('M-39 -43L-43 -75Q-43 -88 -31 -89L25 -93Q40 -93 42 -79L39 -45Z',grad(-91,-46,'#ffbc44','#cb6422','#844223'),timber,2.6);
      path('M-32 -47L-36 -76Q-36 -81 -29 -82L26 -85Q33 -85 34 -78L32 -46Z',grad(-86,-42,'#64322a','#381230','#a33d18'),bright,2.6);
      path('M-41 -48L-35 -9H35L41 -48Z',grad(-46,-6,'#f39937','#ba531f','#7b2c19'),timber,2.8);
      line('M-33 -29H33M-33 -19H33','#843515',2);line('M-33 -26H33M-33 -16H33','#ed9742',1.6);
      path('M-37 -45Q-17 -60 5 -56Q19 -60 37 -44Z','#ffd016');
      for(let j=0;j<20;j++){
        const x=29*Math.sin(j*3.25),y=-46-Math.abs(Math.cos(j*1.52))*14*(1-Math.abs(x)/46);
        coin(x,y,Math.sin(j)*.46,1.15);
      }
      c.save();c.translate(2,-49);c.rotate(.19);c.scale(.26,.26);gem();c.restore();
      mirror(()=>{
        path('M21 -46L31 -46L27 -10H18Z',cross(18,32,'#ed8e14','#fff385','#eda317'),timber,1.2);
        bolt(24,-36);bolt(23,-17);
      });
      line('M-40 -42H40M-35 -10H35',timber,9);line('M-40 -42H40M-35 -10H35','#ffaa09',6);
      line('M-40 -44H40M-35 -12H35','#fff18d',2);
      path('M-9 -46H9V-32Q0 -22 -9 -32Z',grad(-46,-25,'#fff5b2','#ffba09','#e28308'),'#843615',2);
      oval(0,-38,3,3,plum);line('M0 -38V-33',plum,3);
      coin(32,-6,.08,1.3);coin(29,-10,-.2);coin(41,-5,-.18);
      coin(-36,-8,.21,1.4);coin(-27,-5,-.1);coin(16,-5,-.11);glint(-19,-62,9);glint(19,-54,6);
    }
    switch(name){
      case 'meanie':aMeanie();break;
      case 'crate':crate();break;
      case 'gem':gem();break;
      case 'balloon':balloons();break;
      case 'mine':mine();break;
      case 'pine':pine(false);break;
      case 'ice':c.scale(1,.99);pine(true);break;
      case 'palm':palm();break;
      case 'cactus':cactus();break;
      case 'rock':rock();break;
      case 'chest':c.translate(0,-.75);chest();break;
    }
    c.restore();
  }
  window.rideProp=rideProp;
})();
