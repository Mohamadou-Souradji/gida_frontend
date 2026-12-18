import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, Validators } from '@angular/forms';
import { environment } from '../../../environments/environment';
import { DevisRequest, ParcoursService } from '../../core/services/parcours.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Entreprise BTP / Artisan : envoyer un devis clair, etape par etape (PA-3).
 * Route /artisan/devis/nouveau/:projetId (ou /entreprise-btp/...) : projet preselectionne.
 * Route /artisan/devis : liste de mes devis, avec retrait, confirmation ou refus de l'acceptation.
 */
@Component({
  selector: 'gj-devis-prestataire',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Mes devis' | t }}</h2>
        <p>{{ 'Décrivez votre offre en étapes : le client voit le total, le délai et ce qui est compris.' | t }}</p>
      </div>
    </div>

    <form class="form-page" [formGroup]="form" (ngSubmit)="enregistrer()">
      <section class="carte-section">
        <div class="carte-section__entete"><h3>{{ 'Nouveau devis' | t }}</h3></div>

        <div class="grille-form">
          <div class="champ-groupe champ-large" *ngIf="!projetPreselectionne">
            <label for="projet">{{ 'Projet' | t }}</label>
            <select id="projet" formControlName="projetId">
              <option value="" disabled>{{ 'Choisir un projet ouvert' | t }}</option>
              <option *ngFor="let p of projets" [value]="p.id">{{ p.titre }} · {{ p.localisation || '-' }}</option>
            </select>
          </div>
          <div class="champ-groupe champ-large" *ngIf="projetPreselectionne">
            <label>{{ 'Projet' | t }}</label>
            <p class="aide-champ"><strong>{{ titreProjet() }}</strong></p>
          </div>

          <div class="champ-groupe">
            <label for="delai">{{ 'Délai annoncé' | t }}</label>
            <input id="delai" formControlName="delai" [placeholder]="'Ex : 4 mois' | t" />
          </div>
          <div class="champ-groupe">
            <label for="validite">{{ 'Validité du devis (jours)' | t }}</label>
            <input id="validite" type="number" formControlName="validiteJours" min="1" max="90" />
          </div>
        </div>

        <div class="carte-section__entete titre-section">
          <h3>{{ 'Étapes et montants' | t }}</h3>
          <button type="button" class="btn-secondaire bouton-action" (click)="ajouterEtape()">{{ 'Ajouter une étape' | t }}</button>
        </div>

        <p class="aide-champ">{{ 'Les étapes de votre devis deviendront les étapes du chantier : mêmes libellés, montants et délais.' | t }}</p>
        <div formArrayName="etapes" class="jalons-liste">
          <div class="jalon-ligne" *ngFor="let e of etapes.controls; let i = index" [formGroupName]="i">
            <span class="jalon-num">{{ i + 1 }}</span>
            <input formControlName="libelle" [placeholder]="'Ex : Fondations' | t" />
            <input type="number" formControlName="montantFcfa" [placeholder]="'Montant FCFA' | t" />
            <input type="number" formControlName="dureeJours" [placeholder]="'Jours' | t" />
            <button type="button" class="bouton-action bouton-action--discret" (click)="retirerEtape(i)"
                    [disabled]="etapes.length === 1" [attr.aria-label]="'Supprimer l’étape' | t">×</button>
          </div>
        </div>

        <!-- DV-04 : avance de demarrage, plafonnee selon le niveau (R-07), remboursee par etape (R-10) -->
        <div class="carte-section__entete titre-section">
          <h3>{{ 'Avance de démarrage' | t }}</h3>
          <span class="badge badge-info" *ngIf="plafond">{{ 'Jusqu’à' | t }} {{ plafond.plafondPct }} %</span>
        </div>
        <p class="aide-champ" *ngIf="plafond">{{ plafond.explication }}</p>
        <div class="grille-form" *ngIf="plafond?.plafondPct">
          <div class="champ-groupe">
            <label for="avMat">{{ 'Part matériaux (FCFA)' | t }}</label>
            <input id="avMat" type="number" min="0" formControlName="avanceMateriauxFcfa" />
          </div>
          <div class="champ-groupe">
            <label for="avMo">{{ 'Part main-d’œuvre (FCFA)' | t }}</label>
            <input id="avMo" type="number" min="0" formControlName="avanceMainOeuvreFcfa" />
          </div>
        </div>
        <p class="aide-champ" *ngIf="plafond?.plafondPct">
          {{ 'Avance demandée' | t }} : <strong>{{ avance() | fcfa }}</strong>
          <ng-container *ngIf="total() > 0"> ({{ pourcentage() }} %)</ng-container>
          · {{ 'maximum' | t }} {{ avanceMax() | fcfa }}
        </p>
        <p class="alerte" *ngIf="avance() > avanceMax()">{{ 'Avance trop élevée : réduisez-la sous votre plafond.' | t }}</p>
        <div class="tableau-carte" *ngIf="avance() > 0 && avance() <= avanceMax() && total() > 0">
          <table class="tableau-moderne">
            <thead><tr><th>{{ 'Étape' | t }}</th><th class="nombre">{{ 'Montant' | t }}</th><th class="nombre">{{ 'Avance remboursée' | t }}</th><th class="nombre">{{ 'Reçu à l’étape' | t }}</th></tr></thead>
            <tbody>
              <tr *ngFor="let l of remboursements()">
                <td>{{ l.ordre }}. {{ l.libelle || '-' }}</td>
                <td class="nombre">{{ l.montant | fcfa }}</td>
                <td class="nombre">{{ l.rembourse | fcfa }}</td>
                <td class="nombre">{{ l.montant - l.rembourse | fcfa }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="grille-form">
          <div class="champ-groupe">
            <label for="compris">{{ 'Ce qui est compris' | t }}</label>
            <textarea id="compris" formControlName="compris"></textarea>
          </div>
          <div class="champ-groupe">
            <label for="nonCompris">{{ 'Ce qui n’est pas compris' | t }}</label>
            <textarea id="nonCompris" formControlName="nonCompris"></textarea>
          </div>
          <div class="champ-groupe champ-large">
            <label for="message">{{ 'Message au client (facultatif)' | t }}</label>
            <textarea id="message" formControlName="message"></textarea>
          </div>
        </div>

        <div class="recap">
          <div>
            <div class="kpi__libelle">{{ 'Total du devis' | t }}</div>
            <div class="kpi__valeur">{{ total() | fcfa }}</div>
          </div>
          <span class="alerte alerte--douce" *ngIf="budget && total() > budget">{{ 'Votre devis dépasse le budget indicatif du client' | t }} ({{ budget | fcfa }}).</span>
          <button type="submit" [disabled]="form.invalid || envoi || avance() > avanceMax()">{{ 'Envoyer le devis' | t }}</button>
        </div>
      </section>
    </form>

    <section class="carte-section">
      <div class="carte-section__entete"><h3>{{ 'Mes devis envoyés' | t }}</h3></div>
      <div class="etat-vide" *ngIf="charge && !mesDevis.length"><p>{{ 'Aucun élément' | t }}</p></div>
      <ul class="liste-moderne" *ngIf="mesDevis.length">
        <li *ngFor="let d of mesDevis">
          <div class="liste-moderne__corps">
            <strong>{{ d.projetTitre || ('Projet' | t) }}</strong>
            <span class="aide-champ">{{ d.montantTotalFcfa | fcfa }} · {{ d.delai }}<ng-container *ngIf="d.avanceFcfa"> · {{ 'avance' | t }} {{ d.avanceFcfa | fcfa }}</ng-container></span>
          </div>
          <span [class]="d.statut | badge">{{ d.statut | libelle }}</span>
          <div class="actions">
            <button type="button" class="bouton-action bouton-action--discret" *ngIf="d.statut === 'ENVOYE' || d.statut === 'VU'" (click)="retirer(d)">{{ 'Retirer' | t }}</button>
            <button type="button" class="bouton-action btn-success" *ngIf="d.statut === 'ACCEPTE_EN_ATTENTE'" (click)="confirmer(d)">{{ 'Confirmer et créer le chantier' | t }}</button>
            <a class="bouton-action btn btn-secondaire" *ngIf="d.statut === 'CONFIRME' && d.escrowTransactionId" [routerLink]="[baseChantier(), d.escrowTransactionId]">{{ 'Ouvrir le chantier' | t }}</a>
            <button type="button" class="bouton-action btn-danger" *ngIf="d.statut === 'ACCEPTE_EN_ATTENTE'" (click)="refuserAcceptation(d)">{{ 'Refuser' | t }}</button>
          </div>
        </li>
      </ul>
    </section>
  `,
  styles: [`
    .jalon-ligne { grid-template-columns: 26px minmax(0, 1fr) minmax(0, 150px) minmax(0, 90px) auto; }
    @media (max-width: 640px) { .jalon-ligne { grid-template-columns: 26px minmax(0, 1fr) auto; } }
  `]
})
export class DevisPrestataireComponent implements OnInit {
  plafond: { plafondPct: number; niveau: string; explication: string } | null = null;
  /** Budget indicatif du client : un devis au-dessus est signale, pas bloque. */
  budget: number | null = null;
  /** Cle d'envoi generee a l'ouverture du formulaire : un double appui ne cree qu'un devis (RG-20). */
  private cleEnvoi = this.nouvelleCle();
  projetPreselectionne = '';
  projets: { id: string; titre: string; localisation?: string }[] = [];
  mesDevis: any[] = [];
  charge = false;
  envoi = false;

  form = this.fb.nonNullable.group({
    projetId: ['', Validators.required],
    delai: ['', [Validators.required, Validators.maxLength(80)]],
    compris: ['', Validators.maxLength(4000)],
    nonCompris: ['', Validators.maxLength(4000)],
    message: ['', Validators.maxLength(2000)],
    validiteJours: [30, [Validators.required, Validators.min(1), Validators.max(90)]],
    avanceMateriauxFcfa: [0, Validators.min(0)],
    avanceMainOeuvreFcfa: [0, Validators.min(0)],
    etapes: this.fb.array([this.nouvelleEtape()])
  });

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private http: HttpClient,
    private parcours: ParcoursService,
    private toast: ToastService
  ) {}

  get etapes() {
    return this.form.controls.etapes;
  }

  nouvelleEtape() {
    return this.fb.nonNullable.group({
      libelle: ['', [Validators.required, Validators.maxLength(200)]],
      montantFcfa: [0, [Validators.required, Validators.min(1)]],
      dureeJours: [null as number | null, Validators.min(1)]
    });
  }

  ngOnInit(): void {
    this.projetPreselectionne = this.route.snapshot.paramMap.get('projetId') ?? '';
    if (this.projetPreselectionne) {
      this.form.patchValue({ projetId: this.projetPreselectionne });
      // Titre, lieu et delai du projet choisi, pour que le prestataire sache a quoi il repond.
      this.http.get<{ projet: any }>(`${environment.apiBaseUrl}/projets/${this.projetPreselectionne}`).subscribe(v =>
        { this.projets = [{ id: v.projet.id, titre: `${v.projet.titre} · ${v.projet.localisation}${v.projet.delaiSouhaite ? ' · ' + v.projet.delaiSouhaite : ''}` }];
          this.budget = v.projet.budgetEstimeFcfa ?? null; });
    } else {
      this.http.get<{ id: string; titre: string; localisation?: string }[]>(`${environment.apiBaseUrl}/projets/ouverts`)
        .subscribe(p => (this.projets = p));
    }
    this.http.get<{ plafondPct: number; niveau: string; explication: string }>(`${environment.apiBaseUrl}/devis/mon-plafond-avance`)
      .subscribe(p => (this.plafond = p));
    this.charger();
  }

  avance(): number {
    const v = this.form.getRawValue();
    return (Number(v.avanceMateriauxFcfa) || 0) + (Number(v.avanceMainOeuvreFcfa) || 0);
  }

  avanceMax(): number {
    return Math.floor(this.total() * (this.plafond?.plafondPct ?? 0) / 100);
  }

  pourcentage(): string {
    return (Math.round(this.avance() * 1000 / Math.max(1, this.total())) / 10).toLocaleString('fr-FR');
  }

  /** R-10 : part d'avance remboursee par etape (meme calcul que le serveur). */
  remboursements(): { ordre: number; libelle: string; montant: number; rembourse: number }[] {
    const etapes = this.etapes.getRawValue();
    const total = this.total();
    const avance = this.avance();
    let cumul = 0;
    return etapes.map((e, i) => {
      const montant = Number(e.montantFcfa) || 0;
      const part = i === etapes.length - 1 ? avance - cumul : Math.floor(avance * montant / Math.max(1, total));
      cumul += part;
      return { ordre: i + 1, libelle: e.libelle, montant, rembourse: part };
    });
  }

  baseChantier(): string {
    return location.pathname.startsWith('/entreprise-btp') ? '/entreprise-btp/chantiers' : '/artisan/chantiers';
  }

  private nouvelleCle(): string {
    return (crypto as any).randomUUID ? (crypto as any).randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  charger(): void {
    this.parcours.devisMesDevis().subscribe(d => {
      this.mesDevis = d as any[];
      this.charge = true;
    });
  }

  titreProjet(): string {
    return this.projets.find(p => p.id === this.projetPreselectionne)?.titre ?? this.projetPreselectionne;
  }

  ajouterEtape(): void {
    this.etapes.push(this.nouvelleEtape());
  }

  retirerEtape(i: number): void {
    this.etapes.removeAt(i);
  }

  total(): number {
    return this.etapes.controls.reduce((s, c) => s + (Number(c.value.montantFcfa) || 0), 0);
  }

  enregistrer(): void {
    const v = this.form.getRawValue();
    const corps: DevisRequest = {
      projetId: v.projetId,
      delai: v.delai,
      compris: v.compris || undefined,
      nonCompris: v.nonCompris || undefined,
      message: v.message || undefined,
      validiteJours: v.validiteJours,
      cleEnvoi: this.cleEnvoi,
      avanceMateriauxFcfa: Number(v.avanceMateriauxFcfa) || 0,
      avanceMainOeuvreFcfa: Number(v.avanceMainOeuvreFcfa) || 0,
      etapes: this.etapes.getRawValue().map(e => ({
        libelle: e.libelle,
        montantFcfa: Number(e.montantFcfa),
        ...(e.dureeJours ? { dureeJours: Number(e.dureeJours) } : {})
      }))
    };
    this.envoi = true;
    this.parcours.devisEnvoyer(corps).subscribe({
      next: () => {
        this.envoi = false;
        this.toast.succes('Devis envoyé au client.');
        this.cleEnvoi = this.nouvelleCle();
        this.charger();
      },
      error: () => (this.envoi = false)
    });
  }

  retirer(d: any): void {
    this.parcours.devisRetirer(d.id).subscribe(() => { this.toast.info('Devis retiré.'); this.charger(); });
  }

  confirmer(d: any): void {
    if (!confirm('Confirmer ce devis ? Le chantier sera créé avec ses étapes et le contrat sera généré.')) {
      return;
    }
    this.parcours.devisConfirmer(d.id).subscribe(() => {
      this.toast.succes('Chantier créé. Lisez et acceptez le contrat dans l’écran du chantier.');
      this.charger();
    });
  }

  refuserAcceptation(d: any): void {
    this.parcours.devisRefuserAcceptation(d.id).subscribe(() => { this.toast.info('Acceptation refusée.'); this.charger(); });
  }
}
