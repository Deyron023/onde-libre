<?php
// Salles éphémères. Aucune lecture de la session ou de la bibliothèque FM Tribe.
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(array $a,int $status=200): never {
    http_response_code($status);
    echo json_encode($a,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    exit;
}
function fail(string $m,int $n=400): never {reply(['erreur'=>$m],$n);}
function nomCourt($s,int $max=24): string {
    if(!is_string($s)||!preg_match('/^[\pL\pM\pN ._\x{2019}\x27\-]{1,'.$max.'}$/u',trim($s)))fail('Choisis un nom court avec des lettres ou des chiffres.');
    return trim($s);
}
function champ(string $k,int $max): int {
    global $q;
    $x=$q[$k]??null;
    if(!is_int($x)||$x<0||$x>$max)fail('Choix invalide.');
    return $x;
}
function manche(array &$s): void {
    $s['round']++;
    $s['depuis']=time();
    foreach($s['joueurs'] as &$p){$p['jeu']=null;$p['cible']=random_int(0,3);}
    unset($p);
}
function bilan(array &$s): void {
    $bons=0;$membres=count($s['joueurs']);
    foreach($s['joueurs'] as &$p){
        if($p['jeu']===$p['cible']){$bons++;$p['points']++;}
    }
    unset($p);
    $s['dernier']=$bons.' / '.$membres;
    $s['public']+=(int)round(30*$bons/$membres)+($bons===$membres?10:0);
    if($s['round']>=12){
        $s['phase']='fin';
        foreach($s['joueurs'] as &$p){
            $p['pret']=false;
            // Un participant peut ne pas avoir lu le bilan avant la réouverture.
            $p['concertTermine']=$s['concert'];
        }
        unset($p);
    }else manche($s);
}
set_exception_handler(function(Throwable $e){fail('Sauvegarde du salon indisponible.',503);});
if(($_SERVER['REQUEST_METHOD']??'')!=='POST')fail('POST requis.',405);
if(strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json')fail('Format JSON requis.',415);
if(isset($_SERVER['HTTP_SEC_FETCH_SITE'])&&!in_array($_SERVER['HTTP_SEC_FETCH_SITE'],['same-origin','none'],true))fail('Origine refusée.',403);
$body=file_get_contents('php://input',false,null,0,2049);
if(!$body||strlen($body)>2048)fail('Message trop long.');
$q=json_decode($body,true,8);
if(!is_array($q))fail('Message invalide.');
$op=$q['op']??'';
if(!in_array($op,['creer','entrer','lire','preparer','spot','lancer','jouer','passer','quitter','reouvrir'],true))fail('Commande inconnue.');
$base=realpath(sys_get_temp_dir());
$racine=realpath($_SERVER['DOCUMENT_ROOT']??__DIR__);
if(!$base||!$racine||str_starts_with($base.DIRECTORY_SEPARATOR,$racine.DIRECTORY_SEPARATOR))fail('Dossier temporaire privé indisponible.',503);
$dir=$base.DIRECTORY_SEPARATOR.'onde-libre-'.substr(hash('sha256',__DIR__),0,16);
if(!is_dir($dir)&&!@mkdir($dir,0700)&&!is_dir($dir))fail('Dossier temporaire indisponible.',503);
if(is_link($dir))fail('Dossier indisponible.',503);
$dir.=DIRECTORY_SEPARATOR;
$creation=$op==='creer';
if($creation||random_int(0,99)===0){
    $total=0;
    foreach(glob($dir.'*.room')?:[] as $name){
        if(filemtime($name)<time()-7200){
            $old=@fopen($name,'r+');
            if($old&&flock($old,LOCK_EX|LOCK_NB)&&fstat($old)['mtime']<time()-7200)@unlink($name);
            if($old)fclose($old);
        }else $total++;
    }
    if($creation&&$total>=200)fail('Trop de soirées actives. Réessaie plus tard.',429);
}
$code=$creation?bin2hex(random_bytes(6)):($q['code']??'');
if(!is_string($code)||!preg_match('/^[a-f0-9]{12}$/D',$code))fail('Le code comporte 12 caractères.');
if($creation||$op==='entrer')$pseudo=nomCourt($q['pseudo']??'',18);
if($creation){$nom=nomCourt($q['nom']??'');$spot=champ('spot',47);}
$fichier=$dir.hash('sha256',$code).'.room';
$fd=@fopen($fichier,$creation?'x+':'r+');
if(!$fd)fail('Soirée introuvable ou expirée.',404);
if(!flock($fd,LOCK_EX))fail('Soirée occupée.',503);
$now=time();
$s=$creation?['nom'=>$nom,'spot'=>$spot,'phase'=>'studio','joueurs'=>[],'host'=>'','round'=>0,'public'=>0,'dernier'=>'','concert'=>0]
    :json_decode(stream_get_contents($fd),true,20);
if(!is_array($s)||(!$creation&&($s['maj']??0)<$now-7200))fail('Cette soirée a expiré.',404);
$cle=null;
// Les places expirées ne bloquent pas une nouvelle entrée dans une salle pleine.
if($op==='entrer'){
    foreach($s['joueurs'] as $pid=>$p)if($p['vu']<$now-180)unset($s['joueurs'][$pid]);
    if(count($s['joueurs'])<2&&$s['phase']==='live')$s['phase']='studio';
}
if($creation||$op==='entrer'){
    if($s['phase']!=='studio')fail('Live en cours. Rejoins le collectif au prochain départ.',409);
    if(count($s['joueurs'])>=4)fail('Le groupe est complet.',409);
    $id='j'.bin2hex(random_bytes(5));$cle=bin2hex(random_bytes(24));
    $role=array_values(array_diff(range(0,3),array_column($s['joueurs'],'role')))[0];
    $s['joueurs'][$id]=['pseudo'=>$pseudo,'preuve'=>hash('sha256',$cle),'role'=>$role,'module'=>$role,'pret'=>false,'points'=>0,'vu'=>$now,'jeu'=>null,'cible'=>0];
    if($creation)$s['host']=$id;
}else{
    $id=$q['id']??'';$preuve=$q['cle']??'';
    if(!is_string($id)||!is_string($preuve)||!isset($s['joueurs'][$id])||!hash_equals($s['joueurs'][$id]['preuve'],hash('sha256',$preuve)))fail('Invitation ou session expirée.',403);
}
foreach($s['joueurs'] as $pid=>$p)if($pid!==$id&&$p['vu']<$now-180)unset($s['joueurs'][$pid]);
if(!isset($s['joueurs'][$s['host']]))$s['host']=array_key_first($s['joueurs']);
$host=($id===$s['host']);
if(in_array($op,['spot','lancer','passer','reouvrir'],true)&&!$host)fail('Seule la régie peut lancer cette action.',403);
if($op==='quitter'){
    unset($s['joueurs'][$id]);
    if($host)$s['host']=array_key_first($s['joueurs']);
}else $s['joueurs'][$id]['vu']=$now;
if(count($s['joueurs'])<2&&$s['phase']==='live')$s['phase']='studio';
if($op==='spot'||$op==='preparer'){
    if($s['phase']!=='studio')fail('Préparatifs terminés.',409);
    if($op==='spot'){
        $s['spot']=champ('spot',47);
        foreach($s['joueurs'] as &$p)$p['pret']=false;
        unset($p);
    }else{
        $s['joueurs'][$id]['module']=champ('module',3);
        $s['joueurs'][$id]['pret']=($q['pret']??false)===true;
    }
}
if($op==='lancer'){
    if($s['phase']!=='studio'||count($s['joueurs'])<2||in_array(false,array_column($s['joueurs'],'pret'),true))fail('Il faut au moins deux personnes, toutes prêtes.',409);
    $s['phase']='live';$s['round']=0;$s['concert']++;$s['dernier']='';
    $s['public']=count(array_unique(array_column($s['joueurs'],'module')))*20;
    foreach($s['joueurs'] as &$p)$p['points']=0;
    unset($p);manche($s);
}
if($op==='jouer'||$op==='passer'){
    if($s['phase']!=='live'||champ('round',12)!==$s['round']||champ('concert',1000000)!==$s['concert'])fail('La manche a changé.',409);
    if($op==='jouer'){
        if($s['joueurs'][$id]['jeu']!==null)fail('Action déjà jouée.',409);
        $s['joueurs'][$id]['jeu']=champ('pad',3);
    }elseif($now-$s['depuis']<25)fail('Laisse les autres jouer pendant 25 secondes.',409);
}
if($s['phase']==='live'&&($op==='passer'||!in_array(null,array_column($s['joueurs'],'jeu'),true)))bilan($s);
if($op==='reouvrir'&&$s['phase']==='fin')$s['phase']='studio';
if(!$s['joueurs']){fclose($fd);@unlink($fichier);reply(['ferme'=>true]);}
$s['maj']=$now;
$texte=json_encode($s,JSON_THROW_ON_ERROR);
rewind($fd);
if(fwrite($fd,$texte)!==strlen($texte)||!ftruncate($fd,strlen($texte))||!fflush($fd))fail('Écriture de la soirée impossible.',503);
flock($fd,LOCK_UN);fclose($fd);
foreach($s['joueurs'] as $pid=>&$p){
    unset($p['preuve'],$p['vu']);
    if($pid!==$id)unset($p['cible'],$p['concertTermine']);
    $p['joue']=$p['jeu']!==null;unset($p['jeu']);
}
unset($p);
reply(['code'=>$code,'id'=>$id,'cle'=>$cle,'salle'=>$s]);
