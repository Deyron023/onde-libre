# Onde Libre

**Monte ton sound system, prends la route et mixe en live.** Onde Libre est un jeu de gestion, de rythme et de mix avec 240 concerts et 48 spots.

[Jouer à la bêta](https://sound.fmtribe.fr/onde-libre-beta/) · [Voir la vitrine](https://deyron023.github.io/onde-libre/) · [Jouer en local](#lancer-en-local-sur-windows)

![Turbosound TMS-4 : une tête du catalogue d’enceintes](docs/assets/materiel-tms4.svg)

- **Carrière** : choisis ton matériel, ton camion et ton équipe avant la prochaine soirée.
- **Atelier** : assemble tes subs et tes têtes, puis adapte l’amplification et l’éclairage.
- **Platines et Remix** : mixe tes fichiers audio ou MIDI, pose des boucles et joue avec les effets.

## Lancer en local sur Windows

1. Installer Node.js si nécessaire.
2. Double-cliquer sur **Lancer Onde Libre.cmd**. Laisser la fenêtre ouverte.
3. Ouvrir [le jeu](http://127.0.0.1:8788/) ou [l’explorateur des sonos](http://127.0.0.1:8788/explorateur-des-sonos.html). Actualiser après chaque modification.

Pour jouer en local : Carrière, jeu rapide, sons locaux, Remix et Platines. La
progression est conservée dans ce navigateur, séparément de la bêta en ligne.
Le lanceur local ne se connecte pas aux comptes FM Tribe et ne synchronise
ni sauvegardes ni coop. La coop PHP et les intégrations hébergées restent dans
le code modifiable ; aucune configuration privée ni donnée réelle n’est fournie.

**Où modifier ?** Catalogue et déblocages : `carriere.js` ; scène : `scene.js` ;
écrans de la carrière : `tournee.js` ; styles : `web.css` et les feuilles dédiées.
Le code PHP n’est pas exécuté par le petit serveur local.

Tests : `node --test tests/*.test.cjs tests/coop-locale.cjs`. PHP 8.1+
est requis pour les tests qui vérifient le serveur hébergé. On peut le
désigner avec la variable d’environnement PHP. Pour vérifier seulement
le lanceur local : `node --test tests/serveur-local.test.cjs`.

Ne pas déposer ce dossier sur LWS en bloc. Le site en ligne n’est pas modifié
par la version locale ni par les changements Git.

--- Guide de la bêta hébergée ---

# Onde Libre · Bêta Remix

Cette édition web est destinée exclusivement à `/onde-libre-beta/`. Elle conserve les sauvegardes locales de la bêta, les 240 concerts, les neuf missions du jeu rapide et la coopération à deux, trois ou quatre joueurs. Le code est sous licence MIT.

La pièce dorée dans le bandeau indique le solde de la carrière. Il est mis à jour après chaque achat et au bilan de chaque soirée. En jeu rapide, ce même solde apparaît sous **Carrière**.

## Sauvegarder et reprendre

Connecte-toi à FM Tribe puis ouvre la bêta. La carte et le Carnet indiquent quand le serveur a confirmé ta dernière progression. Pour jouer sur un autre appareil, connecte-toi au même compte et ouvre la bêta. Si elle est déjà ouverte, recharge-la une fois les envois terminés. La carrière et la partie rapide ont chacune leur sauvegarde. Sur ce navigateur, le bouton **Reprendre ma partie locale** permet de rattacher une ancienne partie à un compte encore vide. Confirme seulement si cette partie t’appartient.

**Tournée → Sauvegarder** lance une synchronisation et crée une copie manuelle dans ce navigateur. **Mes sauvegardes** ouvre le Carnet. La date indique la dernière écriture vérifiée. Le jeu y conserve une copie manuelle et jusqu’à quatre anciennes versions automatiques. Avant de restaurer un fichier ou une copie, vérifie le nombre de concerts, l’expérience et la soirée à reprendre dans la demande de confirmation.

Une sauvegarde automatique accompagne les changements de matériel, le câblage, les révisions, la sélection de mission, les réponses, les étapes de la soirée et le bilan. Pendant la lecture, le jeu enregistre aussi la progression environ toutes les cinq secondes, à la pause et lorsque la page passe en arrière-plan. **Reprendre** retrouve le temps restant, les bonus et le tri. Il faut relancer la musique et resélectionner les fichiers locaux après fermeture. **Essai · 30 s** sert à s’entraîner. Pour valider une mission il faut choisir **Préparer la soirée** puis finir le concert et le tri.

**Jeu rapide → Réglages et sauvegarde** gère une partie distincte avec ses propres copies. Le jeu rapide enregistre les missions, les réglages et les résultats des nuits terminées. Une nuit rapide interrompue reprend à la préparation.

Les anciennes clés restent lisibles. Si une copie principale est absente ou illisible, le jeu recherche une copie valide et signale la récupération. Si seule la soirée ou la préparation d’une ancienne carrière est endommagée, le Carnet propose de récupérer les concerts et l’équipement encore valides. Si un autre onglet a écrit entre-temps, exporte le jeu de cet onglet avant de le recharger. En cas d’erreur de stockage, télécharge une copie avant de quitter.

La partie active est synchronisée. Les copies manuelles et l’historique restent locaux. Les nouvelles actions sont regroupées pendant cinq secondes au plus en fonctionnement normal. Quand une connexion déjà établie tombe, la progression est conservée sur l’appareil et envoyée au retour du réseau. Si FM Tribe est indisponible au démarrage, seule la partie invitée est accessible avant la reconnexion. Si deux versions divergent, compare les résultats, puis choisis celle à garder. Un compte ne peut pas écraser automatiquement une version plus récente.

L’historique local partage le stockage du navigateur. Pour te prémunir contre son effacement, utilise **Exporter la carrière** et conserve le fichier JSON hors du navigateur. Sur l’autre appareil, ouvre **Carnet → Restaurer une carrière**. Le jeu rapide a un fichier séparé.

## Voir son matériel

Dans **Atelier**, le hangar présente par défaut le mur de son, le décor et les éclairages. Le DJ, sa table et la tente restent sur scène. **Équipe** conserve ses six décors. Choisis deux ou quatre tops indépendamment des paires de subs. Le premier achat d’un modèle donne accès aux deux quantités. Les appareils d’éclairage se combinent et peuvent être éteints. Les barres RVB, les lyres et les lasers attirent respectivement jusqu’à 3 %, 5 % et 7 % de la jauge, sans dépasser la capacité du lieu.

En carrière, la première réussite rapporte cinq pièces supplémentaires par rapport à la version précédente. Rejouer une soirée rapporte huit pièces. Les tops et éclairages sont accessibles dès que le solde le permet. L’abri de toile et le groupe de 2 kW sont fournis au départ. Les trois améliorations de **Groupes** et **Régie** deviennent achetables après 4, 16 et 48 concerts distincts réussis, comme les véhicules. Chaque achat est indépendant. Une fois le modèle acheté, tu peux le rééquiper librement. Les régies améliorées économisent 30, 60 ou 90 W et réduisent la fatigue de chaque trajet de 1, 2 ou 3 points. Les anciennes sauvegardes conservent les tentes associées à leurs amplis. L’ampli alimente le mur, le groupe fournit aussi le courant de la régie et des lumières. Les quatre groupes du jeu vont de 2 à 15 kW. Vérifie le poids et le volume dans **Garage**. La reprise d’une ancienne carrière conserve le nombre de têtes et inclut un groupe adapté au matériel équipé.

Dans **Atelier → Platines** et **Atelier → Mixage**, choisis séparément ta paire de platines et ta table de mixage. **Voir** affiche le modèle sur l’établi, même avant le déblocage. Le bouton du prix achète et équipe le matériel. Un modèle acheté reste disponible et tu peux l’équiper à nouveau gratuitement.

| Concerts réussis | Paire de platines | Prix en pièces | Marge supplémentaire de chaque côté du temps | Table de mixage | Prix en pièces | Bonus d’ambiance maximal |
| --- | --- | --- | --- | --- | --- | --- |
| Départ | Vinyle 33 | Offerte | 0 ms | Duo 2 voies | Offerte | 0 |
| 4 | Quartz 45 | 40 | 30 ms | Dub 3 voies | 30 | +2 |
| 16 | Pulse numérique | 100 | 60 ms | Spectrum 4 voies | 85 | +4 |
| 48 | Orbit hybride | 195 | 90 ms | Matrix 6 voies | 175 | +6 |

Les platines élargissent la zone verte de Rythme. En carrière, la table accorde une part du bonus par bonne réponse dans la limite de 100 % d’ambiance. Le modèle le plus complet de chaque catégorie ajoute au total 10 kg et 50 W au kit initial. Les anciennes carrières reçoivent le poste de départ sans dépense.

**Platines et Remix** partagent le matériel équipé dans l’Atelier. L’aperçu « Voir » ne change rien au son. Clique sur un disque pour lancer ou suspendre sa lecture. Dans Remix, ouvre **Sources, CUE et boucles des platines A / B** pour charger deux titres, régler le tempo et les égaliseurs ou caler une boucle. Une radio ou un CD en cours de lecture passe sur A quand tu cliques sur **Ouvrir Remix**. Tu peux passer de Platines à Remix pendant le mix. Quitter ces deux écrans suspend la lecture.

| Paire | Repères CUE par platine | Table | Volumes réglables |
|---|---:|---|---|
| Vinyle 33 | 1 | Duo | A et B |
| Quartz 45 | 2 | Dub | A, B et kick |
| Pulse numérique | 4 | Spectrum | A, B, kick et clap |
| Orbit hybride | 8 | Matrix | A, B, kick, clap, synthé et MIDI ensemble, samples audio |

Choisis un numéro, puis **Poser** et **↶ CUE** pour mémoriser et retrouver un passage. Les repères restent en mémoire pendant la session jusqu’au remplacement du morceau. Les modèles se combinent librement. Tous les pads, effets et boucles fonctionnent dès le départ. Sur une table plus petite, les sons sans curseur dédié conservent leur niveau normal.

Les vues **Ensemble**, **Public**, **Mur**, **DJ**, **Régie** et **Véhicule** changent le cadrage sans interrompre le son ni le décompte. La table du DJ occupe le centre de la scène. **DJ** montre en gros plan la paire et la console équipées, avec les gestes du DJ et les niveaux du son. **Régie** montre le filtre, l’ampli et les branchements sous la tente à droite. En tournée, la tente de régie se choisit indépendamment de l’ampli et de la table de mixage. En jeu rapide, la tente évolue au fil des missions.

## Piloter la lumière et le looper

En concert et en répétition, les graves font pulser la lumière, les médiums éclairent le plateau et les aigus ouvrent les faisceaux. Essaie **Montée**, **Drop** puis **Break**. Le fondu entre deux platines déplace les faisceaux. **Reverse** inverse leur balayage. En jeu rapide, les modes Éteint, Ambre et Lasers suivent les déblocages habituels. La réduction des animations garde un éclairage fixe.

Dans **Looper → Samples**, fais un clic droit sur **Kick**, **Clap**, **Acid**, **MIDI** ou un sample importé. Le signe **∞** indique que ce son tourne en boucle. Un deuxième clic droit sur le même pad l’arrête et laisse les autres sons jouer. Tu peux aussi faire un appui long ou utiliser **Maj + Entrée** sur un pad. Ces boucles fonctionnent sans lancer de titre.

Ajoute un son avec **+ Audio**, ou fais un clic droit sur une ligne de **Ma musique**. Un sample audio se répète en entier, indépendamment du sélecteur de temps. Les fichiers restent sur ton appareil. **Voir plus** affiche les banques suivantes par groupes de 40 sons. Le kick et le clap de synthèse se répètent sur chaque temps, Acid sur deux temps et le pad MIDI reprend la phrase liée, dans la limite de huit temps et 128 notes. **Son direct** et **Tout arrêter** coupent les boucles de samples.

Pour boucler le mix, lance un son dans **Platines** ou **Remix**. Dans la barre du looper ou sous **Boucle du mix**, clique sur **Activer** pour répéter un extrait du mix en continu. La durée initiale est de deux temps. Tu peux choisir un, deux, quatre ou huit temps avant l’activation. **Annuler** interrompt la préparation et **Arrêter** rend le direct à la position actuelle du titre.

Un clic gauche sur le pad **Loop** joue deux passages. Un clic droit sur le pad ou la barre du looper, un appui long sur le pad ou **Maj + V** active ou arrête l’auto-loop. Si une boucle courte joue déjà, le jeu la conserve à sa position actuelle. Le témoin **∞ Auto-loop** reste allumé pendant les répétitions. **Son direct**, l’arrêt de la lecture ou un changement de piste libèrent aussi la boucle.

Pour boucler une seule platine, choisis une durée dans **Boucle A** ou **Boucle B**. Un clic droit sur ce sélecteur active la dernière durée utilisée sur cette platine ou deux temps par défaut. Un second clic droit rétablit **Sans boucle**.

## Voir la foule

En tournée, choisis **Public** pour voir toute la piste et le nombre de personnes présentes. La foule se forme au fil du set selon l’ambiance et la capacité du lieu. Chaque personne comptée a sa silhouette. En fin de soirée, le bilan reprend la piste avec l’effectif final, y compris en écoute libre. Le jeu rapide montre aussi la foule au bilan.

## Faire danser le public

Dans **Platines**, charge un son sur A ou B. Appuie sur **Montée** (G) et laisse passer quatre temps pour voir les bras se lever. Lance **Drop** (H) pour faire sauter la piste. **Kick** (Q) marque un impact et **Break** (B) prépare le retour des graves. Sur **Remix**, essaie aussi **Cut piste** puis **Rouvrir la piste**. Ces deux écrans proposent une répétition de 80 danseurs qui laisse la carrière intacte.

Le DJ suit le tempo et les attaques de basses. Il alterne entre les deux disques et la console. À la reprise du kick après une coupure ou un break, il lève les deux bras puis revient au mix. Ces gestes fonctionnent aussi en écoute libre. Le moteur audio donne le départ des effets au moment où il les joue. Sans intervention, les attaques de basses marquent les appuis. Quand les basses se retirent et que les médiums ou aigus continuent, le public lève les bras puis saute au retour du kick. Une basse très marquée peut déclencher le saut comme une grosse caisse. Les réactions visuelles ne changent ni la note ni le nombre de personnes. Le réglage système de réduction des animations désactive ces mouvements.

## Jouer

Les 240 concerts de la tournée totalisent 51 h 52 de musique avant les gains de temps. Après le trajet, choisis **Musique** pour lancer une radio, un CD, un son du Studio ou un fichier dans Récents. Tu peux aussi démarrer directement avec la sélection actuelle.

- **Écoute libre** laisse le public arriver au fil du set.
- **Rythme** propose les exercices de la tournée. Réponds avec les touches 1 à 4 ou clique sur les pads. Toutes les trois bonnes réponses, le décompte perd **10 secondes**, ou **30 secondes** si les trois sont dans la zone verte. Le gain s’applique immédiatement, dans la limite du temps restant. La vitesse de la musique ne change pas.

Change de mode pendant la lecture aussi souvent que tu veux. Une seule réponse compte par appel de trois secondes. Chaque séquence de quinze secondes commence avec 40 points d’ambiance et peut atteindre 100 points. Les réussites améliorent l’ambiance et attirent du public. Les erreurs et les appels ignorés laissent le morceau et le décompte continuer jusqu’au ramassage. Seules les bonnes réponses en **Rythme** alimentent la série. Elle reste acquise entre deux séquences, pendant une pause et lorsque tu passes en écoute libre. Le ramassage et le bilan indiquent le temps réellement gagné. Une pause ou une interruption de la lecture conserve le temps écoulé. Une sauvegarde de l’ancien mode accéléré conserve l’avance déjà acquise.

Pour les titres du Cloud, la bêta utilise le compteur du salon connecté. Il valide une écoute après 20 secondes de lecture effective, une fois par lecture, même si le morceau boucle. Les pauses, les sauts dans le morceau, le mode muet, la piste coupée et le volume à zéro sont exclus du comptage. Les CD fournissent l’identifiant du titre. Les radios partagées le fournissent dans le lien du flux de la playlist. La confirmation apparaît dans le jeu quand le Cloud renvoie le nouveau total, même si la page de la radio ne l’affiche pas. Le Studio et les fichiers locaux restent hors du compteur. Un échec du service de statistiques ne bloque pas la musique.

Ouvre **FM Tribe**, connecte-toi au salon puis reviens au jeu. Les playlists apparaissent dans **Radios** et les albums dans **CD**. Leur lecteur permet de changer de piste. Dans le panneau de programmation les morceaux s’enchaînent. **Ouvrir Remix** conserve le titre actif en boucle et le place sur la table de mix. Les commandes de traitement agissent sur le flux entendu. **Cut piste** coupe le signal direct et **Son direct** remet le mix à plat. Aucune radio supplémentaire ne tourne en bas de l’écran.

Le studio fonctionne sans compte. Les fichiers audio et MIDI choisis dans Remix restent dans le navigateur pour la session. Les douze premiers fichiers audio de chaque import sont directement accessibles dans **Récents**. Les autres s’y ajoutent à la première lecture dans Remix. Le catalogue du salon et les adresses des pistes restent en mémoire. Les platines A/B et la coopération sont disponibles dans la barre du haut. La musique de chaque participant reste locale. Il n’y a pas de synchronisation des horloges audio entre appareils.

## Compte propriétaire

La vérification de la session membre et de l’identité du propriétaire appartient à l’hébergement. `acces.php` exige un retour booléen strict de `autorisation.php` avant de fournir le module et l’interface vérifie de nouveau le droit avant chaque commande. En l’absence de cet adaptateur privé, l’accès est fermé. Le fichier d’exemple ne donne aucun droit. La version publique du code ne contient aucun identifiant de compte ni secret. Pour construire une édition configurée, fournir l’adaptateur dans `prive/autorisation.php`.

L’adaptateur FM Tribe inclut le fichier PHP du salon parent dans une requête GET sans paramètres. Le salon ouvre sa session habituelle et sa fonction `identity` valide le membre. La bêta contrôle ensuite l’identifiant interne, la révision, le statut actif et le rôle administrateur. Elle écarte le contenu du salon et ne transmet ni identifiant ni cookie au jeu. L’exemple fourni suppose que le salon se trouve directement au-dessus du jeu et expose ce contrat PHP. Pour un autre hébergement, adapter la vérification à son propre système de connexion. L’empreinte à configurer en privé est le SHA-256 de l’identifiant de connexion canonique. Elle ne remplace jamais l’authentification.

Dans la bêta, ouvre **Admin** (F8), puis **Réinitialiser la carrière** ou **Réinitialiser la partie rapide** selon le mode ouvert. Vérifie le résumé et choisis **Garder ma partie** pour annuler ou **Confirmer la remise à zéro** pour recommencer. Seule la progression du mode choisi est remplacée sur le compte de jeu et synchronisée entre les appareils. Le compte FM Tribe et sa musique restent intacts.

Pour revenir en arrière sur le même navigateur, ouvre **Carnet → Copies de secours** en carrière ou **Réglages** en jeu rapide. Restaure **Avant remise à zéro**. Cette copie locale est indépendante des copies automatiques et de la sauvegarde manuelle. Une nouvelle réinitialisation de ce mode peut la remplacer.

Le propriétaire peut accélérer sa propre progression dans le navigateur, avec huit annulations par mode pendant la session. Cela ne confère aucun droit sur les autres joueurs, leurs comptes ou les salles. Les sauvegardes solo restent exportables et modifiables. Les sauvegardes des membres sont séparées par compte. Une partie invitée est commune à un profil de navigateur. Sur un appareil partagé, utilise un profil de navigateur personnel pour protéger également les copies locales. Les commandes Admin ne constituent pas une protection contre la modification manuelle d’une sauvegarde.

## Développement

Utiliser Node.js récent, PHP 8.1 ou supérieur et PowerShell. Si PHP n’est pas dans le chemin de recherche, définir la variable `PHP` avec le chemin de l’exécutable. Exécuter `node --test tests/*.test.cjs tests/coop-locale.cjs` pour les contrôles du jeu, du mix, du serveur et des accès. La commande `node tests/studio-local.cjs` lance un salon fictif sur 127.0.0.1 uniquement, avec deux identités simulées.

### Stockage des comptes

`progression.php` exige une requête du jeu sur la même origine et utilise la session validée par la fonction `identity` du salon. Il requiert une racine privée `$private` accessible en écriture hors de la racine publique. Il crée uniquement le sous-dossier `onde-libre-beta` pour la progression. Le profil de jeu est aléatoire et ne donne aucun droit d’accès. Le serveur compare les révisions sous verrou et conserve aussi la version précédente de chaque mode. Les parties n’incluent ni audio, ni MIDI, ni cookies, ni jetons. Les identifiants des morceaux du studio ou du catalogue peuvent être enregistrés dans la partie rapide. Pour un autre hébergement, adapte la fonction `ondeProfilMembre` et l’origine du salon dans `cloud.js`.

Le script `paquet.ps1` assemble les sources et le site séparément. Le paquet déployable ne cible que la bêta et contient le lien vers les sources dans le carnet. Le serveur requiert HTTPS, PHP et un répertoire temporaire accessible en écriture pour les salles. Aucun média n’est inclus.
