'use strict';
// Énergie du signal après le mix et les effets. Les limites restent en Hz
// quelle que soit la fréquence d'échantillonnage de l'appareil.
function bandesMix(spectre,pas){
  let grave=0,medium=0,aigu=0,pointe=-Infinity;
  for(let i=1;i<spectre.length;i++){
    const hz=i*pas,db=spectre[i];
    pointe=Math.max(pointe,db);
    if(db< -90||hz>14000)continue;
    const puissance=10**(db/10);
    if(hz<=Math.max(155,pas))grave+=puissance;
    else if(hz<=2200)medium+=puissance;
    else aigu+=puissance
  }
  return {grave:Math.sqrt(grave),medium:Math.sqrt(medium),aigu:Math.sqrt(aigu),son:10**(pointe/20)}
}
// Le DJ, la foule et les lumières partagent les mêmes mesures et les départs des pads.
// Toutes les durées sont en secondes de l'AudioContext, sans minuterie d'interface.
function creerReactions(){
  let retourKick=-10;
  let effet=null,impact=-10,intensite=0,clap=-10,forceClap=0,dernier=-10;
  let dernierAppui=-10,montee=0,reference=0;
  let pic=0,precedent=0,dernierGrave=-10,dernierSon=-10,relance=false;
  let basses=0,voix=0,brillance=0,axe=0,course=0,ouverture=0,impulsion=0;
  const borne=x=>Math.max(0,Math.min(1,x));
  function sauter(t,force){
    // Le kick du Drop et son attaque mesurée ne comptent que pour un seul saut.
    if(t-impact<.15){intensite=Math.max(force,intensite);return}
    impact=t;intensite=force
  }
  function geste(m){
    const t=m.depart;
    if(m.nom==='kick'||m.nom==='drop'){
      const retour=m.nom==='drop'||relance||effet?.nom==='rise'||effet?.nom==='break';
      if(retour&&t-retourKick>.65)retourKick=t;
      sauter(t,m.force*(retour?1:.76));
      relance=false;dernierGrave=t;
      if(m.nom==='drop')effet=null
    }else if(m.nom==='clap'){clap=t;forceClap=m.force}
    else effet=m
  }
  function couper(){effet=null;relance=true}
  function image(t,temps,grave,son,cut,dosage,medium=0,aigu=0,balance=0){
    const dt=Math.max(0,t-dernier);
    if(dt>.5){pic=0;dernierGrave=-10;precedent=0;montee=0;reference=0;dernierAppui=-10}
    dernier=t;
    if(son>.002)dernierSon=t;
    const age=t-(effet?.depart??0),nom=effet?.nom;
    const duree=effet?.duree||1,p=borne(age/duree);
    const actif=age>=0&&age<duree;
    const force=effet?Math.min(effet.force,dosage):0;
    const fin=1-borne((age-duree)/(.9*temps));
    const pause=nom==='break'&&actif&&force>.35;
    if(pause)relance=true;
    // Le seuil suit le niveau de chaque titre. Un retour de grave vaut un saut
    // collectif, les pulsations ordinaires ne font que marquer les appuis.
    pic=Math.max(grave,pic*Math.exp(-dt/4));
    const seuil=Math.max(.006,pic*.48);
    const attaque=grave>precedent*1.35;
    const manque=t-dernierGrave;
    if(!cut&&!pause&&grave>=seuil){
      if(relance||(attaque&&dernierGrave>=0&&manque>temps*1.55)){
        if(t-retourKick>.65)retourKick=t;
        sauter(t,1)
      }
      if(attaque&&dernierGrave>=0&&t-dernierAppui>Math.max(.16,temps*.57))dernierAppui=t;
      dernierGrave=t;relance=false
    }
    precedent=grave;
    const niveau=borne(grave/Math.max(.012,pic));
    const calme=borne((t-dernierSon-.08)/.25);
    // Une attaque de basse marque les appuis. Quand les basses se retirent
    // et que les autres bandes restent présentes, les bras montent par vagues.
    const texture=medium+2*aigu;
    reference=Math.max(texture,reference*Math.exp(-dt/3));
    const appui=borne(1-(t-dernierAppui)/Math.min(.34,temps*.73))*(1-calme);
    const suspension=dernierGrave>=0?borne((t-dernierGrave)/temps-1.05):0;
    const cible=cut||pause?0:suspension*borne(texture/Math.max(.009,reference*.78));
    montee+=(cible-montee)*(1-Math.exp(-dt/(cible>montee?.52:.16)));
    const vagueSon=(1-calme)*Math.max(montee,appui*.43);
    let bras=0,bal=0;
    const retenue=pause?force:0;
    if(age>=0&&fin>0){
      const f=force*fin;
      if(nom==='rise')bras=f*borne(p*1.32);
      if(nom==='break')bras=f*.58*p;
      if(nom==='filter')bras=f*.7*Math.sin(p*Math.PI);
      if(nom==='reverse'||nom==='scratch')bal=f*Math.sin(p*Math.PI*(nom==='reverse'?-2:4));
      if(nom==='loop'||nom==='echo')bras=f*(nom==='echo'?1-p:.7)*(.55+.45*Math.cos(age/temps*2*Math.PI))
    }else if(!fin)effet=null;
    const u=borne((t-impact)/Math.min(.46,Math.max(.29,temps*.94)));
    const saut=4*u*(1-u)*intensite;
    const rappel=borne(1-(t-impact)/(temps*1.55))*intensite;
    bras=Math.max(bras,vagueSon,borne(1-(t-clap)/.32)*.85*forceClap,rappel,saut);
    // Attaque brève, extinction progressive. Le projecteur ne clignote pas entre deux mesures.
    const lisser=(v,cible,attaque,retour)=>v+(cible-v)*(1-Math.exp(-dt/(cible>v?attaque:retour)));
    const presence=1-calme;
    const poussée=borne(1-(t-impact)/.6)*intensite;
    const ouvertureFX=nom==='rise'?borne(p*1.12):nom==='filter'?Math.sin(p*Math.PI):0;
    const balayage=actif&&nom==='reverse'?1-2*force:1;
    const battement=nom==='loop'||nom==='echo'?bras:0;
    course+=Math.min(.1,dt)/temps*balayage*presence*(1-.83*retenue);
    basses=lisser(basses,borne(grave*7)*presence,.055,.23);
    voix=lisser(voix,borne(medium*11)*presence,.09,.26);
    brillance=lisser(brillance,borne(aigu*35+borne(1-(t-clap)/.32)*forceClap)*presence,.055,.25);
    axe=lisser(axe,Math.max(-1,Math.min(1,balance*.56+bal*.83)),.08,.08);
    ouverture=lisser(ouverture,Math.max(montee,ouvertureFX*fin*force)*presence,.09,.24);
    impulsion=lisser(impulsion,Math.max(poussée,appui*.55)*presence,.045,.24);
    const lumiere={basses,voix,brillance,axe,course,ouverture,impulsion,battement,
      niveau:presence*(1-.8*retenue)};
    // Le DJ garde les deux mains en l'air un peu plus longtemps que le saut.
    // La montée et le retour aux platines sont calés sur l'horloge du son.
    const depuis=t-retourKick,maintien=Math.min(.85,Math.max(.4,temps*1.4));
    const lever=borne(Math.min(depuis/.17,1-(depuis-maintien)/.34));
    const leveeDJ=lever*lever*(3-2*lever)*presence;
    return {bras,saut,bal,leveeDJ,calme:Math.max(calme,retenue*.65),accent:Math.max(saut,appui,niveau*.36*(1-retenue)),lumiere}
  }
  return {geste,couper,image}
}

// Le clic droit est traité dès l'appui. Le menu natif peut être reçu après
// le relâchement, ou ne jamais parvenir à la page dans un navigateur intégré.
function brancherLooper(fenetre,doc,basculer){
  let appui=null,traite=null;
  const zone=e=>e.target.closest?.('.fx-loop,.fx-looper,[data-dj="loop"],[data-boucle]');
  const capture={capture:true,passive:false};
  function absorber(e){e.preventDefault();e.stopImmediatePropagation()}
  function annuler(){if(appui)clearTimeout(appui.timer);appui=null}
  function activer(el){
    annuler();
    if(!el?.isConnected)return;
    traite=el;basculer(el)
  }
  function presser(e){
    annuler();traite=null;
    const el=zone(e);
    if(!el)return;
    if(e.button===2){absorber(e);activer(el);return}
    if(e.pointerType==='touch'&&!e.target.closest('select')){
      appui={x:e.clientX,y:e.clientY,timer:setTimeout(()=>activer(el),520)}
    }
  }
  fenetre.addEventListener('pointerdown',presser,capture);
  fenetre.addEventListener('mousedown',e=>{
    if(e.button!==2)return;
    if(fenetre.PointerEvent&&traite&&traite===zone(e))absorber(e);
    else presser(e)
  },capture);
  fenetre.addEventListener('pointermove',e=>{
    if(appui&&Math.hypot(e.clientX-appui.x,e.clientY-appui.y)>12)annuler()
  },true);
  for(const nom of ['pointerup','pointercancel','blur'])fenetre.addEventListener(nom,annuler,true);
  doc.addEventListener('visibilitychange',annuler);
  fenetre.addEventListener('keydown',()=>{traite=null},true);
  fenetre.addEventListener('contextmenu',e=>{
    const el=zone(e);if(!el)return;
    absorber(e);
    if(traite!==el)activer(el)
  },capture);
  fenetre.addEventListener('auxclick',e=>{if(e.button===2&&zone(e))absorber(e)},capture);
  fenetre.addEventListener('click',e=>{
    if(traite&&traite===zone(e)&&e.detail!==0)absorber(e)
  },capture)
}

// Régie locale. Un seul graphe audio pour le jeu rapide, la carrière et les platines.
const Remix=(()=>{
  let ctx,port,opening,input,master,analyser,data,spectre,api,samples,kickImporte;
  let gains=[1,1,1,1];
  function voies(niveaux=[1,1,1,1]){
    gains=niveaux;
    if(!ctx)return;
    kickImporte.gain.setTargetAtTime(gains[0],ctx.currentTime,.006);
    samples.gain.setTargetAtTime(gains[3],ctx.currentTime,.006);
    port?.postMessage({id:'voies',gains})
  }
  let foule=creerReactions(),revision=0,ferme=false;
  let autoLoop=null,ordreLoop=0;
  let volume=30,muet=false,amount=1,cut=false,tone=0,debutTampon=0;
  let catalog=[],byId=new Map(),etat='Tes fichiers restent sur ton appareil.',filtre='titre',query='',premier=0,local=-1;
  let source,clock,bpm=145,offset=0,quant=true,taille=2,force=.78,midi=null,midiNom='',generation=0;
  let kick=null,nomKick='',kickSeq=0,msg='Choisis une piste ou lance la boucle du studio.',actif='',last=0;
  const mediaNodes=new Set();
  const notesPerso=new Map(),choixMidi=new Map();
  const $=sel=>document.querySelector(sel);
  const esc=x=>api.esc(String(x));
  const padList=[
    ['kick','Kick','Q','Impact'],['clap','Clap','S','Percussion'],['acid','Acid','D','Synthé'],['midi','MIDI','F','Phrase'],
    ['reverse','Reverse','W','À rebours'],['scratch','Scratch','X','Vinyle'],['echo','Écho','C','3 rappels'],['loop','Loop','V','2 passages'],
    ['break','Break','B','Coupe-bas'],['filter','Filtre','N','Balayage'],['rise','Montée','G','Ouverture'],['drop','Drop','H','Relance']
  ];
  const types=[['titre','Titres'],['paire','Audio + MIDI'],['loop','Boucles'],['kick','Kicks'],['midi','MIDI'],['tout','Tout']];
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
  function sourceCourante(){return api.mix.titre||api.titre()}
  const lecteur=()=>$('.dj-reglages')?api.mix.media:Son.media;
  function cssText(sel,value){const el=$(sel);if(el&&el.textContent!==String(value))el.textContent=value}
  function info(text){
    msg=text;cssText('#fx-info',msg);
    if(!$('#fx-info')&&!$('#panel').open)api.flash(text)
  }
  async function open(){
    if(!ctx){
      ctx=new AudioContext({latencyHint:'interactive'});
      input=ctx.createGain();master=ctx.createGain();master.gain.value=muet?0:volume*.006;
      samples=ctx.createGain();kickImporte=ctx.createGain();
      const limit=ctx.createDynamicsCompressor();limit.threshold.value=-10;limit.ratio.value=8;limit.attack.value=.003;
      analyser=ctx.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=0;
      spectre=new Float32Array(analyser.frequencyBinCount);data=new Uint8Array(analyser.fftSize);
      limit.connect(analyser).connect(master).connect(ctx.destination);
      opening=ctx.audioWorklet.addModule('effets.js?v=22').then(()=>{
        const fx=new AudioWorkletNode(ctx,'onde-remix',{numberOfInputs:2,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'});
        port=fx.port;input.connect(fx).connect(limit);
        samples.connect(fx,0,1);kickImporte.connect(fx,0,1);
        voies(gains);appliquer();
        port.onmessage=e=>{
          if(e.data.id==='autoLoop'&&autoLoop?.ordre===e.data.ordre){
            autoLoop=e.data.duree?e.data:null;
            afficherLoop();
            info(autoLoop?'Auto-loop · '+autoLoop.duree.toFixed(2).replace('.',',')+' s en boucle · Arrêter dans le looper.':'Attends le premier temps avant de boucler.')
          }
          if(e.data.id==='geste'&&e.data.revision===revision&&!muet&&volume>0)(foule??=creerReactions()).geste(e.data);
          if(e.data.id==='drop'&&cut){cut=false;appliquer()}
        };
        fx.onprocessorerror=()=>info('Le traitement audio est interrompu. Recharge la page.')
      })
    }
    await Promise.all([ctx.resume(),opening]);return ctx
  }
  function reaction(){
    if(!ctx||ctx.state!=='running'||muet||!volume||(!api.enCours()&&!boucles.size)){
      if(foule)foule=null;
      return {calme:1,lumiere:null}
    }
    foule??=creerReactions();
    // L'analyseur est placé après les deux platines, l'égaliseur, les pads et le limiteur.
    analyser.getFloatFrequencyData(spectre);
    const {grave,medium,aigu,son}=bandesMix(spectre,ctx.sampleRate/analyser.fftSize);
    const etat=foule.image(ctx.currentTime,60/bpm,grave,son,cut,amount,medium,aigu,api.mix.balance);
    if(autoLoop?.duree){
      const phase=(ctx.currentTime-autoLoop.depart)/autoLoop.duree;
      etat.lumiere.battement=Math.max(etat.lumiere.battement,amount*(.5+.5*Math.cos(2*Math.PI*phase)))
    }
    return etat
  }
  function niveau(){
    if(master)master.gain.setTargetAtTime(muet?0:volume*.006,ctx.currentTime,.006);
    const el=$('[data-fx="mute"]');
    if(el){el.textContent=muet?'Muet':'Volume';el.setAttribute('aria-label',muet?'Rétablir le son':'Couper le son');el.setAttribute('aria-pressed',String(muet))}
  }
  function appliquer(){
    if(cut&&!ferme)foule?.couper();
    ferme=cut;
    port?.postMessage({id:'mix',amount,cut,tone});
    cssText('#fx-percent',Math.round(amount*100)+' %');
    cssText('#fx-color',couleur());
    const el=$('[data-fx="cut"]');
    if(el){el.textContent=cut?'Rouvrir la piste':'Cut piste';el.setAttribute('aria-pressed',String(cut))}
  }
  function couleur(){return !tone?'Neutre':(tone<0?'Graves ':'Aigus ')+Math.round(Math.abs(tone)*100)+' %'}
  function direct(){
    tone=0;cut=false;appliquer();
    if($('#fx-tone'))$('#fx-tone').value=0
  }
  function etatLecture(joue){
    if(joue&&ctx)debutTampon=ctx.currentTime;
    msg=joue?(cut?'Piste coupée · Joue un pad en solo. Drop rouvre la piste.':'Lecture · '+bpm+' BPM'):'En pause · Reprends la piste pour jouer.';
    cssText('#fx-info',msg)
  }
  function reset(){
    couperSamples();autoLoop=null;afficherLoop();
    debutTampon=ctx?.currentTime||0;
    foule=creerReactions();port?.postMessage({id:'reset',revision:++revision});actif='';
    for(const node of mediaNodes){try{node.stop()}catch{}}
    mediaNodes.clear()
  }
  function now(){return clock?.()||0}
  function setBpm(value,manuel=false){
    bpm=Math.max(40,Math.min(300,Math.round((+value||145)*100)/100));
    if(manuel&&source)notesPerso.set(source.id,{bpm,offset});
    const el=$('#fx-bpm');if(el)el.value=bpm
  }
  async function assoc(obj,auto=false){
    const gen=++generation;midi=null;midiNom='';
    if(!auto&&source)choixMidi.set(source.id,obj?.id??null);
    if(!obj){if(!auto)info('Liaison MIDI retirée.');return}
    try{
      const meta=lireMidi(await lire(obj,8*1024*1024));
      if(gen!==generation)return;
      midi=meta;midiNom=obj.nom;
      if(!source?.bpm&&!notesPerso.has(source?.id)&&(obj.bpm||meta.bpm))setBpm(obj.bpm||meta.bpm);
      if(!auto)info(meta.notes.length?'MIDI prêt · appuie sur F pour jouer la phrase.':'Carte de tempo · aucune note à jouer.')
    }catch{if(gen===generation)info('Impossible de lire ce MIDI. Essaie un fichier standard de type 0 ou 1.')}
  }
  function preparer(src,position=null){
    source=src;clock=position;
    const prev=notesPerso.get(src.id);offset=prev?.offset||0;
    setBpm(prev?.bpm||src.bpm||145);
    const id=choixMidi.has(src.id)?choixMidi.get(src.id):src.midi;
    assoc(byId.get(id),true);
    if(!position){msg='Lance la lecture · A pour le Cut · R pour le son direct';cssText('#fx-info',msg);return}
    info(src.bpm||prev?'Lecture · '+bpm+' BPM':'Tempo à vérifier · règle les BPM et cale le premier temps.')
  }
  function bind(src,position){
    reset();preparer(src,position)
  }
  async function lire(obj,limite){
    if(obj.file){
      if(obj.file.size>limite)throw Error();
      return obj.file.arrayBuffer()
    }
    throw Error('Sélectionne un fichier sur ton appareil.');
  }
  async function affecterKick(obj){
    const seq=++kickSeq;
    if(!obj){kick=null;nomKick='';return info('Kick de synthèse rétabli.')}
    try{
      const c=await open(),buf=await c.decodeAudioData(await lire(obj,12*1024*1024));
      if(seq!==kickSeq)return;
      if(buf.duration>12)throw Error();
      kick=buf;nomKick=obj.nom;info('Kick chargé · '+nomKick)
    }catch{info('Choisis un kick audio de 12 secondes et 12 Mo maximum.')}
  }
  // Les sons du looper ont leur propre lecture, indépendante de la boucle du mix.
  const boucles=new Map();
  const idsSons=['kick','clap','acid','midi'];
  function attributsSon(cle){
    const etat=boucles.get(cle);
    return `data-boucle="${cle}" aria-pressed="${!!etat}" aria-busy="${!!etat?.attente}" aria-keyshortcuts="Shift+Enter"`
  }
  function montrerSamples(){
    document.querySelectorAll('[data-boucle]').forEach(el=>{
      const etat=boucles.get(el.dataset.boucle);
      el.setAttribute('aria-pressed',String(!!etat));
      el.setAttribute('aria-busy',String(!!etat?.attente))
    })
  }
  function couperSample(cle){
    const s=boucles.get(cle);
    if(!s)return;
    boucles.delete(cle);
    if(s.synthese)port.postMessage({id:'finSample',cle});
    if(s.media){
      s.media.onerror=null;
      s.media.pause();s.media.removeAttribute('src');s.media.load();
      s.noeud?.disconnect();s.gain.disconnect()
    }else if(s.noeud){
      const t=ctx.currentTime;
      s.gain.gain.setTargetAtTime(0,t,.002);
      s.noeud.stop(s.depart>t?t:t+.012)
    }else s.gain?.disconnect()
  }
  function couperSamples(){
    if(!boucles.size)return;
    for(const cle of boucles.keys())couperSample(cle);
    montrerSamples()
  }
  function departSon(){
    const beat=60/bpm;
    const origine=boucles.values().next().value?.depart;
    const temps=api.enCours()?now()-offset:origine==null?0:ctx.currentTime-origine;
    const phase=((temps%beat)+beat)%beat;
    return ctx.currentTime+Math.max(.008,quant&&phase>.035?beat-phase:0)
  }
  async function basculerSample(cle){
    const ancien=boucles.get(cle);
    if(ancien){
      couperSample(cle);montrerSamples();
      return info(ancien.nom+' · boucle arrêtée.')
    }
    const a=byId.get(Number(cle)),pad=padList.find(p=>p[0]===cle);
    if(!a&&!idsSons.includes(cle))return;
    const fichier=a?.type==='midi'?null:a;
    let tampon=cle==='kick'?kick:null;
    const s={nom:a?.nom??(tampon?nomKick:pad[1]),attente:true};
    boucles.set(cle,s);
    // Garder aussi à portée les sons lancés depuis une autre page de la bibliothèque.
    if(a)document.querySelectorAll('.fx-local-pads').forEach(el=>{
      if(!el.querySelector('[data-boucle="'+cle+'"]'))el.insertAdjacentHTML('afterbegin',boutonSon(a))
    });
    montrerSamples();
    const courant=()=>boucles.get(cle)===s;
    const erreur=()=>{
      if(!courant())return;
      couperSample(cle);montrerSamples();
      info(s.nom+' · impossible de lire ce sample.')
    };
    try{
      const c=await open();
      if(!courant())return;
      let partition=midi;
      if(a?.type==='midi')partition=lireMidi(await lire(a,8*1024*1024));
      // Boucler le fichier entier. Les pistes lourdes sont lues en flux.
      if(fichier&&fichier.file.size<=8*1024*1024)
        tampon=await c.decodeAudioData(await fichier.file.arrayBuffer());
      // Un arrêt ou un nouvel appui pendant le décodage invalide cette lecture.
      if(!courant())return;
      s.depart=departSon();
      if(tampon||fichier){
        const g=s.gain=c.createGain();g.gain.value=force;g.connect(cle==='kick'?kickImporte:samples);
        if(tampon){
          const n=s.noeud=c.createBufferSource();
          n.buffer=tampon;n.loop=true;n.connect(g);
          n.onended=()=>{n.disconnect();g.disconnect()};
          n.start(s.depart)
        }else{
          const media=s.media=new Audio(enregistrer(fichier).url);
          media.loop=true;media.onerror=erreur;
          s.noeud=c.createMediaElementSource(media);s.noeud.connect(g);
          await media.play();
          if(!courant())return
        }
      }else{
        const phrase=motifSon(a?'midi':cle,partition);
        if(!phrase){
          boucles.delete(cle);montrerSamples();
          return info('Choisis un MIDI contenant des notes.')
        }
        s.synthese=true;
        port.postMessage({id:'debutSample',cle,bpm,at:Math.round(s.depart*c.sampleRate),...phrase})
      }
      s.attente=false;montrerSamples();
      info('∞ '+s.nom+' en boucle · Clic droit sur le sample pour arrêter.')
    }catch{erreur()}
  }
  function motifSon(id,partition){
    const notes=[],beat=60/bpm;
    let temps=1;
    function note(n,t,dur,vel,ch){
      const son=ch!==9?'note':n===35||n===36?'kick':[38,39,40].includes(n)?'clap':'hat';
      notes.push({id:son,t,bpm,hz:440*2**((n-69)/12),dur:Math.max(.06,Math.min(2,dur)),amp:vel*force})
    }
    if(id==='midi'){
      if(!partition?.notes.length)return null;
      const first=partition.notes[0].t;
      for(const n of partition.notes){
        const t=n.t-first;
        if(t>=8||notes.length>=128)break;
        note(n.n,t,n.len*beat,n.vel/127,n.ch);
        temps=Math.min(8,Math.max(temps,Math.ceil(t+n.len)))
      }
    }else if(id==='acid'){
      const motif=partition?.notes?.length?partition.notes.slice(0,8).map(n=>n.n%12):[0,0,7,3,10,7,5,3];
      for(let j=0;j<8;j++)note(36+motif[j%motif.length],j/4,beat*.28,.95,0);
      temps=2
    }else notes.push({id,t:0,amp:force,bpm});
    return {notes,temps}
  }
  function send(id,t,options={}){
    if(id==='kick'&&kick){
      const a=ctx.createBufferSource(),g=ctx.createGain();
      a.buffer=kick;const end=t+Math.min(kick.duration,60/bpm*1.6);
      g.gain.setValueAtTime(options.amp||force,t);g.gain.setTargetAtTime(0,end-.016,.005);
      a.connect(g).connect(kickImporte);a.onended=()=>{mediaNodes.delete(a);a.disconnect();g.disconnect()};
      mediaNodes.add(a);a.start(t);a.stop(end);
      port.postMessage({id:'sampleKick',bpm,at:Math.round(t*ctx.sampleRate)});return
    }
    port.postMessage({id,bpm,at:Math.round(t*ctx.sampleRate),...options})
  }
  function actionLoop(){
    return !autoLoop?'Activer':autoLoop.duree?'Arrêter':'Annuler'
  }
  let limiteSons=40;
  function boutonSon(a){
    return `<button data-fx="sonLocal" ${attributsSon(String(a.id))} aria-label="${esc(a.nom)}" title="${esc(a.folder+a.nom)} · Clic droit pour boucler ou arrêter"><b>${esc(a.nom)}</b></button>`
  }
  function fichiersLooper(){
    const visibles=catalog.slice(0,limiteSons);
    for(const cle of boucles.keys()){
      const a=byId.get(Number(cle));
      if(a&&!visibles.includes(a))visibles.unshift(a)
    }
    const plus=limiteSons<catalog.length?'<button data-fx="plusSons">Voir plus</button>':'';
    return visibles.map(boutonSon).join('')+plus
  }
  function actualiserSons(){
    document.querySelectorAll('.fx-local-pads').forEach(el=>{el.innerHTML=fichiersLooper()})
  }
  function boucleMix(titre){
    return `<div class="fx-looper" data-etat="${autoLoop?autoLoop.duree?'actif':'attente':'repos'}">
        <span class="fx-loop-nom"><span aria-hidden="true">∞</span> ${titre}</span>
        <select id="fx-taille" aria-label="Durée de boucle courte" ${autoLoop?'disabled':''}>${[1,2,4,8].map(n=>`<option value="${n}" ${n===taille?'selected':''}>${n} temps</option>`).join('')}</select>
        <button data-fx="autoLoop" aria-pressed="${!!autoLoop}" aria-keyshortcuts="Shift+V" title="Répéter l’extrait du mix en continu · Maj + V">${actionLoop()}</button>
      </div>`
  }
  function looper(compact=false){
    return `<div class="fx-bank" role="group" aria-label="Looper">
      ${boucleMix('Looper')}
      <div class="fx-sample-title"><b>Samples</b><span>Clic droit · boucle / arrêt</span><button data-fx="files" aria-label="Ajouter des samples">+ Audio</button></div>
      ${pads(compact,idsSons)}
      <div class="fx-local-pads">${fichiersLooper()}</div>
    </div>`
  }
  function afficherLoop(){
    document.querySelectorAll('.fx-looper').forEach(el=>{
      el.dataset.etat=autoLoop?autoLoop.duree?'actif':'attente':'repos';
      const bouton=el.querySelector('button');
      bouton.textContent=actionLoop();
      bouton.setAttribute('aria-pressed',String(!!autoLoop));
      el.querySelector('select').disabled=!!autoLoop
    });
    document.querySelectorAll('[data-fx="loop"]').forEach(el=>{
      const actif=!!autoLoop;
      el.setAttribute('aria-pressed',String(actif));
      el.querySelector('b').textContent=actif?'∞ Auto-loop':'Loop';
      const detail=el.querySelector('span');
      if(detail)detail.textContent=actif?'Arrêt dans Looper':'2 passages'
    })
  }
  function basculerLoop(){
    if(autoLoop){
      autoLoop=null;port?.postMessage({id:'finAuto'});afficherLoop();
      if(actif==='loop')actif='';
      return info('Auto-loop arrêté.')
    }
    if(!port||!api.enCours())return info($('.t-platines')?'Charge un morceau sur A ou B avant d’activer le looper.':'Appuie sur Lecture avant d’activer le looper.');
    const beat=60/bpm,phase=((now()-offset)%beat+beat)%beat;
    const attente=quant&&phase>.035?beat-phase:0;
    // Au démarrage, attendre que le tampon contienne l'extrait entier.
    // Si une boucle courte existe déjà, le moteur la reprend sans cette attente.
    let depart=ctx.currentTime+Math.max(.008,attente);
    const manque=debutTampon+taille*beat-depart;
    if(manque>0)depart+=quant?Math.ceil(manque/beat)*beat:manque;
    autoLoop={ordre:++ordreLoop};
    send('autoLoop',depart,{beats:taille,ordre:autoLoop.ordre});
    afficherLoop();info('Auto-loop armé · '+taille+' temps…')
  }
  function jouer(id,arg){
    if(id==='dry'){
      couperSamples();autoLoop=null;afficherLoop();
      direct();foule=creerReactions();port?.postMessage({id,revision:++revision});for(const n of mediaNodes){try{n.stop()}catch{}}mediaNodes.clear();
      actif='';return info('Effets coupés · son direct')
    }
    if(!port||!api.enCours())return info('Lance la lecture avant de jouer les pads.');
    let beat=60/bpm,phase=((now()-offset)%beat+beat)%beat;
    const wait=quant&&phase>.035?beat-phase:0;
    const t=ctx.currentTime+Math.max(.008,wait);
    const units=id==='loop'?(arg||taille):id==='reverse'?2:1;
    if(['reverse','loop','scratch'].includes(id)&&ctx.currentTime+wait-debutTampon<.06)return info('Laisse passer le premier temps.');
    let label=padList.find(x=>x[0]===id)?.[1]||({volume:'Niveau',eq:'Égalisation',pan:'Panoramique'})[id]||id;
    if(idsSons.includes(id)){
      const motif=motifSon(id,midi);
      if(!motif)return info('Choisis un MIDI contenant des notes.');
      for(const {id:son,t:instant,...options} of motif.notes)send(son,t+instant*beat,options);
      if(id==='midi')label+=' · '+motif.notes.length+' notes'
    }else{
      send(id,t,{amp:force,beats:units,arg});
      if(id==='loop')label+=' · '+units+' temps'
    }
    const beats={reverse:2,scratch:1,echo:4,loop:2*units,break:4,drop:2,rise:4,filter:4,volume:2,eq:2,pan:2}[id];
    const duree=(Math.max(.008,wait)+(beats?beats*beat:.38))*1000;
    actif=id;last=performance.now()+duree;
    info(label+(cut&&id!=='drop'?' · solo':'')+(quant?' · calé sur le temps':' · direct'));
    return duree
  }
  function pad(style,i){
    if(style===0||style===3)return jouer(['kick','clap','acid','echo'][i]);
    if(style===1)return jouer('volume',[-8,-4,4,8][i]);
    if(style===2)return jouer('eq',i);
    if(style===6&&!api.mix.enCours)return jouer('pan',[-1,-.38,.38,1][i]);
    if(style===7)return jouer('loop',2**i);
    if(style===21)return jouer(['kick','reverse','scratch','drop'][i])
  }
  function pads(compact=false,selection=null){
    return `<div class="fx-pads ${compact?'fx-mini':''}">${padList.map(([id,n,key,h],j)=>{
      const sample=idsSons.includes(id),loop=id==='loop',actif=loop&&autoLoop;
      if(selection?!selection.includes(id):sample)return '';
      const titre=sample?'Clic droit ou appui long · Boucle / arrêt':loop?'Clic droit, appui long ou Maj + V · Auto-loop':h+' · '+key;
      const attrs=sample?attributsSon(id):loop?'aria-pressed="'+!!autoLoop+'"':'';
      return `<button data-fx="${id}" class="fx-pad fx-${id}" aria-label="${n}" title="${titre}" ${attrs}><kbd>${key}</kbd>${compact?'':signal(id,j)}<b>${actif?'∞ Auto-loop':n}</b>${compact?'':'<span>'+(actif?'Arrêt dans Looper':h)+'</span>'}</button>`
    }).join('')}</div>`
  }
  function signal(id,j){
    const paths=['M2 14Q6 -8 10 14T20 14T31 14T44 14T60 14','M2 14L7 3L11 24L16 10L20 16L26 2L30 26L34 11L39 16L46 4L51 22L57 14','M2 20L14 5V20L26 5V20L38 5V20L50 5V20H59','M2 21H13M15 14H24M26 6H39M41 14H49M51 9H59','M31 4L14 14L31 24ZM51 4L34 14L51 24Z','M2 14Q12 -7 18 14T31 14T43 14T58 14M25 25L35 2','M5 4V24M12 8V20M21 5V23M28 10V18M36 8V20M44 11V17M54 12V16','M14 8H45Q58 8 51 18L47 21M47 21H16Q3 21 9 10L14 8L10 3M47 21L52 26','M2 8H19V21H42V8H58','M2 5H20Q32 5 38 14T59 23','M2 24L22 20L39 13L58 3M47 3H58V14','M2 3H18V24L25 6L34 24L41 9L49 21L58 12'];
    return `<svg width="48" height="23" viewBox="0 0 62 28" aria-hidden="true"><path d="${paths[j]}" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" fill="none"/></svg>`
  }
  function niveauHTML(){
    return `<div class="fx-level"><button data-fx="mute" aria-label="${muet?'Rétablir le son':'Couper le son'}" aria-pressed="${muet}">${muet?'Muet':'Volume'}</button>
      <input id="fx-volume" type="range" min="0" max="100" value="${volume}" aria-label="Volume général"></div>`
  }
  function consoleMix(mini=false,mode='studio'){
    const complet=mode==='studio'||mode==='rapide';
    return `<div class="t-head fx-transport"><div class="fx-current"><small><span class="fx-loop-label">↻ Titre en boucle</span> <span id="fx-time">${fmt(now())} · ${bpm} BPM</span></small><h3 id="fx-nom">${esc(sourceCourante())}</h3></div>
        <button class="fx-play" data-fx="play" id="fx-play">${api.enCours()?'Pause audio':Son.paused?'Reprendre':'Lecture'}</button></div>
      <div class="fx-scope"><canvas width="840" height="82" id="fx-vue" aria-label="Signal du mix avant volume général"></canvas><div class="fx-pulse"><i></i><i></i><i></i><i></i></div></div>
      <input id="fx-pos" aria-label="Position de lecture" type="range" min="0" max="1000" value="0" hidden>
      <div class="fx-strip" ${complet?'':'hidden'}>
        <button data-fx="cut" aria-pressed="${cut}" title="Couper la piste et jouer les pads en solo · A">${cut?'Rouvrir la piste':'Cut piste'}</button>
        <label><span>Effets <output id="fx-percent">${Math.round(amount*100)} %</output></span><input id="fx-wet" type="range" aria-label="Dosage des effets" min="0" max="100" value="${Math.round(amount*100)}"></label>
        <label><span>Filtre <output id="fx-color">${couleur()}</output></span><input id="fx-tone" type="range" aria-label="Filtre graves à aigus" min="-100" max="100" value="${Math.round(tone*100)}"></label>
        <button data-fx="dry" title="Revenir à la piste seule · R">Son direct</button>
      </div>
      <div class="fx-options">
        ${mini?'':`<label>BPM<input id="fx-bpm" type="number" step=".01" min="40" max="300" value="${bpm}"></label>
        <button data-fx="ancre" title="Appuie sur le premier kick pour aligner les temps">Temps 1</button>`}
        <button data-fx="quant" ${complet?'':'hidden'} aria-pressed="${quant}">${quant?'Calé':'Direct'}</button>
        ${niveauHTML()}
      </div>
      ${mode==='studio'?looper(mini):''}
      ${complet?pads(mini):''}<div id="fx-info" role="status">${complet?esc(msg):''}</div>`
  }
  function html(apercu='',parc){
    return `<div class="t-head fx-title"><div><small>Studio · FM Tribe</small><h2>Remix live</h2></div>
      <div class="t-wrap"><button data-go="musique">Radios et CD</button><button data-fx="folder">Ajouter un dossier</button><button data-fx="files">+ Audio / MIDI</button></div></div>
      ${api.mix.panneauStudio(parc,api.song().id)}
      <div class="fx-layout">${apercu}<section class="t-card fx-board">
       ${consoleMix()}
       <div class="fx-link"><b>Midi</b><span id="fx-midi">Automatique</span><button data-fx="delmidi">Délier</button></div>
       <div class="fx-link"><b>Kick</b><span id="fx-kick">Synthèse</span><button data-fx="delkick">Réinitialiser</button></div>
      </section>
      <section class="t-card fx-library"><div class="t-head"><h3>Ma musique</h3><span class="t-tag good" id="fx-count"></span></div>
       <input type="search" aria-label="Rechercher un morceau" id="fx-q" placeholder="Titre, dossier ou BPM…" value="${esc(query)}">
       <div class="fx-types">${types.map(([key,n])=>`<button data-fx="type" data-id="${key}" aria-pressed="${filtre===key}">${n}</button>`).join('')}</div>
       <div class="fx-list" id="fx-items"></div>
       <div class="t-head fx-pages"><button data-fx="prev">Précédent</button><span id="fx-page"></span><button data-fx="next">Suivant</button></div>
       <p id="fx-index" class="tiny"></p></section></div>
       <p class="tiny">Clic droit sur un sample pour le répéter, deuxième clic droit pour l’arrêter. Au clavier, utilise Maj + Entrée sur le sample. Temps 1 recale la grille sur le kick. En mode calé, les pads partent au prochain temps. Le MIDI joue jusqu’à huit temps au tempo du morceau. Le titre entier tourne en boucle. A coupe la piste pour jouer les pads en solo. R rétablit le son direct. Loop joue deux passages. Pour répéter l’extrait en continu, utilise Activer dans le looper, le clic droit sur Loop ou Maj + V.</p>`
  }
  // L'index numérique du serveur change quand un fichier est ajouté ou déplacé.
  // Deux empreintes de la référence relative évitent d'exporter des noms de dossiers.
  function identifiant(a){
    if(a.file)return 'file-'+a.id;
    if(a.ref)return a.ref;
    let x=2166136261,y=5381;
    const nom=a.folder+a.nom+'.'+a.ext;
    for(let i=0;i<nom.length;i++){
      const n=nom.charCodeAt(i);
      x=Math.imul(x^n,16777619);
      y=(Math.imul(y,33)^n)>>>0
    }
    return a.ref='local-'+(x>>>0).toString(36)+'-'+y.toString(36)
  }
  function retrouver(id){
    if(!id.startsWith('local-'))return;
    const titres=catalog.filter(a=>a.type!=='midi'&&identifiant(a)===id);
    if(titres.length===1)return enregistrer(titres[0])
  }
  function ligne(a){
    const estMidi=a.type==='midi',joue=source?.id===identifiant(a);
    const desc=[a.ext.toUpperCase(),a.bpm?a.bpm+' BPM':'',a.midi!=null?'MIDI':'',a.folder.split('/').filter(Boolean).at(-1)].filter(Boolean).join(' · ');
    return `<div class="fx-file ${joue?'is-on':''}"><button data-fx="${estMidi?'lier':'piste'}" data-id="${a.id}" ${attributsSon(String(a.id))} title="${esc(a.folder+a.nom)} · Clic droit pour boucler ou arrêter"><span>${estMidi?'♫':'▶'}</span><div><b>${esc(a.nom)}</b><small>${esc(desc)}</small></div></button>${!estMidi&&['kick','sample'].includes(a.type)?'<button data-fx="sample" data-id="'+a.id+'" '+attributsSon(String(a.id))+'>Kick</button>':''}</div>`
  }
  let matches=0;
  function liste(){
    const el=$('#fx-items');if(!el)return;
    const words=norm(query).trim().split(/\s+/);
    const results=catalog.filter(a=>(filtre==='tout'||a.type===filtre||filtre==='paire'&&a.midi!=null)&&words.every(w=>a.tag.includes(w)));
    matches=results.length;if(premier>=matches)premier=0;
    el.innerHTML=results.slice(premier,premier+40).map(ligne).join('')||'<p class="tiny">'+(catalog.length?'Aucun résultat dans cette catégorie.':'Choisis une radio ou un CD dans FM Tribe, lance une boucle avec Lecture ou ajoute tes fichiers.')+'</p>';
    el.scrollTop=0;cssText('#fx-page',matches?`${premier+1}–${Math.min(matches,premier+40)} sur ${matches}`:'0');
    cssText('#fx-count',catalog.length.toLocaleString('fr-FR')+(catalog.length===1?' fichier':' fichiers'));cssText('#fx-index',etat);
    $('[data-fx="prev"]').disabled=!premier;$('[data-fx="next"]').disabled=premier+40>=matches;
    document.querySelectorAll('[data-fx="type"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===filtre)))
  }
  function ajouter(items){
    for(const a of items){
      
      a.tag=norm(a.nom+' '+a.folder+' '+(a.bpm||''));byId.set(a.id,a);catalog.push(a)
    }
    const paires=catalog.filter(x=>x.midi!=null).length;
    etat=paires.toLocaleString('fr-FR')+' associations par nom · Clique sur un MIDI pour le lier à la piste active.';
    liste()
  }
  function importer(files){
    const items=[],midis=new Map();
    for(const f of files){
      const ext=f.name.split('.').pop().toLowerCase();
      if(f.name.startsWith('.')||!['mid','midi','wav','ogg','mp3','m4a','aac','flac','opus'].includes(ext))continue;
      const nom=f.name.slice(0,-ext.length-1),folder=f.webkitRelativePath?.slice(0,-f.name.length)||'';
      const type=/^midi?$/.test(ext)?'midi':/loop/i.test(nom)?'loop':/kick/i.test(nom)?'kick':'titre';
      const bpm=+(nom.match(/(?:^|_|\s)([12]\d\d)(?:_|\s?bpm)/i)?.[1]||0);
      const a={id:local--,file:f,nom,folder,ext,type,bpm};items.push(a);
      if(type==='midi')midis.set(norm(nom),a.id)
    }
    if(!items.length)return info('Aucun audio ou MIDI compatible.');
    for(const a of items)if(a.type!=='midi')a.midi=midis.get(norm(a.nom));
    ajouter(items);catalog=items.concat(catalog.slice(0,-items.length));
    limiteSons=40;actualiserSons();
    // Récents est utilisable dès l'import, même sans passage par Lecture.
    // Ne pas créer de milliers d'URL pour les gros dossiers.
    for(const a of items.filter(x=>x.type!=='midi').slice(0,12))enregistrer(a);
    api?.mix.actualiser?.();
    filtre='tout';premier=0;query='';if($('#fx-q'))$('#fx-q').value='';
    liste();
    if(items.length===1&&items[0].type==='midi')assoc(items[0]);
    else info(items.length===1?'Fichier ajouté dans Récents.':items.length+' fichiers ajoutés pour cette session.')
  }
  function enregistrer(a){
    const id=identifiant(a);
    let s=Son.fichiers.find(x=>x.id===id);
    if(!s){
      s={id,kind:'file',nom:a.nom,url:URL.createObjectURL(a.file),midi:a.midi,bpm:a.bpm};
      Son.fichiers.push(s)
    }
    return s
  }
  function piste(a){
    if(!a||a.type==='midi')return;
    api.choisir(enregistrer(a));
    document.querySelectorAll('.fx-file').forEach(item=>item.classList.toggle('is-on',item.querySelector('button').dataset.id===String(a.id)))
  }
  function touche(el){
    const k=el.dataset.fx,ref=el.dataset.id,a=byId.get(Number(ref));
    if(k==='type'){filtre=ref;premier=0;liste();return}
    if(k==='prev'||k==='next'){premier=Math.max(0,premier+(k==='prev'?-40:40));return liste()}
    if(k==='files'||k==='folder')return $(k==='files'?'#fx-files':'#fx-folder').click();
    if(k==='piste')return piste(a);
    if(k==='lier')return assoc(a);
    if(k==='delmidi')return assoc(null);
    if(k==='delkick'||k==='sample')return affecterKick(a);
    if(k==='plusSons'){limiteSons+=40;return actualiserSons()}
    if(k==='sonLocal')return basculerSample(el.dataset.boucle);
    if(k==='autoLoop')return basculerLoop();
    if(k==='play')return $('.dj-reglages')?api.mix.transport():api.play();
    if(k==='mute'){muet=!muet;return niveau()}
    if(k==='cut'){
      cut=!cut;appliquer();
      return info(cut?'Piste coupée · Joue un pad en solo. Drop rouvre la piste.':'Piste ouverte · lecture au même tempo.')
    }
    if(k==='ancre'){
      offset=now();setBpm(bpm,true);return info('Premier temps calé à '+fmt(offset)+'.')
    }
    if(k==='quant'){
      quant=!quant;el.setAttribute('aria-pressed',String(quant));el.textContent=quant?'Calé':'Direct';
      return info(quant?'Départ au prochain temps.':'Départ immédiat.')
    }
    jouer(k)
  }
  function config(options){
    api=options;preparer(api.song());
    brancherLooper(window,document,el=>{
      if(el.dataset.boucle)return basculerSample(el.dataset.boucle);
      if(el.dataset.dj==='loop')return api.mix.basculerBoucle(el);
      basculerLoop()
    });
    document.addEventListener('click',e=>{
      const el=e.target.closest('[data-fx]');
      if(el&&!el.disabled&&e.button===0)touche(el)
    });
    document.addEventListener('input',e=>{
      const el=e.target;
      if(el.id==='fx-volume'){volume=+el.value;muet=false;niveau()}
      if(el.id==='fx-wet'){amount=+el.value/100;appliquer()}
      if(el.id==='fx-tone'){tone=+el.value/100;appliquer()}
      if(el.id==='fx-q'){query=el.value;premier=0;liste()}
      if(el.id==='fx-pos'&&lecteur()?.duration){const m=lecteur();m.currentTime=m.duration*el.value/1000;reset()}
    });
    document.addEventListener('change',e=>{
      const el=e.target;
      if(el.id==='fx-bpm'){setBpm(el.value,true);info('Grille réglée à '+bpm+' BPM.')}
      if(el.id==='fx-taille')taille=+el.value;
      if(['fx-folder','fx-files'].includes(el.id)){importer(el.files);el.value=''}
    });
    window.addEventListener('keydown',e=>{
      if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||(e.target.type!=='range'&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))||$('#panel').open||!$('.fx-pads'))return;
      const key=e.key.toUpperCase();
      if(key==='ENTER'&&e.shiftKey&&e.target.dataset?.boucle){e.preventDefault();return basculerSample(e.target.dataset.boucle)}
      if(key==='V'&&e.shiftKey&&$('.fx-loop')){e.preventDefault();return basculerLoop()}
      if($('.t-platines')&&!['Q','S','D','F','B','G','H','V'].includes(key))return;
      if(key==='A'||key==='R'){e.preventDefault();return touche({dataset:{fx:key==='A'?'cut':'dry'}})}
      const pad=padList.find(x=>x[2]===e.key.toUpperCase());
      if(pad){
        e.preventDefault();
        jouer(pad[0])
      }
    });
    liste()
  }
  function tick(){
    const canvas=$('#fx-vue');
    if(!canvas&&!$('.fx-pads'))return;
    if(performance.now()>last)actif='';
    document.querySelectorAll('.fx-pad').forEach(el=>el.classList.toggle('fx-hit',el.dataset.fx===actif));
    if(!canvas)return;
    const joue=api.enCours(),media=lecteur(),dur=media?.duration||0;
    cssText('#fx-time',fmt(dur?media.currentTime:now())+(dur?' / '+fmt(dur):'')+' · '+bpm+' BPM');
    cssText('#fx-nom',sourceCourante());cssText('#fx-play',api.mix.enCours?'Pause du mix':joue?'Pause audio':$('.dj-reglages')?(api.mix.enPause?'Reprendre le mix':'Lecture'):Son.paused?'Reprendre':'Lecture');
    cssText('#fx-kick',nomKick||'Synthèse');cssText('#fx-midi',midi?midiNom+' · '+midi.notes.length+' notes':'Aucun MIDI lié');
    const pos=$('#fx-pos');pos.hidden=!dur;
    if(dur&&!pos.matches(':active'))pos.value=1000*media.currentTime/dur;
    const beat=((Math.floor((now()-offset)*bpm/60)%4)+4)%4;
    document.querySelectorAll('.fx-pulse i').forEach((el,i)=>el.classList.toggle('on',joue&&i===beat));
    const g=canvas.getContext('2d');g.clearRect(0,0,840,82);
    const signal=joue||boucles.size>0;
    if(signal&&analyser)analyser.getByteTimeDomainData(data);
    g.strokeStyle=signal?'#81f1cd':'#746882';g.lineWidth=2;g.beginPath();
    for(let i=0;i<840;i++){
      const y=signal&&data?(data[i]-128)*.32:Math.sin(i*.15)*(6+5*Math.sin(i*.031))*Math.sin(i*.009);
      g.lineTo(i,41+y)
    }
    g.stroke()
  }
  function suivreTempo(v){if(v&&v!==bpm)setBpm(v)}
  return {config,html,retrouver,reaction,pads,looper,compact:mode=>consoleMix(true,mode),enBoucle:cle=>!!boucles.get(cle)&&!boucles.get(cle).attente,niveauHTML,open,bind,preparer,direct,etatLecture,suivreTempo,reset,tick,liste,jouer,pad,importer,info,
    get audible(){return ctx?.state==='running'&&!muet&&volume>0&&!cut},
    voies,get input(){return input},get bpm(){return bpm},get temps(){return now()},get phase(){return (now()-offset)*bpm/60}}
})();
