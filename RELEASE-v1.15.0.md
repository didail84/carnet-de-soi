# Le Carnet de Soi 1.15.0 — suivi des envois et de leurs effets

**Contacter › Suivi des envois**
- Ces envois sont gardés tout seuls : envois groupés (mail, SMS, WhatsApp), sondages, listes d’appels, messages depuis une fiche.
- La fiche de chaque envoi montre, pour chaque personne :
  - sa réponse, à cocher : ✅ favorable, ❌ défavorable, 💬 a répondu ;
  - ce qui s’est passé ensuite.
- Les réponses se collent depuis WhatsApp ou les SMS : « Claire : oui », « Marc - non merci ». Les réponses d’un sondage et celles d’une liste d’appels sont reprises toutes seules.
- Un bouton relance seulement ceux qui n’ont pas répondu. Chaque envoi s’exporte en fichier Excel.

**Effets comptés tout seuls** pendant les 21 jours qui suivent l’envoi (durée réglable) :
- venue au cours ;
- réservation ;
- inscription au stage annoncé ;
- paiement ;
- demande de ne plus recevoir de messages.

**Statistiques › Analyse et stratégie › Messages et sondages**
- Taux de réponse, taux de réponses favorables, taux d’effet (venue, réservation, inscription, paiement), délai moyen de réponse.
- Ces taux par moyen, par modèle, par jour et par moment d’envoi, par âge, genre, ville et ancienneté. Pour chaque tranche d’âge, le moyen qui marche le mieux.
- Les personnes qui ne répondent jamais (avec un bouton qui prépare une liste d’appels) et celles qui répondent toujours.
- **Trop de messages ?** Nombre de messages par personne et par mois, avec un seuil réglable.
- Des conseils (« les SMS du lundi soir ont 3 fois plus de retours que les mails »), et l’export Excel.

**Option : réponses aux mails repérées toutes seules** (Contacter › Compte Google). Le logiciel lit seulement l’expéditeur et la date des réponses aux mails qu’il a envoyés, jamais leur contenu. « Favorable ou non » reste à cocher.

On ne mesure jamais si un mail a été ouvert ni si un message a été lu (pas de mouchard).

**Données** : version 13. L’historique des contacts devient des envois suivis. Les sauvegardes 1.14 s’ouvrent sans perte.

**Contrôle qualité**
- Banc métier : 116/116 cas (1 881 contrôles).
- Compte Google (faux serveur : feuille, Gmail, Drive, réponses) : 61 vérifications.
- Série commune : 167/167 (14 anciennes sauvegardes).
- Test du test : 175/194 (90 %).
- Parcours du suivi des envois : 14 contrôles. Dans l’application Electron : 5 mails envoyés, suivis, et la réponse de Claire repérée dans Gmail.
