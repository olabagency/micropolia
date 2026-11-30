# Micropolia

Simulation de vie en ligne, réservée aux adultes, dans une cité-État en 2150.

- [roadmap.md](roadmap.md) : phases et critères « Done »
- [DESIGN.md](DESIGN.md) : décisions de conception
- [Maquette](docs/maquettes/micropolia-maquettes.pdf) : référence graphique

**Phase en cours : P0 (Fondations).**

## Démarrer

Il faut Node.js 26 et un projet Supabase **réservé au développement**, dans l'UE et sans données réelles. Docker n'est pas nécessaire.

1. Installe les dépendances : `npm install`
2. Connecte la CLI à ton compte Supabase : `npx supabase login`
3. Dans [supabase/dev-project.json](supabase/dev-project.json), remplace `null` par la référence du projet, entre guillemets : les 20 lettres de son adresse `https://<référence>.supabase.co`. **N'y mets jamais la référence de la production** : ce fichier désigne la base que `reset` peut effacer.
4. Copie `.env.example` en `.env.local`, puis ajoute l'URL et la clé **publique** du projet.
5. Vérifie ce qui sera envoyé : `npm run dev-project -- plan`
6. Prépare le projet Supabase :
   ```bash
   npm run dev-project -- push
   npm run dev-project -- config
   npm run dev-project -- functions
   ```
   `config` affiche les différences et demande une confirmation avant d'écrire.
7. Lance l'app avec `npm run dev`, puis ouvre <http://localhost:5173>. Ce port est fixe, car il fait partie des adresses de retour autorisées par Supabase Auth.

Par défaut, Supabase n'envoie les e-mails qu'aux membres de l'équipe du projet, et en nombre très limité. Pour tester l'inscription, utilise l'adresse d'un membre de cette équipe.

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Lance l'app en local |
| `npm run check` | Lance tout ce que vérifie la CI : format, lint, tests, TypeScript et build |
| `npm test` | Lance les tests, dont SQL et RLS sur PGlite |
| `npm run format` | Met le code en forme |
| `npm run dev-project -- plan` | Liste les migrations à appliquer, sans rien modifier |
| `npm run dev-project -- push` | Applique les migrations et le seed |
| `npm run dev-project -- config` | Envoie les réglages de `supabase/config.jsonc` |
| `npm run dev-project -- functions` | Déploie les Edge Functions avec `--use-api`, sans Docker |
| `npm run dev-project -- types` | Génère les types TypeScript de la base |
| `npm run dev-project -- reset` | **Efface la base de développement**, puis la recrée |

Les commandes `dev-project` refusent de se lancer si le projet de `supabase/dev-project.json` n'est pas celui de `.env.local`. `reset` demande aussi de recopier sa référence.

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
| `scripts/` | Commandes protégées pour le projet de développement |
| `tests/db/` | Tests SQL et RLS sur PGlite |
| `tests/unit/` | Tests de la logique et des contrastes |

PGlite ne reproduit pas tout Supabase. Auth, les Edge Functions et les règles RLS critiques sont aussi vérifiés sur le projet de développement avant la fin de chaque phase.

## Changelog

### P0 (en cours)

- Écran 18+, inscription, vérification de l'e-mail, connexion et déconnexion. Parcours pas encore testé sur un projet Supabase.
- Accueil vide, menu, et thèmes clair, sombre ou système, sur mobile et ordinateur.
- Comptes, rôles, réglages du jeu et journal d'audit, protégés par RLS.
