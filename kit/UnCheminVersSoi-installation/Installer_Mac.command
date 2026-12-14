#!/bin/bash
# Un chemin vers Soi — installation sur Mac (double-clic)
cd "$(dirname "$0")" || exit 1
echo ""
echo "  Un chemin vers Soi — installation sur Mac"
echo "  ---------------------------------------"
echo "  Plus simple : télécharger le fichier .dmg sur https://github.com/didail84/carnet-de-soi/releases"
echo ""
if ! command -v node >/dev/null 2>&1; then
  echo "  [!] Node.js n'est pas installé. Installez la version LTS depuis https://nodejs.org/fr puis relancez."
  read -r -p "  Appuyez sur Entrée pour fermer." ; exit 1
fi
echo "  [1/4] Node.js trouvé : $(node -v)"
cd code || { echo "  [!] Le dossier « code » est introuvable à côté de ce fichier."; read -r -p "  Entrée pour fermer."; exit 1; }
echo "  [2/4] Téléchargement des composants (quelques minutes)…"
npm ci || { echo "  [!] Téléchargement impossible : vérifiez Internet et relancez."; read -r -p "  Entrée pour fermer."; exit 1; }
echo "  [3/4] Vérification du logiciel (banc d'essai)…"
node tests/banc-noeud.js || { echo "  [!] Le banc d'essai a trouvé une erreur : installation arrêtée. Envoyez une capture à Didier."; read -r -p "  Entrée pour fermer."; exit 1; }
echo "  [4/4] Fabrication de l'application…"
npm run dist:mac || { echo "  [!] La fabrication a échoué. Envoyez une capture de cette fenêtre à Didier."; read -r -p "  Entrée pour fermer."; exit 1; }
cp dist/*.dmg ~/Desktop/ 2>/dev/null && echo "" && echo "  Terminé ! Le fichier .dmg est sur le Bureau. Ouvrez-le et glissez l'application dans Applications."
echo "  Au premier lancement : clic droit sur l'application › Ouvrir › Ouvrir (application non signée)."
read -r -p "  Appuyez sur Entrée pour fermer."
