# Stance

**Stance** est une plateforme IA dédiée à l'analyse RH, pensée pour aider les équipes RH à anticiper les risques d'attrition et à accéder facilement à leurs données. Elle combine un dashboard analytique (heatmap d'attrition par région/secteur, KPIs exécutifs) et **Ask Stance**, un assistant conversationnel qui répond aux questions RH en langage naturel à partir des données de l'entreprise.

Projet développé en solo, du cadrage métier à l'architecture technique — stack Node.js/Express, module RAG en Python, Airtable comme base de données, déployé sur Vercel.

*Démo en production : [stancehr.com](https://stancehr.com)*

---

Plateforme HR Analytics : dashboard Express/React (`server.js` + `assets/`) et le chatbot Ask Stance.

## Architecture Ask Stance

Le chatbot (`web/src/pages/commun/chat/`) appelle `POST /api/v2/demander`, géré par `lib/ask-stance.js`. Voir « Chiffres : une seule source ».

L'ancien Ask Stance, un RAG en Python (`rag/`, `api/ask.py`), est fermé depuis le 28 décembre 2026 : `/api/ask` et `/api/rag-ask` répondent 410 et la fonction Python n'est plus déployée. Le code et l'index restent dans le dépôt, pour une éventuelle version 2.

## Variables d'environnement — Vercel (Project Settings → Environment Variables)

| Variable | Utilisée par | Description |
|---|---|---|
| `AIRTABLE_API_KEY` | `server.js`, `rag/` | Token Airtable (airtable.com/account) |
| `AIRTABLE_BASE_ID` | `server.js`, `rag/` | ID de la base (`appXXXXXXXXXXXXXX`) |
| `AIRTABLE_EMPLOYEE_TABLE` | `server.js`, `rag/` | Défaut : `Employee Analytics` |
| `AIRTABLE_DEPARTMENT_TABLE` | `server.js`, `rag/` | Défaut : `Department_rollups` |
| `AIRTABLE_EXECUTIVE_TABLE` | `server.js`, `rag/` | Défaut : `Executive_Summaries` |
| `AIRTABLE_STABILITY_TABLE` | `server.js`, `rag/` | Défaut : `Workforce_Stability_Snapshots` |
| `ANTHROPIC_API_KEY` | `server.js` | Chatbot Ask Stance et synthèse quotidienne |
| `ANTHROPIC_MODEL` | `server.js` | Synthèse quotidienne et import, défaut : `claude-sonnet-5`. Le chatbot utilise toujours `claude-haiku-5-5` |
| `MAKE_CSV_WEBHOOK_URL` | `server.js` | Upload CSV uniquement (`/api/upload`) — n'a plus de rôle dans Ask Stance |
| `AGENTS_N8N_DEPUIS` | `server.js` | Mise en service du workflow N8N (`AAAA-MM-JJ` ou `AAAA-MM-JJTHH:MM:SSZ`). Textes plus anciens ignorés ; absente ou illisible : aucun texte |
| `CRON_SECRET` | `server.js` | Protégeait `/api/snapshot-stability`, fermée depuis le 30/12/2026 |
| `AIRTABLE_TURNOVER_COST_TABLE` | `server.js` | Défaut : `Turnover_Cost_Assumptions` — hypothèse de coût de remplacement pour Cockpit |
| `AIRTABLE_COCKPIT_BRIEFING_TABLE` | `server.js` | Défaut : `Cockpit_Briefings` — cache de la synthèse IA quotidienne de Cockpit |
| `AIRTABLE_MAPPING_TABLE` | `server.js` | Défaut : `Client_Field_Mappings` — mapping de colonnes mémorisé par client |

`RAG_CHROMA_COLLECTION`, `RAG_CHUNK_MAX_CHARS`, `RAG_CHUNK_OVERLAP_CHARS` sont optionnelles (voir `.env.example`) et n'ont besoin d'être définies que si tu changes le comportement de chunking par rapport aux défauts codés dans `rag/config.py`.

## Partage et référencement

L'aperçu LinkedIn et les descriptions pour Google sont dans les fichiers `web/*.html`. L'image `web/public/partage.png` se refait avec `node scripts/image-partage.js`. `robots.txt` et `sitemap.xml` sont dans `web/public/` et servis à la racine.

## Cockpit

`/dashboard` sert le Cockpit (`web/vue-cockpit.html`, `web/src/pages/vue-cockpit/`), avec les styles de l'accueil. Maquette : `docs/cockpit-maquette.html`.

- Tous les chiffres viennent de `GET /api/v2/cockpit`, y compris celui du titre. La page n'affiche que des totaux et reste ouverte à tous.
- « Télécharger la synthèse » ouvre l'impression du navigateur, mise en page sur une feuille A4.
- `/cockpit`, `/employee`, `/v2/dashboard` et `/v2/cockpit` y renvoient.
- L'ancien dashboard et l'ancien Cockpit (`Stance Dashboard.html`, `Stance Cockpit.html`, `assets/dashboard-*`, `assets/cockpit-*`, `web/src/pages/dashboard`, `web/src/pages/cockpit`) restent dans le dépôt, mais aucune adresse ne les sert. Les routes qu'ils utilisaient (`/api/employees`, `/api/departments`, `/api/summary`, `/api/cockpit/*`, `/api/stability-history`) sont fermées : elles répondent 410 (`ADRESSES_FERMEES` dans `server.js`).

## Salariés

`/salaries` (liste) et `/salaries/:numero` (fiche) sont servies par `web/salaries.html` et `web/src/pages/salaries/`. Maquettes : `docs/salaries-maquette.html` et `docs/fiche-maquette.html`.

- Seuil, filtres et nombre de lignes sont dans l'adresse. « Précédent » et « Suivant » suivent la liste filtrée ou, si le salarié n'y est pas, tous les présents.
- Les textes des agents arrivent après la fiche. Sans texte, leur bloc n'est pas affiché.
- Sentinelle : analyse, « Pistes possibles » et « Questions possibles », pour les risques élevés et critiques seulement.
- Ces pages sont publiques, sans contrôle d'accès : à revoir avant d'y mettre de vraies données.

## Chiffres : une seule source

- **Données RH** : `data/ibm-hr.csv`, inclus dans le déploiement mais jamais servi aux visiteurs. **Barème et calculs** : `lib/bareme.js`, utilisé par le serveur et par `scripts/accueil-donnees.js`.
- `GET /api/v2/cockpit` : totaux, niveaux de risque, carte service × ancienneté, présents et risques critiques et élevés par service, taux avec et sans chaque facteur. Aucun salarié désigné, rien sous 20 personnes.
- `GET /api/v2/salaries` : salariés présents, triés par score puis par numéro, avec poste en français, points et raison principale. Sans Airtable.
- `GET /api/v2/salaries/:numero` : la fiche (points, cinq notes et moyenne du service, comparaison Compass), calculée dans `lib/salaries.js`. Sans Airtable. 404 si le numéro est invalide, inconnu ou celui d'un salarié parti.
- `GET /api/v2/salaries/:numero/textes` : textes de Sentinelle et de Compass de ce seul salarié, lus dans la table Airtable `ibm hr` (`AIRTABLE_IBM_TABLE`) et datés d'`AGENTS_N8N_DEPUIS` ou après. Sans cette date, Airtable n'est pas lu. `textesDisponibles` vaut `false` si Airtable ne répond pas en 8 secondes.
- `POST /api/v2/demander` `{ question, precedentes }` (trois questions précédentes au plus) : Ask Stance, dans `lib/ask-stance.js`. Claude (`claude-haiku-5-5`, clé `ANTHROPIC_API_KEY`) traduit la question en calcul, le serveur calcule sur le fichier IBM, Claude rédige, et tout nombre absent du calcul fait refuser la réponse. 15 questions par heure et par visiteur, 300 par jour, comptées en mémoire par instance du serveur. Même logique que le workflow N8N « Ask Stance » : une consigne changée d'un côté est à reporter de l'autre.
- Les lectures Airtable d'affichage sont gardées 15 minutes en mémoire, par instance du serveur.

## Mes données : charger son fichier dans le navigateur

La page `/charger` lit un fichier Excel ou CSV, propose une correspondance des colonnes, puis affiche le Cockpit, la liste et les fiches avec ces chiffres et le même barème que la démo.

- Rien n'est envoyé : lecture et calculs se font dans le navigateur (`lib/import.js`, `lib/calculs.js`, `lib/salaries.js`). Les colonnes choisies restent dans l'onglet (`sessionStorage`).
- Une donnée absente ne donne aucun point, et l'écran annonce le score maximum possible.
- Ask Stance et les textes des agents restent sur la démo.
- Fichier d'exemple : `node scripts/exemple-salaries.js` (entreprise inventée, 420 salariés).

L'import décrit ci-dessous est l'ancien. Il est coupé.

## Import client — mapping de colonnes intelligent

Sentinelle attend en interne le schéma exact du dataset IBM HR Attrition (`Department`, `YearsAtCompany`, `MonthlyIncome`, `OverTime`, `JobSatisfaction`, etc. — liste complète et niveaux obligatoire/recommandé dans `field-schema.js`). Un client dont l'export CSV/Excel utilise d'autres noms de colonnes n'a plus besoin d'être re-câblé à la main :

```
Dépôt fichier (CSV/Excel)
  → POST /api/import/inspect          lit les en-têtes + quelques lignes d'exemple
  → POST /api/import/mapping/suggest  Claude propose une correspondance par colonne
                                       (réutilise le mapping déjà confirmé pour ce
                                       client s'il existe, ne rappelle Claude que sur
                                       les colonnes encore inconnues)
  → écran de validation (assets/import-flow.jsx) — jamais appliqué sans confirmation,
    bloque tant qu'un champ obligatoire n'a pas de correspondance
  → POST /api/import/mapping/confirm  persiste le mapping dans Client_Field_Mappings,
                                       traduit les lignes vers le schéma interne, puis
                                       réutilise le chemin existant /api/upload →
                                       MAKE_CSV_WEBHOOK_URL, inchangé
```

Cette couche ne touche ni au scénario Make ni aux tables Airtable existantes (`Employee Analytics`, `Department_rollups`, `HR_Uploads`) — c'est une traduction en amont. "Client" est aujourd'hui un simple identifiant texte saisi à l'écran d'import (pas un vrai compte/tenant — l'app n'a pas de système d'authentification), qui sert uniquement à retrouver un mapping déjà validé d'un import à l'autre.

Point technique : la lecture des fichiers `.xlsx` utilise le paquet `xlsx`, installé depuis le CDN officiel SheetJS (`cdn.sheetjs.com`) plutôt que depuis npm — la version publiée sur npm a des CVE non corrigées (prototype pollution, ReDoS), SheetJS ne publie ses builds patchés que sur son propre CDN.

## Rafraîchir l'index Ask Stance (après changement de données Airtable)

L'index Chroma n'est **pas** reconstruit à chaque déploiement automatiquement — il faut le régénérer en local puis redéployer :

```bash
pip install -r rag/requirements.txt
python -m rag.cli build-index   # écrit rag/chroma_db/
vercel --prod                   # redéploie avec le nouvel index embarqué
```

## Tests locaux du module RAG

```bash
python -m unittest discover -s rag/tests -p "test_*.py"

# test complet (Airtable + Claude réels, coûte des appels API) :
RAG_RUN_LIVE_TESTS=1 python -m unittest rag.tests.test_pipeline_live
```
