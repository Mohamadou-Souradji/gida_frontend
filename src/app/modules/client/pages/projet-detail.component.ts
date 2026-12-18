import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientService } from '../client.service';
import { ApiService } from '../../../core/services/api.service';
import { ToastService } from '../../../core/services/toast.service';
import { ReferenceService } from '../../../core/services/reference.service';
import { ProjetVue } from '../../../shared/models/projet.model';

/**
 * Fiche d'un projet côté client (parcours central C8, étapes 1 à 5) :
 * publier, modifier ou retirer tant qu'aucun devis n'est accepté (PJ-03), comparer les devis reçus
 * et en accepter un (DV-02). Le chantier naît de la confirmation du prestataire (R-01) : on n'engage
 * plus personne directement et on ne paie rien depuis cet écran.
 */
@Component({
  selector: 'gj-projet-detail',
  template: `
    <a class="retour-lien" routerLink="/client"><gj-icone nom="arrow-left" [taille]="16"></gj-icone>{{ 'Retour' | t }}</a>

    <div class="squelette" *ngIf="!vue"></div>

    <ng-container *ngIf="vue as v">
      <div class="page-entete">
        <div>
          <h2>{{ v.projet.titre }}</h2>
          <div class="chips">
            <span class="chip"><gj-icone nom="layers"></gj-icone>{{ typeLibelle }}</span>
            <span class="chip"><gj-icone nom="map-pin"></gj-icone>{{ v.projet.localisation }}</span>
            <span class="chip" *ngIf="v.projet.delaiSouhaite"><gj-icone nom="calendar"></gj-icone>{{ v.projet.delaiSouhaite }}</span>
            <span class="chip" *ngIf="v.projet.budgetEstimeFcfa"><gj-icone nom="wallet"></gj-icone>{{ 'Budget indicatif' | t }} : {{ v.projet.budgetEstimeFcfa | fcfa }}</span>
          </div>
        </div>
        <span [class]="v.projet.statut | badge">{{ v.projet.statut | libelle }}</span>
      </div>

      <div class="photos-galerie" *ngIf="v.projet.photos?.length">
        <a *ngFor="let p of v.projet.photos" [href]="p | fichier" target="_blank" rel="noopener"><img [src]="p | fichier" alt="" /></a>
      </div>

      <p class="description-projet" *ngIf="v.projet.description">{{ v.projet.description }}</p>

      <!-- Brouillon -->
      <section class="carte-section" *ngIf="v.projet.statut === 'BROUILLON'">
        <div class="info"><gj-icone nom="info" [taille]="16"></gj-icone>&nbsp;{{ 'Ce projet est un brouillon : les professionnels ne le voient pas encore.' | t }}</div>
        <div class="actions actions--fin">
          <button type="button" (click)="publier()"><gj-icone nom="send" [taille]="16"></gj-icone>{{ 'Publier' | t }}</button>
        </div>
      </section>

      <!-- Retire -->
      <div class="alerte" *ngIf="v.projet.statut === 'RETIRE'">{{ 'Ce projet est retiré : il ne reçoit plus de devis.' | t }}</div>

      <!-- Modifier / retirer (PJ-03) -->
      <div class="actions" *ngIf="modifiable()">
        <a class="btn btn-secondaire" [routerLink]="['/client/projets', v.projet.id, 'modifier']">
          <gj-icone nom="edit" [taille]="16"></gj-icone>{{ 'Modifier' | t }}
        </a>
        <button type="button" class="btn-danger" (click)="retirer()">
          <gj-icone nom="trash" [taille]="16"></gj-icone>{{ 'Retirer le projet' | t }}
        </button>
      </div>
      <p class="aide-champ" *ngIf="modifiable()">{{ 'Vous pouvez modifier ou retirer ce projet tant qu’aucun devis n’est accepté. Les professionnels qui ont répondu seront prévenus.' | t }}</p>

      <!-- Chantier cree -->
      <section class="carte-section carte-section--accent" *ngIf="v.escrow">
        <div class="carte-section__entete">
          <h3><gj-icone nom="hard-hat"></gj-icone>{{ 'Votre chantier est créé' | t }}</h3>
        </div>
        <p>{{ 'Prestataire' | t }} : <strong>{{ v.escrow.beneficiaire | nom }}</strong>.
          {{ 'Le contrat, les étapes, les dépôts et les preuves se suivent depuis l’écran du chantier.' | t }}</p>
        <div class="actions actions--fin">
          <a class="btn" [routerLink]="['/client/chantiers', v.escrow.id]"><gj-icone nom="arrow-right" [taille]="16"></gj-icone>{{ 'Ouvrir le chantier' | t }}</a>
        </div>
      </section>

      <!-- Devis recus (DV-01, DV-02) -->
      <gj-devis-projet *ngIf="v.projet.statut !== 'BROUILLON'" [projetId]="v.projet.id" (modifie)="charger()"></gj-devis-projet>

      <section class="carte-section" *ngIf="v.projet.statut === 'PUBLIE'">
        <div class="carte-section__entete"><h3><gj-icone nom="search"></gj-icone>{{ 'Recevoir plus de devis' | t }}</h3></div>
        <p>{{ 'Les professionnels du métier et de la zone voient votre projet. Vous pouvez aussi inviter un professionnel depuis sa fiche.' | t }}</p>
        <div class="actions">
          <a class="btn btn-secondaire" routerLink="/client/annuaire" [queryParams]="{ onglet: 'pros', projet: v.projet.id }">
            <gj-icone nom="search" [taille]="16"></gj-icone>{{ 'Trouver un prestataire' | t }}
          </a>
          <a class="btn btn-secondaire" routerLink="/client/propositions">
            <gj-icone nom="file" [taille]="16"></gj-icone>{{ 'Offres des ingénieurs' | t }}
          </a>
        </div>
      </section>

      <gj-notation-form *ngIf="v.projet.statut === 'TERMINE' && v.escrow && !notee" [projetId]="v.projet.id"
        [notePourId]="v.escrow.beneficiaire.id" [nomCible]="(v.escrow.beneficiaire | nom)" (notee)="notee = true"></gj-notation-form>
    </ng-container>
  `,
  styles: [`
    .photos-galerie { display: flex; gap: 10px; overflow-x: auto; margin: 6px 0 14px; }
    .photos-galerie img { width: 140px; height: 105px; object-fit: cover; border-radius: 10px; border: 1px solid var(--gj-border); }
    .carte-section--accent { border-left: 4px solid var(--gj-green); }
  `]
})
export class ProjetDetailComponent implements OnInit {
  vue: ProjetVue | null = null;
  typeLibelle = '';
  notee = false;
  private projetId = '';

  constructor(private route: ActivatedRoute, private router: Router, private clientService: ClientService,
              private api: ApiService, private toast: ToastService, private ref: ReferenceService) {}

  ngOnInit(): void {
    this.projetId = this.route.snapshot.paramMap.get('id') ?? '';
    this.charger();
  }

  charger(): void {
    this.api.projet(this.projetId).subscribe(v => {
      this.vue = v;
      this.ref.libelleDe(v.projet.typeProjet).subscribe(l => (this.typeLibelle = l));
    });
  }

  /** Modifiable tant qu'aucun devis n'est accepte : le serveur refuse sinon (409). */
  modifiable(): boolean {
    const s = this.vue?.projet.statut;
    return !this.vue?.escrow && (s === 'BROUILLON' || s === 'PUBLIE');
  }

  publier(): void {
    this.clientService.publierProjet(this.projetId).subscribe(() => {
      this.toast.succes('Projet publié : les professionnels peuvent vous répondre.');
      this.charger();
    });
  }

  retirer(): void {
    if (!confirm('Retirer ce projet ? Il ne recevra plus de devis et les professionnels qui ont répondu seront prévenus.')) {
      return;
    }
    this.clientService.retirerProjet(this.projetId).subscribe(() => {
      this.toast.info('Projet retiré.');
      this.charger();
    });
  }
}
