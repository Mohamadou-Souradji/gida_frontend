import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientService } from '../client.service';
import { ApiService } from '../../../core/services/api.service';
import { ToastService } from '../../../core/services/toast.service';
import { ReferenceService, Valeur } from '../../../core/services/reference.service';
import { compresserPhoto } from '../../../shared/util/image';

/**
 * « Nouveau projet » et « Modifier le projet » (PJ-01, PJ-02, PJ-03, FS-01).
 * Le client décrit son besoin : type de travaux, lieu, délai, photos, budget en fourchette.
 * Aucune étape ni montant ici : les étapes du chantier viennent du devis accepté (R-02).
 */
@Component({
  selector: 'gj-projet-form',
  template: `
    <a class="retour-lien" [routerLink]="projetId ? ['/client/projets', projetId] : ['/client']"><gj-icone nom="arrow-left" [taille]="16"></gj-icone>{{ 'Retour' | t }}</a>
    <div class="page-entete">
      <div>
        <h2>{{ (projetId ? 'Modifier le projet' : 'Nouveau projet') | t }}</h2>
        <p>{{ 'Décrivez votre besoin. Les professionnels vous répondront par un devis découpé en étapes.' | t }}</p>
      </div>
    </div>

    <form [formGroup]="form" (ngSubmit)="soumettre()" class="form-page">
      <section class="carte-section">
        <div class="carte-section__entete"><h3><gj-icone nom="file"></gj-icone>{{ 'Votre projet' | t }}</h3></div>
        <div class="grille-form">
          <div class="champ-groupe champ-large">
            <label for="titre">{{ 'Titre' | t }} *</label>
            <input id="titre" formControlName="titre" [placeholder]="'Ex : Maison de 3 pièces à Niamey' | t" />
          </div>
          <div class="champ-groupe">
            <label for="type">{{ 'Type de travaux' | t }} *</label>
            <select id="type" formControlName="typeProjet">
              <option value="" disabled>{{ 'Choisir' | t }}</option>
              <option *ngFor="let t of types" [value]="t.code">{{ ref.libelle(t) }}</option>
            </select>
          </div>
          <div class="champ-groupe">
            <label for="delai">{{ 'Délai souhaité' | t }} *</label>
            <input id="delai" formControlName="delaiSouhaite" [placeholder]="'Ex : 3 mois, avant la saison des pluies' | t" />
          </div>
          <div class="champ-groupe">
            <label for="ville">{{ 'Ville ou commune' | t }} *</label>
            <input id="ville" formControlName="ville" placeholder="Niamey" />
          </div>
          <div class="champ-groupe">
            <label for="quartier">{{ 'Quartier' | t }}</label>
            <input id="quartier" formControlName="quartier" [placeholder]="'Ex : Koira Kano' | t" />
          </div>
          <div class="champ-groupe">
            <label for="budget">{{ 'Budget indicatif (FCFA)' | t }}</label>
            <input id="budget" type="number" min="0" formControlName="budgetEstimeFcfa" [placeholder]="'Facultatif' | t" />
          </div>
          <div class="champ-groupe champ-large">
            <label for="description">{{ 'Description' | t }}</label>
            <textarea id="description" formControlName="description"
                      [placeholder]="'Surface, nombre de pièces, quantités, contraintes du terrain…' | t"></textarea>
          </div>
        </div>
      </section>

      <section class="carte-section">
        <div class="carte-section__entete">
          <h3><gj-icone nom="image"></gj-icone>{{ 'Photos' | t }} ({{ photos.length }} / {{ photosMax }})</h3>
        </div>
        <p class="aide-champ">{{ 'Des photos du terrain ou de l’existant aident les professionnels à chiffrer juste.' | t }}</p>
        <div class="photos-apercu">
          <figure *ngFor="let p of photos; let i = index">
            <img [src]="p | fichier" alt="" />
            <button type="button" class="bouton-action bouton-action--discret" (click)="retirerPhoto(i)" [attr.aria-label]="'Retirer la photo' | t">×</button>
          </figure>
          <label class="photos-apercu__ajout" *ngIf="photos.length < photosMax">
            <input type="file" accept="image/*" multiple (change)="ajouterPhotos($event)" hidden />
            <gj-icone nom="plus" [taille]="20"></gj-icone>
            <span>{{ (envoiPhoto ? 'Envoi…' : 'Ajouter') | t }}</span>
          </label>
        </div>
      </section>

      <section class="carte-section" *ngIf="!projetId">
        <label class="case">
          <input type="checkbox" formControlName="publier" />
          {{ 'Publier tout de suite : les professionnels du métier et de la zone pourront répondre' | t }}
        </label>
      </section>

      <div class="actions actions--fin">
        <button type="submit" [disabled]="form.invalid || envoi || envoiPhoto">
          <gj-icone nom="check" [taille]="16"></gj-icone>{{ (projetId ? 'Enregistrer les modifications' : 'Créer le projet') | t }}
        </button>
      </div>
    </form>
  `,
  styles: [`
    .photos-apercu { display: flex; flex-wrap: wrap; gap: 10px; }
    .photos-apercu figure { position: relative; margin: 0; width: 96px; height: 96px; border-radius: 10px; overflow: hidden; border: 1px solid var(--gj-border); }
    .photos-apercu img { width: 100%; height: 100%; object-fit: cover; }
    .photos-apercu figure button { position: absolute; top: 2px; right: 2px; background: #fff; }
    .photos-apercu__ajout { width: 96px; height: 96px; border: 2px dashed var(--gj-border); border-radius: 10px;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer; font-size: 13px; }
  `]
})
export class ProjetFormComponent implements OnInit {
  types: Valeur[] = [];
  photos: string[] = [];
  photosMax = 6;
  envoi = false;
  envoiPhoto = false;
  projetId = '';

  form = this.fb.nonNullable.group({
    titre: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(4000)],
    typeProjet: ['', Validators.required],
    ville: ['', [Validators.required, Validators.maxLength(120)]],
    quartier: ['', Validators.maxLength(120)],
    delaiSouhaite: ['', [Validators.required, Validators.maxLength(80)]],
    budgetEstimeFcfa: [null as number | null, Validators.min(0)],
    publier: [true]
  });

  constructor(private fb: FormBuilder, private clientService: ClientService, private api: ApiService,
              private router: Router, private route: ActivatedRoute, private toast: ToastService,
              public ref: ReferenceService) {}

  ngOnInit(): void {
    this.ref.listes().subscribe(l => (this.types = l.typesProjet));
    this.projetId = this.route.snapshot.paramMap.get('id') ?? '';
    if (this.projetId) {
      this.api.projet(this.projetId).subscribe(v => {
        const p = v.projet;
        this.form.patchValue({
          titre: p.titre, description: p.description ?? '', typeProjet: p.typeProjet ?? '',
          ville: p.ville ?? p.localisation ?? '', quartier: p.quartier ?? '', delaiSouhaite: p.delaiSouhaite ?? '',
          budgetEstimeFcfa: p.budgetEstimeFcfa ?? null
        });
        this.photos = [...(p.photos ?? [])];
      });
    }
  }

  async ajouterPhotos(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const fichiers = Array.from(input.files ?? []).slice(0, this.photosMax - this.photos.length);
    input.value = '';
    this.envoiPhoto = true;
    for (const f of fichiers) {
      try {
        const leger = await compresserPhoto(f);
        const url = await new Promise<string>((ok, ko) => this.api.uploader(leger).subscribe({ next: ok, error: ko }));
        this.photos.push(url);
      } catch {
        this.toast.erreur('Une photo n’a pas pu être envoyée.');
      }
    }
    this.envoiPhoto = false;
  }

  retirerPhoto(i: number): void {
    this.photos.splice(i, 1);
  }

  soumettre(): void {
    const { publier, budgetEstimeFcfa, ...v } = this.form.getRawValue();
    const corps = { ...v, budgetEstimeFcfa: budgetEstimeFcfa || null, photos: this.photos };
    this.envoi = true;
    if (this.projetId) {
      this.clientService.modifierProjet(this.projetId, corps).subscribe({
        next: () => {
          this.toast.succes('Projet modifié. Les professionnels qui ont répondu sont prévenus.');
          this.router.navigate(['/client/projets', this.projetId]);
        },
        error: () => (this.envoi = false)
      });
      return;
    }
    this.clientService.creerProjet(corps).subscribe({
      next: p => {
        const voir = () => this.router.navigate(['/client/projets', p.id]);
        if (!publier) {
          this.toast.succes('Projet enregistré en brouillon.');
          voir();
          return;
        }
        this.clientService.publierProjet(p.id).subscribe({
          next: () => { this.toast.succes('Projet publié : les professionnels peuvent vous répondre.'); voir(); },
          error: voir
        });
      },
      error: () => (this.envoi = false)
    });
  }
}
