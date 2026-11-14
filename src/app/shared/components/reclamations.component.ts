import { Component, Input, OnChanges } from '@angular/core';
import { ParcoursService } from '../../core/services/parcours.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Reclamations d'un chantier (PA-7, RG-28 a RG-30).
 * Une reclamation vise une etape precise, avec un motif ecrit et une confirmation.
 * Elle suspend seulement le versement de cette etape ; le chantier continue.
 */
@Component({
  selector: 'gj-reclamations',
  template: `
    <section class="carte-section">
      <div class="carte-section__entete"><h3>{{ 'Réclamations' | t }}</h3></div>

      <p class="aide-champ">
        {{ 'Un désaccord sur une étape ? Signalez-le : le versement de cette étape est suspendu, les autres étapes continuent. L’équipe Gida Jari examine les deux côtés.' | t }}
      </p>

      <div class="etat-vide" *ngIf="charge && !reclamations.length"><p>{{ 'Aucune réclamation sur ce chantier.' | t }}</p></div>

      <article class="reclamation" *ngFor="let r of reclamations">
        <header class="carte-section__entete">
          <div>
            <strong>{{ r.auteurNom || ('Auteur' | t) }}</strong>
            <span class="aide-champ"> · {{ r.reclamation.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
          </div>
          <span [class]="r.reclamation.statut | badge">{{ r.reclamation.statut | libelle }}</span>
        </header>
        <p>{{ r.reclamation.motif }}</p>

        <div class="encadre" *ngIf="r.encadre">
          <p *ngIf="r.encadre['ceQuiSePasse']"><strong>{{ 'Ce qui se passe' | t }} :</strong> {{ r.encadre['ceQuiSePasse'] }}</p>
          <p *ngIf="r.encadre['ceQueVousPouvezFaire']"><strong>{{ 'Ce que vous pouvez faire' | t }} :</strong> {{ r.encadre['ceQueVousPouvezFaire'] }}</p>
          <p *ngIf="r.encadre['quiDecide']"><strong>{{ 'Qui décide' | t }} :</strong> {{ r.encadre['quiDecide'] }}</p>
          <p *ngIf="r.encadre['delai']"><strong>{{ 'Délai' | t }} :</strong> {{ r.encadre['delai'] }}</p>
        </div>

        <div class="actions actions--fin" *ngIf="r.peutRetirer">
          <button type="button" class="btn-secondaire" (click)="retirer(r)">{{ 'Retirer ma réclamation' | t }}</button>
        </div>
      </article>

      <!-- Ouverture : etape, motif, photos, puis confirmation -->
      <div class="preuve" *ngIf="etapeChoisie">
        <p><strong>{{ 'Étape' | t }} :</strong> {{ etapeChoisie.libelle }}</p>
        <div class="champ-groupe">
          <label for="motif-rec">{{ 'Quel est le problème ?' | t }}</label>
          <textarea id="motif-rec" [(ngModel)]="motif" maxlength="2000"></textarea>
        </div>
        <div class="champ-groupe">
          <label>{{ 'Photos (facultatives, 6 au maximum)' | t }}</label>
          <input class="champ-fichier" type="file" accept="image/*" multiple (change)="ajouterPhotos($event)" />
          <span class="aide-champ" *ngIf="photos.length">{{ photos.length }} {{ 'photo(s) ajoutée(s)' | t }}</span>
        </div>

        <p class="alerte" *ngIf="confirmation">
          {{ 'Êtes-vous sûr ? Le versement de cette étape sera suspendu jusqu’à la décision de l’équipe.' | t }}
        </p>

        <div class="actions actions--fin">
          <button type="button" class="btn-secondaire" (click)="annuler()">{{ 'Annuler' | t }}</button>
          <button *ngIf="!confirmation" type="button" class="btn-warning" [disabled]="!motif.trim()" (click)="confirmation = true">{{ 'Continuer' | t }}</button>
          <button *ngIf="confirmation" type="button" class="btn-danger" [disabled]="envoi" (click)="ouvrir()">{{ 'Oui, ouvrir la réclamation' | t }}</button>
        </div>
      </div>
    </section>
  `
})
export class ReclamationsComponent implements OnChanges {
  @Input() chantierId = '';
  @Input() etapes: any[] = [];
  @Input() monRole = '';

  reclamations: any[] = [];
  charge = false;
  etapeChoisie: any = null;
  motif = '';
  photos: string[] = [];
  confirmation = false;
  envoi = false;

  constructor(private parcours: ParcoursService, private toast: ToastService) {}

  ngOnChanges(): void {
    if (this.chantierId) {
      this.charger();
    }
  }

  charger(): void {
    this.parcours.chantierReclamations(this.chantierId).subscribe(r => {
      this.reclamations = r as any[];
      this.charge = true;
    });
  }

  /** Une etape peut etre contestee tant qu'elle n'est ni annulee ni a venir. */
  peutContester(e: any): boolean {
    return e.statut !== 'A_VENIR' && e.statut !== 'ANNULEE';
  }

  ouvrirPour(e: any): void {
    this.etapeChoisie = e;
    this.motif = '';
    this.photos = [];
    this.confirmation = false;
  }

  annuler(): void {
    this.etapeChoisie = null;
    this.confirmation = false;
  }

  ajouterPhotos(ev: Event): void {
    const fichiers = Array.from((ev.target as HTMLInputElement).files ?? []).slice(0, 6 - this.photos.length);
    fichiers.forEach(f =>
      this.parcours.televerserPhoto(f).subscribe({
        next: r => this.photos.push(r.url),
        error: () => this.toast.erreur('Une photo n’a pas pu être envoyée.')
      })
    );
  }

  ouvrir(): void {
    this.envoi = true;
    this.parcours.chantierOuvrirReclamation(this.chantierId, {
      etapeId: this.etapeChoisie.id,
      motif: this.motif.trim(),
      photos: this.photos
    }).subscribe({
      next: () => {
        this.envoi = false;
        this.toast.succes('Réclamation ouverte. L’équipe Gida Jari la prend en charge.');
        this.annuler();
        this.charger();
      },
      error: () => (this.envoi = false)
    });
  }

  retirer(r: any): void {
    this.parcours.reclamationRetirer(r.reclamation.id).subscribe(() => {
      this.toast.info('Réclamation retirée. Le versement de l’étape reprend son cours.');
      this.charger();
    });
  }
}
