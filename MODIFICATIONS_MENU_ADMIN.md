# Menu latéral, interface et back-office complet (18/11/2026)

Modifications faites sur `gida_frontend-main` (version de l'équipe). À fusionner par la personne
qui s'occupe du front. Le backend correspondant est dans `gida-jari-backend` (voir
`docs/API_ADMIN.md` ; `GET /api/compte/moi` renvoie maintenant aussi `nom`, `badges` et
`messagesNonLus`).

## Ce qui change pour l'utilisateur

- **Menu latéral** à la place de la barre du haut : logo, nom et profil de la personne, puis
  « Mon espace » (tous les liens du profil), « Échanges » (Messagerie, Notifications, avec
  pastilles), « Compte » (Mon compte, Vérification, Ma vitrine pour les professionnels) et, pour
  l'équipe, « Administration ». Langue et déconnexion en bas.
- **Téléphone et tablette** (< 1024 px) : bouton « Menu » en haut, menu qui glisse et se referme
  à chaque page (ou avec Échap).
- **Barre du haut** : bandeau « Démonstration : aucun argent réel » quand le mode démonstration
  est actif, raccourcis Messagerie et Notifications avec compteurs.
- Les rangées de boutons en haut des tableaux de bord (doublons du menu) sont retirées.
- « Trouver un prestataire » et « Matériaux » ouvrent directement le bon onglet de l'annuaire
  (`?onglet=pros|materiaux`) ; les filtres métier et zone sont appliqués par le serveur (RG-40).
- Ingénieur : « Chantiers suivis » et « Matériaux » ajoutés. ONG : « Trouver un prestataire ».
- Mots : « Argent déposé » au lieu de « Fonds sécurisés » sur le tableau de bord client (RG-23).
- Correctif : l'icône loupe des champs de recherche s'affichait au-dessus du champ.
- Compte suspendu : message clair et déconnexion, sans tentative de rafraîchir la session.

## Back-office

Nouvelles pages (menu « Administration ») :

| Page | Route | Contenu |
|---|---|---|
| Utilisateurs | `/admin/utilisateurs` | Liste avec onglets par profil, recherche (nom, numéro, email, métier, zone), filtres vérification et suspendus, activité de chacun. |
| Fiche utilisateur | `/admin/utilisateurs/:id` | Profil complet, argent, projets, devis, propositions, chantiers, réclamations, documents, avis, produits, conversations, historique de l'équipe. Actions : suspendre / réactiver, corriger le profil, mot de passe temporaire, compte de test, vérification, message, masquer un avis ou un produit, lire une conversation (journalisé). |
| Devis et propositions | `/admin/devis` | Tous les devis et propositions d'études ; retirer avec motif. |
| Chantiers | `/admin/chantiers` | Argent déposé et versé ; annuler avant tout dépôt. |
| Réclamations | `/admin/reclamations` | Prendre en charge, décider par écrit (verser, rembourser, partager, reprendre). |
| Avis | `/admin/avis` | Masquer / réafficher. |
| Matériaux | `/admin/produits` | Tous les produits ; masquer / réafficher. |
| Appels d'offres | `/admin/appels-offres` | Clore avec motif. |

Le tableau de bord admin rend cliquables les compteurs : nombre d'utilisateurs, répartition par
profil et par niveau de vérification ouvrent la liste filtrée.

Les boutons s'affichent selon les permissions renvoyées par `/api/admin/moi` ; le serveur reste
seul juge.

## Vérifications (19/11/2026)

- Page « Vérifications » (`/admin/kyc`) : onglet « À vérifier » (décision, motif obligatoire pour un refus) et onglet « Historique » : tous les documents en attente, validés, refusés et les décisions directes, avec **qui a décidé (nom et rôle dans l'équipe) et quand**, filtres profil / statut / membre, et un tableau « Décisions par membre de l'équipe ».
- La fiche d'un utilisateur affiche pour chaque document « Validé par … le … » ou « Refusé par … ».
- L'équipe reçoit une notification à chaque document envoyé.
- Notifications : un appui ouvre l'écran concerné (lien envoyé par le serveur, traduit selon le profil) ; la messagerie s'ouvre sur la bonne conversation (`?conversation=`).

## Fichiers

Nouveaux : `core/services/menu.service.ts`, `admin/composants/dialogue.component.ts`,
`admin/pages/utilisateurs.component.ts`, `utilisateur-detail.component.ts`, `devis.component.ts`,
`chantiers.component.ts`, `reclamations.component.ts`, `moderation.component.ts`.

Modifiés : `app.component.ts`, `styles.scss` (bloc « Coquille 2026-11 » en fin de fichier),
`admin/admin.module.ts`, `admin/pages/tableau-de-bord.component.ts`, `core/services/admin.service.ts`,
`core/services/parcours.service.ts`, `core/interceptors/jwt.interceptor.ts`,
`shared/models/admin.model.ts`, `shared/models/user.model.ts`, `shared/pipes/pipes.ts`,
`shared/components/icone.component.ts`, `shared/components/annuaire.component.ts`,
`modules/expert/expert.module.ts`, `modules/ong/ong.module.ts`, et les tableaux de bord
client, artisan, entreprise, ingénieur, ONG, fournisseur.

## Vérifié

- `ng build` (développement et production) sans erreur.
- Parcours dans un navigateur avec le vrai backend : menu par profil, menu mobile, pastilles,
  liste et fiche utilisateur, suspension puis réactivation, lecture d'une conversation,
  correction de profil, pages devis, chantiers, réclamations, avis, matériaux ; aucune erreur JavaScript.
