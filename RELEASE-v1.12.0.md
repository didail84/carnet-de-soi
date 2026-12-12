# Le Carnet de Soi 1.12.0 — options à cocher : HelloAsso, suivi en yoga thérapie, assistant

**Réglages › Options**
Trois options, décochées au départ. Une option décochée disparaît des menus et des écrans, mais ses données restent : la recocher les fait revenir.

**Option « Paiement en ligne HelloAsso »**
Tout est installé, même si l’association n’a pas encore de compte. HelloAsso est gratuit pour les associations (contribution volontaire des payeurs).
- **Liens** : adhésion, cartes de séances, dons, et un lien de billetterie par stage. Ils sont ajoutés aux infos pratiques, aux confirmations d’inscription, aux annonces de l’assistant et au QR code des flyers.
- **Récupérer les paiements reçus** :
  - dans l’application de bureau, avec les identifiants API de l’association. Ils sont chiffrés par Windows et ne sont jamais mis dans les sauvegardes ;
  - partout, en important le fichier exporté depuis HelloAsso.
  Les paiements sont regroupés par formulaire et reliés à l’adhésion, aux cartes ou au bon stage. Ils sont enregistrés sans doublon. Les remboursés sont laissés de côté.
- **Paiement immédiat sur place** (application de bureau) : montant et libellé, puis un QR code à scanner avec le téléphone de l’élève. Le paiement s’enregistre tout seul dès qu’il est fait. La page de paiement reste valable 15 minutes.
- **Mode essai** : bac à sable HelloAsso, pour tout essayer sans argent réel.
- Au démarrage, l’application signale les nouveaux paiements reçus.

**Option « Suivi en yoga thérapie »**
- **Fiche** : motif, objectifs, précautions, accord écrit de la personne.
- **Séances** : date, durée, ce qui a été travaillé, ressenti avant et après (de 0 à 10).
- **Programme à la maison** : postures, respirations, relaxation, avec leurs durées. Il se donne en PDF ou par WhatsApp.
- **Bilan** : courbe avant/après, moyenne, gain par séance et tendance. Il s’exporte en PDF.
- **Protection** : tout est chiffré (AES-GCM) par un code choisi par Sarah. Le code n’est jamais enregistré, et les données ne sont jamais en clair dans le stockage ni dans les sauvegardes. Elles se referment après 10 minutes sans utilisation (réglable). Un suivi peut être effacé définitivement.
  **Sans le code, les suivis ne peuvent pas être relus.**

**Option « Mon assistant »**
L’assistant propose 12 aides :
- annonce de stage ;
- message aux adhérents ;
- relance ;
- texte pour le site ;
- publication pour les réseaux ;
- séance de Hatha yoga ;
- programme de stage ;
- réponse à une question d’élève ;
- courrier (mairie, salle…) ;
- mot de bienvenue ;
- assemblée générale ;
- améliorer un texte.

Il fonctionne avec Gemini (clé gratuite) dans l’application et avec Claude dans la page. Sans clé, il propose des modèles tout prêts.

Il ne reçoit jamais les noms des adhérents ni les données de santé. Le bouton « Voir ce qui est envoyé » montre exactement ce qui part.

**Données** : version 10. Les sauvegardes 1.11 s’ouvrent sans perte, avec les options décochées.

**Contrôle qualité**
- Banc métier : 96/96 cas (1 532 contrôles).
- HelloAsso (faux serveur) et chiffrement : 42 vérifications.
- Série commune : 156/156 (11 anciennes sauvegardes), sécurité 11/11.
- Test du test : 160/175 (91 %).
- Parcours des 3 options : 28 contrôles, plus 2 essais dans l’application Electron (liaison HelloAsso, chiffrement). Les autres parcours passent sans erreur.
