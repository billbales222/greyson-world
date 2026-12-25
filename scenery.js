// Parallax scenery in 550-high logical units. The same art draws shelf previews.
(()=> {
  'use strict';
  const tau=2*Math.PI, {sin,cos}=Math, paths=new Map();
  const mod=(n,d)=>((n%d)+d)%d;
  const skies={
    snow:[['#379af4','#8adfff','#f7fdff'],['#0e2054','#3854a6','#78e6e8']],
    island:[['#14a7ef','#5fe4fd','#ffface'],['#172058','#514dad','#f090bb']],
    canyon:[['#ff8360','#ffc56e','#fff5bc'],['#211c53','#793f83','#f28a78']]
  };
  window.sideScenery=function(c,w,h,scroll,night,t,theme){
    if(!Object.hasOwn(skies,theme)||!w||!h)return false;
    const W=w*550/h, d=scroll*550/h, n=!!night;
    c.save();c.scale(h/550,h/550);c.lineJoin='round';c.lineCap='round';
    function fill(col){c.fillStyle=col;c.fill()}
    function dot(x,y,r,col,ry=r){
      c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);fill(col);
    }
    function box(x,y,b,a,col){c.fillStyle=col;c.fillRect(x,y,b,a)}
    function shape(col,data){
      if(!paths.has(data))paths.set(data,new Path2D(data));
      c.fillStyle=col;c.fill(paths.get(data));
    }
    function line(col,size,...points){
      c.beginPath();for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
      c.strokeStyle=col;c.lineWidth=size;c.stroke();
    }
    function grad(start,end,...colors){
      const g=c.createLinearGradient(0,start,0,end);
      colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));
      return g;
    }
    function place(x,y,s=1,v=s){c.save();c.translate(x,y);c.scale(s,v)}
    function repeat(step,offset,margin,draw){
      for(let i=Math.ceil((offset-margin)/step);i*step<W+offset+margin;i++)draw(i*step-offset,i);
    }
    function bank(offset,base,amp,freq,col){
      const y=x=>base+amp*(sin(x/freq)+.32*cos(x/freq*2.3));
      c.beginPath();c.moveTo(-1,560);
      for(let x=-1;x<W+14;x+=13)c.lineTo(x,y(x+offset));
      c.lineTo(W+14,560);c.closePath();fill(col);
    }
    function sky(){
      box(0,0,W+.5,550,grad(0,301,...skies[theme][+n]));
      if(n){
        for(let i=0;i<W/15;i++){
          const x=mod(i*163.78+50,W),y=9+mod(i*i*2.53+i*65.7,238);
          const r=1.45+.48*sin(t*2.1+i);
          dot(x,y,r,'#fff6db');
          if(i%9===0){dot(x,y,.7,'#fffadb',r*3.8);dot(x,y,r*2.9,'#fffadb',.7)}
        }
      }
      const x=W*.779,y=theme==='canyon'?143:110,r=n?32:theme==='canyon'?48:35;
      const glow=c.createRadialGradient(x,y,r,x,y,r*3.25);
      glow.addColorStop(0,n?'#ffffff55':'#fff9c4c2');glow.addColorStop(1,'#fff9c400');
      dot(x,y,r*3.25,glow);
      dot(x,y,r+5,'#fff8c955');dot(x,y,r,n?'#fff7da':grad(y-r,y+r,'#fffaac','#ffca32'));
      if(n){dot(x+9,y-11,6,'#f2ddba');dot(x-8,y+9,9,'#f2ddba');dot(x+9,y+14,3.5,'#f2ddba')}
      repeat(303,d*.053+t*4-64,120,(x,i)=>{
        place(x,109+38*sin(4*i+.77),.8+.19*cos(i*7),.68+.17*cos(i));
        c.globalAlpha=n?.14:.85;
        shape(theme==='canyon'?'#ffedc0':'#d2ebff','M-96 5Q-94 -4 -66 -6Q-52 -35 -33 -28Q-8 -74 29 -29Q54 -32 61 -10Q94 -6 94 3Q91 14 0 14Q-93 16 -96 5');
        shape('#ffffff','M-92 2Q-89 -5 -63 -9Q-53 -34 -32 -28Q-7 -78 29 -29Q52 -34 61 -11Q86 -8 92 0Q32 -3 3 2T-92 2');
        c.restore();
      });
    }
    function smoke(x,y,s){
      for(let j=0;j<4;j++){
        const f=mod(j*.25+t*.28,1);
        c.globalAlpha=.72*(1-f);
        dot(x+(30+sin(t*2+j)*6)*f*s,y-f*52*s,(5+19*f)*s,'#fff7e5');
      }
      c.globalAlpha=1;
    }
    function peak(x,y,s){
      place(x,y,s);
      shape(n?'#36529c':'#90cff9','M-190 190L-17 6Q-7 -5 3 3L48 59L66 51L198 188Z');
      shape(n?'#243875':'#619de5','M-7 0L49 59L66 52L198 188L82 189L38 133L4 111L-16 96L7 73Z');
      shape(n?'#a9c5ff':'#ffffff','M-101 98L-16 4Q-9 -3 1 3L56 69L68 52L99 85L71 77L58 100L13 72L-8 85L-29 57L-62 87L-58 72Z');
      shape(n?'#7194df':'#cbebff','M-7 0L1 3L56 69L67 53L73 61L58 100L13 72L-8 85L0 62L-14 38L-4 41Z');
      c.restore();
    }
    function fir(x,y,s){
      place(x,y,s);
      dot(7,1,32,n?'#22367d88':'#83b0e055',6);
      box(-4,-19,8,19,n?'#5a4a76':'#ac6347');
      for(let j=0;j<3;j++){
        place(0,-11-j*24,1-j*.155);
        shape(n?'#1e3c78':'#227b9d','M-31 -6L-5 -47Q0 -56 6 -46L31 -6Q34 4 0 5T-31 -6');
        shape(n?'#4664a1':'#38a5b5','M-31 -6L-5 -47L4 -44L-8 -22L-4 -23L-11 -3L-30 -2Z');
        shape(n?'#a3cffd':'white','M-28 -14L-6 -48Q0 -58 7 -46L29 -12Q31 -5 9 -14Q-2 -1 -13 -13Q-34 -5 -28 -14');
        shape(n?'#7996dc':'#c7edff','M-1 -51Q3 -53 7 -46L29 -12Q31 -6 9 -14L4 -20L9 -23Z');
        c.restore();
      }
      c.restore();
    }
    function chalet(x,y,s){
      place(x,y,s);
      dot(8,0,72,n?'#2b4484':'#aaceec',9);
      smoke(28,-84,.85);
      box(20,-83,15,34,'#a34233');line('#fff',8,19,-83,36,-83);
      shape(n?'#95536a':'#db784a','M-53 0V-45L-8 -82L54 -42V0Z');
      box(33,-43,21,43,n?'#7f4059':'#a35035');
      for(let y=-9;y>-44;y-=9)box(-53,y,107,2,'#702c3a45');
      line('#71374b',14,-63,-40,-8,-84,34,-45,65,-45);
      line('#e94041',9,-63,-43,-8,-87,36,-48,65,-48);
      line('#effaff',11,-64,-48,-8,-93,37,-54,66,-54);
      box(-17,-32,18,32,'#78433c');dot(-4,-14,1.7,'#ffdf69');
      for(const xx of [-37,17,-8]){
        const yy=xx===-8?-57:-25;
        box(xx-10,yy-11,20,22,'#93433e');box(xx-8,yy-9,16,18,n?'#ffbe35':'#ffe286');
        box(xx-7,yy-9,14,8,'#fff6ae');line('#a85a38',2,xx,yy-10,xx,yy+10);
        line('#a85a38',2,xx-8,yy,xx+8,yy);
        line('#e0f7ff',4,xx-10,yy+11,xx+10,yy+11);
      }
      dot(-40,-2,20,n?'#98befb':'#e3f8ff',6);dot(30,0,38,n?'#98befb':'#e3f8ff',7);
      c.restore();
    }
    function snow(){
      bank(.08*d,225,45,69,n?'#556ac4':'#bbebfc');
      repeat(196,d*.13-112,242,(x,i)=>peak(x,150+37*sin(3.61*i),1+.13*cos(i*5.2)));
      bank(.2*d,270,21,73,n?'#405cad':'#bbdcf5');
      bank(.26*d,307,14,119,n?'#7991d4':'#e5f5ff');
      repeat(380,d*.32-31,186,(x,i)=>{
        fir(x,316,.96);fir(x+46,318,.71);chalet(x+151,321,.93+.12*sin(i+1));
        fir(x+267,323,1.22);fir(x+319,319,.57);
      });
      bank(.4*d,327,9,89,n?'#94b5ed':'white');
      bank(.47*d,349,16,84,n?'#7793da':'#cbecfc');
      bank(.61*d,387,23,69,n?'#90afe6':'#e8f7ff');
      repeat(431,d*.63-165,105,(x,i)=>{fir(x-35,404,1.5+.19*cos(i));fir(x+37,413,1.08)});
      bank(.74*d,423,12,105,n?'#adcbf7':'#fff');
      for(let i=0;i<W/14;i++){
        const r=1.65+.88*cos(i*4.2);
        const x=mod(i*97.73-d*(.12+.1*r)+10*sin(t*.7+i),W),y=mod(i*29.7+t*14*r,490);
        dot(x,y,r,'#ffffffcc');
      }
    }
    function palm(x,y,s,dir){
      place(x,y,s*dir,s);
      dot(-4,2,46,n?'#50367966':'#d8894166',8);
      shape(n?'#7b4960':'#ae603e','M-12 4Q-23 -57 17 -122L30 -117Q-6 -43 11 2Q3 6 -12 4');
      shape(n?'#a46a78':'#f2a556','M-9 2Q-20 -57 19 -120L25 -120Q-12 -61 -3 2Z');
      for(let i=0;i<5;i++){const u=-5+.78*i*i;line(n?'#5c425f':'#9d502d',3,u-7,-16-i*19,u+6,-20-i*19)}
      c.translate(24,-113);c.rotate(.028*sin(t*1.55+x*.002));
      for(let j=0;j<6;j++){
        c.save();c.rotate([-.3,-.92,-1.54,3.63,3.03,2.45][j]);
        const r=1-.22*(j%3===2);c.scale(r,r);
        shape(n?'#105170':'#119e65','M-3 1Q42 -35 78 19L55 10L48 1L49 9L32 6L24 0L25 6Z');
        shape(n?'#16818b':'#72d441','M-3 1Q39 -39 78 19Q47 -8 -3 1');
        c.restore();
      }
      dot(-4,3,8,n?'#562f55':'#8d3d24');dot(7,5,8,n?'#704064':'#b35424');dot(4,-3,8,n?'#814e6e':'#e18a35');
      c.restore();
    }
    function volcano(x){
      place(x,268,1);
      smoke(-4,-121,1.35);
      shape(n?'#593967':'#8f5f65','M-183 0Q-83 -36 -37 -118Q-18 -132 27 -120Q58 -71 179 0Z');
      shape(n?'#442957':'#764952','M17 -120L29 -120Q88 -44 177 0H72L37 -45L51 -33Z');
      shape(n?'#a05576':'#bc7861','M-117 -29L-27 -114L-42 -78L-31 -80L-67 -39Z');
      shape('#fd5636','M-71 -70L-37 -120Q-15 -131 29 -120L74 -63L38 -91Q61 -48 48 -53L8 -101L-2 -88L-17 -104Q-74 -9 -52 -68L-42 -87Z');
      shape('#ffbe35','M-53 -89L-37 -120Q-17 -131 29 -120L59 -79L20 -110L12 -104L-21 -114L-47 -71L-34 -104Z');
      dot(-4,-120,34,'#ffce55',7);dot(-4,-122,25,'#fff390',3.5);
      for(let j=0;j<4;j++){
        const f=mod(t*.48+.25*j,1);
        dot(-12+j*6+sin(j*4)*f*32,-122-sin(f*Math.PI)*29,2.5,'#ff9d24');
      }
      for(let j=-2;j<=2;j++)dot(65*j,-7,64,n?'#146370':'#42bd67',18+8*sin(j*4));
      c.restore();
    }
    function boat(x,y,s,i){
      place(x,y,s);
      dot(0,5,43,'#11458c40',4.5);
      c.rotate(.053*sin(t*1.8+i));
      line('#714559',3,-4,-63,-4,-6);
      shape('#fffbe5','M-8 -57Q-17 -26 -36 -13L-8 -12Z');
      shape(i%2?'#ff604a':'#ffbf2e','M-1 -58Q23 -41 31 -12H-1Z');
      shape('#fff5d6','M-1 -49Q15 -35 18 -28L-1 -28Z');
      shape('#ff6858','M-5 -64L-27 -59L-5 -53Z');
      shape('#cc4151','M-43 -8H40L25 4H-31Z');
      line('#fff',4,-41,-9,40,-9);
      c.restore();
    }
    function island(){
      bank(.07*d,245,18,47,n?'#604488':'#74d4ce');
      repeat(681,d*.108-214,206,x=>volcano(x));
      box(0,267,W+1,290,grad(267,404,...(n?['#476dc2','#1981ad','#2ab8b7']:['#0eade1','#32ece6','#9ff2dc'])));
      for(let j=0;j<23;j++){
        const x=mod(d*(-.13-.04*(j%3))+j*237,W),y=276+mod(67*j,90);
        dot(x,y,7+2*(j%7)+3*sin(2*t+j),'#fffde480',1.65);
      }
      repeat(386,d*.25+t*5-69,55,(x,i)=>boat(x,314+11*sin(i*3.5)+2*sin(t*1.8+i),.79+.11*sin(i*4),i));
      bank(.45*d,348,13,95,n?'#6bc4cf':'#f4fff2');
      bank(.45*d,355,13,95,n?'#7f6899':'#f9d27f');
      bank(.55*d,366,10,111,n?'#8c719f':'#fff2be');
      repeat(415,d*.56-134,137,(x,i)=>{
        palm(x,371,1.03+.12*sin(i),1);palm(x-22,377,.66,-1);
      });
      bank(.64*d,395,15,92,n?'#24828c':'#8acc59');
      bank(.7*d,409,14,69,n?'#14687c':'#44b86c');
      repeat(60,d*.78,58,(x,i)=>{
        dot(x,425,39,n?'#135973':'#1b9d63',18+11*cos(i));
        if(i%3===0){dot(x,403,6,'#ff7574');dot(x-4,410,6,'#ff5559');dot(x+5,410,6,'#ff5559');dot(x,407,3,'#fff490')}
      });
    }
    function tower(x,y,s,i){
      place(x,y,s,1);
      shape(n?'#854670':'#df7555','M-108 330V174L-66 126L-56 39L-45 34L-44 3Q-30 -6 32 0L45 14L48 52L67 66L76 138L119 170V330Z');
      shape(n?'#73365d':'#cb5e54','M-62 99L-20 85L71 97L74 122L-66 122Z');
      shape(n?'#512e5c':'#ab494a','M21 1L44 12L48 52L68 66L76 136L100 159L42 144L20 81L2 72Z');
      shape(n?'#bd6484':'#f69b59','M-45 3Q-6 -7 34 1L14 19L-45 21ZM-58 41L-31 33L-53 78L-58 77Z');
      line(n?'#db7f98':'#ffbb72',5,-43,5,-8,0,32,2);
      if(i%2===0)line(n?'#9e5782':'#ed9055',10,-16,27,-17,73);
      c.restore();
    }
    function shaft(x){
      place(x,332,.87);
      shape(n?'#553457':'#b65941','M-113 4Q-91 -32 -79 -73L-57 -85L-47 -103L23 -120L44 -102L67 -98L90 -35L123 2Z');
      shape(n?'#9a5070':'#e4824a','M-83 -57L-77 -74L-59 -86L-47 -104L22 -120L-4 -96L-45 -89Z');
      shape(n?'#201e48':'#512e43','M-45 4L-41 -63Q-10 -104 34 -75L42 4Z');
      for(const side of [-1,1]){
        line('#693644',15,side*42,2,side*38,-76);line('#d48949',8,side*42,2,side*38,-76);
        line('#6a3c49',6,side*42,-47,side*19,-76);
        line('#fff3ac',4,side*10,-12,side*35,2);
      }
      line('#7d3844',17,-54,-76,53,-80);line('#efac5b',10,-53,-79,53,-83);
      for(const side of [-1,1]){
        dot(39*side,-81,3,'#6b3e47');
        const r=13+1.25*sin(t*6);dot(51*side,-50,r,'#ffe78456');dot(51*side,-50,6,'#ffe156',9);dot(51*side,-50,3,'#fff5d3',6);
        line('#713849',4,51*side,-73,51*side,-61);line('#713849',5,45*side,-60,57*side,-60);
      }
      c.restore();
    }
    function cactus(x,y,s){
      place(x,y,s);
      dot(3,0,23,'#57274855',5);
      const branch=(col,size,shift)=>{
        line(col,size,shift,-3,shift,-89);
        line(col,size*.79,shift,-30,-22+shift,-35,-26+shift,-43,-26+shift,-61);
        line(col,size*.81,shift,-48,21+shift,-53,26+shift,-61,26+shift,-73);
      };
      branch(n?'#165568':'#348563',18,0);branch(n?'#25808b':'#6db356',10,-3);
      line(n?'#51adad':'#b1d95e',2,-5,-5,-5,-86);
      dot(-3,-99,5,'#ff5f52');dot(3,-99,5,'#ff8b5b');dot(1,-96,3,'#ffd851');
      c.restore();
    }
    function canyon(){
      bank(.06*d,222,32,61,n?'#763972':'#f8ad76');
      repeat(234,d*.12-31,148,(x,i)=>tower(x,148+43*sin(i*4.8),1+.2*cos(i*2.8),i));
      bank(.21*d,276,25,76,n?'#693465':'#cf6243');
      bank(.26*d,300,24,99,n?'#794574':'#f89a5b');
      repeat(504,d*.32-139,126,x=>shaft(x));
      bank(.4*d,334,7,101,n?'#98507a':'#ffc279');
      bank(.5*d,350,9,66,n?'#72355d':'#f89448');
      repeat(345,d*.54-260,110,(x,i)=>{cactus(x,362,1.02+.17*cos(i));cactus(x+57,369,.62)});
      bank(.6*d,377,16,110,n?'#ae6680':'#ffcd79');
      bank(.67*d,393,14,113,n?'#834265':'#fbad57');
      repeat(208,d*.69-58,66,(x,i)=>{
        dot(x,407,35,n?'#59335d':'#c1684d',17);dot(x-7,402,25,n?'#774365':'#e9814c',12);
        dot(x-2,394,14,n?'#b85d79':'#ffa95c',4);if(i%2)cactus(x+42,420,.81);
      });
      bank(.71*d,422,13,90,n?'#693357':'#e68247');
    }
    sky();
    if(theme==='snow')snow();
    else if(theme==='island')island();
    else canyon();
    c.restore();
    return true;
  };
})();
