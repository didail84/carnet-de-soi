# Un chemin vers Soi 1.25.0 — grand contrôle et nouveautés

## Nouveautés

- **Dossiers de subvention** (Association › Subventions) : financeur, budget prévisionnel ligne par ligne, montant demandé proposé pour équilibrer, chiffres de l’association calculés tout seuls (adhérents, séances, heures, part des aînés…), lettre de demande et dossier PDF. Aucun nom d’adhérent dans le dossier. Rappel 60 jours après l’envoi.
- **Lettre du mois** (Communication › Lettre du mois) : prochains stages, vacances, fiche et vidéo du mois préparés tout seuls, envoi par mail aux adhérents qui la veulent (case « Ne plus recevoir la lettre » sur la fiche).
- **Parrainage** : un adhérent qui fait venir quelqu’un gagne des séances offertes (1 par défaut, réglable) quand le filleul s’inscrit.
- **Chèques-Vacances ANCV, Coupons Sport et Pass’Sport** : nouveaux modes de paiement, suivi des remboursements à demander (commission comprise), date limite du Pass’Sport rappelée sur l’accueil.
- **Cours en plein air** : prévision météo des 7 prochains jours sur l’accueil (pluie, vent, froid, chaleur, seuils réglables) et bouton « Déplacer en salle » qui prévient les adhérents par WhatsApp.
- **Musique des séances** : lien d’une playlist (Spotify, Deezer, YouTube…) par cours, type de séance ou séance.

## Grand contrôle

- **Installateur Windows essayé pour de vrai** sur un PC Windows de GitHub à chaque envoi : installation de la version précédente, mise à jour par-dessus, lancement avec le banc complet, désinstallation propre.
- **Anciennes sauvegardes** : 23 sauvegardes de 1.0 à 1.24 ouvertes sans aucune perte.
- **Saison complète simulée** de septembre à juillet (30 inscriptions, 77 séances, stages, compta, exports).
- **10 ans de données** (506 adhérents, 5 246 séances) : chaque rubrique s’ouvre en moins d’une demi-seconde (l’accueil passait de 3,8 s à 0,07 s).
- **Relecture de sécurité** : CodeQL remarche et ne trouve aucune alerte grave ; la page de retour de connexion Google échappe désormais tout texte reçu.
- **Fiche de contrôle** de 15 minutes à faire sur le PC de Sarah (PDF joint).

Fichier à télécharger : **UnCheminVersSoi-1.25.0-win-x64.exe**.

**Contrôle qualité** :
- banc métier 177/177 (2 572 contrôles), dont 9 nouveaux cas (subvention, chiffres de l’association, lettre du mois, parrainage, ANCV/Pass’Sport, plein air et musique, soldes rapides, anciennes données, limites exactes) ;
- anciennes sauvegardes 138 vérifications ; météo 17 vérifications (faux Open-Meteo) ;
- série commune verte ; test du test 189/210 (90 %) ;
- saison complète 21 contrôles ; 10 ans de données sans rubrique lente ;
- installateur Windows : installation, mise à jour, lancement (banc complet sur Windows) et désinstallation essayés sur GitHub.
