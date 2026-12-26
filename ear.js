// Small, device-local word and short phrase matcher. The only learned data are short
// sequences of quantized spectral features grouped by an adult's chosen label.
(() => {
  'use strict';
  const slot = 'littleRides.voice.v1', rate = 16000, fftSize = 512, bands = 24;
  const width = 13, hop = 240, win = 400;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const err = code => Object.assign(new Error(code), {code});
  const vec = (n,fn) => Float32Array.from({length:n}, (_,i) => fn(i));
  let active = null;

  // Precompute the transform used by the 25 ms log-Mel analysis windows.
  const hann = vec(win, i => .5 - .5*Math.cos(2*Math.PI*i/(win-1)));
  const cos = vec(fftSize/2,i => Math.cos(2*Math.PI*i/fftSize));
  const sin = vec(fftSize/2,i => -Math.sin(2*Math.PI*i/fftSize));
  const rev = Uint16Array.from({length:fftSize}, (_,i) => {
    let r = 0;
    for(let n=fftSize; n>1; n>>=1) { r=(r<<1)|(i&1); i>>=1; }
    return r;
  });
  const edges = vec(bands+2,i=> Math.round((790*Math.pow(7700/790,i/(bands+1)) - 700)*fftSize/rate));
  const dct = Array.from({length:width-1}, (_,k) =>
    vec(bands,i=> Math.sqrt(2/bands)*Math.cos(Math.PI*(i+.5)*(k+1)/bands)));
  function spectrum(real, imag) {
    for(let size=2; size<=fftSize; size*=2) {
      const half=size/2, step=fftSize/size;
      for(let p=0; p<fftSize; p+=size) {
        for(let j=0; j<half; j++) {
          const a=p+j, b=a+half, w=j*step;
          const x=real[b]*cos[w]-imag[b]*sin[w], y=real[b]*sin[w]+imag[b]*cos[w];
          real[b]=real[a]-x; imag[b]=imag[a]-y;
          real[a]+=x; imag[a]+=y;
        }
      }
    }
    for(let i=0; i<=fftSize/2; i++) real[i]=real[i]**2+imag[i]**2;
  }

  function rms(data, begin=0, end=data.length) {
    let e=0;
    for(let i=begin; i<end; i++) e+=data[i]**2;
    return Math.sqrt(e/(end-begin));
  }
  // A short moving-average filter while reducing a 44.1 or 48 kHz mic to 16 kHz.
  function resample(data,sr) {
    const step=sr/rate;
    return vec(Math.floor(data.length/step),i=>{
      const start=i*step, end=start+step;
      let sum=0;
      for(let j=Math.floor(start); j<end && j<data.length; j++) {
        sum+=data[j]*(Math.min(j+1,end)-Math.max(j,start));
      }
      return sum/step;
    });
  }
  // The live detector and the saved feature boundaries use the same room
  // estimate. A single finger tap must not set the threshold for a whole
  // quiet answer. The minimum is still above very low microphone hiss.
  function envelope(levels){
    const sorted=levels.slice().sort((a,b)=>a-b);
    const floor=sorted[Math.floor(sorted.length*.12)];
    let peak=sorted.at(-1);
    if(peak>sorted.at(-4)*4){
      let i=sorted.length-1;
      while(i>0&&sorted[i]>sorted.at(-4)*2)i--;
      peak=sorted[i];
    }
    const gate=Math.max(.00045,peak*.053,floor*2.6);
    return {floor,peak,gate};
  }
  // A tap can cross two overlapping analysis windows. Ignore only an
  // unusually loud, brief impulse isolated *before* the rest of the sound.
  // Preserve onsets next to vowels, and every part of the answer itself.
  function onset(levels,gate,peak){
    const first=levels.findIndex(v=>v>gate);
    if(first<0)return -1;
    let end=first;
    while(levels[end+1]>gate)end++;
    if(end-first>=3||Math.max(...levels.slice(first,end+1))<peak*4)return first;
    const next=levels.findIndex((v,i)=>i>end&&v>gate);
    return next>end+7?next:first;
  }
  const confirmOnly=new WeakSet(),separated=new WeakMap();
  function features(data,sr,checkTail=false) {
    const samples=resample(data,sr);
    try{return analyze(samples,checkTail,true)}finally{samples.fill(0)}
  }
  // A second word may be much quieter than the first. Analyze each sound
  // against its own peak before wiping the input. The side information lives
  // only as long as this turn, never in the saved feature dictionary.
  function splitSounds(samples,levels,peak,floor,checkTail){
    const gate=Math.max(.00036,peak*.004,floor*1.75);
    const spans=[];
    let start=-1,end=-1;
    for(let i=0;i<levels.length;i++){
      if(levels[i]<=gate)continue;
      // Twelve wholly quiet windows, about a fifth of a second. No attempt
      // to cut joined speech or infer a boundary from a learned label.
      if(start<0||i-end>12){
        if(start>=0)spans.push([start,end]);
        start=i;
      }
      end=i;
    }
    if(start<0||!spans.length)return;
    spans.push([start,end]);
    if(checkTail&&end>=levels.length-2)throw err('long');
    if(spans.length>4)return {pieces:[]};
    const pieces=[];
    for(const [first,last] of spans){
      const lo=Math.max(0,first-6),hi=Math.min(levels.length-1,last+6);
      const localPeak=Math.max(...levels.slice(first,last+1));
      const edge=Math.max(.00045,floor*2.6,localPeak*.053);
      if(localPeak<Math.max(.0015,floor*16)||
         levels.slice(first,last+1).filter(v=>v>edge).length<8)return {pieces:[]};
      try{
        const word=analyze(samples.subarray(lo*hop,hi*hop+win),false,false);
        if(confirmOnly.has(word))return {pieces:[]};
        pieces.push(word);
      }catch(e){
        if(!['silent','long'].includes(e.code))throw e;
        return {pieces:[]};
      }
    }
    return {pieces,start:spans[0][0],end};
  }
  function parts(t){
    const clips=separated.get(t);
    if(!clips||clips.length>3)return [];
    return clips.map(word=>word.map(f=>f.slice()));
  }
  function analyze(samples,checkTail,split){
    const levels=[];
    for(let i=0; i+win<=samples.length; i+=hop) levels.push(rms(samples,i,i+win));
    if(levels.length<7) throw err('silent');
    const {peak,floor,gate}=envelope(levels);
    // After verifying at least 90 ms of clear signal, also retain the
    // softer beginnings and endings in a quiet room.
    const edge=Math.max(peak*.053,floor*2.6);
    let first=onset(levels,edge,peak);
    let last=levels.length-1;
    while(last>=0 && levels[last]<=edge) last--;
    if(first<0 || levels.slice(first,last+1).filter(v=>v>gate).length<6) throw err('silent');
    // Never act on or teach a phrase cut off while someone was speaking.
    if(checkTail&&last>=levels.length-2)throw err('long');
    const noisy=peak<floor*16||levels.some(v=>v>peak*4);
    const groups=split&&!noisy?splitSounds(samples,levels,peak,floor,checkTail):null;
    if(groups?.pieces.length){
      // The shared representation of the turn must still include a soft
      // beginning or ending, even if the loudest word set a higher gate.
      first=Math.min(first,groups.start);
      last=Math.max(last,groups.end);
    }
    // A child may leave several gaps while planning the next word. Keep
    // short inputs exactly as before. For longer spans, shorten only very
    // quiet gaps, keeping two frames at each edge. Never truncate the tail
    // to fit a learned example or drop an above-gate speech frame.
    const indices=[],pause=Math.min(gate,Math.max(peak*.025,floor*1.6));
    let quiet=0;
    for(let f=Math.max(0,first-2); f<=Math.min(last+2,levels.length-1); f++){
      quiet=levels[f]<=pause?quiet+1:0;
      if(last-first>200&&quiet>4)indices.splice(-2,1);
      indices.push(f);
    }
    if(indices.length>205)throw err('long');
    const frames=[], re=new Float32Array(fftSize), im=new Float32Array(fftSize);
    const mel=new Float32Array(bands);
    function bandsAt(f,target){
      re.fill(0); im.fill(0);
      for(let i=0; i<win; i++) {
        const t=f*hop+i;
        re[rev[i]]=hann[i]*(samples[t]-.965*(samples[t-1]||0));
      }
      spectrum(re,im);
      for(let b=0; b<bands; b++) {
        const l=edges[b], m=edges[b+1], r=edges[b+2];
        let e=0;
        for(let j=l; j<m; j++) e+=re[j]*(j-l)/(m-l);
        for(let j=m; j<r; j++) e+=re[j]*(r-j)/(r-m);
        target[b]=e/(r-l);
      }
    }
    // Measure the spectrum of steady room noise during this turn only.
    // Sample quiet windows across the clip, never a required calibration
    // pause. Do not alter clean recordings or infer a room from a short gap.
    const power=new Float64Array(bands),noise=new Float64Array(bands);
    if(floor>.004*peak){
      const room=[];
      for(let i=0;i<levels.length;i++)if(levels[i]<=floor*1.15)room.push(i);
      if(room.length>=10){
        const examples=[],count=Math.min(16,room.length);
        for(let i=0;i<count;i++){
          bandsAt(room[Math.floor(i*room.length/count)],power);
          examples.push(power.slice());
        }
        for(let b=0;b<bands;b++){
          const estimates=examples.map(x=>x[b]).sort((a,b)=>a-b);
          noise[b]=estimates[Math.floor(estimates.length*.9)]*1.2;
        }
      }
    }
    for(const f of indices){
      bandsAt(f,power);
      for(let b=0;b<bands;b++)mel[b]=Math.log(Math.max(0,power[b]-noise[b])+.002*peak**2);
      const frame=[Math.max(-4,Math.log(levels[f]/peak))*2];
      for(let k=0; k<dct.length; k++) {
        let v=0;
        for(let i=0; i<bands; i++) v+=mel[i]*dct[k][i];
        frame.push(v*(k===0 ? .58 : k===1 ? .82 : 1));
      }
      frames.push(frame);
    }
    // Mild smoothing and partial cepstral centering for mic/room variation.
    const mean=vec(width,j=>frames.reduce((s,f)=>s+f[j],0)/frames.length);
    const result=frames.map((f,i)=>f.map((x,j)=>{
      const prev=frames[i-1]||f, next=frames[i+1]||f;
      const v=(prev[j]+2*x+next[j])/4-(j===0 ? 0 : mean[j]*.32);
      return clamp(Math.round(v*5),-127,127);
    }));
    // For a weak signal relative to the room, or an input containing a
    // loud click, only point to a picture. No extra data is persisted.
    if(noisy||groups)confirmOnly.add(result);
    if(groups)separated.set(result,groups.pieces);
    return result;
  }

  function valid(t) {
    if(!Array.isArray(t)||t.length<6||t.length>205)return false;
    for(const f of t){
      if(!Array.isArray(f)||f.length!==width)return false;
      for(const x of f)if(!Number.isInteger(x)||Math.abs(x)>127)return false;
    }
    return true;
  }
  function canTeachWhole(t){
    if(!valid(t)||separated.has(t)||confirmOnly.has(t))return false;
    // Joined words can be a personal name for one picture. A detected
    // break, flat signal, or silence must not masquerade as such a name.
    let core=0,changed=false;
    for(const f of t){
      if(f[0]>-26&&f.some((v,k)=>k&&v!==0))core++;
      if(f.some((v,k)=>v!==t[0][k]))changed=true;
    }
    return changed&&core>=4;
  }
  // Only clear gaps from this capture can authorize multiple words.
  // A good match of joined words must never manufacture teaching clips.
  // Cloning keeps later UI edits away from the original pending turn.
  function wordClip(t){
    return canTeachWhole(t)&&t.length>=9&&t.some(f=>f.some((v,k)=>k&&v!==t[0][k]));
  }
  function teachableParts(t){
    if(!valid(t))return [];
    const clips=separated.get(t)??[t];
    if(!clips.length||clips.length>4||!clips.every(wordClip))return [];
    // Do not label indistinguishable sounds as two different words.
    for(let i=1;i<clips.length;i++){
      for(let j=0;j<i;j++)if(distance(clips[i],clips[j])<=.065)return [];
    }
    return clips.map(word=>word.map(f=>f.slice()));
  }
  // The isolated test drive uses the same path with fixed synthetic
  // features. This constructor is absent from the real game's public API.
  function exampleParts(clips){
    if(!Array.isArray(clips)||clips.length<2||clips.length>4||!Array.from(clips).every(wordClip))return null;
    const copy=clips.map(t=>t.map(f=>f.slice())),turn=copy.flat();
    if(!valid(turn))return null;
    separated.set(turn,copy);
    confirmOnly.add(turn);
    return turn;
  }

  // Banded, symmetric dynamic time warping. The cost of a diagonal move
  // accounts for both frames so paths of different lengths are comparable.
  function distance(a,b) {
    const n=a.length,m=b.length, length=Math.abs(Math.log(n/m));
    if(length>1) return Infinity;
    return warp(a,b)[m]/(n+m)+.25*length;
  }
  // When the endpoint is unknown, return all possible end costs in one
  // pass. The usual band applies only when both lengths are known.
  function warp(a,b,end,trace) {
    const n=a.length,m=end??b.length;
    let p=new Float32Array(m+1).fill(Infinity), c=new Float32Array(m+1);
    p[0]=0;
    for(let i=1; i<=n; i++) {
      c.fill(Infinity);
      const center=m*i/n, band=end ? m : .25*m+2;
      for(let j=Math.max(1,Math.ceil(center-band)); j<=Math.min(m,center+band); j++) {
        let d=0;
        for(let k=0; k<width; k++) d+=(a[i-1][k]-b[j-1][k])**2;
        const cost=Math.sqrt(d/width)/5;
        const diagonal=p[j-1]+2*cost,repeat=Math.min(c[j-1],p[j])+.24+cost;
        c[j]=Math.min(diagonal,repeat);
        if(trace)trace[(i-1)*m+j-1]=diagonal<=repeat?3:c[j-1]<p[j]?2:1;
      }
      [p,c]=[c,p];
    }
    return p;
  }
  // Preserve the v1 dictionary. Keep distinct pronunciations when several
  // examples are similar, and let new ones gradually replace older ones.
  const limit=6;
  function retain(refs,t) {
    const next=refs.concat([t.map(f=>f.slice())]);
    if(next.length<=limit)return next;
    // If there is a near duplicate, retire the older member of that pair.
    // With six very different examples, favor the most recent six.
    let cut=0, nearest=.82;
    for(let i=0;i<next.length-1;i++){
      for(let j=i+1;j<next.length;j++){
        const d=distance(next[i],next[j]);
        if(d<nearest){nearest=d;cut=i}
      }
    }
    next.splice(cut,1);
    return next;
  }
  // The second slot contains only outcomes of fresh, explicitly labelled
  // attempts. A failed match asks for help instead of teaching itself.
  const words=new Map(), checks=new Map(), checkSlot='littleRides.checks.v1';
  // The two v1 stores above stay readable by earlier installations. The
  // optional third store only contains recent, confirmed mix-ups between
  // built-in picture IDs. Never put a transcript, recipe or game ID in it.
  const pairSlot='littleRides.confusions.v1', windowSize=24;
  const pictureIds=new Set(('car mine coaster truck mud crush stunt bigTires huge flip bounce splash boat bayou oval ditch sunset stars boost red blue purple teal mixed star gem pop jump big little sun moon fast slow build play again '+
    'island snow meadow canyon everest ask_idea ask_what ask_how ask_why adventures yeti bunny dragon invent shelf pickup tunnel monsters '+
    'button start middle end none party shield swapSky speed bigJump moreMeanies fasterCar fastRide yes no more turbo hills weather scenery '+
    'paint tricks fun story joke surprise chest cave boots socks skates magicKey moonRide noMeanies littleJump bye colors location mountains '+
    'air glider racer loop roll glide drop hammer ridge coast isles purplePaint fxSuggest fxRecap fxWhy fxAgain fxSnow fxSky fxFly fxStory fxJoke '+
    'cur_lift cur_falling cur_wind cur_clouds cur_islands cur_sunset cur_muddy cur_tire cur_rainbow cur_float cur_wave cur_gator cur_croc cur_bayou cur_boatwake cur_moon cur_snow cur_next cur_make cur_dragon cur_dino cur_sea cur_fast cur_gravity cur_fly cur_car cur_coaster cur_mine cur_star cur_mountain cur_flakes cur_night cur_moonlight cur_blue').split(' '));
  const pairOK=(a,b)=>a!==b&&pictureIds.has(a)&&pictureIds.has(b);
  // Each entry is [wrong guess, intended picture, age in lessons, clean
  // confirmations]. These counters describe Fox's mistakes, not the child.
  let misses=[], lastLesson=null;
  function confusions(){
    const groups=new Map();
    for(const [guess,actual] of misses){
      const key=guess+'-'+actual;
      if(!groups.has(key))groups.set(key,{guess,actual,count:0});
      groups.get(key).count++;
    }
    return [...groups.values()].sort((a,b)=>b.count-a.count);
  }
  function updateMisses(actual,t,outcome,guess){
    // Check a proposed miss against the full learned vocabulary BEFORE
    // including the new sample. A partial match or a guess supplied by
    // a caller alone must never create a difficulty record.
    const candidate=pairOK(guess,actual)&&words.has(guess)&&(outcome==='s'||outcome==null);
    const prediction=candidate?match(t):null;
    const wrong=prediction?.strong&&prediction.key===guess;
    if(!misses.length&&!wrong)return;
    const right=outcome==='m'&&(!guess||guess===actual);
    const next=[];
    for(const [a,b,age,clean] of misses){
      let hits=clean;
      // Correctly recognizing a Car tells us little about whether Fox
      // still calls a Mine ride a Car. Wait for the intended picture.
      if(actual===b)hits=right?clean+1:0;
      // Retire the pair after two fresh correct confirmations or when
      // the original mix-up leaves the recent window. A replay or a
      // screen navigation cannot be a confirmation.
      if(age+1<windowSize&&hits<2)next.push([a,b,age+1,hits]);
    }
    if(wrong)next.push([guess,actual,0,0]);
    misses=next;
  }
  function restore() {
    words.clear();checks.clear();misses=[];lastLesson=null;
    try {
      for(const [key,examples] of JSON.parse(localStorage.getItem(slot)||'[]')) {
        if(typeof key==='string' && Array.isArray(examples)){
          const accepted=examples.filter(valid).slice(-limit);
          if(accepted.length)words.set(key,accepted);
        }
      }
    }catch{}
    try{
      for(const [key,results] of JSON.parse(localStorage.getItem(checkSlot)||'[]')){
        if(words.has(key)&&typeof results==='string'&&/^[ms?]{1,6}$/.test(results))checks.set(key,results);
      }
    }catch{}
    try{
      const entries=JSON.parse(localStorage.getItem(pairSlot)||'[]');
      if(Array.isArray(entries))misses=entries.slice(-windowSize).filter(row=>{
        if(!Array.isArray(row)||row.length!==4)return false;
        const [a,b,age,clean]=row;
        return pairOK(a,b)&&words.has(a)&&words.has(b)&&Number.isInteger(age)&&age>=0&&age<windowSize&&(clean===0||clean===1);
      });
    }catch{}
  }
  restore();
  if(!window.foxTestDrive)window.addEventListener('storage',event=>{
    if(event.key===slot||event.key===checkSlot||event.key===pairSlot||event.key===null) restore();
  });
  function saveMap(key,map){
    try{
      if(map.size)localStorage.setItem(key,JSON.stringify([...map]));
      else localStorage.removeItem(key);
      return true;
    }catch{return false}
  }
  function persist(){
    const patterns=saveMap(slot,words),outcomes=saveMap(checkSlot,checks);
    try{
      if(misses.length)localStorage.setItem(pairSlot,JSON.stringify(misses));
      else localStorage.removeItem(pairSlot);
    }catch{return false}
    return patterns&&outcomes;
  }
  function learn(key,t) {
    if(typeof key!=='string'||!key||!valid(t))return false;
    lastLesson=null;
    words.set(key,retain(words.get(key)||[],t));
    return persist();
  }
  // All patterns share a single dictionary write. If the device refuses
  // the separate progress or confusion writes, retain the complete group
  // in memory and try to restore the old on-disk values as a set.
  function persistGroup(){
    let prior;
    try{prior=[slot,checkSlot,pairSlot].map(key=>[key,localStorage.getItem(key)])}
    catch{return false}
    if(persist())return true;
    for(const [key,value] of prior){
      try{
        if(value===localStorage.getItem(key))continue;
        if(value==null)localStorage.removeItem(key);else localStorage.setItem(key,value);
      }catch{}
    }
    return false;
  }
  function applyLessons(rows,group=false){
    const previous=rows.map(({key})=>({key,patterns:words.get(key),results:checks.get(key)}));
    lastLesson={previous,misses,group,ticket:Object.freeze({})};
    // Evaluate the guesses before adding any of the new sound patterns.
    for(const {key,t,outcome,guess} of rows)updateMisses(key,t,outcome,guess);
    for(const {key,t,outcome} of rows){
      if(['m','s','?'].includes(outcome))checks.set(key,((checks.get(key)||'')+outcome).slice(-6));
      words.set(key,retain(words.get(key)||[],t));
    }
    return group?persistGroup():persist();
  }
  function lesson(key,t,outcome,guess){
    if(typeof key!=='string'||!key||!valid(t))return false;
    return applyLessons([{key,t,outcome,guess}]);
  }
  function lessonGroup(rows){
    if(!Array.isArray(rows)||!rows.length||rows.length>4)return false;
    const keys=new Set(),clips=new Set();
    for(const row of rows){
      if(!row||!guestLabels.has(row.key)||!wordClip(row.t)||keys.has(row.key)||clips.has(row.t)||
          (row.outcome!=null&&!['m','s','?'].includes(row.outcome))||
          (row.guess!=null&&!pictureIds.has(row.guess)))return false;
      for(const clip of clips)if(distance(clip,row.t)<=.065)return false;
      keys.add(row.key);clips.add(row.t);
    }
    return applyLessons(rows,true);
  }
  function undoLesson(){
    if(!lastLesson)return false;
    for(const {key,patterns,results} of lastLesson.previous){
      if(patterns)words.set(key,patterns);else words.delete(key);
      if(results)checks.set(key,results);else checks.delete(key);
    }
    misses=lastLesson.misses;
    const group=lastLesson.group;
    lastLesson=null;
    return group?persistGroup():persist();
  }
  function report(key){
    const log=checks.get(key)||'';
    return {tries:log.length,matched:log.split('m').length-1,unsure:log.split('?').length-1};
  }
  function needsHelp(key) {
    if((checks.get(key)||'').slice(-3).replaceAll('m','').length>=2)return true;
    // Check both sides. If Fox keeps calling Mine a Car, a clean history
    // of actual Car examples cannot justify an automatic Car selection.
    let count=0;
    for(const [a,b] of misses)if((key===a||key===b)&&++count>=2)return true;
    return false;
  }
  function forget(key) {
    lastLesson=null;
    if(key===undefined){words.clear();checks.clear();misses=[]}
    else{
      words.delete(key);checks.delete(key);
      misses=misses.filter(([a,b])=>a!==key&&b!==key);
    }
    return persist();
  }
  const refShapes=new WeakMap();
  function shape(t,isReference=false){
    if(isReference&&refShapes.has(t))return refShapes.get(t);
    // Trim long pauses, keep consonant edges. Estimate room/voice offset
    // on the high-energy core of the word, separate from pause frames.
    const short=t.filter((f,i)=>i<2||i>=t.length-2||f[0]>-26||
      t[i-1][0]>-26||t[i+1][0]>-26||t[i-2][0]>-26||t[i+2][0]>-26);
    const main=short.filter(f=>f[0]>-21);
    if(main.length<5||!t.some(f=>f[0]<-15))return t;
    const mean=vec(width,j=>main.reduce((s,f)=>s+f[j],0)/main.length);
    const out=short.map(f=>f.map((x,j)=>j===0 ? x : (x-mean[j]*.70)*(f[0]<-23?.60:1)));
    if(isReference)refShapes.set(t,out);
    return out;
  }

  // If the literal comparison failed, compare the shape again after
  // reducing sustained quiet gaps and steady mic coloration. This pass
  // cannot start actions or trigger follow-up listening. Require agreement
  // with a second example and separation from all other learned words.
  function suggest(t,visible) {
    if(![...visible].some(k=>words.get(k)?.length>=2))return null;
    const sample=shape(t);
    if(sample===t)return null;
    const [best,other]=rank(sample,visible,true);
    if(!best||best.d>.78||!(best.next<=.94))return null;
    // Two copies of exactly the same reference do not corroborate a guess.
    const close=words.get(best.key).filter(r=>distance(sample,shape(r,true))<=.94);
    if(!close.slice(1).some(r=>distance(r,close[0])>.01))return null;
    const margin=best.d*1.24+.08;
    if(other&&other.d<=margin)return null;
    const others=[...words.keys()].filter(k=>!visible.has(k));
    if(rank(sample,others,true).some(r=>r.nearest<=best.d*1.06+.03))return null;
    return {key:best.key,score:clamp(1-best.d/2.8,0,1),strong:false};
  }
  function rank(t,keys,shaped=false) {
    return rankIn(words,t,keys,shaped);
  }
  function rankIn(bank,t,keys,shaped=false) {
    const results=[];
    for(const key of new Set(keys)) {
      const refs=bank.get(key);
      if(!refs?.length) continue;
      const ds=refs.map(r=>distance(t,shaped?shape(r,true):r)).sort((a,b)=>a-b);
      const d=ds[0]+(ds.length>1 ? .22*Math.min(.65,ds[1]-ds[0]) : 0);
      if(Number.isFinite(d)) results.push({key,d,nearest:ds[0],next:ds[1],n:refs.length});
    }
    return results.sort((a,b)=>a.d-b.d);
  }

  // A grown-up demonstrating phrases has a separate, short-lived memory.
  // Its only output is a proposed picture. No progress counters, outcomes,
  // microphone, automatic actions or storage methods are available here.
  const guestLabels=new Set(('car truck coaster mine boat air red blue purplePaint fast slow sun moon sunset '+
    'island snow everest meadow canyon button star gem tunnel jump party speed shield swapSky glider racer '+
    'ridge coast isles bayou ditch oval mud crush stunt flip bounce splash dragon bunny yeti boost stars '+
    'loop hammer roll drop glide').split(' '));
  function guest(){
    const bank=new Map();
    function wipe(t){for(const f of t)f.fill(0)}
    function learn(key,t){
      if(!guestLabels.has(key)||!canTeachWhole(t))return false;
      const refs=bank.get(key)||[];
      refs.push(t.map(f=>f.slice()));
      if(refs.length>2)wipe(refs.shift());
      bank.set(key,refs);
      return true;
    }
    function match(t,keys){
      if(!bank.size||!canTeachWhole(t)||!keys||typeof keys==='string'||typeof keys[Symbol.iterator]!=='function')return null;
      const visible=new Set();
      let count=0;
      for(const key of keys){
        if(++count>64||!guestLabels.has(key))return null;
        visible.add(key);
      }
      if(!visible.size)return null;
      // Hidden alternatives can veto a near tie but can never appear.
      const [best,...rest]=rankIn(bank,t,bank.keys());
      if(!best||!visible.has(best.key)||best.d>(best.n===1?.62:.76))return null;
      if(rest.some(r=>r.nearest<=best.d*1.17+.065))return null;
      return {key:best.key};
    }
    function clear(){
      for(const refs of bank.values())for(const t of refs)wipe(t);
      bank.clear();
    }
    return Object.freeze({learn,match,clear});
  }
  // Supervised phrase shortcuts for a device without local dictation.
  // These are five meanings assigned by an adult, not a speech transcript
  // or speaker identity. The bank never consults or writes a child's words.
  function parentPhrases(){
    const ids=new Set(['jump','boat','plane','yes','no']),bank=new Map();
    let used=new WeakSet();
    const count=id=>bank.get(id)?.length||0;
    function pieces(t){
      if(!valid(t))return null;
      // An empty split marks damage, too many gaps or a discarded syllable.
      // Keep every clear part in order. Comparing the pieces separately
      // tolerates a different pause length without swallowing a soft word.
      const clips=separated.get(t)??[t];
      if(!clips.length||clips.length>4)return null;
      for(const word of clips){
        if(!canTeachWhole(word)||word.length<9||
          !word.some(f=>f.some((v,k)=>k&&v!==word[0][k])))return null;
      }
      return clips;
    }
    function score(a,b){
      if(a.length!==b.length)return Infinity;
      let worst=0;
      for(let i=0;i<a.length;i++){
        const x=a[i],y=b[i];
        if(Math.max(x.length,y.length)>1.5*Math.min(x.length,y.length))return Infinity;
        worst=Math.max(worst,distance(x,y));
      }
      return worst;
    }
    // A changed syllable can disappear into the average of a long phrase.
    // Check local coverage in both directions over the complete alignment.
    const supported=(x,y)=>x.every((word,i)=>locallySupported(word,y[i]));
    function add(id,t){
      if(!ids.has(id)||count(id)>=2||used.has(t))return false;
      const input=pieces(t);
      if(!input)return false;
      const refs=bank.get(id)||[];
      if(refs.length&&(score(input,refs[0])>.48||!supported(input,refs[0])))return false;
      for(const [other,examples] of bank){
        if(other!==id&&examples.some(r=>score(input,r)<=.66))return false;
      }
      refs.push(input.map(word=>word.map(f=>f.slice())));
      bank.set(id,refs);used.add(t);return true;
    }
    function match(t){
      const input=pieces(t);
      if(!input)return null;
      const ranked=[];
      for(const [id,refs] of bank){
        const ds=refs.map(r=>score(input,r)).sort((a,b)=>a-b);
        if(Number.isFinite(ds[0]))ranked.push({id,near:ds[0],far:ds[1]});
      }
      const [best,next]=ranked.sort((a,b)=>a.near-b.near);
      // A single example may veto a close decision but never make one.
      if(!best||!(best.far<=.48)||best.near>(best.id==='yes' ? .33 : .37)||
         next&&next.near<=best.far*1.23+.08)return null;
      return bank.get(best.id).every(r=>supported(input,r))?best.id:null;
    }
    function clear(){
      for(const refs of bank.values())for(const example of refs)
        for(const word of example)for(const frame of word)frame.fill(0);
      bank.clear();used=new WeakSet();
    }
    return Object.freeze({add,count,match,clear});
  }
  // UI hints only. Never turn a close call into an automatic action.
  // Do not show a pair if three choices tie or a hidden word fits better.
  function candidates(t,keys) {
    if(!valid(t)||!keys||typeof keys==='string'||typeof keys[Symbol.iterator]!=='function')return [];
    const visible=new Set(keys);
    const ranked=rank(t,visible);
    const best=ranked[0];
    if(!best||best.d>.96)return [];
    const near=ranked.filter(r=>r.d<=1.02&&(r.d<=best.d*1.13+.04||r.nearest<=best.nearest*1.13+.04));
    if(near.length>2)return [];
    const others=[...words.keys()].filter(k=>!visible.has(k));
    if(rank(t,others).some(r=>r.d<best.d*.93||r.nearest<best.nearest*.93))return [];
    return near.map(r=>r.key);
  }
  // A word-wide average can bury an unfamiliar consonant or syllable
  // inside a long familiar vowel. On the same ordered alignment as the
  // word score, check each side for a short region with no close match.
  // Looking both ways protects against added AND missing sounds. The
  // extra check can only downgrade an action to a question.
  function locallySupported(a,b){
    const n=a.length,m=b.length,length=Math.abs(Math.log(n/m));
    if(length>1)return false;
    const trace=new Uint8Array(n*m);
    if(warp(a,b,undefined,trace)[m]/(n+m)+.25*length>.56)return false;
    const x=new Float32Array(n).fill(Infinity),y=new Float32Array(m).fill(Infinity);
    let i=n-1,j=m-1;
    while(i>=0&&j>=0){
      let d=0;
      for(let k=0;k<width;k++)d+=(a[i][k]-b[j][k])**2;
      const square=d/(width*25);
      x[i]=Math.min(x[i],square);y[j]=Math.min(y[j],square);
      const step=trace[i*m+j];
      if(!step)return false;
      if(step&1)i--;
      if(step&2)j--;
    }
    // Three overlapping 25 ms frames span about 55 ms. Compare their
    // combined RMS so a sharp, brief contrast is still detectable.
    for(const v of [x,y])for(let i=2;i<v.length;i++){
      if(v[i]+v[i-1]+v[i-2]>3*.8**2)return false;
    }
    return true;
  }
  function match(t,keys=words.keys()) {
    if(!valid(t)) return null;
    const visible=new Set(keys);
    const [best,...othersVisible]=rank(t,visible);
    const clips=separated.get(t);
    // A shape-only rescue can trim a quiet word away. Prefer a complete
    // taught phrase, or let the sequence matcher examine every part.
    if(!best || best.d>(best.n===1 ? .96 : 1.025)) return clips?null:suggest(t,visible);
    if(clips?.some(c=>words.get(best.key).some(r=>distance(c,r)<=best.d*1.17+.065)))return null;
    // Unequal numbers of examples can change the weighted score. Refuse
    // a raw tie even if one word has more examples than its competitor.
    if(othersVisible.some(v=>v.d<best.d*1.13+.04||v.nearest<=best.nearest*1.13+.04))return null;
    // Only act on strong matches. In particular, a word learned on a
    // different screen can veto a guess, but can never run an action here.
    // Soundalikes can still make useful suggestions. Only the clearest
    // matches to a label with two confirmed examples can act on their own.
    // A close rhyme can resemble a new word. Start with a narrow band.
    // Only three fresh, human-confirmed matches and support from another
    // example can widen it. A correction or uncertainty closes it again.
    const practiced=best.n>=4&&checks.get(best.key)?.endsWith('mmm')&&best.next<=.56;
    // A newly taught word has few examples of its consonants. Until a
    // fresh tap has verified Fox's prediction, keep more rhymes as hints.
    const confirmed=checks.get(best.key)?.endsWith('m');
    const threshold=practiced?.50:confirmed?.42:.32;
    let strong=!confirmOnly.has(t)&&best.n>=2&&!needsHelp(best.key)&&best.d<=threshold;
    const others=[...words.keys()].filter(k=>!visible.has(k));
    for(const outside of rank(t,others)){
      if(outside.d<best.d*.93||outside.nearest<best.nearest*.93)return null;
      if(outside.d<=best.d*1.06+.025||outside.nearest<=best.nearest*1.06+.025)strong=false;
    }
    if(strong)strong=words.get(best.key).some(r=>locallySupported(t,r));
    return {key:best.key,score:clamp(1-best.d/2.8,0,1),strong};
  }

  // A forward pass scores the first word up to every possible boundary.
  // A reversed pass scores the last word from that point to the very end.
  // Neither pass can silently discard an inconvenient syllable.
  function edgeCosts(t,refs,reverse) {
    const costs=new Float32Array(t.length+1).fill(Infinity);
    for(const ref of refs){
      const n=ref.length, lo=Math.max(6,Math.ceil(n*.4));
      const hi=Math.min(t.length-6,Math.floor(n*1.86));
      if(lo>hi)continue;
      // Joined words can lose the fade into silence at their shared edge.
      // Only allow this shorter reference where speech actually continues.
      const base=reverse ? ref.slice().reverse() : ref;
      let cut=n;
      while(cut>Math.max(6,n-5)&&base[cut-1][0]<-14)cut--;
      const row=warp(base,t,hi);
      const connected=cut<n ? warp(base.slice(0,cut),t,hi) : null;
      for(let j=lo;j<=hi;j++){
        let d=row[j]/(n+j)+.22*Math.abs(Math.log(j/n));
        if(connected&&t[j-1][0]>-14&&t[j][0]>-14){
          const comp=connected[j]/(cut+j)+.22*Math.abs(Math.log(j/cut))+.04;
          d=Math.min(d,comp);
        }
        costs[j]=Math.min(costs[j],d);
      }
    }
    return costs;
  }

  // A pause can be long, or absent. Shorten the quiet center of a pause,
  // keeping its edges. Keep every speech frame in the alignment.
  function rankPairs(t,pairs) {
    const parts=t.filter((f,i)=>i<2 || i>=t.length-2 || f[0]>-34 ||
      t[i-1][0]>-34 || t[i+1][0]>-34 || t[i-2][0]>-34 || t[i+2][0]>-34);
    const backwards=parts.slice().reverse();
    const left=new Map(),right=new Map(),results=[];
    for(const {key,parts:[a,b]} of pairs){
      if(!left.has(a))left.set(a,edgeCosts(parts,words.get(a),false));
      if(!right.has(b))right.set(b,edgeCosts(backwards,words.get(b),true));
      const first=left.get(a),last=right.get(b);
      let d=Infinity,weak=Infinity;
      for(let i=6;i<=parts.length-6;i++){
        const p=first[i],q=last[parts.length-i];
        const worst=Math.max(p,q),score=.4*(p+q)+.2*worst;
        if(score<d){d=score;weak=worst}
      }
      if(Number.isFinite(d))results.push({key,d,weak});
    }
    return results.sort((a,b)=>a.d-b.d);
  }

  // Use only actions offered during this turn. A directly taught phrase
  // works even if its component words have never been taught. A phrase
  // pieced together from two words is always a suggestion for confirmation.
  function matchPhrase(t,choices) {
    if(!valid(t)||!Array.isArray(choices))return null;
    const visible=new Set(), pairs=[];
    for(const choice of choices){
      const key=typeof choice==='string'?choice:choice?.key;
      if(typeof key!=='string'||!key)continue;
      visible.add(key);
      const parts=choice.parts;
      if(Array.isArray(parts)&&parts.length===2&&words.has(parts[0])&&words.has(parts[1])){
        pairs.push({key,parts});
      }
    }
    if(!visible.size)return null;
    let direct=match(t,visible);
    if(t.length<12||!pairs.length)return direct;
    if(separated.has(t)){
      const labels=new Set(pairs.flatMap(r=>r.parts));
      const split=pausedSequence(t,labels,true);
      if(!split||split.parts.length!==2)return direct;
      const same=pairs.filter(r=>r.parts.every((k,i)=>k===split.parts[i]));
      if(!same.length||same.some(r=>r.key!==same[0].key))return null;
      return {key:same[0].key,score:split.score,strong:false,composed:true};
    }
    const [best,...others]=rankPairs(t,pairs);
    if(!best||best.d>1.12)return direct;
    const directD=direct ? (1-direct.score)*2.8 : Infinity;
    // A long utterance can sound very much like its final word. For
    // example, "moon mine" can resemble a drawn-out "mine". Never start
    // that ride on a partial match when both components fit the input.
    const possiblePair=direct&&pairs.some(q=>q.key===best.key&&q.parts.includes(direct.key))&&
      t.length>1.5*Math.max(...words.get(direct.key).map(ref=>ref.length));
    if(possiblePair)direct={...direct,strong:false};
    const askBoth=possiblePair&&best.d<=.93&&best.weak<=1.08&&best.d<=directD+.20;
    if(!askBoth&&directD*1.13+.04<best.d)return direct;
    const margin=best.d*1.13+.04;
    if(others.some(r=>r.key!==best.key && r.d<=margin))return null;
    if(direct?.key===best.key && directD<=margin)return direct;
    if(best.d>.96||best.weak>1.08)return null;
    for(const r of rank(t,visible)){
      if(askBoth&&r.key===direct.key)continue;
      if(r.key!==best.key && r.nearest<=margin)return null;
    }
    const outside=[...words.keys()].filter(k=>!visible.has(k));
    if(rank(t,outside).some(r=>r.nearest<=best.d*.93))return null;
    return {key:best.key,score:clamp(1-best.d/2.8,0,1),strong:false,composed:true};
  }

  // An exact lower bound speeds up veto checks. Every alignment pays
  // for each input frame at least once plus the unavoidable length gap.
  // Only skip comparisons that cannot possibly tie the selected example.
  function competes(a,b,max){
    const n=a.length,m=b.length,penalty=Math.abs(Math.log(n/m));
    if(penalty>1)return false;
    let budget=(max-.25*penalty)*(n+m)-.24*Math.abs(m-n)+.001;
    for(let i=1;i<=n;i++){
      if(budget<0)return false;
      const mid=m*i/n,band=.25*m+2,hi=Math.min(m,Math.floor(mid+band));
      let min=Infinity;
      for(let j=Math.max(1,Math.ceil(mid-band));j<=hi;j++){
        let d=0;
        for(let k=0;k<width;k++)d+=(a[i-1][k]-b[j-1][k])**2;
        if(d<min)min=d;
      }
      budget-=Math.sqrt(min/width)/5;
    }
    return budget>=0&&distance(a,b)<=max;
  }

  // Re-check each pause-delimited sound at its own level. An unrecognized
  // or out-of-context word vetoes the whole suggestion. In particular a
  // quiet middle word must never disappear into a louder two-word idea.
  function pausedSequence(t,visible,withScore=false){
    const clips=separated.get(t);
    if(clips.length<2)return null;
    const parts=[];
    let worst=0,frames=0;
    for(const list of words.values())for(const r of list)frames+=r.length;
    if(frames*(t.length+clips.reduce((n,r)=>n+r.length,0))>6000000)return null;
    for(const clip of clips){
      const [best,...rest]=rank(clip,words.keys());
      if(!best||!visible.has(best.key)||needsHelp(best.key)||parts.includes(best.key))return null;
      if(best.d>.76||best.d>.57&&!(best.next<=.98))return null;
      if(rest.some(r=>r.nearest<=best.d*1.17+.065))return null;
      parts.push(best.key);
      worst=Math.max(worst,best.d);
    }
    // A directly learned longer sound takes priority over reconstructed
    // ones. Check even phrases and saved games hidden from this screen.
    for(const list of words.values())if(list.some(r=>competes(t,r,worst*1.15+.085)))return null;
    return {parts,strong:false,composed:true,...(withScore?{score:1-worst/2.8}:{})};
  }

  // Match a short run of familiar sounds in the speaker’s order. This is
  // only evidence for a question. It can never teach, open a ride or edit it.
  // A path begins at 0, consumes every non-pause frame, and ends at N.
  function matchSequence(t,keys){
    if(!valid(t)||t.length<12||!keys||typeof keys==='string'||typeof keys[Symbol.iterator]!=='function')return null;
    const visible=new Set();
    for(const key of keys){
      if(typeof key!=='string'||!key)return null;
      visible.add(key);
      // Membership is a filter, not the search space. The actual cost is
      // bounded below by the reference frame budget, including hidden words.
      if(visible.size>112)return null;
    }
    if(visible.size<2)return null;
    if(separated.has(t))return pausedSequence(t,visible);
    // Energy is log RMS relative to the loudest frame, in tenths. Only
    // discard near-silence, not low-energy syllables between loud words.
    const keep=f=>f[0]>-30;
    const speech=t.filter(keep);
    if(speech.length<12||!speech.some(f=>f[0]>-14))return null;
    const refs=[],inventory=[],learned=new Set();
    let total=0,cells=0;
    for(const [key,list] of words){
      for(const raw of list){
        const frames=raw.filter(keep);
        if(frames.length<6)continue;
        inventory.push({key,frames});
        // Include out-of-context sounds as vetoes during segmentation.
        // Otherwise "fast red car" could be compressed into "fast car"
        // on a screen where red isn't one of the choices.
        if(frames.length<=(speech.length-6)*2){
          if(visible.has(key))learned.add(key);
          refs.push({key,frames});total+=frames.length;
        }
        cells+=frames.length*speech.length;
        // Keep the extra work for a suggestion bounded even with an
        // unusually large local library. Do not omit unseen vetoes.
        if(cells>6000000)return null;
      }
    }
    if(learned.size<2)return null;
    // Cache frame distances for the alignment passes in one small scratch
    // matrix per example. Use full-rate verification on the selected path.
    const stride=Math.min(4,Math.ceil(Math.sqrt(total*speech.length/285000)));
    const thin=(_,i)=>i%stride===0;
    const x=speech.filter(thin),n=x.length;
    for(const ref of refs){
      const y=ref.frames.filter(thin);
      ref.m=y.length;
      ref.costs=new Float32Array(y.length*n);
      let pos=0;
      for(const a of y)for(const b of x){
        let d=0;
        for(let k=0;k<width;k++)d+=(a[k]-b[k])**2;
        ref.costs[pos++]=Math.sqrt(d/width)/5;
      }
    }
    // One dynamic-programming layer per word. Seed each example from
    // all reachable ends of the preceding layer, rather than enumerating
    // every possible ordering. Preserve the winning split for verification.
    let prior=[{cost:0,parts:[],ends:[],samples:[]}],solutions=[];
    let row=new Float64Array(n+1),next=row.slice(),from=new Int16Array(n+1),start=from.slice();
    const min=Math.ceil(6/stride);
    // A fifth word may veto an overlong utterance, but is never returned.
    for(let count=1;count<=5;count++){
      const paths=[];
      for(const {key,m,costs,frames} of refs){
        for(let j=0;j<=n;j++){row[j]=prior[j]?2*prior[j].cost:Infinity;from[j]=j}
        let pos=0;
        for(let i=0;i<m;i++){
          next[0]=Infinity;
          for(let j=1;j<=n;j++){
            const d=costs[pos++];
            let cost=row[j-1]+2*d,q=from[j-1];
            if(i&&row[j]+d+.24<cost){cost=row[j]+d+.24;q=from[j]}
            if(next[j-1]+d+.24<cost){cost=next[j-1]+d+.24;q=start[j-1]}
            next[j]=cost;start[j]=q;
          }
          [row,next]=[next,row];[from,start]=[start,from];
        }
        for(let j=count*min;j<=n;j++){
          const q=from[j],len=j-q,base=prior[q];
          if(!base||len<min||len*2<m||len>m*2)continue;
          const d=(row[j]-2*base.cost)/(len+m)+.22*Math.abs(Math.log(len/m));
          if(d>1.1)continue;
          const cost=base.cost+len*d+.56/stride;
          if(!paths[j]||cost<paths[j].cost){
            paths[j]={cost,parts:[...base.parts,key],samples:[...base.samples,frames],ends:[...base.ends,Math.min(j*stride,speech.length)]};
          }
        }
      }
      if(!paths.length)break;
      if(paths[n])solutions.push(paths[n]);
      prior=paths;
    }
    solutions.sort((a,b)=>a.cost-b.cost);
    const [best,rival]=solutions;
    if(!best||best.parts.length<2||best.parts.length>4||
      best.parts.some(k=>!visible.has(k)||needsHelp(k))||new Set(best.parts).size!==best.parts.length)return null;
    if(rival&&rival.cost<=best.cost*1.10+.03*n)return null;

    // Downsampling can place the very first frame of one sound at the
    // end of another. Refine the boundaries at the original frame rate.
    if(stride>1)for(let i=0;i<best.ends.length-1;i++){
      const left=best.ends[i-1]||0,right=best.ends[i+1],cut=best.ends[i];
      let cost=Infinity;
      for(let j=Math.max(left+6,cut-stride);j<=Math.min(cut+stride,right-6);j++){
        const d=distance(speech.slice(left,j),best.samples[i])+distance(speech.slice(j,right),best.samples[i+1]);
        if(d<cost){cost=d;best.ends[i]=j}
      }
    }

    // Recheck each proposed segment against the entire vocabulary, even
    // sounds that belong to another game. A soundalike vetoes a suggestion.
    const mean=frames=>vec(width,k=>frames.reduce((s,f)=>s+f[k],0)/frames.length);
    const overall=mean(speech);
    let begin=0,score=0;
    for(let i=0;i<best.parts.length;i++){
      const key=best.parts[i],end=best.ends[i];
      const part=speech.slice(begin,end);
      begin=end;
      if(part.length<6||!part.some(f=>f[0]>-21&&f.some((v,k)=>k>0&&v!==0)))return null;
      // A spoken phrase has a shared peak and mean. Recreate the partial
      // centering of a word recorded on its own, keeping the raw comparison.
      const local=mean(part),peak=Math.max(...part.map(f=>f[0]));
      const centered=peak<=0?part.map(f=>f.map((v,k)=>k?v-.32*(local[k]-overall[k]):v-peak)):null;
      let first=Infinity,second=Infinity,reference;
      for(const ref of inventory){
        if(ref.key!==key)continue;
        let d=distance(part,ref.frames);
        if(centered)d=Math.min(d,distance(centered,ref.frames));
        if(d<first){second=first;first=d;reference=ref.frames}
        else second=Math.min(second,d);
      }
      if(first>.86||(first>.64&&second>1.0))return null;
      const margin=first*1.17+.065;
      if(inventory.some(r=>r.key!==key&&(competes(part,r.frames,margin)||
        centered&&competes(centered,r.frames,margin))))return null;
      // A low average must not conceal an extra syllable or a burst
      // of unrelated sound within an otherwise familiar utterance.
      for(const frame of part){
        if(!reference.some(r=>{
          let d=0;
          for(let k=0;k<width;k++)d+=(frame[k]-r[k])**2;
          return d<=width*100;
        }))return null;
      }
      score+=first*part.length;
    }
    score/=speech.length;
    if(score>.78)return null;
    // A familiar full phrase (including a personal name) outranks a split.
    if(inventory.some(r=>competes(speech,r.frames,score*1.15+.085)))return null;
    return {parts:best.parts,strong:false,composed:true};
  }

  // Match a *new* arrangement of familiar game words. This path can
  // suggest a preview, never execute a command or provide teaching cuts.
  // Restrict proposals to content labels while keeping *all* stored
  // references (including commands and entire games) as competing vetoes.
  function wordChain(t,keys){
    if(!valid(t)||!keys||typeof keys==='string'||typeof keys[Symbol.iterator]!=='function')return [];
    if(separated.has(t)?teachableParts(t).length<2:!wordClip(t))return [];
    const visible=new Set();
    for(const k of keys){
      if(!guestLabels.has(k))return [];
      visible.add(k);
    }
    const suggestion=matchSequence(t,visible);
    return suggestion?.parts||[];
  }

  function cancel() {
    if(active) active('cancel');
  }

  // Use an AudioWorklet where available. A ScriptProcessor fallback handles
  // WebKit versions and deployments where a blob worklet cannot be loaded.
  async function processor(ctx,receive,isDone) {
    if(ctx.audioWorklet && window.AudioWorkletNode) {
      let url;
      try {
        const source=`class MicFrames extends AudioWorkletProcessor {
          constructor(){super();this.block=new Float32Array(1024);this.pos=0}
          process(inputs){
            const input=inputs[0] && inputs[0][0];
            if(input) for(let i=0;i<input.length;i++){
              this.block[this.pos++]=input[i];
              if(this.pos===this.block.length){
                this.port.postMessage(this.block);this.block.fill(0);
                this.pos=0;
              }
            }
            return true;
          }
        }
        registerProcessor("mic-frames",MicFrames)`;
        url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
        await ctx.audioWorklet.addModule(url);
        if(isDone()) return;
        const node=new AudioWorkletNode(ctx,'mic-frames',{channelCount:1,channelCountMode:'explicit'});
        node.port.onmessage=event=>{try{receive(event.data)}finally{event.data.fill(0)}};
        return node;
      } catch { /* Try the fallback below. */ }
      finally { if(url) URL.revokeObjectURL(url); }
    }
    if(isDone()) return;
    const node=ctx.createScriptProcessor(1024,1,1);
    node.onaudioprocess=event=>receive(event.inputBuffer.getChannelData(0));
    return node;
  }
  // Check the last quiet stretch in 20 ms units independently of the mic
  // sample rate and the size of WebKit's audio batches. Re-evaluate the
  // room level as more sound arrives, even when a fan was already running
  // at the first block. We never assume that the first blocks are silence.
  function ended(levels,phrase){
    const grace=phrase?55:30;
    if(levels.length<grace+5)return false;
    const {gate,peak,floor}=envelope(levels);
    let end=levels.length-1;
    while(end>=0&&levels[end]<=gate)end--;
    if(end<4||levels.length-1-end<grace)return false;
    // A soft follow-up may fall below the turn's main gate. Keep the mic
    // open for the same grace period after sustained quieter speech, never
    // beyond the original five-second cap or past an explicit cancellation.
    if(phrase){
      const quietGate=Math.max(.00045,peak*.006,floor*2.6);
      let recent=0;
      for(let i=levels.length-grace;i<levels.length;i++){
        recent=levels[i]>quietGate?recent+1:0;
        if(recent>=3)return false;
      }
    }
    let active=0;
    for(let i=end;i>=0;i--){
      if(levels[i]>gate)active++;
      if(i+10<=end&&levels[i+10]>gate)active--;
      if(active>=5)return true;
    }
    return false;
  }
  function hear({onReady,onLevel,phrase=false}={}) {
    cancel();
    return new Promise((resolve,reject)=>{
      if(document.hidden)return reject(err('cancel'));
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context || !navigator.mediaDevices?.getUserMedia) return reject(err('unavailable'));
      let ctx,stream,input,proc,mute,pcm,timer,done=false,ready=false;
      let size=0,scanned=0;
      const levels=[];
      const stop=source=>source?.getTracks().forEach(track=>{track.onended=null; track.stop();});
      function finish(reason) {
        if(done) return;
        done=true;
        if(active===finish) active=null;
        clearTimeout(timer);
        window.removeEventListener('pagehide',cancel);
        document.removeEventListener('visibilitychange',visibility);
        stop(stream);
        if(proc?.port) { proc.port.onmessage=null; proc.port.close(); }
        else if(proc) proc.onaudioprocess=null;
        for(const n of [proc,input,mute]) { try { n?.disconnect(); } catch {} }
        try { ctx?.close()?.catch(()=>{}); } catch {}
        try {
          if(reason) reject(err(reason));
          else resolve(features(pcm.subarray(0,size),ctx.sampleRate,true));
        } catch(e) { reject(e); }
        finally { pcm?.fill(0); pcm=null; levels.length=0; }
      }
      function visibility() { if(document.hidden) finish('cancel'); }
      function timeout(ms,reason) { clearTimeout(timer); timer=setTimeout(()=>finish(reason),ms); }
      function receive(data) {
        if(done) return;
        if(!ready) {
          ready=true;
          timeout(5400);
          try { onReady?.(); } catch {}
          if(done) return;
        }
        const batch=data.subarray(0,pcm.length-size);
        pcm.set(batch,size);
        size+=batch.length;
        const level=rms(batch);
        try { onLevel?.(clamp(Math.sqrt(level*8),0,1)); } catch {}
        if(done) return;
        const step=Math.round(ctx.sampleRate*.020);
        while(scanned+step<=size){
          levels.push(rms(pcm,scanned,scanned+step));scanned+=step;
        }
        if(size>=pcm.length||ended(levels,phrase))finish();
      }
      active=finish;
      window.addEventListener('pagehide',cancel);
      document.addEventListener('visibilitychange',visibility);
      timeout(16000,'unavailable');
      // Both permission and activation are requested in the tap's own task.
      async function begin() {
        ctx=new Context();
        const capture=navigator.mediaDevices.getUserMedia({audio:{
          channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true
        },video:false}).then(s=>{
          if(done) { stop(s); return; }
          stream=s;
          for(const track of stream.getTracks()) track.onended=()=>finish('unavailable');
        });
        const resume=ctx.resume();
        await Promise.all([capture,resume,processor(ctx,receive,()=>done).then(node=>{proc=node;})]);
        if(done) return;
        pcm=new Float32Array(Math.ceil(ctx.sampleRate*5));
        input=ctx.createMediaStreamSource(stream);
        mute=ctx.createGain(); mute.gain.value=0;
        input.connect(proc); proc.connect(mute); mute.connect(ctx.destination);
        if(!ready) timeout(3000,'unavailable');
      }
      begin().catch(e=>finish(['NotAllowedError','SecurityError','PermissionDeniedError'].includes(e.name) ? 'permission' : 'unavailable'));
    });
  }
  window.Ear=Object.freeze({version:7,captureRevision:2,conversationRevision:1,phraseRevision:1,teachableParts,wordChain,...(window.foxTestDrive===true?{exampleParts}:{}),parts,canTeachWhole,lessonGroup,guest,parentPhrases,learnedKeys:()=>[...words.keys()],hear,cancel,learn,forget,match,matchPhrase,matchSequence,ideaKeys:()=>[...words.keys()].filter(k=>k.startsWith('idea.')),candidates,lesson,report,confusions,needsHelp,undoLesson,lessonTicket:()=>lastLesson?.ticket||null,canUndo:()=>!!lastLesson,endLesson:()=>{lastLesson=null},count:key=>words.get(key)?.length||0});
})();
