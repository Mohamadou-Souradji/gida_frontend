import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import { NIVEAUX_KYC, PageAdmin, PROFILS, UtilisateurLigne } from '../../shared/models/admin.model';

/** Qui sont les utilisateurs et ce qu'ils font : recherche, filtres, activite de chacun. */
@Component({
  selector: 'gj-admin-utilisateurs',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Utilisateurs' | t }}</h2>
        <p>{{ 'Toutes les personnes inscrites, leur profil et leur activité. Cliquez sur un nom pour tout voir.' | t }}</p>
      </div>
    </div>

    <div class="onglets onglets--modernes" role="tablist">
      <button type="button" [class.actif]="!profil" (click)="filtrerProfil('')">{{ 'Tous' | t }}</button>
      <button type="button" *ngFor="let p of profils" [class.actif]="profil === p" (click)="filtrerProfil(p)">{{ p | libelle }}</button>
    </div>

    <form class="filtres-bar" (ngSubmit)="naviguer(0)">
      <div class="champ-groupe champ-grow">
        <label for="q-u">{{ 'Recherche' | t }}</label>
        <div class="champ-recherche">
          <gj-icone nom="search" [taille]="16"></gj-icone>
          <input id="q-u" name="q" [(ngModel)]="q" [placeholder]="'Nom, numéro, email, métier ou quartier' | t" />
        </div>
      </div>
      <div class="champ-groupe">
        <label for="niv-u">{{ 'Vérification' | t }}</label>
        <select id="niv-u" name="niveau" [(ngModel)]="niveau" (change)="naviguer(0)">
          <option value="">{{ 'Tous' | t }}</option>
          <option *ngFor="let n of niveaux" [value]="n">{{ n | libelle }}</option>
        </select>
      </div>
      <div class="champ-groupe">
        <label for="act-u">{{ 'Compte' | t }}</label>
        <select id="act-u" name="actif" [(ngModel)]="actif" (change)="naviguer(0)">
          <option value="">{{ 'Tous' | t }}</option>
          <option value="true">{{ 'Actifs' | t }}</option>
          <option value="false">{{ 'Suspendus' | t }}</option>
        </select>
      </div>
      <button type="submit"><gj-icone nom="filter" [taille]="16"></gj-icone>{{ 'Rechercher' | t }}</button>
    </form>

    <div class="etat-vide" *ngIf="resultat && !resultat.elements.length">
      <div class="etat-vide__icone"><gj-icone nom="users" [taille]="24"></gj-icone></div>
      <h3>{{ 'Aucun utilisateur ne correspond.' | t }}</h3>
    </div>

    <div class="tableau-carte" *ngIf="resultat?.elements?.length">
      <table class="tableau-moderne">
        <thead>
          <tr>
            <th>{{ 'Personne' | t }}</th><th>{{ 'Contact' | t }}</th><th>{{ 'Profil' | t }}</th>
            <th>{{ 'Vérification' | t }}</th><th>{{ 'Activité' | t }}</th><th class="nombre">{{ 'Solde' | t }}</th><th>{{ 'Inscrit le' | t }}</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let u of resultat!.elements" [class.inactif]="!u.actif">
            <td>
              <a class="lien-titre" [routerLink]="['/admin/utilisateurs', u.id]">{{ u.nom }}</a>
              <div class="sous-texte" *ngIf="u.metier || u.zone">{{ u.metier }}<span *ngIf="u.metier && u.zone"> · </span>{{ u.zone }}</div>
              <span class="badge badge-danger" *ngIf="!u.actif">{{ 'Suspendu' | t }}</span>
              <span class="badge badge-gold" *ngIf="u.adminRole">{{ u.adminRole | libelle }}</span>
              <span class="badge" *ngIf="u.compteTest">{{ 'Compte de test' | t }}</span>
            </td>
            <td>{{ u.phone }}<div class="sous-texte">{{ u.email || '-' }}</div></td>
            <td>{{ u.profileType | libelle }}</td>
            <td><span class="sous-texte">{{ u.kycLevel | libelle }}</span></td>
            <td class="sous-texte">
              <span *ngIf="u.projets">{{ u.projets }} {{ 'projet(s)' | t }}<br /></span>
              <span *ngIf="u.devis">{{ u.devis }} {{ 'devis' | t }}<br /></span>
              <span *ngIf="u.chantiers">{{ u.chantiers }} {{ 'chantier(s)' | t }}<br /></span>
              <span *ngIf="u.nombreAvis">{{ u.noteMoyenne }} / 5 · {{ u.nombreAvis }} {{ 'avis' | t }}</span>
              <span *ngIf="!u.projets && !u.devis && !u.chantiers && !u.nombreAvis">{{ 'Aucune activité' | t }}</span>
            </td>
            <td class="nombre">{{ u.soldeFcfa | fcfa }}</td>
            <td class="sous-texte">{{ u.inscritLe | date: 'dd/MM/yyyy' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <gj-pagination *ngIf="resultat" [page]="page" [taille]="taille" [total]="resultat.total" (changer)="naviguer($event)"></gj-pagination>
  `
})
export class UtilisateursAdminComponent implements OnInit {
  profils = PROFILS;
  niveaux = NIVEAUX_KYC;
  q = '';
  profil = '';
  niveau = '';
  actif = '';
  page = 0;
  taille = 20;
  resultat: PageAdmin<UtilisateurLigne> | null = null;

  constructor(private admin: AdminService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(p => {
      this.q = p.get('q') ?? '';
      this.profil = p.get('profil') ?? '';
      this.niveau = p.get('niveau') ?? '';
      this.actif = p.get('actif') ?? '';
      this.page = Number(p.get('page') ?? 0);
      this.admin.utilisateurs({ q: this.q, profil: this.profil, niveau: this.niveau, actif: this.actif, page: this.page, taille: this.taille })
        .subscribe(r => (this.resultat = r));
    });
  }

  filtrerProfil(p: string): void {
    this.profil = p;
    this.naviguer(0);
  }

  naviguer(page: number): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.q || null, profil: this.profil || null, niveau: this.niveau || null, actif: this.actif || null, page: page || null }
    });
  }
}
