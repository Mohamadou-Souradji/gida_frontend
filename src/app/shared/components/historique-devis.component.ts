import { Component, OnInit } from '@angular/core';
import { ParcoursService } from '../../core/services/parcours.service';
import { AuthService } from '../../core/services/auth.service';

/**
 * Demande 4 du 31/12 : historique des demandes de devis et des devis, cote client et cote
 * prestataire. Un fil par projet et par personne : la demande, chaque version, chaque evenement.
 */
@Component({
  selector: 'gj-historique-devis',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Historique des devis' | t }}</h2>
        <p>{{ (client ? 'Vos demandes de devis et tous les devis reçus, avec chaque étape.' : 'Les demandes reçues et tous vos devis, avec chaque étape.') | t }}</p>
      </div>
    </div>

    <form class="filtres-bar filtres-bar--ligne" (ngSubmit)="0">
      <input name="q" [(ngModel)]="q" [placeholder]="'Projet ou personne' | t" />
      <select name="statut" [(ngModel)]="statut">
        <option value="">{{ 'Tous les statuts' | t }}</option>
        <option *ngFor="let s of statuts" [value]="s">{{ s | libelle }}</option>
      </select>
    </form>

    <div class="etat-vide" *ngIf="charge && !filtres().length"><p>{{ 'Aucun devis pour le moment.' | t }}</p></div>

    <section class="carte-section" *ngFor="let f of filtres()">
      <div class="carte-section__entete">
        <div>
          <h3>{{ f.projetTitre }}</h3>
          <div class="aide-champ">{{ (client ? 'Prestataire' : 'Client') | t }} : <strong>{{ f.autre?.nom }}</strong>
            <ng-container *ngIf="f.autre?.profileType"> · {{ f.autre.profileType | libelle }}</ng-container></div>
        </div>
        <span [class]="f.dernierStatut | badge">{{ (f.dernierStatut === 'DEMANDE' ? 'Demande envoyée' : f.dernierStatut) | libelle }}</span>
      </div>

      <div class="tableau-carte" *ngIf="f.versions.length">
        <table class="tableau-moderne">
          <thead><tr><th>{{ 'Version' | t }}</th><th>{{ 'Date' | t }}</th><th class="nombre">{{ 'Montant' | t }}</th><th>{{ 'Délai' | t }}</th><th>{{ 'Statut' | t }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let v of f.versions">
              <td>v{{ v.version }}<div class="sous-texte" *ngIf="v.motifModification">{{ v.motifModification }}</div></td>
              <td>{{ v.date | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td class="nombre">{{ v.montantTotalFcfa | fcfa }}</td>
              <td>{{ v.delai }}</td>
              <td><span [class]="v.statut | badge">{{ v.statut | libelle }}</span></td>
              <td>
                <span class="pieces-jointes">
                  <a *ngFor="let p of v.piecesJointes; let i = index" class="chip" [href]="p | fichier" target="_blank" rel="noopener">
                    <gj-icone nom="file" [taille]="13"></gj-icone>{{ i + 1 }}</a>
                </span>
                <a *ngIf="v.chantierId" class="bouton-action bouton-action--lien" [routerLink]="[base + '/chantiers', v.chantierId]">{{ 'Chantier' | t }}</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <details [open]="f.evenements.length <= 4">
        <summary>{{ 'Ce qui s’est passé' | t }} ({{ f.evenements.length }})</summary>
        <ol class="chronologie">
          <li *ngFor="let e of f.evenements" [class.chronologie--cle]="e.type === 'ACCEPTE' || e.type === 'CONFIRME'">
            <strong>{{ e.libelle | t }}</strong><ng-container *ngIf="e.version"> · v{{ e.version }}</ng-container>
            <div><small>{{ e.date | date: 'dd/MM/yyyy HH:mm' }} · {{ e.auteur }}</small></div>
            <div class="aide-champ" *ngIf="e.detail">{{ e.detail }}</div>
          </li>
        </ol>
      </details>

      <div class="actions">
        <a *ngIf="client" class="bouton-action btn btn-secondaire" [routerLink]="['/client/projets', f.projetId]">{{ 'Voir le projet' | t }}</a>
        <a *ngIf="!client && f.dernierStatut !== 'CONFIRME'" class="bouton-action btn btn-secondaire" [routerLink]="[base + '/devis/nouveau', f.projetId]">
          {{ (f.versions.length ? 'Envoyer un nouveau devis' : 'Répondre par un devis') | t }}</a>
      </div>
    </section>
  `
})
export class HistoriqueDevisComponent implements OnInit {
  fils: any[] = [];
  charge = false;
  client = false;
  base = '';
  q = '';
  statut = '';
  statuts = ['DEMANDE', 'ENVOYE', 'VU', 'ACCEPTE_EN_ATTENTE', 'CONFIRME', 'NON_RETENU', 'RETIRE', 'EXPIRE'];

  constructor(private parcours: ParcoursService, private auth: AuthService) {}

  ngOnInit(): void {
    this.client = this.auth.getProfileType() === 'CLIENT_PARTICULIER';
    this.base = this.auth.accueil();
    this.parcours.devisHistorique().subscribe(f => {
      this.fils = f;
      this.charge = true;
    });
  }

  filtres(): any[] {
    const q = this.q.trim().toLowerCase();
    return this.fils.filter(f => (!this.statut || f.dernierStatut === this.statut)
      && (!q || (f.projetTitre || '').toLowerCase().includes(q) || (f.autre?.nom || '').toLowerCase().includes(q)));
  }
}
