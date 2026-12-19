'use strict';
// Deux pistes réellement indépendantes, avec égalisation et fondu à puissance constante.
function creerMix(sources,arreterLecteur,esc,alerte){
  let ctx,bus,fade=50,master=1,session=0,reprise=[],referenceLiee=null;
  const decks=[0,1].map(id=>({id,a:new Audio(),nom:'',titres:[],bpm:id?158:145,cue:0,reperes:[],slot:0,tempo:100,bas:0,haut:0,volume:85,loop:0,index:0,requete:null,msg:'',source:null}));
  function boucle(index){
    const freq=22050,pas=15/Son.motifs[index].bpm,nb=Math.floor(128*pas*freq);
    const buf=new ArrayBuffer(44+nb*2),dv=new DataView(buf);
    const put=(o,n,l=4)=>l===4?dv.setUint32(o,n,true):dv.setUint16(o,n,true);
    const tag=(i,s)=>[...s].forEach((ch,j)=>dv.setUint8(i+j,ch.charCodeAt(0)));
    tag(0,'RIFF');put(4,nb*2+36);tag(8,'WAVEfmt ');put(16,16);put(20,1,2);put(22,1,2);put(24,freq);put(28,2*freq);put(32,2,2);put(34,16,2);tag(36,'data');put(40,nb*2);
    for(let i=0;i<nb;i++){
      const t=i/freq,j=Math.floor(t/pas),u=t%(4*pas),v=t%pas,n=Son.motifs[index].notes[(j>>2)%8];
      const f=55*Math.pow(2,n/12);
      const kick=.7*Math.sin(6.283*(46*u+2.6*(1-Math.exp(-45*u))))*Math.exp(-14*u);
      const basse=(j%4===2||j%16===15)?.29*Math.sin(6.283*f*v)*Math.exp(-16*v):0;
      const lead=[1,4,7,10,14].includes(j%16)?.18*Math.sin(v*f*6.283*(index+3))*Math.exp(-18*v):0;
      const bruit=(Math.random()-.5)*(j%4===2?.29:.12)*Math.exp(-55*v);
      dv.setInt16(44+i*2,Math.max(-1,Math.min(1,kick+basse+lead+bruit))*29000,true)
    }
    return URL.createObjectURL(new Blob([buf],{type:'audio/wav'}))
  }
  async function init(){
    const shared=await Remix.open();
    if(!ctx){
      ctx=shared;bus=ctx.createGain();bus.gain.value=master;
      bus.connect(Remix.input);
      for(const d of decks){
        const low=d.low=ctx.createBiquadFilter(),high=d.high=ctx.createBiquadFilter();
        low.type='lowshelf';low.frequency.value=220;high.type='highshelf';high.frequency.value=3600;
        d.gain=ctx.createGain();d.vu=ctx.createAnalyser();d.vu.fftSize=128;d.sample=new Uint8Array(64);
        low.connect(high).connect(d.vu).connect(d.gain).connect(bus);
        regler(d)
      }
    }
    ctx.resume().catch(()=>{})
  }
  function regler(d){
    if(!ctx)return;
    d.a.playbackRate=d.tempo/100;
    d.gain.gain.setTargetAtTime(gain(d),ctx.currentTime,.018);
    d.low.gain.value=d.bas;d.high.gain.value=d.haut
  }
  // Le temps de référence suit la platine dominante quand on change de côté.
  function reference(){
    const [a,b]=decks;
    if(a.a.paused&&b.a.paused)return reprise[0]||(a.titres.length?a:b);
    if(a.a.paused)return b;
    if(b.a.paused)return a;
    return a.gain.gain.value>=b.gain.gain.value?a:b
  }
  function position(){
    const d=reference();
    return d.a.currentTime/(d.tempo/100)
  }
  function fondu(n){fade=Math.max(0,Math.min(100,n));decks.forEach(regler)}
  function repeter(d){
    if(d.loop&&d.a.currentTime>=d.cue+d.loop*60/d.bpm)d.a.currentTime=d.cue
  }
  function basculerBoucle(el){
    const d=decks[+el.closest('[data-deck]').dataset.deck];
    if(!d.loop&&d.a.paused)return avis(d,'Lance la platine avant d’activer la boucle.');
    el.value=d.loop?'0':String(d.tailleLoop||2);
    handle(el)
  }
  function avis(d,msg){d.msg=msg;const el=document.getElementById('dj-msg-'+d.id);if(el)el.textContent=msg}
  function nouvellePiste(d,transfert){
    // Le suivi FM Tribe attache son ticket au lecteur du titre, y compris
    // lors d'une pause, d'une boucle ou d'un changement d'onglet.
    if(d.noeud){
      d.a.pause();d.a.removeAttribute('src');d.a.load();d.noeud.disconnect();
      if(!transfert)d.a=new Audio()
    }
    if(transfert)d.a=transfert.media;
    d.noeud=transfert?.noeud||ctx.createMediaElementSource(d.a);d.noeud.connect(d.low);
    d.a.ontimeupdate=()=>repeter(d);
    d.a.onerror=()=>{if(d.a.hasAttribute('src'))avis(d,'Flux indisponible. Recharge la sélection.')}
  }
  async function jouer(d){
    const token=session,media=d.a;
    await init();if(token!==session||media!==d.a||!d.titres.length)return;
    reprise=[];
    if(!decks.some(x=>x!==d&&!x.a.paused)){
      arreterLecteur();Remix.direct();Remix.bind({...d.original,bpm:d.bpm*d.tempo/100},position);
      referenceLiee=media
    }
    try{await media.play()}catch(e){if(media===d.a&&e.name!=='AbortError')avis(d,'Appuie sur Lecture ou recharge la source.')}
  }
  async function lire(d,i,transfert){
    const titre=d.titres[i];if(!titre)return;
    nouvellePiste(d,transfert);d.index=i;d.cue=0;d.reperes=[];d.loop=0;
    if(!transfert)d.a.src=titre.url;
    d.a.loop=true;
    regler(d);avis(d,titre.nom);miseAJour(d);
    if(!transfert&&['playlist','album'].includes(d.original.kind)){
      const media=d.a;
      Club.suivre(media,titre,()=>media===d.a&&gain(d)>0&&master>0&&Remix.audible,
        total=>{if(media===d.a)avis(d,titre.nom+' · '+total+' écoute'+(total>1?'s':''))})
    }
    await jouer(d)
  }
  function basculer(d){
    if(!d.titres.length){
      const choix=document.getElementById('deck-'+d.id).querySelector('[data-dj="source"]').value;
      return charger(d,sources().find(s=>s.id===choix))
    }
    if(d.a.paused)return jouer(d);
    d.a.pause();if(decks.every(x=>x.a.paused)){reprise=[d];Remix.reset()}
  }
  function transport(){
    const actives=decks.filter(d=>!d.a.paused);
    if(actives.length){stop();reprise=actives;return}
    if(reprise.length)return Promise.all(reprise.map(jouer));
    return basculer(decks[0])
  }
  function selectionnerA(s){
    const d=decks[0];
    if(d.source!==s.id)vider(d);
    d.source=s.id;d.original=s;d.bpm=s.bpm||145;
    miseAJour(d)
  }
  function dessiner(){
    const canvas=document.getElementById('dj-poste');if(!canvas)return;
    if(canvas!==toile){toile=canvas;dessin=paysage(canvas).poste}
    const temps=[],vu=[];
    const reduit=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for(const d of decks){
      const bouton=canvas.parentElement.querySelector('[data-cote="'+d.id+'"]');
      const actif=!d.a.paused;
      if(bouton.getAttribute('aria-pressed')!==String(actif)){
        bouton.setAttribute('aria-pressed',String(actif));
        bouton.firstChild.textContent=noms[d.id]+(actif?' Ⅱ':' ▶')
      }
      temps.push(reduit?0:d.a.currentTime);
      vu.push(actif&&!reduit?Math.max(...d.sample)*gain(d)/190:0)
    }
    dessin(poste,{temps,vu,niveaux:niveaux(),fade})
  }
  function vider(d){
    reprise=reprise.filter(x=>x!==d);
    d.requete?.abort();d.a.pause();d.a.removeAttribute('src');d.a.load();
    if(d.objet)URL.revokeObjectURL(d.objet);
    d.objet=null;d.titres=[];d.source=null;d.loop=0;d.cue=0;d.reperes=[];d.index=0;d.msg='';d.nom=''
  }
  async function charger(d,s,transfert,liste,index=0){
    if(!s)return;
    const token=session;
    try{await init()}catch{
      transfert?.media.pause();
      if(token===session)Remix.info('Audio indisponible. Recharge la page et réessaie.');
      return
    }
    if(token!==session){transfert?.media.pause();return}
    vider(d);d.original=s;d.bpm=s.bpm||145;d.nom=s.nom;d.source=s.id;avis(d,'Chargement…');
    const req=d.requete=new AbortController();
    try{
      if(transfert)d.titres=liste?.length?liste:[s];
      else if(s.kind==='studio'){
        d.bpm=s.bpm;d.objet=boucle(s.index);d.titres=[{nom:s.nom,url:d.objet}]
      }else if(s.kind==='file')d.titres=[s];
      else{
        const titres=await Club.pistes(s,req.signal);
        if(req.signal.aborted||token!==session)return;
        d.titres=titres
      }
      if(!d.titres.length)throw Error();
      await lire(d,index,transfert)
    }catch{if(!req.signal.aborted)avis(d,'Chargement impossible. Vérifie le salon.')}
    finally{if(!req.signal.aborted)miseAJour(d)}
  }
  const opts=d=>d.titres.map((t,i)=>`<option value="${i}" ${d.index===i?'selected':''}>${i+1} · ${esc(t.nom)}</option>`).join('');
  function miseAJour(d){
    const zone=document.getElementById('deck-'+d.id);if(!zone)return;
    if(d.source)zone.querySelector('[data-dj="source"]').value=d.source;
    zone.querySelector('[data-dj="piste"]').innerHTML=opts(d);
    for(const k of ['bpm','tempo','bas','haut'])zone.querySelector('[data-dj="'+k+'"]').value=d[k];
    zone.querySelector('[data-dj="loop"]').value=d.loop
  }
  // Le parc équipé est la seule source des modèles, même en cas d'aperçu dans l'Atelier.
  const noms=['A','B','Kick','Clap','Synthé / MIDI','Samples'];
  const auxiliaires=[100,100,100,100];
  let poste={platine:0,mixeur:0},dessin=null,toile=null;
  const nbCues=()=>1<<poste.platine;
  const nbVoies=()=>[2,3,4,6][poste.mixeur];
  const niveaux=()=>[...decks.map(d=>d.volume/100),...auxiliaires.map(v=>v/100)];
  const gain=d=>d.volume/100*Math.sin((d.id?fade:100-fade)*Math.PI/200);
  function transmettre(){
    Remix.voies(auxiliaires.map(v=>v/100))
  }
  function ranger(){
    toile=dessin=null;
    Remix.voies()
  }
  function pupitre(parc){
    poste={platine:parc.platine,mixeur:parc.mixeur};
    const platine=Carriere.platines[poste.platine][0],table=Carriere.mixeurs[poste.mixeur][0];
    for(const d of decks)if(d.slot>=nbCues())d.slot=0;
    auxiliaires.fill(100,nbVoies()-2);
    transmettre();
    return `<section class="dj-poste" aria-label="Matériel équipé" data-platine="${poste.platine}" data-mixeur="${poste.mixeur}">
      <div class="dj-paire">
        <div class="dj-legende"><strong>2 × ${platine}</strong><span>${nbCues()} CUE par platine</span></div>
        <div class="dj-dessin"><canvas width="888" height="156" id="dj-poste" aria-hidden="true"></canvas>
          ${decks.map(d=>`<button data-dj="play" data-cote="${d.id}" aria-label="Lecture ou pause · platine ${noms[d.id]}"><span>${noms[d.id]} ▶</span></button>`).join('')}
        </div>
      </div>
      <div class="dj-table">
        <div class="dj-legende"><strong>${table}</strong><span>Mix A / B</span></div>
        <div class="dj-voies">${niveaux().slice(0,nbVoies()).map((v,i)=>`<label><span>${noms[i]}</span><input aria-label="Volume ${noms[i]}" type="range" min="0" max="100" value="${Math.round(v*100)}" data-dj="voie" data-voie="${i}"><output>${Math.round(v*100)}</output></label>`).join('')}</div>
        <label class="dj-fondu"><span>A</span><input type="range" aria-label="Fondu A → B" min="0" max="100" value="${fade}" data-dj="fade"><span>B</span></label>
      </div>
    </section>`
  }
  function sourcesHTML(d,selection){
    return sources().map(s=>`<option value="${esc(s.id)}" ${(selection||d.source||'studio-'+d.id)===s.id?'selected':''}>${esc(s.nom)}</option>`).join('')
  }
  function actualiser(){
    for(const d of decks){
      const select=document.getElementById('deck-'+d.id)?.querySelector('[data-dj="source"]');
      if(select)select.innerHTML=sourcesHTML(d,select.value)
    }
  }
  function panneauStudio(parc,selection){
    return pupitre(parc)+`<details class="dj-reglages"><summary>Sources, CUE et boucles des platines A / B</summary><div class="t-grid two">${panneaux(selection)}</div></details>`
  }
  function panneaux(selection){
    return decks.map(d=>{
      const id=d.id,cote=noms[id];
      const param=(name,label,min,max)=>`<label>${label}<input type="range" min="${min}" max="${max}" data-dj="${name}" value="${d[name]}"><output>${d[name]}</output></label>`;
      return `<section class="t-card deck" id="deck-${id}" data-deck="${id}">
        <div class="t-head"><h3>${Carriere.platines[poste.platine][0]} · ${cote}</h3><b id="bpm-${id}"></b></div>
        <div class="t-picker"><select aria-label="Source ${cote}" data-dj="source">${sourcesHTML(d,!id&&!d.source&&selection)}</select><button data-dj="load">Charger</button></div>
        <select data-dj="piste" aria-label="Piste ${cote}">${opts(d)}</select>
        <canvas id="spectre-${id}" width="448" height="48"></canvas>
        <div id="dj-msg-${id}" class="t-note">${esc(d.msg||'Prête')}</div>
        <input aria-label="Position ${cote}" data-dj="seek" type="range" min="0" max="1000" value="0">
        <div class="t-wrap"><button data-dj="play">Lecture</button><button data-dj="sync">Sync BPM</button></div>
        <div class="t-picker dj-cue"><select data-dj="slot" aria-label="Repère CUE ${noms[id]}">${Array.from({length:nbCues()},(_,i)=>`<option value="${i}" ${d.slot===i?'selected':''}>CUE ${i+1}</option>`).join('')}</select><button data-dj="cue">Poser</button><button data-dj="retour">↶ CUE</button></div>
        <div class="t-picker"><label>BPM<input type="number" min="60" max="240" value="${d.bpm}" data-dj="bpm"></label>
        <select data-dj="loop" aria-label="Boucle ${cote}" title="Clic droit · Activer ou arrêter la boucle de cette platine">${[0,1,2,4,8,16].map(n=>`<option value="${n}" ${d.loop===n?'selected':''}>${n?n+' temps':'Sans boucle'}</option>`).join('')}</select></div>
        ${param('tempo','Tempo %',70,130)}${param('bas','Graves',-24,9)}${param('haut','Aigus',-24,9)}
      </section>`
    }).join('')
  }
  function html(apercu='',parc){
    return `<div class="t-head"><div><small>Régie · Deux platines</small><h2>Le mix du collectif</h2></div>${Remix.niveauHTML()}<button data-dj="stop">Tout arrêter</button></div>
    ${pupitre(parc)}
    <div class="t-grid t-platines">${panneaux()}
      <section class="t-console">
        ${apercu}
        <div class="t-card t-cue">
          ${Remix.looper(true)}
          ${Remix.pads(true,['loop','break','rise','drop'])}
          <div id="fx-info" role="status">Le looper répète un extrait du mix A/B.</div>
        </div>
      </section>
    </div>
    <p class="tiny">Sync BPM ajuste la vitesse dans une plage de ±30 %. Pour aligner les temps, pose un point CUE sur le premier kick.</p>`
  }
  async function handle(el){
    const key=el.dataset.dj;
    if(key==='voie'){
      const i=+el.dataset.voie;
      if(!Number.isInteger(i)||i<0||i>=nbVoies())return;
      const v=Math.max(0,Math.min(100,+el.value));
      el.nextElementSibling.value=v;
      if(i<2){decks[i].volume=v;return regler(decks[i])}
      auxiliaires[i-2]=v;return transmettre()
    }
    if(key==='fade')return fondu(+el.value);
    if(key==='stop'){arreterLecteur();stop();Remix.info('Platines arrêtées.');return}
    if(key==='play'&&el.dataset.cote!=null)return basculer(decks[+el.dataset.cote]);
    const box=el.closest('[data-deck]');if(!box)return;
    const d=decks[+box.dataset.deck],autre=decks[1-d.id];
    const load=()=>charger(d,sources().find(s=>s.id===box.querySelector('[data-dj="source"]').value));
    if(key==='load')return load();
    if(key==='piste')return lire(d,+el.value);
    if(key==='play')return basculer(d);
    if(key==='seek'&&Number.isFinite(d.a.duration))d.a.currentTime=d.a.duration*el.value/1000;
    if(key==='slot')d.slot=Math.min(nbCues()-1,Math.max(0,+el.value));
    if(key==='cue'||key==='slot'){
      if(key==='cue')d.reperes[d.slot]=d.a.currentTime;
      const position=d.reperes[d.slot];
      avis(d,'CUE '+(d.slot+1)+' · '+(position==null?'libre':position.toFixed(2)+' s'))
    }
    if(key==='retour'){
      const repere=d.reperes[d.slot]??0;
      if(d.loop)d.cue=repere;
      d.a.currentTime=repere
    }
    if(key==='loop'){
      d.loop=+el.value;
      if(d.loop){
        d.tailleLoop=d.loop;
        const fin=Number.isFinite(d.a.duration)?Math.max(0,d.a.duration-d.loop*60/d.bpm-.08):Infinity;
        d.cue=Math.min(d.a.currentTime,fin);
        if(d.cue<d.a.currentTime)d.a.currentTime=d.cue
      }
      avis(d,d.loop?'Boucle · '+d.loop+' temps':d.titres[d.index]?.nom||'Prête');
      return
    }
    if(key==='sync'){
      const tempo=autre.bpm*autre.tempo/d.bpm;
      d.tempo=Math.max(70,Math.min(130,Math.round(tempo*100)/100));
      avis(d,tempo<70||tempo>130?'Limite de vitesse atteinte.':'Tempo calé.');miseAJour(d)
    }
    if(['tempo','bas','haut','bpm'].includes(key)){
      d[key]=Math.max(+el.min,Math.min(+el.max,+el.value));
      if(key==='bpm')el.value=d.bpm
    }
    regler(d);
    if(!d.a.paused&&['tempo','bpm','sync'].includes(key))Remix.suivreTempo(d.bpm*d.tempo/100)
  }
  function tick(){
    if(!ctx)return dessiner();
    const ref=reference();
    if(!ref.a.paused){
      // La grille MIDI suit le morceau dominant sans effacer les boucles et les effets.
      const bpm=ref.bpm*ref.tempo/100;
      if(referenceLiee!==ref.a){
        referenceLiee=ref.a;Remix.preparer({...ref.original,bpm},position)
      }
      Remix.suivreTempo(bpm)
    }
    for(const d of decks){
      repeter(d);
      const el=document.getElementById('deck-'+d.id);if(!el)continue;
      const bouton=el.querySelector('[data-dj="play"]'),texte=d.a.paused?'Lecture':'Pause';
      if(bouton.textContent!==texte)bouton.textContent=texte;
      el.querySelectorAll('output').forEach(out=>out.value=out.previousElementSibling.value);
      el.querySelector('b').textContent=(d.bpm*d.tempo/100).toFixed(1)+' BPM · '+Math.floor(d.a.currentTime)+' s';
      const seek=el.querySelector('[data-dj="seek"]');
      if(!seek.matches(':active'))seek.value=d.a.duration?1000*d.a.currentTime/d.a.duration:0;
      const g=el.querySelector('canvas').getContext('2d');g.clearRect(0,0,448,48);
      d.vu.getByteFrequencyData(d.sample);g.fillStyle=d.id?'#79e5c4':'#ff9367';
      d.sample.forEach((v,i)=>g.fillRect(i*7,48,5,-Math.max(1,v/5.5)))
    }
    dessiner()
  }
  function stop(){session++;reprise=[];Remix.reset();for(const d of decks){d.requete?.abort();d.a.pause()}}
  return {html,panneauStudio,handle,tick,fondu,stop,basculerBoucle,transport,ranger,actualiser,selectionnerA,
    chargerA:(...args)=>charger(decks[0],...args),
    audible:media=>decks.some(d=>d.a===media&&gain(d)>0&&master>0),
    get media(){const d=reference();return d.titres.length?d.a:null},
    get enPause(){return reprise.length>0},
    get balance(){
      const a=decks[0],b=decks[1];
      if(a.a.paused||b.a.paused)return 0;
      const gauche=a.gain.gain.value,droite=b.gain.gain.value;
      return (droite-gauche)/Math.max(.001,droite+gauche)
    },
    get enCours(){return decks.some(d=>!d.a.paused)},
    get titre(){
      const pistes=decks.filter(d=>!d.a.paused);
      if(!pistes.length&&toile)pistes.push(...(reprise.length?reprise:decks.slice(0,1)));
      return pistes.map(d=>d.titres[d.index]?.nom||d.nom).filter(Boolean).join(' × ')
    },
    get charge(){return decks.some(d=>d.titres.length)},
    niveau(v){master=v;if(bus)bus.gain.value=v},
    verifier(){actualiser();for(const d of decks)if(d.source&&!sources().some(x=>x.id===d.source)){vider(d);miseAJour(d);avis(d,'Sélection retirée')}}
  }
}
