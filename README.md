# Un chemin vers Soi

Logiciel de gestion pour l’association de yoga **« Un chemin vers Soi »** (vallée du Jabron) : adhérents, planning et présences, cartes de séances, paiements, accompagnements personnalisés, stages et ateliers, comptabilité, communication, flyers à imprimer (éditeur avec polices, accessoires et pastilles), Studio PDF (documents à remplir, modification et assemblage de PDF), publication sur le site, Facebook et Instagram, bibliothèque de 40 fiches illustrées (dont alimentation et hydratation), de livres et de ressources gratuites, et de documents PDF.

- **Windows / Mac** : télécharger l’installateur dans [Releases](https://github.com/didail84/carnet-de-soi/releases).
- **Page Claude** : même interface en mode réduit (données dans le navigateur, import de la sauvegarde de l’appli).
- Fonctionne **sans Internet**. Internet ne sert qu’à l’assistant IA et à la vérification des mises à jour.

## Pour le développement

```
npm ci
npm start              # lancer l’appli
npm test               # banc du socle + banc métier + banc dans la fenêtre Electron
npm run test:serie     # série commune du socle (navigateur sans écran)
npm run test:complet   # + test du test
npm run dist:win       # installateur Windows
```

Fiche projet : [CAHIER.md](CAHIER.md). Licence MIT.
