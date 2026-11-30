# Micropolia — Décisions de conception

Document vivant : il garde les décisions et leurs raisons. Le périmètre et l'ordre des phases sont dans [roadmap.md](roadmap.md). **Statut :** « en place » = codé ; « prévu » = décidé, à construire dans la phase indiquée.

## 1. Temps et vie (prévu, P1 et P2)

- **3 jours réels = 1 an.** Un personnage commence à 18 ans. Ces valeurs sont déjà dans `game_config`.
- Affichage : « An 2150 · 09:40 ». L'année avance tous les 3 jours réels, l'heure suit l'heure réelle et les échéances sont relatives (« dans 2 h »). Paies, loyers et mensualités sont quotidiens, avec des montants à équilibrer.
- L'horloge est découpée en périodes : changer de rythme ne vieillit jamais un personnage rétroactivement.
- Mort naturelle : tirage à chaque anniversaire à partir de 65 ans (141 jours réels). Le risque est de 2 %, puis multiplié par 1,12 chaque année. L'âge médian de mort naturelle est de 79 ans (environ 6 mois réels), avec un maximum de 100 ans (246 jours).
- Besoins : énergie, satiété, hygiène et moral, plus la santé de la maquette (à ajouter à la roadmap au début de P1). Ils sont calculés à la demande ; le tick ne traite que les échéances.
- Le personnage vieillit pendant l'absence du joueur, mais l'absence seule ne cause ni coma ni mort par négligence.
- P1 : les PNJ suivent des règles simples, sans IA. P2 : un nouveau personnage reçoit un petit héritage d'un PNJ, et des PNJ d'âges variés meurent régulièrement.

## 2. Mémoire héritée (prévu, P2 et P3)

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

### Prévu

- **Identité :** `parties` (personnages, sociétés, factions, institutions et successions), `characters` (`account_id` vide pour un PNJ), `character_needs`, `lineages`, `kinships`.
- **Faits et argent :** `world_events` (ajout seul, sans texte libre), `ledger_accounts`, `ledger_transactions`, `ledger_entries`. Comptabilité en partie double, en centimes entiers, avec des comptes d'émission et de retrait.
- **Vie (P1) :** `jobs`, `employments`, `work_shifts`, `shops`, `items`, `inventories`, `housing_units`, `leases`, `objectives`, `character_objectives`.
- **Profils (P1) :** `character_profiles` (brouillon et version publiée), `profile_comments`, `player_blocks`, `content_reports`, `moderation_actions`.
- **Contrats :** `contracts`, `contract_parties`, `contract_obligations` (minimum en P2, complet en P3).
- **Moteur :** `world_clock_periods`, `tick_runs`, `action_requests` (délais entre actions et protection contre les doublons).

### Règles pour chaque migration

1. Activer RLS dès la création de chaque table, puis donner explicitement les droits nécessaires.
2. Faire passer toute écriture critique par une fonction serveur, avec un `search_path` fixe et des droits d'exécution explicites.
3. Mettre les données internes dans `private`, un schéma jamais exposé par l'API.
4. Ne jamais modifier une migration déjà appliquée : en ajouter une nouvelle.

Les tests de `tests/db/` vérifient sur toutes les migrations : RLS activée, aucun droit d'écriture pour les rôles de l'API, `search_path` fixe pour les fonctions `security definer`, et aucun droit donné par défaut aux rôles de l'API sur les nouvelles tables et fonctions.

## 4. Comptes et protection des joueurs

- **18+ (en place) :** c'est une **attestation, pas une vérification d'âge**. Le serveur refuse toute inscription sans elle et fixe lui-même sa date et sa méthode. La date de naissance n'est pas demandée. Une méthode validée juridiquement sera nécessaire avant l'ouverture publique.
- **Authentification (en place dans l'app) :** Supabase Auth, flux PKCE et e-mail à confirmer. Si le lien est ouvert sur un autre appareil, il faut ensuite se connecter. L'inscription affiche le même message si l'adresse a déjà un compte. Les réglages Auth restent à envoyer et à tester sur le projet de développement.
- **Équité (prévu) :** 3 personnages pour chaque compte et une seule voix par compte. Le premium ajoute seulement des emplacements de tenues et de décor. Les crédits ne peuvent être ni échangés ni convertis en argent du jeu. Entre personnages d'un même compte, les transferts directs sont bloqués, les transferts indirects surveillés et les successions contrôlées.
- **RGPD (prévu) :** l'identité réelle est séparée du personnage. À la suppression du compte, ses données et ses textes libres sont supprimés, et le personnage est pseudonymisé. Les durées de conservation et les exceptions devront être validées juridiquement. Avec P0, supprimer l'utilisateur supprime son compte et détache les lignes du journal d'audit ; le joueur ne peut pas encore le faire dans l'app.

## 5. Profils et échanges (prévu, P1 et P4)

- **Aucun chat**, public ou privé. La messagerie de P4 est différée, sans indicateur de présence ni de saisie. Les zones de discussion des pages 2 et 9 de la maquette sont remplacées par l'agenda et la liste des présents.
- **Profil public :** brouillon → aperçu → publication. Le contenu est structuré, sans HTML libre, ni image importée avant P3. Les données de jeu ne sont pas modifiables. « Modifier » et « Voir mon profil public » n'apparaissent que sur son propre profil.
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

### Mise en page et textes

- Priorité au mobile. À partir de 1024 px, une barre latérale de 248 px remplace la barre du bas ; la page fait 1440 px de large au maximum.
- Ordre final de la barre latérale : Accueil, Mon perso, Chez moi, Travail & études, Banque, Famille & lignée, Mémoire héritée ; puis Place publique, Messagerie, Presse, Mairie & lois, Justice, Les Docks. Sur mobile : Accueil, Perso, Place, Menu, puis Messages en P4. **Une entrée n'apparaît que lorsque son écran existe.**
- Boutons et liens de navigation : au moins 44 px de haut. Cartes très arrondies, ombres douces, icônes au trait.
- Polices sous licence OFL, hébergées avec l'app : **Plus Jakarta Sans** pour l'interface et **Bricolage Grotesque** pour les titres. **Fraunces** servira pour la presse et les chroniques. Le PDF ne contient pas le nom des polices : elles ont été choisies à l'œil, et celle des titres reste à confirmer.
- Vocabulaire : Dôme, Micropolitains, €, crédits, « Nouveau venu ». Avant P7, les € du jeu devront se distinguer clairement des vrais prix.
- Les noms, articles et montants de la maquette sont des exemples. Les taux liés au crime seront équilibrés en P5.
- Le nom « Micropolia » ressemble à *Micropolis* : faire une recherche d'antériorité de marque avant toute communication publique.

## 7. Technique

| Choix | Raison |
|---|---|
| Vite, sans rendu côté serveur | Le jeu se joue connecté ; pas besoin de référencer ses pages |
| `--remote=<ref>` à chaque commande | La cible vient du fichier versionné `dev-project.json`, jamais d'un projet « lié » par erreur |
| `--use-api` pour les Edge Functions | D'après l'aide de la CLI 3.4.0, le bundle se fait côté serveur, sans Docker. **À tester en ligne**, comme l'envoi des migrations |
| `config.jsonc` minimal | `config push` ne modifie que les réglages déclarés |
| Nouveaux essais gérés par supabase-js | TanStack Query les multipliait : l'erreur arrivait après 37 s, contre environ 8 s maintenant |
| Vitest + PGlite | Les tests SQL et RLS tournent sans conteneur, en local et en CI |
| Playwright à partir de P1 | Il servira aux premiers parcours de jeu. Les écrans de P0 sont vérifiés à la main dans un navigateur |

Pour les tests, PGlite imite `auth.users`, `auth.uid()` et les rôles de l'API, avec des droits par défaut volontairement larges. La migration doit donc les retirer elle-même.

`src/lib/database.types.ts` est écrit à la main jusqu'à la première génération depuis le projet de développement. La fonction publique `health` est accessible sans connexion : elle ne lit aucune donnée et n'utilise aucun secret.
