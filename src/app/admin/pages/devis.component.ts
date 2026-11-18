import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { DevisResume, PageAdmin, PropositionResume, STATUTS_DEVIS } from '../../shared/models/admin.model';

/** Tous les devis (artisans, entreprises) et propositions d'etudes (ingenieurs) de la plateforme. */
@Component({
  selector: 'gj-admin-devis',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Devis et propositions' | t }}</h2>
        <p>{{ 'Toutes les réponses chiffrées envoyées aux clients, avec leur statut.' | t }}</p>
      </div>
    </div>
    <div class="onglets onglets--modernes" role="tablist">
      <button type="button" [class.actif]="onglet === 'devis'" (click)="changerOnglet('devis')">{{ 'Devis' | t }}</button>
      <button type="button" [class.actif]="onglet === 'propositions'" (click)="changerOnglet('propositions')">{{ 'Propositions d\\'études' | t }}</button>
    </div>
    <form class="filtres-bar" (ngSubmit)="naviguer(0)">
      <div class="champ-groupe champ-grow">
        <label for="q-d">{{ 'Recherche' | t }}</label>
        <div class="champ-recherche"><gj-icone nom="search" [taille]="16"></gj-icone>
          <input id="q-d" name="q" [(ngModel)]="q" [placeholder]="'Projet, client ou prestataire' | t" /></div>
      </div>
      <div class="champ-groupe" *ngIf="onglet === 'devis'">
        <label for="s-d">{{ 'Statut' | t }}</label>
        <select id="s-d" name="statut" [(ngModel)]="statut" (change)="naviguer(0)">
          <option value="">{{ 'Tous' | t }}</option>
          <option *ngFor="let s of statuts" [value]="s">{{ s | libelle }}</option>
        </select>
      </div>
      <button type="submit"><gj-icone nom="filter" [taille]="16"></gj-icone>{{ 'Rechercher' | t }}</button>
    </form>

    <ng-container *ngIf="onglet === 'devis' && devis">
      <div class="etat-vide" *ngIf="!devis.elements.length"><h3>{{ 'Aucun devis.' | t }}</h3></div>
      <div class="tableau-carte" *ngIf="devis.elements.length">
        <table class="tableau-moderne">
          <thead><tr><th>{{ 'Projet' | t }}</th><th>{{ 'Prestataire' | t }}</th><th>{{ 'Client' | t }}</th>
            <th class="nombre">{{ 'Montant' | t }}</th><th>{{ 'Délai' | t }}</th><th>{{ 'Statut' | t }}</th><th>{{ 'Envoyé le' | t }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let d of devis.elements">
              <td><a class="lien-titre" [routerLink]="['/admin/projets', d.projetId]">{{ d.projetTitre }}</a>
                <div class="sous-texte">{{ d.etapes }} {{ 'étape(s)' | t }} · v{{ d.version }}</div></td>
              <td><a [routerLink]="['/admin/utilisateurs', d.prestataire.id]">{{ d.prestataire.nom }}</a><div class="sous-texte">{{ d.prestataire.phone }}</div></td>
              <td><a [routerLink]="['/admin/utilisateurs', d.client.id]">{{ d.client.nom }}</a></td>
              <td class="nombre">{{ d.montantTotalFcfa | fcfa }}</td>
              <td>{{ d.delai }}</td>
              <td><span [class]="d.statut | badge">{{ d.statut | libelle }}</span></td>
              <td class="sous-texte">{{ d.createdAt | date: 'dd/MM/yyyy' }}</td>
              <td><button *ngIf="admin.peut('CONTENU_MODERER') && actif(d.statut)" type="button" class="bouton-action bouton-action--discret" (click)="cible = d">{{ 'Retirer' | t }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <gj-pagination [page]="page" [taille]="taille" [total]="devis.total" (changer)="naviguer($event)"></gj-pagination>
    </ng-container>

    <ng-container *ngIf="onglet === 'propositions' && propositions">
      <div class="etat-vide" *ngIf="!propositions.elements.length"><h3>{{ 'Aucune proposition.' | t }}</h3></div>
      <div class="tableau-carte" *ngIf="propositions.elements.length">
        <table class="tableau-moderne">
          <thead><tr><th>{{ 'Proposition' | t }}</th><th>{{ 'Ingénieur' | t }}</th><th>{{ 'Client' | t }}</th>
            <th class="nombre">{{ 'Montant' | t }}</th><th>{{ 'Statut' | t }}</th><th>{{ 'Créée le' | t }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let p of propositions.elements">
              <td>{{ p.titre }}<div class="sous-texte">{{ p.projetTitre }}</div></td>
              <td><a [routerLink]="['/admin/utilisateurs', p.expert.id]">{{ p.expert.nom }}</a></td>
              <td><a [routerLink]="['/admin/utilisateurs', p.client.id]">{{ p.client.nom }}</a></td>
              <td class="nombre">{{ p.montantTotalFcfa | fcfa }}</td>
              <td><span [class]="p.statut | badge">{{ p.statut | libelle }}</span></td>
              <td class="sous-texte">{{ p.createdAt | date: 'dd/MM/yyyy' }}</td>
              <td><button *ngIf="admin.peut('CONTENU_MODERER') && (p.statut === 'ENVOYEE' || p.statut === 'BROUILLON')" type="button"
                class="bouton-action bouton-action--discret" (click)="cible = p">{{ 'Retirer' | t }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <gj-pagination [page]="page" [taille]="taille" [total]="propositions.total" (changer)="naviguer($event)"></gj-pagination>
    </ng-container>

    <gj-dialogue *ngIf="cible" [titre]="(onglet === 'devis' ? 'Retirer ce devis' : 'Retirer cette proposition') | t" [danger]="true"
      [bouton]="'Retirer' | t" [occupe]="occupe" [explication]="'Le prestataire et le client sont prévenus avec votre motif.' | t"
      (annuler)="cible = null" (valider)="retirer($event)"></gj-dialogue>
  `
})
export class DevisAdminComponent implements OnInit {
  statuts = STATUTS_DEVIS;
  onglet: 'devis' | 'propositions' = 'devis';
  q = '';
  statut = '';
  page = 0;
  taille = 20;
  devis: PageAdmin<DevisResume> | null = null;
  propositions: PageAdmin<PropositionResume> | null = null;
  cible: any = null;
  occupe = false;

  constructor(public admin: AdminService, private route: ActivatedRoute, private router: Router, private toast: ToastService) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(p => {
      this.onglet = p.get('onglet') === 'propositions' ? 'propositions' : 'devis';
      this.q = p.get('q') ?? '';
      this.statut = p.get('statut') ?? '';
      this.page = Number(p.get('page') ?? 0);
      this.charger();
    });
  }

  charger(): void {
    if (this.onglet === 'devis') {
      this.admin.devis({ q: this.q, statut: this.statut, page: this.page, taille: this.taille }).subscribe(r => (this.devis = r));
    } else {
      this.admin.propositions({ q: this.q, page: this.page, taille: this.taille }).subscribe(r => (this.propositions = r));
    }
  }

  actif(s: string): boolean {
    return ['ENVOYE', 'VU', 'ACCEPTE_EN_ATTENTE'].includes(s);
  }

  changerOnglet(o: 'devis' | 'propositions'): void {
    this.onglet = o;
    this.statut = '';
    this.naviguer(0);
  }

  naviguer(page: number): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {
      onglet: this.onglet === 'propositions' ? 'propositions' : null, q: this.q || null, statut: this.statut || null, page: page || null } });
  }

  retirer(motif: string): void {
    this.occupe = true;
    const obs = this.onglet === 'devis' ? this.admin.retirerDevis(this.cible.id, motif) : this.admin.retirerProposition(this.cible.id, motif);
    obs.subscribe({
      next: () => { this.occupe = false; this.cible = null; this.toast.succes('Retiré'); this.charger(); },
      error: () => (this.occupe = false)
    });
  }
}
