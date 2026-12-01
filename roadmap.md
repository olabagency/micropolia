# Micropolia — Roadmap de développement

Jeu de simulation de vie en ligne, persistant et multijoueur. Cité-État futuriste (2150), navigateur desktop + mobile, public 18+. Stack React + Supabase. Voir les décisions de conception dans `DESIGN.md` (créé en P0).

Ce document est la feuille de route de construction. Il découpe le projet en phases livrables. **On n'ouvre jamais une phase tant que la précédente n'est pas « Done ».** Les estimations de taille (S / M / L / XL) sont relatives, à convertir en dates selon l'équipe.

---

## 0. North Star & principes non négociables

**Vision :** une cité vivante où l'on part de presque rien pour devenir **riche et influent** : métiers, affaires entre joueurs, entreprises, réputation, presse et pouvoir politique. La mort et l'héritage (**Mémoire héritée**) prolongent la partie, sans être l'argument mis en avant.

Principes qui guident chaque décision (valables à toutes les phases) :

- **Serveur-autoritaire :** le client React n'écrit jamais l'état critique. Toute valeur/jugement passe par une RPC Postgres ou Edge Function validée. RLS active sur toutes les tables.
- **Pas de pay-to-win :** premium = confort/cosmétique uniquement, zéro loot box, zéro hasard payant.
- **Data-driven :** lois, métiers, objectifs, événements, PNJ, paramètres de temps = données, pas du code en dur.
- **Sécurité & modération by design :** 18+, RGPD/CNIL, Trust & Safety pensés dès le départ, pas après.
- **IA encadrée :** l'IA génère du texte d'ambiance et du comportement de figuration à partir de faits déjà validés ; elle ne crée, ne juge, ni ne décide aucun fait de jeu.
- **Pas de chat en ligne :** aucune discussion instantanée, publique ou privée. Les joueurs échangent par commentaires de profil (P1), puis par messagerie différée et interactions (P4).
- **Livraison incrémentale :** chaque phase démarre, se teste, se commit. Jamais de big bang.

## Vue d'ensemble des phases

| Phase | Nom | Objectif | Taille | Dépend de |
|---|---|---|---|---|
| **P0** | Fondations | Socle technique + auth 18+ | M | — |
| **P1** | MVP d'une vie | Une vie jouable de bout en bout | XL | P0 |
| **P2** | Fortune & entreprises | Métiers, sociétés, marché, classements | XL | P1 |
| **P3** | Mort & héritage | La fortune et le nom se transmettent | L | P1, P2 |
| **P4** | Social, interactions & presse | Tissu social + info-guerre | L | P1, P2, P3 |
| **P5** | Justice & crime | Preuves, factions, tribunal | L | P2, P3, P4 |
| **P6** | Politique & lois | Élections + lois data-driven | L | P2, P4, P5 |
| **P7** | Live, modération & monétisation | Prêt pour l'ouverture publique | L | toutes |

**Transversal continu :** Sécurité & conformité · Trust & Safety · Tests/CI · Observabilité · Équilibrage économique (voir [§Transversal](#transversal-continu-toutes-phases)).

---

## P0 — Fondations

**Taille : M**

**Objectif :** un socle propre sur lequel tout se branche, et une inscription sécurisée avec porte 18+.

### Périmètre / tâches

- Repo, conventions, lint/format, TypeScript strict, CI de base.
- Développement **sans Docker ni autre moteur de conteneurs** : app React en local, connectée à l'unique projet Supabase, celui de **production** (région UE). Il n'y a pas de projet de développement séparé.
- Première vérification de P0 : appliquer les migrations et déployer une Edge Function sans Docker. Si la Supabase CLI ne le permet pas, utiliser un script Node pour les migrations et l'API de gestion ou le tableau de bord Supabase pour les fonctions.
- Migrations SQL et seed versionnés. Aucune commande du projet ne remet la base à zéro. Chaque envoi en production est d'abord simulé, puis confirmé avec la référence du projet.
- Tests SQL et RLS en local avec PGlite (Postgres dans Node). Auth, Realtime, `pg_cron` et Edge Functions sont testés sur le projet Supabase, uniquement avec des comptes de test supprimés ensuite.
- Première migration SQL + RLS activée sur toutes les tables (par défaut : tout refusé).
- App React + Vite (ou Next.js si SSR justifié), routing, client Supabase, TanStack Query, i18n FR.
- Supabase Auth : inscription e-mail + vérification + connexion ; porte d'âge 18+.
- Design system à tokens de couleur (§DA), thème clair/sombre, layout mobile-first.
- Squelette de navigation (shell d'app) + page d'accueil vide.

### Definition of Done

- [x] En suivant le README, `npm run dev` lance l'app en local, connectée au projet Supabase ; aucune étape n'utilise Docker.
- [x] Les migrations et le seed créent la base depuis zéro sur PGlite et sont appliqués au projet Supabase, et une Edge Function de test est déployée, le tout sans Docker.
- [x] Un utilisateur peut s'inscrire (18+), vérifier son e-mail, se connecter/déconnecter.
- [x] RLS active partout ; aucune table en accès libre en écriture.
- [x] CI verte sans conteneur (lint + build + migrations et tests SQL/RLS sur PGlite).
- [x] Thème clair/sombre fonctionnel sur mobile et desktop.

---

## P1 — MVP d'une vie

**Taille : XL**

**Objectif :** un joueur peut vivre une vie minimale et croiser d'autres joueurs. C'est la phase qui valide le fun de base.

> **Ouverture anticipée (30 novembre 2026) :** à la demande du porteur du projet, la création de personnage commence avant la CI sur GitHub, dernier critère ouvert de P0, reportée à plus tard.

### Périmètre / tâches

- Création de personnage + éditeur d'avatar basique (couches SVG).
- Besoins vitaux (énergie, satiété, hygiène, moral, santé) + tick serveur (`pg_cron` / Edge Function planifiée) : temps, vieillissement, dégradation. Des besoins trop bas bloquent certaines actions.
- Monnaie courante + métiers : salaire automatique chaque jour à minuit et vente d'un service aux autres citoyens (validés serveur) ; boutique PNJ de base.
- Logement locatif basique (abri + loyer).
- Place publique + présence en ligne, sans chat. **Fait (1er décembre 2026) avec un signal de présence toutes les minutes** (est connecté qui l'a envoyé il y a moins d'une heure), à la place de Supabase Realtime Presence : il respecte les blocages et les masquages côté serveur et fonctionne en mode local. Chaque ligne mène au profil du joueur et à sa page métier (services et présentation éditable depuis « Mon boulot »).
- Profil public du personnage et éditeur : avatar, bannière prédéfinie, humeur et présentation mise en forme ; brouillon, aperçu, puis publication. Contenu structuré, sans HTML libre ni image importée (images possibles à partir de P2, après modération). Les données de jeu (niveau, métier, réputation…) viennent du serveur et ne sont pas modifiables.
- Commentaires de profil : chaque commentaire reste en attente jusqu'à la décision du joueur qui possède le profil. Ce joueur peut l'approuver, le refuser ou le supprimer ensuite, bloquer son auteur et fermer les commentaires. L'auteur peut supprimer ses propres commentaires.
- Modération de base : filtrage des profils et des commentaires côté serveur, signalement, blocage et limite d'envoi ; file minimale pour les modérateurs, qui peuvent masquer ou rétablir un contenu (décisions journalisées). L'accord du joueur ne remplace jamais les règles de la cité.
- Service d'envoi d'e-mails (SMTP) configuré avant le premier test par une personne extérieure à l'équipe du projet Supabase.
- Objectifs d'onboarding + niveaux de citoyenneté. **Fait (1er décembre 2026)** : 7 objectifs (métier, argent, logement, achat, service vendu, profil publié, commentaire) validés par le serveur d'après les actes du joueur, 4 rangs (Nouveau venu, Résident, Citoyen, Notable). Les points ne donnent pas d'argent. Reste le test d'un joueur extérieur.
- Citoyens PNJ IA de base (densité réglable) pour que la cité ne soit jamais vide.

### Definition of Done

- [ ] S'inscrire → créer un perso → gagner de l'argent → se loger → voir d'autres joueurs et des PNJ en ligne → personnaliser et publier son profil → commenter celui d'un autre joueur.
- [ ] Le temps avance tout seul (tick) et dégrade les besoins ; des besoins trop bas bloquent certaines actions, sans coma ni mort (arrivent en P3).
- [ ] Seule la version publiée et filtrée d'un profil est visible par les autres ; son brouillon reste privé et ses données de jeu ne sont pas modifiables.
- [ ] Un commentaire n'est public qu'après le filtrage serveur et l'accord du joueur qui possède le profil ; un joueur bloqué ne peut plus commenter (règles testées côté serveur, RLS comprise).
- [ ] Un profil ou un commentaire peut être signalé ; un modérateur peut le masquer ou le rétablir, et sa décision est journalisée.
- [ ] Toutes les actions à valeur passent par le serveur (aucune écriture critique côté client).
- [ ] Onboarding guidé testé par un joueur n'ayant jamais vu le jeu.

---

## P2 — Fortune & entreprises

**Taille : XL**

**Objectif :** faire fortune et peser sur la cité, dans une économie équilibrée (pas d'hyperinflation).

### Périmètre / tâches

- Études → diplômes → arbre de métiers (data-driven).
- Sociétés : création, embauche de joueurs, production/vente.
- Banque : compte, épargne, prêts/dettes (la transmission des dettes arrive en P3).
- Marché d'objets créés par les joueurs (UGC) + modération d'images (auto + file humaine).
- Puits monétaires (money sinks) : taxes, frais, loyers, entretien & péremption/usure + tableau de bord macro (masse monétaire, prix moyens), leviers data-driven.
- Contrats & serments applicables par le moteur (prêts, baux, contrats de travail) — exécutés au tick.
- Mariage et divorce sous forme de contrats (régime des biens ; l'héritage arrive en P3).
- Classements publics de richesse et d'influence.

### Definition of Done

- [ ] Les classements de richesse et d'influence sont calculés par le serveur et visibles par les joueurs.
- [ ] Chaque flux qui crée de l'argent a un contrepoids qui en retire (sinks mesurés sur le dashboard macro).
- [ ] Un prêt non remboursé déclenche des conséquences serveur (saisie, pénalités).
- [ ] L'UGC uploadé ne s'affiche jamais sans passer la modération.
- [ ] Un contrat rompu applique ses pénalités automatiquement.
- [ ] Un mariage et un divorce appliquent le régime des biens.

---

## P3 — Mort & héritage

**Taille : L**

**Objectif :** la fortune, le nom et les affaires survivent au personnage.

### Périmètre / tâches

- États vivant / coma / fantôme ; cimetière public (recueillement, hommages).
- Mort par négligence : seules les périodes de jeu actif comptent ; l'absence seule ne provoque ni coma ni mort par négligence.
- Modèle de données `MemoryFragment` (type, contenu, provenance, propriétaire, cessibilité, péremption).
- Succession automatique au tick + testament (désigner les légataires).
- Premiers fragments : compétence (bonus narratif/d'apprentissage, pas de puissance brute) + secret (info vérifiable rattachée à un événement réel). Première source de secrets : les loyers impayés enregistrés par le serveur ; les crimes s'y ajoutent en P5.
- Filiation et adoption, pour désigner des héritiers et construire les lignées.
- Chroniques narratives générées par IA à la mort (texte d'ambiance à partir des faits enregistrés).
- Dettes transmises à l'héritier, succession selon les régimes de mariage (§P2) et première version du Marché de la mémoire (échange de fragments/secrets).
- Lignée / arbre généalogique persistant + classement des dynasties (longévité, influence, patrimoine transmis).

### Definition of Done

- [ ] Un personnage peut mourir, devenir fantôme, et son héritier recueille des fragments.
- [ ] La négligence peut mener au coma puis à la mort, mais jamais à cause de l'absence seule.
- [ ] Un lien de filiation ou d'adoption apparaît dans l'arbre généalogique et peut servir à une succession.
- [ ] Un secret créé par un acte réel (ex. loyer impayé) est stockable, cessible et traçable.
- [ ] La chronique IA s'écrit à partir des faits et passe la modération ; aucun fait inventé.
- [ ] Une dette non éteinte passe à l'héritier, et la succession tient compte du conjoint.
- [ ] Le classement des dynasties reflète réellement la transmission entre générations.

---

## P4 — Social, interactions & presse

**Taille : L**

**Objectif :** le tissu social qui retient les joueurs, et la couche d'information.

### Périmètre / tâches

- Messagerie interne différée (boîte aux lettres), sans chat ni indicateur de présence ou de saisie.
- Set d'interactions expressives amicales et hostiles, extensible, avec consentement / blocage / zones refuges / cooldowns. **Gestes amicaux livrés en avance en P1 (1er décembre 2026)** : coucou, câlin, bisou, tope-là, applaudir, avec refus du destinataire, blocage, délais et plafond quotidien ; les gestes hostiles et les zones refuges restent à faire.
- Amis, carnet, visites de profil ; option pour réserver les commentaires de profil (P1) à ses amis.
- Journal de bord (alimente les souvenirs narratifs §P3). **Livré en avance en P1 (1er décembre 2026)** : faits écrits par le serveur, notes privées, filtres et pagination ; voir DESIGN.md. Les événements de la mort, des amis et de la presse s'y ajouteront avec leurs phases.
- Presse & information (§info-guerre) : journal de la cité, articles joueurs, actualités automatiques par IA ; droit de réponse.
- Premier back-office de modération, qui prolonge les outils de P1.

### Definition of Done

- [ ] Les interactions hostiles sont bornées (consentement/blocage/cooldown) — pas de spirale de harcèlement.
- [ ] Un article de presse peut publier un secret et affecter la réputation (procès en P5, élections en P6).
- [ ] Les modérateurs disposent d'une file de signalements et d'actions de sanction.

---

## P5 — Justice & crime

**Taille : L**

**Objectif :** l'opposition structurante pègre ⇄ forces de l'ordre, avec de vraies preuves.

### Périmètre / tâches

- Factions / clans de la pègre (adhésion, hiérarchie, territoires).
- Actes illicites : vol, agression, extorsion, racket, vol de fragments de mémoire.
- Coûts et amendes des actes illicites, intégrés aux puits monétaires et au dashboard macro de P2.
- Système de preuves vérifiées serveur (horodatées, non déclarées par le client).
- Commissariat (plaintes) → ministère public (poursuites) → tribunal (avocat/procureur/juge = rôles joueurs) → peines (amendes, prison temporaire).
- Les secrets/fragments servent de pièces à conviction ; liens avec la presse (§P4) et les contrats (§P2).

### Definition of Done

- [ ] Un délit laisse une trace exploitable ; une preuve est validée serveur, jamais par le client.
- [ ] Un procès peut se tenir avec des joueurs dans les rôles et aboutir à une peine appliquée par le moteur.
- [ ] Un secret publié dans la presse peut influencer un procès ; seule une preuve validée par le serveur est recevable.
- [ ] Les coûts et amendes des actes illicites retirent de l'argent et apparaissent sur le dashboard macro.
- [ ] Le crime est tentant mais risqué (équilibrage vérifié), jamais la stratégie dominante.

---

## P6 — Politique & lois

**Taille : L**

**Objectif :** la cité se gouverne elle-même, et les lois changent vraiment les règles.

### Périmètre / tâches

- Élections : candidatures, campagnes, votes des joueurs, mandats, gouvernement/présidence.
- Assemblée & lois : rédaction + vote ; une loi votée = entrée de configuration appliquée par le moteur (taxes, interdits, aides, accès aux métiers…).
- Impact concret sur économie (§P2), justice (§P5) et contrats (§P2).

### Definition of Done

- [ ] Une élection complète peut se dérouler (candidature → vote → résultat → mandat).
- [ ] Un secret publié dans la presse peut influencer une élection via la réputation des candidats, sans modifier directement les votes.
- [ ] Une loi votée modifie réellement et sans redéploiement un paramètre du jeu (ex. taux de taxe).
- [ ] Les effets d'une loi sont visibles sur le dashboard macro.

---

## P7 — Live, modération & monétisation

**Taille : L**

**Objectif :** rendre le monde vivant dans la durée et prêt pour l'ouverture publique.

### Périmètre / tâches

- Événements saisonniers + calendrier in-game (scrutins, braderies, événements limités).
- Abonnement premium (cosmétique/confort) via Stripe + webhooks, feature-flag off par défaut.
- Back-office de modération complet + rôles modérateurs humains (amorcé en P4).
- Durcissement sécurité, charge/scaling (limites Supabase Realtime, coûts, connexions), observabilité.

### Definition of Done — PORTE GO / NO-GO AVANT OUVERTURE PUBLIQUE

- [ ] Trust & Safety opérationnel : humains + outils + procédures de sanction.
- [ ] Conformité légale validée : robustesse 18+, CGU, confidentialité, RGPD/CNIL, rétention des données.
- [ ] Budget IA plafonné et surveillé ; modération du contenu généré active.
- [ ] Tests de charge passés sur la cible de population plafonnée.
- [ ] Plan de lancement : bêta sur invitation, une cité close, population plafonnée (pas d'ouverture grand public d'emblée).

---

## Transversal (continu, toutes phases)

### Sécurité & conformité

- RLS partout ; `service_role key` uniquement côté Edge Functions.
- Validation/sanitation serveur de tout input ; anti-XSS sur l'UGC ; rate-limiting sur les RPC.
- Journal d'audit (`audit_log`) des actions sensibles (transferts, preuves, votes, successions).
- RGPD : consentement cookies, minimisation, droit à l'effacement, empreinte d'appareil proportionnée et documentée.

### Trust & Safety

Démarre en P1 avec les profils et leurs commentaires (filtrage, accord du joueur pour les commentaires, signalement, blocage, file minimale) ; s'étend en P4 avec le back-office ; devient bloquant en P7.

### Tests / CI

Unitaires sur la logique (SQL/RPC : économie, succession, lois, preuves) + tests des politiques RLS + e2e (Playwright) sur les parcours clés.

Sans Docker : la CI applique les migrations et lance les tests SQL/RLS sur PGlite. PGlite ne reproduit pas tout Supabase : Auth, Realtime, `pg_cron`, les Edge Functions et les règles RLS critiques sont donc aussi vérifiés sur le projet Supabase (production) avant de terminer chaque phase, avec des comptes de test supprimés ensuite et sans toucher aux données des joueurs. Une migration déjà appliquée n'est jamais modifiée : on en ajoute une nouvelle. Avant toute migration qui modifie ou supprime des données, vérifier qu'une sauvegarde peut être restaurée. La logique des Edge Functions est isolée dans des modules TypeScript testables sans déploiement.

### Observabilité

Logs Edge Functions, métriques, alertes sur le tick et sur l'économie.

### Équilibrage économique

Dashboard macro suivi en continu dès P2 ; leviers data-driven.

---

## Risques & parades

| Risque | Impact | Parade |
|---|---|---|
| Monde vide au lancement (cold-start) | Mortel pour un MMO social | PNJ IA (P1), bêta sur invitation, population plafonnée, cité unique |
| Hyperinflation de l'économie joueur | Économie cassée en semaines | Money sinks + dashboard macro dès P2 |
| Toxicité / harcèlement (18+, interactions hostiles) | Communauté + risque légal | Signalement/blocage/filtrage (P1), consentement/cooldowns + back-office (P4), T&S humain complet (P7) |
| Triche (client qui écrit l'état) | Jeu injouable | Serveur-autoritaire + RLS dès P0 |
| Dérive des coûts IA | Budget | Appels serveur only, cache, quotas, budget plafonné |
| Exposition légale (mineurs, UGC, paiements) | Projet à l'arrêt | Porte 18+ robuste, modération, conformité = go/no-go P7 |
| Scope trop large | Jamais livré | Phases strictes, MVP minimal, « Done » avant de continuer |

## Métriques à suivre (dès qu'il y a des joueurs)

- **Rétention** D1 / D7 / D30 ; sessions par jour.
- **Santé économique :** masse monétaire, inflation, ratio création/destruction d'argent.
- **Vitalité du monde :** joueurs en ligne concurrents, % PNJ vs réels, événements du monde par jour.
- **Dynasties :** nombre de générations transmises, fragments échangés.
- **Safety :** signalements, délai de traitement, taux de sanction.

---

## Comment utiliser cette roadmap

- Déposer ce fichier à la racine du repo (`roadmap.md`).
- Tenir à jour un `DESIGN.md` pour les décisions chiffrées (ratio de temps, arbre de métiers, barème de justice, schéma des fragments, palette par domaine).
- Transformer chaque phase en tickets/issues ; cocher les « Definition of Done ».
- Ne pas ouvrir une phase tant que la précédente n'est pas « Done ».
