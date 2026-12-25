// Local, deliberately small grammar for a grown-up transcribing an idea.
// Only enumerated game settings can leave this parser. No input is saved.
(() => {
  'use strict';
  const pickup = /\b(?:gem|star|diamond|crystal|pickup|jewel)s?\b/;
  const tunnel = /\b(?:tunnel|arch|tunnel exit)s?\b/;
  const button = /\b(?:button|switch pad)s?\b/;
  const meanies = /\b(?:meanie|meany|meanies|monster|baddie|bad guy)s?\b/;
  const negative = /\b(?:no|without|remove|delete|disable|clear|off|reset|none|nothing|lose|take away|get rid of|turn off)\b/;
  const effects = [
    ['shield', /\b(?:shield|shields|armor|armour|protection|force field|protect|protects)\b/],
    ['jump', /\b(?:jump|hop|bounce|leap|spring|launch)(?:s|ing)?\b/],
    ['speed', /\b(?:speed|boost|turbo|rocket|zoom|dash|fast|faster|superfast|accelerate)(?:s|ing)?\b/],
    ['party', /\b(?:fire ?works?|sparks?|sparkles?|confetti|party|celebrate|celebration)\b/],
    ['swapSky', /\b(?:skyflip|(?:flip|swap|switch|change|toggle|cycle|alternate)(?:s|ing)? (?:the )?(?:sky|time of day|night|day|light|weather))\b/]
  ];
  const places = [
    ['start', /\b(?:start|beginning|first|early|near the top|summit)\b/],
    ['middle', /\b(?:middle|center|centre|midway|halfway)\b/],
    ['end', /\b(?:end|finish|last|late|bottom|base camp)\b/]
  ];
  const landscapes = [
    ['everest', /\beverest\b/], ['snow', /\b(?:snow|snowy|winter)\b/],
    ['meadow', /\b(?:meadow|grass|grassy|fields?)\b/],
    ['island', /\b(?:island|beach|tropics)\b/], ['canyon', /\b(?:canyon|desert)\b/]
  ];
  const settings = [
    ['moon', /\b(?:moon|moonlight|moonlit|night|nighttime|dark)\b/],
    ['sun', /\b(?:sun|sunlight|sunny|day|daytime|bright)\b/]
  ];
  function matches(text, table){return table.filter(([,re])=>re.test(text)).map(([key])=>key)}
  function subjects(s){
    return [['pickup',pickup],['tunnel',tunnel],['button',button],['monsters',meanies]]
      .filter(([,re])=>re.test(s)).map(([key])=>key);
  }
  const known=[pickup,tunnel,button,meanies,negative,...[...effects,...places,...landscapes,...settings].map(([,r])=>r)]
    .map(r=>new RegExp(r.source,'g'));
  function normalize(text){
    return text.toLowerCase().replace(/[’']/g,'').replace(/[-–—]/g,' ').replace(/&/g,' and ')
      .replace(/\bforce field\b/g,'shield').replace(/\bmt\.\s+/g,'mount ').replace(/\s+/g,' ').trim()
      .replace(/\b(?:launch|shoot|fire|set off|let off|start)(?:es|s)? (?:some |the )?fire ?works?\b/g,'fireworks')
      .replace(/\b(?:change|flip|swap|toggle|switch|alternate|cycle)(?:s)? (?:the )?(?:sky|time of day)(?: colors?)?\b/g,'skyflip')
      .replace(/\b(?:swap|switch|cycle|alternate)(?:s)? between\b/g,'switch')
      .replace(/\b(?:day\/night|night\/day)\b/g,'skyflip')
      .replace(/\b(day|night|sun|moon)(?:time)? (?:to|into|and|for|with|then|or|\/|back to) (day|night|sun|moon)(?:time)?\b/g,'skyflip')
      .replace(/\b(purple|teal|turquoise) (?:and|or|with) (purple|teal|turquoise)\b/g,'mixed')
      .replace(/\bwhen(?:ever)? (?:i|we|you) (?:go|ride|drive) (?:out of|through)\b/g,'after');
  }
  // Reject unmatched content in a clause instead of guessing from one keyword.
  function familiar(s){
    for(const re of known)s=s.replace(re,' ');
    return !s.replace(/\b(?:[ai]|an|the|that|this|every|each|any|all|more|only|my|mine|its|your|our|if|we|it|they|you|me|us|can|could|would|will|should|do|lets|please|want|like|to|for|in|at|on|of|with|from|into|out|by|near|after|when|whenever|as|time|through|next|once|then|there|here|get|have|has|is|are|be|really|very|some|super|special|magic|power|rainbow|red|up|away)\b/g,' ')
      .replace(/\b(?:put|add|set|move|turn|switch|change|toggle|flip|swap|push|press|tap|click|touch|hit|pick|catch|grab|collect|find|get|give|exit|leave|come|go|run|drive|ride|take|pass|start|end|fire|shoot|show|see|let|make|create|build|paint|color|colour|use|try|play|trigger|pop|enable|send|do)(?:s|es|ing)?\b/g,' ')
      .replace(/\b(?:off|car|cart|train|coaster|truck|fox|driver|track|game|ride|world|map|sky|scene|land|theme|mount|mountain|mt|hills?|drops?|slopes?|big|bigger|huge|high|higher|tall|little|small|smaller|tiny|slow|slower|fast|faster|giant|long|large|great|extra|double|speed|top|power|mode|night|day|button|effect|rule|flip|force|field|skyflip|stop|working|different|both|colors?|colours?|purple|turquoise|teal|mixed|mix|multicolored|red|new|way|back|everytime|coming|leaving|flying|pushing|changing|going|riding|driving|catching|getting|making|using|light|weather|away|rid|camp|down|base)\b/g,' ').trim();
  }
  function interpret(s,kind){
    const [who,other]=subjects(s);
    if(other||!familiar(s))return null;
    const out={},off=negative.test(s.replace(/\b(?:go|set|shoot|let|fire)s? off\b/g,''));
    const [effect,extra]=matches(s,effects);
    const [place,extraPlace]=matches(s,places);
    const [sky,extraSky]=matches(s,settings);
    const [theme,extraTheme]=matches(s.replace(/\bsnowy (?=(?:mount |mountain on )?everest\b)/g,''),landscapes);
    if(extra||extraPlace||extraTheme||extraSky||(theme==='everest'&&kind!=='mine'))return null;
    if(who==='monsters'){
      if(effect||sky||theme||place||/\bred\b/.test(s))return null;
      const purple=/\bpurple\b/.test(s),teal=/\b(?:teal|turquoise)\b/.test(s);
      if(off&&(purple||teal))return null;
      if(!off&&/\bmore\b/.test(s))out.moreMeanies=true;
      if(off)out.monsters='none';
      else if((purple&&teal)||/\b(?:mixed|mix|different|both|multicolored)\b/.test(s))out.monsters='mixed';
      else if(purple||teal)out.monsters=purple?'purple':'teal';
      else if(out.moreMeanies||/\b(?:on|add|enable|give|put)\b/.test(s))out.monsters='mixed';
      else return null;
      return out;
    }
    if(/\b(?:purple|teal|turquoise|mixed|red)\b/.test(s)&&who!=='button')return null;
    if(who){
      if(theme||sky&&effect!=='swapSky'||place&&who!=='tunnel')return null;
      if(off)return effect?null:{[who]:'none'};
      if(place)out.place=place;
      if(effect)out[who]=effect;
      else if(who==='tunnel'&&(!place||!/^move\b/.test(s)))out.tunnel='jump';
      else if(!out.place)return null;
      return out;
    }
    if(off||place)return null;
    const hills=/\b(?:hills?|slopes?|drops?)\b/.test(s);
    if(hills){
      const high=/\b(?:big|bigger|huge|high|giant|large|tall)\b/.test(s);
      const low=/\b(?:little|small|smaller|tiny)\b/.test(s);
      if(high===low)return null;
      out.big=high;
    }
    if(theme)out.theme=theme;
    if(sky&&effect!=='swapSky')out.sky=sky;
    if(/\b(?:slow|slower)\b/.test(s)){
      if(effect)return null;
      out.fast=false;
    }else if(effect==='speed'&&/\b(?:fast|faster|superfast|accelerate)\b/.test(s))out.fast=true;
    else if(effect)out.pickup=effect;
    return Object.keys(out).length?out:null;
  }
  window.readIdea=(text,kind)=>{
    const changes={},unknown=[];
    if(typeof text!=='string'||!text.trim())return {changes,unknown};
    if(text.length>360)return {changes,unknown:['Please use a shorter idea.']};
    const portions=normalize(text.replace(/\n/g,'. ')).split(/(?:[.!?;]+|\s*\b(?:and then|and|plus|also)\b\s*)/).filter(Boolean);
    for(const part of portions){
      const clauses=part.split(/[:,]/).map(x=>x.trim()).filter(Boolean);
      for(let i=0;i<clauses.length;i++){
        let s=clauses[i];
        // "When I catch a gem, jump!" is one instruction.
        if(i+1<clauses.length&&subjects(s).length===1&&subjects(s)[0]!=='monsters'&&!negative.test(s)&&!matches(s,effects).length&&
          !subjects(clauses[i+1]).length&&matches(clauses[i+1],effects).length)s+=' '+clauses[++i];
        if(s==='please'&&clauses.length>1)continue;
        const rule=interpret(s,kind);
        if(rule){
          Object.assign(changes,rule);
          for(const key of ['pickup','tunnel','button']){
            if(!Object.hasOwn(rule,key))continue;
            const high=/\b(?:big|giant|huge|high|higher|bigger) (?:jump|bounce|leap|hop)s?\b|\bjump higher\b/.test(s);
            if(rule[key]==='jump'&&high)(changes.jumpSizes??={})[key]=true;
            else if(changes.jumpSizes)delete changes.jumpSizes[key];
          }
        }
        else if(unknown.length<8)unknown.push(s.slice(0,64));
      }
    }
    return {changes,unknown};
  };
})();
