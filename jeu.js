// Onde Libre • règles déterministes communes à l'interface et aux tests
'use strict';
const Jeu = (() => {
  const lieux = [
    {nom:'Col des Brumes', altitude:'1 460 m', meteo:'Clair', cap:130, seuil:85, note:'Une piste en lacets et une grande clairière. Idéal pour faire tes premières balances.'},
    {nom:'Lac de Minuit', altitude:'820 m', meteo:'Brume', cap:175, seuil:69, note:'Le son porte au-dessus de l’eau. Baisse le gain pour ménager les cabanes de la rive.'},
    {nom:'Friche des Forges', altitude:'340 m', meteo:'Nuageux', cap:260, seuil:96, note:'Une ancienne usine au pied des crêtes. Il faut une bonne réserve de basses pour remplir la cour.'},
    {nom:'Vallon boréal', altitude:'1 920 m', meteo:'Aurore', cap:400, seuil:90, note:'Un grand plateau sous les aurores. Prévois le porteur, la grosse sono et les lasers.'}
  ];
  const missions = [
    ['Choisis ton spot','Explore les environs et réserve un terrain pour ta première nuit.','Voir les spots','Fourgon du collectif','spot'],
    ['Charge le fourgon','Choisis un véhicule qui peut transporter ta sono. Le collectif te prête les clés.','Choisir le véhicule','Kit stéréo','transport'],
    ['Branche ton mur','Relie la régie, l’ampli et les enceintes. Vérifie le poids et la puissance.','Faire les branchements','Projecteurs ambrés','sono'],
    ['Prépare ton set','Choisis un titre local ou une boucle du studio.','Choisir la musique','Scène live','musique'],
    ['Première lumière','Anime la piste jusqu’au lever du soleil. Suis les demandes du public.','Lancer la nuit','Camion et Friche des Forges','start'],
    ['Change de décor','Prépare ta deuxième nuit dans un lieu différent du premier.','Changer de spot','Caissons double charge','spot'],
    ['Monte en puissance','Monte quatre subs et deux têtes. Adapte le camion et le groupe à la charge.','Régler la sono','Lasers menthe','sono'],
    ['Nouveau tempo','Sélectionne une autre source musicale et joue la nuit avec la grande sono.','Changer de set','Porteur et Vallon boréal','musique'],
    ['Le grand rassemblement','Au Vallon boréal, réunis au moins 180 personnes avec les lasers.','Préparer le vallon','Ciel polaire et mode libre','spot']
  ];
  const vehicules = [
    {nom:'Fourgon',poids:420,volume:3,mission:1},
    {nom:'Camion',poids:850,volume:7,mission:5},
    {nom:'Porteur',poids:1500,volume:13,mission:8}
  ];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const init=()=>({etape:0,xp:0,nuits:0,record:0,spot:0,premier:-1,camion:-1,sub:2,top:2,groupe:0,
    lumiere:0,cables:[false,false,false],source:'',debut:'',gain:65,historique:[],dernier:null});
  const etat = s => {
    const v=vehicules[s.camion];
    const kilos=105+s.sub*73+s.top*29+s.groupe*55+s.lumiere*15;
    const litres=760+s.sub*480+s.top*220+s.groupe*350+s.lumiere*135;
    const watts=200+s.sub*520+s.top*175+s.lumiere*155;
    const max=[2000,4500,7500][s.groupe];
    const erreurs=[];
    if(!s.etape) erreurs.push(['spot','Choisis un terrain']);
    if(!v) erreurs.push(['transport','Choisis un véhicule']);
    else if(kilos>v.poids || litres>v.volume*1000) erreurs.push(['transport','Charge trop grande pour le véhicule']);
    if(!s.sub || !s.top) erreurs.push(['sono','Il faut des graves et des têtes']);
    if(max<watts) erreurs.push(['sono','Groupe trop faible']);
    if(!s.cables.every(Boolean)) erreurs.push(['sono','Relie les trois câbles']);
    if(!s.source) erreurs.push(['musique','Choisis la musique']);
    const grand=s.sub>=4 && s.top>=2;
    return {kilos,volume:litres/1000,watts,max,erreurs,grand,pret:!erreurs.length,
      portee:Math.min(1,(s.sub*36+s.top*24+40+s.lumiere*24)/lieux[s.spot].cap)};
  };
  function valider(s,etape) {
    if(s.etape!==etape)return false;
    s.etape++; s.xp+=50;
    return true;
  }
  function preparer(s,choix) {
    const e=etat(s);
    if(choix==='spot'){
      valider(s,0);
      if(s.spot!==s.premier) valider(s,5);
    }
    if(choix==='transport' && !e.erreurs.some(x=>x[0]==='transport')) valider(s,1);
    if(choix==='sono' && !e.erreurs.some(x=>['transport','sono'].includes(x[0]))) {
      if(valider(s,2)) s.lumiere=1;
      if(e.grand && s.spot!==s.premier) valider(s,6);
    }
    if(choix==='musique' && s.source) valider(s,3);
  }
  const moments=[
    ['Ouverture','Le public arrive. Trouve un premier groove.',[48,66,79]],
    ['Montée','La piste se remplit. Accompagne la montée.',[65,79,52]],
    ['Pleine nuit','La foule demande un gros passage.',[80,61,73]],
    ['Aube','Fais redescendre la pression en douceur.',[52,73,62]]
  ];
  function cible(s,i){
    return Math.min(lieux[s.spot].seuil-4,moments[i][2][(s.nuits+s.spot)%3]);
  }
  function lancer(s){
    if(!etat(s).pret || s.etape<4)throw Error('Préparation incomplète');
    return {tour:0,ambiance:0,foule:0,energie:100,combos:0,log:[]};
  }
  function jouer(s,n,pad,juste){
    if(n.tour>=moments.length)throw Error('Nuit terminée');
    const l=lieux[s.spot], c=cible(s,n.tour);
    const precision=Math.max(0,40-Math.abs(s.gain-c)*2);
    const adapte=pad===n.tour;
    const trop=s.gain>l.seuil;
    const score=clamp(23+precision+(adapte?24:0)+(juste?8:0)+s.lumiere*3-(trop?28:0),4,100);
    n.ambiance+=score;
    if(juste)n.combos++;
    n.energie=clamp(n.energie-Math.ceil(etat(s).watts/etat(s).max*(12+s.gain/8)),0,100);
    n.foule=Math.round(l.cap*etat(s).portee*(.15+.85*(n.ambiance/((n.tour+1)*100)))*([.35,.68,1,1][n.tour]));
    const texte=trop?'Le son a dépassé la limite du lieu.':(precision>=30?'Gain bien réglé.':'Rapproche le gain de la cible.');
    n.log.push({score,texte,adapte,juste,public:n.foule});
    n.tour++;
    return n.log.at(-1);
  }
  function finir(s,n){
    if(n.tour!==4 || n.termine) throw Error('Bilan indisponible');
    n.termine=true;
    const ambiance=Math.round(n.ambiance/4);
    const xp=20+Math.floor(ambiance/5)+n.combos*3;
    const avant=s.etape;
    s.nuits++;
    s.record=Math.max(s.record,n.foule);
    s.xp+=xp;
    if(avant===4){s.premier=s.spot;s.debut=s.source;valider(s,4)}
    else if(avant===7 && s.spot!==s.premier && etat(s).grand && s.source!==s.debut)valider(s,7);
    else if(avant===8 && s.spot===3 && n.foule>=180 && s.lumiere===2)valider(s,8);
    const b={lieu:lieux[s.spot].nom,public:n.foule,ambiance,bonus:s.etape>avant?missions[avant][3]:'',xp:xp+(s.etape>avant?50:0),combos:n.combos};
    s.historique=[b,...s.historique].slice(0,10);
    s.dernier=b;
    return b;
  }
  return {lieux,missions,vehicules,moments,clamp,init,etat,preparer,cible,lancer,jouer,finir};
})();
if(typeof module!=='undefined')module.exports=Jeu;
