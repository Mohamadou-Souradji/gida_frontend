import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ParcoursService } from '../../core/services/parcours.service';
import { ToastService } from '../../core/services/toast.service';
import { ReferenceService, Valeur } from '../../core/services/reference.service';
import { AuthService } from '../../core/services/auth.service';

/**
 * Annuaire (RG-36, RG-37, PA-9) : trouver un professionnel, et chercher des materiaux
 * chez les fournisseurs. « Demander un prix » ouvre une conversation (version 1).
 */
@Component({
  selector: 'gj-annuaire',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Annuaire' | t }}</h2>
        <p>{{ 'Trouvez un professionnel, ou comparez les matériaux des fournisseurs.' | t }}</p>
      </div>
    </div>

    <div class="onglets onglets--modernes" role="tablist">
      <button type="button" role="tab" [class.actif]="onglet === 'pros'" (click)="onglet = 'pros'">{{ 'Professionnels' | t }}</button>
      <button type="button" role="tab" [class.actif]="onglet === 'materiaux'" (click)="onglet = 'materiaux'">{{ 'Matériaux' | t }}</button>
    </div>

    <!-- Professionnels -->
    <ng-container *ngIf="onglet === 'pros'">
      <form class="filtres-bar" (ngSubmit)="rechercherPros()">
        <div class="champ-groupe">
          <label for="type">{{ 'Métier' | t }}</label>
          <select id="type" [(ngModel)]="type" name="type">
            <option value="">{{ 'Tous' | t }}</option>
            <option value="ARTISAN">{{ 'ARTISAN' | libelle }}</option>
            <option value="ENTREPRISE_BTP">{{ 'ENTREPRISE_BTP' | libelle }}</option>
            <option value="INGENIEUR_ARCHITECTE">{{ 'INGENIEUR_ARCHITECTE' | libelle }}</option>
          </select>
        </div>
        <div class="champ-groupe champ-grow">
          <label for="metier">{{ 'Corps de métier' | t }}</label>
          <select id="metier" [(ngModel)]="metier" name="metier">
            <option value="">{{ 'Tous les métiers' | t }}</option>
            <option *ngFor="let m of metiers" [value]="m.fr">{{ ref.libelle(m) }}</option>
          </select>
        </div>
        <div class="champ-groupe champ-grow">
          <label for="zone">{{ 'Zone' | t }}</label>
          <input id="zone" [(ngModel)]="zone" name="zone" />
        </div>
        <button type="submit"><gj-icone nom="search" [taille]="16"></gj-icone>{{ 'Rechercher' | t }}</button>
      </form>

      <div class="etat-vide" *ngIf="prosCharge && !pros.length"><p>{{ 'Aucun professionnel ne correspond.' | t }}</p></div>

      <div class="projets-grille" *ngIf="pros.length">
        <article class="projet-carte" *ngFor="let p of pros">
          <div class="projet-carte__entete">
            <div>
              <h3 class="projet-carte__titre">{{ p.nom }}</h3>
              <div class="projet-carte__meta">
                <span>{{ p.metier || (p.type | libelle) }}</span>
                <span *ngIf="p.zone"><gj-icone nom="map-pin" [taille]="14"></gj-icone>{{ p.zone }}</span>
              </div>
            </div>
            <span *ngIf="p.disponible !== null" [class]="p.disponible ? 'badge badge-success' : 'badge'">
              {{ (p.disponible ? 'Disponible' : 'Indisponible') | t }}
            </span>
          </div>
          <div class="projet-carte__pied">
            <span *ngIf="p.noteMoyenne"><gj-icone nom="star" [taille]="14" class="icone--or"></gj-icone>{{ p.noteMoyenne | number: '1.1-1' }} · {{ p.nombreAvis }} {{ 'avis' | t }}</span>
            <span *ngIf="p.raisonIndisponible" class="aide-champ">{{ p.raisonIndisponible }}</span>
          </div>
          <button type="button" class="btn-secondaire btn-pleine" (click)="ouvrirFiche(p)">{{ 'Voir la fiche' | t }}</button>
        </article>
      </div>

      <section class="carte-section" *ngIf="fiche as f">
        <div class="carte-section__entete">
          <h3>{{ f.carte.nom }}</h3>
          <button type="button" class="btn-secondaire bouton-action" (click)="fiche = null">{{ 'Fermer' | t }}</button>
        </div>
        <p class="aide-champ" *ngIf="f.responsable && f.responsable !== f.carte.nom">{{ 'Responsable' | t }} : {{ f.responsable }}</p>
        <p *ngIf="f.presentation">{{ f.presentation }}</p>
        <div class="chips">
          <span class="chip" *ngFor="let b of f.carte.badges">{{ b | libelle }}</span>
          <span class="chip">{{ f.carte.libelleNote }}</span>
        </div>

        <!-- Client : inviter ce professionnel sur un de ses projets publies -->
        <div class="demande-devis" *ngIf="estClient">
          <ng-container *ngIf="f.carte.peutRecevoirDemande; else indispo">
            <div class="grille-form" *ngIf="mesProjets.length; else aucunProjet">
              <div class="champ-groupe">
                <label for="projetDemande">{{ 'Pour quel projet ?' | t }}</label>
                <select id="projetDemande" [(ngModel)]="projetDemande" name="projetDemande">
                  <option *ngFor="let p of mesProjets" [value]="p.id">{{ p.titre }}</option>
                </select>
              </div>
              <div class="champ-groupe actions-droite">
                <button type="button" [disabled]="!projetDemande || envoi" (click)="demanderDevis(f.carte)">
                  {{ (f.carte.type === 'INGENIEUR_ARCHITECTE' ? 'Demander une offre' : 'Choisir ce prestataire : demander un devis') | t }}
                </button>
              </div>
            </div>
            <ng-template #aucunProjet><p class="aide-champ">{{ 'Publiez d’abord un projet pour pouvoir demander un devis.' | t }}</p></ng-template>
          </ng-container>
          <ng-template #indispo><p class="aide-champ"><button type="button" disabled>{{ 'Demander un devis' | t }}</button> {{ f.carte.raisonIndisponible }}</p></ng-template>
        </div>
        <div class="chips">
          <span class="chip" *ngIf="f.tarifJournalierFcfa"><gj-icone nom="wallet"></gj-icone>{{ f.tarifJournalierFcfa | fcfa }} / {{ 'jour' | t }}</span>
          <span class="chip" *ngIf="f.effectif"><gj-icone nom="users"></gj-icone>{{ 'Effectif' | t }} {{ f.effectif }}</span>
        </div>
        <h4 *ngIf="f.vitrine?.length">{{ 'Réalisations' | t }}</h4>
        <div class="galerie" *ngIf="f.vitrine?.length">
          <figure *ngFor="let v of f.vitrine">
            <img *ngIf="v.photoUrl" [src]="v.photoUrl | fichier" [alt]="v.titre" loading="lazy" />
            <figcaption>{{ v.titre }}</figcaption>
          </figure>
        </div>
        <h4 *ngIf="f.avis?.length">{{ 'Avis' | t }}</h4>
        <ul class="liste-moderne" *ngIf="f.avis?.length">
          <li *ngFor="let a of f.avis">
            <div class="liste-moderne__corps"><strong>{{ a.auteur }} · {{ a.note }} / 5</strong><span>{{ a.commentaire }}</span></div>
          </li>
        </ul>
      </section>
    </ng-container>

    <!-- Materiaux -->
    <ng-container *ngIf="onglet === 'materiaux'">
      <form class="filtres-bar" (ngSubmit)="rechercherMateriaux()">
        <div class="champ-groupe champ-grow">
          <label for="q">{{ 'Produit' | t }}</label>
          <input id="q" [(ngModel)]="q" name="q" [placeholder]="'Ciment, fer, bois…' | t" />
        </div>
        <div class="champ-groupe champ-grow">
          <label for="zoneMat">{{ 'Zone de livraison' | t }}</label>
          <input id="zoneMat" [(ngModel)]="zoneMat" name="zoneMat" />
        </div>
        <button type="submit"><gj-icone nom="search" [taille]="16"></gj-icone>{{ 'Rechercher' | t }}</button>
      </form>

      <div class="etat-vide" *ngIf="matCharge && !produits.length"><p>{{ 'Aucun produit ne correspond.' | t }}</p></div>

      <div class="tableau-carte" *ngIf="produits.length">
        <table class="tableau-moderne">
          <thead><tr><th>{{ 'Produit' | t }}</th><th>{{ 'Fournisseur' | t }}</th><th class="nombre">{{ 'Prix' | t }}</th><th>{{ 'Livraison' | t }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let p of produits">
              <td><strong>{{ p.nom }}</strong><div class="sous-texte">{{ p.categorie }}</div></td>
              <td>{{ p.fournisseurNom }}</td>
              <td class="nombre">{{ p.prixUnitaireFcfa | fcfa }} <small>/ {{ p.unite }}</small></td>
              <td class="sous-texte">{{ p.zonesLivraison || '-' }}<div *ngIf="p.fraisLivraisonFcfa">{{ p.fraisLivraisonFcfa | fcfa }}</div></td>
              <td class="nombre">
                <button type="button" class="bouton-action bouton-action--lien" [disabled]="!p.disponible" (click)="ouvrirDemande(p)">
                  {{ (p.disponible ? 'Demander un prix' : 'En rupture') | t }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <section class="preuve" *ngIf="demande as d">
        <p><strong>{{ d.produit.nom }}</strong> · {{ d.produit.fournisseurNom }}</p>
        <div class="grille-form">
          <div class="champ-groupe"><label>{{ 'Quantité' | t }} ({{ d.produit.unite }})</label><input type="number" min="0" [(ngModel)]="d.quantite" /></div>
          <div class="champ-groupe"><label>{{ 'Lieu de livraison' | t }}</label><input [(ngModel)]="d.lieu" /></div>
          <div class="champ-groupe"><label>{{ 'Date souhaitée' | t }}</label><input type="date" [(ngModel)]="d.dateSouhaitee" /></div>
          <div class="champ-groupe champ-large"><label>{{ 'Message (facultatif)' | t }}</label><textarea [(ngModel)]="d.message"></textarea></div>
        </div>
        <p class="aide-champ">{{ 'Le fournisseur répond dans la messagerie, avec son prix, son délai et les frais de livraison.' | t }}</p>
        <div class="actions actions--fin">
          <button type="button" class="btn-secondaire" (click)="demande = null">{{ 'Annuler' | t }}</button>
          <button type="button" class="btn-success" [disabled]="!d.quantite || d.quantite <= 0 || !d.lieu.trim() || envoi" (click)="envoyerDemande()">{{ 'Envoyer la demande' | t }}</button>
        </div>
      </section>
    </ng-container>
  `
})
export class AnnuaireComponent implements OnInit {
  onglet: 'pros' | 'materiaux' = 'pros';

  type = '';
  metier = '';
  metiers: Valeur[] = [];
  mesProjets: any[] = [];
  projetDemande = '';
  estClient = false;
  zone = '';
  pros: any[] = [];
  prosCharge = false;
  fiche: any = null;

  q = '';
  zoneMat = '';
  produits: any[] = [];
  matCharge = false;
  demande: { produit: any; quantite: number | null; lieu: string; dateSouhaitee: string; message: string } | null = null;
  envoi = false;

  constructor(private parcours: ParcoursService, private toast: ToastService, private router: Router,
              private route: ActivatedRoute, public ref: ReferenceService, private auth: AuthService) {}

  ngOnInit(): void {
    this.ref.listes().subscribe(l => (this.metiers = l.corpsDeMetier));
    this.estClient = this.auth.getProfileType() === 'CLIENT_PARTICULIER';
    this.projetDemande = this.route.snapshot.queryParamMap.get('projet') ?? '';
    // Le menu lateral ouvre directement l'onglet voulu (?onglet=pros | materiaux).
    this.route.queryParamMap.subscribe(p => {
      const o = p.get('onglet');
      if (o === 'pros' || o === 'materiaux') {
        this.onglet = o;
      }
    });
    this.rechercherPros();
    this.rechercherMateriaux();
  }

  rechercherPros(): void {
    this.parcours.prestataires(this.type || undefined, { metier: this.metier, zone: this.zone }).subscribe(r => {
      const page = r as { elements: any[] };
      this.pros = page.elements;
      this.prosCharge = true;
    });
  }

  ouvrirFiche(p: any): void {
    this.parcours.prestataire(p.id).subscribe(f => (this.fiche = f));
    if (this.estClient && !this.mesProjets.length) {
      this.parcours.mesProjetsClient().subscribe(l => {
        this.mesProjets = l.map(v => v.projet).filter(x => x.statut === 'PUBLIE');
        this.projetDemande = this.projetDemande || this.mesProjets[0]?.id || '';
      });
    }
  }

  demanderDevis(carte: any): void {
    this.envoi = true;
    this.parcours.demanderDevis(this.projetDemande, carte.id).subscribe({
      next: c => {
        this.envoi = false;
        this.toast.succes('Demande envoyée. La conversation du projet est ouverte.');
        this.router.navigate(['/compte/messagerie'], { queryParams: { conversation: c?.id } });
      },
      error: () => (this.envoi = false)
    });
  }

  rechercherMateriaux(): void {
    this.parcours.materiaux(this.q || undefined, this.zoneMat || undefined).subscribe(r => {
      const page = r as { elements: any[] };
      this.produits = page.elements;
      this.matCharge = true;
    });
  }

  ouvrirDemande(p: any): void {
    this.demande = { produit: p, quantite: null, lieu: '', dateSouhaitee: '', message: '' };
  }

  envoyerDemande(): void {
    if (!this.demande) {
      return;
    }
    const d = this.demande;
    this.envoi = true;
    this.parcours.demanderPrix(d.produit.id, {
      quantite: Number(d.quantite),
      lieu: d.lieu.trim(),
      dateSouhaitee: d.dateSouhaitee || undefined,
      message: d.message || undefined
    }).subscribe({
      next: (conv: any) => {
        this.envoi = false;
        this.demande = null;
        this.toast.succes('Demande envoyée au fournisseur. Vous recevrez sa réponse dans la messagerie.');
        this.router.navigate(['/compte/messagerie'], { queryParams: { conversation: conv?.id } });
      },
      error: () => (this.envoi = false)
    });
  }
}
