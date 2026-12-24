# Responsive — Stance

Interface utilisable de 360 à 1440 px, avec un soin particulier pour les téléphones (360–430 px) et les tablettes (768–1024 px, portrait et paysage).

## Où est le code

- `assets/responsive.css` : couche responsive, chargée **en dernier** sur les 4 pages (landing, dashboard, Cockpit, connexion). Elle est organisée par étape : fondations, mise en page, composants de données, interactions et accessibilité.
- Quelques ajustements dans `dashboard.css` et `cockpit.css` (`dvh`, seuil 1024 → 1023), et dans les composants JSX (barre du bas, heatmap, tableaux, jauge, courbes, attributs ARIA).

## Points de rupture

| Variable | Valeur | Rôle |
|---|---|---|
| `--bp-sm` | 480 px | grand téléphone |
| `--bp-md` | 768 px | tablette portrait |
| `--bp-lg` | 1024 px | tablette paysage et petit desktop : **mise en page desktop actuelle à partir d'ici** |
| `--bp-xl` | 1280 px | desktop |

Une variable CSS ne peut pas servir dans `@media`. Ces valeurs servent donc de référence, et les requêtes les reprennent en dur (`max-width: 767px`, `min-width: 768px`, etc.).

Variables associées : espacements `--sp-1` à `--sp-7`, gouttière `--gut-fluid`, cible tactile `--tap: 44px`, zones sûres `--safe-*`.

## Décisions

- **Navigation du dashboard**
  - Téléphone : barre d'onglets en bas, à portée de pouce (Briefing, Analyses, Employés, Pipelines, et Menu qui ouvre le tiroir complet). La topbar n'est plus collante, l'écran va au contenu.
  - Tablette : barre latérale réduite à un rail d'icônes.
  - ≥ 1024 px : inchangé.
- **Heatmap sur téléphone : vue liste triée par risque**, plutôt qu'une grille à défilement horizontal.
  - 18 valeurs en 9 px ne sont pas lisibles à 360 px ; une grille qui défile oblige à lire sur deux axes à la fois.
  - Un classement répond directement à la question « où est le risque ? ».
  - Chaque ligne affiche « région · unité », une barre, la valeur et un badge de niveau. L'information ne dépend donc ni de la seule couleur ni du survol.
  - Les 6 premières lignes sont affichées, avec un bouton « Tout afficher ».
  - Sur tablette, la grille complète est conservée avec des cellules et libellés agrandis.
- **Tableaux** (profils à risque, mapping d'import) : sur téléphone, une carte par ligne. La première cellule sert de titre, les autres affichent libellé et valeur via `data-label`.
- **Tuiles KPI du dashboard** : 2 par ligne sur téléphone, car des valeurs courtes se lisent mieux côte à côte. Les autres grilles passent à 1 colonne.
- **Cockpit** : sur téléphone, indicateurs empilés par importance (risque critique, part à risque, coût, risque élevé) ; 2×2 sur tablette.
- **Graphiques** : jauge en `viewBox` relative au conteneur. Les courbes sont redessinées à la largeur réelle quand le conteneur est plus étroit que leur largeur de référence (`ResizeObserver`, suit la rotation).
- **Ask Stance sur téléphone** : feuille plein écran dimensionnée sur le viewport *visible* (`visualViewport`), pour que la zone de saisie reste au-dessus du clavier. Le bouton flottant est réduit à une icône.
- **Modales** : plein écran sur téléphone, bouton de fermeture de 44 px avec `aria-label`.
- **Tactile** (écrans tactiles et < 1024 px) : cibles de 44×44 px, champs en 16 px (pas de zoom automatique iOS), aucune information uniquement au survol.
- **Contraste WCAG AA** : `--text-4` relevé dans les deux thèmes, `--text-3`, vert, ambre et rouge foncés en thème clair. C'est le seul changement visible au-dessus de 1024 px.
- **Filtres région / secteur** : ils n'existent pas dans l'application. Les créer serait de la logique métier, donc hors périmètre.
- `html, body { overflow-x: hidden }` (dans `humind.css`) est conservé comme filet de sécurité. Les tests le neutralisent pour mesurer les vrais débordements.

## Relancer les tests

```bash
npm install
npx playwright install chromium   # une seule fois
npm run test:responsive
```

- Le serveur démarre automatiquement sur le port 4320 (`RESPONSIVE_PORT` pour en changer).
- Largeurs testées : 360, 390, 430, 768, 1024 (portrait), 1024×768 (paysage), 1440.
- Pages : accueil, Cockpit (`/dashboard`) et salariés (`tests/salaries.spec.js`). L'ancien dashboard n'est plus servi ni testé.
- Chaque test vérifie `scrollWidth <= clientWidth`, puis enregistre une capture pleine page dans `tests/captures/` (ignoré par git, environ 35 Mo).
- Le serveur de test démarre sans clé Airtable ni Claude : aucune écriture, aucun appel payant.
- `tests/cockpit.spec.js` vérifie le Cockpit : chiffres, chargement, erreur, clavier, contrastes, impression A4.

## Lighthouse (accessibilité, mobile)

Mesuré en local (Lighthouse 13, émulation mobile 390×844) : **100** sur la landing, la connexion, le dashboard et le Cockpit, en thème sombre comme en thème clair.
