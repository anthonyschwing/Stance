# CLAUDE.md : Refonte UI de Stance (stancehr.com)

## Contexte

Stance est un copilote RH augmenté par l'IA agentique. Objectif produit : réduire le turnover et éviter la fuite des talents.
Composants : Ask Stance (chatbot RAG), Sentinelle (alertes attrition), Compass (mobilité interne), Cockpit (vue COMEX).
Backend : Node.js/Express, Airtable, Make, Claude API. Ask Stance tourne en fonction serverless Python sur Vercel.

Cette refonte est **uniquement visuelle**. Le produit ne doit plus ressembler à une app "vibecodée". Il doit avoir l'air d'un outil RH sérieux, sobre, crédible devant une DRH ou un COMEX.

## Mise à jour du 24 décembre 2026 (prime sur la suite)

- L'accueil (`/`), le Cockpit (`/dashboard`) les salariés (`/salaries`, `/salaries/:numero`) et la discussion Ask Stance (`web/src/pages/commun/chat/`, posée par `PiedDePage`, donc présente sur toutes les pages) suivent la nouvelle direction : `web/src/pages/accueil/accueil.css`, Schibsted Grotesk, six couleurs, ni ombre, ni dégradé, ni icône décorative, ni libellé en capitales. Pas de shadcn sur ces pages.
- `/cockpit`, `/employee`, `/v2/dashboard` et `/v2/cockpit` renvoient à `/dashboard`. Les anciennes pages restent dans le dépôt sans être servies ; l'étoile de la fiche salarié est dans `web/src/pages/salaries/etoile.tsx`.
- Mes données (`/charger`, `web/src/pages/charger/`) : le fichier d'un visiteur est lu et calculé dans son navigateur (`lib/import.js`, `web/src/pages/commun/importe.ts`), gardé dans `sessionStorage`, jamais envoyé. Ne jamais brancher cette page sur une route du serveur. L'ancien import (`/api/import`, `/api/upload`) reste coupé.
- Les calculs vivent dans `lib/calculs.js` (sans accès disque, partagé avec le navigateur), `lib/bareme.js`, `lib/salaries.js` et `lib/ask-stance.js`. Les règles ci-dessous sur les routes et les calculs valent toujours, sauf demande explicite d'Anthony.

## Mise à jour du 31 décembre 2026 (prime sur tout le reste)

- **Aucune note, aucun score, aucun niveau de risque par salarié**, nulle part : ni écran, ni API, ni Ask Stance. Aucun chiffre sous 20 personnes. Ne pas réintroduire de barème ni de liste de salariés.
- Pages : `/groupes` et `/echange` remplacent `/salaries`. L'étoile (`web/src/pages/echange/etoile.tsx`) est remplie par le salarié, sans total et sans envoi.
- Calculs : `lib/calculs.js`, `lib/groupes.js`, `lib/demo.js`. `lib/bareme.js` et `lib/salaries.js` n'existent plus.
- Les anciennes pages non servies parlent encore de score : ne pas s'en inspirer.

- Ask Stance (`lib/conversation.js`) est un agent, comme Sentinelle et Compass (`lib/agent.js`). On l'ouvre par l'avatar, sur toutes les pages, ou par « Télécharger la synthèse » dans le Cockpit (`#synthese`), qui affiche le tableau de bord sans appeler Claude. Il n'est pas dans le menu, choix d'Anthony. Les règles viennent des documents, les chiffres viennent du calcul.

## Règles absolues

1. **Ne jamais modifier** la logique métier, les routes Express existantes, les appels Airtable/Make/Claude, les noms de champs Airtable, les fonctions serverless. La logique front existante (appels API, états, calculs) est **portée à l'identique** dans `web/`, sans aucun changement de comportement (mêmes endpoints, mêmes payloads, mêmes clés localStorage, mêmes règles de calcul). Si une modification d'UI semble exiger un changement de comportement, s'arrêter et demander.
2. **Une page par session.** Pas de refonte globale en un seul passage.
3. **Avant chaque modification de page**, lister les fichiers qui seront touchés et attendre validation.
4. **Aucune couleur codée en dur** dans les composants : ni hex, ni rgb, ni classes Tailwind de palette brute (bg-purple-500, text-violet-600, from-indigo-500...). Uniquement les tokens sémantiques (bg-background, text-muted-foreground, bg-primary, border-border...).
5. **Composants shadcn d'abord.** Avant de créer un composant custom, vérifier via le MCP shadcn s'il existe un équivalent. Les composants shadcn sont copiés dans le repo : on les modifie au besoin, on ne les réécrit pas.
6. Ne pas supprimer d'ancien code sans l'avoir signalé. Garder le site fonctionnel à chaque étape.

## Phase 0 : vérification de la stack (à faire en premier)

shadcn/ui nécessite React + Tailwind. Avant toute chose :
- Identifier comment le front est servi aujourd'hui (HTML statique servi par Express ? React ? Vite ? Next ?).
- Si le front n'est **pas** en React : ne rien migrer. Rédiger un court plan proposant d'isoler le front dans un dossier `web/` (Vite + React + TypeScript + Tailwind v4 + shadcn), qui consomme les routes Express existantes comme API. Attendre validation.
- Produire un audit de dette visuelle : nombre de couleurs codées en dur, gradients, ombres custom, polices utilisées, par fichier. Format liste, pas de tableau.

### Résultat de la Phase 0 (validé le 2026-11-17)

- Front actuel : React 18 UMD + Babel standalone dans le navigateur, CSS écrit à la main (`assets/*.css`), pas de Tailwind, pas de bundler. Landing et sign-in en HTML/JS vanilla.
- Dette visuelle (ordre de grandeur) : ~270 hex, ~600 rgba, ~130 gradients, ~125 ombres, ~65 blur. Foyers principaux : `assets/dashboard.css`, `assets/humind.css`, `assets/theme-light.css`, `assets/polish.css`, `signin.html`.

## Décisions d'architecture (validées)

- **Nouveau front isolé dans `web/`** : Vite + React + TypeScript + Tailwind v4 + shadcn. Il consomme les routes Express existantes comme API (`/api/*`), et `/api/rag-ask` (Python) doit continuer de fonctionner.
- **Routes de prévisualisation** : le build `web/dist` est servi sur `/v2`, `/v2/sign-in`, `/v2/dashboard`, `/v2/cockpit`. Les routes actuelles (`/`, `/sign-in`, `/dashboard`, `/cockpit`) restent **inchangées** jusqu'à validation de chaque page. La bascule d'une route se fait page par page, avec validation explicite.
- Modifications de `server.js` et `vercel.json` autorisées **uniquement** pour servir `web/dist` sur ces routes `/v2`.

## Direction artistique

### Ce qu'on bannit (signaux "AI slop")
- Dégradés violet/bleu/rose en fond, sur les boutons, sur les titres (texte en gradient interdit).
- Glassmorphism, flous d'arrière-plan décoratifs, halos lumineux, "glow" autour des cartes.
- Emojis dans l'interface. Icônes décoratives dans chaque titre de carte.
- Ombres fortes et colorées. Rayons de bordure énormes (pas de rounded-3xl partout).
- Badges "AI-powered", étincelles, icônes de baguette magique.
- Titres de landing génériques ("Révolutionnez vos RH grâce à l'IA").
- Grilles de 3 cartes identiques icône + titre + paragraphe, répétées.
- Animations gratuites (fade-in sur chaque bloc au scroll).

### Ce qu'on vise
- Référence de ton : outils B2B sobres et denses en information (type Linear, Stripe Dashboard, Attio). Interface calme, la donnée est la vedette.
- **Neutres d'abord.** 90 % de l'interface en échelle de gris légèrement chaude. La couleur de marque est un accent rare : action principale, état actif, focus.
- **Une seule couleur de marque**, dérivée du violet du logo mais désaturée et assombrie pour rester sérieuse.
- **Couleurs sémantiques réservées aux données** : le rouge, l'orange et le vert servent uniquement aux niveaux de risque (Critical, High, Medium, Low). Jamais en décoration.
- Le logo garde son identité (barres violettes, point doré). Le dégradé vit **dans le logo uniquement**, jamais dans l'UI.

### Tokens proposés (à valider, en OKLCH dans globals.css)

Mode clair :
- --background : oklch(0.99 0.002 90)
- --foreground : oklch(0.21 0.01 270)
- --card : oklch(1 0 0)
- --muted : oklch(0.965 0.003 90)
- --muted-foreground : oklch(0.50 0.01 270)
- --border : oklch(0.91 0.004 90)
- --primary : oklch(0.42 0.12 285) (violet profond désaturé)
- --primary-foreground : oklch(0.99 0 0)
- --ring : oklch(0.42 0.12 285)
- --radius : 0.5rem

Couleurs de risque (tokens dédiés) :
- --risk-critical : oklch(0.55 0.19 27)
- --risk-high : oklch(0.68 0.15 55)
- --risk-medium : oklch(0.80 0.12 90)
- --risk-low : oklch(0.62 0.11 155)

Prévoir les équivalents `.dark`. Vérifier le contraste AA (4.5:1 pour le texte) sur chaque paire fond/texte.

### Typographie
- **Wordmark : Sora 800**, uniquement pour le logo texte (exception unique au « pas de 800 »). Outfit est abandonnée.
- **Interface : IBM Plex Sans.** Chiffres tabulaires (`tabular-nums`) sur tous les KPI, scores et tableaux.
- **JetBrains Mono** réservée aux identifiants et valeurs techniques (ID collaborateur, clés, codes). Plus aucune étiquette, eyebrow ou label de section en mono.
- Échelle restreinte : 12, 14, 16, 20, 24, 32 px. Poids 400, 500, 600. Pas de 800 dans l'UI.

### Mise en page
- Espacements sur la grille Tailwind (multiples de 4). Pas de valeurs arbitraires du type p-[13px].
- Cartes : bordure fine, pas d'ombre ou ombre très légère (shadow-sm max).
- Densité adaptée au métier : tableaux et listes lisibles, pas d'espaces vides décoratifs.

## Ordre de migration

1. Tokens : globals.css, police, configuration shadcn (components.json).
2. Primitives : Button, Card, Badge, Input, Table, Tabs, Dialog, Tooltip.
3. Composant `RiskBadge` unique, utilisé partout pour les niveaux de risque.
4. Landing page.
5. Login / onboarding.
6. Vue RH (fiches collaborateurs, Sentinelle).
7. Ask Stance (interface de chat).
8. Compass.
9. Cockpit (vue COMEX) : KPI agrégés, jauges, heatmap attrition.

Pour les graphiques (jauges, heatmap) : utiliser les composants Chart de shadcn (Recharts) avec les tokens, pas de palette par défaut de la librairie.

## Méthode de travail

- Commencer chaque session par relire ce fichier et l'audit de dette visuelle.
- Après chaque page migrée : lancer le site, prendre une capture desktop et mobile, comparer avec les règles "Ce qu'on bannit", corriger, puis faire un commit dédié.
- Messages de commit : `ui(<page>): <changement>`.
- Signaler toute incohérence de design rencontrée ailleurs dans le code, sans la corriger hors périmètre.

## Outils

- Skill shadcn officiel : `npx skills add https://github.com/shadcn/ui/tree/main/skills/shadcn --skill shadcn`
- MCP shadcn : `npx shadcn@latest mcp init --client claude`
- Choix de modèle : Sonnet pour la migration mécanique, Opus pour les décisions de design et l'audit.

## Définition de "terminé" pour une page

- Zéro couleur codée en dur, zéro gradient hors logo.
- Uniquement des composants shadcn ou des composants construits à partir d'eux.
- Contraste AA respecté.
- Responsive vérifié (375 px et 1440 px).
- Aucune régression fonctionnelle (formulaires, appels API, chat).
