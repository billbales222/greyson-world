'use strict';
// All releases use the original launcher. Only activate after the complete
// matching set is available. Never reload a ride in progress.
const PREFIX='ride-workshop-shell-';
const VERSION=PREFIX+'pages-17-classics';
const base=self.registration.scope;
// GitHub Pages preserves HTML file extensions.
const assets=new Set([
  './','try.html','dots.html','coaster.html','rehearsal.js','manifest.webmanifest','apple-touch-icon.png','Nunito_700Bold.ttf',
  'style.css','invent.css','logo.svg','meadow.webp','summit.webp',
  'speedboat.webp','truck.webp','skyride.webp','boat.mp3','coaster.mp3','mine.mp3','car.mp3','tile0.webp','tile1.webp','tile2.webp','ear.js','fox.js','props.js',
  'scenery.js','everest.js','alpine.js','wind.js','tunnel.js',
  'inventart.js','phrases.js','world.js','front.js','game.js','offline.js'
].map(path=>new URL(path,base).href));

async function install(){
  const shell=await caches.open(VERSION);
  // addAll commits the batch together. A failed download leaves the active
  // release alone. Never follow a sign-in redirect or send account cookies.
  try{
    await shell.addAll([...assets].map(url=>new Request(url,{
      credentials:'omit',redirect:'error',mode:'same-origin',cache:'reload'
    })));
    const home=await shell.match(base,{ignoreVary:true});
    const html=await home.text();
    if(!html.includes('id="stage"')||!html.includes('src="offline.js"')||!html.includes('src="game.js"'))throw Error('Missing game');
    for(const url of assets){
      if(url===base)continue;
      const file=await shell.match(url,{ignoreVary:true});
      if(!file||file.redirected||(![base+'try.html',base+'dots.html',base+'coaster.html'].includes(url)&&/text\/html/i.test(file.headers.get('content-type'))))throw Error('Missing game file');
      if(url===base+'dots.html'&&!(await file.text()).includes('<title>Happy Dots · My Games</title>'))throw Error('Missing dots');
      if(url===base+'coaster.html'&&!(await file.text()).includes('<title>Little Coaster · My Games</title>'))throw Error('Missing builder');
      if(url===base+'phrases.js'&&!(await file.text()).includes('jumpSizes'))throw Error('Older recipes');
      if(url===base+'world.js'&&!(await file.text()).includes('window.TruckRide'))throw Error('Older ride');
      if(url===base+'try.html'){
        const trial=await file.text();
        if(!trial.includes('rehearsal.js?v=17')||!trial.includes('invent.css?v=17'))throw Error('Older test page');
      }
      if(url===base+'rehearsal.js'&&!(await file.text()).includes('Ride Park voice pack 17.'))throw Error('Older test script');
      if(url===base+'ear.js'&&!(await file.text()).includes('captureRevision:2,conversationRevision:1,phraseRevision:1'))throw Error('Older listener');
      if(url===base+'game.js'&&!(await file.text()).includes('Ride Park voice pack 17.'))throw Error('Older game script');
      if(url===base+'invent.css'&&!(await file.text()).includes('Ride Park styles 17.'))throw Error('Older game styles');
    }
  }catch(err){
    await caches.delete(VERSION);
    throw err;
  }
}
self.addEventListener('install',event=>event.waitUntil(install().then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for(const key of await caches.keys()){
    if(key.startsWith(PREFIX)&&key!==VERSION)await caches.delete(key);
  }
})()));

self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.headers.has('authorization')||req.headers.has('range'))return;
  let key=req.url===base+'index.html'?base:req.url;
  // A previous worker passes these versioned assets through to the server.
  // This release already has the same, verified pair in its offline copy.
  if(key===base+'rehearsal.js?v=17')key=base+'rehearsal.js';
  if(key===base+'invent.css?v=17')key=base+'invent.css';
  // Exclude all other origins, query strings, account paths and APIs.
  if(!assets.has(key))return;
  event.respondWith((async()=>{
    const cached=await caches.match(key,{cacheName:VERSION,ignoreVary:true}).catch(()=>null);
    return cached||fetch(req);
  })());
});

self.addEventListener('message',event=>{
  if(event.data!=='check-ride-copy'||!event.ports[0])return;
  event.waitUntil((async()=>{
    const keys=await (await caches.open(VERSION)).keys();
    const stored=new Set(keys.map(req=>req.url));
    event.ports[0].postMessage([...assets].every(url=>stored.has(url)));
  })());
});
