import { Component, Input, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ReferenceService, Valeur } from '../../core/services/reference.service';

export interface ChampProfil {
  cle: string;
  libelle: string;
  type?: 'text' | 'number' | 'select' | 'image';
  options?: string[];
  /** Liste servie par l'API (AN-04) : la valeur enregistree est le libelle francais. */
  liste?: 'corpsDeMetier' | 'specialitesEntreprise' | 'categoriesFournisseur' | 'secteursOng' | 'typesProjet';
  /** Champ exige pour le niveau KYC 2 (identite declaree). */
  requis?: boolean;
  aide?: string;
}

/**
 * Formulaire de profil generique (6 profils) : GET/PUT /api/{ressource}/{monId}.
 * Completer les champs obligatoires accorde automatiquement le niveau KYC 2.
 */
@Component({
  selector: 'gj-profil-form',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Mon profil' | t }}</h2>
        <p>{{ 'Les champs marqués * sont nécessaires pour publier un projet ou répondre à un client.' | t }}</p>
      </div>
    </div>

    <div class="squelette" *ngIf="!charge"></div>

    <div class="profil-disposition" *ngIf="charge">
      <section class="carte-section">
        <form class="form-page" [formGroup]="form" (ngSubmit)="enregistrer()">
          <div class="grille-form">
            <ng-container *ngFor="let c of champs">
              <div class="champ-groupe" [class.champ-large]="c.type === 'image'">
                <label [for]="c.cle">{{ c.libelle | t }}<span *ngIf="c.requis" class="requis"> *</span></label>

                <select *ngIf="c.type === 'select'" [id]="c.cle" [formControlName]="c.cle">
                  <option *ngFor="let o of c.options" [value]="o">{{ libellesListe[o] || o }}</option>
                </select>

                <ng-container *ngIf="c.type === 'image'">
                  <img *ngIf="form.get(c.cle)?.value" [src]="form.get(c.cle)?.value | fichier" class="vignette" alt="" />
                  <input class="champ-fichier" type="file" accept="image/*" (change)="televerser($event, c.cle)" />
                </ng-container>

                <input *ngIf="c.type !== 'select' && c.type !== 'image'" [id]="c.cle" [type]="c.type ?? 'text'" [formControlName]="c.cle" />
                <small *ngIf="c.aide" class="aide-champ">{{ c.aide }}</small>
              </div>
            </ng-container>
          </div>

          <div class="actions-droite">
            <button type="submit" [disabled]="envoi">
              <gj-icone nom="check" [taille]="16"></gj-icone>{{ 'Enregistrer' | t }}
            </button>
          </div>
        </form>
      </section>

      <aside class="carte-section">
        <!-- VC-01 : une seule echelle, appelee « Vérification », en trois badges -->
        <div class="carte-section__entete">
          <h3><gj-icone nom="shield"></gj-icone>{{ 'Vérification' | t }}</h3>
        </div>
        <ul class="verif-badges">
          <li *ngFor="let b of badgesVerification" [class.atteint]="(auth.compte?.badges ?? []).includes(b)">
            <gj-icone [nom]="(auth.compte?.badges ?? []).includes(b) ? 'check' : 'clock'" [taille]="16"></gj-icone>{{ b | libelle }}
          </li>
        </ul>
        <div class="liens-rapides">
          <a routerLink="/compte/kyc"><gj-icone nom="user-check"></gj-icone>{{ 'Faire vérifier un document' | t }}<gj-icone nom="arrow-right" [taille]="16"></gj-icone></a>
          <a routerLink="/compte/portfolio" *ngIf="ressource !== 'clients'"><gj-icone nom="briefcase"></gj-icone>{{ 'Mes réalisations' | t }}<gj-icone nom="arrow-right" [taille]="16"></gj-icone></a>
        </div>
      </aside>
    </div>
  `,
  styles: [`.verif-badges { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .verif-badges li { display: flex; gap: 8px; align-items: center; color: var(--gj-text-muted); }
    .verif-badges li.atteint { color: var(--gj-green); font-weight: 600; }`]
})
export class ProfilFormComponent implements OnInit {
  @Input({ required: true }) ressource!: string;
  @Input({ required: true }) champs!: ChampProfil[];

  form = new FormGroup<Record<string, FormControl>>({});
  badgesVerification = ['TELEPHONE_VERIFIE', 'IDENTITE_VERIFIEE', 'PROFESSIONNEL_VERIFIE'];
  charge = false;
  envoi = false;

  /** Libelle affiche (haoussa si besoin) pour une valeur de liste. */
  libellesListe: Record<string, string> = {};

  constructor(private http: HttpClient, public auth: AuthService, private toast: ToastService,
              private ref: ReferenceService) {}

  /** Niveau KYC numerique (0 a 6) extrait du code, pour la barre de progression. */
  get niveau(): number {
    const m = /NIVEAU_(\d)/.exec(String(this.auth.getKycLevel() ?? ''));
    return m ? Number(m[1]) : 0;
  }

  private get url(): string {
    return `${environment.apiBaseUrl}/${this.ressource}/${this.auth.getUserId()}`;
  }

  ngOnInit(): void {
    this.champs.forEach(c => this.form.addControl(c.cle, new FormControl(null)));
    if (this.champs.some(c => c.liste)) {
      this.ref.listes().subscribe(l => this.champs.filter(c => c.liste).forEach(c => {
        const valeurs = (l as any)[c.liste!] as Valeur[];
        c.options = valeurs.map(v => v.fr);
        valeurs.forEach(v => (this.libellesListe[v.fr] = this.ref.libelle(v)));
      }));
    }
    this.http.get<Record<string, unknown>>(this.url).subscribe(p => {
      this.form.patchValue(p);
      this.charge = true;
    });
  }

  televerser(event: Event, cle: string): void {
    const fichier = (event.target as HTMLInputElement).files?.[0];
    if (!fichier) {
      return;
    }
    const data = new FormData();
    data.append('fichier', fichier);
    this.http.post<{ url: string }>(`${environment.apiBaseUrl}/files`, data)
      .subscribe(res => this.form.get(cle)?.setValue(res.url));
  }

  enregistrer(): void {
    const manquants = this.champs.filter(c => c.requis && !this.form.get(c.cle)?.value);
    this.envoi = true;
    this.http.patch(`${environment.apiBaseUrl}/${this.ressource}/complete-profile`, this.form.value).subscribe({
      next: () => {
        this.envoi = false;
        this.auth.rafraichirCompte().subscribe();
        this.toast.succes(manquants.length
          ? 'Profil enregistré. Complétez les champs * pour pouvoir publier ou répondre.'
          : 'Profil enregistré.');
      },
      error: () => (this.envoi = false)
    });
  }
}
