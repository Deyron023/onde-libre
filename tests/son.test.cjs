'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const TableFX=require('../effets.js'),parse=require('../midi.js');
const sr=8000,b=sr/2;
function jouer(id,options={},signal=i=>Math.sin(i*.128)*.45+.19*Math.cos(i*.077)){
  const dsp=new TableFX(sr),t0=b*3,len=b*9;
  const x=Float32Array.from({length:len},(_,i)=>signal(i)),out=new Float32Array(len),r=new Float32Array(len);
  dsp.post({id,at:t0,bpm:120,...options});
  for(let offset=0;offset<len;offset+=128){
    const block=a=>a.subarray(offset,offset+128);
    dsp.process([block(x)],[block(out),block(r)],offset)
  }
  assert.ok(out.every(Number.isFinite));assert.deepEqual(out.subarray(0,t0),x.subarray(0,t0));
  return {x,out,r,t0}
}
test('Reverse lit les deux derniers temps en sens inverse, puis le direct reprend à sa position',()=>{
  const {x,out,t0}=jouer('reverse');
  for(let n=100;n<2*b-100;n+=43)assert.equal(out[t0+n],x[t0-1-n]);
  assert.deepEqual(out.slice(t0+2*b),x.slice(t0+2*b))
});
test('Loop rejoue deux fois la sélection réelle sans décaler le reste du set',()=>{
  const {x,out,t0}=jouer('loop',{beats:2});
  for(let i=100;i<2*b-100;i+=61){
    assert.equal(out[t0+i],x[t0-2*b+i]);assert.equal(out[t0+2*b+i],x[t0-2*b+i])
  }
  assert.deepEqual(out.slice(t0+4*b),x.slice(t0+4*b))
});
test('Écho reproduit une impulsion après un temps et le break atténue les basses',()=>{
  const {out,t0}=jouer('echo',{},i=>i===3*b+250?1:0);
  assert.ok(Math.abs(out[t0+b+250]-.52)<.0001);
  const a=jouer('break',{},i=>Math.sin(i*2*Math.PI*42/sr));
  assert.ok(Math.max(...a.out.slice(t0+200,t0+b))<.32)
});
test('Les synthèses de notes, de kick et de clap créent un signal après la commande',()=>{
  for(const id of ['kick','note','clap','hat']){
    const {out,t0}=jouer(id,{},()=>0);
    assert.ok(out.slice(t0,t0+1024).some(v=>Math.abs(v)>.04));
    assert.ok(out.slice(t0+sr).every(v=>v===0))
  }
});
test('Les effets agissent réellement sur le flux puis rendent le canal intact',()=>{
  for(const id of ['scratch','rise','drop','filter','eq','volume','pan']){
    const {x,out,r,t0}=jouer(id,{arg:id==='volume'?-8:id==='eq'?1:.7});
    assert.ok(out.slice(t0,t0+b).some((v,i)=>Math.abs(v-x[t0+i])>.015),id);
    assert.deepEqual(out.slice(t0+4*b),x.slice(t0+4*b));assert.ok(r.every(Number.isFinite))
  }
});
test('Une nouvelle piste ne conserve aucune portion du signal précédent',()=>{
  const fx=new TableFX(sr),bloc=new Float32Array(4000).fill(.8),a=new Float32Array(4000),d=new Float32Array(4000);
  fx.process([bloc],[a,d],0);fx.post({id:'kick',at:4064});fx.post({id:'reset'});fx.post({id:'reverse',at:4000});
  fx.process([], [a,d],4000);assert.ok(a.every(v=>v===0))
});
test('Lecture de la grille MIDI, du tempo et des notes avec statut implicite',()=>{
  const events=[0,255,81,3,7,161,32,0,144,60,99,96,60,0,0,255,47,0];
  const a=Uint8Array.from([77,84,104,100,0,0,0,6,0,0,0,1,0,96,77,84,114,107,0,0,0,events.length,...events]);
  const m=parse(a.buffer);assert.equal(m.bpm,120);assert.equal(m.notes[0].len,1);assert.equal(m.notes[0].n,60);
  assert.throws(()=>parse(a.slice(0,-1).buffer))
});
test('Public · musique seule, appuis, suspension, retour collectif et silence',()=>{
  const r=reactions(),son=(t,b,m=.04)=>r.image(t,.4,b,Math.max(b,m),false,0,m,m*.1);
  son(0,.12);for(let n=1;n<20;n++)son(n*.02,.002);
  const attaque=son(.4,.1);
  assert.ok(attaque.bras>.3&&attaque.accent>.8);assert.equal(attaque.saut,0);
  let haut;for(let n=21;n<130;n++)haut=son(n*.02,.001);
  assert.ok(haut.bras>.9&&haut.lumiere.ouverture>.9);
  son(2.6,.12);assert.ok(son(2.79,.02).saut>.99);
  const repos=son(3.35,0,0);assert.equal(repos.calme,1);assert.equal(repos.bras,0);
  assert.equal(repos.lumiere.niveau,0)
});

function table(){
  const fx=new TableFX(sr);
  let frame=0;
  function bloc(signal=i=>.52*Math.cos(i*.108),aux=0,n=2000){
    const x=Float32Array.from({length:n},(_,i)=>signal(frame+i)),y=new Float32Array(n),z=new Float32Array(n);
    fx.process([x],[y,z],frame,[new Float32Array(n).fill(aux)]);
    frame+=n;return {x,y,z}
  }
  const pad=id=>fx.post({id,bpm:120,at:frame});
  const mix=(amount,cut=false,tone=0)=>fx.post({id:'mix',amount,cut,tone});
  return {fx,bloc,pad,mix}
}
test('Effets à 0, 50 et 100 % sur le même signal en reverse',()=>{
  for(const amount of [0,.5,1]){
    const {bloc,mix,pad}=table();
    mix(amount);
    const avant=bloc();pad('reverse');
    const {x,y}=bloc();
    for(let i=100;i<1900;i+=23){
      const attendu=x[i]*(1-amount)+avant.x[1999-i]*amount;
      assert.ok(Math.abs(y[i]-attendu)<1e-6)
    }
  }
});
test('Cut ferme les deux canaux, conserve les instruments et laisse avancer le titre',()=>{
  const {bloc,mix,pad}=table();
  bloc();pad('echo');mix(1,true);
  const silence=bloc();
  for(const ch of [silence.y,silence.z])assert.ok(ch.slice(300).every(v=>v===0));
  const sample=bloc(undefined,.25);
  assert.ok(sample.y.every(v=>v===.25));
  pad('kick');const instrument=bloc(undefined,0,sr/2);
  assert.ok(instrument.y.some(v=>Math.abs(v)>.04));assert.equal(instrument.y.at(-1),0);
  mix(1,false);const reprise=bloc();
  assert.deepEqual(reprise.y.slice(500),reprise.x.slice(500))
});
test('Cut et Reverse ne laissent passer que le fragment inversé, puis Drop rouvre la piste au temps demandé',()=>{
  const {fx,bloc,mix,pad}=table();
  mix(1,true);const avant=bloc(undefined,0,8000);pad('reverse');
  const retour=bloc(undefined,0,8000);
  for(let i=100;i<7900;i+=29)assert.equal(retour.y[i],avant.x[7999-i]);
  assert.ok(bloc().y.every(v=>v===0));
  let releves=0;fx.onDrop=()=>releves++;
  fx.post({id:'drop',at:18600,bpm:120});
  const out=bloc();assert.equal(releves,1);
  assert.ok(out.y.slice(0,600).every(v=>v===0));assert.ok(out.y.slice(750).some(v=>Math.abs(v)>.05))
});
test('Le filtre continu atténue les aigus et les graves, le dosage nul restitue le son brut',()=>{
  for(const [tone,hz] of [[-1,2400],[1,40]]){
    const {bloc,mix}=table(),signal=i=>.6*Math.sin(i*2*Math.PI*hz/sr);
    mix(1,false,tone);
    assert.ok(bloc(signal).y.slice(500).every(v=>Math.abs(v)<.08));
    mix(0,false,tone);const {x,y}=bloc(signal);
    assert.deepEqual(y.slice(500),x.slice(500))
  }
});
test('Écho à 100 % ne superpose pas le signal direct',()=>{
  const {out,t0}=jouer('echo',{},i=>i===3*b+250?1:0);
  assert.equal(out[t0+250],0);assert.ok(out[t0+b+250]>.5)
});
test('Session stéréo au-delà du tampon de 36 secondes à 44,1 et 48 kHz, puis changement de titre',()=>{
  for(const rate of [44100,48000]){
    const dsp=new TableFX(rate),n=128,L=new Float32Array(n),R=new Float32Array(n),a=new Float32Array(n),d=new Float32Array(n);
    const signal=i=>Math.fround(Math.sin(i*.077)*.6);
    let frame=0;
    function jouerBloc(){
      for(let j=0;j<n;j++){L[j]=signal(frame+j);R[j]=-L[j]}
      dsp.process([L,R],[a,d],frame);frame+=n
    }
    while(frame<dsp.max+256)jouerBloc();
    const depart=frame;
    dsp.post({id:'reverse',bpm:145,at:frame});
    for(let i=0;i<30;i++){
      jouerBloc();
      if(i>=4)for(let k=0;k<n;k+=11){
        assert.equal(a[k],signal(depart-1-i*n-k));assert.equal(d[k],-a[k])
      }
    }
    dsp.post({id:'reset'});dsp.post({id:'echo',at:frame,bpm:145});
    dsp.process([], [a,d],frame);assert.ok(a.every(x=>x===0)&&d.every(x=>x===0))
  }
});
test('Enchaînement rapide de pads, coupures, filtres et notes MIDI sans valeur non finie',()=>{
  const {fx,bloc,mix}=table();
  const ids=['kick','clap','note','reverse','scratch','echo','loop','break','filter','rise','drop','hat'];
  for(let i=0;i<1600;i++){
    if(i%11===0)mix((i%5)/4,!!(i%2),(i%9-4)/4);
    if(i%41===0)fx.post({id:'dry'});
    fx.post({id:ids[i%ids.length],bpm:[40,145,300][i%3],at:128*i+48,beats:2**(i%4)});
    const {y,z}=bloc(undefined,0,128);
    assert.ok(y.every(Number.isFinite)&&z.every(Number.isFinite));assert.ok(fx.voices.length<=24)
  }
});

const reactions=require('node:vm').runInNewContext(require('node:fs').readFileSync(
  require('node:path').join(__dirname,'..','remix.js'),'utf8')+'\ncreerReactions');
test('Public · le départ réel des effets donne le signal, même au milieu d’un bloc',()=>{
  const {fx,bloc,mix}=table(),file=[];
  fx.onGeste=m=>file.push(m);
  fx.post({id:'reset',revision:7});
  fx.post({id:'rise',at:2015,bpm:120});
  bloc();assert.equal(file.length,0);
  bloc();assert.equal(file.length,1);
  assert.deepEqual(file[0],{id:'geste',nom:'rise',depart:2015/sr,duree:2,force:1,revision:7});
  fx.post({id:'drop',at:4017,bpm:120});bloc();
  assert.equal(file.length,2);assert.equal(file[1].nom,'drop');assert.equal(file[1].depart,4017/sr);
  mix(.5);fx.post({id:'sampleKick',at:6061,bpm:120});bloc();
  assert.equal(file[2].nom,'kick');assert.equal(file[2].force,.5);
  assert.equal(file[2].depart,6061/sr)
});
test('Public · aucune annonce si la régie refuse, annule ou coupe un effet',()=>{
  const {fx,bloc,mix,pad}=table(),file=[];
  fx.onGeste=m=>file.push(m);
  pad('reverse');bloc(); // pas de tampon
  pad('rise');mix(1,true);bloc();
  pad('drop');fx.post({id:'dry',revision:1});bloc();
  pad('kick');fx.post({id:'reset',revision:2});bloc();
  mix(0);pad('kick');pad('rise');pad('drop');bloc();
  assert.deepEqual(file,[])
});
test('Public · montée sur quatre temps, impulsion unique du drop, retombée et repos',()=>{
  const r=reactions(),etat=t=>r.image(t,.5,.12,.16,false,1);
  etat(0);r.geste({nom:'rise',depart:0,duree:2,force:1});
  assert.equal(etat(0).bras,0);
  const a=etat(.6),b=etat(1.2),c=etat(1.8);
  assert.ok(a.bras>0&&a.bras<b.bras&&b.bras<c.bras);
  assert.equal(c.bras,1);assert.equal(c.saut,0);
  r.geste({nom:'drop',depart:2,duree:1,force:1});
  r.geste({nom:'kick',depart:2.025,duree:.5,force:1});
  assert.equal(etat(2).saut,0);assert.ok(etat(2.23).saut>.99);
  assert.equal(etat(2.47).saut,0);assert.equal(etat(3).bras,0);
  assert.equal(r.image(3.41,.5,0,0,false,1).calme,1)
});
test('Public · le retour mesuré des graves relance le saut, un simple aigu ne suffit pas',()=>{
  const r=reactions(),vu=(t,b,cut=false)=>r.image(t,.4,b,.12,cut,1);
  for(let i=0;i<60;i++)assert.equal(vu(i*.02,i%20===0 ? .1 : .001).saut,0);
  for(let i=60;i<95;i++)assert.equal(vu(i*.02,0).saut,0);
  vu(1.9,.125);assert.ok(vu(2.09,.025).saut>.99);
  r.couper();vu(2.5,.1,true);
  assert.equal(vu(2.7,.1,true).saut,0);
  assert.equal(vu(2.9,0).saut,0);vu(3,.09);
  assert.ok(vu(3.19,.06).saut>.99)
});
test('Public · break interrompu par un kick, puis scratch et reverse en sens opposés',()=>{
  const r=reactions(),vis=t=>r.image(t,.5,.1,.19,false,1);
  r.geste({nom:'break',depart:0,duree:2,force:1});
  assert.ok(vis(.25).calme>.5);assert.equal(vis(.5).saut,0);
  r.geste({nom:'kick',depart:.6,duree:.5,force:1});
  assert.ok(vis(.82).saut>.98);
  r.geste({nom:'reverse',depart:1,duree:1,force:1});
  assert.ok(vis(1.25).bal<-.9);
  r.geste({nom:'scratch',depart:2,duree:.5,force:1});
  assert.ok(vis(2.0625).bal>.9);
  r.couper();assert.equal(vis(2.09).bal,0)
});

const bandes=require('node:vm').runInNewContext(require('node:fs').readFileSync(
  require('node:path').join(__dirname,'..','remix.js'),'utf8')+'\nbandesMix');
test('Lumières · les graves, médiums et aigus du son sortant sont indépendants',()=>{
  for(const rate of [44100,48000,96000]){
    const pas=rate/1024;
    for(const [hz,nom,canal] of [[85,'grave','basses'],[650,'medium','voix'],[6100,'aigu','brillance']]){
      const spectre=new Float32Array(512).fill(-Infinity);
      spectre[Math.round(hz/pas)]=-16;
      const x=bandes(spectre,pas);
      assert.ok(x[nom]>.1);
      const f=reactions().image(0,.4,x.grave,x.son,false,1,x.medium,x.aigu).lumiere;
      for(const k of ['basses','voix','brillance'])assert.equal(f[k]>0,k===canal);
      assert.ok(Object.values(f).every(Number.isFinite))
    }
  }
});
test('Lumières · montée, drop, break, inversion et fondu A/B suivent le signal',()=>{
  const r=reactions(),etat=(t,axe=0,dosage=1)=>r.image(t,.4,.06,.12,false,dosage,.03,.01,axe).lumiere;
  etat(0);r.geste({nom:'rise',depart:0,duree:1.6,force:1});
  assert.ok(etat(.2,-1).axe<0);
  assert.ok(etat(.6,1).axe>0);
  assert.ok(etat(1.55).ouverture>.9);
  r.geste({nom:'drop',depart:1.6,duree:.8,force:1});
  const impact=etat(1.72);assert.ok(impact.impulsion>.7);
  assert.ok(etat(2.4).impulsion<.1);
  r.geste({nom:'reverse',depart:2.4,duree:.8,force:1});
  assert.ok(etat(2.5).course>etat(2.6).course);
  r.geste({nom:'break',depart:3,duree:1.6,force:1});
  assert.ok(etat(3.2).niveau<.25);
  assert.equal(etat(3.3,0,0).niveau,1);
  assert.equal(r.image(3.85,.4,0,0,true,1).lumiere.niveau,0)
});
test('Auto-loop · la copie stéréo tient après 90 secondes, puis le direct reprend à sa position',()=>{
  const fx=new TableFX(sr),duree=2*b,t0=fx.max+sr/2;
  let retour;
  fx.onAuto=m=>retour=m;
  const signal=n=>Math.sin(.0071*n)*.51+Math.sin(.097*n)*.2;
  function joue(debut,taille){
    const x=Float32Array.from({length:taille},(_,i)=>signal(debut+i));
    const a=new Float32Array(taille),d=new Float32Array(taille);
    fx.process([x,x.map(v=>-v)],[a,d],debut);
    return {a,d,x}
  }
  joue(0,t0);fx.post({id:'autoLoop',ordre:77,at:t0,bpm:120,beats:2});
  for(let tour=0;tour<90;tour++){
    const {a,d}=joue(t0+tour*duree,duree);
    for(let i=40;i<duree;i+=83){
      const attendu=Math.fround(signal(t0-duree+i));
      assert.equal(a[i],attendu);assert.equal(d[i],-attendu)
    }
  }
  assert.equal(retour.ordre,77);assert.equal(retour.duree,1);
  fx.post({id:'finAuto'});
  const {a,x}=joue(t0+duree*90,300);assert.deepEqual(a.slice(32),x.slice(32));
  assert.equal(fx.auto,null)
});
test('Auto-loop · clic droit pendant Loop, annulation avant le temps et changement de titre',()=>{
  const {fx,bloc,pad}=table(),f=i=>.2*Math.sin(i*.05);
  const x=bloc(f,0,8000).x;
  pad('loop');bloc(f,0,1200);fx.post({id:'autoLoop',at:11999,bpm:120,beats:8});
  const y=bloc(f,0,2000).y;
  assert.equal(fx.auto.longueur,b);assert.equal(fx.auto.pos,3200);
  assert.deepEqual(y.slice(50),x.slice(5250,7200));
  pad('rise');bloc(f);assert.ok(fx.auto);
  fx.post({id:'dry'});assert.equal(fx.auto,null);
  fx.post({id:'autoLoop',at:15000,bpm:120});fx.post({id:'finAuto'});bloc(f,0,5000);
  assert.equal(fx.auto,null);pad('autoLoop');bloc(f);assert.ok(fx.auto);
  fx.post({id:'reset'});assert.equal(fx.auto,null);assert.ok(bloc(()=>0).y.every(x=>!x))
});

test('Looper · un appui droit déclenche une seule boucle, même sans événement contextmenu',()=>{
  const journal=[],ecoute={},bouton={isConnected:true};
  let timer=null;
  const brancher=require('node:vm').runInNewContext(require('node:fs').readFileSync(
    require('node:path').join(__dirname,'..','remix.js'),'utf8')+'\nbrancherLooper',{
      setTimeout(fn){timer=fn;return 1},clearTimeout(){timer=null}
    });
  const fenetre={PointerEvent:true,addEventListener(n,fn,opts){
    if(n==='pointerdown'||n==='contextmenu'){
      assert.equal(opts.capture,true);assert.equal(opts.passive,false)
    }
    ecoute[n]=fn
  }};
  brancher(fenetre,fenetre,el=>journal.push(el));
  function envoyer(n,el=bouton,button=2,pointerType='mouse'){
    let annule=false,stop=false;
    const target={closest:s=>s==='select'?null:el};
    ecoute[n]({target,button,pointerType,detail:1,clientX:0,clientY:0,
      preventDefault(){annule=true},stopImmediatePropagation(){stop=true}});
    return annule&&stop
  }
  assert.ok(envoyer('pointerdown'));
  assert.deepEqual(journal,[bouton]);
  assert.ok(envoyer('mousedown'));envoyer('pointerup');
  assert.ok(envoyer('contextmenu'));assert.ok(envoyer('auxclick'));
  assert.equal(journal.length,1);
  assert.ok(envoyer('pointerdown'));envoyer('pointerup');
  assert.equal(journal.length,2);
  assert.equal(envoyer('pointerdown',null),false);
  assert.equal(envoyer('contextmenu',null),false);
  assert.equal(envoyer('pointerdown',bouton,0),false);
  assert.equal(envoyer('click',bouton,0),false);
  assert.equal(journal.length,2);
  envoyer('pointerdown',bouton,0,'touch');timer();
  assert.ok(envoyer('contextmenu',bouton,0,'touch'));
  assert.ok(envoyer('click',bouton,0,'touch'));
  assert.equal(journal.length,3);
  envoyer('pointerdown',bouton,0,'touch');envoyer('pointercancel');
  assert.equal(timer,null);assert.equal(journal.length,3)
});

test('Samples · deux pads en parallèle, chacun son cycle et son arrêt, sans couper le mix',()=>{
  const fx=new TableFX(sr),frappes=[];
  fx.onGeste=m=>frappes.push([m.nom,Math.round(m.depart*sr)]);
  const pad=(cle,temps,at)=>fx.post({id:'debutSample',cle,temps,bpm:120,notes:[{id:cle,t:0,bpm:120}],at});
  const bloc=(frame,n)=>{
    const y=new Float32Array(n);
    fx.process([new Float32Array(n).fill(.25)],[y,new Float32Array(n)],frame);
    assert.ok(y.every(Number.isFinite));return y
  };
  pad('kick',1,0);pad('clap',2,100);
  const x=bloc(0,2*b+200);
  assert.deepEqual(frappes,[['kick',0],['clap',100],['kick',b],['kick',2*b],['clap',2*b+100]]);
  assert.ok(x.slice(0,100).some(v=>v!==.25));
  fx.post({id:'finSample',cle:'kick'});
  const y=bloc(2*b+200,2*b);
  assert.deepEqual(frappes.slice(5),[['clap',4*b+100]]);
  assert.ok(y.slice(b,b+150).every(v=>v===.25));
  assert.ok(y.slice(-90).some(v=>v!==.25));
  fx.post({id:'finSample',cle:'clap'});
  assert.ok(bloc(4*b+200,b*3).slice(64).every(v=>v===.25));
  assert.equal(fx.samples.size,0)
});

test('Samples · annulation avant le premier temps, arrêt général et indépendance de la boucle du mix',()=>{
  const fx=new TableFX(sr);
  const pad={id:'debutSample',cle:'q',temps:1,bpm:120,notes:[{id:'kick',t:0,bpm:120}],at:b};
  function bloc(frame,n){
    const y=new Float32Array(n);
    fx.process([new Float32Array(n).fill(.5)],[y,new Float32Array(n)],frame);return y
  }
  fx.post(pad);fx.post({id:'finSample',cle:pad.cle});
  assert.ok(bloc(0,2*b).every(v=>v===.5));
  fx.post({id:'autoLoop',beats:1,bpm:120,at:2*b});fx.post({...pad,at:2*b});
  bloc(2*b,128);assert.ok(fx.auto);assert.ok(fx.samples.has('q'));
  fx.post({id:'finSample',cle:pad.cle});assert.ok(fx.auto);
  fx.post({...pad,at:4*b});fx.post({id:'finAuto'});assert.ok(fx.samples.has('q'));
  for(const id of ['dry','reset']){
    fx.post({...pad,at:4*b});fx.post({id});assert.equal(fx.samples.size,0);
    assert.ok(bloc(4*b,b*2).every(v=>v===.5))
  }
});

test('Samples · le rythme et les notes intermédiaires ne dérivent pas à 147 BPM',()=>{
  const fx=new TableFX(sr),frappes=[],bpm=147;
  fx.onGeste=m=>frappes.push(Math.round(m.depart*sr));
  fx.post({id:'debutSample',cle:'midi',bpm,temps:2,at:10,notes:[{id:'kick',t:0,bpm},{id:'clap',t:.75,bpm}]});
  const beat=60*sr/bpm;
  for(let n=0;n<beat*40;n+=128)fx.process([],[new Float32Array(128),new Float32Array(128)],n);
  for(let i=0;i<20;i++)for(let j=0;j<2;j++)assert.equal(frappes[2*i+j],10+Math.round(beat*(2*i+.75*j)))
});

function regieSamples(){
  const ev={},lectures=[],attentes=[],etat={};
  const fenetre={PointerEvent:true,addEventListener(n,f){ev[n]=f}};
  const doc={addEventListener(n,f){ev['doc-'+n]=f},querySelector:s=>s==='#fx-info'?etat:null,querySelectorAll:()=>[]};
  const noeud=()=>({connect(n){return n},disconnect(){},gain:{setTargetAtTime(){}}});
  class AudioContext{
    constructor(){
      this.currentTime=1;this.sampleRate=48000;
      this.audioWorklet={addModule:async()=>{}}
    }
    resume(){}
    createGain(){return noeud()}
    createDynamicsCompressor(){return {...noeud(),threshold:{},ratio:{},attack:{}}}
    createAnalyser(){return noeud()}
    decodeAudioData(data){return new Promise(ok=>attentes.push(()=>ok(data)))}
    createBufferSource(){
      return {...noeud(),start(t){this.depart=t;lectures.push(this)},stop(t){this.fin=t;this.onended()}}
    }
  }
  class AudioWorkletNode{constructor(){return {...noeud(),port:{postMessage(){}}}}}
  const code=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','remix.js'),'utf8');
  const remix=require('node:vm').runInNewContext(code+'\nRemix',{
    window:fenetre,document:doc,Son:{fichiers:[]},AudioContext,AudioWorkletNode,URL:{createObjectURL:f=>f.name}
  });
  remix.config({song:()=>({id:'morceau'}),enCours:()=>false,esc:String,mix:{}});
  function clic(cle){
    const cible={isConnected:true,dataset:{boucle:cle}};
    const e={button:2,pointerType:'mouse',target:{closest:()=>cible},preventDefault(){},stopImmediatePropagation(){}};
    ev.pointerdown(e);ev.pointerup(e);ev.contextmenu(e)
  }
  const importe=n=>remix.importer(Array.from({length:n},(_,i)=>({
    name:'Son '+i+'.wav',size:2000,arrayBuffer:async()=>({duration:.75+i})
  })));
  return {remix,ev,lectures,attentes,clic,importe,etat}
}
const attendreAudio=()=>new Promise(ok=>setImmediate(ok));

test('Looper · un second clic pendant le décodage annule le sample, même après un redémarrage',async()=>{
  const {clic,importe,attentes,lectures,remix}=regieSamples();
  importe(2);clic('-1');await attendreAudio();
  assert.equal(attentes.length,1);clic('-1');clic('-1');await attendreAudio();
  assert.equal(attentes.length,2);
  attentes[0]();await attendreAudio();assert.equal(lectures.length,0);
  attentes[1]();await attendreAudio();
  assert.equal(lectures.length,1);assert.equal(lectures[0].loop,true);
  assert.equal(lectures[0].buffer.duration,.75);
  clic('-2');await attendreAudio();attentes[2]();await attendreAudio();
  assert.equal(lectures.length,2);assert.equal(lectures[1].buffer.duration,1.75);
  clic('-1');assert.ok(lectures[0].fin);assert.equal(lectures[1].fin,undefined);
  remix.reset();assert.ok(lectures[1].fin);
  clic('-1');await attendreAudio();remix.reset();attentes[3]();await attendreAudio();
  assert.equal(lectures.length,2)
});

test('Looper · les gros dossiers restent paginés et les sons actifs restent accessibles',async()=>{
  const {remix,clic,importe,ev}=regieSamples();
  importe(1200);
  const nombre=()=>remix.looper().match(/data-fx="sonLocal"/g).length;
  assert.equal(nombre(),40);
  clic('-901');await attendreAudio();assert.equal(nombre(),41);
  assert.match(remix.looper(),/data-boucle="-901" aria-pressed="true"/);
  ev['doc-click']({button:0,target:{closest:()=>({dataset:{fx:'plusSons'}})}});
  assert.equal(nombre(),81);clic('-901');assert.equal(nombre(),80)
});
test('DJ · hochement, mains sur les deux disques et la console, geste collectif seulement à la reprise',()=>{
  const pose=require('node:vm').runInNewContext(require('node:fs').readFileSync(
    require('node:path').join(__dirname,'..','scene.js'),'utf8')+'\nposeDJ');
  const r=reactions(),etat=(t,g)=>r.image(t,.4,g,.16,false,1,.04,.01);
  const repos=pose(0,null);assert.deepEqual(pose(9.4,{calme:1}),repos);
  let e;
  for(let i=0;i<60;i++){
    e=etat(i*.02,i%20===0?.12:.001);
    assert.equal(e.leveeDJ,0);
    const p=pose(i/20,e);assert.ok(p.bras.every(b=>b.main.y>=-71));
  }
  assert.notEqual(pose(1,e).tete.y,pose(1.5,e).tete.y);
  for(const phase of [2,6]){
    const p=pose(phase,e);
    assert.ok(p.bras.some(b=>Math.abs(b.main.x)<15));
    assert.ok(p.bras.some(b=>Math.abs(b.main.x)>37))
  }
  for(let i=60;i<110;i++)assert.equal(etat(i*.02,0).leveeDJ,0);
  etat(2.2,.12);
  for(const t of [2.4,2.6]){
    const p=pose(t/.4,etat(t,.01));assert.ok(p.bras.every(b=>b.main.y<p.tete.y-13));
  }
  assert.equal(etat(3.2,.01).leveeDJ,0);
  r.geste({nom:'drop',depart:3.35,duree:.4,force:1});
  assert.equal(etat(3.57,.14).leveeDJ,1);
  assert.equal(r.image(3.98,.4,0,0,false,1).leveeDJ,0)
});

test('Table de mixage · le gain de chaque famille de pads agit sur son signal uniquement',()=>{
  function sortie(id,voies){
    const fx=new TableFX(sr),out=new Float32Array(512);
    fx.post({id:'voies',gains:voies});fx.reset();
    fx.post({id,at:80,bpm:145,amp:.8,hz:220});
    fx.process([],[out,new Float32Array(out.length)],0);
    return out.reduce((s,n)=>s+n*n,0)
  }
  for(const [i,id] of ['kick','clap','note'].entries()){
    const normal=sortie(id,[1,1,1]);assert.ok(normal>.001);
    for(let j=0;j<3;j++){
      const gains=[1,1,1];gains[j]=0;
      assert.equal(sortie(id,gains),i===j?0:normal)
    }
    const gains=[1,1,1];gains[i]=.5;assert.ok(Math.abs(sortie(id,gains)-normal/4)<1e-5)
  }
});

function posteDeTest(){
  const medias=[],messages=[],gains=[],suivis=[];
  class Audio{
    constructor(){this.currentTime=0;this.paused=true;this.duration=100;medias.push(this)}
    pause(){this.paused=true}
    async play(){this.paused=false}
    load(){}
    removeAttribute(){this.currentTime=0}
  }
  const noeud=()=>({connect(n){return n},disconnect(){},frequency:{},gain:{setTargetAtTime(v){this.value=v}}});
  const ctx={resume:async()=>{},currentTime:0,createGain(){const n=noeud();gains.push(n);return n},
    createBiquadFilter:noeud,createAnalyser:noeud,createMediaElementSource:noeud};
  const Remix={open:async()=>ctx,input:{},reset(){},bind(){},direct(){},niveauHTML:()=>'',looper:()=>'',pads:()=>'',voies:v=>messages.push(v&&Array.from(v))};
  const sources=[{id:'p',nom:'Radio',kind:'playlist'},{id:'f',nom:'Local',kind:'file',url:'blob:f'}];
  const Club={pistes:async()=>[{nom:'Un',url:'un'},{nom:'Deux',url:'deux'}],suivre:(m,t)=>suivis.push(t.nom)};
  const document={getElementById:()=>null};
  const code=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','mix.js'),'utf8');
  const creer=require('node:vm').runInNewContext(code+'\ncreerMix',{Carriere:require('../carriere.js'),Audio,Remix,Club,document,AbortController});
  const mix=creer(()=>sources,()=>{},String);
  const clic=(dj,id=0,value=0)=>mix.handle({dataset:{dj},value,closest:()=>({dataset:{deck:id},querySelector:()=>({value:sources[id].id})})});
  const voie=(i,value)=>mix.handle({dataset:{dj:'voie',voie:i},value,nextElementSibling:{}});
  return {mix,clic,voie,medias,messages,gains,suivis,Audio,noeud,sources}
}

test('Les 16 couples de modèles proposent les mêmes voies et repères dans Platines et Remix',async()=>{
  const {mix,voie,messages}=posteDeTest();
  for(let platine=0;platine<4;platine++)for(let mixeur=0;mixeur<4;mixeur++){
    const p={platine,mixeur};
    for(const html of [mix.html('',p),mix.panneauStudio(p)]){
      assert.equal(html.match(/data-dj="voie"/g).length,[2,3,4,6][mixeur]);
      assert.equal(html.match(/>CUE \d<\/option>/g).length,2*(1<<platine));
      assert.equal(html.match(/data-dj="loop"/g).length,2);
      assert.equal(html.match(/data-dj="fade"/g).length,1)
    }
  }
  await voie(2,0);await voie(5,25);
  assert.deepEqual(messages.at(-1),[0,1,1,.25]);
  mix.panneauStudio({platine:1,mixeur:0});assert.deepEqual(messages.at(-1),[1,1,1,1]);
  mix.ranger();assert.equal(messages.at(-1),undefined)
});

test('Transports A/B, fondu et CUE restent indépendants entre deux onglets',async()=>{
  const {mix,clic,voie,medias,gains,suivis}=posteDeTest(),p={platine:3,mixeur:2};
  mix.html('',p);await clic('load');await clic('load',1);
  const [a,b]=medias;
  a.currentTime=3;await clic('cue');await clic('slot',0,7);a.currentTime=8;await clic('cue');
  a.currentTime=18;b.currentTime=14;await clic('loop',0,2);
  mix.panneauStudio(p);await clic('retour');assert.equal(a.currentTime,8);
  await clic('slot',0,0);await clic('retour');assert.equal(a.currentTime,3);assert.equal(b.currentTime,14);
  await voie(1,62);mix.fondu(100);assert.equal(gains[1].gain.value,0);assert.equal(gains[2].gain.value,.62);
  await mix.transport();assert.ok(a.paused&&b.paused);
  mix.html('',p);await mix.transport();assert.ok(!a.paused&&!b.paused);
  assert.deepEqual(suivis,['Un']);await clic('piste',0,1);assert.deepEqual(suivis,['Un','Deux']);
  medias[2].currentTime=4;await clic('retour');assert.equal(medias[2].currentTime,0);
  assert.ok(a.paused);assert.ok(!b.paused)
});

test('Le lecteur FM Tribe déjà actif passe sur A sans perdre son temps ni créer une seconde écoute',async()=>{
  const {mix,sources,Audio,noeud,suivis,clic}=posteDeTest();
  mix.panneauStudio({platine:1,mixeur:1});
  const media=new Audio();media.currentTime=37;await media.play();
  await mix.chargerA(sources[0],{media,noeud:noeud()},[{nom:'Un'},{nom:'Deux'}],1);
  assert.equal(mix.media,media);assert.equal(mix.titre,'Deux');assert.equal(media.currentTime,37);
  assert.equal(mix.audible(media),true);assert.deepEqual(suivis,[]);
  await clic('load',1);mix.fondu(100);assert.equal(mix.audible(media),false);
  assert.ok(!media.paused);assert.deepEqual(suivis,[])
});

