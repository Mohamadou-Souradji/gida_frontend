import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { ParcoursService } from '../../core/services/parcours.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * « Devis reçus » d'un projet (DV-01, DV-02, DV-04) : comparaison côte à côte, avance demandée
 * et son remboursement étape par étape (R-10), récapitulatif avant « Accepter ce devis ».
 * Le prestataire doit ensuite confirmer ; le chantier et le contrat naissent à sa confirmation (R-01).
 */
@Component({
  selector: 'gj-devis-projet',
  template: `
    <section class="carte-section" *ngIf="charge">
      <div class="carte-section__entete">
        <h3><gj-icone nom="clipboard"></gj-icone>{{ 'Devis reçus' | t }} ({{ visibles().length }})</h3>
        <a class="bouton-action bouton-action--lien" routerLink="/client/devis-historique">{{ 'Historique des devis' | t }}</a>
      </div>
      <div class="etat-vide" *ngIf="!visibles().length"><p>{{ 'Aucun devis pour le moment. Vous serez prévenu à chaque nouveau devis.' | t }}</p></div>

      <!-- Demande 3 du 31/12 : l'acceptation s'ouvre dans une fenetre, au-dessus de la page -->
      <gj-fenetre *ngIf="recap as d" [titre]="'Vous allez accepter ce devis' | t" (fermer)="recap = null">
        <ul class="recap-liste">
          <li>{{ 'Prestataire' | t }} : <strong>{{ d.prestataire?.nom }}</strong></li>
          <li>{{ 'Prix total' | t }} : <strong>{{ d.devis.montantTotalFcfa | fcfa }}</strong> {{ 'en' | t }} {{ d.devis.etapes.length }} {{ 'étapes' | t }}</li>
          <li>{{ 'Délai' | t }} : <strong>{{ d.devis.delai }}</strong></li>
          <li *ngIf="d.avance?.avanceFcfa">{{ 'Avance de démarrage' | t }} : <strong>{{ d.avance.avanceFcfa | fcfa }}</strong> ({{ d.avance.pourcentage }} %),
            {{ 'remboursée petit à petit sur chaque étape' | t }}</li>
          <li *ngIf="d.devis.version > 1">{{ 'Version' | t }} {{ d.devis.version }}<ng-container *ngIf="d.devis.motifModification"> : {{ d.devis.motifModification }}</ng-container></li>
        </ul>
        <p class="alerte alerte--douce" *ngIf="d.depasseBudgetFcfa">{{ 'Au-dessus de votre budget indicatif de' | t }} {{ d.depasseBudgetFcfa | fcfa }}.</p>
        <p class="aide-champ"><strong>{{ 'Et ensuite ?' | t }}</strong></p>
        <ol class="etapes-suivantes">
          <li class="encours">1. {{ 'Vous acceptez' | t }}</li>
          <li>2. {{ 'Le prestataire confirme sous 48 heures' | t }}</li>
          <li>3. {{ 'Vous lisez et acceptez le contrat tous les deux' | t }}</li>
          <li>4. {{ 'Vous déposez l’argent de la première étape' | t }}</li>
        </ol>
        <p class="aide-champ">{{ 'Rien n’est versé sans votre validation. Vous pouvez annuler votre acceptation tant que le prestataire n’a pas confirmé.' | t }}</p>
        <div class="actions actions--fin">
          <button type="button" class="btn-secondaire" (click)="recap = null">{{ 'Revenir' | t }}</button>
          <button type="button" class="btn-success" [disabled]="envoi" (click)="accepter(d)">{{ envoi ? ('Envoi…' | t) : ('Je confirme : accepter ce devis' | t) }}</button>
        </div>
      </gj-fenetre>

      <!-- Apres l'acceptation : ou en est-on ? -->
      <div class="recapitulatif" *ngIf="accepte() as a">
        <h4><gj-icone nom="check" [taille]="18"></gj-icone>{{ 'Devis accepté' | t }} : {{ a.prestataire?.nom }}</h4>
        <ol class="etapes-suivantes">
          <li class="fait">1. {{ 'Vous avez accepté' | t }}</li>
          <li [class.fait]="a.devis.statut === 'CONFIRME'" [class.encours]="a.devis.statut === 'ACCEPTE_EN_ATTENTE'">2. {{ 'Confirmation du prestataire' | t }}
            <div *ngIf="a.devis.statut === 'ACCEPTE_EN_ATTENTE'" class="aide-champ">{{ 'jusqu’au' | t }} {{ a.devis.echeanceConfirmation | date: 'dd/MM HH:mm' }}</div></li>
          <li [class.encours]="a.devis.statut === 'CONFIRME'">3. {{ 'Contrat à accepter' | t }}</li>
          <li>4. {{ 'Dépôt de la première étape' | t }}</li>
        </ol>
        <div class="actions" *ngIf="a.devis.statut === 'CONFIRME' && a.devis.escrowTransactionId">
          <a class="btn btn-success bouton-action" [routerLink]="['/client/chantiers', a.devis.escrowTransactionId]">{{ 'Ouvrir le chantier et le contrat' | t }}</a>
        </div>
      </div>

      <div class="devis-grille">
        <article class="devis-carte" *ngFor="let d of visibles()" [class.devis-carte--choisi]="d.devis.statut === 'ACCEPTE_EN_ATTENTE' || d.devis.statut === 'CONFIRME'">
          <header>
            <div>
              <strong>{{ d.prestataire?.nom || ('Prestataire' | t) }}</strong>
              <div class="aide-champ">{{ d.prestataire?.profileType | libelle }}</div>
            </div>
            <span [class]="d.devis.statut | badge">{{ d.devis.statut | libelle }}</span>
          </header>
          <div class="chips">
            <span class="chip" *ngFor="let b of d.prestataire?.badges">{{ b | libelle }}</span>
            <span class="chip"><gj-icone nom="star" [taille]="14"></gj-icone>{{ d.libelleNote }}</span>
          </div>

          <div *ngIf="d.devis.version > 1"><span class="badge badge-info">{{ 'Version' | t }} {{ d.devis.version }} · {{ 'modifiée' | t }}</span></div>
          <p class="aide-champ" *ngIf="d.devis.motifModification"><strong>{{ 'Ce qui a changé' | t }} :</strong> {{ d.devis.motifModification }}</p>
          <div class="devis-carte__total">
            <span>{{ 'Total' | t }}</span><strong>{{ d.devis.montantTotalFcfa | fcfa }}</strong>
          </div>
          <p class="alerte alerte--douce" *ngIf="d.depasseBudgetFcfa">{{ 'Au-dessus de votre budget indicatif de' | t }} {{ d.depasseBudgetFcfa | fcfa }}.</p>
          <div class="devis-carte__ligne"><span>{{ 'Délai' | t }}</span><span>{{ d.devis.delai }}</span></div>
          <div class="devis-carte__ligne" *ngIf="d.avance?.avanceFcfa; else sansAvance">
            <span>{{ 'Avance de démarrage' | t }}</span><span>{{ d.avance.avanceFcfa | fcfa }} ({{ d.avance.pourcentage }} %)</span>
          </div>
          <ng-template #sansAvance><div class="devis-carte__ligne"><span>{{ 'Avance de démarrage' | t }}</span><span>{{ 'Aucune' | t }}</span></div></ng-template>
          <div class="devis-carte__ligne aide-champ" *ngIf="d.avance?.avanceFcfa">
            <span>{{ 'matériaux' | t }} {{ d.avance.materiauxFcfa | fcfa }}</span><span>{{ 'main-d’œuvre' | t }} {{ d.avance.mainOeuvreFcfa | fcfa }}</span>
          </div>

          <table class="tableau-compact">
            <thead><tr><th>{{ 'Étape' | t }}</th><th class="nombre">{{ 'Montant' | t }}</th><th class="nombre" *ngIf="d.avance?.avanceFcfa">{{ 'À déposer' | t }}</th></tr></thead>
            <tbody>
              <tr *ngFor="let e of d.avance?.etapes || d.devis.etapes">
                <td>{{ e.ordre }}. {{ e.libelle }}<div class="aide-champ" *ngIf="dureeDe(d, e.ordre) as j">{{ j }} {{ 'jours' | t }}</div></td>
                <td class="nombre">{{ e.montantFcfa | fcfa }}</td>
                <td class="nombre" *ngIf="d.avance?.avanceFcfa">{{ e.aDeposerFcfa | fcfa }}</td>
              </tr>
            </tbody>
          </table>
          <p class="aide-champ" *ngIf="d.avance?.avanceFcfa">{{ 'Sur chaque étape, une part de l’avance est déduite : vous ne payez jamais deux fois.' | t }}</p>

          <div class="pieces-jointes" *ngIf="d.devis.piecesJointes?.length">
            <a *ngFor="let f of d.devis.piecesJointes; let i = index" class="chip" [href]="f | fichier" target="_blank" rel="noopener">
              <gj-icone nom="file" [taille]="14"></gj-icone>{{ nomFichier(f, i) }}</a>
          </div>

          <details *ngIf="d.devis.compris || d.devis.nonCompris || d.devis.message">
            <summary>{{ 'Compris, non compris, message' | t }}</summary>
            <p *ngIf="d.devis.compris"><strong>{{ 'Compris' | t }} :</strong> {{ d.devis.compris }}</p>
            <p *ngIf="d.devis.nonCompris"><strong>{{ 'Non compris' | t }} :</strong> {{ d.devis.nonCompris }}</p>
            <p *ngIf="d.devis.message"><strong>{{ 'Message' | t }} :</strong> {{ d.devis.message }}</p>
          </details>

          <div class="actions">
            <a class="btn btn-secondaire bouton-action" [routerLink]="['/compte/messagerie']"
               [queryParams]="d.conversationId ? { conversation: d.conversationId } : { a: d.prestataire?.id, projet: projetId }">
              <gj-icone nom="message" [taille]="15"></gj-icone>{{ 'Poser une question' | t }}
            </a>
            <button type="button" class="btn-danger bouton-action" *ngIf="enAttente(d)" (click)="refuser(d)">{{ 'Refuser' | t }}</button>
            <button type="button" class="btn-success bouton-action" *ngIf="enAttente(d) && !unAccepte()" (click)="recap = d">{{ 'Accepter ce devis' | t }}</button>
            <button type="button" class="btn-secondaire bouton-action" *ngIf="d.devis.statut === 'ACCEPTE_EN_ATTENTE'" (click)="annuler(d)">{{ 'Annuler mon acceptation' | t }}</button>
          </div>
          <p class="aide-champ" *ngIf="d.devis.statut === 'ACCEPTE_EN_ATTENTE'">
            {{ 'En attente de la confirmation du prestataire, jusqu’au' | t }} {{ d.devis.echeanceConfirmation | date: 'dd/MM HH:mm' }}.
          </p>
        </article>
      </div>
    </section>
  `,
  styles: [`
    .devis-grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 14px; }
    .devis-carte { border: 1px solid var(--gj-border); border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 8px; }
    .devis-carte--choisi { border: 2px solid var(--gj-green); }
    .devis-carte header { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .devis-carte header .badge { white-space: nowrap; flex-shrink: 0; }
    .devis-carte__total { display: flex; justify-content: space-between; align-items: baseline; font-size: 18px; }
    .devis-carte__ligne { display: flex; justify-content: space-between; gap: 8px; }
    .tableau-compact { width: 100%; border-collapse: collapse; font-size: 13px; table-layout: auto; }
    .tableau-compact td:first-child { word-break: normal; }
    .tableau-compact td, .tableau-compact th { padding: 4px 2px; border-bottom: 1px solid var(--gj-border); text-align: left; }
    .tableau-compact .nombre { text-align: right; white-space: nowrap; }
    .recapitulatif { border: 2px solid var(--gj-green); border-radius: 14px; padding: 14px; margin-bottom: 14px; background: #f6fbf6; }
    .recapitulatif h4 { display: flex; gap: 6px; align-items: center; margin: 0 0 6px; }
    .recap-liste { padding-left: 18px; margin: 0 0 8px; }
  `]
})
export class DevisProjetComponent implements OnChanges {
  @Input() projetId = '';
  @Output() modifie = new EventEmitter<void>();
  devis: any[] = [];
  charge = false;
  recap: any = null;
  envoi = false;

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

  visibles(): any[] {
    return this.devis.filter(d => d.devis.statut !== 'REMPLACE' && d.devis.statut !== 'RETIRE');
  }

  enAttente(d: any): boolean {
    return d.devis.statut === 'ENVOYE' || d.devis.statut === 'VU';
  }

  /** Le devis accepte (ou confirme) du projet, pour afficher la suite du parcours. */
  accepte(): any {
    return this.devis.find(d => d.devis.statut === 'ACCEPTE_EN_ATTENTE' || d.devis.statut === 'CONFIRME') ?? null;
  }

  nomFichier(url: string, i: number): string {
    const nom = decodeURIComponent((url.split('/').pop() || '').replace(/^[0-9a-f-]{32,36}[_-]?/i, ''));
    const ext = (url.split('.').pop() || '').toUpperCase();
    return nom && !nom.startsWith('.') ? nom : `Fichier ${i + 1}${ext && ext.length <= 4 ? ' (' + ext + ')' : ''}`;
  }

  unAccepte(): boolean {
    return this.devis.some(d => d.devis.statut === 'ACCEPTE_EN_ATTENTE' || d.devis.statut === 'CONFIRME');
  }

  dureeDe(d: any, ordre: number): number | null {
    return d.devis.etapes.find((e: any) => e.ordre === ordre)?.dureeJours ?? null;
  }

  accepter(d: any): void {
    this.envoi = true;
    this.parcours.devisAccepter(d.devis.id).subscribe({
      next: () => {
        this.envoi = false;
        this.recap = null;
        this.toast.succes('Devis accepté. Le prestataire doit maintenant le confirmer : vous serez prévenu.');
        this.charger();
        this.modifie.emit();
      },
      error: () => (this.envoi = false)
    });
  }

  refuser(d: any): void {
    if (!confirm('Refuser ce devis ? Le prestataire recevra un message poli.')) {
      return;
    }
    this.parcours.devisRefuser(d.devis.id).subscribe(() => { this.toast.info('Devis refusé.'); this.charger(); });
  }

  annuler(d: any): void {
    this.parcours.devisAnnulerAcceptation(d.devis.id).subscribe(() => {
      this.toast.info('Acceptation annulée.');
      this.charger();
      this.modifie.emit();
    });
  }
}
