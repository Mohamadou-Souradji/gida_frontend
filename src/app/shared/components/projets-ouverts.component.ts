import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { Projet } from '../models/projet.model';
import { ReferenceService } from '../../core/services/reference.service';

/** Vitrine des projets publies sans prestataire (artisans, entreprises, experts). */
@Component({
  selector: 'gj-projets-ouverts',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Projets près de chez moi' | t }}</h2>
        <p>{{ 'Projets publiés qui attendent encore un devis.' | t }}</p>
      </div>
    </div>

    <div class="squelette" *ngIf="!charge"></div>

    <div class="etat-vide" *ngIf="charge && !projets.length">
      <div class="etat-vide__icone"><gj-icone nom="layers" [taille]="24"></gj-icone></div>
      <h3>{{ 'Aucun élément' | t }}</h3>
      <p>{{ 'Les nouveaux projets publiés apparaîtront ici.' | t }}</p>
    </div>

    <div class="projets-grille" *ngIf="projets.length">
      <article class="projet-carte" *ngFor="let p of projets">
        <div class="projet-carte__entete">
          <div>
            <h3 class="projet-carte__titre">{{ p.titre }}</h3>
            <div class="projet-carte__meta">
              <span><gj-icone nom="layers" [taille]="14"></gj-icone>{{ types[p.typeProjet || ''] || p.typeProjet }}</span>
              <span><gj-icone nom="map-pin" [taille]="14"></gj-icone>{{ p.localisation }}</span>
              <span *ngIf="p.delaiSouhaite"><gj-icone nom="calendar" [taille]="14"></gj-icone>{{ p.delaiSouhaite }}</span>
            </div>
          </div>
        </div>
        <img *ngIf="p.photos?.length" class="projet-carte__photo" [src]="p.photos![0] | fichier" alt="" />
        <p class="projet-carte__texte">{{ p.description }}</p>
        <div class="projet-carte__pied">
          <span *ngIf="p.budgetEstimeFcfa"><gj-icone nom="wallet" [taille]="14"></gj-icone><strong class="montant">{{ p.budgetEstimeFcfa | fcfa }}</strong></span>
          <span><gj-icone nom="user" [taille]="14"></gj-icone>{{ p.clientResume || ('Client' | t) }}</span>
        </div>
        <a class="btn btn-secondaire btn-pleine" [routerLink]="['/compte/messagerie']" [queryParams]="{ a: p.client?.id, projet: p.id }">
          <gj-icone nom="message" [taille]="16"></gj-icone>{{ 'Contacter le client' | t }}
        </a>
        <a *ngIf="peutDevis()" class="btn btn-pleine" [routerLink]="lienDevis(p.id)">{{ 'Répondre par un devis' | t }}</a>
      </article>
    </div>
  `,
  styles: [`.projet-carte__photo { width: 100%; height: 140px; object-fit: cover; border-radius: 10px; }`]
})
export class ProjetsOuvertsComponent implements OnInit {
  projets: Projet[] = [];
  charge = false;
  types: Record<string, string> = {};

  constructor(private api: ApiService, private auth: AuthService, private ref: ReferenceService) {}

  /** Artisan et entreprise BTP peuvent repondre par un devis. */
  peutDevis(): boolean {
    const profil = this.auth.getProfileType();
    return profil === 'ARTISAN' || profil === 'ENTREPRISE_BTP';
  }

  lienDevis(projetId: string): string {
    const base = this.auth.getProfileType() === 'ENTREPRISE_BTP' ? '/entreprise-btp' : '/artisan';
    return `${base}/devis/nouveau/${projetId}`;
  }

  ngOnInit(): void {
    this.ref.listes().subscribe(l => l.typesProjet.forEach(t => (this.types[t.code] = this.ref.libelle(t))));
    this.api.projetsOuverts().subscribe(res => {
      this.projets = res;
      this.charge = true;
    });
  }
}
