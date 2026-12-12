# Le Carnet de Soi 1.16.0 — sauvegarde automatique à la fermeture

- **Fermer la fenêtre ou quitter le logiciel** : une sauvegarde « fermeture » est faite juste avant, y compris le champ en cours de saisie. La fenêtre attend la fin de la sauvegarde, 8 secondes au plus. Il ne faut d’habitude qu’un dixième de seconde.
- **Refermer une fiche après l’avoir modifiée** : sauvegarde discrète, au plus une toutes les 2 minutes.
- **Page Claude** : sauvegarde quand l’onglet est fermé ou caché, s’il y a eu des changements.
- Les 10 dernières sauvegardes de fermeture sont gardées, en plus des sauvegardes du jour et des automatiques (Réglages › Sauvegardes). Elles se restaurent comme les autres.

Rien à régler. Les données ne changent pas (version 13).

**Contrôle qualité** : banc métier 116/116 ; série commune ; deux essais dans l’application Electron (fermer la fenêtre, quitter le logiciel) : fermeture en ~0,1 s, sauvegarde « fermeture » écrite avec la saisie en cours ; trois contrôles dans la page.
