import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DocumentsService } from '../../core/services/documents.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Lecture et impression d'un document de chantier : contrat de travaux (DC-01) avec ses avenants,
 * ou procès-verbal de constat d'étape / de réception (DC-04). Le texte est celui figé à la génération.
 * Route : /compte/documents/contrat/:id et /compte/documents/pv/:id
 */
@Component({
  selector: 'gj-document',
  template: `
    <div class="actions pas-imprime">
      <a class="retour-lien" (click)="retour()"><gj-icone nom="arrow-left" [taille]="16"></gj-icone>{{ 'Retour' | t }}</a>
      <button type="button" class="btn-secondaire" (click)="imprimer()"><gj-icone nom="file" [taille]="16"></gj-icone>{{ 'Imprimer ou enregistrer en PDF' | t }}</button>
    </div>

    <div class="squelette" *ngIf="!c && !pv"></div>

    <!-- Contrat -->
    <article class="document" *ngIf="c as k">
      <p class="document__demo" *ngIf="k.contenu.demonstration">{{ k.contenu.demonstration }}</p>
      <header>
        <h1>{{ k.contenu.titre }}</h1>
        <p>{{ 'N°' | t }} {{ k.contenu.numero }} · {{ k.contenu.type }} · {{ 'généré le' | t }} {{ k.contenu.genereLe | date: 'dd/MM/yyyy HH:mm' }}</p>
        <p class="document__statut">
          <span [class]="k.contrat.statut | badge">{{ k.contrat.statut | libelle }}</span>
          <ng-container *ngIf="k.contrat.accepteClientLe"> · {{ 'Accepté par le client le' | t }} {{ k.contrat.accepteClientLe | date: 'dd/MM/yyyy HH:mm' }}</ng-container>
          <ng-container *ngIf="k.contrat.acceptePrestataireLe"> · {{ 'Accepté par le prestataire le' | t }} {{ k.contrat.acceptePrestataireLe | date: 'dd/MM/yyyy HH:mm' }}</ng-container>
        </p>
      </header>

      <section class="document__parties">
        <div *ngFor="let p of [k.contenu.client, k.contenu.prestataire]">
          <h3>{{ p.role }}</h3>
          <p><strong>{{ p.nom }}</strong><br />{{ p.profil | libelle }}<br />{{ 'Téléphone' | t }} : {{ p.telephone }}<br />
            {{ 'Vérification' | t }} : {{ p.verification }}
            <ng-container *ngIf="p.rccm"><br />RCCM : {{ p.rccm }}</ng-container><ng-container *ngIf="p.nif"> · NIF : {{ p.nif }}</ng-container></p>
        </div>
      </section>

      <h2>1. {{ 'Objet' | t }}</h2>
      <p><strong>{{ k.contenu.objet.titre }}</strong> — {{ k.contenu.objet.lieu }}</p>
      <p *ngIf="k.contenu.objet.description">{{ k.contenu.objet.description }}</p>

      <h2>2. {{ 'Étapes, prix et délai' | t }}</h2>
      <table class="document__table">
        <thead><tr><th>N°</th><th>{{ 'Étape' | t }}</th><th>{{ 'Durée' | t }}</th><th>{{ 'Preuve attendue' | t }}</th><th class="nombre">{{ 'Montant' | t }}</th>
          <th class="nombre" *ngIf="k.contenu.avance">{{ 'Avance remboursée' | t }}</th><th class="nombre" *ngIf="k.contenu.avance">{{ 'À déposer' | t }}</th></tr></thead>
        <tbody>
          <tr *ngFor="let e of k.contenu.etapes">
            <td>{{ e.numero }}</td><td>{{ e.libelle }}</td><td>{{ e.dureeJours ? e.dureeJours + ' j' : '-' }}</td><td>{{ e.preuveAttendue }}</td>
            <td class="nombre">{{ e.montantFcfa | fcfa }}</td>
            <td class="nombre" *ngIf="k.contenu.avance">{{ e.avanceRembourseeFcfa | fcfa }}</td>
            <td class="nombre" *ngIf="k.contenu.avance">{{ e.aDeposerFcfa | fcfa }}</td>
          </tr>
        </tbody>
        <tfoot><tr><th colspan="4">{{ 'Prix total' | t }}</th><th class="nombre">{{ k.contenu.prixTotalFcfa | fcfa }}</th><th *ngIf="k.contenu.avance" colspan="2"></th></tr></tfoot>
      </table>
      <p>{{ 'Délai global' | t }} : <strong>{{ k.contenu.delai }}</strong></p>
      <p *ngIf="k.contenu.compris"><strong>{{ 'Compris' | t }} :</strong> {{ k.contenu.compris }}</p>
      <p *ngIf="k.contenu.nonCompris"><strong>{{ 'Non compris' | t }} :</strong> {{ k.contenu.nonCompris }}</p>

      <ng-container *ngIf="k.contenu.avance as a">
        <h2>3. {{ 'Avance de démarrage' | t }}</h2>
        <p>{{ a.montantFcfa | fcfa }} ({{ a.pourcentage }} % {{ 'du contrat' | t }}) :
          {{ 'matériaux' | t }} {{ a.materiauxFcfa | fcfa }}, {{ 'main-d’œuvre' | t }} {{ a.mainOeuvreFcfa | fcfa }}.</p>
        <p>{{ a.versement }} {{ a.remboursement }}</p>
      </ng-container>

      <h2>{{ k.contenu.avance ? 4 : 3 }}. {{ 'Paiement et commission' | t }}</h2>
      <p>{{ k.contenu.garde }}</p>
      <p>{{ 'Commission de Gida Jari' | t }} : {{ k.contenu.commission.taux }} %. {{ k.contenu.commission.payeePar }}</p>

      <h2>{{ k.contenu.avance ? 5 : 4 }}. {{ 'Clauses' | t }}</h2>
      <div *ngFor="let cl of k.contenu.clauses">
        <h3>{{ cl.titre }}</h3>
        <p>{{ cl.texte }}</p>
      </div>

      <ng-container *ngIf="k.avenants?.length">
        <h2>{{ 'Avenants' | t }}</h2>
        <div *ngFor="let a of k.avenants">
          <h3>{{ 'Avenant n°' | t }} {{ a.numero }} — {{ a.type | libelle }} <span [class]="a.statut | badge">{{ a.statut | libelle }}</span></h3>
          <p>{{ a.motif }}</p>
          <p *ngIf="a.type === 'AJOUT_ETAPE'">{{ 'Nouvelle étape' | t }} : {{ a.libelle }} — {{ a.montantFcfa | fcfa }}</p>
          <p *ngIf="a.type === 'MODIF_ETAPE'">{{ 'Étape' | t }} {{ a.etapeNumero }} : {{ a.etapeLibelleAvant }} {{ a.montantAvantFcfa | fcfa }} → {{ a.libelle || a.etapeLibelleAvant }} {{ (a.montantFcfa ?? a.montantAvantFcfa) | fcfa }}</p>
          <p *ngIf="a.type === 'DELAI'">{{ 'Délai' | t }} : {{ a.delaiAvant }} → {{ a.nouveauDelai }}</p>
          <p class="aide-champ">{{ 'Proposé par' | t }} {{ a.proposePar?.nom }} {{ 'le' | t }} {{ a.createdAt | date: 'dd/MM/yyyy' }}<ng-container *ngIf="a.decideLe"> · {{ 'décidé le' | t }} {{ a.decideLe | date: 'dd/MM/yyyy' }}</ng-container></p>
        </div>
      </ng-container>

      <footer>
        <p>{{ 'Conditions générales applicables : version' | t }} {{ k.contrat.cgVersion }} (<a [routerLink]="['/compte/conditions']" [queryParams]="{ version: k.contrat.cgVersion }">{{ 'lire' | t }}</a>).</p>
        <p class="aide-champ">{{ 'Empreinte du document' | t }} : <code>{{ k.empreinte }}</code></p>
      </footer>

      <div class="actions actions--fin pas-imprime" *ngIf="k.contrat.jePeuxAccepter">
        <label class="case"><input type="checkbox" [(ngModel)]="lu" /> {{ 'J’ai lu le contrat et je l’accepte' | t }}</label>
        <button type="button" class="btn-success" [disabled]="!lu || envoi" (click)="accepter(k)">{{ 'Accepter le contrat' | t }}</button>
      </div>
    </article>

    <!-- Proces-verbal -->
    <article class="document" *ngIf="pv as p">
      <header>
        <h1>{{ p.titre }}</h1>
        <p>{{ 'N°' | t }} {{ p.numero }} · {{ p.createdAt | date: 'dd/MM/yyyy HH:mm' }}<ng-container *ngIf="p.contenu.contrat"> · {{ 'Contrat' | t }} {{ p.contenu.contrat }}</ng-container></p>
      </header>
      <p>{{ 'Chantier' | t }} : <strong>{{ p.contenu.chantier }}</strong> — {{ p.contenu.lieu }}</p>
      <p>{{ 'Client' | t }} : {{ p.contenu.client }} · {{ 'Prestataire' | t }} : {{ p.contenu.prestataire }}
        <ng-container *ngIf="p.contenu.ingenieurSuivi"> · {{ 'Ingénieur de suivi' | t }} : {{ p.contenu.ingenieurSuivi }}</ng-container></p>

      <ng-container *ngIf="p.type === 'CONSTAT_ETAPE'">
        <h2>{{ 'Étape' | t }} {{ p.contenu.etape.numero }} : {{ p.contenu.etape.libelle }} ({{ p.contenu.etape.montantFcfa | fcfa }})</h2>
        <p>{{ 'Preuve envoyée le' | t }} {{ p.contenu.etape.preuveEnvoyeeLe | date: 'dd/MM/yyyy HH:mm' }} ·
          {{ (p.contenu.etape.positionFournie ? 'Position fournie' : 'Position non fournie') | t }}</p>
        <div class="document__photos"><img *ngFor="let ph of p.contenu.etape.photos" [src]="ph | fichier" alt="" /></div>
      </ng-container>

      <ng-container *ngIf="p.type === 'RECEPTION'">
        <h2>{{ 'Étapes réalisées' | t }}</h2>
        <ul><li *ngFor="let e of p.contenu.etapes">{{ e.numero }}. {{ e.libelle }} — {{ e.montantFcfa | fcfa }} ({{ e.statut | libelle }})</li></ul>
      </ng-container>

      <h2>{{ 'Décision' | t }} : {{ p.contenu.decision }}</h2>
      <p *ngIf="p.motif"><strong>{{ 'Motif' | t }} :</strong> {{ p.motif }}</p>
      <ng-container *ngIf="p.reserves?.length">
        <h3>{{ 'Réserves' | t }}</h3>
        <ol><li *ngFor="let r of p.reserves">{{ r }}</li></ol>
        <p>{{ 'Délai pour les lever' | t }} : {{ p.delaiLeveeJours }} {{ 'jours' | t }}.
          <ng-container *ngIf="p.reservesLeveesLe"><strong>{{ 'Réserves levées le' | t }} {{ p.reservesLeveesLe | date: 'dd/MM/yyyy' }}.</strong></ng-container></p>
      </ng-container>
      <p *ngIf="p.contenu.garantie">{{ p.contenu.garantie }}</p>
      <p class="aide-champ">{{ 'Décidé par' | t }} : {{ p.contenu.decidePar }}</p>

      <div class="actions actions--fin pas-imprime" *ngIf="p.jePeuxLeverReserves">
        <button type="button" class="btn-success" (click)="lever(p)">{{ 'Les réserves sont levées' | t }}</button>
      </div>
    </article>
  `,
  styles: [`
    .document { background: #fff; border: 1px solid var(--gj-border); border-radius: 14px; padding: 28px; max-width: 900px; margin: 0 auto; line-height: 1.5; }
    .document h1 { font-size: 22px; margin: 0 0 4px; }
    .document h2 { font-size: 17px; margin: 22px 0 8px; }
    .document h3 { font-size: 15px; margin: 12px 0 4px; }
    .document__demo { background: #fff4e0; border: 1px solid #C8922A; padding: 8px 12px; border-radius: 8px; }
    .document__parties { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
    .document__table { width: 100%; border-collapse: collapse; font-size: 14px; }
    .document__table th, .document__table td { border: 1px solid #ddd; padding: 6px; text-align: left; }
    .document__table .nombre { text-align: right; white-space: nowrap; }
    .document__photos { display: flex; gap: 8px; flex-wrap: wrap; }
    .document__photos img { width: 160px; height: 120px; object-fit: cover; border-radius: 8px; }
    @media (max-width: 640px) { .document { padding: 14px; } .document__parties { grid-template-columns: 1fr; } }
    @media print { .pas-imprime { display: none !important; } .document { border: none; } }
  `]
})
export class DocumentComponent implements OnInit {
  c: any = null;
  pv: any = null;
  lu = false;
  envoi = false;

  constructor(private route: ActivatedRoute, private docs: DocumentsService, private toast: ToastService) {}

  ngOnInit(): void {
    const type = this.route.snapshot.paramMap.get('type');
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    if (type === 'contrat') {
      this.docs.contrat(id).subscribe(c => (this.c = c));
    } else {
      this.docs.procesVerbal(id).subscribe(p => (this.pv = p));
    }
  }

  accepter(k: any): void {
    this.envoi = true;
    this.docs.accepterContrat(k.contrat.id).subscribe({
      next: c => {
        this.envoi = false;
        this.c = c;
        this.toast.succes(c.contrat.statut === 'SIGNE' ? 'Contrat signé par les deux parties.' : 'Contrat accepté. En attente de l’autre partie.');
      },
      error: () => (this.envoi = false)
    });
  }

  lever(p: any): void {
    this.docs.leverReserves(p.id).subscribe(v => { this.pv = v; this.toast.succes('Réserves levées.'); });
  }

  imprimer(): void {
    window.print();
  }

  retour(): void {
    history.back();
  }
}
