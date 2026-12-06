# ABYSS — simulation navale

Un bac à sable naval en 2D, jouable directement dans le navigateur. Choisis un paquebot, observe ses compartiments et expérimente avec les brèches, les pompes, les cloisons étanches, la météo, les systèmes du navire et l’évacuation.

## Jouer

- Site : ouvrir `index.html` après publication GitHub Pages.
- Jeu : ouvrir `game/flooding-v3/`.
- Version Windows : `downloads/Titanic-Abysses-Flooding-v3.exe`.
- Version hors ligne : `downloads/Titanic-Abysses-Flooding-v3.html`.

Le jeu ne nécessite aucun compte, serveur ou fichier externe pour fonctionner. La publication est faite avec GitHub Actions et le contenu du dépôt est envoyé comme site statique.

## Contenu

- 8 navires : Titanic, Britannic, Olympic, Carpathia, Lusitania, Mauretania, Normandie et Queen Mary.
- Carpathia affiché directement depuis le modèle fourni : ses détails, ses bossoirs et ses neuf canots visibles sont conservés. Les canots peuvent encore être abaissés pendant l’évacuation.
- Quand un canot du Carpathia est abaissé, son emplacement est reconstruit à partir des pixels voisins du modèle pour éviter le cache rectangulaire blanc.
- 34 outils regroupés par coque, mer, eau, réparation, systèmes et sauvetage.
- Vues extérieure, coupe et dessus.
- Inondation par compartiment avec volume conservé, surface d’eau libre qui suit le tangage, débordement au-dessus des cloisons et passage par les portes ou les cloisons endommagées.
- Interface de simulation avec menus en haut, scène plein écran et pupitre de passerelle en métal en bas.
- Perforations et déchirures de tailles différentes selon l’outil; les ouvertures montrent la mer à travers la coque, avec rebords de tôle rabattus.
- Musique originale en mineur qui démarre quand le naufrage devient critique; le son peut être coupé. Cloche et corne de brume synthétisées sans fichier externe.
- Gîte, rupture de coque, pannes, incendie, pompes, canots et passagers.
- Logo ABYSS corrigé en PNG transparent et en ICO dans `assets/brand/`.
- Affiche promotionnelle HD dans `assets/posters/affiche-pub-abyss.png`, composée de captures réelles de la simulation.
- Captures réelles du naufrage, de la vue extérieure et de la vue du dessus dans `assets/captures/`.

## Références

Les détails visuels ont été comparés à des documents historiques issus de collections publiques :

- [Photographie du Titanic en mer — Library of Congress](https://www.loc.gov/pictures/item/96503908/)
- [Photographie du Carpathia à quai en 1912 — Library of Congress](https://www.loc.gov/item/2001704337/)
- [Plan du pont de première classe — Royal Museums Greenwich](https://www.rmg.co.uk/collections/archive/rmgc-object-484148)
- [Guide d’images Titanic du National Maritime Museum](https://www.rmg.co.uk/collections/research-guides/research-guide-d3-rms-titanic-images-artefacts-national-maritime-museum)

Le Carpathia utilise l’image du modèle fourni, détourée sans redessiner le navire; son immersion, ses brèches et l’évacuation restent animées. Les autres navires sont représentés par des illustrations 2D. La physique est une simulation de jeu et ne remplace pas un modèle d’architecture navale.

## Publication

Le workflow `.github/workflows/pages.yml` publie automatiquement le site à chaque mise à jour de la branche `main`. Dans le dépôt GitHub, choisir **Settings → Pages → Source: GitHub Actions** si cette source n’est pas encore sélectionnée.
