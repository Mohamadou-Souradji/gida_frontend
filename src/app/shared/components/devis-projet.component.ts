import { Component, Input, OnChanges } from '@angular/core';
import { ParcoursService } from '../../core/services/parcours.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Client : comparer les devis recus pour un projet, puis en accepter un (PA-5).
 * Le prestataire doit ensuite confirmer ; le chantier se cree a la confirmation (RG-17, RG-18).
 */
@Component({
  selector: 'gj-devis-projet',
  template: `
    <section class="carte-section" *ngIf="devis.length || charge">
      <div class="carte-section__entete">
        <h3>{{ 'Devis reçus' | t }}</h3>
      </div>
      <div class="etat-vide" *ngIf="charge && !devis.length"><p>{{ 'Aucun devis pour le moment.' | t }}</p></div>

      <article class="devis" *ngFor="let d of devis">
        <header class="carte-section__entete">
          <div>
            <strong>{{ d.prestataire?.nom || ('Prestataire' | t) }}</strong>
            <div class="chips">
              <span class="chip" *ngIf="d.libelleNote">{{ d.libelleNote }}</span>
              <span class="chip" *ngIf="d.noteMoyenne">{{ d.noteMoyenne | number: '1.1-1' }} / 5 · {{ d.nombreAvis }} {{ 'avis' | t }}</span>
            </div>
          </div>
          <span [class]="d.devis.statut | badge">{{ d.devis.statut | libelle }}</span>
        </header>

        <div class="tableau-carte">
          <table class="tableau-moderne">
            <thead><tr><th>{{ 'Étape' | t }}</th><th>{{ 'Délai' | t }}</th><th class="nombre">{{ 'Montant' | t }}</th></tr></thead>
            <tbody>
              <tr *ngFor="let e of d.devis.etapes">
                <td>{{ e.libelle }}</td>
                <td>{{ e.dureeJours ? (e.dureeJours + ' ' + ('jours' | t)) : '-' }}</td>
                <td class="nombre">{{ e.montantFcfa | fcfa }}</td>
              </tr>
            </tbody>
            <tfoot><tr><th>{{ 'Total' | t }}</th><th></th><th class="nombre">{{ d.devis.montantTotalFcfa | fcfa }}</th></tr></tfoot>
          </table>
        </div>

        <p class="aide-champ"><strong>{{ 'Délai' | t }} :</strong> {{ d.devis.delai }}</p>
        <p class="aide-champ" *ngIf="d.devis.compris"><strong>{{ 'Compris' | t }} :</strong> {{ d.devis.compris }}</p>
        <p class="aide-champ" *ngIf="d.devis.nonCompris"><strong>{{ 'Non compris' | t }} :</strong> {{ d.devis.nonCompris }}</p>
        <p class="aide-champ" *ngIf="d.devis.message"><strong>{{ 'Message' | t }} :</strong> {{ d.devis.message }}</p>

        <div class="actions actions--fin">
          <button type="button" class="btn-danger" *ngIf="estEnvoye(d)" (click)="refuser(d)">{{ 'Refuser' | t }}</button>
          <button type="button" class="btn-success" *ngIf="estEnvoye(d)" (click)="accepter(d)">{{ 'Accepter ce devis' | t }}</button>
          <button type="button" class="btn-secondaire" *ngIf="d.devis.statut === 'ACCEPTE_EN_ATTENTE'" (click)="annuler(d)">{{ 'Annuler mon acceptation' | t }}</button>
        </div>
        <p class="aide-champ" *ngIf="d.devis.statut === 'ACCEPTE_EN_ATTENTE'">
          {{ 'Le prestataire doit confirmer ; le chantier se créera ensuite.' | t }}
        </p>
      </article>
    </section>
  `
})
export class DevisProjetComponent implements OnChanges {
  @Input() projetId = '';
  devis: any[] = [];
  charge = false;

  constructor(private parcours: ParcoursService, private toast: ToastService) {}

  ngOnChanges(): void {
    if (this.projetId) {
      this.charger();
    }
  }

  charger(): void {
    this.parcours.devisDuProjet(this.projetId).subscribe(d => {
      this.devis = d as any[];
      this.charge = true;
    });
  }

  estEnvoye(d: any): boolean {
    return d.devis.statut === 'ENVOYE' || d.devis.statut === 'VU';
  }

  accepter(d: any): void {
    this.parcours.devisAccepter(d.devis.id).subscribe(() => {
      this.toast.succes('Devis accepté. Le prestataire doit maintenant le confirmer.');
      this.charger();
    });
  }

  refuser(d: any): void {
    this.parcours.devisRefuser(d.devis.id).subscribe(() => { this.toast.info('Devis refusé.'); this.charger(); });
  }

  annuler(d: any): void {
    this.parcours.devisAnnulerAcceptation(d.devis.id).subscribe(() => { this.toast.info('Acceptation annulée.'); this.charger(); });
  }
}
