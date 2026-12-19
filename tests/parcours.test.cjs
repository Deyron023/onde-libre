'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../carriere.js');
const code=new vm.Script(['sauvegarde.js','tournee.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n')+'\ncreerTournee(ui)');
const tri={Canette:0,Carton:0,Bouteille:1,Mégot:2,'Gobelet consigné':3,Bocal:1,'Sac en papier':0,'Emballage souillé':2,'Verre consigné':3};
// Contrôleur réel de la tournée. Seuls le temps, le DOM, le stockage et la sortie son sont simulés.
function interfaceJeu(mem={},guide=true){
  const nodes=new Map(),collecte=[],events=[],sortie={lecture:false};
  function el(id){
    if(!nodes.has(id))nodes.set(id,{style:{},classList:{add(){},remove(){},toggle(){}},querySelector:el,querySelectorAll:()=>[],
      children:[0,1,2,3].map(()=>({classList:{add(){}}})),
      addEventListener(type,fn){this[type]=fn}});
    return nodes.get(id)
  }
  const root=el('#tour'),window=Object.assign(el('window'),{setInterval(fn){this.timer=fn;return 1},clearInterval(){this.timer=null}}),document=Object.assign(el('doc'),{
    documentElement:{hasAttribute:()=>false},hidden:false,body:el('body')
  });
  const cle=k=>k==='onde-libre.tournee.v1'?'json':k;
  const localStorage={getItem:k=>mem[cle(k)]??null,setItem(k,v){mem[cle(k)]=v}};
  const ui={admin:()=>false,esc:String,ico:()=>'',render(){},flash:s=>collecte.push(s),titre:()=>'Studio',enLecture:()=>sortie.lecture,musique:()=>{},
    mix:{fondu(){},tick(){},html:(_,p)=>'Platines '+p.platine+'/'+p.mixeur},ecouter:()=>sortie.lecture=true,suspend:()=>sortie.lecture=false};
  let t=4000;
  const tour=code.runInNewContext({ui,creerGroupe:()=>({}),Carriere:C,document,window,localStorage,matchMedia:()=>({matches:guide}),
    Son:{motifs:Array.from({length:15},(_,i)=>({nom:'Studio '+i}))},
    Remix:{liste(){},html:(_,p)=>'Remix '+p.platine+'/'+p.mixeur,looper:()=>'<section>Samples</section>',jouer(){},enBoucle:()=>false,pad:(style,i)=>events.push([style,i]),compact:()=>'<div>Mix</div>'},performance:{now:()=>t}});
  tour.ouvrir('carte');
  function clic(action){
    const html=action.startsWith('pad-')?el('#t-pads').innerHTML:root.innerHTML;
    const bouton=html.match(new RegExp('<button data-t="'+action+'"[^>]*>'));
    assert.ok(bouton&&!bouton[0].includes('disabled'),'Commande indisponible '+action+' · '+html.slice(0,100));
    root.click({target:{closest:()=>({dataset:{t:action}})}})
  }
  function regle(k,val){
    assert.ok(root.innerHTML.includes('data-regle="'+k+'"'));
    return root.change({target:{dataset:{regle:k},value:String(val)}})
  }
  function tick(ms){while(ms>0){const d=Math.min(ms,1500);t+=d;tour.tick(t);ms-=d}}
  return {el,tour,regle,clic,tick,sortie,events,mem,collecte,document,window,html:()=>root.innerHTML,etat:()=>C.restaurer(JSON.parse(mem.json))}
}
function repondre(g,justes=5,centre=true){
  const avant=g.events.length;
  for(let i=0;i<5&&g.etat().actif.phase==='live';i++){
    const appel=g.el('#appel').innerHTML,pads=g.el('#t-pads').innerHTML;
    assert.ok(appel.includes('Appel '+(i+1)+'/5')&&!appel.includes('undefined'));
    const sol=pads.match(/data-t="pad-(\d)" class="t-on"/g);
    assert.equal(sol?.length,1);
    const id=+sol[0].match(/pad-(\d)/)[1];
    const choix=i<justes?id:(id+1)%4;
    const d=centre?1500:400;
    g.tick(d-(i===0?g.etat().actif.ecouteMs:0));
    if(i%2)g.window.keydown({code:'Digit'+(choix+1),preventDefault(){}});
    else g.clic('pad-'+choix);
    g.clic('pad-'+((choix+1)%4)); // Le doublon doit être ignoré.
    assert.equal(g.events.length,avant+i+1);
    assert.equal(g.events.at(-1)[1],choix);
    g.tick(3000-d)
  }
}
function nettoyage(g){
  for(let j=0;j<6;j++){
    const objet=g.html().match(/ramassage[^<]*<\/small><h2>([^<]+)/)?.[1];
    assert.ok(Object.hasOwn(tri,objet));
    if(!j){g.clic('tri-'+((tri[objet]+1)%4));assert.equal(g.etat().actif.nettoye,0)}
    g.clic('tri-'+tri[objet])
  }
  assert.equal(g.etat().actif,null)
}
for(const publicSeul of [false,true])test('Parcours des 240 concerts par les contrôles · '+(publicSeul?'écoute libre sans intervention':'rythme parfait'),async t=>{
  const mem={},styles=new Set(),meteo=new Set(),lieux=new Set();let nb=0,reparations=0,relances=0;
  let g=interfaceJeu(mem);
  for(let id=0;id<240;id++){
    if(id%20===0){
      g=interfaceJeu(mem);
      g.clic('carnet');g.clic('region-'+Math.floor(id/20));
      g.clic('equipe');await g.regle('nom','Les Boucles');await g.regle('role-0',id%40?4:0);g.clic('deco-'+C.fiche(id).deco)
    }
    const f=C.fiche(id);lieux.add(f.lieu);
    if(id===7||id===16||id===48){
      g.clic('garage');g.clic('fab-truck-'+(id===7?1:id===16?2:3));g.clic('couleur-'+(id%6))
    }
    if(g.etat().etat[g.etat().truck]<18){
      g.clic('garage');for(let i=0;i<3;i++)g.clic('repa-'+i);
      assert.equal(g.etat().etat[g.etat().truck],100);reparations++
    }
    g.clic('sono');
    if(id===3)g.clic('fab-cab-1');
    if([7,19,48].includes(id)){
      g.clic('rayon-groupe');g.clic('fab-groupe-'+(id===7?1:id===19?2:3));g.clic('rayon-sub')
    }
    if(id===7){g.clic('fab-amp-1');await g.regle('paires',1)}
    if(id===16)g.clic('fab-amp-2');
    if(id===19){g.clic('fab-cab-2');await g.regle('paires',2)}
    if(id===48){g.clic('fab-cab-3');g.clic('fab-amp-3');await g.regle('paires',3)}
    await g.regle('hz',f.hz);
    if(!g.etat().branche){
      g.clic('fil-3');assert.equal(g.etat().branche,false);
      for(let j=0;j<5;j++)g.clic('fil-'+j)
    }
    g.clic('depart');assert.ok(g.html().includes('Mission '+(id+1)+' ·'));
    g.clic('go');assert.equal(g.etat().actif.id,id);
    meteo.add(g.etat().actif.meteo);g.clic('route-'+(id%3));
    g.clic(publicSeul?'libre':'lecture');assert.equal(g.sortie.lecture,true);
    let passages=0;const debut=g.etat().temps;
    while(g.etat().actif.phase==='live'){
      if(passages===1&&id%5===0){
        g.tick(900);g.clic('pause');assert.ok(!g.sortie.lecture);
        g=interfaceJeu(mem);g.clic('reprendre');g.clic(publicSeul?'libre':'lecture');relances++
      }
      const p=C.partition(g.etat().actif);
      styles.add(p.style);
      if(publicSeul)g.tick(15000-g.etat().actif.ecouteMs);
      else{
        assert.ok(g.el('#appel').innerHTML.includes(p.titre));
        repondre(g)
      }
      const apres=g.etat().actif;
      if(apres.passages===passages+1)passages++;
      else assert.ok(apres.phase==='tri'&&apres.ecouteMs>0);
      nb++;
      assert.ok(passages<=f.minutes*4)
    }
    assert.equal(g.sortie.lecture,false);
    const fin=g.etat().actif;
    const ecoule=passages*15000+fin.ecouteMs;
    assert.equal(g.etat().temps-debut,Math.floor(ecoule/1000));
    assert.equal(ecoule+fin.rythme.avanceMs,f.minutes*60000);
    if(publicSeul)assert.equal(passages,f.minutes*4);
    else assert.ok(fin.rythme.avanceMs>0);
    if(id%10===0){g=interfaceJeu(mem);g.clic('reprendre')}
    nettoyage(g);
    assert.equal(g.tour.avance,id+1);assert.ok(g.etat().scores[id]>0);
    if(id===239)assert.ok(g.html().includes('Tournée terminée'));
    g.clic('prochain')
  }
  assert.equal(lieux.size,48);assert.equal(styles.size,22);assert.ok(reparations>0);
  assert.equal(C.duree(g.etat()),3112);
  if(publicSeul){assert.equal(nb,12448);assert.equal(g.etat().temps,186720)}
  else assert.ok(g.etat().temps<186720);
  t.diagnostic(JSON.stringify({nb,appels:nb*5,meteo:meteo.size,styles:styles.size,reparations,relances,secondes:g.etat().temps}))
});
test('Sans réponse et même en arrière-plan, le temps de lecture continue jusqu’au tri',()=>{
  const g=interfaceJeu();
  g.clic('essai');g.clic('route-0');g.clic('lecture');
  g.document.hidden=true;g.document.visibilitychange();assert.ok(g.sortie.lecture);
  g.tick(15000);assert.equal(g.etat().actif.passages,1);assert.ok(g.sortie.lecture);
  g.document.hidden=false;g.document.visibilitychange();
  repondre(g,2);assert.equal(g.etat().temps,30);nettoyage(g);
  assert.equal(g.tour.avance,0);g.clic('prochain');
  g.clic('essai');g.clic('route-1');g.clic('lecture');g.clic('carte');
  assert.equal(g.sortie.lecture,false);assert.equal(g.etat().actif.passages,0);
  g.clic('abandon');assert.match(g.el('.t-band').innerHTML,/Abandonner la soirée/)
});
function verifierSolde(g,montant){
  const bandeau=g.html().split('<div class="t-content">')[0];
  const texte=montant.toLocaleString('fr-FR')+(montant>1?' pièces':' pièce');
  assert.ok(bandeau.includes('class="t-solde" title="Solde de la carrière · '+texte+'"'));
  assert.ok(bandeau.includes('<b>'+texte.replace(/ pièces?$/,'')+'</b><span>'+(montant>1?'pièces':'pièce')+'</span>'))
}
test('Le bandeau suit les achats et le rééquipement gratuit, y compris à zéro et au retour en jeu rapide',()=>{
  const c=C.init();c.fer=C.platines[1][4];c.scores.fill(95);
  const g=interfaceJeu({json:JSON.stringify(c)});
  verifierSolde(g,c.fer);
  g.clic('sono');g.clic('rayon-platine');g.clic('fab-platine-1');
  verifierSolde(g,0);assert.equal(g.etat().fer,0);
  g.clic('fab-platine-0');g.clic('fab-platine-1');verifierSolde(g,0);
  const retour=interfaceJeu(g.mem);
  for(const page of ['garage','carnet','equipe','mix','remix','carte']){
    retour.clic(page);verifierSolde(retour,0)
  }
  retour.clic('fermer');assert.match(retour.el('#solde-rapide').innerHTML,/Solde de la carrière · 0 pièce/);
  for(const fer of [1,12345,1000000000])verifierSolde(interfaceJeu({json:JSON.stringify({...c,fer})}),fer)
});
test('Défi du jour rejoué via le carnet et la carte, une seule prime',()=>{
  const g=interfaceJeu();
  for(let i=0;i<2;i++){
    g.clic('defi');g.clic('route-2');g.clic('lecture');
    for(let n=0;n<8&&g.etat().actif.phase==='live';n++)repondre(g);
    verifierSolde(g,i?27:18);nettoyage(g);verifierSolde(g,27);
    g.clic('prochain');g.clic('carnet');g.clic('carte');verifierSolde(g,27)
  }
  assert.equal(g.etat().bonus,1);assert.equal(g.etat().fer,27);assert.equal(g.tour.avance,0)
});
test('Écoute libre · pause audio, reprise et fin automatique sans aucune réponse',()=>{
  let g=interfaceJeu();
  assert.equal(g.tour.pretEcoute,false);
  g.clic('essai');assert.equal(g.tour.pretEcoute,false);g.clic('route-0');
  assert.equal(g.tour.lancerEcoute(),false);
  g.sortie.lecture=true;assert.ok(g.tour.lancerEcoute());
  assert.doesNotMatch(g.html(),/id="t-pads"/);assert.match(g.html(),/Écoute libre/);
  g.tick(6370);g.sortie.lecture=false;g.tick(12000);
  assert.equal(g.el('#t-etat').textContent,'Chrono en pause');
  assert.equal(g.etat().actif.ecouteMs,6370);
  g.sortie.lecture=true;g.tick(1);g.tick(10000);g.clic('musique');
  assert.equal(g.etat().actif.passages,1);assert.equal(g.etat().actif.ecouteMs,1370);
  g=interfaceJeu(g.mem);g.clic('reprendre');g.sortie.lecture=true;
  assert.ok(g.tour.lancerEcoute());g.tick(13629);
  assert.equal(g.el('#t-time').textContent,'0 min 01 s');
  g.tick(1);const c=g.etat();
  assert.equal(c.actif.phase,'tri');assert.equal(c.temps,30);assert.equal(c.actif.points,80);
  assert.equal(g.sortie.lecture,false);nettoyage(g)
});
test('Changer de mode ne rejoue pas un appel et conserve les millisecondes',()=>{
  const g=interfaceJeu();g.clic('essai');g.clic('route-2');g.clic('libre');
  assert.doesNotMatch(g.html(),/accéléré|réserve|bonus de temps/i);
  g.tick(4242);assert.doesNotMatch(g.html(),/looper/i);g.clic('lecture');
  const sol=g.el('#t-pads').innerHTML.match(/data-t="pad-(\d)" class="t-on"/)[1];
  g.clic('pad-'+sol);assert.equal(g.events.length,1);
  assert.ok(g.etat().actif.appels[1]>0);
  assert.equal(g.etat().actif.ecouteMs,4242);g.clic('libre');g.clic('lecture');
  g.window.keydown({code:'Digit1',preventDefault(){}});assert.equal(g.events.length,1);
  g.tick(11000);assert.equal(g.etat().actif.passages,1);
  assert.ok(g.etat().actif.points>40);assert.ok(g.sortie.lecture);
  g.clic('libre');g.tick(13000);g.clic('libre');g.tick(1757);
  assert.equal(g.el('#t-time').textContent,'0 min 01 s');
  g.tick(1);assert.equal(g.etat().temps,30);nettoyage(g)
});
test('Inactivité ou mauvaises réponses, chacun des modes dure 30 secondes',()=>{
  for(const mode of ['lecture','libre']){
    const g=interfaceJeu();g.clic('essai');g.clic('route-2');g.clic(mode);
    if(mode==='lecture')repondre(g,0);else g.tick(15000);
    assert.ok(g.sortie.lecture);assert.equal(g.etat().actif.points,40);
    g.tick(14999);assert.equal(g.etat().actif.phase,'live');g.tick(1);
    assert.equal(g.etat().temps,30);assert.equal(g.etat().actif.phase,'tri')
  }
});
test('Atelier, garage, équipe et scène partagent le matériel réellement équipé',async()=>{
  const c=C.init();c.fer=5000;c.scores.fill(95);
  const g=interfaceJeu({json:JSON.stringify(c)}),terrain=()=>g.tour.image().terrain;
  for(let i=0;i<4;i++){
    g.clic('garage');g.clic('fab-truck-'+i);await g.regle('amenagement',i%3);
    assert.equal(terrain().camion,i);assert.equal(terrain().amenagement,i%3);
    g.clic('equipe');g.clic('deco-'+(i+2));assert.equal(terrain().deco,i+2);
    g.clic('sono');g.clic('rayon-sub');g.clic('fab-cab-'+i);g.clic('rayon-amp');g.clic('fab-amp-'+i);
    assert.ok(terrain().hangar);assert.doesNotMatch(g.html(),/data-t="vue-/);
    g.clic('rayon-top');if(i)g.clic('fab-top-'+i);await g.regle('nombre',i>=2?1:0);
    assert.equal(terrain().modeleTop,i);g.clic('rayon-groupe');if(i)g.clic('fab-groupe-'+i);
    assert.equal(terrain().regie,Math.max(0,i-1));
    g.clic('rayon-regie');if(i)g.clic('fab-regie-'+i);
    g.clic('apercu-regie');assert.equal(terrain().vue,'regie');assert.equal(terrain().regie,i);
    g.clic('sono');
    for(const k of ['platine','mixeur']){
      g.clic('rayon-'+k);const avant=g.mem.json;
      g.clic('essayer-'+k+'-3');assert.equal(terrain()[k],3);assert.equal(g.mem.json,avant);
      g.clic('essayer-'+k+'-3');assert.equal(terrain()[k],Math.max(i-1,0));
      if(i)g.clic('fab-'+k+'-'+i);assert.equal(terrain()[k],i)
    }
    g.clic('apercu-dj');assert.equal(terrain().vue,'dj');assert.equal(terrain().hangar,false);
    assert.equal(terrain().platine,i);assert.equal(terrain().mixeur,i);
    g.clic('sono');g.clic('rayon-lum');if(i)g.clic('fab-lum-'+i);
    assert.equal(terrain().groupe,i);assert.equal(terrain().feux.length,i+1);g.clic('rayon-sub');
    await g.regle('paires',i);await g.regle('hz',75+5*i);
    assert.equal(terrain().raccord,0);
    for(let n=0;n<5;n++){g.clic('fil-'+n);assert.equal(terrain().raccord,n+1)}
    assert.equal(terrain().cab,i);assert.equal(terrain().amp,i);assert.equal(terrain().hz,75+i*5);
    assert.equal(terrain().sub,2*i+2);assert.equal(terrain().top,i>=2?4:2);
    assert.ok(g.html().includes(C.cabinets[i][0]));
    g.clic('equipe');assert.ok(!terrain().hangar);
    for(const angle of ['mur','camion','site','regie']){g.clic('vue-'+angle);assert.equal(terrain().vue,angle)}
  }
  g.clic('carte');g.clic('essai');g.clic('route-0');
  assert.equal(terrain().vue,'site');assert.equal(terrain().camion,3);
  assert.equal(terrain().amp,3);assert.equal(terrain().cab,3);assert.equal(terrain().raccord,5);
  g.sortie.lecture=true;g.tour.lancerEcoute();g.tick(1200);g.clic('vue-regie');g.tick(1300);
  assert.equal(terrain().vue,'regie');assert.equal(g.el('#t-time').textContent,'0 min 28 s');
  assert.equal(g.sortie.lecture,true)
});
test('Canvas · géométrie des caissons, façades, véhicules, aménagements, décors et groupes',()=>{
  let trace=[],faces=[],labels=[];
  const surface={
    drawImage(){trace=[];faces=[];labels=[]},
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    fillRect(x,y,w,h){if(this.fillStyle==='#080c18')faces.push([w,h]);trace.push(['rect',x,y,w,h])},
    fillText(t){labels.push(t)}
  };
  const ctx=new Proxy(surface,{get:(o,k)=>o[k]||((...args)=>{if(['lineTo','moveTo','ellipse'].includes(k))trace.push([k,...args])})});
  const canvas={clientWidth:730,clientHeight:405,getContext:()=>ctx,parentElement:{style:{setProperty(){}}}};
  const paint=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','scene.js'),'utf8')+'\npaysage(canvas)',{canvas,devicePixelRatio:1,document:{createElement:()=>canvas}});
  const base={cab:0,amp:0,camion:0,amenagement:0,sub:2,top:2,hz:85,spot:0,deco:0,vue:'site',raccord:5};
  let t=0;
  function dessin(options){
    paint({...base,...options},null,false,++t);
    assert.ok(trace.flat().every(x=>typeof x!=='number'||Number.isFinite(x)));
    return JSON.stringify(trace)
  }
  for(const [key,n] of Object.entries({cab:4,amp:4,regie:4,camion:4,amenagement:3,deco:6,groupe:3})){
    assert.equal(new Set(Array.from({length:n},(_,i)=>dessin({[key]:i,cables:[true,true,true]}))).size,n,key)
  }
  for(const vue of ['mur','dj'])for(const atelier of [false,true]){
    if(atelier&&vue==='mur')continue;
    const variantes=new Set();
    for(let i=0;i<16;i++)variantes.add(dessin({vue,hangar:atelier,platine:i%4,mixeur:Math.floor(i/4)}));
    assert.equal(variantes.size,16)
  }
  const hangar={hangar:true,vue:'mur',groupe:3,feux:[0],lumiere:1};
  assert.equal(new Set([0,1,2,3].map(modeleTop=>dessin({...hangar,modeleTop}))).size,4);
  assert.equal(new Set([0,1,2,3].map(i=>dessin({...hangar,feux:[i],lumiere:i===3?2:1}))).size,4);
  assert.ok(!labels.includes('A2')&&!labels.includes('15 kW'));
  dessin({...hangar,hangar:false,vue:'site'});assert.ok(labels.includes('15 kW'));
  for(let sub=2;sub<=8;sub+=2)for(let cab=0;cab<4;cab++)for(let amp=0;amp<4;amp++){
    const top=sub>=6?4:2;dessin({sub,top,cab,amp,hz:105});
    assert.equal(faces.filter(([w,h])=>w===76&&h===70).length,sub);
    assert.equal(faces.filter(([w,h])=>w===65&&h===90).length,top);
    assert.ok(labels.includes(C.amplis[amp][0]));assert.ok(labels.includes('105 Hz'))
  }
});
test('Affluence · le compteur de l’écoute libre et la vue du bilan sont identiques',()=>{
  const g=interfaceJeu();g.clic('essai');g.clic('route-0');
  const debut=g.tour.image().public.foule;
  g.sortie.lecture=true;g.tour.lancerEcoute();g.clic('vue-public');g.tick(12000);
  const milieu=g.tour.image().public.foule;
  assert.ok(milieu>debut);
  g.sortie.lecture=false;g.tick(4000);assert.equal(g.tour.image().public.foule,milieu);
  g.sortie.lecture=true;g.tick(1);g.tick(17999);
  const fin=g.tour.image().public.foule;
  assert.equal(fin,81);assert.equal(g.el('#t-public').textContent,'81');
  g.tick(1);nettoyage(g);
  assert.match(g.html(),/81 pers\./);assert.equal(g.tour.image().public.foule,fin);
  assert.equal(g.tour.image().terrain.vue,'public');g.clic('prochain');assert.equal(g.tour.image(),null)
});
test('Canvas · une silhouette par personne sur la piste, de zéro au plus grand concert',()=>{
  const vues=[],contexte=new Proxy({
    drawImage(...args){if(args.length===9)vues.push(args)},
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})
  },{get:(o,k)=>o[k]||(()=>{})});
  const canvas={clientWidth:660,clientHeight:405,getContext:()=>contexte,parentElement:{style:{setProperty(){}}}};
  const document={createElement:()=>({getContext:()=>contexte})};
  const paint=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','scene.js'),'utf8')+'\npaysage(canvas)',{canvas,devicePixelRatio:1,document});
  const max=Math.max(...Array.from({length:240},(_,id)=>C.fiche(id).jauge));let t=0;
  for(const vue of ['site','public'])for(const foule of [0,1,18,81,116,117,400,max]){
    vues.length=0;
    paint({vue,sub:8,top:4,spot:1,cab:2,amp:3,raccord:5,camion:3},{tour:1,foule,jauge:Math.max(foule,147),ambiance:80},true,++t);
    assert.equal(vues.length,foule);
    for(const [,sx,sy,sw,sh,x,y,w,h] of vues){
      assert.ok([sx,sy,sw,sh,x,y,w,h].every(Number.isFinite));
      assert.ok(w>0&&h>0&&sx>=0&&sy>=0&&sx+sw<=52*16&&sy+sh<=84*24)
    }
  }
});
test('Public · le dernier rang reste dans le cadre au sommet du mouvement',()=>{
  const places=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','scene.js'),'utf8')+'\nplacesPublic');
  for(const [largeur,profondeur] of [[970,343],[1240,450],[1160,195]]){
    for(let id=0;id<240;id++){
      const jauge=C.fiche(id).jauge,plan=places(jauge,largeur,profondeur);
      assert.equal(plan.length,jauge);
      assert.ok(plan.every(p=>p.y+5*p.taille*1.025<=profondeur))
    }
  }
});

test('Le poste équipé suit la carrière dans les deux onglets, les aperçus restent au hangar',()=>{
  const c=C.init();c.fer=5000;c.scores.fill(95);
  const g=interfaceJeu({json:JSON.stringify(c)});
  g.clic('sono');g.clic('rayon-platine');g.clic('essayer-platine-3');
  g.clic('mix');assert.match(g.html(),/Platines 0\/0/);
  g.clic('sono');g.clic('rayon-platine');g.clic('fab-platine-2');
  g.clic('rayon-mixeur');g.clic('fab-mixeur-3');
  const avant=g.mem.json;
  g.clic('mix');assert.match(g.html(),/Platines 2\/3/);
  g.sortie.lecture=true;g.clic('remix');assert.match(g.html(),/Remix 2\/3/);
  assert.equal(g.sortie.lecture,true);assert.equal(g.mem.json,avant);
  g.clic('sono');assert.equal(g.sortie.lecture,false);
  g.clic('rayon-mixeur');g.clic('fab-mixeur-0');
  const retour=interfaceJeu(g.mem);
  retour.clic('remix');assert.match(retour.html(),/Remix 2\/0/);
  retour.clic('mix');assert.match(retour.html(),/Platines 2\/0/)
});
test('La répétition des platines laisse une soirée en cours et son public intacts',()=>{
  const g=interfaceJeu();g.clic('essai');g.clic('route-0');
  const publicAvant=g.tour.image().public.foule,avant=g.mem.json;
  g.clic('mix');g.tick(12000);
  assert.equal(g.tour.image().repetition,true);
  assert.equal(g.tour.image().terrain.vue,'public');
  assert.equal(g.mem.json,avant);
  g.clic('reprendre');assert.equal(g.tour.image().public.foule,publicAvant);
  assert.equal(g.tour.image().repetition,false)
});
test('Canvas · bras levés, saut de chaque danseur et respect des mouvements réduits',()=>{
  const gestes=[],ctx=new Proxy({
    drawImage(...args){if(args.length===9)gestes.push(args)},
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})
  },{get:(o,k)=>o[k]||(()=>{})});
  const canvas={clientWidth:660,clientHeight:405,getContext:()=>ctx,parentElement:{style:{setProperty(){}}}};
  const document={createElement:()=>({getContext:()=>ctx})};
  const paint=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','scene.js'),'utf8')+'\npaysage(canvas)',{canvas,devicePixelRatio:1,document});
  let t=0;
  function dessin(foule,reaction,reduce=false){
    gestes.length=0;
    paint({vue:'public',sub:8,top:4,spot:1,cab:2,amp:3,raccord:5,camion:3},
      {tour:1,foule,jauge:Math.max(foule,147),ambiance:75},true,++t,reduce,1,reaction);
    assert.equal(gestes.length,foule);
    return gestes.map(([toile,sx,sy,sw,sh,x,y])=>{
      assert.ok(sx>=0&&sy>=0&&sx+sw<=toile.width&&sy+sh<=toile.height);
      return {col:sx/sw,y}
    })
  }
  for(const n of [1,81,854]){
    const calme=dessin(n,null),leve=dessin(n,{bras:1}),vol=dessin(n,{saut:1,bras:1});
    assert.ok(leve.every(g=>g.col>=28&&g.col<32));
    assert.ok(vol.every((g,i)=>g.col>=32&&g.y<calme[i].y));
    assert.deepEqual(dessin(n,{saut:1,bras:1},true),dessin(n,null,true))
  }
});

test('Scène · le DJ suit le premier rang, les caissons et les tops gardent leur taille',()=>{
  let zoom=1,pile=[],t=0,tete,table,boites;
  const surface={
    save(){pile.push(zoom)},restore(){zoom=pile.pop()},scale(a){zoom*=a},
    ellipse(x,y,r){if(y===-116&&r===13)tete=zoom},
    fillRect(x,y,w,h){
      if(w===170&&h===8&&y===-81)table=zoom;
      if(this.fillStyle==='#080c18')boites.push([zoom*w,zoom*h])
    },
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})
  };
  const ctx=new Proxy(surface,{get:(o,k)=>k in o?o[k]:()=>{}});
  const canvas={clientWidth:730,clientHeight:405,getContext:()=>ctx,parentElement:{style:{setProperty(){}}}};
  const {paint,placesPublic}=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','scene.js'),'utf8')+
    '\n;({paint:paysage(canvas),placesPublic})',{canvas,devicePixelRatio:1,document:{createElement:()=>canvas}});
  for(const jauge of [147,420,847]){
    let precedent;
    const places=placesPublic(jauge,1160*.97,195),rang=places.filter(p=>p.y<=places[0].y+4);
    const reference=57*rang.reduce((n,p)=>n+p.taille,0)/rang.length;
    for(const vue of ['site','mur','public']){
      tete=table=null;boites=[];
      paint({vue,cab:0,amp:1,camion:0,sub:2,top:2,hz:85,spot:0,deco:0,raccord:5},
        {foule:0,jauge},true,++t);
      assert.ok(tete>0&&tete<=.34);
      assert.ok(Math.abs(129*tete-reference)<reference*.15);
      assert.equal(table,tete);assert.equal(precedent??tete,tete);precedent=tete;
      assert.deepEqual(boites,[[76,70],[65,90],[76,70],[65,90]]);
      assert.equal(pile.length,0)
    }
  }
});
test('Scène · la régie est centrée sous le toit à droite, le DJ garde sa table au centre',()=>{
  let t=0,x=0,pile=[],table,regie,ampli,filtre,lasers=[];
  const surface={
    save(){pile.push(x)},restore(){x=pile.pop()},translate(a){x+=a},
    fillText(n,a){if(n==='RÉGIE')regie=x+a;if(n==='85 Hz')filtre=x+a;if(/^A\d+$/.test(n))ampli=n},
    fillRect(a,b,w,h){if(w===170&&h===8&&b===-81)table=x+a+w/2},
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    lineTo(a,b){this.fin=[a,b]},stroke(){if(typeof this.strokeStyle==='object')lasers.push(this.fin)}
  };
  const ctx=new Proxy(surface,{get:(o,k)=>k in o?o[k]:()=>{}});
  const canvas={clientWidth:730,clientHeight:405,getContext:()=>ctx,parentElement:{style:{setProperty(){}}}};
  const paint=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','scene.js'),'utf8')+'\npaysage(canvas)',{canvas,devicePixelRatio:1,document:{createElement:()=>canvas}});
  const dessin=(vue,amp,lumiere,niveau,reduce=false,ouverture=0)=>{
    x=0;pile=[];lasers=[];table=regie=filtre=ampli=null;
    paint({vue,cab:0,amp,camion:0,amenagement:0,sub:8,top:4,hz:85,spot:0,deco:0,raccord:5,lumiere},
      {foule:0,tour:1},true,++t,reduce,1,{lumiere:{niveau,ouverture,basses:.6,voix:.4,impulsion:.5}});
    assert.equal(ampli,C.amplis[amp][0]);assert.equal(regie,filtre);
    assert.ok(regie-table>300);
    if(vue==='regie')assert.ok(Math.abs(regie-730/(405/262)/2)<.01);
    return lasers
  };
  for(let n=0;n<4;n++)dessin('regie',n,2,1);
  const a=dessin('public',0,2,1);
  assert.equal(a.length,14);
  assert.notDeepEqual(dessin('public',0,2,1,false,1),a);
  for(const mode of [0,1])assert.equal(dessin('site',0,mode,1).length,0);
  assert.equal(dessin('public',0,2,0).length,0);
  assert.equal(dessin('public',0,2,1,true).length,0)
});
test('Rythme · gain immédiat de 10 s, affichage, fin sans action et bilan',()=>{
  const g=interfaceJeu();g.clic('essai');g.clic('route-0');g.clic('lecture');
  repondre(g,3,false);
  assert.equal(g.el('#t-gagne').textContent,'10 s gagnées');
  assert.equal(g.el('#t-time').textContent,'0 min 05 s');
  assert.equal(g.etat().actif.rythme.avanceMs,10000);
  g.clic('libre');g.tick(4999);assert.equal(g.el('#t-time').textContent,'0 min 01 s');
  g.tick(1);assert.equal(g.etat().temps,20);assert.match(g.html(),/10 s gagnées/);
  nettoyage(g);assert.match(g.html(),/Temps gagné en Rythme · 10 s/)
});
test('Rythme · un trio dans le vert peut finir un essai au milieu de la mesure',()=>{
  const g=interfaceJeu();g.clic('essai');g.clic('route-1');g.clic('lecture');
  repondre(g,5,true);
  const a=g.etat().actif;
  assert.equal(a.phase,'tri');assert.equal(a.rythme.avanceMs,22500);
  assert.equal(a.ecouteMs,7500);assert.equal(C.restant(a),0);
  assert.equal(g.sortie.lecture,false);assert.ok(C.affluence(a).score>40);
  nettoyage(g);assert.match(g.html(),/22,5 s/)
});
test('L’écoute libre ne complète pas une série Rythme, même après une pause et une reprise',()=>{
  let g=interfaceJeu();g.clic('defi');g.clic('route-0');g.clic('lecture');
  repondre(g,2,true);g.clic('libre');g.tick(15000);
  g.clic('pause');assert.deepEqual(g.etat().actif.rythme,{bons:2,verts:2,avanceMs:0});
  g=interfaceJeu(g.mem);g.clic('reprendre');g.clic('lecture');
  repondre(g,1,true);assert.equal(g.etat().actif.rythme.avanceMs,30000);
  assert.equal(g.el('#t-time').textContent,'0 min 45 s');
  g.clic('libre');g.tick(45000);assert.equal(g.etat().temps,90);nettoyage(g)
});
test('Rechargement · atelier partiellement câblé, révision, mission et copie manuelle',()=>{
  let g=interfaceJeu({json:JSON.stringify({...C.init(),etat:[67,100,100,100]})});
  g.clic('lieu-2');g.clic('garage');g.clic('repa-0');g.clic('repa-1');
  g.clic('sono');g.clic('fil-0');g.clic('fil-1');g.clic('carte');g.clic('sauver');
  assert.deepEqual(g.etat().preparation,{mission:10,cables:2,revision:2});
  g=interfaceJeu(g.mem);assert.match(g.html(),/Quai des marées/);
  g.clic('garage');g.clic('repa-2');assert.equal(g.etat().etat[0],100);
  g.clic('sono');for(const i of [2,3,4])g.clic('fil-'+i);assert.equal(g.etat().branche,true);
  g.clic('carnet');assert.match(g.html(),/Manuelle/);
  g.window.confirm=()=>false;g.clic('copie-0');assert.equal(g.etat().branche,true);
  g.window.confirm=()=>true;g.clic('copie-0');
  assert.equal(g.etat().branche,false);assert.equal(g.etat().etat[0],67);
  assert.deepEqual(g.etat().preparation,{mission:10,cables:2,revision:2});
  g.clic('carnet');g.clic('copie-1');assert.equal(g.etat().branche,true)
});
test('Reprise d’une soirée puis du tri après fermeture',()=>{
  let g=interfaceJeu();g.clic('essai');g.clic('route-0');g.clic('libre');g.tick(7500);
  assert.ok(g.etat().actif.ecouteMs>=5000);
  g.window.pagehide();g=interfaceJeu(g.mem);g.clic('reprendre');
  assert.equal(g.etat().actif.ecouteMs,7500);g.clic('libre');g.tick(22500);
  const x=C.tri(g.etat().actif);g.clic('tri-'+x.bac);g=interfaceJeu(g.mem);
  g.clic('reprendre');assert.match(g.html(),/ramassage · 2 \/ 6/)
});
test('Un onglet en retard ne peut pas écraser un changement de matériel',()=>{
  const mem={},a=interfaceJeu(mem),b=interfaceJeu(mem);
  a.clic('equipe');a.clic('deco-4');b.clic('sauver');
  assert.equal(a.etat().deco,4);assert.match(b.html(),/autre onglet/)
});
test('Poste DJ · la zone verte visible suit la paire du set et tolère les décalages annoncés',()=>{
  for(let i=0;i<4;i++)for(const cote of [-1,1])for(const ecart of [0,-5]){
    const c=C.init();c.scores.fill(70);c.fer=500;assert.ok(C.fabriquer(c,'platine',i));
    const g=interfaceJeu({json:JSON.stringify(c)});
    g.clic('essai');g.clic('route-0');g.clic('lecture');g.clic('vue-dj');
    assert.equal(g.tour.image().terrain.platine,i);assert.ok(g.html().includes('h-zone-'+i));
    const id=g.el('#t-pads').innerHTML.match(/data-t="pad-(\d)" class="t-on"/)[1];
    g.tick(1500+cote*(420+30*i+ecart));g.clic('pad-'+id);
    assert.equal(g.etat().actif.rythme.verts,ecart<0?1:0)
  }
});



