<?php
declare(strict_types=1);
// Sauvegardes privées de la bêta. L'identité provient exclusivement du salon.
ini_set('display_errors','0');
function ondeProfilEntetes(): void {
    foreach (['Location','Refresh','Set-Cookie','Content-Length','Content-Disposition','ETag','Last-Modified',
              'Access-Control-Allow-Origin','Access-Control-Allow-Credentials'] as $h) header_remove($h);
    header('Cache-Control: private, no-store, max-age=0');
    header('Vary: Cookie');
    header('Content-Type: application/json; charset=utf-8');
    header('Cross-Origin-Resource-Policy: same-origin');
    header('X-Content-Type-Options: nosniff');
    header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
}
function ondeProfilReponse(int $code,array $objet=[]): never {
    ondeProfilEntetes();
    http_response_code($code);
    echo json_encode($objet ?: ['erreur'=>true],JSON_THROW_ON_ERROR);
    exit;
}
function ondeProfilMembre(): ?array {
    if (!is_string($_COOKIE['deyron_salon']??null) || $_COOKIE['deyron_salon']==='') return null;
    $entree=dirname(__DIR__).'/index.php';
    if (!is_readable($entree) || session_status()!==PHP_SESSION_NONE) throw new RuntimeException();
    $environnement=[$_GET,$_POST,$_FILES,$_REQUEST,$_SERVER];
    $niveau=ob_get_level();
    if (!ob_start(static fn(string $s):string=>'',16384)) throw new RuntimeException();
    try {
        $_GET=$_POST=$_REQUEST=$_FILES=[];
        $_SERVER['REQUEST_METHOD']='GET';
        $_SERVER['QUERY_STRING']='';
        $_SERVER['REQUEST_URI']='/';
        $_SERVER['PHP_SELF']=$_SERVER['SCRIPT_NAME']='/index.php';
        $_SERVER['SCRIPT_FILENAME']=$entree;
        unset($_SERVER['CONTENT_TYPE'],$_SERVER['CONTENT_LENGTH'],$_SERVER['HTTP_X_ONDE_LIBRE'],
              $_SERVER['PATH_INFO'],$_SERVER['HTTP_RANGE'],$_SERVER['HTTP_IF_NONE_MATCH'],
              $_SERVER['HTTP_IF_MODIFIED_SINCE'],$_SERVER['HTTP_X_REQUESTED_WITH']);
        return (static function(string $source): ?array {
            global $private,$ftpCli,$local,$tls,$db,$me,$id,$legacy;
            require $source;
            if (!function_exists('identity') || !is_array($db??null)) throw new RuntimeException();
            $joueur=identity($db);
            if (!is_string($joueur) || $joueur==='' || $joueur!==($_SESSION['id']??null) ||
                session_name()!=='deyron_salon' || !hash_equals($_COOKIE['deyron_salon'],session_id())) return null;
            $fiche=$db['users'][$joueur]??null;
            if (!is_array($fiche) || empty($fiche['active']) || !isset($fiche['rev']) ||
                $fiche['rev']!==($_SESSION['rev']??null)) return null;
            if (!is_string($private??null) || $private==='') throw new RuntimeException();
            return [$joueur,$private];
        })($entree);
    } finally {
        if (session_status()===PHP_SESSION_ACTIVE) session_abort();
        while (ob_get_level()>$niveau) if (!ob_end_clean()) throw new RuntimeException();
        [$_GET,$_POST,$_FILES,$_REQUEST,$_SERVER]=$environnement;
    }
}
// Uniquement des données de jeu bornées. Les morceaux, les adresses des
// fichiers, les jetons du salon et les commandes Admin ne font pas partie du format.
function ondeChamps(array $a,string $cles):bool {
    return !array_diff(array_keys($a),explode(' ',$cles));
}
function ondeEntier($v,int $min=0,int $max=1000000000):bool {
    return is_int($v) && $v>=$min && $v<=$max;
}
function ondeListe($v,int $min,int $max,int $valMax):bool {
    if (!is_array($v) || !array_is_list($v) || count($v)<$min || count($v)>$max) return false;
    foreach ($v as $n) if (!ondeEntier($n,0,$valMax)) return false;
    return true;
}
function ondeBornes(array $p,array $bornes):bool {
    foreach ($bornes as $k=>$max) if (!ondeEntier($p[$k]??null,0,$max)) return false;
    return true;
}
function ondePartieValide(string $mode,array $p):bool {
    if (!ondeEntier($p['xp']??null) || !ondeEntier($p['record']??null)) return false;
    if ($mode==='rapide') {
        if (!ondeChamps($p,'etape xp nuits record spot premier camion sub top groupe lumiere gain cables source debut historique dernier') ||
            !ondeBornes($p,['etape'=>9,'nuits'=>10000000,'record'=>400,'spot'=>3,'sub'=>8,'top'=>4,'groupe'=>2,'lumiere'=>2,'gain'=>100]) ||
            !ondeEntier($p['premier']??null,-1,3) || !ondeEntier($p['camion']??null,-1,2) ||
            !in_array($p['sub'],[2,4,6,8],true) || !in_array($p['top'],[2,4],true) ||
            !is_array($p['cables']??null) || !array_is_list($p['cables']) || count($p['cables'])!==3 ||
            !is_array($p['historique']??null) || !array_is_list($p['historique']) ||
            count($p['historique'])>10 || isset($p['dernier'])) return false;
        foreach ($p['cables'] as $v) if (!is_bool($v)) return false;
        foreach (['source','debut'] as $k) if (!is_string($p[$k]??null) || !preg_match('/^(?:(?:album|playlist|studio)-[a-z0-9_-]{1,80})?$/iD',$p[$k])) return false;
        foreach ($p['historique'] as $h) if (!is_array($h) || !ondeChamps($h,'lieu public ambiance') ||
            !in_array($h['lieu']??null,['Col des Brumes','Lac de Minuit','Friche des Forges','Vallon boréal'],true) ||
            !ondeBornes($h,['public'=>400,'ambiance'=>100])) return false;
        return true;
    }
    if (!ondeChamps($p,'version scores fer nom xp truck garage etat peinture amenagement cab stock amp amplis paires hz branche equipe forme deco actif quotidien bonus record temps coop preparation parc') ||
        ($p['version']??null)!==1 || !ondeListe($p['scores']??null,240,240,100) ||
        !is_string($p['nom']??null) || strlen($p['nom'])>120 || !is_bool($p['branche']??null) ||
        !is_string($p['quotidien']??null) || !preg_match('/^(?:\d{4}-\d\d-\d\d)?$/D',$p['quotidien']) ||
        !ondeBornes($p,['truck'=>3,'cab'=>6,'amp'=>3,'peinture'=>5,'amenagement'=>2,'deco'=>5]) ||
        !ondeEntier($p['paires']??null,1,4) || !ondeEntier($p['hz']??null,60,110) ||
        !ondeListe($p['etat']??null,4,4,100) || !ondeListe($p['forme']??null,6,6,100) ||
        !ondeListe($p['equipe']??null,4,4,5) || count(array_unique($p['equipe']))!==4) return false;
    foreach (['fer','bonus','temps','coop'] as $k) if (!ondeEntier($p[$k]??null)) return false;
    foreach (['garage'=>'truck','stock'=>'cab','amplis'=>'amp'] as $k=>$choix)
        if (!ondeListe($p[$k]??null,1,$k==='stock'?7:4,$k==='stock'?6:3) || !in_array(0,$p[$k],true) || !in_array($p[$choix],$p[$k],true)) return false;
    if (array_key_exists('parc',$p)) {
        $materiel=$p['parc'];
        if (!is_array($materiel) || !ondeChamps($materiel,'top nombre tops groupe groupes lumieres allumes regie regies platine platines mixeur mixeurs') ||
            !in_array($materiel['nombre']??null,[2,4],true)) return false;
        $stocks=['tops','groupes','lumieres','allumes'];
        $regie=array_key_exists('regie',$materiel)||array_key_exists('regies',$materiel);
        if ($regie) $stocks[]='regies';
        $poste=array_intersect(['platine','platines','mixeur','mixeurs'],array_keys($materiel));
        if ($poste) {
            if (!$regie || count($poste)!==4) return false;
            $stocks[]='platines';
            $stocks[]='mixeurs';
        }
        foreach ($stocks as $k) {
            $liste=$materiel[$k]??null;
            if (!ondeListe($liste,0,$k==='tops'?6:4,$k==='tops'?5:3) || count(array_unique($liste))!==count($liste) ||
                ($k!=='allumes' && !in_array(0,$liste,true))) return false;
        }
        if ($poste && (!in_array($materiel['platine'],$materiel['platines'],true) ||
            !in_array($materiel['mixeur'],$materiel['mixeurs'],true))) return false;
        if ($regie && !in_array($materiel['regie']??null,$materiel['regies'],true)) return false;
        if (!in_array($materiel['top']??null,$materiel['tops'],true) ||
            !in_array($materiel['groupe']??null,$materiel['groupes'],true) ||
            array_diff($materiel['allumes'],$materiel['lumieres'])) return false;
    }
    $prep=$p['preparation']??null;
    if ($prep!==null && (!is_array($prep) || !ondeChamps($prep,'cables revision mission') ||
        !ondeBornes($prep,['cables'=>4,'revision'=>2,'mission'=>239]))) return false;
    $a=$p['actif']??null;
    if ($a===null) return array_key_exists('actif',$p);
    if (!is_array($a) || !ondeChamps($a,'id mode date seed attrait rythme ecouteMs appels meteo phase passages essais points choix bonus nettoye total') ||
        !ondeEntier($a['attrait']??0,0,15) || !in_array($a['mode']??null,['carriere','defi','essai'],true) || !in_array($a['phase']??null,['route','live','tri','bilan'],true) ||
        !is_string($a['date']??null) || !preg_match('/^(?:\d{4}-\d\d-\d\d)?$/D',$a['date']) ||
        !ondeBornes($a,['id'=>239,'seed'=>4294967295,'ecouteMs'=>14999,'meteo'=>5,'passages'=>84,'essais'=>100000000,'points'=>8400,'bonus'=>60,'nettoye'=>6,'total'=>84]) ||
        !ondeEntier($a['choix']??null,-1,2) || !is_array($a['rythme']??null) ||
        !ondeChamps($a['rythme'],'bons verts avanceMs') || !ondeBornes($a['rythme'],['bons'=>2,'verts'=>2,'avanceMs'=>1260000]) ||
        !is_array($a['appels']??null) || !array_is_list($a['appels']) || count($a['appels'])!==5) return false;
    foreach ($a['appels'] as $n) if ($n!==null && !ondeEntier($n,0,2)) return false;
    return true;
}

function ondeProgression(array $compte,?array $q):array {
    [$joueur,$prive]=$compte;
    $base=realpath($prive);
    $racine=realpath($_SERVER['DOCUMENT_ROOT']??'');
    if (!$base || !$racine || !is_dir($base) || str_starts_with($base.DIRECTORY_SEPARATOR,$racine.DIRECTORY_SEPARATOR) ||
        preg_match('~(?:^|[/\\\\])(?:htdocs|public_html|wwwroot)(?:[/\\\\]|$)~i',$base)) throw new RuntimeException();
    $d=$base.DIRECTORY_SEPARATOR.'onde-libre-beta';
    if ((!is_dir($d) && !@mkdir($d,0700) && !is_dir($d)) || is_link($d) || realpath($d)!==$d) throw new RuntimeException();
    $prefixe=$d.DIRECTORY_SEPARATOR.hash('sha256',"onde-libre-beta\0".$joueur);
    $fichier=$prefixe.'.json';
    if (is_link($prefixe.'.lock') || is_link($fichier)) throw new RuntimeException();
    $verrou=fopen($prefixe.'.lock','c');
    if (!$verrou || !flock($verrou,LOCK_EX)) throw new RuntimeException();
    $tmp=null;
    try {
        clearstatcache(true,$fichier);
        $nouveau=!file_exists($fichier);
        if ($nouveau) {
            if ($q!==null) return [409,['actualiser'=>true]];
            $etat=['profil'=>bin2hex(random_bytes(16)),'carriere'=>null,'rapide'=>null];
        } else {
            $etat=json_decode(file_get_contents($fichier),true,20,JSON_THROW_ON_ERROR);
            if (!is_string($etat['profil']??null) || !array_key_exists('carriere',$etat) || !array_key_exists('rapide',$etat)) throw new RuntimeException();
        }
        if ($q!==null) {
            if (!hash_equals($etat['profil'],$q['profil'])) return [409,['actualiser'=>true]];
            $mode=$q['mode'];
            $avant=$etat[$mode];
            if ($mode==='carriere' && isset($avant['partie']['parc']) &&
                (!isset($q['partie']['parc']) ||
                 (isset($avant['partie']['parc']['platines']) && !isset($q['partie']['parc']['platines'])) ||
                 (isset($avant['partie']['parc']['regies']) && !isset($q['partie']['parc']['regies']))))
                return [409,['courante'=>$avant]];
            $rev=$avant['revision']??0;
            if ($rev!==$q['base']) return [409,['courante'=>$avant]];
            $etat[$mode]=['revision'=>$rev+1,'date'=>(int)floor(microtime(true)*1000),'partie'=>$q['partie']];
            if ($avant!==null) $etat['precedente'][$mode]=$avant;
        }
        if ($nouveau || $q!==null) {
            $json=json_encode($etat,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
            $tmp=$prefixe.'.'.bin2hex(random_bytes(8)).'.tmp';
            if (file_put_contents($tmp,$json)!==strlen($json) || !rename($tmp,$fichier)) throw new RuntimeException();
            $tmp=null;
        }
        if ($q!==null) return [200,$etat[$q['mode']]];
        unset($etat['precedente']);
        return [200,$etat];
    } finally {
        if ($tmp && is_file($tmp)) @unlink($tmp);
        flock($verrou,LOCK_UN);
        fclose($verrou);
    }
}
ondeProfilEntetes();
$methode=$_SERVER['REQUEST_METHOD']??'';
if (!in_array($methode,['GET','POST'],true) || $_GET || ($_SERVER['HTTP_X_ONDE_LIBRE']??'')!=='progression-v1' ||
    ($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin') ondeProfilReponse(403);
if (isset($_SERVER['HTTP_ORIGIN'])) {
    $host=$_SERVER['HTTP_HOST']??'';
    $schema=preg_match('/^(127\.0\.0\.1|localhost)(:\d+)?$/D',$host)?'http':'https';
    if ($_SERVER['HTTP_ORIGIN']!==$schema.'://'.$host) ondeProfilReponse(403);
}
$q=null;
if ($methode==='POST') {
    if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') ondeProfilReponse(415);
    $corps=file_get_contents('php://input',false,null,0,16385);
    if (!$corps || strlen($corps)>16384) ondeProfilReponse(413);
    $q=json_decode($corps,true,12);
    if (!is_array($q) || !ondeChamps($q,'profil base mode partie') || !is_string($q['profil']??null) ||
        !ondeEntier($q['base']??null) || !in_array($q['mode']??null,['carriere','rapide'],true) ||
        !is_array($q['partie']??null) || !ondePartieValide($q['mode'],$q['partie'])) ondeProfilReponse(422);
}
$termine=false;
register_shutdown_function(static function() use (&$termine):void{
    if (!$termine && !headers_sent()) {ondeProfilEntetes();http_response_code(503);}
});
try {
    $membre=ondeProfilMembre();
    if ($membre===null) [$code,$reponse]=[$q===null?200:401,['profil'=>null]];
    else [$code,$reponse]=ondeProgression($membre,$q);
} catch (Throwable $e) { $code=503; $reponse=[]; }
$termine=true;
ondeProfilReponse($code,$reponse);
