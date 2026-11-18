import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { ChantierResume, PageAdmin } from '../../shared/models/admin.model';

/** Tous les chantiers : parties, argent deposé et versé, statut ; annulation avant tout depot. */
@Component({
  selector: 'gj-admin-chantiers',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Chantiers' | t }}</h2>
        <p>{{ 'Chaque chantier né d\\'un devis confirmé, avec l\\'argent déposé et versé.' | t }}</p>
      </div>
    </div>
    <form class="filtres-bar" (ngSubmit)="naviguer(0)">
      <div class="champ-groupe champ-grow">
        <label for="q-c">{{ 'Recherche' | t }}</label>
        <div class="champ-recherche"><gj-icone nom="search" [taille]="16"></gj-icone>
          <input id="q-c" name="q" [(ngModel)]="q" [placeholder]="'Projet, client ou prestataire' | t" /></div>
      </div>
      <button type="submit"><gj-icone nom="filter" [taille]="16"></gj-icone>{{ 'Rechercher' | t }}</button>
    </form>
    <div class="etat-vide" *ngIf="r && !r.elements.length"><h3>{{ 'Aucun chantier.' | t }}</h3></div>
    <div class="tableau-carte" *ngIf="r?.elements?.length">
      <table class="tableau-moderne">
        <thead><tr><th>{{ 'Chantier' | t }}</th><th>{{ 'Client' | t }}</th><th>{{ 'Prestataire' | t }}</th>
          <th class="nombre">{{ 'Total' | t }}</th><th class="nombre">{{ 'Déposé' | t }}</th><th class="nombre">{{ 'Versé' | t }}</th>
          <th>{{ 'Statut' | t }}</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let c of r!.elements">
            <td><a class="lien-titre" [routerLink]="['/admin/projets', c.projetId]">{{ c.projetTitre }}</a>
              <div class="sous-texte">{{ c.createdAt | date: 'dd/MM/yyyy' }}</div></td>
            <td><a [routerLink]="['/admin/utilisateurs', c.client.id]">{{ c.client.nom }}</a><div class="sous-texte">{{ c.client.phone }}</div></td>
            <td><a [routerLink]="['/admin/utilisateurs', c.prestataire.id]">{{ c.prestataire.nom }}</a><div class="sous-texte">{{ c.prestataire.phone }}</div></td>
            <td class="nombre">{{ c.montantTotalFcfa | fcfa }}</td>
            <td class="nombre">{{ c.montantDeposeFcfa | fcfa }}</td>
            <td class="nombre">{{ c.montantVerseFcfa | fcfa }}</td>
            <td><span [class]="c.statut | badge">{{ c.statut | libelle }}</span></td>
            <td><button *ngIf="admin.peut('CHANTIERS_ANNULER') && c.statut === 'EN_ATTENTE_DU_DEPOT'" type="button"
              class="bouton-action bouton-action--discret" (click)="cible = c">{{ 'Annuler' | t }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <gj-pagination *ngIf="r" [page]="page" [taille]="taille" [total]="r.total" (changer)="naviguer($event)"></gj-pagination>
    <p class="aide">{{ 'Un chantier ne s\\'annule ici qu\\'avant tout dépôt. Après un dépôt, l\\'argent se règle par une réclamation.' | t }}</p>

    <gj-dialogue *ngIf="cible" [titre]="'Annuler ce chantier' | t" [danger]="true" [bouton]="'Annuler le chantier' | t" [occupe]="occupe"
      [explication]="'Le client et le prestataire sont prévenus. Le projet redevient visible pour d\\'autres devis.' | t"
      (annuler)="cible = null" (valider)="annuler($event)"></gj-dialogue>
  `
})
export class ChantiersAdminComponent implements OnInit {
  q = '';
  page = 0;
  taille = 20;
  r: PageAdmin<ChantierResume> | null = null;
  cible: ChantierResume | null = null;
  occupe = false;

  constructor(public admin: AdminService, private route: ActivatedRoute, private router: Router, private toast: ToastService) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(p => {
      this.q = p.get('q') ?? '';
      this.page = Number(p.get('page') ?? 0);
      this.charger();
    });
  }

  charger(): void {
    this.admin.chantiers({ q: this.q, page: this.page, taille: this.taille }).subscribe(r => (this.r = r));
  }

  naviguer(page: number): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { q: this.q || null, page: page || null } });
  }

  annuler(motif: string): void {
    this.occupe = true;
    this.admin.annulerChantier(this.cible!.id, motif).subscribe({
      next: () => { this.occupe = false; this.cible = null; this.toast.succes('Chantier annulé'); this.charger(); },
      error: () => (this.occupe = false)
    });
  }
}
