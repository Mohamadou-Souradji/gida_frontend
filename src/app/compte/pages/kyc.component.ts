import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * KYC progressif (regle de gestion n4, commun aux 6 profils).
 * Niveaux 1-2 automatiques (telephone verifie, profil complete) ;
 * niveaux 3+ sur document, valide par un administrateur.
 */
@Component({
  selector: 'gj-kyc',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Vérification' | t }}</h2>
        <p>{{ 'Faites vérifier vos documents : les clients vous font davantage confiance, et vous pouvez recevoir des paiements.' | t }}</p>
      </div>
      <span class="badge badge-info">{{ auth.getKycLevel() | libelle }}</span>
    </div>

    <div class="alerte" *ngIf="requis">
      <gj-icone nom="alert" [taille]="16"></gj-icone>
      {{ 'Cette action demande le niveau' | t }} <strong>{{ requis | libelle }}</strong>.
    </div>

    <section class="carte-section">
      <div class="carte-section__entete">
        <h3><gj-icone nom="shield"></gj-icone>{{ 'Étapes' | t }}</h3>
      </div>
      <!-- VC-01 : une seule echelle, trois badges -->
      <ol class="etapes-kyc">
        <li>
          <span class="etapes-kyc__num">1</span>
          <div><strong>{{ 'Téléphone vérifié' | t }}</strong><span>{{ 'Automatique après le code et votre profil complété.' | t }}</span></div>
        </li>
        <li>
          <span class="etapes-kyc__num">2</span>
          <div><strong>{{ 'Identité vérifiée' | t }}</strong><span>{{ 'Envoyez votre carte d’identité ou votre passeport : c’est elle qui vous permet de recevoir des paiements.' | t }}</span></div>
        </li>
        <li>
          <span class="etapes-kyc__num">3</span>
          <div><strong>{{ 'Professionnel vérifié' | t }}</strong><span>{{ 'Pour les professionnels : NIF, RCCM, diplôme ou agrément.' | t }}</span></div>
        </li>
      </ol>
    </section>

    <section class="carte-section">
      <div class="carte-section__entete">
        <h3><gj-icone nom="upload"></gj-icone>{{ 'Soumettre un document' | t }}</h3>
      </div>
      <form class="form-page" [formGroup]="form" (ngSubmit)="soumettre()">
        <div class="grille-form">
          <div class="champ-groupe">
            <label>{{ 'Ce que vous voulez faire vérifier' | t }}</label>
            <select formControlName="niveauVise">
              <option value="NIVEAU_3_PIECE_IDENTITE">{{ 'Identité vérifiée' | t }} (CNI, passeport)</option>
              <option value="NIVEAU_5_DOCUMENTS_PROFESSIONNELS">{{ 'Professionnel vérifié' | t }} (NIF, RCCM, diplôme, agrément)</option>
            </select>
          </div>
          <div class="champ-groupe">
            <label>{{ 'Type de document' | t }}</label>
            <!-- A12 : la liste depend de ce que l'on fait verifier -->
            <select formControlName="typeDocument">
              <option value="" disabled>{{ 'Choisir' | t }}</option>
              <option *ngFor="let t of typesPour(form.value.niveauVise)" [value]="t">{{ t | t }}</option>
            </select>
          </div>
          <div class="champ-groupe champ-large">
            <label>{{ 'Document' | t }} <span class="aide-champ">({{ 'photo ou PDF' | t }})</span></label>
            <input class="champ-fichier" type="file" accept="image/*,application/pdf" (change)="choisir($event)" />
            <span *ngIf="documentUrl" class="badge badge-success preuve__ok"><gj-icone nom="check" [taille]="14"></gj-icone>{{ 'Fichier prêt' | t }}</span>
            <img *ngIf="documentUrl && !documentUrl.endsWith('.pdf')" [src]="documentUrl | fichier" class="kyc-apercu" alt="" />
          </div>
        </div>
        <div class="actions-droite">
          <!-- VC-02 : rappel avant l'envoi -->
          <label class="case"><input type="checkbox" [(ngModel)]="verifie" [ngModelOptions]="{ standalone: true }" />
            {{ 'J’ai vérifié que c’est le bon document, lisible, et qu’il est bien à mon nom.' | t }}</label>
          <button type="submit" [disabled]="form.invalid || !documentUrl || envoi || !verifie"><gj-icone nom="send" [taille]="16"></gj-icone>{{ (remplace ? 'Remplacer le document' : 'Envoyer') | t }}</button>
        </div>
      </form>
    </section>

    <div class="carte-section__entete titre-section"><h2>{{ 'Historique' | t }}</h2></div>
    <div class="etat-vide" *ngIf="!soumissions.length"><p>{{ 'Aucun élément' | t }}</p></div>
    <ul class="liste-moderne" *ngIf="soumissions.length">
      <li *ngFor="let s of soumissions">
        <div class="liste-moderne__corps">
          <strong>{{ s.typeDocument }}</strong>
          <span class="aide-champ">{{ s.niveauVise | libelle }}<ng-container *ngIf="s.commentaireValidation"> · {{ s.commentaireValidation }}</ng-container></span>
        </div>
        <span [class]="s.statut | badge">{{ s.statut | libelle }}</span>
        <div class="actions" *ngIf="s.statut === 'EN_ATTENTE'">
          <button type="button" class="bouton-action btn-secondaire" (click)="preparerRemplacement(s)">{{ 'Remplacer' | t }}</button>
          <button type="button" class="bouton-action btn-danger" (click)="supprimer(s)">{{ 'Supprimer' | t }}</button>
        </div>
      </li>
    </ul>
  `,
  styles: [`.kyc-apercu { max-width: 220px; max-height: 160px; border-radius: 8px; border: 1px solid var(--gj-border); margin-top: 8px; }`]
})
export class KycComponent implements OnInit {
  soumissions: any[] = [];
  documentUrl = '';
  verifie = false;
  envoi = false;
  /** VC-02 : soumission en attente a remplacer (au lieu d'en creer une nouvelle). */
  remplace: any = null;
  requis = '';
  form = this.fb.nonNullable.group({
    niveauVise: ['NIVEAU_3_PIECE_IDENTITE', Validators.required],
    typeDocument: ['', Validators.required]
  });

  constructor(public auth: AuthService, private api: ApiService, private toast: ToastService,
              private fb: FormBuilder, route: ActivatedRoute, private http: HttpClient) {
    this.requis = route.snapshot.queryParamMap.get('requis') ?? '';
  }

  types: Record<string, string[]> = {};

  typesPour(niveau?: string | null): string[] {
    return this.types[niveau ?? ''] ?? [];
  }

  ngOnInit(): void {
    this.http.get<Record<string, string[]>>(`${environment.apiBaseUrl}/public/types-documents`).subscribe(t => (this.types = t));
    this.form.controls.niveauVise.valueChanges.subscribe(() => this.form.patchValue({ typeDocument: '' }, { emitEvent: false }));
    this.charger();
  }

  charger(): void {
    this.api.mesSoumissionsKyc().subscribe(res => (this.soumissions = res));
    this.auth.rafraichirCompte().subscribe();
  }

  choisir(event: Event): void {
    const fichier = (event.target as HTMLInputElement).files?.[0];
    if (fichier) {
      this.api.uploader(fichier).subscribe(url => (this.documentUrl = url));
    }
  }

  preparerRemplacement(s: any): void {
    this.remplace = s;
    this.form.patchValue({ niveauVise: s.niveauVise, typeDocument: s.typeDocument });
    this.documentUrl = '';
    this.verifie = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.toast.info('Choisissez le bon fichier, puis « Remplacer le document ».');
  }

  supprimer(s: any): void {
    if (!confirm('Supprimer ce document ? Il sera effacé et l’équipe ne le verra pas.')) {
      return;
    }
    this.http.delete(`${environment.apiBaseUrl}/kyc/soumissions/${s.id}`).subscribe(() => {
      this.toast.succes('Document supprimé.');
      this.charger();
    });
  }

  soumettre(): void {
    const { niveauVise, typeDocument } = this.form.getRawValue();
    this.envoi = true;
    const requete = this.remplace
      ? this.http.put(`${environment.apiBaseUrl}/kyc/soumissions/${this.remplace.id}`, { typeDocument, documentUrl: this.documentUrl })
      : this.api.soumettreKyc(niveauVise, typeDocument, this.documentUrl);
    requete.subscribe({
      next: () => {
        this.toast.succes('Document envoyé : en attente de validation.');
        this.documentUrl = '';
        this.remplace = null;
        this.verifie = false;
        this.form.reset({ niveauVise: 'NIVEAU_3_PIECE_IDENTITE', typeDocument: '' });
        this.envoi = false;
        this.charger();
      },
      error: () => (this.envoi = false)
    });
  }
}
