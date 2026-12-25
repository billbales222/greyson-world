// Alpine panorama. All layers use the same 720-unit-high artboard with a
// 328-unit horizon. Extra valley below the canvas covers the steepest dives.
(()=>{
'use strict';
const paths=new Map(), {sin,cos,PI}=Math;
function path(s){let p=paths.get(s);if(!p)paths.set(s,p=new Path2D(s));return p}
const unit=x=>Math.max(0,Math.min(1,x));
const ease=x=>(x=unit(x), x*x*(3-2*x));
window.everestBackdrop=function(c,w,h,offset=0,night=false,t=0,progress=0){
  if(!(w>0&&h>0))return false;
  const W=w*720/h,n=!!night,p=unit(progress),d=720*offset/h;
  const slide=Math.tanh((d-420)/650),width=Math.max(.52,W/1040);
  const hue=(day,moon)=>n?moon:day;
  const at=(x,y,a=1,b=a)=>{c.save();c.translate(x,y);c.scale(a,b)};
  const back=()=>c.restore();
  function paint(col,s){c.fillStyle=col;c.fill(path(s))}
  function grad(y,Y,...colors){
    const g=c.createLinearGradient(0,y,0,Y);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  function rect(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
  function dot(x,y,r,col,b=r){c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,b,0,0,PI*2);c.fill()}
  function ribbon(col,size,s){c.lineWidth=size;c.strokeStyle=col;c.stroke(path(s))}
  function repeat(space,dx,extra,draw){
    for(let i=Math.ceil((dx-extra)/space);i*space<W+dx+extra;i++)draw(i*space-dx,i);
  }
  at(0,0,h/720);
  c.lineJoin=c.lineCap='round';
  rect(-1,-300,W+2,1400,grad(45,342,...n?['#0b1649','#283584','#964eb7','#ff9d97']:['#097ae0','#29c6f6','#a3f3ff','#ffdfb8']));
  if(n)for(let i=0;i<W/14;i++){
    const x=(i*247.3+179)%W,y=(i*61.37+11*i*i)%272,r=1.33+.38*sin(t*1.7+i);
    dot(x,y,r,'#fffde6');
    if(i%6===2){dot(x,y,r*.42,'#ffffffed',r*3.5);dot(x,y,r*2.8,'#ffffffed',r*.42)}
  }
  const sx=W*(.634-.025*slide),sy=208-51*p,sr=Math.min(40,W*.064);
  const glow=c.createRadialGradient(sx,sy,sr*.7,sx,sy,sr*4.2);
  glow.addColorStop(0,n?'#fffddb89':'#fffecaef');glow.addColorStop(1,'#fffeb900');
  dot(sx,sy,sr*4.2,glow);dot(sx,sy,sr*1.12,'#fffdda62');
  dot(sx,sy,sr,n?'#fffde6':grad(sy-sr,sy+sr,'#fffcbd','#ffce41'));
  if(n){dot(sx+sr*.29,sy-sr*.38,sr*.14,'#eee3cd');dot(sx+sr*.44,sy-sr*.09,sr*.08,'#eee3cd');dot(sx-sr*.26,sy+sr*.36,sr*.2,'#eee3cd')}
  // Long wind-blown cirrus, above the bank beneath the summits.
  repeat(372,d*.044+t*5-89,145,(x,i)=>{
    at(x,185+58*sin(i*21.4),.81+.24*cos(i*62),.78);
    c.globalAlpha*=n?.18:.71;
    paint('#fff','M-137 10Q-84 5 -70 1Q-64 -12 -41 -10Q-16 -47 19 -13Q46 -20 59 1Q104 3 138 11Q98 9 -137 10');
    paint('#fff','M-68 16H83L42 19ZM85 4L143 0L110 6Z');back()
  });
  const deep=hue('#4278c9','#25256a'),lav=hue('#7eabf1','#3e4a96'),
    snow=hue('#fffdf4','#dde9ff'),ice=hue('#bbebff','#8b9fe0'),lit=hue('#ffdbb8','#ffbfbb');
  // The distant range.
  repeat(142,d*.056,154,(x,i)=>{
    at(x,346-18*p,.87+.24*cos(i*4.7),.7+.4*sin(i*2.61+.7));
    paint(hue('#83bdfa','#6851a3'),'M-164 4L-90 -39L-73 -38L-14 -94L-4 -96L0 -101L53 -62L67 -63L169 3Z');
    paint(hue('#d9f8ff','#8881cd'),'M-100 -33L-90 -39L-73 -38L-14 -94L-4 -96L0 -101L53 -62L67 -63L80 -54L57 -56L66 -43L20 -71L38 -43L-2 -72L-20 -53L-15 -68L-57 -29L-51 -42Z');
    paint(snow,'M-51 -58L-14 -94L-4 -96L0 -101L33 -77L0 -90L-7 -81L-10 -85L-28 -66L-23 -77Z');back()
  });
  // Sculpted flanks. One side of every ridge catches the morning light.
  function massif(x,y,a,b){
    at(x,y,a,b);
    paint(grad(0,330,n?'#e285b0':'#c0efff',lav,deep),
      'M-372 336L-229 162L-207 150L-176 118L-145 125L-97 80L-78 76L-20 12L-9 10L0 0L36 29L79 89L91 87L128 137L161 153L194 213L211 205L350 342L285 412L-285 412Z');
    paint(deep,'M0 1L36 30L79 89L91 87L128 137L159 152L194 213L211 205L316 309L94 325L56 257L-25 298L-59 289L9 167L-6 153L24 109L10 115L19 83L0 65L10 37Z');
    paint(hue('#5c90e2','#414584'),'M-149 122L-98 81L-103 95L-148 153L-135 149L-210 229L-173 222L-116 166L-136 199L-76 148L-66 155L-142 266L-94 231L-148 322L-300 316L-225 201L-226 215ZM37 200L111 257L74 210L90 197L33 133L64 193L22 176L-35 277Z');
    paint(ice,'M0 0L36 29L79 89L91 87L127 137L159 152L192 211L137 169L150 191L87 127L71 109L63 126L31 81L46 127L25 112L3 67L7 46L-51 76L-31 40Z');
    paint(hue('#e0f7ff','#9cb1f0'),'M-222 162L-206 150L-176 118L-139 124L-174 138L-171 166L-185 154L-246 199ZM-120 147L-89 95L-64 67L-62 80L-22 40L-15 54L-54 105L-50 88ZM-6 94L-41 141L-22 135L-80 209L-25 159L-32 180L8 135ZM56 122L73 138L81 157L66 145L85 177L41 138Z');
    paint(snow,'M-147 128L-97 80L-78 76L-20 12L-9 10L0 0L36 29L77 88L55 69L49 71L24 39L28 51L8 32L12 55L-3 47L-27 87L-21 66L-75 119L-62 93L-90 116L-70 81L-94 99L-93 90ZM-95 132L-65 108L-104 159L-101 147L-157 198L-142 175L-168 188Z');
    paint(lit,'M-79 77L-20 12L-9 10L0 0L36 29L48 49L25 24L1 16L-4 24L-11 20L-29 45L-26 33ZM65 87L92 87L129 139L107 122L103 126L89 101Z');
    paint('#ffffff90','M-60 55L-20 12L-9 10L0 0L18 14L1 7L-12 18L-15 15ZM-19 117L-1 75L-11 109L5 96L-42 144Z');
    back()
  }
  rect(0,333-18*p,W+1,880,grad(332,793,lav,hue('#468cd4','#292e72'),deep));
  const center=W*(.5-.037*slide);
  massif(center-W*.54,232-85*p,width*1.27,1.45);
  massif(center+W*.48,227-102*p,-width*1.16,1.57);
  massif(center+W*.31,209-84*p,-width*.94,1.08);
  massif(center-W*.268,159-71*p,width*.98,1.21);
  // Glacier basin and river, wider and closer on the final run into camp.
  at(W*(.48-.058*slide),334-29*p,width*(.95+.1*p),1+.1*p);
  paint(grad(0,415,ice,hue('#73d2f6','#6482cc'),lav),'M-665 870V105L-383 120L-307 72L-201 65L-68 7L-42 10L-13 -10L0 -6L41 -12L104 5L176 2L297 65L768 169V870Z');
  paint(ice,'M-138 11L-72 -10L-9 12L-61 30L33 48L-60 66L131 84L-16 87L-119 76L-16 46L-120 39L-65 19Z');
  paint(hue('#dcfbff','#95b5f6'),'M15 10L100 8L52 14L72 17L61 22L112 34L60 32L31 21L40 14ZM-214 77L-163 69L-119 71L-158 77ZM83 55L116 46L191 51L151 56L141 51Z');
  const river='M28 14C157 55 -172 49 63 85C248 111 248 144 38 168C-403 223 99 229 220 297S257 465 -44 588L295 880H-316V574C-207 442 242 419 47 336S-396 212 -3 158C412 104 -207 95 42 51Q110 38 28 14';
  ribbon(n?'#98ceef':'#ecffff',7,river);
  paint(grad(40,295,hue('#3bb6e3','#3977ba'),hue('#30e4ef','#0f5d9a'),hue('#008fe3','#082e7d')),river);
  for(let i=0;i<12;i++)dot(111+32*sin(i*4.71),314+9*sin(i*.86)+3*sin(t*2+i),10+9*cos(i),n?'#a7efff66':'#ffffff99',1.25);
  back();
  function slope(side){
    at(W*(.5-.084*slide),388-84*p+side*12,side*width*1.09,1);
    paint(grad(0,580,hue('#5da3de','#4f6da7'),hue('#144fa3','#152956')),
       'M744 -238L525 -193L471 -93L359 -63L314 -28L218 1L103 15L216 38L312 66L295 94L183 138L240 169L290 219L237 247L45 315L95 448L-44 550L-60 840H744Z');
    paint(hue('#afdffc','#849cdc'),'M108 15L217 4L316 -30L351 -65L397 -81L336 -21L301 -23L262 14L357 20L217 38ZM186 139L296 94L490 -34L595 -57L525 -2L495 -7L433 73L530 78L368 127L225 140L280 157L252 176Z');
    paint(hue('#3872bb','#182c63'),'M203 146L249 151L325 185L313 175L414 167L292 222L246 175ZM277 45L405 17L366 48L310 64Z');
    const shelf='M740 -45Q523 133 313 186Q120 263 177 287L361 298L190 332L-4 487V833H740Z';
    paint(grad(147,420,snow,ice,lav),shelf);
    paint(hue('#62b4ed','#5169b6'),'M295 209L468 161L417 170L501 137L628 20L575 99L614 93L516 176L465 190L550 203L366 204L319 225Z');
    paint(hue('#fffefd','#b8ddff'),'M153 283L346 271L204 337L118 331Z');
    if(p>.46){
      c.globalAlpha*=ease((p-.46)/.28);
      for(let i=0;i<20;i++){
        const x=224+i*14+8*sin(i*4.7),y=228-(x-222)*.37+15*sin(i*3.5),s=.62+.41*cos(i*17+side);
        at(x,y,s,s);
        dot(9,0,20,'#3e559136',3);
        rect(-1,-14,3,14,deep);
        paint(hue('#10578e','#1f2962'),'M0 -60L-9 -36L-4 -38L-14 -21L-9 -21L-16 -6L1 -10L15 -5L8 -22L13 -20L5 -40L9 -36Z');
        paint(ice,'M0 -60L-8 -38L-2 -45L5 -43ZM-5 -35L-13 -22L-2 -29L6 -26ZM-9 -18L-15 -7L-6 -13L6 -12Z');back()
      }
    }
    back()
  }
  slope(-1);slope(1);
  // Low, colorful expedition tents appear as the clouds disperse.
  if(p>.55){
    at(W*(.5-.088*slide),645-126*p,width,1);
    c.globalAlpha*=ease((p-.55)/.25);
    for(const side of [-1,1]){
      at(0,side*9,side,1);
      paint(hue('#effbff','#9cb5e7'),'M143 61Q161 8 303 -16Q475 -47 517 38L360 98L320 96Z');
      for(let i=0;i<6;i++){
        const x=201+((i*79+(side>0?30:0))%246),y=17+10*i-(x-235)*.09,s=.61+.115*i;
        at(x,y,s);
        dot(4,0,34,'#3667bb77',6);
        paint(i%2?'#f94e3f':'#ffa519','M-30 -4L-13 -29L7 -32L28 -3L11 1Z');
        paint(i%2?'#ff9857':'#ffde45','M7 -32L28 -3L11 1L-8 -1Z');
        paint('#694158','M0 -1L8 -17L16 0Z');
        ribbon('#fffbdf',1.5,'M-30 -5L-13 -29L7 -32L-8 -1M7 -32L28 -3');back()
      }back()
    }back()
  }
  const mist=1-ease((p-.14)/.57);
  if(mist>0)for(let layer=0;layer<2;layer++){
    at(0,0);c.globalAlpha*=mist*(layer?.91:.78);
    repeat(221,d*(.17+layer*.14)+layer*98+t*(6+layer*4),205,(x,i)=>{
      at(x,401+107*layer+36*sin(i*14+layer*3)+160*p,1.03+.19*cos(i*13),.77+.23*sin(i*4));
      paint(grad(-70,80,n?'#9eb4f7':'#fffdf6',n?'#5966bd':'#d7f7ff',n?'#38387700':'#b2e8ff00'),'M0 92Q-212 95 -191 15Q-184 -20 -137 -10Q-91 -75 -21 -38Q26 -126 94 -54Q151 -72 174 -9Q240 89 0 92Z');back()
    });
    back()
  }
  back();return true;
};
})();
