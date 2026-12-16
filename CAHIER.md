# Un chemin vers Soi (ex-Le Carnet de Soi) — fiche projet

Logiciel de gestion de l’association de yoga **« Un chemin vers Soi »** (Sarah Paquet, vallée du Jabron — site yoga-therapie-04.fr).
Dépôt : `didail84/carnet-de-soi`. Utilisatrice unique : **Sarah**, sur un PC **Windows**.
Nom provisoire validé avec la liste (Didier, 9 décembre 2026 : « Oui, je valide tout » ; jeu d’essai : exemples fictifs).

## Liste validée (7 rubriques + outils)

1. **Tableau de bord** — cours de la semaine, alertes (adhésions, cartes presque vides, chèques à déposer, impayés, essais à relancer, stages pas assez remplis, échéances), chiffres clés de la saison.
2. **Adhérents** — fiche complète, personne à prévenir, adhésion par saison (1er sept. → 31 août) avec relance, consentements RGPD / photos / lettre, historique (cartes, présences, paiements), notes corporelles **chiffrées** (mot de passe en mémoire seulement), suivi des séances d’essai.
3. **Planning et présences** — cours hebdomadaires par lieu (capacité), séances créées automatiquement, vacances zone B, cours en période limitée (plein air), pointage en un clic qui décompte la carte, essai gratuit, annulation avec message prêt.
4. **Cartes et paiements** — unité 15 €, carte 5 = 60 €, carte 10 = 100 € (sans date limite), espèces / chèque / virement, bordereau de remise de chèques PDF, reçus et attestations PDF, cartes à encaisser plus tard.
5. **Accompagnements personnalisés** — 40 € adulte / 25 € enfant-ado-étudiant (1 h), domicile / visio / salle, supplément de déplacement (réglable), séance de présentation offerte, notes de séance chiffrées.
6. **Stages et ateliers** — budget (dépenses prévues), seuil de rentabilité, inscriptions, liste d’attente automatique, acomptes et soldes, liste des inscrits PDF.
7. **Association et compta** — livre recettes/dépenses par saison, résultat, séances payées d’avance, dossier d’AG PDF, brouillon de rapport moral (IA), convocation, bureau, échéances.
- **Outils** : Communication (groupes, modèles avec {prenom}…, copie cachée, SMS, CSV), Bibliothèque (18 postures, 4 séances types, proposition de séance par l’IA), Statistiques (présence moyenne, remplissage, lieux, mois, conversion des essais).

## Version 1.1.0 (validée le 10 décembre 2026 : flyers + bibliothèque)

8. **Flyers** (Outils) — galerie avec miniatures, 7 modèles, formats A5 / A4 / A6 / carré / vertical, photo de fond (recadrage, zoom, filtres, voile), éditeur à blocs (texte, encadré, forme, 10 icônes, 2ᵉ photo, QR code, planning / tarifs / coordonnées automatiques), 7 polices intégrées (Google Fonts via @fontsource, licence OFL, `app/polices`), recto verso, Ctrl+Z propre à l’éditeur, palettes zen, IA (accroches, relecture).
   Exports : PDF 300 ppp, PDF imprimeur fond perdu 3 mm, planche A4 (2 A5 ou 4 A6, réduction pour marges de 6 mm, traits de coupe), JPG / PNG.
   Distribution : dépôts par lieu et village, rappel « à repasser » (tableau de bord), efficacité par flyer ; champ « Comment nous a-t-il connus ? » sur la fiche adhérent.
9. **Bibliothèque** — 19 fiches originales (`app/fiches.js` : yoga, respiration, relaxation, massages, mode de vie), PDF par fiche et livret avec sommaire, « ma version » d’une fiche (remplace celle de départ), fiches personnelles ; « Mes documents PDF » : import, classement, lecteur intégré (Electron `plugins: true`).
- Impression : Didier n’a pas précisé → les deux (planches maison + PDF imprimeur). Jeu d’essai : exemples fictifs + photo d’exemple dessinée.

## Version 1.2.0 (validée le 10 décembre 2026 : « Valide tout »)

A. Éditeur enrichi (flyers et documents) : 1 polices par groupes + polices personnelles · 2 texte riche (gras/italique/taille/couleur par mots, interligne, espacement, majuscules, contour, ombre, dégradé, arc) · 3 accessoires et pastilles · 4 fonds (dégradés, motifs, textures) · 5 photos multiples à masque · 6 outils de mise en page (rotation, aligner/répartir, grille et repères, verrou, groupe, copier le style, zoom) · 7 modèles.
B. Studio PDF : 8 documents multipages A4/A5 au texte sélectionnable · 9 documents prêts remplis depuis les données (programme, bulletins, règlement, lettre, bon cadeau, attestation, planning) · 10 formulaires PDF à remplir · 11 modifier un PDF (texte, image, signature, tampon, surligner, cacher, caviarder, pages, assembler) — module `app/retouche/retouche.js` réutilisable pour RetouchePDF.
C. Publier : écrire une fois, versions par réseau, « Publier partout » avec rapport, programmation, historique, raccourcis stage/annulation/flyer/document. Site WordPress (mot de passe d’application), Page Facebook et Instagram professionnel (application Meta), TikTok préparé seulement.

## Version 1.3.0 (demandée le 10 décembre 2026 : fiches toutes faites, alimentation, hydratation, livres)

1 Catalogue « Ressources gratuites » (liens vers les fiches d’organismes, droits conservés) · 2 dessins de postures originaux sur toutes les fiches · 3 nouvelles fiches originales yoga, respiration, relaxation · 4 fiches de massage · 5 fiches bien-être : alimentation et hydratation (repères PNNS et Anses, sources citées) · 6 onglet Livres : couverture, résumé, liens Open Library / Google Livres, lecture gratuite si domaine public, suivi « à lire / lu », ajout de ses livres.

## Version 1.4.0 (validée le 10 décembre 2026 : « Valide tout », après comparaison avec les logiciels existants)

1 liste d’attente et message pour la suivante · 2 règle d’annulation tardive réglable · 3 rappels à envoyer (stage la veille, carte presque finie, adhésion, relance essai, place libérée) · 4 inscriptions en ligne gratuites HelloAsso + import du fichier · 5 fiche d’entrée et décharge signable (seul « reçue le » est gardé) · 6 relevé personnel PDF · 7 générateur de séance illustrée · 8 mode « en cours » (minuteur, gong, cohérence cardiaque, relaxation lue) · 9 défis de 21 jours · 10 questionnaire de satisfaction avec QR code · 11 import du relevé bancaire et pointage · 12 diaporama d’assemblée générale.

## Version 1.5.0 (validée le 10 décembre 2026 : « Valide tout »)

A. Imprimer et scanner : 1 Imprimer (Ctrl+P) avec aperçu · 2 Scanner · 3 rangement du scan (adhérent ou association) · 4 photo d’un document redressée.
B. Accueil dans le style du site yoga-therapie-04.fr : 5 bandeau, Bonjour Sarah, phrase du jour · 6 trois cartes du site · 7 à faire aujourd’hui · 8 photo de la vallée · 9 couleurs terre et sauge, titres à empattements, postures et main hamsa.
C. 10 flèches fleurs (lotus pour les grandes sections, feuille pour les petites par défaut ; choix dans les réglages).
D. Réglages complets : 11 apparence · 12 accueil · 13 impression et scan · 14 cours et cartes · 15 rappels · 16 documents PDF · 17 mode « en cours » · 18 sauvegarde et sécurité · 19 raccourcis modifiables · 20 remise à zéro et export.
E. 21 barres de défilement haut-bas et gauche-droite · 22 séparateurs à glisser · 23 « remonter en haut » et Maj + molette.
F. 24 aide « ? » par écran · 25 pointage à gros boutons · 26 export agenda .ics · 27 anniversaires · 28 copie sur clé USB vérifiée.
Choix faits sans réponse de Didier (modifiables dans Réglages) : flèches lotus et feuille ; scan par l’outil de numérisation de Windows (WIA), modèle du scanner de Sarah inconnu.

## Version 1.6.0 (validée le 10 décembre 2026 : « Fais tout »)

Rendre le logiciel facile pour une débutante. A. 1 mode simple (6 rubriques) · 2 accueil « Que voulez-vous faire ? » · 3 plus gros, plus lisible. B. 4 assistants pas à pas (adhérent, encaisser, stage, rentrée) · 5 mise en route au premier lancement · 6 visite guidée refaite · 7 bulles d’aide · 8 « Comment faire ? ». C. 9 Annuler · 10 mots simples et lexique · 11 formulaires plus clairs · 12 rien de perdu · 13 mode entraînement. D. 14 « Besoin d’aide ? » · 15 « Poser une question » visible. E. 16 test débutant automatique · 17 fiche d’essai de 10 missions.

## Version 1.7.0 (validée le 10 décembre 2026 : « Je valide tout en bloc »)

Un seul calendrier. 1 calendrier jour / semaine / mois (cours, stages, accompagnements, formations ensemble, couleurs par type) · 2 clic sur un moment libre → « cours particulier / stage / formation », assistant pré-rempli (date, heure) · 3 glisser pour déplacer + message prêt pour prévenir · 4 alerte de chevauchement, avec le temps de route des séances à domicile · 5 rubrique « Formations » dans les deux sens (données : participants, programme, attestation de fin de formation ; suivies : dates, coût, heures de formation continue) · 6 disponibilités (créneaux libres de la semaine à copier dans un message ou à mettre sur le site) · 7 impression semaine / mois en PDF · 8 liaison directe Google Agenda ET Outlook (choix dans Réglages) : calendrier dédié « Yoga — Carnet de Soi » tenu à jour, lecture des moments occupés, choix de ce qui est envoyé et des noms ; FamilyWall par le compte Google / Outlook. Didier ne sait pas quelle messagerie utilise Sarah : les deux sont prévus.

## Version 1.8.0 (demandée le 10 décembre 2026 : bouton WhatsApp)

Didier a choisi les trois usages : Sarah le contacte (« Besoin d’aide ? » par WhatsApp), Sarah écrit à ses adhérents (bouton sur chaque fiche, et WhatsApp dans tous les messages prêts : déplacement, annulation, place libérée, rappels, communication, disponibilités), et « Contacter le créateur » dans le socle commun (socle 3.2.0) pour toute la gamme.

## Version 1.33.0 (16 décembre 2026 : icône sur le Bureau)

Demande de Didier : « qu'une fois installé… un icône se crée sur le bureau ou dans la barre du bas » → « oui ajoute-le ».
- `main.js` : IPC `carnet:raccourcis` (`etat` / `creer` bureau|menu|tous) avec `shell.writeShortcutLink` ; cible = `PORTABLE_EXECUTABLE_FILE` (version portable) sinon `process.execPath`. Hors Windows : message (Mac : « Garder dans le Dock »). Banc : `CARNET_ESSAI_RACCOURCI=<dossier>` écrit de faux raccourcis.
- `app/v133.js` : Réglages › Apparence › « Icône du logiciel » (état Bureau / menu Démarrer, créer, recréer) ; proposition au premier lancement, une seule fois (après la bienvenue et la visite parlée).
- Barre des tâches : impossible automatiquement (Windows l'interdit) ; le geste est expliqué. L'installateur NSIS créait déjà l'icône du Bureau et du menu Démarrer.
- Pourquoi maintenant : GitHub Actions est bloqué (paiement du compte), la 1.32 a été livrée en version portable fabriquée hors GitHub, sans icône.

## Version 1.32.0 (15 décembre 2026 : en-tête des imprimés, appel sur l'iPhone, cartes, réinscriptions, budget)

Liste validée par Didier (« C'est de 1 à 4 ») + son ajout (« mettre en en-tête des devis et des factures le logo de Sarah… et dans la zone réglage… l'adresse, le numéro de téléphone et le mail »). Le téléphone de Sarah est un **iPhone**.
1. **En-tête des imprimés** — Réglages › Documents PDF › « En-tête des imprimés » : nom, 2ᵉ ligne, adresse, CP, ville, téléphone, e-mail, site (case vide = fiche de l'association, `C.coordonneesImprimes`), aperçu en direct, exemple PDF. Logo = réglage existant « Logo » (image importable). Dessin commun `CarnetV132.entetePDF(doc, {x, y, largeur, date, grand, compact, sansTrait})` : factures et devis (émetteur = en-tête + RNA/SIRET), attestations de paiement et relevés (PDF du socle, en-tête à chaque page), lettres aux mairies, lettre du mois et dossiers (v125), états de frais, attestations et feuilles d'émargement des formations, séances, budget, réinscriptions, écrans imprimés (HTML). Bandeaux colorés (fiches, défis) : `logoBandeau`. Le petit logo du pied de page disparaît quand l'en-tête est là. Contrôles : e-mail, téléphone, CP à 5 chiffres, site.
2. **Appel sur l'iPhone** — page web hors ligne `appel/` publiée par GitHub Pages (`https://didail84.github.io/carnet-de-soi/appel/`, workflow `page-appel.yml`), à mettre sur l'écran d'accueil. Aller : le PC chiffre le paquet de la semaine (`C.paquetAppel` : prénom + initiale(s) du nom, statut, code de carte, solde ; séances avec présents et réservés) avec le code de Sarah (4 à 8 chiffres ; `app/appel-commun.js` : fflate + AES-GCM, PBKDF2 150 000 tours) et l'affiche en QR codes qui défilent (`UCVS1|n/t|id|…`, 800 caractères). Retour : QR à la webcam (jsQR) ou texte `UCVS-RETOUR:…` collé (mail/WhatsApp). `C.appliquerRetourAppel` : sans doublon, « retirer les décochés » en option, personnes hors liste proposées (pas créées). L'iPhone garde la semaine chiffrée (localStorage), se verrouille après 15 min, s'efface 8 jours après la fin. Aucun serveur, aucune donnée sur GitHub.
3. **Cartes d'adhérent** — Adhérents › Cartes d'adhérent : code au hasard de 8 caractères sans I/O/0/1 (`C.codeCarte`), QR `UCVS-C:CODE`, PDF 10 par A4 (QR dessiné module par module) ou carte seule envoyée par Gmail à la personne (sinon PDF + mail). Carte perdue : nouveau code, l'ancien dans `cartesPerdues`. Scan (`C.scannerCarte`) : séance en cours de 45 min avant le début à la fin, alertes adhésion non payée / carte vide ; Planning › « ▦ Cartes » (douchette ou webcam) et l'iPhone.
4. **Réinscriptions** — Adhérents › Réinscriptions : membres de la saison, réinscrits (adhésion de la saison suivante), à relancer, ne reviennent pas (motifs en liste : déménagement, horaires, tarif, autre activité, manque de temps, pas de réponse, autre) ; campagne à partir du `reinscription.debut` (06-15), relances espacées de `delaiRelance` (10 j), 3 au plus ; message par niveau (lien HelloAsso, tarifs, planning, {prénom}) envoyé par Contacter ; taux comparé ; bilan PDF et dossier d'AG sans nom. L'alerte « adhésions à renouveler » des échéances mène ici.
5. **Budget et trésorerie** — Association › Budget et trésorerie : proposition d'après la saison passée (arrondie à 10 €) ou estimation (actifs × tarifs), prévu / réalisé par poste (subventions accordées comprises), cumul mois par mois, trésorerie : réel au mois du paiement, puis reste du budget réparti sur les mois restants + dépenses « à payer » et factures « à recevoir » à leur échéance (en retard : mois suivant) ; alerte sous le seuil (aussi dans les échéances) ; simulation « Si je fais ce stage » ; PDF et Excel ; ligne dans le dossier d'AG.

Vérifié : banc 206/206 (10 cas 1.32 dont trésorerie et bornes calculées à la main), page Appel 26/26, aller-retour PC ↔ iPhone simulé (Chromium iPhone 13), QR des cartes relus par OpenCV, Electron 1.32 de bout en bout (rechargement compris).

## Version 1.31.0 (15 décembre 2026 : la page « Les versions »)

Demande de Didier : à la fin du logiciel, une page qui relate toutes les versions avec les principaux ajouts, sans détailler. Rubrique `versions` en dernier dans le menu (groupe Outils), tuile dans « Plus d'outils » en mode simple, masquable dans « Rubriques affichées ». Une ligne par version (numéro, date, titre, résumé court tiré de `C.RESUME_VERSIONS`), version installée signalée, « Voir le détail » replié (lignes de `journal.js`). À chaque nouvelle version : ajouter son résumé dans `C.RESUME_VERSIONS` (le banc le vérifie).

## Version 1.30.0 (15 décembre 2026 : « Passer », bouton Visite, rubriques affichées)

Demandes de Didier :
1. Dans la visite, un bouton « Passer » juste à côté de « Suivant » pour ne pas écouter un chapitre → « ⏭ Passer » (saute la partie proposée, propose celle d'après) ; pendant la lecture « Passer la partie ».
2. Un bouton dans le logiciel pour ouvrir la fenêtre de la voix quand on veut → « 🔊 Visite » dans la barre du haut (ouvre le menu de la visite).
3. Réglages : chaque rubrique peut être cochée/décochée pour l'afficher ou la cacher temporairement → onglet « Rubriques affichées » (réglage `rubriques.masquees`, liste séparée par des virgules ; `C.masquerRubrique`, `C.toutAfficher`) ; cache le menu complet, la grande rubrique du mode simple quand toutes ses parties sont cachées, les tuiles « Plus d'outils » ; Accueil/Tableau de bord, Sauvegarde, Réglages, Aide toujours visibles ; une rubrique cachée reste accessible par la recherche ; la visite saute les étapes et chapitres des rubriques cachées (`C.etapesVisibles`, `C.chapitreSuivantVisible`).

## Version 1.29.0 (14 décembre 2026 : « Suivant » entre les parties de la visite)

Demande de Didier : entre le message lu, la présentation et chaque chapitre, un bouton « Suivant ». Fin de partie → écran « ✓ Titre — Ensuite : … (durée) » avec « ▶ Suivant », « Choisir un chapitre », « Terminer » ; rien n'enchaîne tout seul d'une partie à l'autre (`C.chapitreSuivantVisite` : mot → présentation → chapitres). Durées annoncées corrigées (`C.dureeAnnonceeVisite`, ≈ 13,3 caractères/s + respirations + 1 s par écran ; `C.texteDureeVisite`) : mot 1 min, présentation 1 min 30, chapitres 30-50 s, tout ≈ 7 min 30.

## Version 1.28.0 (14 décembre 2026 : le mot de Noël, voix plus naturelle)

Demande : un message de vœux pour Sarah au début de la visite. Texte validé par Didier (mélange des trois propositions + vœux de fin d'année), voix de l'ordinateur « la plus humaine possible ».

- `C.MOT_FETES` (texte validé, signature « Didier », prénom tiré de la bienvenue ou de la responsable), lu avant la présentation du 1er décembre au 6 janvier (`C.hiverFetes`), une fois par hiver (`mot-fetes` dans le stock), réglage `visite.motFetes`. Décor discret (étoiles, flocons) et signature à la dernière étape ; chapitre « Le mot de Noël » dans le menu pendant la période.
- Voix : `C.scoreVoix` / `C.meilleureVoix` (voix « Natural/Online » d'abord, puis Denise, Eloise, Henri…, Amélie, Thomas, Google, Julie, Hortense, Paul ; voix fantaisie du Mac écartées) ; choix et essai de la voix dans le menu (`visite.voix`). Lecture phrase par phrase (`C.phrasesVoix`) avec pauses (0,45 s ; 0,9 s après « … »), vitesse × 0,95.
- Les voix « naturelles » de Windows 11 (Denise, Henri) ne sont pas toujours proposées aux applications : sur Windows 10, Julie est en général la plus agréable.

## Version 1.27.0 (14 décembre 2026 : la visite parlée, façon A validée)

Demande : qu'une voix explique rapidement à quoi sert le logiciel une fois installé, puis le fonctionnement des grands titres avec des captures. Liste en 5 points validée avec la façon **A** (visite dans le logiciel lui-même, l'écran change vraiment). Précision de Didier : case à cocher pour les démarrages suivants, **lancement automatique seulement au premier démarrage**.

1. Présentation d'une minute (8 étapes), puis 8 chapitres : accueil, adhérents, calendrier, argent, prévenir les gens, yoga, sauvegardes, réglages et aide.
2. Chaque étape ouvre la rubrique (et l'onglet), entoure le bouton concerné (contour orange qui pulse), et la voix de l'ordinateur lit le texte (speechSynthesis, voix française de Windows/macOS ; sans voix : texte seul, durée calculée).
3. Lecteur flottant non bloquant : pause, précédent, suivant, son, vitesse (lente/normale/rapide), chapitres, « Tout voir à la suite » ; Échap met en pause.
4. Au démarrage : invitation au premier démarrage (une fois), ou à chaque démarrage si la case est cochée (`visite.auDemarrage`, faux par défaut) ; après une mise à jour, invitation aux nouveautés (lues depuis `journal.js`, 30 s) si `visite.nouveautes`. Aide › carte « Visite parlée ». Remplace l'ancienne visite en bulles du socle.
5. Mode simple : texte plus grand ; le texte reste lisible sans le son. Premier démarrage sans données : « Montrer avec l'exemple fictif ».

Choix : le lancement demande un clic (« Écouter la présentation ») car le navigateur intégré peut refuser une voix sans geste de l'utilisateur ; l'invitation, elle, s'affiche toute seule. Pas d'invitation pendant les essais automatiques (navigator.webdriver, banc). Contenu et règles dans `app/metier127.js` (Node), lecteur dans `app/v127.js`.

## Version 1.26.0 (14 décembre 2026 : sauvegardes, prestataires, factures, voiture ; liste validée « C'est tout »)

Demande de Didier : choisir le dossier des sauvegardes à l'installation ou après ; un répertoire à part des adhérents pour les « ouvriers et sous-traitants » (pour l'association de Sarah : intervenants et prestataires) ; la compta et la facturation ; le suivi de la voiture (déplacements, entretien). Liste en 5 points validée sans ajout. Pas de cas réels fournis : essais sur des exemples réalistes.

1. **Dossier des sauvegardes** (socle-main 3.3) : choix au premier lancement (bandeau de l'accueil, pas de fenêtre bloquante), Réglages › Sauvegarde et sécurité. Fichier `dossier-sauvegardes.json` dans le dossier de l'application ; déplacement des sauvegardes (copie, relecture, effacement) ; dossier absent → écriture dans le dossier d'origine + avertissement ; lecture et liste dans les deux dossiers. Choix fait au premier lancement plutôt que dans l'installateur (plus fiable, essayé à chaque version).
2. **Intervenants et prestataires** (Adhérents › onglet) : fiche (métier, contact, tarif et unité, SIRET avec clé de Luhn et cas La Poste, assurance et fin d'attestation, documents, notes), alerte d'assurance 30 jours avant, historique des dépenses et des stages, « Depuis le répertoire » dans l'organisation d'un stage. Données personnelles : Excel par mail seulement.
3. **Facturation** (Cartes et paiements › Factures et devis) : numéros F/D + année + 3 chiffres sans trou ; une facture ne se supprime pas (annulation), ne se modifie plus une fois envoyée ou payée ; encaissement partiel → recettes ; retard le lendemain de l'échéance ; relances 1-2-3 ; devis → facture ; PDF avec mentions (TVA 293 B par défaut, 261-7-1° ou aucune au choix ; pénalités et 40 € pour un client professionnel ; IBAN).
4. **Compta enrichie** : dépenses liées à un prestataire et à une voiture, facture reçue « pas encore payée » avec date limite (échéance), compta par prestataire et par voiture, reste à payer, dossier d'AG complété.
5. **Voiture** (Association › Voiture) : véhicules (CV, énergie, perso ou association), distances des lieux (estimation vol d'oiseau × 1,3), trajets proposés depuis le calendrier, indemnités au barème fiscal 2026 (brochure 2026, inchangé depuis l'arrêté du 26/02/2023 ; électrique +20 %) sur l'année civile, état de frais en PDF, entretien avec prochain rendez-vous proposé, pleins, consommation, coût au km, alertes CT / assurance / entretien.

Choix techniques : `app/metier126.js` (Node), `app/v126.js` (interface), crochets dans `ui.js`, `v111.js`, `v15-reglages.js` ; handlers `socle:infoDossierSauvegardes`, `socle:choisirDossierSauvegardes`, `socle:dossierSauvegardesDefaut` (+ `socle:essaiDossierSauvegardes` pour les essais, banc ou `CARNET_ESSAI_DOSSIER`).

## Version 1.25.0 (14 décembre 2026 : grand contrôle et six nouveautés, « Valide tout »)

Grand contrôle (validé) :
1. Saison complète simulée (`tests/essai-saison.js`, Electron) : fichier vide → 30 inscriptions → séances hors vacances → pointage → stage avec liste d'attente et visio → accompagnement → lettre de mairie → fiche et vidéo → dépenses → message groupé → bilan → Excel, PDF → sauvegarde/restauration → saison suivante. 21 contrôles recalculés à part.
2. Anciennes sauvegardes : `tests/sauvegardes/v1.19.0` à `v1.24.0` figées depuis le code de chaque version (git), `tests/banc-sauvegardes.js` compare élément par élément (identifiants, total des paiements, présences, 2e migration sans effet). Versions 1.8 et 1.15 : pas de sauvegarde figée (historique Git commencé en 1.18).
3. Installateur Windows : `.github/workflows/essai-installateur.yml` (installe la version publiée précédente puis la nouvelle par-dessus avec /S, une seule inscription dans Windows, lancement avec `--controle-demarrage=<fichier>` : banc interne complet + visite des 28 rubriques, désinstallation propre).
4. 10 ans de données (`tests/essai-gros.js`) : 506 adhérents, 5 246 séances, 6 009 paiements. Trouvé : `soldeSeances` relisait toutes les séances pour chaque adhérent (accueil 3,8 s). Corrigé : index des soldes calculé une fois par affichage (`CDS.debutTour/finTour` dans `rendre` et `rafraichirDetail`) ; hors affichage, calcul direct (jamais périmé). Accueil 71 ms.
5. Sécurité : CodeQL réparé (le dépôt n'a pas « Code scanning » : `upload: never`, lecture du SARIF par `tests/sarif.js`, échec si alerte grave) ; texte des pages de retour OAuth échappé ; aucun secret ni numéro du créateur dans le dépôt (le téléphone et le mail de l'association, publics, sont dans les données d'exemple).
6. Fiche de contrôle de 15 minutes (PDF) pour le PC de Sarah.

Nouveautés (validées) :
7. Subventions (`d.subventions`) : budget lu par lignes « libellé ; montant », subvention proposée = dépenses − autres recettes, chiffres de la dernière saison terminée (ou de la saison en cours si vide), PDF et lettre, échéance de relance à 60 jours.
8. Lettre du mois (`d.lettresInfo`) : stages des 62 jours, vacances du mois, fiche (pièce jointe) et vidéo (seulement si droit à l'image et lien), destinataires = actuels avec mail sauf `pasDeLettre`.
9. Parrainage (`d.parrainages`) : acquis si le filleul paie adhésion ou carte après la date du parrainage ; séance offerte = carte « unite » à 0 €, sans recette.
10. ANCV et Pass'Sport : modes `ancv`, `coupon`, `passsport` ; `d.remboursements` ; commission réglable ; échéance Pass'Sport (31 décembre pour la campagne 2026-2027, d'après le décret n° 2026-830) et rappel d'envoi des chèques ANCV.
11. Plein air : `meteo-main.js` (geo.api.gouv.fr pour la position de la commune, Open-Meteo pour les prévisions, adresses et paramètres vérifiés, faux services `tests/meteo-faux.js`), avis selon seuils réglables, déplacement en salle (`seance.lieuId`, le calendrier montre la salle).
12. Musique : lien sur le cours, la séance type ou la séance (la séance l'emporte, puis la séance type, puis le cours).

## Version 1.24.0 (14 décembre 2026 : « faire des visios à partir du logiciel, sans logiciel tiers »)

Liste validée (« Je valide tout ») :
1. Visio d'un accompagnement : « Créer la visio » crée le lien Meet et l'ajoute au rendez-vous de l'agenda Google.
2. Cours ou atelier en ligne : visio sur une séance de cours ou un stage (même lien pour tous les jours du stage).
3. Envoi du lien par WhatsApp, SMS ou mail (Contacter), rappel la veille ou une heure avant (réglable).
4. « Rejoindre la visio » sur l'accueil 10 minutes avant.
5. Alerte 60 minutes (Google Meet gratuit, 3 personnes ou plus) avec conseil de reconnexion.
6. Lien libre (Zoom, Jitsi, Teams, Whereby…).
7. Tester caméra et micro.
8. Confidentialité : aucun enregistrement ; le lien d'un accompagnement ne part qu'à la personne concernée.
9. Page Claude : lien visible, rien ne se crée.

Choix techniques :
- `agenda-main.js` : `visio({cle, id?, corps})` ajoute une conférence Meet (`conferenceData.createRequest`, `conferenceDataVersion=1`) au rendez-vous du calendrier dédié (PATCH s'il existe, sinon POST avec son repère `carnetCle`), attend le lien si Google répond « pending ». Outlook : pas de création automatique (lien à coller).
- La synchronisation garde le rendez-vous (lien enregistré dans `agendaSync.liens`) ; les PUT suivants ne touchent pas à la conférence (pas de `conferenceDataVersion`), et le lien est aussi écrit dans la description.
- Un rendez-vous avec visio est envoyé à l'agenda même si son type n'est pas synchronisé d'habitude.
- `app/metier124.js` (Node) : liens acceptés, infos d'une visio, alerte 60 min, messages, envois, rappels, « rejoindre », agenda, migration. `d.visios[cle]` avec `cle` = `ind:<id>`, `cours:<coursId>:<date d'origine>`, `stage:<id>`.
- `app/v124.js` : partie « Visio » des fiches, bandeau de l'accueil (rafraîchi toutes les 30 s), test caméra/micro.

## Version 1.23.0 (14 décembre 2026 : « vidéothèque et photothèque dans les profils, photo d'identité, vidéos pour expliquer les exercices et les diffuser »)

Liste validée (« Je valide tout ») :
1. Photo d'identité (fichier ou webcam, recadrage carré) avec la case « accord pour la photo dans le fichier » ; remplace les initiales partout (fiche, liste, pointage, inscrits des stages) ; retirée à tout moment, partie avec la fiche.
2. Photothèque de l'adhérent (photos par date, légende posture / progrès / stage / document, comparaison côte à côte ; envoi à la personne seule, ou à d'autres seulement avec le droit à l'image).
3. Vidéothèque générale (« Fiches et séances › Vidéothèque ») : import MP4/MOV/M4V/WebM, catégorie, postures, niveau, mots-clés, favorites, recherche ; lecteur ralenti ×0,5/×0,75, miroir, boucle d'un passage, plein écran ; lien avec une fiche.
4. Créer des vidéos : webcam (compte à rebours, chrono, titre, micro) ; vidéo automatique à partir d'une fiche (postures dessinées, consigne, minuteur, respiration animée, voix au micro en option) ; retouches (couper, titre, texte en bas, logo) ; MP4.
5. Vidéothèque de l'adhérent : vidéos envoyées (date, moyen) et vidéos où il apparaît.
6. Diffusion : Google Drive (envoi téléversé « reprenable », lien lecture seule), site WordPress (médiathèque), YouTube préparé (titre/description, non répertoriée, YouTube Studio ouvert : pas d'envoi automatique), code QR sur la fiche PDF ; garde-fou du droit à l'image.
7. Stockage : vidéos dans Documents › Un chemin vers Soi › Vidéos (hors sauvegarde), « Copier les vidéos », place libre et alerte sous 5 Go. Photos : dans les documents-photos de l'ordinateur (export « documents-photos »), la petite photo d'identité dans les données.
8. Page Claude : liste et photos seulement.

Choix techniques :
- `videos-main.js` (processus principal) : copie, écriture, suppression, infos disque (`statfs`), copie vers un dossier, envoi WordPress ; noms de fichiers générés `v-<base36><hex>.ext` et vérifiés ; service `app://…/__videos/<fichier>` avec lecture par morceaux (Range : 206/416). Dossier remplaçable par `CARNET_VIDEOS_DOSSIER` (tests).
- `gsheet-main.js` : `deposerVideo` par envoi reprenable Google Drive (POST puis PUT vers `www.googleapis.com/upload/drive/v3/files?…` seulement), puis partage « lecture pour qui a le lien ».
- Enregistrement : `MediaRecorder` sur un canevas (`captureStream(30)`), MP4 H.264 si disponible (Electron 43 : oui), sinon WebM. Les vidéos créées le sont en temps réel.
- `app/metier123.js` (testé sous Node) : photos, vidéos, droits, plan de la vidéo de fiche (`planVideoFiche`, `segmentA`, `phaseSouffle`), coupe, durées, tailles, texte YouTube, bloc « Vidéo » (QR) des fiches, Excel, migration (données version 16 inchangée).
- `app/v123.js` : interface (photo, photothèque, vidéothèque, lecteur, studio webcam / fiche / retouche, diffusion).
- Permission « media » (caméra, micro) accordée à la fenêtre de l'application seulement.

## Version 1.22.0 (14 décembre 2026 : « renommer le logiciel en "Un chemin vers Soi" au lieu de "Carnet de Soi", partout et sur les PDF »)

- Nom affiché partout : « Un chemin vers Soi » (fenêtre, `productName`, raccourci, installateur `UnCheminVersSoi-x.y.z-win-x64.exe`, kit `UnCheminVersSoi-installation`, en-têtes et pieds des PDF, exports `un-chemin-vers-soi-…json`, bienvenue « sur ton application « Un chemin vers Soi » », manuels).
- Barre de gauche : sous le nom du logiciel, le sous-titre de l’association (le nom d’association identique n’est pas répété).
- **Gardé exprès** pour ne rien perdre : identifiant d’installation `io.github.didail84.carnetdesoi` (la mise à jour remplace l’ancienne installation), nom technique `carnet-de-soi`, dossier de données (`app.setPath('userData', …/Le Carnet de Soi)`), dossier des copies automatiques (`conf.dossier = 'Le Carnet de Soi'`), clés `carnetdesoi.*`, base `carnetdesoi-media`, dépôt GitHub `didail84/carnet-de-soi` (recherche des mises à jour), identifiants iCal `@carnet-de-soi`.
- Socle : `conf.dossier` (dossier des copies) et `conf.anciensNoms` (sauvegardes de l’ancien nom acceptées, entrée du registre des logiciels renommée) — à reporter dans `didail84/socle`.
- Agenda Outlook : la catégorie « Carnet de Soi » des anciens rendez-vous reste reconnue comme la nôtre.
- RELEASE-v1.0.0 à v1.21.0 : historique laissé tel quel.

## Version 1.21.0 (14 décembre 2026 : « un créateur de fiche d’exercice et un récupérateur de fiche sur Internet » — liste 1 à 7 validée « valide tout »)

- `metier121.js` : blocs `TYPES_BLOCS` (objectif, materiel, etapes, postures, respiration, duree, precautions, variantes, retenir, photo, texte), `nettoyerBloc` (bornes : inspiration 1–20 s, rétention 0–30 s, expiration 1–30 s, cycles entiers 1–200, minutes 0–600, répétitions 0–500, séries 0–50 ; postures connues de `PICTOS`, 12 au plus ; 30 lignes au plus), `dureeRespiration` = cycles × (inspiration + rétention + expiration), `texteRespiration`, `texteDuree`, `blocsVersSections` (la fiche en blocs garde `sections` et `poses` pour la lecture, le livret, la copie et les autres écrans), `nettoyerFicheBlocs` (40 blocs, format A4/A5, 10 mots-clés), `enregistrerFicheBlocs` (500 fiches), `dupliquerFiche`, `sectionsVersBlocs`, `MODELES_FICHE` (6 modèles, textes originaux).
- Récupération : `analyserAdresse` (http/https, sans mot de passe, pas de localhost, .local/.lan…, ni réseaux privés IPv4/IPv6), `lireHTML` (titre og:title/title/h1, texte sans menu/script/style/commentaire, PDF liés en adresses complètes, auteur, site, licence par `rel=license` ou mention CC/domaine public/licence ouverte — jamais de HTML affiché), `ajouterDocumentRecupere` (source {url, site, auteur, licence, libre, date}, texte gardé 30 000 caractères pour la recherche, pas de doublon), `droitsDistribution`, `mentionSource`, `promptFicheInspiree` (texte coupé à 6 000 caractères, consigne de réécriture), `lireReponseFiche` (fiche marquée `inspiree`).
- Images : `adresseCommons` (API de Wikimedia Commons), `lireCommons` (CC0, CC BY, CC BY-SA, domaine public seulement ; NC/ND écartées ; images de upload.wikimedia.org seulement), `mentionCredit`. `SOURCES_LIBRES`.
- Rangement : `basculerFavori` / `estFavori` (`d.fichesFavorites`, fiches et documents), `chercherTexte` (tous les mots, sans accents, extrait), `filtrerFiches`, `filtrerDocuments`, `majDocument`. Pas de changement de version des données (16) : champs ajoutés lus par la migration.
- `recup-main.js` : canal `carnet:recuperer` (adresse contrôlée, redirections suivies une à une et contrôlées, 5 au plus ; 15 Mo, 25 s ; types pdf/html/json/texte/image ; « %PDF- » vérifié ; pas de cookie). Mode essai `CARNET_RECUP_FAUX=1` (`tests/recup-faux.js`), banc `tests/banc-recup.js`.
- `v121.js` : onglets « Créer une fiche » et « Récupérer sur Internet » ; éditeur en blocs (déplacer, dupliquer, supprimer, galerie des 34 dessins), photo depuis l’ordinateur ou Commons, aperçu HTML, PDF jsPDF A4/A5 ; page gardée mise en PDF (texte, adresse, date) ; texte des PDF lu par pdf.js (40 pages) ; envoi : `CarnetV114.etat.piece = 'fiche:…' | 'doc:…'` (PDF joint, lien Drive pour WhatsApp/SMS) avec contrôle des droits.
- `bibliotheque.js` : lecture, PDF et livret des fiches en blocs ; « Faire ma version en blocs » ; ★ et filtre Favorites ; recherche plein texte ; documents : recherche, favoris, origine, mots-clés, envoi réservé aux documents libres. `v114.js` : pièce jointe fiche/document.

## Version 1.20.0 (14 décembre 2026 : « que l’application s’ouvre en plein écran, avec dans les réglages une option plein écran ou écran réduit » + « à l’ouverture, une fenêtre “Bienvenue Sarah sur ton application” » — liste 1 à 6 validée par l’ajout de Didier ; « Agrandie » retenue par défaut)

- `main.js` : `fenetre.json` garde désormais `mode` (agrandie / plein / reduite) en plus de la taille ; `lireFenetre` + `placerSurEcran` : agrandie et plein écran sur l’écran de la souris ; fenêtre réduite remise sur l’écran principal si elle n’est plus visible (écran débranché, ≥ 200 × 100 px visibles exigés) ou trop grande ; repli sur toute la zone de l’écran si « agrandir » ne prend pas (sans gestionnaire de fenêtres). F11 par `before-input-event` ; canaux `carnet:modeFenetre` (choix contrôlé) et `carnet:pleinEcran` ; événement `carnet:etatPleinEcran`. `preload` → `carnetFenetre` (`banc` vrai pendant le banc d’essai).
- `metier120.js` : réglages `fenetre.mode` (choix `MODES_FENETRE`) et `bienvenue {afficher, prenom, fermeture 0–60 s}` ; `prenomBienvenue` (réglage, sinon premier mot de la responsable), `salutation` (bonjour 5 h–17 h 59, bonsoir 18 h–21 h 59, bonne nuit sinon), `dateBienvenue`, `bienvenue` (séances non annulées du jour avec l’heure de `heureSeance`, choses à faire de l’accueil, échéances, phrase du jour ; aucun nom de famille).
- `v120.js` : fenêtre de bienvenue une fois par ouverture (sessionStorage), pas pendant les tests automatiques ; Entrée / Échap / clic à côté / « Commencer » ; « Ne plus afficher » ; réglages ajoutés à Apparence et Accueil avec boutons « Plein écran maintenant » et « Revoir la bienvenue » ; la page transmet le choix de taille à l’application à chaque application des réglages ; bouton « Quitter le plein écran » en haut (zone de survol). Menu Affichage : Plein écran (F11), Revoir la bienvenue.
- Page Claude : la taille est décidée par le navigateur (F11) ; la bienvenue s’affiche aussi.
- Pas de changement de format des données (version 16).

## Version 1.19.0 (12 décembre 2026 : « des lettres types pour demander des locations de salle et/ou de gîtes aux maires des localités autour de Séderon, 30 km autour » — liste 1 à 6 validée ; précisions : communes de départ Châteauneuf-Miravail, Montfroc (26) et Séderon, « 30 km autour de chacune », tous départements)

- `metier119.js` : 202 communes embarquées (geo.api.gouv.fr, décembre 2026 : centre, code INSEE, code postal) couvrant ~40 km autour des 3 centres (04, 05, 26, 84) ; `distanceKm` (haversine, vérifiée par projection plane), `communesProches` (≤ rayon d’au moins un centre, arrondi au dixième, tri par distance, filtres département/demandes/recherche sans accents), `choisirCentres` (1 à 6), élargissement par département (`lireGeoCommunes`, `ajouterCommunesAnnuaire`, 2 000 au plus). Réglages `lettres.rayon` 30 [1–60] et `lettres.relanceJours` 15 [3–120].
- Mairies : `d.mairies[insee]` {civilite, nomMaire, adresse, cp, ville, tel, mail, site, horaires, note, maj} ; `lireAnnuaireMairie` lit l’API de l’annuaire de l’administration (champs JSON écrits en texte, lus prudemment ; mail et site contrôlés) ; `choisirFicheMairie` garde la mairie principale. Sans nom de maire : « Madame la Maire, Monsieur le Maire ». Le nom du maire n’est pas cherché automatiquement (répertoire des élus non retenu : adresse instable) : champ facultatif.
- 8 lettres types (`MODELES_LETTRE`) à trous (`CHAMPS_LETTRE`), modifiables (`d.lettres.textes`), retour au texte d’origine ; `remplirLettre` (destinataire, appel, formule, lieu et date « 1er », signature, champs manquants signalés, personnes 1–500 entières) ; valeurs habituelles gardées (`d.lettres.params`, sans la phrase personnelle).
- Gîtes privés `d.gitesPrives` (300 au plus) ; demandes `d.demandesLieux` {cible mairie/gîte, modele, date, moyen, statut envoyee/oui/non/sans, relances, reponse, proposition {nom, adresse, capacite, prix, unite}, lieuId, stageId} (2 000 au plus) ; relance due `relanceJours` après l’envoi ou la dernière relance, ajoutée aux Échéances (type `demande`, famille « Demandes de salle ») ; `creerLieuDepuisDemande` → `d.lieux` (planning) ou `ajouterOrga(…, 'lieux')` (stage). Excel `mairies` et `demandes`. Données en version 16.
- `annuaire-main.js` : canaux `carnet:annuaireCommunes` (département contrôlé) et `carnet:annuaireMairie` (code INSEE contrôlé, nom sans guillemets), seulement vers `geo.api.gouv.fr` et `api-lannuaire.service-public.gouv.fr` (nouvelle adresse de l’annuaire depuis 2025), délai 20 s, message clair en cas de saturation (429) ; `preload` → `carnetAnnuaire`. Mode essai `CARNET_ANNUAIRE_FAUX=1` (`tests/annuaire-faux.js`), banc `tests/banc-annuaire.js`.
- `v119.js` : rubrique « Lettres aux mairies » (Mairies, Écrire, Suivi, Gîtes privés, Réglages), PDF jsPDF une page par lettre (logo, en-tête de l’association, adresse à 110 mm × 52 mm pour enveloppe DL à fenêtre), mail (messagerie ou Gmail avec la lettre PDF jointe, un mail par destinataire), copie, assistant (reçoit la lettre seulement), pastille des relances.
- Vie privée : rien n’est envoyé aux annuaires sauf un code de commune ou un département ; aucun nom d’adhérent dans les lettres ni vers l’assistant.

## Version 1.18.0 (12 décembre 2026 : « se connecter au site pour voir le nombre de visites et les faire apparaître dans les statistiques avec tous les détails possibles » — liste 1 à 8 validée, « valide tout » ; Didier ne sait pas si Sarah a Google Analytics)

- Site yoga-therapie-04.fr : WordPress + Elementor, aucun outil de statistiques repéré dans la page (à confirmer). Choix conseillé : extension gratuite **Koko Analytics** (sans cookies, données sur le site), lue par son API REST `/wp-json/koko-analytics/v1/` (`stats`, `posts`, `referrers`, `realtime`) avec le mot de passe d’application WordPress déjà relié dans Publier (`comptesPub.site` + secret `wp`), par `carnetWeb` (main, adresses `/wp-json/` en https seulement). Champs : stats {date, visitors, pageviews} ; posts {path, post_title, label, post_permalink, visitors, pageviews} ; referrers {url, visitors, pageviews} (anciennes versions : value, unique_hits).
- Option **Google Analytics 4** dans `gsheet-main.js` (compte Google déjà relié) : portée `analytics.readonly` à la demande (les autres droits sont redemandés tels quels), `gaProprietes` (Admin API accountSummaries) et `gaRapport` (Data API runReport) avec dimensions et mesures **fixées côté main** (jours, pages, sources, pays, villes, appareils), propriété `properties/<chiffres>`, dates vérifiées ; faux Google étendu (`tests/gsheet-faux.js`), 12 vérifications dans `banc-gsheet.js`.
- `metier118.js` : `d.siteStats` {source koko/ga/exemple, derniere, propriete, jours {date: {v, p, s?, duree?, n?}} (1 100 jours au plus), mois {AAAA-MM: {pages, sources, pays, villes, appareils}} (36 mois, 50 lignes), enDirect, erreur} ; lecture Koko/GA, `moisAMettreAJour` (12 mois la 1re fois, puis depuis la dernière lecture), `requetesKoko`, `requetesGA`, `erreurKoko`, périodes, `statsSite` (évolution vs période précédente de même durée, jours de semaine, meilleur jour, pages par mois entiers, origine avec « accès direct » = visiteurs du mois − visiteurs venus d’un autre site pour Koko), `effetPublications` (moyenne des N jours après, N = `site.effetJours` 3, contre les 7 jours d’avant, au moins 3 connus), `effetEnvois`, `stagesEtSite` (mots du titre ≥ 5 lettres hors mots vides), `siteEtAdhesions`, `conseilsSite`, Excel `site`, `resumeSiteIA` (chiffres seulement), guide, exemple fictif, migration v15.
- `v118.js` : Statistiques › Site internet (période, mise à jour, liaison Koko/Google, courbe SVG, conseils, assistant, Excel/PDF), visites de la semaine sur la carte « La saison en chiffres » de l’accueil, mise à jour automatique 6 s après l’ouverture puis toutes les heures (application installée).
- Vie privée : aucune donnée de visiteur, seulement des totaux ; l’assistant ne reçoit que des chiffres.

## Version 1.17.0 (12 décembre 2026 : « des alertes quand les dates de péremption du matériel ou de fin d’abonnement arrivent à échéance » — liste 1 à 6 validée, « Fais tout »)

- `metier117.js` : réglages `echeances` (jours1 30 [1–180], jours2 7 [0–60], peremption, materiel, abonnements, adhesions, notifier) ; `materiel[].peremption` (contrôlée dans `nettoyer()` de metier19) ; `d.abonnements` [{id, nom, fournisseur, categorie, montant, rythme mois/trimestre/semestre/annee/deuxans/unique, fin, tacite, preavisJours 0–365, contact, lien http(s)/mailto/tel seulement, note, actif, historique ≤ 30}] (500 au plus) ; `C.prochaineFin` (reconduction comptée depuis la date d’origine : un contrat du 31 revient au 31), `C.dateResiliation` (fin − préavis, seulement si reconduction), `C.coutAnnuelAbo`, `C.coutAbonnements`, `C.renouvelerAbonnement` (avance d’un cycle après la prochaine échéance ; dépense facultative, catégorie de dépense déduite ; montant contrôlé avant tout changement ; paiement unique → arrêté).
- `C.adhesionsAFinir` : actifs à jour pour la saison mais pas pour la suivante ; alerte dès 61 jours avant le 31 août.
- `C.echeances(d, auj)` : péremption, fin de vie du matériel (dont « à remplacer »), abonnements, date limite pour résilier (tant qu’elle n’est pas passée), adhésions, échéances de Réglages › Association ; niveaux bad (dépassé) / warn (≤ jours2) / info (≤ jours1) / ok ; `d.echeancesEtat` {clé: {vu} | {reporte}} — la clé contient la date, donc une nouvelle date redonne une alerte ; marques de plus de 400 jours oubliées, 500 au plus.
- `C.notificationEcheances` (une fois par jour, `d.echeancesNotif`) → `socleDisque.notifier` (Notification Electron) ; « À faire aujourd’hui » ; `ELEMENTS_AGENDA.echeances` (journée entière, à cocher) ; Excel `echeances` (nominatif : jamais par lien public) et `abonnements` ; modèle de message `readhesion` ; guide « Comment être prévenue… ».
- `v117.js` : rubrique « Échéances » (À traiter, Calendrier 12 mois filtré + Excel/PDF, Abonnements, Adhésions + relance vers Contacter, Réglages), pastille `#past-ech` et pastille sur « Accueil » en mode simple, Statistiques › Abonnements ; champ et colonne « Périme le » dans Le yoga › Matériel.
- Migration v14 : abonnements abîmés retirés, dates de péremption fausses effacées. Sauvegarde figée `tests/sauvegardes/v1.16.0.json`.
- Choix : les échéances de Réglages (assurance, AG) ne sont pas déplacées dans les abonnements (la convocation d’AG s’en sert) ; elles sont reprises dans la liste.

## Version 1.16.0 (12 décembre 2026 : « une sauvegarde automatique quand on ferme une fenêtre ou le logiciel »)

- `main.js` : `fermerAvecSauvegarde` sur l’évènement `close` de la fenêtre (hors banc d’essai) : `preventDefault`, envoi `carnet:avantFermeture` à la page, attente de `carnet:fermetureOk` (8 s au plus), puis fermeture réelle (et `app.quit()` si on quittait). Page plantée ou en chargement : fermeture directe.
- `preload.js` : `carnetFermeture.surFermeture(fn)`.
- `app/v116.js` : la saisie en cours est validée (évènement `change` + `blur`), puis `Socle.sauvegarde.sauvegarder('fermeture')` ; message « Sauvegarde avant fermeture… ». Page Claude : `visibilitychange`/`pagehide` → sauvegarde si `_modifie`. Fiche (panneau `#detail`) refermée après un changement → sauvegarde `auto` (2 min mini entre deux).
- Essais : `electron116` (fermer la fenêtre) et `electron116b` (quitter) : fermeture en ~120 ms, fichier `…-fermeture.json` contenant la saisie non validée.
- ⚠️ À reporter dans `didail84/socle` (même mécanisme utile pour tous les logiciels).

## Version 1.15.0 (11 décembre 2026 : « dans les statistiques, les messages ou sondages envoyés, pourcentage de retour favorable ou pas, qui répond ou pas, et toute autre statistique du mailing » — liste 1 à 8 validée, « Valide tout »)

- Limite dite à Didier : ni l’ouverture des mails ni la lecture des WhatsApp/SMS ne sont mesurées (pas de pixel espion, RGPD) ; on suit les réponses et les effets.
- `metier115.js` : `d.campagnes` [{id, date ISO, moyen, modele, objet, apercu, groupe, destinataires, reponses {id: {r, date, source, dateMail}}, sondageId, cible stage, threads}] ; `C.nouvelleCampagne`, `C.repondreCampagne`, `C.lireReponsesCampagne`, `C.noterReponsesMail`, `C.effetsCampagne` (venue, réservation, inscription datée au stage, paiement, refus daté `contactRefusDate`, fenêtre `contact.delaiEffet` 3–60 j), `C.bilanCampagne`, `C.statsMessages` (global, par moyen/modèle/jour/créneau/âge/genre/ville/ancienneté, meilleur moyen par âge, jamais ≥ 3 sans retour, toujours, saturation `contact.maxParMois`), `C.conseilsMessages`, Excel `campagne`, feuilles « Envois » et « Campagnes » du classeur, `resumeStatsIA` avec les envois.
- Listes d’appels → campagne « appel » ; « répondu » = réponse (retirée si l’état change).
- Sondage relié : choix 1 favorable, choix 2 défavorable, autres neutres ; pas de délai inventé.
- `gsheet-main.js` : portée `gmail.metadata` à la demande ; `envoyerMail` renvoie les identifiants de fil ; `reponsesMail` lit seulement From et Date des fils envoyés (100 au plus, identifiants hexadécimaux) ; vérification toutes les 30 minutes et à la demande.
- Migration v13 : le journal de contact (`groupe`) devient des campagnes « Avant la 1.15 ».
- Correction des lectures simultanées du fichier de liaison (agenda, HelloAsso, Google), faite en 1.14 et testée ici aussi.

## Version 1.14.0 (11 décembre 2026 : moyens de contact par profil, sondage WhatsApp, envois groupés mail/WhatsApp/SMS/appel, fichier Excel, + statistiques pour changer de stratégie — « Fais tout »)

Liste validée 1 à 11 + page de statistiques. Questions restées sans réponse (téléphone Android ou iPhone, contenu Excel) : réglage `contact.telephone` (Android par défaut) et tous les contenus Excel proposés.
- `metier114.js` : `C.moyensContact` (case jamais touchée = oui si la coordonnée est valable ; refus = rien), `C.lienAppel` / `C.lienSms` (Android `sms:a;b?&body=`, iPhone `sms:/open?addresses=a,b&body=`) / `C.liensMailGroupe` (copie cachée, paquets de 40 et < 1 400 caractères), `C.personnesGroupe`, `C.destinataires`, `C.remplirModele` ({prénom} {nom} {date} {heure} {séance} {lieu} {places} {association} {signature}), journal `d.contacts` (5 000 lignes au plus), listes d’appels `d.appels`, `C.momentCalme`, `C.vcard`.
- Sondages `d.sondages` : WhatsApp ne permet pas de créer un sondage par logiciel → texte à coller (question + choix) ou réponses par numéro ; `C.repondreSondage` réserve (choix 0) ou désiste (choix 1) pour une séance à venir ; `C.lireReponsesSondage` lit « Nom : 1 », « Nom oui », lignes de WhatsApp.
- Excel : `C.tableauExcel` (7 contenus), fichier par SheetJS dans l’application, CSV dans la page. `C.EXCEL_PERSONNEL` : jamais de lien public pour une liste avec des noms.
- `gsheet-main.js` devient « compte Google » : portées à la demande (`spreadsheets(.readonly)`, `gmail.send`, `drive.file`, `include_granted_scopes`), `envoyerMail` (MIME multipart, Bcc par 50, copie à Sarah, objet encodé UTF-8, pièces xlsx/csv/pdf/vcf ≤ 8 Mo, 300 destinataires au plus, arrêt propre à la limite du jour), `deposerFichier` (Drive multipart + permission lecteur « anyone »).
- Statistiques : `C.analyseStrategie` (période 3 m / 6 m / saison / 12 m / tout, filtre lieu ou cours) → profil, fréquentation, croisements (âge, genre, ville, ancienneté, niveau × venues/mois, moment, cours, contact), fidélité (conversion des essais, rétention 1/3/6 mois, cohortes, inactifs), argent, stages, communication ; `C.conseilsStrategie` (règles chiffrées, seuils ≥ 4–5 personnes) ; `C.classeurStats` ; `C.resumeStatsIA` sans aucun nom.
- Interface `v114.js` : rubrique `contacter` (6 onglets), onglet « Analyse et stratégie » dans Statistiques, champs genre/contact dans la fiche (`ui.js` formAdherent), section « Contacter » de la fiche.
- Données v12 : `contacts`, `sondages`, `appels` ; `adherent.genre`, `contactWhatsapp/Sms/Appel/Mail`, `contactPrefere`, `contactRefus`.
- ⚠️ Gmail (`gmail.send`) est une portée « restreinte » chez Google : en mode test, ça marche pour le compte de Sarah ajouté comme testeur ; la liaison peut devoir être refaite au bout de 7 jours.

## Version 1.13.0 (11 décembre 2026 : « ses clients s’inscrivent pour les séances sur Google Sheet : comment faire le lien ? » + « l’envoi de la feuille par WhatsApp » — « Fais tout » : points 1 à 8 validés)

Pas de capture de la feuille fournie : les trois formats courants sont reconnus et tout se règle à la main (format, colonnes par titre ou lettre).
1. Lecture : `gsheet-main.js` (OAuth bureau comme l’agenda, PKCE, fichier `gsheet-liaison.bin` chiffré safeStorage ; identifiants de l’agenda réutilisables), portée `spreadsheets.readonly`, `spreadsheets` seulement si l’écriture des places est demandée. Partout : `.csv`/`.tsv`/`.txt`, `.xlsx` (bureau) ou copier-coller (`C.lireTableau`). Relecture auto (`gsheet.auto`, `gsheet.minutes` 5–240) qui n’enregistre que les inscriptions sûres.
2. Personnes : `C.rapprocherPersonne` — mémorisé > mail > téléphone (numéro WhatsApp) > nom exact sans ordre ni accents ; prénom + initiale, nom seul, homonymes → proposés seulement. Choix retenus dans `d.gsheet.correspondances`.
3. Séances : `C.rapprocherSeance` — date (séances générées au besoin), heure à 20 min près, nom du cours ou mot marquant du lieu ; cours annulé → à vérifier.
4. `C.planFeuille` / `C.appliquerFeuille` : clé = nom normalisé | date | heure ; `C.reserver` (attente si complet) ; « nouveau » crée une fiche essai (une seule par nom dans un même enregistrement) ; ligne disparue → `C.desister` seulement si cochée.
5. Rubrique `gsheet` (`v113.js`) : Inscriptions / Envoyer par WhatsApp / Places dans la feuille / Liaison et colonnes.
6. Sans liaison : fichier ou copier-coller, même rapprochement.
7. `C.tableauPlaces` écrit en RAW dans l’onglet `gsheet.ongletPlaces` (créé au besoin, vidé puis rempli), jamais l’onglet des inscriptions.
8. `C.messageFeuille` (lien de la feuille ou `gsheet.lienEnvoi` pour un formulaire, séances 1–6 semaines, places), au groupe (`wa.me/?text=`), à une personne, à plusieurs (un à la fois : WhatsApp n’autorise pas l’envoi automatique) ; rappel `gsheet.rappelJour` (1–7) dans « À faire ».
- Données v11 : `d.gsheet = {derniere, dernierEnvoi, correspondances, inscriptions, ignorees}`.
- ⚠️ Comme pour l’agenda : tant que le projet Google reste « en test », Google peut demander de relier le compte de nouveau au bout de 7 jours.

## Version 1.12.1 (11 décembre 2026 : « récupérer le logo du site, l’arbre avec une personne qui médite, et l’insérer sur la page d’accueil »)

- `app/logo-association.png` (480 × 334, fond transparent) : découpé dans la capture d’écran du site envoyée par Didier (le site n’est pas joignable depuis l’atelier), fond beige retiré.
- Accueil : médaillon beige dans le bandeau, à la place du lotus. Barre latérale : à la place de l’icône. PDF : logo par défaut si `documents.logoId` est vide.
- Qualité : image légèrement floue en très grand (venue d’une capture) ; si Sarah a le fichier d’origine, il suffit de remplacer `app/logo-association.png`.

## Version 1.12.0 (demandée le 11 décembre 2026 : « paiement en ligne avec HelloAsso en option, cocher/décocher, pareil pour le suivi plus poussé ; laisse tomber le point C mais installe l’assistant IA pour l’aider sur tout »)

Liste validée (A1–A5, B6–B10) + assistant IA. On ne sait pas si l’association a un compte HelloAsso : tout est installé, options décochées par défaut.
- Options : `reglages.options.{helloasso, therapie, assistant}` ; classes `html.opt-off-*` cachent vues, tuiles et bouton IA ; une vue d’option décochée propose de l’activer.
- HelloAsso (`metier112.js`, `helloasso-main.js`, `tests/helloasso-faux.js`, `tests/banc-helloasso.js`) : liens validés (https, helloasso.com ou bac à sable) ; `liensPaiement` ajoutés à `infosPratiques`, `confirmationInscription`, QR des flyers, modèles de l’assistant ; API v5 côté main (client_credentials, jeton 30 min en mémoire, identifiants chiffrés safeStorage), `GET /organizations/{slug}/orders` (100 par page, 20 pages au plus) → `commandesVersCSV` → `importerHelloAsso` existant (réf. `helloasso:<id>`, sans doublon) ; paiement immédiat `POST checkout-intents` (page valable 15 min, vérifiée toutes les 5 s), `enregistrerCheckout` une seule fois. ⚠️ La forme exacte des commandes (champs `amount.total`, `payer`, `payments[].state`) est à vérifier avec un vrai compte : lecture défensive.
- Suivi en yoga thérapie : `d.therapie` = conteneur chiffré {v, algo, iter 210 000, sel, iv, donnees} ; en clair seulement en mémoire (V.changerT chiffre à chaque modification) ; code jamais enregistré ; refermé après `therapie.verrouMinutes` ; resynchronisation après Ctrl+Z ; tendance = moyenne des k dernières − k premières notes « avant » (k = min(3, n/2)).
- Assistant : `contexteIA` (association, cours, stages à venir, tarifs — sans adhérents ni santé), 12 `TACHES_IA` avec `prompt` et `modele` hors ligne ; passe par `Socle.ia` (Gemini dans l’appli, Claude dans la page, sinon modèles) ; règle hors ligne « comment faire » branchée sur les guides.

## Version 1.11.0 (demandée le 11 décembre 2026 : durée de vie du matériel + organisation de stage ou séminaire ; ajouts validés : salle prêtée ou louée, tout ce qui est facturable dans le prix, frais et honoraires répartis sur tous les participants)

Liste validée en bloc (points A1–A6, B7–B17 du message du 11/12). Choix : les régimes et allergies (données de santé) ne sont gardés que jusqu’à la fin du stage (`purgerRegimes`, appelé à la migration et à l’affichage). Pas de cas réel fourni : jeu d’essai = séminaire d’exemple `stg-2` (3 jours, gîte 150 €/j, repas 107 €/pers., 3 chambres 440 €, Sarah 150 €/j nourrie et logée → 201 € / 245 € logé, seuil 12). Tâches sur l’accueil et le tableau de bord, pas dans le calendrier (le calendrier est synchronisé avec Google/Outlook : pas d’événements « tâche » ajoutés).
- `yoga.js` : `dureeMois`, `usure`, `sourceDuree` par type (tapis 18 mois d’après Hugger Mugger « 6 mois à 2 ans » ; autres : estimations marquées à confirmer).
- `metier19.js` : `ajouterMois`, `vieMateriel`, `finsDeVie`, durée par ligne (1–600 mois), option `remplacements`, alertes.
- `metier111.js` : `orgaStage`, schémas de saisie contrôlés (`majOrga`, `ajouterOrga`, `retirerOrga`), `prixStage` (frais fixes / N + repas, × marge, arrondi au-dessus ; supplément = couchage / logés prévus ; lit et repas des intervenants dans les frais fixes), `appliquerPrixStage`, `prixInscrit`, `budgetStage` enrichi (sans double compte du lit de l’intervenant), `comparerLieux`, `tachesStage`, `placerDansChambre`, `regimesStage`, `materielStage`, `infosPratiques`, `confirmationInscription`, `dupliquerStage` (+364 j), migration v9, accueil.
- `v111.js` : vue `orga` (10 onglets), bouton « Organiser » dans la fiche d’un stage ; `ui.js` : ce que doit chaque inscrit tient compte du supplément logé.

## Version 1.10.0 (demandée le 11 décembre 2026 : « ajoute l’onglet matériel »)

Onglet « Matériel » de la rubrique « Le yoga ». Catalogue `CDS_YOGA.MATERIEL` (9 types, besoin indispensable/conseillé/option, quantité par élève, offres par gamme avec prix, vendeur et lien, relevé du 11/12/2026). `app/metier19.js` : inventaire `d.materiel` (données v8, migration qui répare les lignes abîmées), `materielUtilisable` (hors « à remplacer »), `valeurMateriel`, `besoinsMateriel` (élèves 0–500 entiers, + enseignante, options, gamme), `depenseMateriel` (dépense catégorie Matériel). Quantités entières 0–10 000, prix ≥ 0, sinon message clair. Sauvegarde 1.9.0 figée dans `tests/sauvegardes`.

## Version 1.9.0 (demandée le 10 décembre 2026 : « enlever les massages, garder le yoga et surtout le Hatha yoga » + lexique des yogas)

Recentrage d’après la page « Sarah Paquet, professeur de Hatha Yoga » du site (séances collectives de Hatha yoga, yoga thérapie, ateliers, stages en immersion). Retirés : 8 fiches de massage, 7 fiches « mode de vie » (2 transformées en yoga : routine du matin, pause sur chaise), relaxation de Jacobson, visualisation, marche consciente ; livres de massage, d’alimentation et de pleine conscience ; ressources « étirements » et « alimentation » ; flyer « Atelier massage » (→ « Atelier Hatha yoga », ancien appel redirigé) ; mot-dièse #bienetre. Catégories de fiches : Hatha yoga, Pranayama, Relaxation et méditation yoguiques, Tradition et philosophie (`CDS_CATEGORIES_RETIREES` range les anciennes fiches personnelles en yoga, sans toucher aux données). Ajouts : `app/yoga.js` (`CDS_YOGA` : 30 styles, Hatha, 13 pranayamas, 20 asanas, 48 mots, recherche, comparaison, contrôle du contenu) et `app/v19.js` (rubrique « Le yoga », 7ᵉ rubrique du mode simple), 10 fiches Hatha. Bienfaits formulés avec prudence, contrôle automatique contre les promesses médicales.

## Choix techniques

- Electron 43.7.11 (comme Berge & Bois), une seule base de code avec la page Claude (mode réduit si `window.socleDisque` absent).
- `app/metier.js` : toutes les règles, sans interface (testé sous Node). `app/ui.js` : interface. Données : une clé `carnetdesoi.donnees` (JSON versionné, `CDS.migrer`).
- **Recettes = liste unique des paiements** (cartes, adhésions, accompagnements et stages y renvoient) → la comptabilité ne peut pas compter deux fois.
- Solde d’un adhérent = séances achetées − présences aux cours non annulés (les essais sont à part et gratuits).
- Socle 3.1 (`didail84/socle`) branché par `app/socle/hote-carnet-de-soi.js` ; suite déclarée **famille** (seule suite proche parmi les 4), couleur sauge `#4A7C6F`. Profil par défaut « Sarah » ; astuces du jour du socle coupées (elles parlent de chantier).
- Médiathèque (`app/media.js`) : photos des flyers et PDF dans IndexedDB (`carnetdesoi-media`), réduites à 2400 px ; **hors de la sauvegarde automatique du socle** (qui ne suit que localStorage) → bouton « Sauvegarder documents et photos » (JSON base64). Données v2 : `flyers`, `depots`, `documents`, `fiches`.
- Modules ajoutés par `CarnetUI.ajouterVue(cle, titre, rendu, après)` et `CarnetUI.ajouterActions`.
- Notes privées : chiffrées par `Socle.securite.chiffrer` (AES-256) avec un mot de passe que Sarah choisit ; jamais stocké.
- Vacances : zone B (académie d’Aix-Marseille) ; Séderon (Drôme) est en zone A, réglable dans Planning › Vacances.

- 1.2 : `app/editeur/rendu.js` (RENDU) dessine flyers et documents (écran, images, PDF net : texte en TTF intégré, formes vectorielles, champs AcroForm, le reste en image 300 ppp ; l’ombre d’un texte part seule en image sous le vrai texte). jsPDF : **pas de compression quand il y a des champs** (sinon le formulaire est illisible). `app/editeur/editeur.js` (EDITEUR) : éditeur commun aux flyers (`recto`/`verso`) et documents (`pages[]`). `app/editeur/accessoires.js` : 71 accessoires + 9 pastilles dessinés en code. Polices @fontsource (OFL) en woff2 (écran) et TTF (PDF).
- 1.2 : `app/studio.js` (pdf.js 3.11 pour afficher, RETOUCHE/pdf-lib pour écrire ; caviardage = page refaite en image à 200 ppp). `app/publication.js` (PUB, règles et requêtes, testé sous Node) + `app/publier.js` (écran et envoi). Requêtes Internet par `main.js` (`carnet:web`, adresses limitées à graph.facebook.com, graph.instagram.com et `/wp-json/`) ; secrets par `safeStorage` (fichier `comptes-publication.bin`, hors sauvegardes). Instagram : images mises au rapport 4:5–1,91:1 puis envoyées en photo Facebook non publiée pour obtenir une adresse publique ; programmation Instagram gardée par l’application (envoi quand elle est ouverte). Données v3 : `creations`, `publications`, `polices`, `comptesPub`.

- 1.3 : `app/pictos.js` (PICTOS) : 34 dessins en coordonnées 0–100, rendus en SVG (écran) et en traits jsPDF (PDF vectoriel). `app/livres.js` : CDS_LIVRES (30 livres, ISBN vérifiés sur notices le 10/12/2026, clé de contrôle testée), CDS_RESSOURCES (15 liens). Les fiches d’autres organismes ne sont jamais copiées dans le logiciel (droits d’auteur) : seulement des liens. Couvertures chargées depuis covers.openlibrary.org quand l’ordinateur est en ligne (sinon vignette dessinée). Données v4 : `livres`, `suiviLivres`.

- 1.4 : `app/metier14.js` (règles 1.4, ajoutées à CDS, testées sous Node) ; `app/sequences.js` (SEQUENCES : 35 postures avec phase, niveau, zones, précautions ; budget de relaxation ≥ 15 %, total = durée exacte, hasard à graine) ; `app/v14.js` (écrans, branchés dans `ui.js` par `window.CarnetV14`). Le désistement tardif décompté entre dans `CDS.soldeSeances`. HelloAsso : pas d’API (il faudrait un compte développeur) → export CSV importé, colonnes devinées et modifiables, référence `helloasso:…` contre les doublons. Banque : CSV avec Montant ou Crédit/Débit ; un pointage = `{op, cible}`. Fiche d’entrée : réponses de santé uniquement sur le papier ou le PDF de la personne. Lecture à voix haute : `speechSynthesis` (voix française du système). Données v5 : `rappelsFaits`, `imports`, `pointages`, `satisfaction`, `seancesCreees`, `defis` ; séances : `reserves`, `attente`, `desistements`, `promus` ; `asso.annulation`, `asso.lienSatisfaction`.

- 1.5 : `app/metier15.js` (réglages : valeurs par défaut, bornes, choix, export/import ; début de saison réglable ; accueil ; phrase du jour ; anniversaires ; rappels réglables ; export .ics RFC 5545 avec fuseau Europe/Paris, échappement et pliage à 75 octets ; homographie pour redresser une photo). `app/v15.js` (accueil, flèches fleurs par MutationObserver sur `#vue` et `#detail-contenu`, impression, numérisation, documents des adhérents, pointage, .ics, aide, défilement) et `app/v15-reglages.js` (onglets Réglages, application des réglages, logo et mentions sur les PDF). Réglages dans `d.reglages` (sauvegardés avec les données) ; état replié des sections et dernière copie USB dans le stockage du socle (propre à l’ordinateur). `main.js` : `carnet:imprimantes`, `carnet:imprimer` et `carnet:pdf` (page HTML sans script dans une fenêtre cachée, `print` / `printToPDF`, marges et numéros par `@page`), `carnet:scanner` (PowerShell + WIA `ShowAcquireImage`, conversion JPEG, messages clairs : aucun scanner, occupé, pas de papier, annulé), `carnet:copieCle` (dossier choisi dans la fenêtre système, écriture puis relecture et comparaison SHA-256). Données v6 : `reglages`, `adherents[].documents`.

- 1.6 : `app/metier16.js` (menu simple et correspondance des écrans, 29 guides « Comment faire ? » avec recherche par mots et racines, lexique, missions, travail et contrôles des assistants, mise en route, rentrée sans doublon, détecteur de jargon ; réglages `apparence.mode`, `apparence.bulles`, `aide.contact`). `app/v16.js` (mode simple : `#nav-simple` à côté de `#nav`, classe `mode-simple` ; vue « outils » ; moteur d’assistant générique ; mise en route quand les données sont vides et la visite pas faite, la visite du socle étant suspendue puis relancée ; bulles par `data-act`/`id` ; « Annuler » = historique du socle, proposé dans la notification de `modifier` ; formulaire « sale » retenu par `fermerDetail` ; entraînement = mode démo du socle avec l’exemple, sans copie de sécurité automatique pendant ce temps ; capture d’écran par `carnet:capture`). La série commune passe en mode complet par `tests/avant-serie.js` pour visiter toutes les rubriques ; le mode simple est vérifié par le parcours 1.6.

- 1.7 : `app/metier17.js` (règles testées sous Node : heures, temps de route = km aller-retour ÷ 2 ÷ vitesse, au 5 min supérieur ; liste unique des rendez-vous avec une **clé stable** par rendez-vous — `cours:<cours>:<date d’origine>`, `ind:<id>`, `stage:<id>:<jour>`, `form:<id>:<session>` ; chevauchements, route et marge entre lieux ; créneaux libres ; déplacement — une séance déplacée garde `dateOrigine`, `seanceDu` la reconnaît pour ne jamais recréer de doublon ; formations ; ce qui part vers l’agenda, formats Google Calendar v3 et Microsoft Graph, heure de Paris par `Intl`). Données v7 : `formations`, `disponibilites`, `agendaSync` (identifiants des rendez-vous envoyés, heures occupées : jamais de jeton).
- 1.7 : `agenda-main.js` (partie principale seulement) : OAuth 2.0 « application de bureau » avec PKCE (S256) et `state`, réponse sur une adresse locale 127.0.0.1 (et ::1) au port choisi par le système ; Google : `calendar.app.created` (crée et gère seulement son propre calendrier) + `calendar.freebusy` (heures occupées, jamais le contenu) ; Microsoft : `Calendars.ReadWrite`, `User.Read`, `offline_access`, client public, redirection `http://localhost`. Jetons et identifiants d’application chiffrés par `safeStorage` (DPAPI sous Windows) dans `agenda-liaison.bin` : jamais dans la page, les données ou les sauvegardes. Si l’écriture chiffrée échoue, rien n’est gardé en mémoire.
- 1.7 : synchronisation **sans état fragile** : le contenu du calendrier dédié est relu à chaque fois (repère `carnetCle` en propriété privée Google / propriété étendue Outlook) ; on crée ce qui manque, on met à jour, on retire les doublons et ce qui a disparu ; un rendez-vous ajouté à la main dans ce calendrier n’est jamais touché ; le passé hors fenêtre (7 jours avant → 120 jours après, réglable) non plus. Un « Annuler » ou une restauration ne peut donc pas créer de doublons. Automatique : coup d’œil chaque minute (aucun échange s’il n’y a rien à faire), relecture complète toutes les 15 minutes.
- 1.7 : `app/v17.js` (écrans) : calendrier (grille à 48 px par heure, glisser-déposer au quart d’heure, fantôme, hachures de route, occupé), assistants « cours particulier » et « formation » ajoutés au moteur d’assistants de la 1.6, disponibilités, Formations (PDF attestations, émargement, programme avec jsPDF), bloc Réglages › Calendrier et agenda, état de la synchronisation. `tests/agenda-faux.js` : faux Google et faux Outlook en mémoire (vérifient PKCE, state, jeton, formats) pour `tests/banc-agenda.js` et l’essai Electron (`CARNET_AGENDA_FAUX=1`).

- 1.8 : `app/metier18.js` (numéro au format international pour `wa.me`, lien avec message déjà écrit, lien sans numéro = « choisir la personne ou le groupe », réglage `aide.whatsapp`) ; `app/v18.js` (ouverture par `socleDisque.ouvrirExterne`, Besoin d’aide). WhatsApp ne permet pas d’envoyer à plusieurs personnes par lien : pour un groupe, WhatsApp s’ouvre avec le message prêt et Sarah choisit le groupe. **Numéro du créateur jamais dans le code** (dépôt public) : `app/createur.json` (ignoré par git) écrit par `release.yml` depuis les secrets GitHub `CREATEUR_WHATSAPP` et `CREATEUR_COMMUNAUTE`, lu par le socle seulement dans l’application installée ; sinon Réglages.

## Contrôle qualité

- Banc métier 1.8.0 : 82 cas / 1 218 contrôles (numéros et liens WhatsApp à la main) ; banc du socle 3.2.0 : 95 cas ; série commune 140/140 ; test du test 146/155 (94 %) ; parcours WhatsApp 14 contrôles ; lecture de `createur.json` vérifiée dans l’application.

- Banc métier 1.7.0 : 81 cas / 1 200 contrôles (heures et temps de route à la main, semaine type avec chevauchements calculés à la main, créneaux libres refaits minute par minute, déplacements sans doublon, formations, ce qui part vers l’agenda, heure de Paris au changement d’heure, migration v7) ; banc de la liaison d’agenda 63 vérifications (faux Google et faux Outlook) ; série commune 140/140 (20 rubriques, 8 anciennes sauvegardes) ; test du test 161/175 erreurs introduites détectées (92 %).

- Banc métier 1.6.0 : 72 cas / 1 052 contrôles (menu simple, 13 questions « Comment faire ? » vérifiées, assistants à la main, mise en route, rentrée : 53 mardis à la main puis recompte indépendant avec les vacances, limites exactes) ; série commune 128 cas (7 anciennes sauvegardes relues, dont `v1.6.0.json`) ; test du test étendu à `metier16.js` : 126/137 (92 %) ; parcours débutant 45 contrôles (chaque tâche courante en 1 clic depuis l’accueil, aucun mot technique sur 12 écrans) ; capture d’écran vérifiée dans le vrai logiciel.

- Banc métier 1.5.0 : 65 cas / 947 contrôles (bornes des réglages, saison réglable à la main dont 29 février, anniversaires au passage d’année, phrase du jour par numéro de jour, accueil, .ics vérifié ligne à ligne, homographie et taille du document redressé) ; série commune 126 cas (sauvegarde `v1.5.0.json` ajoutée, 6 anciennes sauvegardes relues, 83 champs piégés) ; test du test étendu à `metier15.js` : 100/111 (90 %, il a trouvé un vrai défaut : un caractère incomplet faisait planter l’export agenda, corrigé) ; parcours navigateur 1.5 : 42 contrôles ; essai dans le vrai logiciel Electron : aperçu PDF A4 avec en-tête et numéros de page.

- Banc métier 1.4.0 : 55 cas / 765 contrôles (réservations et désistements calculés à la main, solde avec désistement décompté, rappels, CSV, import HelloAsso sans doublon, rapprochement bancaire, moyennes de satisfaction, durée exacte des séances composées, cas limites) ; série commune 112 cas (sauvegarde `v1.4.0.json` ajoutée) ; test du test étendu à `metier14.js` : 64/71 (90 %) ; parcours navigateur 1.4 : 33 contrôles.

- Banc métier 1.3.0 : 46 cas / 664 contrôles (dont ISBN calculés à la main, pictogrammes, repères officiels des fiches alimentation et hydratation) ; série commune 112 cas ; test du test 37/40 ; parcours navigateur 1.3 : 13 contrôles.

- Banc métier 1.2.0 : 42 cas / 367 contrôles (texte enrichi, format Instagram, versions et contrôles par réseau, requêtes WordPress/Meta, file d’attente, modèles de documents) + banc RETOUCHE 20 contrôles (`tests/banc-pdf.js`) + parcours navigateur 37 contrôles (éditeur, Studio, Publier avec serveurs simulés).

- Banc métier 1.1.0 : 33 cas / 278 contrôles (formats ISO 216 et pixels à 300 ppp, planches, modèles, distribution, fiches, migration 1.0 → 1.1) ; 1.0.0 : 27 cas / 151 contrôles (A références : tarifs du site, calendrier officiel ; B double calcul ; C cohérence + cas limites ; D cas réels à compléter).
- Série commune du socle : 98 cas justes en 1.1.0 (91 en 1.0.0) (visite, 70 champs piégés, sauvegardes + `tests/sauvegardes/v1.0.0.json`, exports, hors ligne, charge, liens).
- Série commune 1.2.0 : 110 cas justes ; test du test 37/40 (92,5 %, 3 erreurs non vues = changements sans effet).
- Test du test : 37/40 en 1.1.0 (92,5 %, zone : règles de gestion, hors mise en page des modèles), seuil 0,9.

## Historique

- **1.33.0** (2026-12-16) — icône du logiciel sur le Bureau et dans le menu Démarrer (Réglages › Apparence), proposée au premier lancement.
- **1.32.0** (2026-12-15) — en-tête des imprimés (logo, coordonnées réglables), appel sur l'iPhone hors ligne, cartes d'adhérent à QR code, campagne de réinscription, budget prévisionnel et trésorerie.
- **1.31.0** (2026-12-15) — page « Les versions » : toutes les versions en une ligne chacune, détail repliable.
- **1.30.0** (2026-12-15) — visite : « Passer » à côté de « Suivant », bouton « Visite » en haut ; Réglages › Rubriques affichées.
- **1.29.0** (2026-12-14) — visite parlée : bouton « Suivant » entre le mot de Noël, la présentation et chaque chapitre ; durées justes.
- **1.28.0** (2026-12-14) — mot de Noël de Didier avant la visite (jusqu'au 6 janvier), voix la plus naturelle et lecture phrase par phrase, choix de la voix.
- **1.27.0** (2026-12-14) — visite parlée : présentation d'une minute et 8 chapitres, proposée au premier démarrage (case pour chaque démarrage), nouveautés après mise à jour.
- **1.26.0** (2026-12-14) — dossier des sauvegardes au choix ; intervenants et prestataires ; factures et devis ; dépenses à payer et compta par prestataire / voiture ; voiture (trajets, indemnités kilométriques, entretien, pleins).
- **1.25.0** (2026-12-14) — grand contrôle (saison, sauvegardes, installateur Windows, 10 ans, sécurité) ; subventions, lettre du mois, parrainage, ANCV et Pass'Sport, plein air, musique.
- **1.24.0** (2026-12-14) — visios : lien Google Meet automatique ou lien libre, envoi, rappels, « Rejoindre » sur l'accueil.
- **1.23.0** (2026-12-14) — photo d'identité, photothèque, vidéothèque (import, webcam, vidéo de fiche, retouche, diffusion avec droit à l'image).
- **1.22.0** (2026-12-14) — nouveau nom : « Un chemin vers Soi » (données, sauvegardes et mises à jour gardées).
- **1.21.0** (2026-12-14) — créateur de fiches d’exercice en blocs, récupération de pages et PDF sur Internet, images libres, favorites, recherche plein texte.
- **1.20.0** (2026-12-14) — ouverture agrandie (réglage : agrandie, plein écran total, réduite), F11, fenêtre de bienvenue.
- **1.19.0** (2026-12-12) — lettres aux mairies : communes à 30 km de Châteauneuf-Miravail, Montfroc et Séderon, coordonnées depuis l’annuaire officiel, 8 lettres types, PDF/mail, suivi et relances, création du lieu.
- **1.18.0** (2026-12-12) — statistiques du site internet (Koko Analytics ou Google Analytics), croisements avec les publications, envois, stages et adhésions.
- **1.17.0** (2026-12-12) — alertes d’échéances : péremption du matériel, abonnements et contrats (reconduction, préavis, renouvellement), adhésions de fin de saison, notification Windows, agenda.
- **1.16.0** (2026-12-12) — sauvegarde automatique à la fermeture de la fenêtre, du logiciel, de l’onglet (page) et des fiches.
- **1.15.0** (2026-12-11) — suivi des envois : réponses, effets, statistiques des messages et sondages, réponses Gmail repérées.
- **1.14.0** (2026-12-11) — contacter (fiche, envois groupés, sondages, appels, Excel, vCard) et statistiques « Analyse et stratégie ».
- **1.13.0** (2026-12-11) — inscriptions par Google Sheet (lecture, rapprochement, réservations, places dans la feuille, envoi WhatsApp).
- **1.12.1** (2026-12-11) — logo de l’association sur l’accueil, le menu et les PDF.
- **1.12.0** (2026-12-11) — options à cocher : paiement en ligne HelloAsso, suivi en yoga thérapie chiffré, Mon assistant.
- **1.11.0** (2026-12-11) — durée de vie du matériel ; rubrique « Organiser un stage » avec prix conseillé qui répartit salle, honoraires et frais sur tous les participants.
- **1.10.0** (2026-12-11) — onglet « Matériel » : matériel du Hatha yoga et prix comparés, inventaire de l’association, besoins et coût pour équiper un cours, liste d’achat PDF.
- **1.9.0** (2026-12-10) — recentrage sur le yoga et le Hatha yoga (massages et mode de vie retirés), rubrique « Le yoga » : lexique de 30 styles, Hatha yoga, pranayama, postures, mots sanskrits ; 10 fiches Hatha.
- **1.8.0** (2026-12-10) — WhatsApp : fiche adhérent, tous les messages prêts, Besoin d’aide ; socle 3.2.0 « Contacter le créateur » et communauté.
- **1.7.1** (2026-12-10) — corrections : heure d’une séance déplacée partout (`CDS.heureSeance`), glisser-déposer sans défilement, impression des jours, onglets des réglages, valeur refusée, vue réglée, saison du bilan, réglage d’agenda incohérent.
- **1.7.0** (2026-12-10) — un seul calendrier (jour/semaine/mois), clic sur un moment libre, glisser pour déplacer + message, chevauchements avec route, Formations données et suivies, disponibilités, impression, liaison Google Agenda / Outlook.
- **1.6.0** (2026-12-10) — mode simple, accueil à tuiles, assistants pas à pas, mise en route, visite, bulles, Comment faire, Annuler, entraînement, Besoin d’aide, mots simples.
- **1.5.0** (2026-12-10) — accueil dans le style du site, imprimer avec aperçu, scanner et photo redressée, flèches fleurs, réglages complets, barres de défilement et panneaux à glisser, aide par écran, pointage à gros boutons, export agenda, anniversaires, copie USB vérifiée.
- **1.4.0** (2026-12-10) — réservations et liste d’attente, annulation tardive, rappels, HelloAsso, relevé bancaire, fiche d’entrée, relevé personnel, séances composées et mode en cours, défis, satisfaction, diaporama d’AG.
- **1.3.0** (2026-12-10) — 21 nouvelles fiches illustrées, alimentation et hydratation, Livres, Ressources gratuites.
- **1.2.0** (2026-12-10) — éditeur enrichi, Studio PDF, Publier.
- **1.1.0** (2026-12-10) — flyers, distribution, bibliothèque de fiches et de documents PDF.
- **1.0.0** (2026-12-09) — première version (voir `app/qualite/journal.js`).
