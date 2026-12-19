<?php
declare(strict_types=1);
// Les deux réponses sont privées, même si le salon ferme la requête prématurément.
ini_set('display_errors', '0');
function ondeEntetesAcces(): void {
    foreach (['Location', 'Refresh', 'Set-Cookie', 'Content-Length', 'Content-Disposition', 'ETag', 'Last-Modified'] as $nom) {
        header_remove($nom);
    }
    header('Cache-Control: private, no-store, max-age=0');
    header('Vary: Cookie');
    header('Cross-Origin-Resource-Policy: same-origin');
    header('X-Content-Type-Options: nosniff');
    header('Content-Type: application/json; charset=utf-8');
}
ondeEntetesAcces();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET' ||
    (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && $_SERVER['HTTP_SEC_FETCH_SITE'] !== 'same-origin')) {
    http_response_code(403);
    exit;
}
$moduleDemande = array_key_exists('module', $_GET);
if (array_diff_key($_GET, ['module' => true]) || ($moduleDemande && $_GET['module'] !== '1')) {
    http_response_code(403);
    exit;
}
define('ONDE_CONTROLE_ACCES', true);
$ok = false;
ob_start(static fn(string $texte): string => '');
$termine = false;
register_shutdown_function(static function () use (&$termine): void {
    if (!$termine && !headers_sent()) {
        ondeEntetesAcces();
        http_response_code(403);
    }
});
try {
    if (is_file(__DIR__ . '/autorisation.php')) {
        $ok = (require __DIR__ . '/autorisation.php') === true;
    }
} catch (Throwable $e) {
    $ok = false;
} finally {
    ob_end_clean();
    ondeEntetesAcces();
    $termine = true;
}
if (!$moduleDemande) {
    http_response_code(200);
    echo json_encode(['autorise' => $ok]);
    exit;
}
if (!$ok) {
    http_response_code(403);
    exit;
}
http_response_code(200);
header('Content-Type: text/javascript; charset=utf-8');
?>
'use strict';
// Cette édition ne reçoit aucune commande à distance. Toutes les opérations
// agissent sur une copie de la sauvegarde, vérifiée avant sa mise en place.
const Administration=(()=>{
  const copie=x=>JSON.parse(JSON.stringify(x));
  function kit(c){
    if(c.parc)c.parc={platine:3,platines:[0,1,2,3],mixeur:3,mixeurs:[0,1,2,3],regie:3,regies:[0,1,2,3],top:3,nombre:4,tops:[0,1,2,3],groupe:3,groupes:[0,1,2,3],lumieres:[0,1,2,3],allumes:[0,1,2,3]};
    c.garage=[0,1,2,3];c.stock=[0,1,2,3];c.amplis=[0,1,2,3];
    c.truck=c.cab=c.amp=3;c.paires=4;c.amenagement=0;c.branche=true;
    c.etat.fill(100);c.forme.fill(100)
  }
  function carriere(C,instant,action,numero){
    const c=C.restaurer(copie(instant.c)),temps=c.temps;
    let id=c.actif?.id??instant.id,dernier=null,page='carte';
    function commencer(n){
      if(c.actif)return;
      if(!C.ouvert(c,n))throw Error('Ce concert est verrouillé. Utilise « Aller au concert » pour y accéder.');
      const f=C.fiche(n);
      // Un prêt de matériel suffit pour une simulation. Il ne remplace pas le kit du joueur.
      const pret=copie(c);
      if(C.options(pret,f).fautes.length)kit(pret);
      if(!C.depart(pret,n))throw Error('Départ impossible.');
      c.actif=pret.actif
    }
    function sequence(){
      const a=c.actif;
      const reponses=C.partition(a).actions.map(x=>({id:x.sol,juste:true}));
      if(!C.validerMesure(c,reponses).ok)throw Error('Séquence non validée.')
    }
    function progresser(n,mode){
      commencer(n);
      if(c.actif.phase==='route')C.route(c,0);
      if(mode==='sequence'){
        if(c.actif.phase!=='live')throw Error('Le live est terminé.');
        sequence()
      }else{
        while(c.actif.phase==='live')sequence()
      }
      if(mode==='fin'){
        while(c.actif.phase==='tri')C.ranger(c,C.tri(c.actif).bac);
        return C.finir(c)
      }
    }
    if(['aller','kit','tous'].includes(action)&&c.actif)throw Error('Termine la soirée en cours avant de changer de concert ou de matériel.');
    if(action==='aller'||action==='tous'){
      const but=action==='tous'?240:numero-1;
      if(!Number.isInteger(but)||but<0||but>(action==='tous'?240:239))throw Error('Choisis un numéro de 1 à 240.');
      for(let n=0;n<but;n++)if(!c.scores[n])progresser(n,'fin');
      id=Math.min(but,239);kit(c);c.hz=C.fiche(id).hz;
      page=action==='aller'?'depart':'carte'
    }else if(action==='kit'){
      kit(c);c.hz=C.fiche(id).hz;page='depart'
    }else if(['sequence','tri','fin'].includes(action)){
      dernier=progresser(id,action)||null;
      page=dernier?'bilan':c.actif.phase==='tri'?'tri':'show'
    }else throw Error('Commande inconnue.');
    c.temps=temps;
    return {c:C.restaurer(c),id,page,dernier}
  }
  function rapide(J,instant,action){
    const {s,live,choix}=copie(instant);
    if(live?.termine)throw Error('Le bilan est en cours.');
    const resultat=[];
    function preparer(){
      switch(s.etape){
        case 0:J.preparer(s,'spot');break;
        case 1:s.camion=0;J.preparer(s,'transport');break;
        case 2:s.cables.fill(true);J.preparer(s,'sono');break;
        case 3:s.source=choix||'studio-0';J.preparer(s,'musique');break;
        case 5:s.spot=s.premier===2?0:2;J.preparer(s,'spot');break;
        case 6:
          if(s.spot===s.premier)s.spot=s.premier===2?0:2;
          s.sub=4;s.top=2;s.groupe=1;s.camion=1;s.cables.fill(true);J.preparer(s,'sono');break;
        case 4:case 7:case 8:finir(null);break;
        default:throw Error('Toutes les missions sont terminées.')
      }
    }
    function finir(nuit){
      const gain=s.gain;
      if(!nuit){
        while(s.etape<4){
          const avant=s.etape;
          preparer();
          if(s.etape<=avant)throw Error('Vérifie la préparation de la sono.')
        }
        if(s.etape===7){
          if(s.spot===s.premier)s.spot=s.premier===2?0:2;
          s.source=choix&&choix!==s.debut?choix:s.debut==='studio-0'?'studio-1':'studio-0'
        }else s.source=choix||s.source||'studio-0';
        if(s.etape===8){s.spot=3;s.lumiere=2}
        if(s.etape>=7)s.sub=Math.max(4,s.sub);
        s.cables.fill(true);
        if(!J.etat(s).pret){
          s.camion=s.etape>=8?2:s.etape>=5?1:0;
          s.groupe=s.etape>=8?2:s.etape>=5?1:0
        }
        nuit=J.lancer(s)
      }
      while(nuit.tour<4){
        s.gain=J.cible(s,nuit.tour);J.jouer(s,nuit,nuit.tour,true)
      }
      s.gain=gain;resultat.push(J.finir(s,nuit))
    }
    if(action==='fin')finir(live);
    else if(action==='mission'&&!live)preparer();
    else if(action==='libre'&&!live){
      for(let n=0;n<12&&s.etape<9;n++)preparer();
      if(s.etape!==9)throw Error('Impossible de terminer les missions.');
      s.camion=2;s.groupe=2;s.lumiere=2;s.sub=8;s.top=4
    }else throw Error('Commande indisponible pendant le live.');
    return {s,resultat}
  }
  return {carriere,rapide,copie}
})();
export default Administration;
