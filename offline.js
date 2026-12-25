'use strict';
(()=>{
  const online='An internet connection is needed to open the game.';
  let label=online;
  window.offlineLabel=()=>label;
  function show(text){
    label=text;
    const status=document.getElementById('offlineStatus');
    if(status)status.textContent=text;
  }
  if(location.protocol!=='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)||window.top!==window)return;
  async function prepare(){
    if(!('serviceWorker' in navigator))return;
    show('Preparing a copy for offline play…');
    const timeout=setTimeout(()=>show(online),30000);
    try{
      await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      const registration=await navigator.serviceWorker.ready;
      const channel=new MessageChannel();
      channel.port1.onmessage=event=>{
        clearTimeout(timeout);
        channel.port1.close();
        show(event.data===true?'Offline copy ready on this device.':online);
      };
      registration.active.postMessage('check-ride-copy',[channel.port2]);
    }catch{
      clearTimeout(timeout);
      show(online);
    }
  }
  prepare().catch(()=>show(online));
})();
