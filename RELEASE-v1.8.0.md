# Le Carnet de Soi 1.8.0 — WhatsApp

**Écrire aux adhérents**
- Bouton « WhatsApp » sur la fiche de chaque adhérent : la conversation s’ouvre avec « Bonjour … ».
- Tous les messages prêts partent aussi par WhatsApp : déplacement d’un rendez-vous, annulation d’un cours, place libérée, rappels, « Prévenir les gens », disponibilités. Pour un groupe, WhatsApp s’ouvre avec le message prêt : il suffit de choisir le groupe.

**Demander de l’aide**
- « Besoin d’aide ? » : « Envoyer par WhatsApp » en plus de l’e-mail. Le logiciel et la version sont indiqués. L’image de l’écran est enregistrée à part, à joindre ensuite. Le numéro est demandé la première fois (réglable dans Réglages › Apparence).

**Socle commun 3.2.0 : contacter le créateur**
- Bouton 💬 dans la barre du bas de tous les logiciels : WhatsApp s’ouvre avec « [Logiciel version – système] Bonjour, … ». Il y a aussi « C’est une idée d’amélioration » et « Rejoindre la communauté WhatsApp ».
- Le numéro n’est jamais dans le code public. Il vient des secrets GitHub `CREATEUR_WHATSAPP` et `CREATEUR_COMMUNAUTE`, recopiés dans `app/createur.json` à la fabrication de l’installateur. Sinon, il se règle dans Réglages communs › Contacter le créateur.

**Contrôle qualité**
- Banc métier : 82/82 cas (1 218 contrôles).
- Banc du socle : 95 cas.
- Série commune : 140/140.
- Test du test : 146/155 erreurs introduites détectées (94 %).
- Parcours WhatsApp : 14 contrôles.
- Parcours 1.7 et exploration : sans erreur.
