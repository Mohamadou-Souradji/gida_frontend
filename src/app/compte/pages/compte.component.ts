import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { OPERATEURS_MOBILE_MONEY } from '../../shared/models/escrow.model';
import { environment } from '../../../environments/environment';
import { compresserPhoto } from '../../shared/util/image';

/**
 * Mon compte : photo ou logo, quartier et ville (AP-02, AP-04), vérification, et pour les
 * professionnels les paiements reçus (« À retirer », glossaire C4). Aucun numéro prérempli (R-06).
 */
@Component({
  selector: 'gj-compte',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Mon compte' | t }}</h2>
        <p>{{ 'Votre photo, votre quartier et votre vérification.' | t }}</p>
      </div>
    </div>

    <ng-container *ngIf="auth.compte as c">
      <section class="carte-section compte-identite">
        <label class="compte-photo" [title]="(estOrganisation() ? 'Changer le logo' : 'Changer la photo') | t">
          <img *ngIf="c.photoUrl" [src]="c.photoUrl | fichier" alt="" />
          <gj-icone *ngIf="!c.photoUrl" nom="user" [taille]="30"></gj-icone>
          <input type="file" accept="image/*" capture="user" hidden (change)="changerPhoto($event)" />
          <span class="compte-photo__libelle">{{ (envoiPhoto ? 'Envoi…' : (c.photoUrl ? 'Changer' : (estOrganisation() ? 'Ajouter un logo' : 'Ajouter une photo'))) | t }}</span>
        </label>
        <div class="compte-identite__infos">
          <strong>{{ c.nom }}</strong>
          <span class="aide-champ">{{ c.profileType | libelle }}<ng-container *ngIf="c.nomResponsable && c.nomResponsable !== c.nom"> · {{ 'Responsable' | t }} : {{ c.nomResponsable }}</ng-container></span>
          <div class="chips">
            <span class="chip"><gj-icone nom="phone"></gj-icone>{{ c.phone }}</span>
            <span class="chip" *ngIf="c.email"><gj-icone nom="mail"></gj-icone>{{ c.email }}</span>
            <span class="chip" *ngFor="let b of c.badges">{{ b | libelle }}</span>
          </div>
        </div>
      </section>

      <section class="carte-section" *ngIf="!equipe()">
        <div class="carte-section__entete"><h3><gj-icone nom="map-pin"></gj-icone>{{ (estPro() ? 'Lieu de travail' : 'Où vous habitez') | t }}</h3></div>
        <form class="form-page" [formGroup]="lieu" (ngSubmit)="enregistrerLieu()">
          <div class="grille-form">
            <div class="champ-groupe">
              <label for="quartier">{{ 'Quartier' | t }}</label>
              <input id="quartier" formControlName="quartier" [placeholder]="'Ex : Koira Kano' | t" />
            </div>
            <div class="champ-groupe">
              <label for="ville">{{ 'Ville ou commune' | t }}</label>
              <input id="ville" formControlName="ville" placeholder="Niamey" />
            </div>
            <div class="champ-groupe" *ngIf="c.profileType === 'CLIENT_PARTICULIER'">
              <label for="pays">{{ 'Pays de résidence' | t }}</label>
              <input id="pays" formControlName="paysResidence" [placeholder]="'Niger, ou votre pays si vous vivez à l’étranger' | t" />
            </div>
          </div>
          <div class="actions-droite"><button type="submit" [disabled]="envoiLieu">{{ 'Enregistrer' | t }}</button></div>
        </form>
      </section>

      <div class="liens-rapides carte-section">
        <a *ngIf="!equipe()" [routerLink]="auth.accueil() + '/profil'"><gj-icone nom="user"></gj-icone>{{ 'Mon profil' | t }}<gj-icone nom="arrow-right" [taille]="16"></gj-icone></a>
        <a *ngIf="equipe()" routerLink="/admin"><gj-icone nom="shield"></gj-icone>{{ 'Administration' | t }}<gj-icone nom="arrow-right" [taille]="16"></gj-icone></a>
        <a *ngIf="!equipe()" routerLink="/compte/kyc"><gj-icone nom="shield"></gj-icone>{{ 'Vérification' | t }}<gj-icone nom="arrow-right" [taille]="16"></gj-icone></a>
        <a *ngIf="estPro()" routerLink="/compte/portfolio"><gj-icone nom="image"></gj-icone>{{ 'Mes réalisations' | t }}<gj-icone nom="arrow-right" [taille]="16"></gj-icone></a>
        <a routerLink="/compte/conditions"><gj-icone nom="file"></gj-icone>{{ 'Conditions générales' | t }}<gj-icone nom="arrow-right" [taille]="16"></gj-icone></a>
      </div>

      <!-- Paiements recus (professionnels) -->
      <section class="carte-section" *ngIf="estPro()">
        <div class="carte-section__entete">
          <h3><gj-icone nom="wallet"></gj-icone>{{ 'Paiements reçus' | t }}</h3>
        </div>
        <p>{{ 'À retirer' | t }} : <strong>{{ c.walletBalance | fcfa }}</strong></p>
        <p class="aide-champ">{{ 'L’argent de chaque étape validée vous est versé, commission de Gida Jari déduite.' | t }}</p>
        <form class="form-page" [formGroup]="form" (ngSubmit)="retirer()" *ngIf="c.walletBalance > 0">
          <div class="grille-form">
            <div class="champ-groupe">
              <label>{{ 'Opérateur' | t }}</label>
              <select formControlName="operateur">
                <option *ngFor="let o of operateurs" [value]="o">{{ o | libelle }}</option>
              </select>
            </div>
            <div class="champ-groupe">
              <label>{{ 'Numéro Mobile Money à votre nom' | t }}</label>
              <input formControlName="numero" type="tel" inputmode="tel" />
            </div>
            <div class="champ-groupe">
              <label>{{ 'Montant (FCFA)' | t }}</label>
              <input formControlName="montantFcfa" type="number" min="1" />
            </div>
          </div>
          <div class="actions-droite">
            <button type="submit" [disabled]="form.invalid || envoi"><gj-icone nom="send" [taille]="16"></gj-icone>{{ 'Retirer' | t }}</button>
          </div>
        </form>
      </section>
    </ng-container>
  `,
  styles: [`
    .compte-photo { position: relative; width: 84px; height: 84px; border-radius: 50%; background: var(--gj-bg);
      display: flex; align-items: center; justify-content: center; cursor: pointer; overflow: hidden; flex-shrink: 0; border: 2px solid var(--gj-border); }
    .compte-photo img { width: 100%; height: 100%; object-fit: cover; }
    .compte-photo__libelle { position: absolute; bottom: 0; left: 0; right: 0; font-size: 10px; text-align: center;
      background: rgba(15, 36, 69, .75); color: #fff; padding: 2px 0; }
  `]
})
export class CompteComponent implements OnInit {
  operateurs = OPERATEURS_MOBILE_MONEY;
  envoi = false;
  envoiLieu = false;
  envoiPhoto = false;
  form = this.fb.nonNullable.group({
    operateur: ['AMANA', Validators.required],
    numero: ['', Validators.required],
    montantFcfa: [0, [Validators.required, Validators.min(1)]]
  });
  lieu = this.fb.nonNullable.group({ quartier: [''], ville: [''], paysResidence: [''] });

  constructor(public auth: AuthService, private api: ApiService, private toast: ToastService, private fb: FormBuilder,
              private http: HttpClient) {}

  /** Demande 9 : compte de l'equipe, sans profil metier ni verification. */
  equipe(): boolean {
    return this.auth.getProfileType() === 'ADMINISTRATION';
  }

  ngOnInit(): void {
    this.auth.rafraichirCompte().subscribe(c =>
      this.lieu.patchValue({ quartier: c.quartier ?? '', ville: c.ville ?? '', paysResidence: c.paysResidence ?? '' }));
  }

  estPro(): boolean {
    const p = this.auth.compte?.profileType;
    return p === 'ARTISAN' || p === 'ENTREPRISE_BTP' || p === 'INGENIEUR_ARCHITECTE' || p === 'FOURNISSEUR_MATERIAUX';
  }

  estOrganisation(): boolean {
    const p = this.auth.compte?.profileType;
    return p === 'ENTREPRISE_BTP' || p === 'FOURNISSEUR_MATERIAUX' || p === 'ONG_INSTITUTION';
  }

  private profilCommun(corps: Record<string, string>): void {
    this.http.patch<any>(`${environment.apiBaseUrl}/compte/profil-commun`, corps).subscribe({
      next: c => {
        this.auth.compte = c;
        this.envoiLieu = false;
        this.envoiPhoto = false;
        this.toast.succes('Enregistré.');
      },
      error: () => { this.envoiLieu = false; this.envoiPhoto = false; }
    });
  }

  enregistrerLieu(): void {
    this.envoiLieu = true;
    this.profilCommun(this.lieu.getRawValue());
  }

  async changerPhoto(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) {
      return;
    }
    this.envoiPhoto = true;
    const leger = await compresserPhoto(f, 300 * 1024, 800);
    this.api.uploader(leger).subscribe({
      next: url => this.profilCommun({ photoUrl: url }),
      error: () => { this.envoiPhoto = false; this.toast.erreur('La photo n’a pas pu être envoyée.'); }
    });
  }

  retirer(): void {
    const { operateur, numero, montantFcfa } = this.form.getRawValue();
    this.envoi = true;
    this.api.retirer(operateur, numero, montantFcfa).subscribe({
      next: c => {
        this.auth.compte = c;
        this.toast.succes('Retrait envoyé vers votre Mobile Money.');
        this.envoi = false;
      },
      error: () => (this.envoi = false)
    });
  }
}
