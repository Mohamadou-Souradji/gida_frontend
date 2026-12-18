import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';

/**
 * Haut de chaque tableau de bord (plan 0.9, lot C) :
 * - AP-01 : « Bienvenue, Prénom » au premier accès, rappel du profil et « Vos premiers pas »
 *   (chaque action ouvre le bon écran et se coche une fois faite) ;
 * - AP-02 : jauge « Profil complet à X % » avec l'astuce du palier (annexe C5), masquée à 100 % ;
 * - AP-03 : les trois actions principales du profil et ce qui l'attend (annexe C6).
 */
@Component({
  selector: 'gj-accueil',
  template: `
    <ng-container *ngIf="a">
      <!-- Bienvenue (premier acces) -->
      <section class="carte-section accueil-bienvenue" *ngIf="a.premierAcces">
        <h2>{{ 'Bienvenue' | t }}, {{ a.prenom }} !</h2>
        <p>{{ 'Vous êtes inscrit comme' | t }} <strong>{{ a.profil | libelle }}</strong>. {{ texteProfil() | t }}</p>
        <button type="button" class="btn-secondaire bouton-action" (click)="vu()">{{ 'J’ai compris' | t }}</button>
      </section>

      <!-- Premiers pas -->
      <section class="carte-section" *ngIf="pasRestants() > 0">
        <div class="carte-section__entete">
          <h3><gj-icone nom="check"></gj-icone>{{ 'Vos premiers pas' | t }}</h3>
          <span class="badge badge-info">{{ a.premiersPas.length - pasRestants() }} / {{ a.premiersPas.length }}</span>
        </div>
        <ul class="premiers-pas">
          <li *ngFor="let p of a.premiersPas" [class.fait]="p.fait">
            <span class="premiers-pas__case">{{ p.fait ? '✓' : '' }}</span>
            <a [routerLink]="p.lien">{{ p.libelle | t }}</a>
          </li>
        </ul>
      </section>

      <!-- Jauge -->
      <section class="carte-section jauge" *ngIf="!a.jauge.complet">
        <div class="jauge__entete">
          <strong>{{ 'Profil complet à' | t }} {{ a.jauge.pourcentage }} %</strong>
        </div>
        <div class="jauge__barre"><span [style.width.%]="a.jauge.pourcentage"></span></div>
        <p class="jauge__astuce">{{ a.jauge.astuce | t }}</p>
        <details>
          <summary>{{ 'Ce qui manque' | t }}</summary>
          <ul class="jauge__manque">
            <li *ngFor="let e of manquants()"><a [routerLink]="e.lien">{{ e.libelle | t }}</a> <span class="aide-champ">+{{ e.poids }} %</span></li>
          </ul>
        </details>
      </section>

      <!-- Actions principales (C6) -->
      <div class="accueil-actions">
        <a *ngFor="let x of a.actions" class="accueil-action" [routerLink]="x.lien">
          <gj-icone [nom]="x.icone" [taille]="22"></gj-icone>
          <span>{{ x.libelle | t }}</span>
          <strong *ngIf="x.compteur !== null && x.compteur !== undefined">{{ x.compteur }}</strong>
        </a>
      </div>

      <!-- Ce qui attend -->
      <section class="carte-section" *ngIf="a.aFaire.length">
        <div class="carte-section__entete"><h3><gj-icone nom="alert"></gj-icone>{{ 'À faire maintenant' | t }}</h3></div>
        <ul class="a-faire">
          <li *ngFor="let f of a.aFaire" [class]="'a-faire--' + f.niveau">
            <a [routerLink]="f.lien">{{ f.texte }}</a>
          </li>
        </ul>
      </section>
    </ng-container>
  `,
  styles: [`
    .accueil-bienvenue { border-left: 4px solid var(--gj-gold); }
    .accueil-bienvenue h2 { margin: 0 0 6px; }
    .premiers-pas, .jauge__manque, .a-faire { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
    .premiers-pas li { display: flex; align-items: center; justify-content: flex-start; gap: 10px; padding: 6px 4px; border: none; background: none; }
    .premiers-pas li a { margin-right: auto; text-align: left; }
    .premiers-pas li.fait a { text-decoration: line-through; color: var(--gj-text-muted); }
    .premiers-pas__case { width: 22px; height: 22px; border-radius: 6px; border: 2px solid var(--gj-border);
      display: inline-flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; flex-shrink: 0; }
    .premiers-pas li.fait .premiers-pas__case { background: var(--gj-green); border-color: var(--gj-green); }
    .jauge__barre { height: 12px; background: var(--gj-border); border-radius: 8px; overflow: hidden; margin: 8px 0; }
    .jauge__barre span { display: block; height: 100%; background: linear-gradient(90deg, var(--gj-gold), var(--gj-green)); }
    .jauge__astuce { margin: 4px 0; }
    .accueil-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin: 0 0 18px; }
    .accueil-action { display: flex; align-items: center; gap: 10px; padding: 16px; border-radius: 14px; background: var(--gj-surface);
      border: 1px solid var(--gj-border); color: var(--gj-blue); font-weight: 600; text-decoration: none; }
    .accueil-action strong { margin-left: auto; background: var(--gj-blue); color: #fff; border-radius: 999px; padding: 2px 10px; font-size: 13px; }
    .accueil-action:hover { border-color: var(--gj-blue); }
    .a-faire li { padding: 8px 10px; border-radius: 10px; background: var(--gj-bg); border-left: 4px solid var(--gj-blue); }
    .a-faire--urgent { border-left-color: var(--gj-orange) !important; }
    .a-faire--info { border-left-color: var(--gj-gold) !important; }
  `]
})
export class AccueilComponent implements OnInit {
  a: any = null;

  constructor(private http: HttpClient, private auth: AuthService) {}

  ngOnInit(): void {
    this.http.get(`${environment.apiBaseUrl}/compte/accueil`).subscribe(a => (this.a = a));
  }

  pasRestants(): number {
    return (this.a?.premiersPas ?? []).filter((p: any) => !p.fait).length;
  }

  manquants(): any[] {
    return (this.a?.jauge.elements ?? []).filter((e: any) => !e.fait);
  }

  texteProfil(): string {
    switch (this.a?.profil) {
      case 'CLIENT_PARTICULIER': return 'Publiez votre projet, comparez les devis, et payez étape par étape, seulement quand le travail est fait.';
      case 'ARTISAN': return 'Trouvez des projets près de chez vous, répondez par un devis en étapes, et soyez payé à chaque étape validée.';
      case 'ENTREPRISE_BTP': return 'Répondez aux projets et aux appels d’offres, suivez vos chantiers et vos paiements par étape.';
      case 'INGENIEUR_ARCHITECTE': return 'Proposez vos études par phases et suivez les chantiers pour lesquels vous êtes choisi.';
      case 'FOURNISSEUR_MATERIAUX': return 'Mettez vos produits au catalogue et répondez aux demandes de prix des chantiers.';
      case 'ONG_INSTITUTION': return 'Publiez vos appels d’offres, évaluez les candidatures et suivez vos marchés.';
      default: return '';
    }
  }

  vu(): void {
    this.a.premierAcces = false;
    this.http.post(`${environment.apiBaseUrl}/compte/accueil/vu`, {}).subscribe();
  }
}
