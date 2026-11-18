import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { I18nService } from '../../../core/services/i18n.service';
import { ProfileType } from '../../../shared/models/user.model';

const CLE_IDENTIFIANT = 'gj_identifiant_memorise';

/**
 * Chaîne d'authentification, commune aux 6 profils.
 * Étapes : connexion (identifiant ou email + mot de passe) ;
 * création de compte (téléphone, email, code par email, inscription) ;
 * mot de passe oublié (email, code, nouveau mot de passe).
 */
@Component({
  selector: 'gj-login',
  template: `
    <section class="auth">
      <div class="auth__carte">

        <!-- Visuel : photo, vague bleue et signature -->
        <aside class="auth__visuel" aria-hidden="true">
          <div class="auth__signature">
            <span class="auth__signature-titre">Gida Jari</span>
            <span class="auth__signature-texte">Ensemble pour une<br />gestion efficace</span>
          </div>
        </aside>

        <!-- Formulaire -->
        <div class="auth__formulaire">

          <div class="auth__marque">
            <img class="auth__logo" src="assets/logo-gida-jari.jpeg" width="56" height="56" alt="Logo Gida Jari" />
            <div class="auth__marque-texte">
              <strong>Gida Jari</strong>
              <span>Gestion intelligente, avenir assuré</span>
            </div>
          </div>

          <!-- 1. Connexion -->
          <ng-container *ngIf="etape === 'identifiants'">
            <p class="auth__sous-titre">Connectez-vous à votre compte</p>

            <div class="auth__info" *ngIf="messageInfo">{{ messageInfo | t }}</div>

            <form [formGroup]="connexionForm" (ngSubmit)="connecter()">
              <div class="champ">
                <svg class="champ__icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>
                <input id="identifiant" class="champ__input" formControlName="identifiant" type="text"
                       [placeholder]="'Votre identifiant ou email' | t" autocomplete="username" />
              </div>

              <div class="champ">
                <svg class="champ__icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
                <input id="password" class="champ__input" formControlName="password"
                       [type]="montrerMotDePasse ? 'text' : 'password'"
                       [placeholder]="'Votre mot de passe' | t" autocomplete="current-password" />
                <button type="button" class="champ__oeil" (click)="montrerMotDePasse = !montrerMotDePasse"
                        [attr.aria-label]="(montrerMotDePasse ? 'Masquer' : 'Afficher') + ' le mot de passe'">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path *ngIf="montrerMotDePasse" d="M3 3l18 18"/></svg>
                </button>
              </div>

              <div class="auth__options">
                <label class="auth__souvenir">
                  <input type="checkbox" formControlName="souvenir" />
                  <span>Se souvenir de moi</span>
                </label>
                <a role="button" tabindex="0" class="auth__lien-fort"
                   (keydown.enter)="ouvrirMotDePasseOublie()" (click)="ouvrirMotDePasseOublie()">Mot de passe oublié ?</a>
              </div>

              <button type="submit" class="auth__bouton" [disabled]="connexionForm.invalid || envoi">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                <span>Se connecter</span>
              </button>
            </form>

            <p class="auth__pied">
              Vous n’avez pas de compte ?
              <a role="button" tabindex="0" class="auth__lien-fort"
                 (keydown.enter)="creerCompte()" (click)="creerCompte()">Créer un compte</a>
            </p>
          </ng-container>

          <!-- 2. Créer un compte : numéro et email -->
          <ng-container *ngIf="etape === 'telephone'">
            <h1>Créer un compte</h1>
            <p class="auth__sous-titre" *ngIf="!emailRequis">
              Indiquez votre numéro et votre email. Un code vous sera envoyé par email, une seule fois.
            </p>
            <p class="auth__sous-titre" *ngIf="emailRequis">
              Première connexion avec ce numéro : indiquez votre email, le code y sera envoyé.
            </p>

            <form [formGroup]="phoneForm" (ngSubmit)="demanderOtp()">
              <div class="champ">
                <svg class="champ__icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                <input id="phone" class="champ__input" formControlName="phone" type="tel" inputmode="tel"
                       [placeholder]="'Numéro de téléphone' | t" autocomplete="tel" />
              </div>

              <div class="champ" *ngIf="emailRequis">
                <svg class="champ__icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
                <input id="email" class="champ__input" formControlName="email" type="email" inputmode="email"
                       [placeholder]="'Adresse email' | t" autocomplete="email" />
              </div>

              <button type="submit" class="auth__bouton" [disabled]="phoneForm.invalid || envoi">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                <span>Recevoir le code par email</span>
              </button>
            </form>

            <p class="auth__pied">
              Vous avez déjà un compte ?
              <a role="button" tabindex="0" class="auth__lien-fort"
                 (keydown.enter)="retourConnexion()" (click)="retourConnexion()">Se connecter</a>
            </p>
          </ng-container>

          <!-- 3. Code reçu par email -->
          <ng-container *ngIf="etape === 'code'">
            <h1>Vérification du compte</h1>
            <p class="auth__sous-titre">Saisissez le code envoyé à <strong>{{ emailMasque }}</strong>.</p>

            <form [formGroup]="codeForm" (ngSubmit)="verifierOtp()">
              <div class="champ champ--code">
                <input id="code" class="champ__input champ__input--code" formControlName="code" inputmode="numeric"
                       maxlength="6" autocomplete="one-time-code" placeholder="000000" />
              </div>

              <button type="submit" class="auth__bouton" [disabled]="codeForm.invalid || envoi">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
                <span>Vérifier le code</span>
              </button>
            </form>

            <p class="auth__pied">
              <a role="button" tabindex="0" class="auth__lien-fort"
                 (keydown.enter)="changerNumero()" (click)="changerNumero()">Changer de numéro</a>
              ·
              <a role="button" tabindex="0" class="auth__lien-fort"
                 (keydown.enter)="retourConnexion()" (click)="retourConnexion()">Retour à la connexion</a>
            </p>
          </ng-container>

          <!-- 4. Inscription : profil et informations -->
          <ng-container *ngIf="etape === 'inscription'">
            <h1>Créer mon compte</h1>
            <p class="auth__sous-titre">Numéro vérifié. Choisissez votre profil et renseignez vos informations.</p>

            <form [formGroup]="inscriptionForm" (ngSubmit)="inscrire()">
              <p class="auth__etiquette">Votre profil</p>
              <div class="choix-profils" role="radiogroup">
                <label *ngFor="let p of profils" class="choix" [class.choisi]="inscriptionForm.value.profileType === p.code">
                  <input type="radio" formControlName="profileType" [value]="p.code" />
                  <span>{{ p.code | libelle }}</span>
                </label>
              </div>

              <div class="grille-deux">
                <div class="champ">
                  <input id="nom" class="champ__input" formControlName="nom" [placeholder]="'Nom' | t" autocomplete="family-name" />
                </div>
                <div class="champ">
                  <input id="prenom" class="champ__input" formControlName="prenom" [placeholder]="'Prénom' | t" autocomplete="given-name" />
                </div>
              </div>

              <div class="champ">
                <input id="adresse" class="champ__input" formControlName="adresse" [placeholder]="'Adresse' | t" autocomplete="street-address" />
              </div>

              <div class="champ">
                <input id="password-inscription" class="champ__input" formControlName="password" type="password"
                       [placeholder]="'Mot de passe (8 caractères minimum)' | t" autocomplete="new-password" />
              </div>

              <div class="champ">
                <input id="confirm-password" class="champ__input" formControlName="confirmPassword" type="password"
                       [placeholder]="'Confirmer le mot de passe' | t" autocomplete="new-password" />
              </div>
              <p class="auth__erreur" *ngIf="inscriptionForm.value.confirmPassword && !motsDePasseIdentiques()">
                Les mots de passe ne correspondent pas.
              </p>

              <button type="submit" class="auth__bouton" [disabled]="inscriptionForm.invalid || !motsDePasseIdentiques() || envoi">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                <span>Créer mon compte</span>
              </button>
            </form>

            <p class="auth__pied">
              <a role="button" tabindex="0" class="auth__lien-fort"
                 (keydown.enter)="retourConnexion()" (click)="retourConnexion()">Retour à la connexion</a>
            </p>
          </ng-container>

          <!-- 5. Mot de passe oublié : email -->
          <ng-container *ngIf="etape === 'oubli'">
            <h1>Mot de passe oublié</h1>
            <p class="auth__sous-titre">Indiquez l’email de votre compte. Un code de vérification vous y sera envoyé.</p>

            <form [formGroup]="oubliForm" (ngSubmit)="envoyerCodeReinitialisation()">
              <div class="champ">
                <svg class="champ__icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
                <input id="email-oubli" class="champ__input" formControlName="email" type="email" inputmode="email"
                       [placeholder]="'Votre email' | t" autocomplete="email" />
              </div>

              <button type="submit" class="auth__bouton" [disabled]="oubliForm.invalid || envoi">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                <span>Recevoir le code</span>
              </button>
            </form>

            <p class="auth__pied">
              <a role="button" tabindex="0" class="auth__lien-fort"
                 (keydown.enter)="retourConnexion()" (click)="retourConnexion()">Retour à la connexion</a>
            </p>
          </ng-container>

          <!-- 6. Mot de passe oublié : code et nouveau mot de passe -->
          <ng-container *ngIf="etape === 'reinitialisation'">
            <h1>Nouveau mot de passe</h1>
            <p class="auth__sous-titre">
              Si un compte existe avec cet email, le code y a été envoyé. Saisissez-le avec votre nouveau mot de passe.
            </p>

            <form [formGroup]="reinitForm" (ngSubmit)="reinitialiserMotDePasse()">
              <div class="champ champ--code">
                <input id="code-reinit" class="champ__input champ__input--code" formControlName="code" inputmode="numeric"
                       maxlength="6" autocomplete="one-time-code" placeholder="000000" />
              </div>

              <div class="champ">
                <input id="nouveau-mdp" class="champ__input" formControlName="newPassword" type="password"
                       [placeholder]="'Nouveau mot de passe (8 caractères minimum)' | t" autocomplete="new-password" />
              </div>

              <div class="champ">
                <input id="confirm-reinit" class="champ__input" formControlName="confirmPassword" type="password"
                       [placeholder]="'Confirmer le nouveau mot de passe' | t" autocomplete="new-password" />
              </div>
              <p class="auth__erreur" *ngIf="reinitForm.value.confirmPassword && !motsDePasseReinitIdentiques()">
                Les mots de passe ne correspondent pas.
              </p>

              <button type="submit" class="auth__bouton" [disabled]="reinitForm.invalid || !motsDePasseReinitIdentiques() || envoi">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
                <span>Enregistrer le mot de passe</span>
              </button>
            </form>

            <p class="auth__pied">
              <a role="button" tabindex="0" class="auth__lien-fort"
                 (keydown.enter)="retourConnexion()" (click)="retourConnexion()">Retour à la connexion</a>
            </p>
          </ng-container>

        </div>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      --auth-bleu: var(--gj-blue, #1A3C6E);
      --auth-bleu-fonce: var(--gj-blue-dark, #12294D);
      --auth-navy: var(--gj-blue-dark, #12294D);
      --auth-gris: var(--gj-text-muted, #6B7280);
      --auth-bord: var(--gj-border, #E2E8F0);
      --auth-fond: var(--gj-bg, #F4F6F9);
    }

    .auth {
      min-height: calc(100vh - 150px);
      display: grid;
      place-items: center;
      padding: 24px 12px;
      background: var(--auth-fond);
    }

    .auth__carte {
      width: 100%;
      max-width: 1020px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      background: #fff;
      border-radius: 22px;
      box-shadow: 0 24px 60px rgba(18, 41, 77, 0.14);
      overflow: hidden;
    }

    /* Visuel gauche : photo, vague bleue, signature */
    .auth__visuel {
      position: relative;
      min-height: 520px;
      background:
        linear-gradient(160deg, rgba(26, 60, 110, 0.10) 0%, rgba(18, 41, 77, 0.85) 100%),
        url('/assets/auth-batiment.jpg') center / cover no-repeat,
        linear-gradient(160deg, #dfe6f0 0%, #9fb0c8 100%);
      clip-path: polygon(0 0, 88% 0, 100% 14%, 96% 100%, 0 100%);
    }
    .auth__visuel::after {
      content: '';
      position: absolute;
      inset: auto 0 0 0;
      height: 46%;
      background: var(--auth-bleu);
      clip-path: ellipse(120% 100% at 0% 100%);
      opacity: 0.95;
    }
    .auth__signature {
      position: absolute;
      left: 36px;
      bottom: 36px;
      z-index: 1;
      color: #fff;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .auth__signature-titre {
      font-family: 'Segoe Script', 'Brush Script MT', cursive;
      font-size: 32px;
      line-height: 1;
    }
    .auth__signature-texte {
      font-family: 'Segoe Script', 'Brush Script MT', cursive;
      font-size: 17px;
      line-height: 1.25;
      opacity: 0.95;
    }

    /* Formulaire droit */
    .auth__formulaire {
      padding: 44px 48px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-width: 0;
    }

    .auth__marque { display: flex; align-items: center; justify-content: center; gap: 12px; margin-bottom: 26px; }
    .auth__logo { flex: none; width: 56px; height: 56px; border-radius: 14px; object-fit: contain; background: #fff; }
    .auth__marque-texte { display: flex; flex-direction: column; }
    .auth__marque-texte strong { font-size: 24px; color: var(--auth-navy); line-height: 1.1; }
    .auth__marque-texte span { font-size: 13px; color: var(--auth-gris); }

    h1 { margin: 0; font-size: 32px; font-weight: 800; color: var(--auth-navy); letter-spacing: -0.02em; }
    .auth__sous-titre { margin: 6px 0 22px; color: var(--auth-gris); font-size: 15px; }
    .auth__sous-titre strong { color: var(--auth-navy); }
    .auth__etiquette { margin: 0 0 8px; font-size: 13px; font-weight: 700; color: var(--auth-navy); }

    form { margin: 0; }

    /* Champs */
    .champ { position: relative; margin-bottom: 14px; }
    .champ__icone {
      position: absolute; left: 16px; top: 50%; transform: translateY(-50%);
      color: var(--auth-gris); pointer-events: none;
    }
    .champ__input {
      width: 100%; height: 52px; box-sizing: border-box;
      padding: 0 16px 0 46px; border-radius: 14px;
      border: 1px solid var(--auth-bord); background: #fff;
      font: inherit; font-size: 15px; color: var(--auth-navy);
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .champ__input::placeholder { color: #8a9ab2; }
    .champ__input:focus { outline: none; border-color: var(--auth-bleu); box-shadow: 0 0 0 4px rgba(26, 60, 110, 0.12); }
    .champ__oeil {
      position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
      border: 0; background: transparent; color: var(--auth-gris); cursor: pointer; padding: 6px;
    }
    .champ--code .champ__input { padding-left: 16px; }
    .champ__input--code { text-align: center; font-size: 24px; font-weight: 700; letter-spacing: 0.5em; }

    .grille-deux { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; }

    /* Options */
    .auth__options {
      display: flex; align-items: center; justify-content: space-between;
      margin: 2px 0 18px; font-size: 14px;
    }
    .auth__souvenir { display: inline-flex; align-items: center; gap: 8px; color: var(--auth-gris); cursor: pointer; }
    .auth__souvenir input { width: 16px; height: 16px; accent-color: var(--auth-bleu); }
    .auth__lien-fort {
      color: var(--auth-bleu); font-weight: 600; text-decoration: none; cursor: pointer;
    }
    .auth__lien-fort:hover { text-decoration: underline; }

    /* Bouton principal */
    .auth__bouton {
      width: 100%; height: 52px; border: 0; border-radius: 14px;
      background: var(--auth-bleu); color: #fff;
      font: inherit; font-size: 16px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center; gap: 10px;
      cursor: pointer; box-shadow: 0 10px 22px rgba(26, 60, 110, 0.25);
      transition: background-color 0.15s ease, transform 0.05s ease;
    }
    .auth__bouton:hover:not(:disabled) { background: var(--auth-bleu-fonce); }
    .auth__bouton:active:not(:disabled) { transform: translateY(1px); }
    .auth__bouton:disabled { background: #9fb0c8; box-shadow: none; cursor: not-allowed; }

    .auth__pied { margin: 20px 0 0; text-align: center; color: var(--auth-gris); font-size: 14px; }

    .auth__info {
      background: #eef2f8; color: var(--auth-bleu); border: 1px solid #c9d6e8;
      border-radius: 12px; padding: 10px 12px; font-size: 13px; margin: 0 0 16px;
    }
    .auth__erreur { color: #c62828; font-size: 13px; margin: -6px 0 12px; }

    /* Profils (inscription) */
    .choix-profils { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 18px; }
    .choix {
      position: relative; display: flex; align-items: center;
      padding: 12px 14px; border: 1px solid var(--auth-bord); border-radius: 12px;
      background: #fff; font-size: 13px; font-weight: 600; color: var(--auth-navy); cursor: pointer;
    }
    .choix:hover { border-color: #b8cbe8; }
    .choix.choisi { border-color: var(--auth-bleu); background: #eef2f8; }
    .choix input[type="radio"] { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; }

    /* Tablette et mobile */
    @media (max-width: 860px) {
      .auth__carte { grid-template-columns: minmax(0, 1fr); }
      .auth__visuel { display: none; }
      .auth__formulaire { padding: 32px 26px; }
    }
    @media (max-width: 480px) {
      .auth__formulaire { padding: 26px 18px; }
      h1 { font-size: 26px; }
      .choix-profils, .grille-deux { grid-template-columns: 1fr; }
    }
  `]
})
export class LoginComponent implements OnInit {
  etape: 'identifiants' | 'telephone' | 'code' | 'inscription' | 'oubli' | 'reinitialisation' = 'identifiants';
  /** Numéro de la réinitialisation (renvoyé par le serveur). */
  phoneReinit = '';
  /** Message d'information affiché sur la page de connexion. */
  messageInfo = '';
  phoneNormalise = '';
  /** Le serveur attend l'email du compte (première connexion) avant d'envoyer le code. */
  emailRequis = false;
  emailMasque = '';
  envoi = false;
  montrerMotDePasse = false;

  profils: { code: ProfileType }[] = [
    { code: 'CLIENT_PARTICULIER' }, { code: 'ARTISAN' }, { code: 'ENTREPRISE_BTP' },
    { code: 'INGENIEUR_ARCHITECTE' }, { code: 'FOURNISSEUR_MATERIAUX' }, { code: 'ONG_INSTITUTION' }
  ];

  connexionForm = this.fb.nonNullable.group({
    identifiant: ['', [Validators.required, Validators.minLength(5)]],
    password: ['', Validators.required],
    souvenir: [false]
  });
  phoneForm = this.fb.nonNullable.group({
    phone: ['', [Validators.required, Validators.minLength(8)]],
    email: ['', [Validators.email, Validators.maxLength(160)]]
  });
  codeForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{4,8}$/)]]
  });
  inscriptionForm = this.fb.nonNullable.group({
    profileType: ['CLIENT_PARTICULIER' as ProfileType, Validators.required],
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    adresse: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  });
  oubliForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]]
  });
  reinitForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{4,8}$/)]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  });

  constructor(private fb: FormBuilder, private authService: AuthService, private i18n: I18nService, private router: Router) {}

  ngOnInit(): void {
    if (this.authService.estConnecte()) {
      this.router.navigate([this.authService.accueil()]);
      return;
    }
    const memorise = localStorage.getItem(CLE_IDENTIFIANT);
    if (memorise) {
      this.connexionForm.patchValue({ identifiant: memorise, souvenir: true });
    }
  }

  /** Connexion : identifiant (email ou téléphone) + mot de passe. */
  connecter(): void {
    const { identifiant, password, souvenir } = this.connexionForm.getRawValue();
    this.envoi = true;
    this.messageInfo = '';
    this.authService.connecter(identifiant.trim(), password).subscribe({
      next: () => {
        this.envoi = false;
        if (souvenir) {
          localStorage.setItem(CLE_IDENTIFIANT, identifiant.trim());
        } else {
          localStorage.removeItem(CLE_IDENTIFIANT);
        }
        this.router.navigate([this.authService.accueil()]);
      },
      error: () => (this.envoi = false)
    });
  }

  /** Écran « Mot de passe oublié » : saisie de l'email. */
  ouvrirMotDePasseOublie(): void {
    this.messageInfo = '';
    this.oubliForm.reset();
    this.etape = 'oubli';
  }

  /** Envoi du code de réinitialisation (réponse neutre : on passe toujours à l'étape du code). */
  envoyerCodeReinitialisation(): void {
    const { email } = this.oubliForm.getRawValue();
    this.envoi = true;
    this.authService.demanderReinitialisation(email.trim()).subscribe({
      next: res => {
        this.envoi = false;
        this.phoneReinit = res.phone ?? '';
        this.reinitForm.reset();
        this.etape = 'reinitialisation';
      },
      error: () => (this.envoi = false)
    });
  }

  motsDePasseReinitIdentiques(): boolean {
    const { newPassword, confirmPassword } = this.reinitForm.getRawValue();
    return newPassword === confirmPassword;
  }

  /** Définit le nouveau mot de passe, puis retour à la connexion avec l'identifiant prérempli. */
  reinitialiserMotDePasse(): void {
    const { code, newPassword, confirmPassword } = this.reinitForm.getRawValue();
    this.envoi = true;
    this.authService
      .reinitialiserMotDePasse({ phone: this.phoneReinit, code, newPassword, confirmPassword })
      .subscribe({
        next: () => {
          this.envoi = false;
          this.connexionForm.patchValue({ identifiant: this.phoneReinit, password: '' });
          this.messageInfo = 'Mot de passe réinitialisé. Connectez-vous avec votre nouveau mot de passe.';
          this.etape = 'identifiants';
        },
        error: () => (this.envoi = false)
      });
  }

  motsDePasseIdentiques(): boolean {
    const { password, confirmPassword } = this.inscriptionForm.getRawValue();
    return password === confirmPassword;
  }

  /** Création de compte, étape 1 : envoi du code. À la première connexion, le serveur demande d'abord l'email. */
  demanderOtp(): void {
    const { phone, email } = this.phoneForm.getRawValue();
    this.envoi = true;
    this.authService.demanderOtp(phone, this.emailRequis ? email.trim() : undefined).subscribe({
      next: res => {
        this.envoi = false;
        this.phoneNormalise = res.phone;
        if (res.emailRequis) {
          this.emailRequis = true;
          this.phoneForm.controls.email.addValidators(Validators.required);
          this.phoneForm.controls.email.updateValueAndValidity();
          setTimeout(() => document.getElementById('email')?.focus());
          return;
        }
        this.emailMasque = res.emailMasque ?? '';
        this.etape = 'code';
      },
      error: () => (this.envoi = false)
    });
  }

  /** Création de compte, étape 2 : vérification du code. Compte existant → connexion ; nouveau → inscription. */
  verifierOtp(): void {
    const { code } = this.codeForm.getRawValue();
    this.envoi = true;
    this.authService.verifierOtp(this.phoneNormalise, code).subscribe({
      next: res => {
        this.envoi = false;
        if (res.compteExistant) {
          this.connexionForm.patchValue({ identifiant: this.phoneNormalise, password: '' });
          this.messageInfo = 'Ce numéro a déjà un compte : connectez-vous avec votre mot de passe.';
          this.etape = 'identifiants';
          return;
        }
        this.etape = 'inscription';
      },
      error: () => (this.envoi = false)
    });
  }

  /** Création de compte, étape 3 : création du compte, puis déclaration du profil. */
  inscrire(): void {
    this.envoi = true;
    this.authService.inscrire(this.inscriptionForm.getRawValue()).subscribe({
      next: () => {
        this.envoi = false;
        this.router.navigate([this.authService.accueil() + '/profil']);
      },
      error: () => (this.envoi = false)
    });
  }

  /** Ouvre la création de compte (numéro et email). */
  creerCompte(): void {
    this.messageInfo = '';
    this.etape = 'telephone';
  }

  /** Retour à la connexion par identifiant. */
  retourConnexion(): void {
    this.messageInfo = '';
    this.emailRequis = false;
    this.emailMasque = '';
    this.phoneForm.controls.email.removeValidators(Validators.required);
    this.phoneForm.controls.email.setValue('');
    this.codeForm.reset();
    this.etape = 'identifiants';
  }

  changerNumero(): void {
    this.creerCompte();
    this.emailRequis = false;
    this.emailMasque = '';
    this.phoneForm.controls.email.removeValidators(Validators.required);
    this.phoneForm.controls.email.setValue('');
    this.codeForm.reset();
  }
}
