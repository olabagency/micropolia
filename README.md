# Micropolia

Simulation de vie en ligne, réservée aux adultes, dans une cité-État en 2150.

- [roadmap.md](roadmap.md) : phases et critères « Done »
- [DESIGN.md](DESIGN.md) : décisions de conception
- [Maquette](docs/maquettes/micropolia-maquettes.pdf) : référence graphique

**Phases en cours : P1 (début : création de personnage). P0 attend encore la CI sur GitHub.**

## Démarrer

Il faut Node.js 26 et un accès au projet Supabase de Micropolia. Docker n'est pas nécessaire.

> ⚠️ **Il n'y a qu'un seul projet Supabase : la production.** L'app lancée en local utilise donc la vraie base. Pour tester, crée uniquement des comptes de test, puis supprime-les.

1. Installe les dépendances : `npm install`
2. Connecte la CLI à ton compte Supabase : `npx supabase login`
3. Copie `.env.example` en `.env.local`, puis ajoute l'URL et la clé **publique** du projet. L'URL doit correspondre à [supabase/project.json](supabase/project.json).
4. Lance l'app avec `npm run dev`, puis ouvre <http://localhost:5173>. Ce port est fixe, car il fait partie des adresses de retour autorisées par Supabase Auth.

Par défaut, Supabase n'envoie les e-mails qu'aux membres de l'équipe du projet, et en nombre très limité. Pour tester l'inscription, utilise l'adresse d'un membre de cette équipe.

## Jouer en local, sans Supabase

```bash
npm run dev:local
```

Ouvre <http://localhost:5174>. La base tourne **dans le navigateur** (PGlite), avec les vraies migrations et leurs règles de sécurité. Rien n'est envoyé à Supabase.

- Inscris-toi avec n'importe quelle adresse fictive. **Le mot de passe est ignoré et n'est pas enregistré** : ne saisis pas un vrai mot de passe.
- Pour tout effacer, supprime les données du site `localhost:5174` dans le navigateur.
- Quand le schéma change, la base locale repart de zéro.
- Garde un seul onglet ouvert sur ce mode.

Ce mode n'existe qu'en développement. Il ne remplace pas les vérifications sur Supabase (e-mails, Auth, droits en ligne).

## Envoyer un changement en production

1. Lance `npm run check`.
2. Regarde ce qui sera envoyé : `npm run project -- plan` pour la base, `npm run project -- config-diff` pour les réglages. Ces commandes n'appliquent rien, mais la CLI peut initialiser un rôle de connexion à la base.
3. Avant toute migration qui modifie ou supprime des données, vérifie qu'une sauvegarde peut être restaurée.
4. Lance uniquement l'envoi voulu, en recopiant la référence du projet : `push`, `config` ou `functions`. **Cette référence sert de confirmation, il n'y a pas d'autre question.**

Une migration déjà appliquée ne se modifie plus : ajoutes-en une nouvelle. Aucune commande du projet ne remet la base à zéro. **N'utilise jamais `npx supabase db reset --remote` : cette commande directe n'est pas bloquée et effacerait les données des joueurs.**

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Lance l'app en local, reliée à Supabase (production) |
| `npm run dev:local` | Lance le jeu entièrement en local |
| `npm run check` | Lance tout ce que vérifie la CI : format, lint, tests, TypeScript et build |
| `npm test` | Lance les tests, dont SQL et RLS sur PGlite |
| `npm run format` | Met le code en forme |
| `npm run project -- plan` | Simule l'envoi des migrations et du seed |
| `npm run project -- config-diff` | Affiche les différences de réglages, sans rien modifier |
| `npm run project -- types` | Génère les types TypeScript à partir de la base |
| `npm run project -- push <référence>` | **Production :** applique les migrations et le seed |
| `npm run project -- config <référence>` | **Production :** envoie les réglages de `supabase/config.jsonc` |
| `npm run project -- functions <référence>` | **Production :** déploie les Edge Functions avec `--use-api`, sans Docker |

Les commandes `project` refusent de se lancer si le projet de `supabase/project.json` n'est pas celui de `.env.local`.

## Sécurité

- Les variables `VITE_*` sont visibles dans le navigateur. Le build s'arrête si l'une d'elles contient une clé secrète Supabase.
- `.env.local` reste hors de Git. Ne partage jamais un mot de passe, un jeton ou une clé secrète.
- RLS est activée sur toutes les tables. Les rôles de l'API n'ont aucun droit d'écriture direct.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/` | App React |
| `supabase/migrations/` | Schéma SQL commenté |
| `supabase/functions/` | Edge Functions ; leur logique testable est dans `_shared/` |
| `scripts/` | Commandes protégées pour le projet Supabase (production) |
| `tests/db/` | Tests SQL et RLS sur PGlite |
| `tests/unit/` | Tests de la logique et des contrastes |

PGlite ne reproduit pas tout Supabase. Auth, les Edge Functions et les règles RLS critiques sont aussi vérifiés sur le projet Supabase avant la fin de chaque phase, avec des comptes de test supprimés ensuite.

## Changelog

### P1 (en cours)

- Inscription en étapes, avec présentation de la cité sur grand écran, mot de passe à confirmer et à afficher.
- Création d'un personnage : identité avec choix Homme ou Femme, avatar en pied en 17 couches (en boxer ou en ensemble), confirmation. Personnage de 18 ans qui vieillit d'un an tous les 3 jours.
- Accueil avec le personnage et son âge.
- Besoins vitaux (énergie, satiété, hygiène, moral, santé) qui baissent avec le temps, et quatre actions : sieste, repas, douche, promenade. La promenade demande assez d'énergie.
- Mode local jouable : `npm run dev:local`.
- Argent, trois métiers avec salaire à minuit et services vendus entre citoyens, centre commercial et sac. Date de la cité affichée, année fixée à 2150.
- Logements à louer, loyer à minuit, impayés et expulsion. La migration `…_logement.sql` est appliquée en production.
- Plan des rues de la cité sur l'accueil du joueur connecté.
- Modération de base : filtre des noms, blocage, signalement et file des modérateurs. La migration `…_moderation.sql` est appliquée en production.
- Page de présentation publique, avec avertissement 18+ et NSFW.
- Demandes de service à accepter ou refuser ; « Travail » clignote quand une demande attend.
- La migration `…_economie.sql` et `…_demandes.sql` sont appliquées en production.
- Les migrations `…_personnages.sql` et `…_besoins.sql` sont appliquées en production depuis le 30 novembre 2026.

### P0 (en cours)

- Écran 18+, inscription, vérification de l'e-mail, connexion et déconnexion. Parcours testé sur le projet Supabase le 30 novembre 2026.
- Accueil vide, menu, et thèmes clair, sombre ou système, sur mobile et ordinateur.
- Comptes, rôles, réglages du jeu et journal d'audit, protégés par RLS. Migration, seed, réglages Auth et fonction de test `health` envoyés en production le 30 novembre 2026, sans Docker.
