<?php
declare(strict_types=1);
// Réservé au contrôleur de la bêta. Une visite directe ne lance pas le salon.
if (!defined('ONDE_CONTROLE_ACCES') || ONDE_CONTROLE_ACCES !== true) {
    http_response_code(404);
    return false;
}

return (static function (): bool {
    $reference = '0000000000000000000000000000000000000000000000000000000000000000';
    if ($reference === str_repeat('0', 64) || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET' ||
        session_status() !== PHP_SESSION_NONE || !is_string($_COOKIE['deyron_salon'] ?? null) ||
        $_COOKIE['deyron_salon'] === '') return false;

    // Même application, même requête PHP. Aucun envoi de cookie par le réseau.
    // Ne jamais transmettre de paramètres à une opération du salon.
    $entree = dirname(__DIR__) . '/index.php';
    if (!is_file($entree) || !is_readable($entree)) return false;
    $requete = [$_GET, $_POST, $_REQUEST, $_FILES, $_SERVER];
    $niveau = ob_get_level();
    if (!ob_start(static fn(string $sortie): string => '', 16384)) return false;
    try {
        $_GET = $_POST = $_REQUEST = $_FILES = [];
        $_SERVER['QUERY_STRING'] = '';
        $_SERVER['REQUEST_URI'] = '/';
        $_SERVER['PHP_SELF'] = $_SERVER['SCRIPT_NAME'] = '/index.php';
        $_SERVER['SCRIPT_FILENAME'] = $entree;
        unset($_SERVER['PATH_INFO'], $_SERVER['HTTP_RANGE'], $_SERVER['HTTP_IF_NONE_MATCH'],
              $_SERVER['HTTP_IF_MODIFIED_SINCE'], $_SERVER['HTTP_X_REQUESTED_WITH']);

        // Le salon charge sa configuration et applique lui-même ses règles de
        // session, de suspension et de révision. Sa sortie HTML est écartée.
        $identite = (static function (string $fichierSalon): ?string {
            global $private, $ftpCli, $local, $tls, $db, $me, $id, $legacy;
            require $fichierSalon;
            if (!function_exists('identity') || !is_array($db ?? null)) return null;
            $compteActif = identity($db);
            if (!is_string($compteActif) || $compteActif !== ($_SESSION['id'] ?? null)) return null;
            $membre = $db['users'][$compteActif] ?? null;
            if (!is_array($membre) || empty($membre['active']) || empty($membre['admin']) ||
                !isset($membre['rev']) || $membre['rev'] !== ($_SESSION['rev'] ?? null)) return null;
            return $compteActif;
        })($entree);
        return is_string($identite) && session_name() === 'deyron_salon' &&
            hash_equals($_COOKIE['deyron_salon'], session_id()) &&
            hash_equals($reference, hash('sha256', $identite));
    } finally {
        if (session_status() === PHP_SESSION_ACTIVE) session_abort();
        while (ob_get_level() > $niveau) {
            if (!ob_end_clean()) throw new RuntimeException();
        }
        [$_GET, $_POST, $_REQUEST, $_FILES, $_SERVER] = $requete;
    }
})();
