'use strict';
// Une seule source solo à la fois, envoyée exclusivement à la régie.
const Son = (() => {
  const motifs=[
    {nom:'Sève électrique',bpm:145,notes:[0,0,3,-2,7,5,3,-2],onde:'sawtooth'},
    {nom:'Poussière rose',bpm:158,notes:[0,7,10,7,12,10,3,-2],onde:'triangle'},
    {nom:'Onde de choc',bpm:174,notes:[0,-1,0,3,-1,0,7,6],onde:'square'}
  ];
  // Une boucle jouable et mixable par chapitre terminé.
  for(const [nom,bpm,notes,onde] of [
    ['Écume',146,[0,3,7,10,7,5,0,-2],'triangle'],
    ['Sciure',154,[0,-5,0,-5,0,3,7,6],'square'],
    ['Schiste',166,[2,2,2,9,3,3,8,2],'sawtooth'],
    ['Dernier métro',134,[-3,0,4,0,5,4,0,7],'triangle'],
    ['Verre filé',148,[5,0,3,5,12,10,7,0],'sine'],
    ['Faille',178,[0,1,-2,7,-2,0,6,1],'square'],
    ['Contre-courant',140,[7,5,3,2,0,2,3,5],'triangle'],
    ['Étain liquide',162,[0,12,0,6,0,6,5,-1],'sawtooth'],
    ['La pinède',136,[0,4,7,9,12,7,4,0],'sine'],
    ['Magma',184,[-5,-5,-4,2,-5,-2,1,-4],'square'],
    ['Mirage',152,[0,3,5,8,10,8,7,5],'sawtooth'],
    ['La dernière aube',160,[0,7,10,14,12,10,5,7],'triangle']
  ])motifs.push({nom,bpm,notes,onde});
  let ctx,bus,hiss,clock,time,step=0,style=0,player,active=false;
  const fichiers=[];
  const now=()=>ctx.currentTime;
  let noeud,origine=0,sourceId='',pause=false,arretA=0,version=0;
  async function init(){
    const c=ctx=await Remix.open();
    if(bus)return;
    bus=c.createGain();bus.gain.value=0;
    bus.connect(Remix.input);
    hiss=c.createBuffer(1,c.sampleRate*.24,c.sampleRate);
    let wave=hiss.getChannelData(0);
    for(let i=0;i<wave.length;i++) wave[i]=Math.random()*2-1;
  }
  function note(t,f,p,d,kind,end,cut=0){
    const src=kind==='noise'?ctx.createBufferSource():ctx.createOscillator();
    if(kind==='noise')src.buffer=hiss;
    else{
      src.type=kind;src.frequency.setValueAtTime(f,t);
      if(end)src.frequency.exponentialRampToValueAtTime(end,t+Math.min(d,.075))
    }
    const gain=ctx.createGain(),amp=gain.gain;
    amp.setValueAtTime(.0001,t);amp.linearRampToValueAtTime(p,t+.004);
    amp.exponentialRampToValueAtTime(.0001,t+d);
    if(cut){
      const filt=ctx.createBiquadFilter();filt.type=kind==='noise'?'highpass':'lowpass';
      filt.Q.value=3;filt.frequency.setValueAtTime(cut,t);
      if(kind!=='noise')filt.frequency.exponentialRampToValueAtTime(175,t+d*.8);
      src.connect(filt).connect(gain)
    }else src.connect(gain);
    gain.connect(bus);src.start(t);src.stop(t+d+.01);
  }
  function schedule(){
    const m=motifs[style],dur=15/m.bpm;
    if(time<now()-.15)time=now()+.025;
    while(time<now()+.11){
      const i=step%16,bar=Math.floor(step/16)%8, k=m.notes[(Math.floor(step/4)+bar)%8];
      const root=55*Math.pow(2,k/12);
      if(i%4===0&&!(bar===7&&i===12)){
        note(time,164,.93,.32,'sine',44);
        note(time,980,.12,.028,'noise',0,2100)
      }
      if(i%4===2||((i===7||i===15)&&bar%2))note(time,root,.26,dur*2.7,m.onde,0,480);
      if(i%2===0||bar===7)note(time,1,i%4===2?.095:.037,i%4===2?.152:.057,'noise',0,7200);
      if(i===4||i===12)note(time,1,.14,.133,'noise',0,1100);
      if([2,5,8,11,14].includes(i)&&bar!==3){
        const freq=root*(i===5?8:4);
        note(time,freq,.13,dur*2.8,'sawtooth',0,650+bar*270);
        note(time+dur*3,freq,.042,dur*2.5,'triangle',0,1300);
      }
      time+=dur;step++
    }
  }
  function stop(){
    version++;active=false;pause=false;clearInterval(clock);sourceId='';
    if(player){player.pause();player.removeAttribute('src');player.load();player=null}
    if(noeud){noeud.disconnect();noeud=null}
    if(bus){bus.gain.cancelScheduledValues(now());bus.gain.setTargetAtTime(0,now(),.008)}
    Remix.reset()
  }
  function suspend(){
    if(!active){
      if(!pause)stop();
      else{version++;player?.pause()}
      return
    }
    active=false;pause=true;arretA=now();clearInterval(clock);
    if(player)player.pause();else bus.gain.setTargetAtTime(0,now(),.008);
    Remix.reset();Remix.etatLecture(false)
  }
  async function play(source){
    const token=++version;
    await init();
    if(token!==version)return;
    if(pause&&source.id===sourceId){
      if(player){await player.play();if(token!==version)return}
      else{
        const delta=now()-arretA;origine+=delta;time+=delta;
        bus.gain.setTargetAtTime(.68,now(),.01);
        schedule();clock=setInterval(schedule,35)
      }
      active=true;pause=false;Remix.etatLecture(true);return
    }
    stop();sourceId=source.id;
    if(source.kind==='file'){
      const a=player=new Audio();
      // Chaque prise est la seule piste solo, quelle que soit sa durée.
      a.preload='auto';a.loop=true;
      noeud=ctx.createMediaElementSource(a);noeud.connect(Remix.input);
      a.onerror=()=>{if(player===a&&a.hasAttribute('src')){active=false;Remix.info('Fichier illisible ou déplacé.')}};
      a.src=source.url;Remix.bind(source,()=>a.currentTime);
      await a.play();if(player===a)active=true
    }else{
      style=source.index;step=0;
      bus.gain.cancelScheduledValues(now());bus.gain.setTargetAtTime(.68,now(),.018);
      origine=time=now()+.03;active=true;schedule();clock=setInterval(schedule,35);
      Remix.bind(source,()=>Math.max(0,(pause?arretA:now())-origine))
    }
  }
  // Céder le lecteur en cours à une platine sans recréer le flux ni son ticket.
  function confier(){
    if(!player)return null;
    const transfert={media:player,noeud};
    player.onended=null;player.onerror=null;noeud.disconnect();
    player=noeud=null;stop();
    return transfert
  }
  return {motifs,fichiers,play,stop,suspend,confier,
    get id(){return sourceId},
    get media(){return player},get paused(){return pause},get active(){return active}}
})();
