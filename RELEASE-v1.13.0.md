# Le Carnet de Soi 1.13.0 — inscriptions par Google Sheet

Nouvelle option **« Inscriptions par Google Sheet »** (Réglages › Options), avec sa rubrique.

**1. Lire la feuille**
- Dans l’application de bureau, Sarah relie une fois son compte Google. C’est en lecture seule par défaut. Le logiciel relit alors la feuille au démarrage, puis toutes les 15 minutes (réglable). Les identifiants de l’agenda Google peuvent resservir.
- Partout, y compris dans la page Claude : on importe le fichier téléchargé (.csv ou .xlsx) ou on colle les lignes copiées.
- Trois formats sont reconnus tout seuls :
  - une ligne par inscription (formulaire Google) ;
  - une colonne par séance, avec les noms dessous ;
  - une ligne par séance, avec les noms à droite.
- Les colonnes se choisissent à la main au besoin, par leur titre ou leur lettre.

**2. Reconnaître les personnes**
- Une personne est reconnue par son mail, son téléphone ou son nom, sans tenir compte de l’ordre, des accents ni des majuscules.
- Les cas douteux (« Claire F. », homonymes, nom seul) sont proposés, jamais choisis tout seuls.
- Le choix de Sarah est retenu pour la fois suivante. Pour une nouvelle personne, une fiche « essai » est créée.

**3. Reconnaître les séances**
- Une séance est reconnue par la date, l’heure (à 20 minutes près), le nom du cours ou le nom du lieu (« Sisteron », « Séderon »).

**4. Réserver**
- Les inscriptions reconnues deviennent des réservations, sans doublon. Si le cours est complet, la personne passe en liste d’attente.
- Si une ligne est effacée de la feuille, l’annulation est proposée. Elle n’est faite qu’avec l’accord de Sarah, et la liste d’attente avance alors.

**7. Places dans la feuille (option)**
- Le tableau des places restantes est écrit dans un **onglet à part**, que le logiciel crée et remplace. Les colonnes des élèves ne sont jamais touchées.

**8. Envoi par WhatsApp**
- Le message contient le lien de la feuille (ou du formulaire Google), les séances et les places restantes.
- Il peut s’envoyer au groupe, à une personne ou à plusieurs, l’une après l’autre. WhatsApp s’ouvre avec le texte prêt.
- Un rappel peut s’afficher chaque semaine, le jour choisi.

**Données** : version 11. Les sauvegardes 1.12 s’ouvrent sans perte.

**Contrôle qualité**
- Banc métier : 102/102 cas (1 673 contrôles).
- Liaison Google Sheet (faux serveur Google) : 37 vérifications.
- HelloAsso et chiffrement : 42 vérifications.
- Série commune : 158/158 (12 anciennes sauvegardes).
- Test du test : 165/183 (90 %).
- Parcours de la rubrique : 25 contrôles. Essai dans l’application Electron : liaison, lecture, réservations et écriture des places.
