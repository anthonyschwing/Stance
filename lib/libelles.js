// Les valeurs du fichier IBM, en français. Une valeur inconnue (le fichier d'un visiteur) reste telle quelle.
const FR = {
  Sales: 'Commercial', 'Research & Development': 'R&D', 'Human Resources': 'RH', 'Sales Executive': 'Chargé d’affaires',
  'Sales Representative': 'Représentant commercial', 'Research Scientist': 'Chercheur', 'Laboratory Technician': 'Technicien de laboratoire',
  'Research Director': 'Directeur de recherche', 'Manufacturing Director': 'Directeur de production', 'Healthcare Representative': 'Délégué médical',
  'Non-Travel': 'Aucun déplacement', Travel_Rarely: 'Déplacements rares', Travel_Frequently: 'Déplacements fréquents',
};
const enFrancais = (champ, v) => (champ === 'OverTime' ? (v === 'Oui' ? 'Avec' : 'Sans') : champ === 'JobRole' && v === 'Human Resources' ? 'Chargé de ressources humaines' : FR[v] || v);

module.exports = { enFrancais };
