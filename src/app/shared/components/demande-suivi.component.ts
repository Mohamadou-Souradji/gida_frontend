import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ParcoursService } from '../../core/services/parcours.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';

/**
 * Demande 7 du 31/12 : fenetre « Demander un suivi de projet » (client et ONG). Envoyee a tous les
 * ingenieurs et architectes, ou a un seul quand elle part de sa fiche.
 */
@Component({
  selector: 'gj-demande-suivi',
  template: `
    <gj-fenetre [titre]="(ingenieur ? 'Demander à ' + ingenieur.nom + ' de suivre un projet' : 'Demander un suivi de projet') | t" (fermer)="fermer.emit()">
      <p class="aide-champ">{{ 'Un ingénieur ou un architecte suit votre projet pour vous : il vérifie chaque étape et vous donne son avis. Vous gardez la décision.' | t }}</p>
      <p class="aide-champ" *ngIf="!ingenieur">{{ 'Tous les ingénieurs et architectes de Gida Jari voient votre demande ; vous choisissez parmi leurs offres.' | t }}</p>

      <div class="grille-form">
        <!-- Client : un de ses projets -->
        <div class="champ-groupe champ-large" *ngIf="client">
          <label for="suivi-projet">{{ 'Projet à faire suivre' | t }}</label>
          <select id="suivi-projet" [(ngModel)]="projetId" name="projetId">
            <option value="" disabled>{{ 'Choisir un projet' | t }}</option>
            <option *ngFor="let p of projets" [value]="p.id">{{ p.titre }}</option>
          </select>
          <p class="aide-champ" *ngIf="charge && !projets.length">{{ 'Aucun projet disponible : créez un projet, ou suivez vos demandes dans « Suivi par un ingénieur ».' | t }}</p>
        </div>

        <!-- ONG : un appel d'offres, ou un projet decrit ici -->
        <ng-container *ngIf="!client">
          <div class="champ-groupe champ-large">
            <label for="suivi-ao">{{ 'Appel d’offres concerné (facultatif)' | t }}</label>
            <select id="suivi-ao" [(ngModel)]="appelOffreId" name="appelOffreId">
              <option value="">{{ 'Aucun : je décris le projet ci-dessous' | t }}</option>
              <option *ngFor="let a of appelsOffres" [value]="a.id">{{ a.titre }}</option>
            </select>
          </div>
          <div class="champ-groupe" *ngIf="!appelOffreId">
            <label for="suivi-titre">{{ 'Titre du projet' | t }}</label>
            <input id="suivi-titre" [(ngModel)]="titre" name="titre" [placeholder]="'Ex : Forage de Tera' | t" />
          </div>
          <div class="champ-groupe" *ngIf="!appelOffreId">
            <label for="suivi-ville">{{ 'Ville' | t }}</label>
            <input id="suivi-ville" [(ngModel)]="ville" name="ville" />
          </div>
        </ng-container>

        <div class="champ-groupe champ-large">
          <label for="suivi-description">{{ 'Ce que vous attendez (facultatif)' | t }}</label>
          <textarea id="suivi-description" [(ngModel)]="description" name="description"
                    [placeholder]="'Ex : visite à chaque étape, vérification du ferraillage' | t"></textarea>
        </div>
      </div>

      <div class="actions actions--fin">
        <button type="button" class="btn-secondaire" (click)="fermer.emit()">{{ 'Annuler' | t }}</button>
        <button type="button" class="btn-success" [disabled]="!valide() || envoi" (click)="envoyer()">{{ 'Envoyer la demande' | t }}</button>
      </div>
    </gj-fenetre>
  `
})
export class DemandeSuiviComponent implements OnInit {
  /** Ingenieur choisi depuis sa fiche (sinon : demande ouverte a tous). */
  @Input() ingenieur: { id: string; nom: string } | null = null;
  @Output() fermer = new EventEmitter<void>();
  @Output() envoye = new EventEmitter<any>();

  client = true;
  charge = false;
  projets: any[] = [];
  appelsOffres: any[] = [];
  projetId = '';
  appelOffreId = '';
  titre = '';
  ville = '';
  description = '';
  envoi = false;

  constructor(private http: HttpClient, private parcours: ParcoursService, private toast: ToastService,
              private auth: AuthService) {}

  ngOnInit(): void {
    this.client = this.auth.getProfileType() === 'CLIENT_PARTICULIER';
    if (this.client) {
      // Les projets qui ont deja une demande ouverte ou un ingenieur choisi ne sont pas proposes.
      this.parcours.suiviMesDemandes().subscribe(demandes => {
        const pris = new Set(demandes.filter(d => d.statut !== 'ANNULEE').map(d => d.projetId));
        this.parcours.mesProjetsClient().subscribe(l => {
          this.projets = l.map((v: any) => v.projet)
            .filter((p: any) => p.statut !== 'RETIRE' && p.statut !== 'TERMINE' && !pris.has(p.id));
          this.projetId = this.projets[0]?.id ?? '';
          this.charge = true;
        });
      });
    } else {
      this.http.get<any[]>(`${environment.apiBaseUrl}/ong-institutions/appels-offres`).subscribe(l => {
        this.appelsOffres = l.filter(a => a.statut !== 'CLOTURE');
        this.charge = true;
      });
    }
  }

  valide(): boolean {
    return this.client ? !!this.projetId : (!!this.appelOffreId || !!this.titre.trim());
  }

  envoyer(): void {
    this.envoi = true;
    this.parcours.suiviDemander({
      projetId: this.client ? this.projetId : undefined,
      appelOffreId: !this.client && this.appelOffreId ? this.appelOffreId : undefined,
      titre: !this.client && !this.appelOffreId ? this.titre.trim() : undefined,
      ville: !this.client && !this.appelOffreId && this.ville.trim() ? this.ville.trim() : undefined,
      description: this.description.trim() || undefined,
      ingenieurId: this.ingenieur?.id
    }).subscribe({
      next: s => {
        this.envoi = false;
        this.toast.succes(this.ingenieur ? 'Demande envoyée à l’ingénieur.' : 'Demande envoyée aux ingénieurs et architectes.');
        this.envoye.emit(s);
      },
      error: () => (this.envoi = false)
    });
  }
}
