# Stance

**Stance** aide les équipes RH et les managers à voir dans quels groupes les salariés partent le plus, à comprendre ce qui pèse, puis à construire un plan avec chacun. Il ne note et ne classe aucun salarié. **Ask Stance** répond aux questions en langage naturel, à partir de totaux.

Projet développé en solo, du cadrage métier à la technique : Node.js/Express, React, API Claude, déployé sur Vercel.

*Démo en production : [stancehr.com](https://stancehr.com)*

---

Plateforme HR Analytics : dashboard Express/React (`server.js` + `assets/`) et le chatbot Ask Stance.

## Architecture Ask Stance

L'agent (`lib/conversation.js`, écran dans `web/src/pages/commun/chat/`) répond à `POST /api/v2/demander`. Voir « Chiffres : une seule source ».

L'ancien Ask Stance, un RAG en Python (`rag/`, `api/ask.py`), est fermé depuis le 28 décembre 2026 : `/api/ask` et `/api/rag-ask` répondent 410 et la fonction Python n'est plus déployée. Le code et l'index restent dans le dépôt, pour une éventuelle version 2.

## Variables d'environnement — Vercel (Project Settings → Environment Variables)

| Variable | Utilisée par | Description |
|---|---|---|
| `AIRTABLE_API_KEY` | `server.js`, `rag/` | Token Airtable (airtable.com/account) |
| `AIRTABLE_BASE_ID` | `server.js`, `rag/` | ID de la base (`appXXXXXXXXXXXXXX`) |
| `AIRTABLE_EMPLOYEE_TABLE` | `server.js`, `rag/` | Défaut : `Employee Analytics` |
| `AIRTABLE_DEPARTMENT_TABLE` | `server.js`, `rag/` | Défaut : `Department_rollups` |
| `AIRTABLE_EXECUTIVE_TABLE` | `server.js`, `rag/` | Défaut : `Executive_Summaries` |
| `ANTHROPIC_API_KEY` | `server.js` | Ask Stance |
| `ANTHROPIC_MODEL` | `server.js` | Import coupé, défaut : `claude-sonnet-5`. Le chatbot utilise toujours `claude-haiku-5-5` |
| `MAKE_CSV_WEBHOOK_URL` | `server.js` | Upload CSV uniquement (`/api/upload`) — n'a plus de rôle dans Ask Stance |
| `AIRTABLE_MAPPING_TABLE` | `server.js` | Défaut : `Client_Field_Mappings` — mapping de colonnes mémorisé par client |

`RAG_CHROMA_COLLECTION`, `RAG_CHUNK_MAX_CHARS`, `RAG_CHUNK_OVERLAP_CHARS` sont optionnelles (voir `.env.example`) et n'ont besoin d'être définies que si tu changes le comportement de chunking par rapport aux défauts codés dans `rag/config.py`.

## Partage et référencement

L'aperçu LinkedIn et les descriptions pour Google sont dans les fichiers `web/*.html`. L'image `web/public/partage.png` se refait avec `node scripts/image-partage.js`. `robots.txt` et `sitemap.xml` sont dans `web/public/` et servis à la racine.

## Cockpit

`/dashboard` sert le Cockpit (`web/vue-cockpit.html`, `web/src/pages/vue-cockpit/`), avec les styles de l'accueil.

C'est un rapport complet dès l'ouverture : quatre filtres, les chiffres clés et trois graphiques (quatre avec des dates). « Voir le détail » en ajoute trois. Un clic sur un graphique filtre les autres. Si le fichier donne les dates de départ, une courbe des départs mois par mois s'ajoute ; le fichier IBM n'en a pas. Tout est calculé par `lib/rapport.js`, sur le serveur pour la démo (`GET /api/v2/rapport?service=Sales&anciennete=0-2`) et dans le navigateur pour le fichier d'un visiteur. Sous 20 personnes, aucun chiffre n'est rendu.

- La page n'affiche que des totaux de groupes et reste ouverte à tous. `GET /api/v2/cockpit` donne les mêmes chiffres sans filtre : les tests comparent les deux calculs.
- « Télécharger la synthèse » ouvre Ask Stance. Avec le fichier d'un visiteur, le rapport s'imprime sur une feuille A4.
- `/cockpit`, `/employee`, `/v2/dashboard` et `/v2/cockpit` y renvoient.
- L'ancien dashboard et l'ancien Cockpit (`Stance Dashboard.html`, `Stance Cockpit.html`, `assets/dashboard-*`, `assets/cockpit-*`, `web/src/pages/dashboard`, `web/src/pages/cockpit`) restent dans le dépôt, mais aucune adresse ne les sert. Les routes qu'ils utilisaient (`/api/employees`, `/api/departments`, `/api/summary`, `/api/cockpit/*`, `/api/stability-history`) sont fermées : elles répondent 410 (`ADRESSES_FERMEES` dans `server.js`).

## Groupes et Échange

Depuis le 31 décembre 2026, aucun salarié n'a de score ni de fiche. `/salaries` renvoie à `/groupes`, et `/api/v2/salaries` répond 410.

- `/groupes` et `/groupes/:cle` (`web/src/pages/groupes/`) : un groupe est un service et une tranche d'ancienneté, 20 personnes au moins. Part de départs, facteurs avec et sans, « Et si on agissait ? », pistes écrites à l'avance.
- `/echange` et `/echange?groupe=:cle` (`web/src/pages/echange/`) : l'invitation à copier, la même pour tout le groupe, l'étoile que le salarié remplit lui-même, les questions, une base de plan et les parcours de Compass. Rien n'est enregistré ni envoyé, aucun total n'est calculé.

## Chiffres : une seule source

- **Données RH** : `data/ibm-hr.csv`, inclus dans le déploiement mais jamais servi aux visiteurs. **Calculs** : `lib/calculs.js` et `lib/groupes.js`, partagés avec le navigateur ; lecture du fichier dans `lib/demo.js`.
- `GET /api/v2/cockpit` : totaux, carte service × ancienneté, départs par service, taux avec et sans chaque facteur.
- `GET /api/v2/groupes` : les groupes, leurs facteurs et la simulation.
- `GET /api/v2/parcours` : valeurs du milieu d'un niveau de poste au suivant, par service.
- Nulle part un salarié seul, ni un chiffre sous 20 personnes.
- `POST /api/v2/demander` `{ question, echanges, tableau }` : Ask Stance, l'agent de la conversation (`lib/conversation.js`). Il choisit ses outils : deux calculs (`lib/outils.js`, communs avec Sentinelle), une recherche dans les documents fictifs (`lib/documents.js`, recherche par mots BM25, sans index à reconstruire) et la construction d'un tableau de bord (`lib/tableau.js`). Réponse en NDJSON, une ligne par étape. Refusés par le code : un nombre absent des calculs, une durée absente des extraits, une source inconnue. 25 demandes par heure et par visiteur, 300 par jour, comptées en mémoire par instance du serveur.
- `POST /api/v2/tableau` `{ groupe, graphiques }` : le tableau de bord, recalculé à chaque clic, sans appel à Claude. Un groupe de moins de 20 personnes est réuni à son voisin : dans un graphique, la somme des barres redonne toujours le total, donc rien ne se retrouve par soustraction. En croisant plusieurs écrans, une déduction reste possible.
- `GET /api/v2/documents` : les documents fictifs, pour ouvrir l'extrait cité.

## Les agents : Sentinelle et Compass

Un agent, c'est un but, des outils et une boucle. Le moteur est dans `lib/agent.js` : Claude choisit un outil, le code calcule, Claude lit le résultat et décide de la suite. Réponse en NDJSON : une ligne par étape, puis la conclusion.

- **Sentinelle** : `POST /api/v2/enqueter` `{ groupe? }`, `lib/sentinelle.js`. Outils : `comparer_groupes`, `tester_conditions`, `conclure`.
- **Compass** : `POST /api/v2/orienter` `{ poste, souhait }`, `lib/compass.js`. Outils : `explorer_postes`, `comparer_postes`, `regarder_conditions`, `proposer`. Les choix viennent de `GET /api/v2/postes`. Il ne reçoit rien sur la personne.
- **Garde-fous, dans le code** : groupes et postes de 20 personnes au moins, trois calculs au minimum, fin imposée (nombre de tours ou 35 secondes), tout nombre absent des calculs fait refuser la conclusion, une piste de Compass doit avoir été comparée au poste de départ. 15 demandes par heure et par visiteur, 250 par jour, par instance.
- Affichage : `web/src/pages/commun/agent/`, `groupes/enquete.tsx`, `echange/evolution.tsx`.

## Mes données : charger son fichier dans le navigateur

La page `/charger` lit un fichier Excel ou CSV, propose une correspondance des colonnes, puis affiche le Cockpit, les groupes et les parcours avec ces chiffres.

- Rien n'est envoyé : lecture et calculs se font dans le navigateur (`lib/import.js`, `lib/calculs.js`, `lib/groupes.js`). Les colonnes choisies restent dans l'onglet (`sessionStorage`).
- Une colonne absente retire une comparaison, et l'écran l'annonce.
- Ask Stance reste sur la démo.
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
