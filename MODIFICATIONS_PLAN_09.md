# Plan de mise à niveau 0.9 — lots A et B (10/12/2026)

Modifications faites sur `gida_frontend-main` (version de l'équipe, avec le menu latéral du 18/11).
Le backend correspondant est dans `gida-jari-backend` ; les routes sont décrites dans
`docs/API_PLAN_09.md`. Les numéros (PJ-01, DV-04…) renvoient au plan du 7 décembre 2026.

## Ce qui change pour l'utilisateur

### Client
- **Nouveau projet** (PJ-01, PJ-02) : type de travaux (liste du serveur), ville, quartier, **délai
  obligatoire**, budget facultatif, jusqu'à 6 photos compressées à moins de 500 Ko avant l'envoi.
  Plus aucun jalon ni montant : les étapes viennent du devis accepté.
- **Fiche du projet** (PJ-03, DV-01, DV-02) : boutons « Modifier » et « Retirer le projet » tant
  qu'aucun devis n'est accepté ; « Devis reçus » côte à côte avec total, délai, avance de démarrage,
  ce que le client dépose à chaque étape ; récapitulatif avant « Accepter ce devis ».
  Les anciens blocs « Engager un prestataire » et « Payer par Mobile Money » sont supprimés.
- **Trouver un prestataire** : liste des corps de métier du serveur (ordre alphabétique) ;
  depuis une fiche, « Choisir ce prestataire : demander un devis » pour un projet publié.
- **Offres des ingénieurs** (DV-05) : délai, durée par phase, aide « ? » sur esquisse /
  avant-projet / dossier d'exécution, confirmation avant d'accepter ou de refuser.

### Artisan et entreprise
- **Devis** (DV-04) : avance de démarrage (part matériaux + part main-d'œuvre), plafond affiché
  (20, 25 ou 30 %), envoi bloqué au-delà, tableau du remboursement étape par étape. Double appui
  sans doublon (clé d'envoi). Après confirmation : « Ouvrir le chantier ».
- **Projets près de chez moi** : type, lieu, délai, photo, prénom du client (plus de « jalons »).

### Ingénieur
- Proposition : délai total, durée par phase, double envoi bloqué.

### Chantier (client, prestataire, ingénieur)
- **Contrat** (DC-01) : bandeau « Contrat à signer » ; page du contrat imprimable (étapes, avance,
  clauses, empreinte) ; case « J'ai lu le contrat et je l'accepte ». Le dépôt ne s'ouvre qu'une
  fois le contrat accepté par les deux parties.
- **Dépôt** : « Simuler le dépôt de l'étape suivante » (l'avance part avec l'étape 1) ou « de tout
  le chantier » ; aucun numéro prérempli ; « Paiement bientôt disponible ».
- **Avance de démarrage** affichée à part ; chaque étape montre la part d'avance remboursée et le
  montant à déposer.
- **Avancement en %** (CH-02), vignettes des photos de preuve, phrase avant la demande de position
  (CH-03), libellé « Fonds gardés chez un établissement agréé… » (PA-02), « Argent déposé » au lieu
  de « Sécurisé ».
- **Avenants** (DC-03) : proposer (ajouter une étape, modifier une étape pas encore financée,
  changer le délai), accepter, refuser, retirer.
- **Procès-verbaux** (DC-04) : liste des constats d'étape et du PV de réception, page imprimable ;
  « Réception des travaux » avec ou sans réserves et délai ; « Les réserves sont levées ».

### Tout le monde
- **Conditions générales** (DC-07) : case à cocher à l'inscription (version gardée) ; page publique
  `/conditions-generales` ; bandeau « Lisez et acceptez les conditions générales » pour les comptes
  existants, page `/compte/conditions`.

## Fichiers

Nouveaux : `core/services/reference.service.ts`, `core/services/documents.service.ts`,
`shared/util/image.ts`, `shared/components/documents-chantier.component.ts`,
`compte/pages/document.component.ts`, `compte/pages/conditions.component.ts` (composant autonome).

Modifiés : `app-routing.module.ts`, `app.component.ts`, `auth/pages/login/login.component.ts`,
`compte/compte.module.ts`, `core/services/parcours.service.ts`, `modules/client/client.module.ts`,
`modules/client/client.service.ts`, `modules/client/pages/projet-form.component.ts`,
`modules/client/pages/projet-detail.component.ts`, `modules/client/pages/propositions.component.ts`,
`modules/expert/pages/propositions.component.ts`, `modules/artisan/pages/profil.component.ts`,
`shared/components/annuaire.component.ts`, `chantier-detail.component.ts`,
`devis-prestataire.component.ts`, `devis-projet.component.ts`, `profil-form.component.ts`,
`projets-ouverts.component.ts`, `shared/models/projet.model.ts`, `user.model.ts`,
`shared/pipes/pipes.ts`, `shared/shared.module.ts`.

## Vérifications

- `ng build` (développement et production) sans erreur.
- Écrans ouverts dans un navigateur contre le backend local (fiche projet, devis, chantier,
  contrat), ordinateur et téléphone, sans erreur dans la console.

---

# Lot C — accueil, profil, mots simples, logo

- **Haut de chaque tableau de bord** (`shared/components/accueil.component.ts`, placé dans les six
  tableaux de bord) : « Bienvenue, Prénom ! » au premier accès (AP-01), « Vos premiers pas » cochés
  automatiquement, jauge « Profil complet à X % » avec l'astuce du palier et « Ce qui manque »
  (AP-02, masquée à 100 %), les trois actions du profil avec compteurs et « À faire maintenant » (AP-03).
- **Mon compte** : photo de profil ou logo (compressée), quartier, ville, pays de résidence pour le
  client ; « Paiements reçus » et « À retirer » pour les professionnels seulement, plus de « solde »
  chez le client ; aucun numéro prérempli.
- **Mots simples** (AP-06, annexe C4) : plus de « KYC », « séquestre », « jalon », « portfolio »,
  « litige » côté utilisateurs ; menu « Offres des ingénieurs », « Projets près de chez moi »,
  « Projets à étudier », « Mes offres », « Mes réalisations » ; message réseau « Pas de connexion
  internet. Vos informations sont gardées. »
- **Vérification** (VC-01) : une seule échelle en trois badges (Téléphone, Identité, Professionnel)
  à la place de la barre « 3 / 6 ».
- **Espace nommé** (AP-07) : « Espace Client », « Espace Artisan »… en tête du menu ; photo dans le menu.
- **Logo** (AP-08) : nouveau symbole (maison sur la pièce d'or) dans le menu et la connexion,
  « Gida » blanc et « Jari » or sur fond foncé, signature « Construire en confiance », favicon
  (`favicon.ico`, `assets/favicon.svg` qui passe en blanc en mode sombre, `apple-touch-icon.png`).
- Artisan : l'ancien bloc « Mes missions » (ancien parcours) est retiré du tableau de bord ;
  `/entreprise-btp/missions` renvoie vers « Mes chantiers ».

---

# Lot D — connexion, messagerie, vérification, haoussa

- **Connexion** (AC-02) : le bouton « Se connecter » n'est plus grisé ; à l'appui, les champs
  remplis automatiquement par le téléphone sont lus. Œil pour afficher le mot de passe (AC-04).
- **Code** (AC-03) : « Renvoyer le code » avec compte à rebours de 60 s ; rappel « valable
  5 minutes, bloqué 15 minutes après 3 codes faux ».
- **Messagerie** (MS-01) : réécrite sur la règle « une conversation par projet » : « Écrire »
  ouvre (ou crée) la conversation de ce projet avec cette personne ; en-tête avec nom, rôle et
  projet ; nom de l'auteur sur les bulles ; liste et conversation l'une après l'autre sur téléphone.
- **Vérification** (VC-01, VC-02) : trois badges au lieu des niveaux ; aperçu du fichier ;
  case « J'ai vérifié que c'est le bon document… » obligatoire avant l'envoi ; boutons
  « Remplacer » et « Supprimer » tant que le document est en attente.
- **Haoussa** (LG-01) : tous les textes de l'interface ont maintenant une traduction (≈ 600 ;
  les nouvelles sont un **brouillon à faire relire**, fichier `gida-jari-haoussa-a-relire.csv`) ;
  les messages courts (toasts) et les statuts sont traduits aussi ; ƙ ɗ ƴ ɓ s'affichent bien.
