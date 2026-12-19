const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const base='https://sound.fmtribe.fr/';
function charger(zone,status=200){
  const module={exports:{}},appels=[];
  const fetch=async(url,params)=>{
    appels.push([url,params]);
    return {ok:status===200,status,headers:{get:()=> 'text/html'},text:async()=>'<main></main>'}
  };
  const document={createElement:()=>({content:{querySelector:()=>zone}})};
  const location={origin:new URL(base).origin,protocol:'https:'};
  const window={open(){assert.fail('Un onglet a été ouvert')}};
  vm.runInNewContext(read('cloud.js'),{location,module,window,URL,document,fetch});
  return {club:module.exports,appels}
}
const pistes={
  querySelector:()=>null,
  querySelectorAll:sel=>{
    assert.equal(sel,'button.track[data-audio]');
    return [
      {dataset:{audio:'?flux=test',title:'Premier',download:'?download=x'}},
      {dataset:{audio:'https://example.org/son',title:'Externe'}},
      {dataset:{audio:'javascript:alert(1)'}},
      {dataset:{audio:'data:invalid'}},
      {dataset:{audio:'?flux=interdit'},disabled:true},
      {dataset:{audio:'/ecoute/test',title:'Deuxième'}}
    ]
  }
};
test('Radios et CD utilisent les flux du lecteur sans ouvrir d’onglet',async()=>{
  for(const kind of ['album','playlist']){
    const {club,appels}=charger(pistes);
    const tracks=await club.pistes(club.normaliser([kind,'Sélection',2,'choix']));
    assert.deepEqual(Array.from(tracks,t=>[t.nom,t.url]),[['Premier',base+'?flux=test'],['Deuxième',base+'ecoute/test']]);
    assert.equal(appels.length,1);
    assert.equal(appels[0][0],base+'?'+kind+'=choix');
    assert.equal(appels[0][1].credentials,'same-origin')
  }
});
test('Une sélection étrangère ne déclenche aucune requête',async()=>{
  const {club,appels}=charger(pistes);
  await assert.rejects(club.pistes({url:'https://example.org/?album=x',id:'album-x'}));
  await assert.rejects(club.pistes({url:base+'?album=x',id:'playlist-x'}));
  assert.equal(appels.length,0)
});
test('Le lecteur refuse les sélections quand la session est fermée',async()=>{
  const {club}=charger(pistes,403);
  await assert.rejects(club.pistes(club.normaliser(['album','Test',1,'x'])),/Session expirée/)
});
test('Compteur FM Tribe · un seul ticket par lecture, pauses, silence, saut et boucle exclus',async()=>{
  let t=0,audible=true,confirme=0;
  const module={exports:{}},appels=[];
  const lecteur={dataset:{fmSocial:'test-local',fmSeconds:'20'}};
  const zone={querySelector:()=>null,querySelectorAll:()=>[{dataset:{audio:'?flux=x',fmTrack:'x',title:'Test'}}]};
  const document={createElement:()=>({content:{querySelector:sel=>sel.startsWith('audio')?lecteur:zone}})};
  const fetch=async(url,p)=>{
    if(!p.body)return {ok:true,headers:{get:()=> 'text/html'},text:async()=>'<main></main>'};
    assert.equal(url,base+'?fm-social=1');assert.equal(p.credentials,'same-origin');assert.equal(p.method,'POST');
    const req=Object.fromEntries(p.body);appels.push(req);
    assert.equal(req.csrf,'test-local');assert.equal(req.track,'x');
    if(req.op==='listen_start')return {ok:true,json:async()=>({ticket:'test-unique'})};
    assert.equal(req.ticket,'test-unique');assert.equal(req.op,'listen_end');
    return appels.length===2?{status:425,ok:false}:{ok:true,json:async()=>({plays:18})}
  };
  vm.runInNewContext(read('cloud.js'),{location:new URL(base),module,URL,URLSearchParams,AbortSignal,document,fetch,performance:{now:()=>t}});
  const club=module.exports,[track]=await club.pistes(club.normaliser(['album','CD',1,'cd1']));
  assert.deepEqual(Object.keys(track),['nom','url']);
  const media=Object.assign(new EventTarget(),{src:track.url,currentTime:0,volume:1,paused:false,seeking:false});
  const demarrer=()=>club.suivre(media,track,()=>audible,n=>confirme=n);
  const emet=ev=>media.dispatchEvent(new Event(ev));
  const tick=async n=>{for(let i=0;i<n;i++){t+=1000;media.currentTime++;emet('timeupdate')}await new Promise(r=>setImmediate(r))};
  club.suivre(media,{nom:'Local',url:media.src},()=>true,()=>{});assert.equal(appels.length,0);
  demarrer();await tick(0);await tick(7);media.paused=true;await tick(30);
  media.paused=false;emet('playing');demarrer();media.currentTime+=55;emet('seeked');
  audible=false;await tick(25);audible=true;media.muted=true;await tick(25);media.muted=false;
  await tick(12);assert.equal(appels.length,1);await tick(1);assert.equal(appels.length,2);
  await tick(2);assert.equal(confirme,18);media.currentTime=0;emet('seeked');emet('playing');await tick(60);
  assert.deepEqual(appels.map(x=>x.op),['listen_start','listen_end','listen_end'])
});
test('Récents · fichiers audio disponibles dès leur import, création limitée pour les gros dossiers',()=>{
  const Son={fichiers:[]},document={querySelector:s=>s==='#fx-info'?{}:null,querySelectorAll:()=>[]};
  const remix=vm.runInNewContext(read('remix.js')+'\nRemix',{Son,document,URL:{createObjectURL:f=>'blob:'+f.name}});
  remix.importer([{name:'Signal.mid'},{name:'Signal.wav'}]);
  assert.equal(Son.fichiers.length,1);assert.equal(Son.fichiers[0].url,'blob:Signal.wav');
  assert.equal(Son.fichiers[0].kind,'file');assert.ok(Son.fichiers[0].midi);
  remix.importer(Array.from({length:200},(_,i)=>({name:i+'.mp3'})));
  assert.equal(Son.fichiers.length,13)
});
test('Radio partagée · seule la véritable référence du flux de cette playlist est comptabilisée',async()=>{
  const module={exports:{}},appels=[];
  const id='aa'.repeat(12),liste='bb'.repeat(12),req='?playlist='+liste+'&public-media=audio&id='+id;
  const urls=[req,req+'&download=1',req.replace('audio','cover'),req.replace(liste,id),
    req+'&id='+id,req.replace(id,'texte'),'autre/'+req,'?flux=off'];
  const lecteur={dataset:{fmSocial:'test',fmSeconds:'20'}};
  const zone={querySelector:()=>null,querySelectorAll:()=>urls.map(audio=>({dataset:{audio,title:'Même titre'}}))};
  const document={createElement:()=>({content:{querySelector:sel=>sel.startsWith('audio')?lecteur:zone}})};
  const fetch=async(url,p)=>{
    if(!p.body)return {ok:true,headers:{get:()=> 'text/html'},text:async()=>'<main></main>'};
    appels.push(Object.fromEntries(p.body));return {ok:true,json:async()=>({ticket:'test'})}
  };
  vm.runInNewContext(read('cloud.js'),{location:new URL(base),module,URL,URLSearchParams,AbortSignal,document,fetch,performance});
  const club=module.exports;
  for(const kind of ['playlist','album']){
    const pistes=await club.pistes(club.normaliser([kind,'Sélection',8,liste]));
    for(const piste of pistes){
      const media=Object.assign(new EventTarget(),{src:piste.url,currentTime:0,volume:1,paused:false,seeking:false});
      club.suivre(media,piste,()=>true,()=>{})
    }
  }
  assert.deepEqual(appels,[{csrf:'test',track:id,op:'listen_start'}])
});
