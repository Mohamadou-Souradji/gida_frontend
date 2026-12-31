import { Component, OnInit } from '@angular/core';
import { ParcoursService } from '../../core/services/parcours.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';

/**
 * Demande 7 du 31/12 : suivi d'un projet par un ingenieur.
 *  - Client / ONG : mes demandes, les offres recues, « Retenir cet ingénieur ».
 *  - Ingenieur : les demandes ouvertes, « Proposer mon suivi », et ce qu'on m'a confie.
 */
@Component({
  selector: 'gj-suivis',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ (ingenieur ? 'Demandes de suivi' : 'Suivi par un ingénieur') | t }}</h2>
        <p>{{ (ingenieur
          ? 'Les clients et les ONG cherchent un ingénieur ou un architecte pour suivre leur projet. Proposez votre suivi.'
          : 'Un ingénieur ou un architecte suit votre projet : il vérifie chaque étape et vous conseille.') | t }}</p>
      </div>
      <button type="button" *ngIf="!ingenieur" (click)="nouvelle = true"><gj-icone nom="plus" [taille]="16"></gj-icone>{{ 'Demander un suivi de projet' | t }}</button>
    </div>

    <gj-demande-suivi *ngIf="nouvelle" (fermer)="nouvelle = false" (envoye)="nouvelle = false; charger()"></gj-demande-suivi>

    <div class="etat-vide" *ngIf="charge && !demandes.length">
      <p>{{ (ingenieur ? 'Aucune demande de suivi pour le moment.' : 'Vous n’avez pas encore demandé de suivi.') | t }}</p>
    </div>

    <section class="carte-section" *ngFor="let d of demandes">
      <div class="carte-section__entete">
        <div>
          <h3>{{ d.titre }}</h3>
          <div class="aide-champ">
            {{ (d.type === 'APPEL_OFFRES' ? 'Appel d’offres' : d.type === 'PROJET' ? 'Projet' : 'Projet décrit') | t }}
            <ng-container *ngIf="d.ville"> · {{ d.ville }}</ng-container>
            · {{ d.date | date: 'dd/MM/yyyy' }}
            <ng-container *ngIf="ingenieur"> · {{ d.demandeur?.nom }} ({{ d.demandeur?.profileType | libelle }})</ng-container>
            <ng-container *ngIf="d.cible"> · {{ 'envoyée à' | t }} {{ d.cible.nom }}</ng-container>
          </div>
        </div>
        <span [class]="badge(d)">{{ libelleStatut(d) | t }}</span>
      </div>
      <p *ngIf="d.description">{{ d.description }}</p>

      <!-- Client / ONG -->
      <ng-container *ngIf="!ingenieur">
        <p class="aide-champ" *ngIf="d.statut === 'OUVERTE' && !d.offres.length">{{ 'En attente des offres des ingénieurs.' | t }}</p>
        <ul class="liste-moderne" *ngIf="d.offres.length">
          <li *ngFor="let o of d.offres">
            <div class="liste-moderne__corps">
              <strong>{{ o.ingenieur?.nom }}</strong>
              <span class="aide-champ">{{ o.message || '-' }}</span>
              <span class="aide-champ" *ngIf="o.honorairesFcfa">{{ 'Honoraires' | t }} : {{ o.honorairesFcfa | fcfa }}</span>
            </div>
            <span [class]="o.statut | badge">{{ libelleOffre(o.statut) | t }}</span>
            <div class="actions">
              <button type="button" class="bouton-action btn-success" *ngIf="d.statut === 'OUVERTE' && o.statut === 'ENVOYEE'" (click)="retenir(d, o)">{{ 'Retenir cet ingénieur' | t }}</button>
            </div>
          </li>
        </ul>
        <p class="alerte alerte--douce" *ngIf="d.retenu">
          {{ d.retenu.nom }} {{ 'suit ce projet.' | t }}
          <ng-container *ngIf="d.type === 'PROJET' && !d.chantierId">{{ 'Il sera rattaché au chantier dès la confirmation du devis.' | t }}</ng-container>
        </p>
        <div class="actions">
          <a class="bouton-action btn btn-secondaire" *ngIf="d.chantierId" [routerLink]="['/client/chantiers', d.chantierId]">{{ 'Ouvrir le chantier' | t }}</a>
          <a class="bouton-action btn btn-secondaire" *ngIf="d.projetId" [routerLink]="['/client/projets', d.projetId]">{{ 'Voir le projet' | t }}</a>
          <a class="bouton-action btn btn-secondaire" *ngIf="d.appelOffreId" [routerLink]="['/ong/appels-offres', d.appelOffreId, 'candidatures']">{{ 'Candidatures reçues' | t }}</a>
          <button type="button" class="bouton-action bouton-action--discret" *ngIf="d.statut === 'OUVERTE'" (click)="annuler(d)">{{ 'Annuler la demande' | t }}</button>
        </div>
      </ng-container>

      <!-- Ingenieur -->
      <ng-container *ngIf="ingenieur">
        <ng-container *ngIf="d.statut === 'OUVERTE' && (!d.maOffre || d.maOffre.statut === 'RETIREE' || d.maOffre.statut === 'ENVOYEE')">
          <div class="grille-form">
            <div class="champ-groupe champ-large">
              <label [for]="'msg-' + d.id">{{ 'Votre proposition' | t }}</label>
              <textarea [id]="'msg-' + d.id" [(ngModel)]="formulaires[d.id].message" [name]="'msg-' + d.id"
                        [placeholder]="'Ex : une visite par étape, rapport photo, avis sous 24 h' | t"></textarea>
            </div>
            <div class="champ-groupe">
              <label [for]="'hon-' + d.id">{{ 'Honoraires (FCFA)' | t }}</label>
              <input type="number" min="0" [id]="'hon-' + d.id" [(ngModel)]="formulaires[d.id].honoraires" [name]="'hon-' + d.id" />
            </div>
          </div>
          <div class="actions actions--fin">
            <button type="button" class="bouton-action bouton-action--discret" *ngIf="d.maOffre?.statut === 'ENVOYEE'" (click)="retirerOffre(d)">{{ 'Retirer mon offre' | t }}</button>
            <button type="button" class="btn-success" [disabled]="envoi" (click)="proposer(d)">{{ (d.maOffre?.statut === 'ENVOYEE' ? 'Mettre à jour mon offre' : 'Proposer mon suivi') | t }}</button>
          </div>
        </ng-container>
        <p class="alerte alerte--douce" *ngIf="d.maOffre?.statut === 'RETENUE'">{{ 'Le suivi vous est confié.' | t }}</p>
        <p class="aide-champ" *ngIf="d.maOffre?.statut === 'NON_RETENUE'">{{ 'Un autre ingénieur a été choisi.' | t }}</p>
        <div class="actions">
          <a class="bouton-action btn btn-secondaire" *ngIf="d.chantierId" [routerLink]="['/expert/chantiers', d.chantierId]">{{ 'Suivre le chantier' | t }}</a>
        </div>
        <ng-container *ngIf="d.candidatures">
          <h4>{{ 'Candidatures reçues par l’ONG' | t }}</h4>
          <div class="etat-vide" *ngIf="!d.candidatures.length"><p>{{ 'Aucune candidature pour le moment.' | t }}</p></div>
          <ul class="liste-moderne" *ngIf="d.candidatures.length">
            <li *ngFor="let c of d.candidatures">
              <div class="liste-moderne__corps"><strong>{{ c.entreprise }}</strong><span class="aide-champ">{{ c.montantFcfa | fcfa }} · {{ c.date | date: 'dd/MM/yyyy' }}</span></div>
              <span [class]="c.statut | badge">{{ c.statut | libelle }}</span>
            </li>
          </ul>
        </ng-container>
      </ng-container>
    </section>
  `
})
export class SuivisComponent implements OnInit {
  ingenieur = false;
  demandes: any[] = [];
  charge = false;
  nouvelle = false;
  envoi = false;
  formulaires: Record<string, { message: string; honoraires: number | null }> = {};

  constructor(private parcours: ParcoursService, private toast: ToastService, private auth: AuthService) {}

  ngOnInit(): void {
    this.ingenieur = this.auth.getProfileType() === 'INGENIEUR_ARCHITECTE';
    this.charger();
  }

  charger(): void {
    const req = this.ingenieur ? this.parcours.suiviPourIngenieur() : this.parcours.suiviMesDemandes();
    req.subscribe(l => {
      this.demandes = l;
      l.forEach(d => {
        if (!this.formulaires[d.id]) {
          this.formulaires[d.id] = { message: d.maOffre?.message ?? '', honoraires: d.maOffre?.honorairesFcfa ?? null };
        }
      });
      this.charge = true;
    });
  }

  libelleStatut(d: any): string {
    if (this.ingenieur && d.maOffre?.statut === 'RETENUE') {
      return 'Confié à vous';
    }
    return ({ OUVERTE: 'Ouverte', ATTRIBUEE: 'Ingénieur choisi', ANNULEE: 'Annulée' } as Record<string, string>)[d.statut] ?? d.statut;
  }

  badge(d: any): string {
    return d.statut === 'ATTRIBUEE' ? 'badge badge-success' : d.statut === 'ANNULEE' ? 'badge' : 'badge badge-info';
  }

  libelleOffre(s: string): string {
    return ({ ENVOYEE: 'Offre reçue', RETENUE: 'Retenue', NON_RETENUE: 'Non retenue', RETIREE: 'Retirée' } as Record<string, string>)[s] ?? s;
  }

  retenir(d: any, o: any): void {
    if (!confirm(`Confier le suivi à ${o.ingenieur?.nom} ? Les autres ingénieurs seront prévenus.`)) {
      return;
    }
    this.parcours.suiviRetenir(o.id).subscribe(() => {
      this.toast.succes('Ingénieur retenu : il suit maintenant votre projet.');
      this.charger();
    });
  }

  annuler(d: any): void {
    this.parcours.suiviAnnuler(d.id).subscribe(() => { this.toast.info('Demande annulée.'); this.charger(); });
  }

  proposer(d: any): void {
    const f = this.formulaires[d.id];
    this.envoi = true;
    this.parcours.suiviProposer(d.id, f.message, f.honoraires !== null && f.honoraires !== undefined && `${f.honoraires}` !== '' ? Number(f.honoraires) : null)
      .subscribe({
        next: () => { this.envoi = false; this.toast.succes('Offre envoyée.'); this.charger(); },
        error: () => (this.envoi = false)
      });
  }

  retirerOffre(d: any): void {
    this.parcours.suiviRetirerOffre(d.id).subscribe(() => { this.toast.info('Offre retirée.'); this.charger(); });
  }
}
