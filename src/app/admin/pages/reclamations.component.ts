import { Component, OnInit } from '@angular/core';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { ReclamationVueAdmin } from '../../shared/models/admin.model';

/** Reclamations par etape en cours (RG-28 a RG-30) : prise en charge et decision ecrite. */
@Component({
  selector: 'gj-admin-reclamations',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Réclamations' | t }}</h2>
        <p>{{ 'Seule l\\'étape concernée est suspendue. Écoutez les deux parties, puis décidez par écrit.' | t }}</p>
      </div>
    </div>
    <div class="etat-vide" *ngIf="liste && !liste.length">
      <div class="etat-vide__icone"><gj-icone nom="check" [taille]="24"></gj-icone></div>
      <h3>{{ 'Aucune réclamation en cours.' | t }}</h3>
    </div>
    <article class="carte" *ngFor="let v of liste">
      <div class="carte__entete">
        <div>
          <h3>{{ v.chantierTitre }} · {{ 'étape' | t }} {{ v.reclamation.etapeNumero }}</h3>
          <p class="sous-texte">{{ 'Ouverte par' | t }} {{ v.auteurNom }} {{ 'le' | t }} {{ v.reclamation.createdAt | date: 'dd/MM/yyyy HH:mm' }}</p>
        </div>
        <span [class]="v.reclamation.statut | badge">{{ v.reclamation.statut | libelle }}</span>
      </div>
      <p class="pre">{{ v.reclamation.motif }}</p>
      <div class="actions">
        <a class="bouton-action bouton-action--discret" [routerLink]="['/admin/transactions']" [queryParams]="{ q: v.chantierTitre }">{{ 'Voir l\\'argent du chantier' | t }}</a>
        <button *ngIf="v.reclamation.statut === 'OUVERTE'" type="button" class="btn-secondaire" (click)="prendre(v)">{{ 'Prendre en charge' | t }}</button>
        <button *ngIf="admin.peut('RECLAMATIONS_DECIDER')" type="button" (click)="ouvrir(v)">{{ 'Décider' | t }}</button>
      </div>
    </article>

    <gj-dialogue *ngIf="cible" [titre]="'Décision écrite' | t" [bouton]="'Enregistrer la décision' | t" [occupe]="occupe"
      [libelleMotif]="'Décision (visible des deux parties)'" (annuler)="cible = null" (valider)="decider($event)">
      <label for="dec">{{ 'Décision' | t }}</label>
      <select id="dec" name="dec" [(ngModel)]="decision">
        <option *ngFor="let d of decisions" [value]="d">{{ d | libelle }}</option>
      </select>
      <ng-container *ngIf="decision === 'PARTAGER'">
        <label for="part">{{ 'Part du prestataire (FCFA)' | t }}</label>
        <input id="part" name="part" type="number" min="1" [(ngModel)]="part" />
      </ng-container>
    </gj-dialogue>
  `
})
export class ReclamationsAdminComponent implements OnInit {
  liste: ReclamationVueAdmin[] | null = null;
  decisions = ['VERSER', 'REMBOURSER', 'PARTAGER', 'REPRENDRE'];
  cible: ReclamationVueAdmin | null = null;
  decision = 'VERSER';
  part: number | null = null;
  occupe = false;

  constructor(public admin: AdminService, private toast: ToastService) {}

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.admin.reclamations().subscribe(l => (this.liste = l));
  }

  prendre(v: ReclamationVueAdmin): void {
    this.admin.prendreEnCharge(v.reclamation.id).subscribe(() => { this.toast.succes('Réclamation en médiation'); this.charger(); });
  }

  ouvrir(v: ReclamationVueAdmin): void {
    this.cible = v;
    this.decision = 'VERSER';
    this.part = null;
  }

  decider(texte: string): void {
    this.occupe = true;
    this.admin.deciderReclamation(this.cible!.reclamation.id, this.decision, texte, this.decision === 'PARTAGER' ? this.part : null).subscribe({
      next: () => { this.occupe = false; this.cible = null; this.toast.succes('Décision enregistrée'); this.charger(); },
      error: () => (this.occupe = false)
    });
  }
}
