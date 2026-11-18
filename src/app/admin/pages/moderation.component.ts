import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { AppelOffreLigne, AvisLigne, PageAdmin, ProduitLigne } from '../../shared/models/admin.model';

/** Avis : masquer un faux avis ou un avis injurieux (la note est recalculee). */
@Component({
  selector: 'gj-admin-avis',
  template: `
    <div class="page-entete"><div><h2>{{ 'Avis' | t }}</h2><p>{{ 'Les avis laissés après les chantiers.' | t }}</p></div></div>
    <div class="onglets onglets--modernes">
      <button type="button" [class.actif]="!filtre" (click)="filtrer('')">{{ 'Tous' | t }}</button>
      <button type="button" [class.actif]="filtre === 'false'" (click)="filtrer('false')">{{ 'Visibles' | t }}</button>
      <button type="button" [class.actif]="filtre === 'true'" (click)="filtrer('true')">{{ 'Masqués' | t }}</button>
    </div>
    <div class="etat-vide" *ngIf="r && !r.elements.length"><h3>{{ 'Aucun avis.' | t }}</h3></div>
    <div class="tableau-carte" *ngIf="r?.elements?.length">
      <table class="tableau-moderne">
        <thead><tr><th>{{ 'Note' | t }}</th><th>{{ 'De' | t }}</th><th>{{ 'Pour' | t }}</th><th>{{ 'Commentaire' | t }}</th><th>{{ 'Date' | t }}</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let a of r!.elements" [class.inactif]="a.masque">
            <td><strong>{{ a.note }}</strong> / 5</td>
            <td><a [routerLink]="['/admin/utilisateurs', a.auteur.id]">{{ a.auteur.nom }}</a></td>
            <td><a [routerLink]="['/admin/utilisateurs', a.destinataire.id]">{{ a.destinataire.nom }}</a><div class="sous-texte">{{ a.projetTitre }}</div></td>
            <td>{{ a.commentaire || '-' }}<div class="sous-texte" *ngIf="a.masque">{{ 'Masqué' | t }} : {{ a.motifMasquage }}</div></td>
            <td class="sous-texte">{{ a.createdAt | date: 'dd/MM/yyyy' }}</td>
            <td><button *ngIf="admin.peut('CONTENU_MODERER')" type="button" class="bouton-action bouton-action--discret" (click)="basculer(a)">
              {{ (a.masque ? 'Réafficher' : 'Masquer') | t }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <gj-pagination *ngIf="r" [page]="page" [taille]="20" [total]="r.total" (changer)="page = $event; charger()"></gj-pagination>
    <gj-dialogue *ngIf="cible" [titre]="'Masquer cet avis' | t" [danger]="true" [bouton]="'Masquer' | t"
      [explication]="'L\\'avis n\\'apparaît plus et ne compte plus dans la note.' | t" (annuler)="cible = null" (valider)="masquer($event)"></gj-dialogue>
  `
})
export class AvisAdminComponent implements OnInit {
  r: PageAdmin<AvisLigne> | null = null;
  filtre = '';
  page = 0;
  cible: AvisLigne | null = null;

  constructor(public admin: AdminService, private toast: ToastService) {}

  ngOnInit(): void { this.charger(); }

  charger(): void {
    this.admin.avis({ masques: this.filtre, page: this.page, taille: 20 }).subscribe(r => (this.r = r));
  }

  filtrer(f: string): void { this.filtre = f; this.page = 0; this.charger(); }

  basculer(a: AvisLigne): void {
    if (a.masque) {
      this.admin.visibiliteAvis(a.id, true).subscribe(() => { this.toast.succes('Avis réaffiché'); this.charger(); });
    } else {
      this.cible = a;
    }
  }

  masquer(motif: string): void {
    this.admin.visibiliteAvis(this.cible!.id, false, motif).subscribe(() => { this.cible = null; this.toast.succes('Avis masqué'); this.charger(); });
  }
}

/** Produits des fournisseurs : tout le catalogue, masquer un produit trompeur. */
@Component({
  selector: 'gj-admin-produits',
  template: `
    <div class="page-entete"><div><h2>{{ 'Matériaux' | t }}</h2><p>{{ 'Tous les produits des fournisseurs.' | t }}</p></div></div>
    <form class="filtres-bar" (ngSubmit)="page = 0; charger()">
      <div class="champ-groupe champ-grow"><label for="q-p">{{ 'Recherche' | t }}</label>
        <div class="champ-recherche"><gj-icone nom="search" [taille]="16"></gj-icone>
          <input id="q-p" name="q" [(ngModel)]="q" [placeholder]="'Produit, catégorie ou fournisseur' | t" /></div></div>
      <div class="champ-groupe"><label for="v-p">{{ 'Visibilité' | t }}</label>
        <select id="v-p" name="v" [(ngModel)]="visible" (change)="page = 0; charger()">
          <option value="">{{ 'Tous' | t }}</option><option value="true">{{ 'Visibles' | t }}</option><option value="false">{{ 'Masqués' | t }}</option>
        </select></div>
      <button type="submit"><gj-icone nom="filter" [taille]="16"></gj-icone>{{ 'Rechercher' | t }}</button>
    </form>
    <div class="etat-vide" *ngIf="r && !r.elements.length"><h3>{{ 'Aucun produit.' | t }}</h3></div>
    <div class="tableau-carte" *ngIf="r?.elements?.length">
      <table class="tableau-moderne">
        <thead><tr><th>{{ 'Produit' | t }}</th><th>{{ 'Fournisseur' | t }}</th><th class="nombre">{{ 'Prix' | t }}</th><th>{{ 'Stock' | t }}</th><th>{{ 'Visible' | t }}</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let p of r!.elements" [class.inactif]="!p.visible">
            <td>{{ p.nom }}<div class="sous-texte">{{ p.categorie }}</div></td>
            <td><a [routerLink]="['/admin/utilisateurs', p.fournisseur.id]">{{ p.fournisseur.nom }}</a><div class="sous-texte">{{ p.fournisseur.phone }}</div></td>
            <td class="nombre">{{ p.prixUnitaireFcfa | fcfa }} <span class="sous-texte">/ {{ p.unite || '-' }}</span></td>
            <td>{{ p.stock ?? '-' }}</td>
            <td><span [class]="p.visible ? 'badge badge-success' : 'badge'">{{ (p.visible ? 'Oui' : 'Non') | t }}</span></td>
            <td><button *ngIf="admin.peut('CONTENU_MODERER')" type="button" class="bouton-action bouton-action--discret" (click)="basculer(p)">
              {{ (p.visible ? 'Masquer' : 'Réafficher') | t }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <gj-pagination *ngIf="r" [page]="page" [taille]="20" [total]="r.total" (changer)="page = $event; charger()"></gj-pagination>
    <gj-dialogue *ngIf="cible" [titre]="'Masquer ce produit' | t" [danger]="true" [bouton]="'Masquer' | t"
      [explication]="'Les acheteurs ne le voient plus. Le fournisseur est prévenu.' | t" (annuler)="cible = null" (valider)="masquer($event)"></gj-dialogue>
  `
})
export class ProduitsAdminComponent implements OnInit {
  r: PageAdmin<ProduitLigne> | null = null;
  q = '';
  visible = '';
  page = 0;
  cible: ProduitLigne | null = null;

  constructor(public admin: AdminService, private toast: ToastService) {}

  ngOnInit(): void { this.charger(); }

  charger(): void {
    this.admin.produits({ q: this.q, visible: this.visible, page: this.page, taille: 20 }).subscribe(r => (this.r = r));
  }

  basculer(p: ProduitLigne): void {
    if (!p.visible) {
      this.admin.visibiliteProduit(p.id, true).subscribe(() => { this.toast.succes('Produit réaffiché'); this.charger(); });
    } else {
      this.cible = p;
    }
  }

  masquer(motif: string): void {
    this.admin.visibiliteProduit(this.cible!.id, false, motif).subscribe(() => { this.cible = null; this.toast.succes('Produit masqué'); this.charger(); });
  }
}

/** Appels d'offres des ONG et institutions : tous, et cloture par l'equipe. */
@Component({
  selector: 'gj-admin-appels-offres',
  template: `
    <div class="page-entete"><div><h2>{{ 'Appels d\\'offres' | t }}</h2><p>{{ 'Les appels d\\'offres publiés par les ONG et institutions.' | t }}</p></div></div>
    <div class="etat-vide" *ngIf="r && !r.elements.length"><h3>{{ 'Aucun appel d\\'offres.' | t }}</h3></div>
    <div class="tableau-carte" *ngIf="r?.elements?.length">
      <table class="tableau-moderne">
        <thead><tr><th>{{ 'Titre' | t }}</th><th>{{ 'Institution' | t }}</th><th>{{ 'Offres' | t }}</th><th>{{ 'Date limite' | t }}</th><th>{{ 'Statut' | t }}</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let a of r!.elements">
            <td class="lien-titre">{{ a.titre }}</td>
            <td><a [routerLink]="['/admin/utilisateurs', a.institution.id]">{{ a.institution.nom }}</a></td>
            <td>{{ a.candidatures }}</td>
            <td class="sous-texte">{{ a.dateLimite | date: 'dd/MM/yyyy' }}</td>
            <td><span [class]="a.statut | badge">{{ a.statut | libelle }}</span></td>
            <td><button *ngIf="admin.peut('CONTENU_MODERER') && a.statut !== 'CLOTURE' && a.statut !== 'ATTRIBUE'" type="button"
              class="bouton-action bouton-action--discret" (click)="cible = a">{{ 'Clore' | t }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <gj-pagination *ngIf="r" [page]="page" [taille]="20" [total]="r.total" (changer)="page = $event; charger()"></gj-pagination>
    <gj-dialogue *ngIf="cible" [titre]="'Clore cet appel d\\'offres' | t" [danger]="true" [bouton]="'Clore' | t"
      [explication]="'L\\'institution est prévenue avec votre motif.' | t" (annuler)="cible = null" (valider)="clore($event)"></gj-dialogue>
  `
})
export class AppelsOffresAdminComponent implements OnInit {
  r: PageAdmin<AppelOffreLigne> | null = null;
  page = 0;
  cible: AppelOffreLigne | null = null;

  constructor(public admin: AdminService, private toast: ToastService) {}

  ngOnInit(): void { this.charger(); }

  charger(): void {
    this.admin.appelsOffres({ page: this.page, taille: 20 }).subscribe(r => (this.r = r));
  }

  clore(motif: string): void {
    this.admin.cloturerAppelOffre(this.cible!.id, motif).subscribe(() => { this.cible = null; this.toast.succes('Appel d\'offres clos'); this.charger(); });
  }
}
