import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { DocumentsService } from '../../core/services/documents.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Documents d'un chantier (parcours central, étapes 6, 7 et 9) :
 * contrat à accepter (DC-01), avenants proposés et décidés (DC-03), procès-verbaux d'étape
 * et de réception (DC-04). Les documents s'ouvrent dans une page imprimable.
 */
@Component({
  selector: 'gj-documents-chantier',
  template: `
    <ng-container *ngIf="d">
      <!-- Contrat a accepter : en tete du chantier tant qu'il n'est pas signe -->
      <section class="carte-section contrat-bandeau" *ngIf="d.contrat as c" [class.contrat-bandeau--fait]="c.statut === 'SIGNE'">
        <div class="carte-section__entete">
          <h3><gj-icone nom="file"></gj-icone>{{ c.titre | t }} n° {{ c.numero }}</h3>
          <span [class]="c.statut | badge">{{ c.statut | libelle }}</span>
        </div>
        <p *ngIf="c.statut === 'A_SIGNER'">
          {{ 'Le contrat reprend le devis accepté : étapes, montants, délai' | t }}<ng-container *ngIf="avance">, {{ 'avance' | t }}</ng-container>.
          {{ 'Les deux parties doivent l’accepter avant le dépôt de l’argent.' | t }}
        </p>
        <ul class="aide-champ">
          <li>{{ 'Client' | t }} : {{ c.accepteClientLe ? ('accepté le' | t) + ' ' + (c.accepteClientLe | date: 'dd/MM HH:mm') : ('pas encore accepté' | t) }}</li>
          <li>{{ 'Prestataire' | t }} : {{ c.acceptePrestataireLe ? ('accepté le' | t) + ' ' + (c.acceptePrestataireLe | date: 'dd/MM HH:mm') : ('pas encore accepté' | t) }}</li>
        </ul>
        <div class="actions actions--fin">
          <a class="btn" [class.btn-secondaire]="!c.jePeuxAccepter" [routerLink]="['/compte/documents/contrat', c.id]">
            {{ (c.jePeuxAccepter ? 'Lire et accepter le contrat' : 'Lire le contrat') | t }}
          </a>
        </div>
      </section>

      <section class="carte-section">
        <div class="carte-section__entete"><h3><gj-icone nom="layers"></gj-icone>{{ 'Documents du chantier' | t }}</h3></div>

        <!-- Avenants -->
        <h4>{{ 'Avenants' | t }}</h4>
        <p class="aide-champ" *ngIf="!d.avenants.length">{{ 'Aucun avenant. Pour changer un prix, une étape ou le délai après la signature, proposez un avenant : l’autre partie doit l’accepter.' | t }}</p>
        <article class="avenant" *ngFor="let a of d.avenants">
          <div class="avenant__entete">
            <strong>{{ 'Avenant n°' | t }} {{ a.numero }} · {{ a.type | libelle }}</strong>
            <span [class]="a.statut | badge">{{ a.statut | libelle }}</span>
          </div>
          <p>{{ a.motif }}</p>
          <p class="aide-champ" *ngIf="a.type === 'AJOUT_ETAPE'">{{ 'Nouvelle étape' | t }} : {{ a.libelle }} — {{ a.montantFcfa | fcfa }}<ng-container *ngIf="a.dureeJours"> · {{ a.dureeJours }} {{ 'jours' | t }}</ng-container></p>
          <p class="aide-champ" *ngIf="a.type === 'MODIF_ETAPE'">{{ 'Étape' | t }} {{ a.etapeNumero }} : {{ a.etapeLibelleAvant }} ({{ a.montantAvantFcfa | fcfa }}) → {{ a.libelle || a.etapeLibelleAvant }} ({{ (a.montantFcfa ?? a.montantAvantFcfa) | fcfa }})</p>
          <p class="aide-champ" *ngIf="a.type === 'DELAI'">{{ 'Délai' | t }} : {{ a.delaiAvant }} → {{ a.nouveauDelai }}</p>
          <p class="aide-champ">{{ 'Proposé par' | t }} {{ a.proposePar?.nom }} · {{ a.createdAt | date: 'dd/MM/yyyy' }}<ng-container *ngIf="a.motifRefus"> · {{ 'Motif du refus' | t }} : {{ a.motifRefus }}</ng-container></p>
          <div class="actions actions--fin" *ngIf="a.jePeuxDecider">
            <button type="button" class="btn-danger bouton-action" (click)="refuser(a)">{{ 'Refuser' | t }}</button>
            <button type="button" class="btn-success bouton-action" (click)="accepter(a)">{{ 'Accepter l’avenant' | t }}</button>
          </div>
          <div class="actions actions--fin" *ngIf="a.jeLaiPropose && a.statut === 'PROPOSE'">
            <button type="button" class="btn-secondaire bouton-action" (click)="retirer(a)">{{ 'Retirer ma proposition' | t }}</button>
          </div>
        </article>

        <div *ngIf="d.avenantPossible && d.contrat">
          <button type="button" class="btn-secondaire" *ngIf="!formAvenant" (click)="ouvrirAvenant()">{{ 'Proposer un avenant' | t }}</button>
          <form class="form-page avenant-form" *ngIf="formAvenant as f" (ngSubmit)="proposer()">
            <div class="grille-form">
              <div class="champ-groupe">
                <label for="typeAv">{{ 'Ce qui change' | t }}</label>
                <select id="typeAv" [(ngModel)]="f.type" name="type">
                  <option value="AJOUT_ETAPE">{{ 'Ajouter une étape (travaux supplémentaires)' | t }}</option>
                  <option value="MODIF_ETAPE">{{ 'Modifier une étape pas encore financée' | t }}</option>
                  <option value="DELAI">{{ 'Changer le délai' | t }}</option>
                </select>
              </div>
              <div class="champ-groupe" *ngIf="f.type === 'MODIF_ETAPE'">
                <label for="etapeAv">{{ 'Étape' | t }}</label>
                <select id="etapeAv" [(ngModel)]="f.etapeId" name="etapeId">
                  <option *ngFor="let e of etapesModifiables" [value]="e.id">{{ e.numero }}. {{ e.libelle }} ({{ e.montantFcfa | fcfa }})</option>
                </select>
              </div>
              <div class="champ-groupe" *ngIf="f.type !== 'DELAI'">
                <label for="libAv">{{ (f.type === 'AJOUT_ETAPE' ? 'Libellé de la nouvelle étape' : 'Nouveau libellé (facultatif)') | t }}</label>
                <input id="libAv" [(ngModel)]="f.libelle" name="libelle" />
              </div>
              <div class="champ-groupe" *ngIf="f.type !== 'DELAI'">
                <label for="montAv">{{ (f.type === 'AJOUT_ETAPE' ? 'Montant (FCFA)' : 'Nouveau montant (facultatif)') | t }}</label>
                <input id="montAv" type="number" min="1" [(ngModel)]="f.montantFcfa" name="montantFcfa" />
              </div>
              <div class="champ-groupe" *ngIf="f.type !== 'DELAI'">
                <label for="durAv">{{ 'Durée (jours)' | t }}</label>
                <input id="durAv" type="number" min="1" [(ngModel)]="f.dureeJours" name="dureeJours" />
              </div>
              <div class="champ-groupe" *ngIf="f.type === 'DELAI'">
                <label for="delAv">{{ 'Nouveau délai' | t }}</label>
                <input id="delAv" [(ngModel)]="f.nouveauDelai" name="nouveauDelai" [placeholder]="'Ex : 5 mois' | t" />
              </div>
              <div class="champ-groupe champ-large">
                <label for="motAv">{{ 'Pourquoi ?' | t }}</label>
                <textarea id="motAv" [(ngModel)]="f.motif" name="motif"></textarea>
              </div>
            </div>
            <p class="aide-champ" *ngIf="f.type === 'AJOUT_ETAPE'">{{ 'La nouvelle étape devra être financée avant d’être exécutée.' | t }}</p>
            <div class="actions actions--fin">
              <button type="button" class="btn-secondaire" (click)="formAvenant = null">{{ 'Annuler' | t }}</button>
              <button type="submit" [disabled]="!f.motif.trim() || envoi">{{ 'Envoyer la proposition' | t }}</button>
            </div>
          </form>
        </div>

        <!-- Proces-verbaux -->
        <h4>{{ 'Procès-verbaux' | t }}</h4>
        <p class="aide-champ" *ngIf="!d.procesVerbaux.length">{{ 'Un procès-verbal est créé à chaque validation ou demande de correction d’étape, et à la réception des travaux.' | t }}</p>
        <ul class="liste-moderne" *ngIf="d.procesVerbaux.length">
          <li *ngFor="let p of d.procesVerbaux">
            <div class="liste-moderne__corps">
              <strong>{{ p.titre }}</strong>
              <span class="aide-champ">{{ p.numero }} · {{ p.createdAt | date: 'dd/MM/yyyy HH:mm' }} · {{ p.decision | libelle }}<ng-container *ngIf="p.automatique"> ({{ 'automatique' | t }})</ng-container></span>
            </div>
            <a class="bouton-action btn btn-secondaire" [routerLink]="['/compte/documents/pv', p.id]">{{ 'Ouvrir' | t }}</a>
          </li>
        </ul>

        <!-- Reception (CT-11) -->
        <div class="reception" *ngIf="d.receptionPossible">
          <h4>{{ 'Réception des travaux' | t }}</h4>
          <p>{{ 'Toutes les étapes sont validées. Réceptionnez les travaux : sans réserves, ou en listant ce qui reste à reprendre.' | t }}</p>
          <div *ngFor="let r of reserves; let i = index; trackBy: suivre" class="reserve-ligne">
            <input [(ngModel)]="reserves[i]" [name]="'reserve' + i" [placeholder]="'Ex : reprendre l’enduit de la façade nord' | t" />
            <button type="button" class="bouton-action bouton-action--discret" (click)="reserves.splice(i, 1)">×</button>
          </div>
          <button type="button" class="btn-secondaire bouton-action" (click)="reserves.push('')">{{ 'Ajouter une réserve' | t }}</button>
          <div class="champ-groupe" *ngIf="reservesSaisies().length">
            <label for="delaiLevee">{{ 'Délai pour lever les réserves (jours)' | t }}</label>
            <input id="delaiLevee" type="number" min="1" [(ngModel)]="delaiLevee" name="delaiLevee" />
          </div>
          <div class="actions actions--fin">
            <button type="button" class="btn-success" [disabled]="envoi || (reservesSaisies().length > 0 && !delaiLevee)" (click)="receptionner()">
              {{ (reservesSaisies().length ? 'Réceptionner avec réserves' : 'Réceptionner sans réserves') | t }}
            </button>
          </div>
        </div>
      </section>
    </ng-container>
  `,
  styles: [`
    .contrat-bandeau { border-left: 4px solid var(--gj-gold); }
    .contrat-bandeau--fait { border-left-color: var(--gj-green); }
    .avenant { border: 1px solid var(--gj-border); border-radius: 12px; padding: 10px 12px; margin-bottom: 10px; }
    .avenant__entete { display: flex; justify-content: space-between; gap: 8px; }
    .avenant-form { margin-top: 10px; }
    .reserve-ligne { display: flex; gap: 6px; margin-bottom: 6px; }
    .reserve-ligne input { flex: 1; }
    .reception { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--gj-border); }
    h4 { margin: 16px 0 8px; }
  `]
})
export class DocumentsChantierComponent implements OnChanges {
  @Input() chantierId = '';
  @Input() etapes: any[] = [];
  @Input() avance = 0;
  @Output() modifie = new EventEmitter<void>();
  d: any = null;
  formAvenant: any = null;
  reserves: string[] = [];
  delaiLevee: number | null = null;
  envoi = false;

  constructor(private docs: DocumentsService, private toast: ToastService) {}

  ngOnChanges(): void {
    if (this.chantierId) {
      this.charger();
    }
  }

  charger(): void {
    this.docs.documentsChantier(this.chantierId).subscribe(d => (this.d = d));
  }

  get etapesModifiables(): any[] {
    return this.etapes.filter(e => !e.avance && e.statut === 'A_VENIR');
  }

  suivre(i: number): number {
    return i;
  }

  reservesSaisies(): string[] {
    return this.reserves.filter(r => r.trim());
  }

  ouvrirAvenant(): void {
    this.formAvenant = { type: 'AJOUT_ETAPE', motif: '', etapeId: this.etapesModifiables[0]?.id ?? '', libelle: '',
      montantFcfa: null, dureeJours: null, nouveauDelai: '' };
  }

  proposer(): void {
    const f = this.formAvenant;
    const corps: Record<string, unknown> = { type: f.type, motif: f.motif.trim() };
    if (f.type === 'DELAI') {
      corps['nouveauDelai'] = f.nouveauDelai;
    } else {
      if (f.libelle) { corps['libelle'] = f.libelle; }
      if (f.montantFcfa) { corps['montantFcfa'] = Number(f.montantFcfa); }
      if (f.dureeJours) { corps['dureeJours'] = Number(f.dureeJours); }
      if (f.type === 'MODIF_ETAPE') { corps['etapeId'] = f.etapeId; }
    }
    this.envoi = true;
    this.docs.proposerAvenant(this.d.contrat.id, corps).subscribe({
      next: () => { this.envoi = false; this.formAvenant = null; this.toast.succes('Avenant proposé. L’autre partie est prévenue.'); this.charger(); },
      error: () => (this.envoi = false)
    });
  }

  accepter(a: any): void {
    if (!confirm('Accepter cet avenant ? Le contrat sera modifié en conséquence.')) {
      return;
    }
    this.docs.accepterAvenant(a.id).subscribe(() => { this.toast.succes('Avenant accepté.'); this.charger(); this.modifie.emit(); });
  }

  refuser(a: any): void {
    const motif = prompt('Pourquoi refusez-vous cet avenant ? (facultatif)') ?? '';
    this.docs.refuserAvenant(a.id, motif).subscribe(() => { this.toast.info('Avenant refusé : le contrat reste inchangé.'); this.charger(); });
  }

  retirer(a: any): void {
    this.docs.retirerAvenant(a.id).subscribe(() => { this.toast.info('Proposition retirée.'); this.charger(); });
  }

  receptionner(): void {
    const reserves = this.reservesSaisies();
    if (!confirm(reserves.length ? `Réceptionner avec ${reserves.length} réserve(s) ?` : 'Réceptionner les travaux sans réserves ?')) {
      return;
    }
    this.envoi = true;
    this.docs.receptionner(this.chantierId, reserves, reserves.length ? Number(this.delaiLevee) : null).subscribe({
      next: () => { this.envoi = false; this.toast.succes('Procès-verbal de réception créé.'); this.charger(); this.modifie.emit(); },
      error: () => (this.envoi = false)
    });
  }
}
