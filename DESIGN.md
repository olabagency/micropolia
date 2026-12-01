# Micropolia — Décisions de conception

Document vivant : il garde les décisions et leurs raisons. Le périmètre et l'ordre des phases sont dans [roadmap.md](roadmap.md). **Statut :** « en place » = codé ; « prévu » = décidé, à construire dans la phase indiquée.

## Positionnement

**Ordre des phases (30 novembre 2026) :** « Fortune & entreprises » devient P2 et « Mort & héritage » P3.

**Le but du jeu est de devenir riche et influent** (précisé le 30 novembre 2026). Le site et les écrans mettent en avant l'argent, les affaires, la réputation et le pouvoir. La mort et la Mémoire héritée restent prévues, mais ne servent pas d'argument de présentation.

## 1. Temps et vie (horloge et âge codés, le reste prévu en P1 et P3)

**Personnage (codé en P1, en production) :**

- Création par la fonction `create_character` uniquement. Elle verrouille le compte, limite à 3 personnages actifs (`character.max_per_account`) et vérifie nom et apparence.
- Nom : prénom et nom de 2 à 24 lettres latines, avec espaces, traits d'union ou apostrophes. Le couple est unique, sans tenir compte des majuscules, accents et séparateurs. Quelques mots d'équipe sont réservés (`private.reserved_name_terms`). **Il n'y a pas encore de filtre des insultes** : à ajouter avec la modération de P1, avant que les noms soient visibles par d'autres.
- Nom et apparence ne sont pas modifiables pour l'instant. L'éditeur de profil de P1 permettra de changer l'apparence.
- **Sexe au choix à l'identité : Homme ou Femme** (demandé le 30 novembre 2026). Il fixe la silhouette et les titres (« Nouveau venu », « Nouvelle venue »). Il est enregistré dans `avatar.body`.
- **Avatar en pied**, en SVG original par couches : morphologie, peau, sous-vêtements (boxer pour un homme, ensemble pour une femme), forme du visage, particularités, nez, bouche, yeux et leur couleur, sourcils, coiffure et couleur, barbe (proposée aux hommes), lunettes, bijoux et fond. Les adultes en sous-vêtements sont la base neutre, sans mise en scène suggestive.
- Style demandé : personnage illustré à contours et ombres franches, d'après une image de référence fournie par le porteur du projet. Elle n'a pas été décalquée ni ajoutée au dépôt. Il remplace le portrait simple de la page 3 de la maquette.
- La liste des choix est dans `avatar.ts` et dans `private.avatar_options` ; un test vérifie qu'elles concordent. Dessins : `src/features/character/art/`.
- **Pas encore de vêtements.** Prévu : une garde-robe en couches (haut, bas, chaussures, accessoires tenus), alimentée par le centre commercial, avec des poses éventuelles. Pour une qualité d'illustration supérieure, il faudra des calques fournis par un illustrateur, avec les droits d'usage.
- **La date du prochain anniversaire n'est pas affichée** (demandé le 30 novembre 2026), contrairement à la page 2 de la maquette, y compris dans les futures échéances.
- Âge calculé par le serveur à partir de `world_clock_periods`. L'horloge a démarré à l'application de la migration, le 30 novembre 2026.
- Suppression d'un compte : le personnage est retiré et renommé « Ancien Micropolitain », sans lien ni apparence.
- La création n'enregistre qu'une ligne d'audit. `world_events` viendra avec les premiers faits de jeu.
- L'interface ne propose pour l'instant qu'un personnage.

- **3 jours réels = 1 an.** Un personnage commence à 18 ans. Ces valeurs sont déjà dans `game_config`.
- **L'année de la cité reste fixée à 2150** (demandé le 30 novembre 2026). La date affichée suit le jour et l'heure réels (« lun. 30 novembre 2150 · 18:30 »). Seuls les personnages vieillissent : `game_year()` est un compteur interne qui sert à calculer leur âge, jamais affiché. Les échéances sont relatives (« dans 2 h »). Paies, loyers et mensualités suivent des durées réelles, avec des montants à équilibrer.
- L'horloge est découpée en périodes : changer de rythme ne vieillit jamais un personnage rétroactivement.
- Mort naturelle : tirage à chaque anniversaire à partir de 65 ans (141 jours réels). Le risque est de 2 %, puis multiplié par 1,12 chaque année. L'âge médian de mort naturelle est de 79 ans (environ 6 mois réels), avec un maximum de 100 ans (246 jours).
- Besoins : énergie, satiété, hygiène et moral, plus la santé de la maquette (ajoutée à la roadmap). Ils sont calculés à la demande ; le tick ne traite que les échéances.
- Le personnage vieillit pendant l'absence du joueur, mais l'absence seule ne cause ni coma ni mort par négligence.
- P1 : les PNJ suivent des règles simples, sans IA. P3 : un nouveau personnage reçoit un petit héritage d'un PNJ, et des PNJ d'âges variés meurent régulièrement.

### Besoins vitaux (codés en P1, en production)

| Besoin | Départ | Baisse par heure réelle |
|---|---|---|
| Énergie | 80 | 3 |
| Satiété | 70 | 4 |
| Hygiène | 85 | 2 |
| Moral | 70 | 1 |
| Santé | 100 | 0 pour l'instant |

| Action | Effet | Délai | Condition |
|---|---|---|---|
| Faire une sieste | énergie +35 | 1 h | |
| Se doucher | hygiène +50 | 2 h | |
| Se promener | moral +15, énergie −10 | 1 h | énergie ≥ 20 |

- **Chiffres de départ, à équilibrer.** Ils vivent dans `need_types`, `need_actions` et `need_action_effects`.
- Les valeurs sont calculées à la lecture ; aucun tick n'est nécessaire pour les besoins. Sous 30, l'accueil avertit le joueur. Ni coma ni mort avant P3.
- `perform_action` vérifie le propriétaire, le délai, la condition et refuse une action inutile. Les actions courantes ne sont pas journalisées.
- Manger passe par le centre commercial : le repas gratuit est retiré. Le logement donnera plus tard des lieux à ces actions.

### Argent, métiers et centre commercial (codés en P1, en production)

- Montants en centimes entiers, comptabilité en partie double. Un compte d'émission crée la monnaie (départ, salaires), un compte de retrait la détruit (achats). Chaque transaction vaut zéro, ce qu'un déclencheur vérifie. Aucun transfert entre joueurs pour l'instant.
- Un nouveau personnage reçoit **50 €** (`economy.starting_money_cents`). Les personnages existants les reçoivent à la migration.
- **Règle demandée le 30 novembre 2026 :** chaque métier rapporte en vendant un service aux **autres citoyens**, jamais en travaillant seul, et verse un **salaire automatique chaque jour à minuit**.
- **Salaire :** à minuit, heure de Paris, pour tout personnage qui a un métier, connecté ou non. Le jour de l'embauche, le premier versement a lieu au minuit suivant. `private.pay_daily_salaries()` ne paie jamais deux fois et rattrape au plus 7 jours après une panne. En ligne, `pg_cron` l'appelle chaque heure ; la tâche est programmée, **son premier versement reste à vérifier**.
- **Services :** le vendeur propose son service pendant 8 h. Un client envoie une **demande**, valable 24 h, que le vendeur accepte ou refuse ; il peut le faire après la fin de son offre. L'argent ne change de main qu'à l'acceptation. Le client peut annuler. Une seule demande en attente par type de service. Aucune vente entre personnages d'un même compte.
- **Signal :** « Travail » clignote lentement et affiche le nombre de demandes en attente. Sans animation (réglage du système), un contour et le nombre restent visibles. La liste est relue toutes les 15 s.
- **Prix fixes** pour l'instant ; les vendeurs pourraient plus tard choisir le leur.
- **Un métier à la fois, un changement par 24 h.** Changer ferme le service en cours.
- **Pas de client PNJ** (confirmé le 30 novembre 2026) : sans autre joueur, seul le salaire rapporte.

| Métier | Salaire par jour | Service | Prix | Effet pour le client | Coût par vente | Énergie minimale | Délai du client |
|---|---|---|---|---|---|---|---|
| Coursier du Dôme | 22 € | Repas chaud livré | 8 € | satiété +60, moral +10 | énergie −12, hygiène −5 | 30 | 2 h |
| Vendeur au comptoir | 20 € | Pause gourmande | 5 € | satiété +30, énergie +10 | énergie −6 | 15 | 1 h |
| Jardinier des Serres | 18 € | Panier des Serres | 6 € | satiété +35, moral +15 | énergie −8, hygiène −8 | 20 | 2 h |

| Objet | Prix | Effets | Maximum dans le sac |
|---|---|---|---|
| Brioche | 4 € | satiété +25 | 20 |
| Plat du jour | 9 € | satiété +55, moral +5 | 20 |
| Café | 3 € | énergie +12 | 20 |
| Roman | 12 € | moral +25 | 5 |

- **Équilibre non réglé :** les salaires créent de la monnaie chaque jour, y compris pour les absents, alors que seul le centre commercial en retire. Le loyer, prévu en P1, est nécessaire.
- **À faire avant d'ouvrir à d'autres joueurs :** les services montrent le nom et le visage du vendeur, et les ventes le nom du client. Il manque le filtre des insultes, le signalement et le blocage. La détection des comptes multiples qui s'achètent entre eux reste aussi à construire.
- Les chiffres vivent dans `jobs`, `job_effects`, `items` et `item_effects`.
- `available_services`, `my_sales`, `incoming_requests` et `my_service_requests` sont les seules fonctions qui montrent un autre personnage.

### Logement (codé en P1, en production)

| Logement | Loyer par jour | Repos toutes les 8 h |
|---|---|---|
| Lit au foyer | 5 € | énergie +40 |
| Studio | 10 € | énergie +60, moral +10 |
| Appartement avec vue | 18 € | énergie +80, moral +20, hygiène +15 |

- La première journée se paie à l'entrée, puis chaque minuit (Paris), **après le salaire**. L'argent est retiré de la circulation.
- Sans argent, le loyer devient un impayé enregistré (`rent_arrears`). Au troisième de suite, le bail prend fin. La dette reste due et empêche de louer à nouveau. Ces impayés serviront de preuves en P3.
- Rattrapage de 7 jours au plus après une panne. Déménager ne remet pas à zéro le délai de repos. Le logement est facultatif.
- **Valeurs de départ à équilibrer.** Les actions de base restent possibles sans logement ; le logement n'offre pas encore de confidentialité ni de décoration.

## 2. Mémoire héritée (prévu, P3)

**Posséder n'est pas savoir.** Seul le propriétaire d'un fragment peut l'utiliser comme preuve. Un ancien propriétaire peut encore en parler, mais comme d'une rumeur.

| Table | Champs |
|---|---|
| `memory_fragments` | `id`, `type` (compétence, secret, obligation, relation, souvenir), `origin_character_id`, `source_event_id`, `contract_id?`, `owner_party_id`, `status` (latent, active, escrow, sealed, published, expired, destroyed), `can_bequeath`, `can_sell`, `can_steal`, `can_seize`, `can_destroy`, `expires_at?`, `version`, `created_at` |
| `private.fragment_contents` | `fragment_id`, `schema_version`, `payload` (JSON validé selon le type). Lecture par une RPC qui vérifie les droits et journalise l'accès |
| `fragment_transfers` (ajout seul) | `fragment_id`, `from_party_id`, `to_party_id`, `method`, `ledger_tx_id?`, `event_id`, `created_at` |
| `fragment_knowledge` | `fragment_id`, `character_id`, `learned_at`, `via` |

- **Secrets :** chacun vient d'un événement réel. Détruire un secret n'efface ni cet événement ni les autres preuves.
- **Dettes :** le contrat fait foi. Une créance peut se vendre ; une dette ne passe que par succession.
- **Compétences :** elles se lèguent mais ne se vendent pas. Le bonus d'apprentissage est de 10 % au maximum, n'est pas cumulable et reste limité à 30 % de la maîtrise du défunt.
- **Succession :** la part s'accepte ou se refuse en entier sous 7 jours réels, puis l'héritier gère ses fragments. Sans réponse, elle revient à la cité. La succession paie d'abord les dettes ; le reste est réparti selon la valeur reçue par chacun.
- **Chroniques :** la version publique n'utilise que des faits publics ; l'héritier reçoit une version privée. Les souvenirs écrits par IA citent leurs événements sources et sont modérés avant affichage. Un modèle de texte prend le relais si l'IA échoue.

## 3. Données

### En place (P0)

| Table | Rôle | Accès du joueur connecté |
|---|---|---|
| `accounts` | Compte réel : date et méthode de l'attestation 18+ | Lit le sien |
| `account_roles` | Rôles `moderator` et `admin` | Lit les siens |
| `game_config` | Réglages versionnés du jeu | Lecture |
| `private.audit_log` | Journal des actions sensibles | Aucun |

Les visiteurs n'ont accès à aucune table. Les joueurs ne peuvent écrire directement dans aucune.

### Codé en P1 (en production)

| Table | Rôle | Accès du joueur connecté |
|---|---|---|
| `world_clock_periods` | Rythme du temps, par périodes | Lecture |
| `parties` | Identité commune (personnages pour l'instant) | Aucun |
| `characters` | Personnages et PNJ | Lit les siens |
| `private.reserved_name_terms`, `private.avatar_options` | Listes contrôlées par le serveur | Aucun |
| `need_types`, `need_actions`, `need_action_effects` | Réglages des besoins | Lecture |
| `character_needs`, `action_cooldowns` | État des personnages | Lit les siens |
| `jobs`, `job_effects`, `items`, `item_effects` | Réglages de l'économie | Lecture |
| `character_work`, `inventories`, `ledger_accounts`, `ledger_entries`, `service_sales` | Emploi, sac, argent et ventes | Lit les siens |
| `service_requests` | Demandes de service | Lit les siennes |
| `ledger_transactions` | Nature et date des mouvements | Aucun |

### Prévu

- **Identité :** `parties` s'étendra aux sociétés, factions, institutions et successions ; viendront `character_needs`, `lineages`, `kinships`.
- **Faits :** `world_events` (ajout seul, sans texte libre).
- **Vie (P1) :** `housing_units`, `leases`, `objectives`, `character_objectives`.
- **Profils (P1) :** `character_profiles` (brouillon et version publiée), `profile_comments`, `player_blocks`, `content_reports`, `moderation_actions`.
- **Contrats :** `contracts`, `contract_parties`, `contract_obligations` (P2 ; transmission en P3).
- **Moteur :** `world_clock_periods`, `tick_runs`, `action_requests` (délais entre actions et protection contre les doublons).

### Règles pour chaque migration

1. Activer RLS dès la création de chaque table, puis donner explicitement les droits nécessaires.
2. Faire passer toute écriture critique par une fonction serveur, avec un `search_path` fixe et des droits d'exécution explicites.
3. Mettre les données internes dans `private`, un schéma jamais exposé par l'API.
4. Ne jamais modifier une migration déjà appliquée : en ajouter une nouvelle.

Les tests de `tests/db/` vérifient sur toutes les migrations : RLS activée, aucun droit d'écriture pour les rôles de l'API, `search_path` fixe pour les fonctions `security definer`, et aucun droit donné par défaut aux rôles de l'API sur les nouvelles tables et fonctions.

## 4. Comptes et protection des joueurs

- **18+ (en place) :** c'est une **attestation, pas une vérification d'âge**. Le serveur refuse toute inscription sans elle et fixe lui-même sa date et sa méthode. La date de naissance n'est pas demandée. Une méthode validée juridiquement sera nécessaire avant l'ouverture publique.
- **Authentification (en place dans l'app) :** Supabase Auth, flux PKCE et e-mail à confirmer. Si le lien est ouvert sur un autre appareil, il faut ensuite se connecter. L'inscription affiche le même message si l'adresse a déjà un compte. Les réglages Auth de `config.jsonc` sont appliqués en production depuis le 30 novembre 2026, et le parcours d'inscription a été testé ce jour-là. Ils contiennent des adresses `localhost`, à remplacer par l'adresse publique avant d'inviter un premier joueur.
- **Équité (prévu) :** 3 personnages pour chaque compte et une seule voix par compte. Le premium ajoute seulement des emplacements de tenues et de décor. Les crédits ne peuvent être ni échangés ni convertis en argent du jeu. Entre personnages d'un même compte, les transferts directs sont bloqués, les transferts indirects surveillés et les successions contrôlées.
- **RGPD (prévu) :** l'identité réelle est séparée du personnage. À la suppression du compte, ses données et ses textes libres sont supprimés, et le personnage est pseudonymisé. Les durées de conservation et les exceptions devront être validées juridiquement. Avec P0, supprimer l'utilisateur supprime son compte et détache les lignes du journal d'audit ; le joueur ne peut pas encore le faire dans l'app.

### Contenu NSFW (annoncé, aucun contenu ni fonction ajoutés)

- Demandé le 30 novembre 2026 : le jeu est réservé aux adultes, **du contenu NSFW pouvant y être utilisé**. La page de présentation et l'écran 18+ l'annoncent.
- Avant d'autoriser un tel contenu : une **vérification d'âge solide** (l'attestation actuelle est une simple déclaration, et la loi française impose davantage aux contenus pornographiques ; à faire valider juridiquement), des règles écrites sur ce qui est permis (adultes uniquement, consentement), la modération avant affichage, le signalement, et un réglage pour afficher ou masquer ce contenu. Vérifier aussi les conditions des prestataires (hébergement, paiement).
- Page de présentation : « / » pour les visiteurs déconnectés, avec connexion et inscription depuis la bannière. L'adresse saisie passe par l'état de navigation, jamais par l'URL.

### Modération de base (codée en P1, en production)

- **Noms :** une liste de mots interdits (mots entiers, sans accents) complète les mots réservés. C'est un premier filtre, contournable ; la modération humaine reste nécessaire.
- **Blocage :** entre comptes, dans les deux sens. Services et demandes sont coupés, et les demandes en attente annulées.
- **Signalement :** quatre motifs, sans texte libre ; un seul signalement ouvert par joueur visé, 10 par jour. Les soupçons de minorité passent en tête.
- **File :** page « Modération », réservée aux rôles `moderator` et `admin`. Masquer, rétablir ou classer ; chaque décision est journalisée. Un modérateur ne traite pas son propre personnage, et le signaleur n'est pas montré.
- Masquer un personnage le retire des services et des demandes. Il n'y a pas encore de suspension de compte, de recours, ni d'alerte aux modérateurs.
- **Nommer un modérateur** (action serveur, dans l'éditeur SQL Supabase) : `insert into public.account_roles (account_id, role) values ('<identifiant du compte>', 'moderator');`

## 5. Profils et échanges (prévu, P1 et P4)

- **Aucun chat**, public ou privé. La messagerie de P4 est différée, sans indicateur de présence ni de saisie. Les zones de discussion des pages 2 et 9 de la maquette sont remplacées par l'agenda et la liste des présents.
- **Profil public :** brouillon → aperçu → publication. Le contenu est un document structuré (éditeur TipTap, JSON validé par liste blanche côté serveur, rendu par composants React, jamais de HTML libre). Les images (6 au plus, WebP réduit dans le navigateur, stockées en base) sont pré-modérées : invisibles des autres tant qu'un modérateur ne les a pas approuvées. Écart assumé avec la feuille de route, qui prévoyait les images en P2. Les données de jeu ne sont pas modifiables. « Modifier » et « Voir mon profil public » n'apparaissent que sur son propre profil.
- **Commentaires :** filtre serveur → attente → décision du joueur qui possède le profil. La maquette du profil aura un onglet « Commentaires » et une liste « À modérer », visible uniquement par ce joueur. Son accord ne remplace jamais les règles de la cité.

## 6. Design

La [maquette](docs/maquettes/micropolia-maquettes.pdf) est la référence. Elle contient la barre latérale (page 1) et 13 écrans d'ordinateur en thème clair (pages 2 à 14). Les écrans mobile, le thème sombre et l'inscription n'y figurent pas : ils reprennent son style.

### Couleurs par domaine

| Domaine | Fond fort | Fond clair | Texte, thème clair |
|---|---|---|---|
| Économie | `#047857` | `#E2F8EE` | `#047857` |
| Vie | `#0E7490` | `#DFF4F8` | `#0E7490` |
| Famille | `#BE185D` | `#FCE6F1` | `#BE185D` |
| Mémoire | `#4338CA` | `#E8E6FE` | `#4338CA` |
| Social | `#B45309` | `#FDF2D4` | `#92400E` |
| Politique | `#6D28D9` | `#EEE6FE` | `#6D28D9` |
| Justice | `#1D4ED8` | `#E2EBFD` | `#1D4ED8` |
| Pègre | `#C2410C` | `#FEEDDE` | `#9A3412` |

- Les couleurs viennent des images d'origine du PDF. Les fonds forts sont arrondis à une palette standard (écart de 2/255 au maximum par canal), sauf celui de Social, qui est une proposition. Les textes de Social et de Pègre sont foncés pour rester lisibles.
- Dégradé de marque : `#7146FD` → `#2166F6`. Les couleurs des deux thèmes sont dans [tokens.css](src/styles/tokens.css).
- Un test exige un contraste d'au moins 4,5 pour les textes courants et 3 pour le logo et le bord des champs. La couleur n'est jamais la seule information. Les simulations de daltonisme restent à faire quand les écrans utiliseront les couleurs des domaines.
- À corriger en construisant ces écrans : les contrastes de la Place publique, de Travail et du bouton « Jugement » de Justice, ceux des initiales sur certains avatars, et la bannière du profil qui coupe l'avatar.

### Plan de la cité

- **Ville isométrique en SVG (2,5D), original** (demandé le 1er décembre 2026), à la place du plan à plat : îlots, rues, bâtiments extrudés avec fenêtres, arbres, île entourée d'eau. Une vraie 3D (WebGL) n'est pas faite : elle ajouterait une grosse bibliothèque et gênerait le mobile ; elle reste possible plus tard.
- **Page « Plan des rues » (`/plan`)** : on déplace le plan comme une carte en ligne. Souris : glisser et molette. Tactile : glisser et pincer. Clavier : flèches, + et −, 0 pour tout voir. Boutons zoom et « Tout voir ». Toucher un lieu le centre et ouvre sa fiche (nom, description, « Entrer »).
- **Le portrait, les besoins vitaux et « Que faire ? » vivent sur « Chez moi »** (déplacés de l'accueil le 1er décembre 2026, à la demande du porteur) : composant `VitalsSection`. L'accueil garde le plan et la carte « Tes premiers pas ».
- **Accueil** : un aperçu fixe du même plan, qui laisse défiler la page au doigt, avec un lien « Ouvrir le plan ». Le plan n'apparaît que pour le joueur connecté, pas sur la page de présentation.
- **Chaque lieu a sa page** (1er décembre 2026). Pages fonctionnelles : Chez moi, Quartier des affaires (`/travail`), Place des services, Centre commercial (`/centre-commercial`), Place publique, **Banque** (`/banque` : solde et relevé des 50 derniers mouvements, tirés du grand livre par `my_statement`) et **Hôpital** (`/hopital` : bilan de santé, mêmes jauges que l'accueil). Pages d'attente, avec la liste de ce que la roadmap prévoit : Université (P2), La Presse (P4), Mairie (P6), Palais de justice et Docks (P5). Aucune de ces fonctions n'existe encore ; la page le dit (« Bientôt », « À venir »). Les soins de l'hôpital ne figurent pas dans la roadmap : ils sont notés « envisagés ».
- La liste sous le plan porte les noms et la navigation au clavier. Lots, hauteurs et couleurs des lieux : `src/features/city/places.ts` ; géométrie : `iso.ts` ; zoom et déplacement : `viewport.ts`.

### Place publique (structure inspirée d'une capture fournie le 1er décembre 2026)

- Structure reprise, style non repris : bandeau de titre, carte **Agenda** (jour, mois, année 2150, événements du jour : aucun pour l'instant), puis onglet **Citoyens en ligne** avec recherche, tri (nom, connexion récente, âge) et une ligne par joueur : nom coloré (bleu homme, rose femme, avec libellé), âge et métier, bouton **Actions** (profil, page métier, signaler, bloquer), heure de dernière connexion.
- Pas repris, faute de données ou par choix : nombre de visiteurs d'un profil, rang, statut familial. Un joueur reste affiché une heure après son dernier signal.

### Objectifs et citoyenneté (codés en P1)

- **7 objectifs** d'onboarding, en données (`objectives`) : choisir un métier, toucher de l'argent (salaire ou service), se loger, faire un achat, vendre un service, publier son profil, commenter un profil. 1 point chacun.
- **Validation par le serveur** : `private.objective_done` lit ce que le joueur a fait (tables existantes). Aucune écriture client. Un objectif validé le reste, avec sa date (`character_objectives`) : le Journal de bord s'en servira. Le signal de présence et la lecture de l'état les mettent à jour.
- **4 rangs**, en données (`citizenship_levels`) : Nouveau venu (0 point), Résident (2), Citoyen (4), Notable (7). Le rang s'affiche sur l'accueil, la page `/objectifs` et la Place publique.
- **Aucune récompense en argent** : les salaires créent déjà de la monnaie sans contrepartie, l'équilibre n'est pas réglé.
- L'accueil montre la carte « Tes premiers pas » tant qu'il reste un objectif.

### Animations (Motion) et composants 21st.dev

- **Motion** (`motion/react`, paquet `motion`) anime l'interface : fondu de chaque page, appui sur les boutons, barre de progression des objectifs, solde qui glisse vers sa nouvelle valeur, listes qui arrivent une à une (Place publique, Objectifs), menu « Actions » qui se déplie, fiche d'un lieu du plan. `MotionConfig reducedMotion="user"` supprime les déplacements si le système demande moins d'animations ; les lecteurs d'écran lisent toujours la valeur finale (`AnimatedNumber`).
- **Composants dans `src/components/motion/`** : `Stagger`, `Collapse`, `AnimatedNumber`. Ils sont écrits à la manière de 21st.dev, **pas téléchargés** : 21st.dev n'est pas joignable depuis l'environnement de développement dans le cloud.
- **Pour ajouter un composant 21st.dev ou shadcn** : l'alias `@/` pointe sur `src/`, `cn()` est dans `src/lib/utils.ts`, et `clsx`, `tailwind-merge`, `class-variance-authority`, `motion` et `lucide-react` sont installés. Un composant collé se range dans `src/components/` ; ses couleurs sont à remplacer par nos jetons (`bg-card`, `text-ink`, `bg-brand`…), qui suivent les thèmes clair et sombre. Le texte reste en français, dans `src/i18n/fr.ts`.

### Journal de bord (codé en P1, avancé depuis la P4 le 1er décembre 2026)

**But.** L'histoire privée du personnage, écrite par le serveur au fil de sa vie, plus ses notes. Il prépare les souvenirs narratifs de la P3 (Mémoire héritée) : un journal de faits est la matière première d'un souvenir.

**Principes**
- **Le serveur seul écrit les faits.** Aucune écriture client, sauf les notes. Les entrées naissent de déclencheurs sur les tables d'actes existantes, sans toucher aux fonctions déjà en production.
- **Une entrée = un type + des données**, jamais une phrase. Le texte se compose à l'affichage (`describeEntry`, `src/features/journal/describe.ts`), ce qui permet de changer ou de traduire les phrases sans réécrire l'historique. Un type inconnu d'une version future s'affiche en phrase neutre au lieu de casser la page.
- **Privé.** Seul le propriétaire lit son journal, y compris pour les modérateurs. Aucune table n'est lisible directement. Le nom d'un autre joueur n'apparaît que s'il est encore visible pour le lecteur : bloqué ou masqué, il devient « Un citoyen ».
- **Les faits ne s'effacent pas ; les notes oui.** Le journal est un témoignage de la vie du personnage.
- **Sans date d'anniversaire** : aucune entrée n'annonce un anniversaire ni ne date l'âge, conformément à la décision du 30 novembre 2026. Le blocage d'un joueur n'est pas non plus journalisé.

**Données** (`journal_event_types`, `journal_entries`) : 15 types répartis en 4 catégories.

| Catégorie | Types | Source |
|---|---|---|
| Ma vie | `born`, `job_taken`, `moved_in`, `moved_out`, `objective`, `level_up` | création du personnage ; `character_work` ; `leases` ; `character_objectives` |
| Argent | `salary`, `purchase`, `rent` | grand livre (`ledger_entries`) |
| Rencontres | `service_sold`, `service_bought`, `profile_published`, `comment_received`, `comment_approved` | `service_sales` ; `character_profiles` ; `profile_comments` |
| Notes | `note` | `add_journal_note` |

- Les services passent par `service_sales`, pas par le grand livre, pour ne pas être comptés deux fois. Un changement de métier n'est noté que si le métier change. Le passage de rang n'est noté qu'une fois, même quand plusieurs objectifs sont validés par la même requête.
- Un objectif entre au journal quand il est **validé** (signal de présence, une fois par minute au plus), pas à l'instant de l'acte.

**Notes personnelles.** 500 caractères au plus, 20 par 24 heures, sans caractères de contrôle. Elles ne passent pas par le filtre des mots interdits de la cité, puisque personne d'autre ne les lit. Une note se supprime ; une autre entrée non.

**Lecture.** `my_journal` renvoie les entrées de la plus récente à la plus ancienne, par pages de 30 (50 au plus), filtrables par catégorie, avec une pagination par identifiant. `journal_summary` donne les totaux par catégorie et la date de la première entrée. L'écran `/journal` regroupe les entrées par jour, filtre par catégorie et charge les plus anciennes à la demande.

**Reprise de l'historique.** La migration reconstruit le journal des joueurs existants à partir des données déjà là : arrivée, métier actuel, objectifs, salaires, achats, loyers, services, publication du profil, dans l'ordre du temps. **Limites** : les changements de métier passés, les déménagements et les commentaires antérieurs ne sont pas reconstructibles (pas de date ou pas de trace) ; ils n'apparaissent qu'à partir de maintenant.

**Pas encore fait** (prévu avec les phases suivantes) : entrées issues de la mort et de l'héritage (P3), des amis et interactions (P4), de la presse (P4), de la justice (P5) et de la politique (P6) ; export du journal ; épinglage ; lien d'une entrée vers sa page.

### Gamification du design (1er décembre 2026)

Première version, dans la palette et la maquette existantes : on ajoute du jeu sans changer ce qui fonctionne.
- **Bandeau joueur** (`Hud`, en haut de la barre latérale ; sur petit écran, portrait cerclé dans la barre du haut) : portrait cerclé de la couleur du rang, rang, barre de progression vers le rang suivant, argent qui glisse. Il mène à la page Objectifs.
- **Rangs colorés** (`ranks.tsx`) : Nouveau venu (vie), Résident (économie), Citoyen (politique), Notable (social, or), chacun avec son icône. Couleurs tirées des jetons de domaine, donc lisibles en clair et en sombre.
- **Célébrations** (`Celebrations`) : un objectif accompli ou un nouveau rang fait apparaître une notification ; le nouveau rang ajoute des confettis. Le navigateur retient ce qui a déjà été fêté : rien n'est fêté à la première visite (on ne célèbre pas l'historique) ni deux fois. Sans animation si le système demande moins de mouvement ; les notifications sont lues par les lecteurs d'écran.
- **Boutons à relief** : ils s'enfoncent à l'appui. Les **objectifs** se présentent en quêtes, avec leur récompense en points.
- Pas de points ni de récompense en argent : l'équilibre de l'économie n'est pas réglé.

### Gestes amicaux entre citoyens (codés en P1, avancés depuis la P4 le 1er décembre 2026)

- **Cinq gestes** (catalogue `interaction_types`, une ligne par geste) : faire coucou, faire un câlin, faire un bisou, taper dans la main, applaudir. Ils s'envoient depuis « Actions » sur la Place publique et depuis un profil. Aucun texte libre : rien à modérer.
- **Composant PulseHeart de React Bits**, porté en TypeScript (`src/components/react-bits/`), avec son CSS d'origine : le geste « se remplit » quand il est fait, et le nombre est celui des gestes de ce type que le citoyen a reçus. Les couleurs viennent de nos jetons. **Licence de React Bits à vérifier avant toute diffusion publique.** Dépendance : `@hugeicons/core-free-icons`.
- **Consentement** : le destinataire peut refuser tous les gestes (réglage dans l'éditeur de profil ; par défaut, il les accepte). Un blocage, dans un sens ou dans l'autre, ou un personnage masqué par la modération, les empêche. Le geste ne s'envoie qu'à un autre joueur, jamais à soi-même.
- **Anti-abus** : chaque geste a un délai d'attente par destinataire (coucou 15 min, tope-là et applaudir 30 min, câlin et bisou 60 min), et un joueur ne peut pas envoyer plus de 40 gestes par 24 heures. Un geste « rempli » signifie « déjà fait » et se rouvre à la fin du délai.
- **Écriture par le serveur seul** (`send_interaction`) ; l'expéditeur est verrouillé le temps de l'envoi pour que le délai et le plafond tiennent même en cas de requêtes simultanées.
- **Journal de bord** : chaque geste laisse une ligne chez l'expéditeur et chez le destinataire (« Tu as fait un câlin à … », « … t'a fait un câlin »). Le nom de l'autre disparaît s'il est devenu bloqué ou masqué.
- **Pas encore fait** : gestes hostiles (prévus en P4 avec consentement renforcé, zones refuges et contre-mesures), notification en direct au destinataire (il le voit dans son journal), signalement d'un geste (le blocage suffit pour l'instant).

### Barre de navigation mobile « Meniscus » (1er décembre 2026)

- **Composant 21st.dev « Meniscus liquid tab bar »** (`src/components/ui/meniscus-liquid-tab-bar.tsx`), copié tel quel (seuls des `!` de typage et une consigne ESLint ont été ajoutés). La bille suit la page ouverte, on peut la faire glisser, et le bord de la barre se creuse comme un liquide. Il remplace la barre du bas, **sur petit écran seulement** (masquée à partir de 1024 px, où la barre latérale prend le relais).
- **Intégration** (`src/components/MobileTabBar.tsx`) : cinq onglets (Accueil, Plan de la cité, Place publique, Chez moi, Travail), icônes lucide, une couleur de bille par page ; l'onglet suit l'adresse (`useLocation`) et un appui navigue (`useNavigate`). Hors des onglets (Objectifs, Journal…), la bille reste sur le dernier onglet visité. Le thème clair ou sombre suit celui du site, y compris « Système ». La pastille de demandes en attente de Travail est conservée, posée au-dessus de l'onglet.
- **Structure du projet** : le projet n'est pas organisé en shadcn (pas de `components.json`), mais il a déjà Tailwind 4, TypeScript, l'alias `@/` et `cn()`. Le dossier `src/components/ui/` accueille les composants collés depuis 21st.dev et shadcn ; **il coexiste avec le fichier `src/components/ui.tsx`** (nos boutons et cartes), que les imports `../components/ui` continuent de résoudre, le fichier passant avant le dossier. Pour éviter toute confusion, ce fichier pourra être renommé plus tard.
- **Accessibilité** : la barre est un groupe d'onglets (`tablist`) dans une balise `nav` ; flèches, début et fin au clavier ; mouvements supprimés si le système demande moins d'animations.
- La barre du haut n'affiche plus que des icônes sur petit écran, puisque la barre du bas porte les noms.

### Organisation de l'écran, d'après une capture (1er décembre 2026)

**Cette organisation remplace** la barre latérale à cinq entrées, le menu horizontal fixe et le bandeau joueur de la barre latérale (décisions antérieures du même jour). Elle s'inspire de l'*agencement* d'une capture fournie par le porteur du projet, jamais de son graphisme, de ses noms ni de ses illustrations. Style demandé : dessin animé, **avec notre palette violet et bleu**.

- **Barre du haut** (toutes les pages) : emblème et nom du jeu, nom du personnage, Paramètres, Déconnexion ; à droite, **Inscrits, Actifs, Connectés** et la date et l'heure de la cité. Fond violet nuit fixe, chiffres dorés (contraste élevé en thème clair comme sombre).
- **Compteurs** (`city_counts`, totaux sans aucun nom) : *inscrits* = comptes ; *actifs* = connectés au moins une fois depuis 7 jours ; *connectés* = présents depuis moins d'une heure.
- **Quatre grandes icônes** sous la barre, sur toutes les pages : **Plan des rues, Boîte postale, Place publique, Journal de bord**.
- **Menu de gauche en trois groupes** de gros boutons « bonbon » (la page ouverte passe en framboise) : *Accueil, Objectifs, Succès* / *Mon sac, Mon profil, Chez moi, Ma famille, Mon boulot* / *Kiosque, Centre commercial, FAQ*, plus Discord si un lien est donné (`VITE_DISCORD_URL`). Sur petit écran : un bouton de la barre du haut déplie ce menu, et la barre du bas reste. **Ma famille** et **Kiosque** sont des pages d'attente. Les services restent accessibles depuis le plan.
- **Accueil** : un guide (bulle : rang actuel et prochain objectif) et une mascotte (astuce du jour, huit au choix) avant le plan de la cité. Il remplace la carte « Tes premiers pas ».
- **Bandeau de titre** sur chaque page (`page-banner`) ; **cartes** à contour franc et relief ; **boutons** à relief (`candy`).
- **Succès** (`/succes`) : 12 médailles de bronze, d'argent et d'or, déduites par le serveur comme les objectifs (`achievements`, `character_achievements`), avec leur progression. Elles figurent au journal de bord. Sans récompense en argent. Les notifications de fête ne les couvrent pas encore.
- **Mon sac** (`/sac`) : les objets achetés, à utiliser ; le centre commercial ne garde que l'étal.
- **FAQ** (`/faq`) : 15 questions rédigées, qui se déplient. Textes à relire et à compléter au fil des fonctions.
- **Illustrations** : sept images à fournir (quatre icônes, guide, mascotte, emblème). Elles se déposent dans `src/assets/illustrations/` et remplacent seules les dessins provisoires ; fiche et prompts dans [docs/illustrations.md](docs/illustrations.md).

### Mise en page et textes

- Priorité au mobile. À partir de 1024 px, une barre latérale de 248 px remplace la barre du bas ; la page fait 1440 px de large au maximum.
- Ordre final de la barre latérale : Accueil, Mon perso, Chez moi, Travail & études, Banque, Famille & lignée, Mémoire héritée ; puis Place publique, Messagerie, Presse, Mairie & lois, Justice, Les Docks. Sur mobile : Accueil, Perso, Place, Menu, puis Messages en P4.
- **Navigation actuelle (1er décembre 2026, demandée par le porteur) :** la barre latérale ne garde que Accueil, Plan de la cité, Place publique, Chez moi et Travail (la barre du bas, les mêmes). Services et Centre commercial s'ouvrent depuis le plan. **Menu horizontal fixe en haut (demandé le 1er décembre 2026)** : Accueil, Messages, Place publique, Journal de bord, plus « Paramètres » à droite. Il reste visible au défilement ; sur petit écran, seule la page active garde son texte. **Messages** (boîte aux lettres différée, sans chat, prévue en P4) et **Journal de bord** (histoire du joueur) sont pour l'instant des pages « Bientôt ». Le « Menu » disparaît : un bouton « Paramètres » en haut à droite ouvre une page unique, sans menu latéral (profil, modération, joueurs bloqués, thème, compte). **Une entrée n'apparaît que lorsque son écran existe.**
- Boutons et liens de navigation : au moins 44 px de haut. Cartes très arrondies, ombres douces, icônes au trait.
- Polices sous licence OFL, hébergées avec l'app : **Plus Jakarta Sans** pour l'interface et **Bricolage Grotesque** pour les titres. **Fraunces** servira pour la presse et les chroniques. Le PDF ne contient pas le nom des polices : elles ont été choisies à l'œil, et celle des titres reste à confirmer.
- Vocabulaire : Dôme, Micropolitains, €, crédits, « Nouveau venu ». Avant P7, les € du jeu devront se distinguer clairement des vrais prix.
- Les noms, articles et montants de la maquette sont des exemples. Les taux liés au crime seront équilibrés en P5.
- Le nom « Micropolia » ressemble à *Micropolis* : faire une recherche d'antériorité de marque avant toute communication publique.

## 7. Technique

| Choix | Raison |
|---|---|
| Vite, sans rendu côté serveur | Le jeu se joue connecté ; pas besoin de référencer ses pages |
| Un seul projet Supabase, la production | Choix du 30 novembre 2026. Contrepartie : pas de copie en ligne pour essayer les migrations. D'où la simulation, les tests sur PGlite et l'absence de remise à zéro. **Recommandation :** réévaluer ce choix avant d'inviter un premier joueur extérieur |
| Référence à recopier pour chaque écriture | Évite un envoi accidentel en production par les commandes `project` |
| `--remote=<ref>` à chaque commande | La cible vient du fichier versionné `project.json`, jamais d'un projet « lié » par erreur |
| `--use-api` pour les Edge Functions | Le bundle se fait côté serveur, sans Docker. L'envoi des migrations et le déploiement des fonctions sont confirmés avec la CLI 3.4.0 (30 novembre 2026) |
| `config.jsonc` minimal | `config push` ne modifie que les réglages déclarés |
| Nouveaux essais gérés par supabase-js | TanStack Query les multipliait : l'erreur arrivait après 37 s, contre environ 8 s maintenant |
| Mode local avec PGlite dans le navigateur | Essayer le jeu sans toucher à la production. Un faux client (`src/local/`) rejoue les appels utilisés par l'app, avec la RLS. Exclu du build. À compléter quand l'app utilisera de nouveaux appels |
| Vitest + PGlite | Les tests SQL et RLS tournent sans conteneur, en local et en CI |
| Playwright à partir de P1 | Il servira aux premiers parcours de jeu. Les écrans de P0 sont vérifiés à la main dans un navigateur |

Pour les tests, PGlite imite `auth.users`, `auth.uid()` et les rôles de l'API, avec des droits par défaut volontairement larges. La migration doit donc les retirer elle-même.

`src/lib/database.types.ts` est généré depuis le projet Supabase : relancer `npm run project -- types` après chaque migration. La fonction publique `health` est accessible sans connexion : elle ne lit aucune donnée et n'utilise aucun secret.
