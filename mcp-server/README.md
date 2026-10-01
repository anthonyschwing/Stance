# Stance — Serveur MCP Risque & Trajectoire

Serveur MCP local, en lecture seule, qui expose les donnees de risque de
depart et de trajectoire (Airtable) de Stance a n'importe quel agent
compatible MCP (Claude Code, Claude Desktop, etc.), via transport stdio.

## Installation

```bash
cd mcp-server
npm install
```

## Configuration

Copiez `.env.example` vers `.env` et renseignez :

```bash
cp .env.example .env
```

- `AIRTABLE_TOKEN` — jeton d'acces personnel Airtable avec **uniquement** le
  scope `data.records:read` (airtable.com/create/tokens). N'accordez jamais
  de scope d'ecriture.
- `AIRTABLE_BASE_ID` — identifiant de la base (prefixe `app...`).
- `AIRTABLE_TABLE` — nom exact de la table contenant `Risk Score`,
  `Risk Level`, `AI_Insights`, `HR_Recommendation`, `Last_AI_Analysis`,
  `JobLevel_Cible`, `Match_Score`, `Trajectoire_Analysis` et
  `Ecart_Competences` (par defaut `Employee Analytics`).

`.env` est ignore par git (`.gitignore`) — ne le commitez jamais.

## Enregistrement dans Claude Code

Depuis la racine du projet (`mcp-server/`) :

```bash
claude mcp add stance-risque -- node src/index.js
```

Ou, pour un chemin absolu (utile si enregistre depuis un autre dossier) :

```bash
claude mcp add stance-risque -- node "C:\Users\antho\Desktop\humind\mcp-server\src\index.js"
```

Verifiez l'enregistrement avec `claude mcp list`.

## Outils exposes

| Outil | Parametres | Champs renvoyes |
|---|---|---|
| `lister_profils_critiques` | `limite` (1-50, defaut 10) | `identifiant`, `Risk Score`, `Risk Level`, `HR_Recommendation` |
| `lire_profil_risque` | `identifiant` | `identifiant`, `Risk Score`, `Risk Level`, `AI_Insights`, `HR_Recommendation`, `Last_AI_Analysis` |

`lire_trajectoire` existe dans le code (`src/tools/lireTrajectoire.js`, teste) mais
n'est **pas enregistre** sur le serveur actuellement — voir "Decisions
d'architecture" ci-dessous.

## Exemples de questions

- « Quels sont les 5 profils les plus critiques en ce moment ? »
- « Quel est le niveau de risque de l'employe 1042, et que recommande le RH ? »

## Tests

```bash
npm test
```

Les tests (`node:test`) simulent les reponses Airtable via un mock de
`fetch` — aucun appel reseau reel n'est effectue.

## Decisions d'architecture

**`lire_trajectoire` non enregistre (tache 4/validation).** Verification
faite contre la vraie base (table `Employee Analytics`) : aucun des champs
attendus (`JobLevel_Cible`, `Match_Score`, `Trajectoire_Analysis`,
`Ecart_Competences`) n'existe dans cette table — ce n'est pas un ecart de
nommage (casse/espaces/underscores), les donnees de trajectoire de carriere
n'y sont simplement pas stockees. Le jeton Airtable utilise par ce serveur
n'a que le scope `data.records:read` (par design, volontairement restreint —
voir plus haut) : les endpoints `GET /v0/meta/bases` et
`GET /v0/meta/bases/{baseId}/tables` renvoient tous les deux
`403 INVALID_PERMISSIONS_OR_MODEL_NOT_FOUND` avec ce jeton, donc impossible
de verifier avec ce jeton si une autre table (dans cette base ou une autre)
contiendrait ces donnees. Plutot que de supposer leur emplacement ou de
degrader silencieusement l'outil en renvoyant 4 `null`, le code et ses tests
(`src/tools/lireTrajectoire.js`, `test/tools.test.js`) sont conserves tels
quels mais l'outil n'est pas enregistre dans `src/index.js` : il suffira de
decommenter son import et son `registerTool(...)` des que la source reelle
des donnees de trajectoire sera identifiee et que la projection de champs
aura ete revalidee contre elle.

**Cache memoire de 5 minutes.** Le plan Airtable gratuit est plafonne a
1000 appels/mois. Un cache en memoire (`Map`, TTL 5 min) evite de refaire un
appel Airtable a chaque question d'un agent portant sur les memes donnees.
`lister_profils_critiques` va plus loin : il recupere toujours un lot de 50
profils critiques (triés par `Risk Score` decroissant) et tronque localement
selon `limite`, pour que des appels avec des limites differentes (5, puis 10,
puis 20) ne declenchent qu'un seul appel Airtable reel par fenetre de 5
minutes. Le cache est volatil (perdu au redemarrage du process) — c'est
volontaire : pas de dependance a un store externe, budget zero.

**Lecture seule stricte.** Le module `src/airtable.js` n'implemente que
l'endpoint `GET /v0/{baseId}/{table}` de l'API Airtable. Aucune fonction de
creation/mise a jour/suppression n'existe dans le code : meme en cas de bug
ou de prompt malveillant cote agent, ce serveur est structurellement
incapable d'ecrire dans Airtable. Chaque outil applique en plus une
projection stricte des champs en sortie (`toPublicShape` dans chaque module
`src/tools/*.js`) : meme si l'enregistrement Airtable complet est recupere en
memoire, seuls les champs explicitement autorises pour cet outil sont
renvoyes a l'agent — jamais la ligne entiere (qui peut contenir des donnees
RH sensibles hors scope, ex. `MonthlyIncome`).

**Journal d'audit local.** Chaque appel d'outil (succes ou echec) ajoute une
ligne JSON dans `audit/audit.jsonl` : horodatage ISO, nom de l'outil,
parametres recus, nombre de resultats, statut, message d'erreur eventuel.
Ce fichier est 100% local (jamais transmis a un service externe) et est
exclu de git — il sert de preuve de tracabilite pour l'acces aux donnees de
risque RH, par exemple pour repondre a la question « quel agent a consulte
le profil de l'employe X, et quand ? ».
