# Gida Jari — interface modernisée

Cette version reprend le frontend Angular fourni et applique une nouvelle présentation visuelle sans remplacer les services ni les parcours métier.

## Modifications
- Connexion : présentation en deux colonnes, panneau de marque bleu et formulaire blanc.
- Administration : menu latéral bleu nuit, barre supérieure et zone de contenu modernisée.
- Tableau de bord : cartes, titres, espacements, bordures et ombres harmonisés.
- Responsive : menu compact sur tablette et navigation horizontale sur mobile.
- Logo existant conservé : `src/assets/logo-gida-jari.jpeg`.

## Fichiers principalement modifiés
- `src/styles.scss`
- `src/app/app.component.ts`
- `src/app/admin/admin-shell.component.ts`

## Lancer le projet
Dans le dossier du frontend :
```bash
npm install
npm start
```
Puis ouvrir `http://localhost:4200`.

La logique de connexion OTP, l'inscription, la réinitialisation du mot de passe, les routes, les guards et les appels API ont été conservés.
