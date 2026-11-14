import { Component, OnInit } from '@angular/core';
import { ParcoursService } from '../../core/services/parcours.service';

/** Liste de mes chantiers (client, prestataire, ingenieur de suivi). */
@Component({
  selector: 'gj-chantiers-liste',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Mes chantiers' | t }}</h2>
        <p>{{ 'Chaque étape est payée après validation, avec une preuve.' | t }}</p>
      </div>
    </div>

    <div class="squelette" *ngIf="!charge"></div>

    <div class="etat-vide" *ngIf="charge && !chantiers.length">
      <div class="etat-vide__icone"><gj-icone nom="briefcase" [taille]="24"></gj-icone></div>
      <h3>{{ 'Aucun chantier pour le moment' | t }}</h3>
      <p>{{ 'Un chantier se crée quand le prestataire confirme un devis accepté.' | t }}</p>
    </div>

    <div class="projets-grille" *ngIf="chantiers.length">
      <a class="projet-carte" *ngFor="let c of chantiers" [routerLink]="[c.id]">
        <div class="projet-carte__entete">
          <div>
            <h3 class="projet-carte__titre">{{ c.projetTitre }}</h3>
            <div class="projet-carte__meta">
              <span><gj-icone nom="map-pin" [taille]="14"></gj-icone>{{ c.lieu || '-' }}</span>
              <span><gj-icone nom="user" [taille]="14"></gj-icone>{{ c.monRole === 'CLIENT' ? (c.prestataire?.nom || '-') : (c.client?.nom || '-') }}</span>
            </div>
          </div>
          <span [class]="c.statut | badge">{{ c.statut | libelle }}</span>
        </div>
        <div class="progres"><div class="progres__barre" [style.width.%]="avancement(c)"></div></div>
        <div class="projet-carte__pied">
          <span>{{ c.montantTotalFcfa | fcfa }}</span>
          <span>{{ etapesValidees(c) }} / {{ c.etapes.length }} {{ 'étapes' | t }}</span>
        </div>
      </a>
    </div>
  `
})
export class ChantiersListeComponent implements OnInit {
  chantiers: any[] = [];
  charge = false;

  constructor(private parcours: ParcoursService) {}

  ngOnInit(): void {
    this.parcours.chantiers().subscribe(c => {
      this.chantiers = c as any[];
      this.charge = true;
    });
  }

  etapesValidees(c: any): number {
    return c.etapes.filter((e: any) => e.statut === 'VALIDEE' || e.statut === 'VERSEE').length;
  }

  avancement(c: any): number {
    return c.etapes.length ? (100 * this.etapesValidees(c)) / c.etapes.length : 0;
  }
}
