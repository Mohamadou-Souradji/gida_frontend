import { ReferenceService } from '../../../core/services/reference.service';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { SupplierService } from '../supplier.service';
import { Produit } from '../../../shared/models/projet.model';
import { ApiService } from '../../../core/services/api.service';
import { compresserPhoto } from '../../../shared/util/image';
import { firstValueFrom } from 'rxjs';

/** CRUD du catalogue de produits : articles, prix, stocks (roadmap 50% Fournisseur de materiaux). */
@Component({
  selector: 'gj-catalogue',
  template: `
    <gj-accueil></gj-accueil>
    <div class="page-entete">
      <div>
        <h2>{{ 'Mon catalogue' | t }}</h2>
        <p>{{ 'Gérez vos produits, vos prix et vos stocks.' | t }}</p>
      </div>
    </div>

    <form [formGroup]="form" (ngSubmit)="enregistrer()" class="form-page">
      <section class="carte-section">
        <div class="carte-section__entete">
          <h3><gj-icone nom="plus"></gj-icone>{{ enEdition ? ('Modifier' | t) : ('Ajouter' | t) }}</h3>
          <span *ngIf="enEdition" class="badge badge-info">{{ 'Édition' | t }}</span>
        </div>
        <div class="grille-form">
          <div class="champ-groupe champ-large">
            <label>{{ 'Nom' | t }}</label>
            <input formControlName="nom" placeholder="Ciment CPJ 45" />
          </div>
          <div class="champ-groupe">
            <label>{{ 'Catégorie' | t }}</label>
            <!-- A14 : categories de la liste du serveur (le serveur uniformise aussi l'ecriture) -->
            <input formControlName="categorie" list="categories-gj" placeholder="Ciment, Fer, Bois…" />
            <datalist id="categories-gj"><option *ngFor="let c of categories" [value]="c"></option></datalist>
          </div>
          <div class="champ-groupe">
            <label>{{ 'Unité' | t }}</label>
            <input formControlName="unite" placeholder="sac, m3, barre…" />
          </div>
          <div class="champ-groupe">
            <label>{{ 'Prix (FCFA)' | t }}</label>
            <input type="number" formControlName="prixUnitaireFcfa" />
          </div>
          <div class="champ-groupe">
            <label>{{ 'Stock' | t }}</label>
            <input type="number" formControlName="stockDisponible" />
          </div>
        </div>
        <!-- Demande 6 du 31/12 : photos du produit (4 au plus, compressees) -->
        <div class="champ-groupe champ-large">
          <label>{{ 'Photos du produit (4 au plus)' | t }}</label>
          <div class="vignettes" *ngIf="photos.length">
            <span class="vignette-photo" *ngFor="let ph of photos; let i = index">
              <img [src]="ph | fichier" [alt]="form.value.nom || ('Photo' | t)" />
              <button type="button" class="vignette-photo__retirer" (click)="retirerPhoto(i)" [attr.aria-label]="'Retirer la photo' | t">×</button>
            </span>
          </div>
          <input type="file" #fichierPhoto accept="image/*" multiple [disabled]="photos.length >= 4 || televersement" (change)="ajouterPhotos(fichierPhoto)" />
          <p class="aide-champ">{{ televersement ? ('Envoi de la photo…' | t) : ('La première photo sert de vignette dans la liste des matériaux.' | t) }}</p>
        </div>
        <div class="actions-droite actions-droite--double">
          <label class="case">
            <input type="checkbox" formControlName="actif" />{{ 'Visible des acheteurs' | t }}
          </label>
          <div class="actions">
            <button type="button" class="btn-secondaire" *ngIf="enEdition" (click)="annuler()">{{ 'Annuler' | t }}</button>
            <button type="submit" [disabled]="form.invalid || televersement"><gj-icone nom="check" [taille]="16"></gj-icone>{{ 'Enregistrer' | t }}</button>
          </div>
        </div>
      </section>
    </form>

    <div class="tableau-carte">
      <table class="tableau-moderne">
        <thead>
          <tr>
            <th>{{ 'Nom' | t }}</th>
            <th class="nombre">{{ 'Prix (FCFA)' | t }}</th>
            <th class="nombre">{{ 'Stock' | t }}</th>
            <th>{{ 'Visibilité' | t }}</th>
            <th class="nombre">{{ 'Actions' | t }}</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let p of produits" [class.inactif]="!p.actif">
            <td>
              <div class="produit-cellule">
                <img *ngIf="p.photoUrl; else sansPhoto" class="vignette-produit" [src]="p.photoUrl | fichier" [alt]="p.nom" />
                <ng-template #sansPhoto><span class="vignette-produit vignette-produit--vide"><gj-icone nom="image" [taille]="18"></gj-icone></span></ng-template>
                <div><strong>{{ p.nom }}</strong><div><small>{{ p.categorie }}<ng-container *ngIf="(p.photos?.length || 0) > 1"> · {{ p.photos?.length }} {{ 'photos' | t }}</ng-container></small></div></div>
              </div>
            </td>
            <td class="nombre">{{ p.prixUnitaireFcfa | fcfa }} <small>/ {{ p.unite }}</small></td>
            <td class="nombre">
              <span class="stock" [class.stock--bas]="p.stockDisponible < 10">
                <gj-icone *ngIf="p.stockDisponible < 10" nom="alert" [taille]="14"></gj-icone>{{ p.stockDisponible }}
              </span>
            </td>
            <td><span [class]="p.actif ? 'badge badge-success' : 'badge'">{{ (p.actif ? 'Visible' : 'Masqué') | t }}</span></td>
            <td class="nombre">
              <div class="actions">
                <button type="button" class="bouton-action bouton-action--lien" (click)="editer(p)">
                  <gj-icone nom="edit" [taille]="15"></gj-icone>{{ 'Modifier' | t }}
                </button>
                <button type="button" class="bouton-action bouton-action--discret" (click)="supprimer(p)"
                        [attr.aria-label]="'Supprimer' | t" [title]="'Supprimer' | t">
                  <gj-icone nom="trash" [taille]="15"></gj-icone>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `
})
export class CatalogueComponent implements OnInit {
  produits: Produit[] = [];
  enEdition: Produit | null = null;

  form = this.fb.nonNullable.group({
    nom: ['', Validators.required],
    categorie: [''],
    unite: ['sac'],
    prixUnitaireFcfa: [0, [Validators.required, Validators.min(1)]],
    stockDisponible: [0, Validators.min(0)],
    actif: [true]
  });

  categories: string[] = [];
  photos: string[] = [];
  televersement = false;

  constructor(private fb: FormBuilder, private supplierService: SupplierService, private ref: ReferenceService, private auth: AuthService,
              private toast: ToastService, private api: ApiService) {}

  ngOnInit(): void {
    this.ref.listes().subscribe(l => (this.categories = l.categoriesFournisseur.map(c => c.fr)));
    this.charger();
  }

  charger(): void {
    this.supplierService.listerCatalogue(this.auth.getUserId()).subscribe(res => (this.produits = res));
  }

  editer(p: Produit): void {
    this.enEdition = p;
    this.form.patchValue(p);
    this.photos = [...(p.photos ?? [])];
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async ajouterPhotos(input: HTMLInputElement): Promise<void> {
    const fichiers = Array.from(input.files ?? []).slice(0, 4 - this.photos.length);
    input.value = '';
    if (!fichiers.length) {
      return;
    }
    this.televersement = true;
    for (const f of fichiers) {
      try {
        const url = await firstValueFrom(this.api.uploader(await compresserPhoto(f)));
        this.photos = [...this.photos, url].slice(0, 4);
      } catch {
        // message affiche par l'intercepteur
      }
    }
    this.televersement = false;
  }

  retirerPhoto(i: number): void {
    this.photos = this.photos.filter((_, j) => j !== i);
  }

  annuler(): void {
    this.enEdition = null;
    this.form.reset();
    this.photos = [];
  }

  enregistrer(): void {
    const valeur = { ...this.form.getRawValue(), photos: this.photos };
    const requete = this.enEdition
      ? this.supplierService.modifierProduit(this.enEdition.id, valeur)
      : this.supplierService.ajouterProduit(valeur);
    requete.subscribe(() => {
      this.toast.succes('Catalogue mis à jour.');
      this.annuler();
      this.charger();
    });
  }

  supprimer(p: Produit): void {
    if (confirm(`Supprimer « ${p.nom} » ?`)) {
      this.supplierService.supprimerProduit(p.id).subscribe(() => this.charger());
    }
  }
}
