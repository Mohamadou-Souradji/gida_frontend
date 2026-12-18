import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ParcoursService } from '../../core/services/parcours.service';
import { ToastService } from '../../core/services/toast.service';
import { ReclamationsComponent } from './reclamations.component';

/**
 * Detail d'un chantier : etapes, preuves et validations (PA-6).
 * - Prestataire : envoie une preuve (photo, position facultative) pour une etape payee.
 * - Client : valide l'etape (argent verse) ou demande une correction avec un motif.
 * - Demonstration : simuler le depot de l'argent, si le mode est actif.
 */
@Component({
  selector: 'gj-chantier-detail',
  template: `
    <a class="retour-lien" (click)="retour()"><gj-icone nom="arrow-left" [taille]="16"></gj-icone>{{ 'Retour' | t }}</a>

    <div class="squelette" *ngIf="!c"></div>

    <ng-container *ngIf="c as ch">
      <div class="info" *ngIf="ch.modeDemonstration">
        {{ ch.bandeau || ('Démonstration : aucun argent réel n’est déposé ni versé.' | t) }}
      </div>

      <div class="page-entete">
        <div>
          <h2>{{ ch.projetTitre }}</h2>
          <div class="chips">
            <span class="chip"><gj-icone nom="map-pin"></gj-icone>{{ ch.lieu || '-' }}</span>
            <span class="chip" *ngIf="ch.delai"><gj-icone nom="calendar"></gj-icone>{{ ch.delai }}</span>
            <span class="chip"><gj-icone nom="user"></gj-icone>{{ 'Prestataire' | t }} : {{ ch.prestataire?.nom || '-' }}</span>
          </div>
        </div>
        <span [class]="ch.statut | badge">{{ ch.statut | libelle }}</span>
      </div>

      <!-- Avancement (CH-02) -->
      <div class="avancement" [attr.aria-label]="'Avancement' | t">
        <div class="avancement__barre"><span [style.width.%]="ch.avancementPct"></span></div>
        <span>{{ ch.avancementPct }} % {{ 'réalisé' | t }}</span>
      </div>

      <div class="kpi-grille">
        <div class="kpi"><span class="kpi__icone"><gj-icone nom="wallet"></gj-icone></span>
          <div><div class="kpi__valeur">{{ ch.montantTotalFcfa | fcfa }}</div><div class="kpi__libelle">{{ 'Prix du contrat' | t }}</div></div></div>
        <div class="kpi kpi--or"><span class="kpi__icone"><gj-icone nom="lock"></gj-icone></span>
          <div><div class="kpi__valeur">{{ ch.montantDeposeFcfa | fcfa }}</div><div class="kpi__libelle">{{ 'Argent déposé' | t }}<ng-container *ngIf="ch.modeDemonstration"> ({{ 'démonstration' | t }})</ng-container></div></div></div>
        <div class="kpi kpi--vert"><span class="kpi__icone"><gj-icone nom="check"></gj-icone></span>
          <div><div class="kpi__valeur">{{ ch.montantVerseFcfa | fcfa }}</div><div class="kpi__libelle">{{ 'Versé au prestataire' | t }}</div></div></div>
      </div>
      <p class="aide-champ garde"><gj-icone nom="shield" [taille]="14"></gj-icone> {{ ch.gardeDesFonds | t }}</p>

      <!-- Contrat, avenants, proces-verbaux, reception (DC-01, DC-03, DC-04) -->
      <gj-documents-chantier [chantierId]="ch.id" [etapes]="ch.etapes" [avance]="ch.avanceFcfa" (modifie)="charger()"></gj-documents-chantier>

      <!-- Depot (R-04, R-06 : demonstration, jamais de numero prerempli) -->
      <section class="carte-section" *ngIf="ch.monRole === 'CLIENT' && ch.montantADeposerFcfa > 0 && ch.statut !== 'ANNULE'">
        <div class="carte-section__entete"><h3><gj-icone nom="wallet"></gj-icone>{{ 'Déposer l’argent' | t }}</h3></div>
        <p *ngIf="ch.contratStatut === 'A_SIGNER'" class="alerte">{{ 'Le dépôt s’ouvre quand le contrat est accepté par les deux parties.' | t }}</p>
        <ng-container *ngIf="ch.contratStatut !== 'A_SIGNER'">
          <p>{{ 'Prochain dépôt' | t }} : <strong>{{ prochainDepot(ch) | fcfa }}</strong>
            <span class="aide-champ" *ngIf="ch.avanceFcfa && !avanceDeposee(ch)">({{ 'avance de démarrage et étape 1' | t }})</span>
            · {{ 'reste à déposer en tout' | t }} : {{ ch.montantADeposerFcfa | fcfa }}</p>
          <p class="aide-champ">{{ 'L’argent de chaque étape est déposé avant son début et versé au prestataire seulement après votre validation.' | t }}</p>
          <div class="actions" *ngIf="ch.simulationPossible">
            <button type="button" (click)="simulerDepot(false)">{{ 'Simuler le dépôt de l’étape suivante' | t }}</button>
            <button type="button" class="btn-secondaire" (click)="simulerDepot(true)">{{ 'Simuler le dépôt de tout le chantier' | t }}</button>
          </div>
          <p class="aide-champ" *ngIf="!ch.paiementActif">{{ 'Paiement bientôt disponible.' | t }}</p>
        </ng-container>
      </section>

      <!-- Avance de demarrage -->
      <section class="carte-section" *ngIf="avanceDe(ch) as a">
        <div class="carte-section__entete">
          <h3><gj-icone nom="wallet"></gj-icone>{{ 'Avance de démarrage' | t }}</h3>
          <span [class]="a.statut | badge">{{ a.statut | libelle }}</span>
        </div>
        <p>{{ a.montantFcfa | fcfa }} · {{ 'déposée avec l’étape 1, versée au prestataire, puis remboursée petit à petit sur chaque étape payée.' | t }}</p>
        <p class="alerte" *ngIf="a.versementEnAttente">{{ 'Versement en attente : la pièce d’identité du prestataire doit être validée.' | t }}</p>
      </section>

      <section class="carte-section">
        <div class="carte-section__entete"><h3>{{ 'Étapes' | t }}</h3></div>

        <article class="etape" *ngFor="let e of etapesTravaux(ch)">
          <header class="etape__entete">
            <span class="jalon-num">{{ e.numero }}</span>
            <div class="etape__titre">
              <strong>{{ e.libelle }}</strong>
              <span class="aide-champ">{{ e.montantFcfa | fcfa }}<ng-container *ngIf="e.dureeJours"> · {{ e.dureeJours }} {{ 'jours' | t }}</ng-container>
                <ng-container *ngIf="e.avanceRembourseeFcfa"> · {{ 'dont avance remboursée' | t }} {{ e.avanceRembourseeFcfa | fcfa }}, {{ 'à déposer' | t }} {{ e.aDeposerFcfa | fcfa }}</ng-container></span>
            </div>
            <span [class]="e.statut | badge">{{ e.statut | libelle }}</span>
          </header>

          <p class="alerte" *ngIf="e.statut === 'CORRECTION_DEMANDEE' && e.commentaireClient">
            {{ 'Correction demandée' | t }} : {{ e.commentaireClient }}
          </p>

          <div class="vignettes" *ngIf="e.preuvePhotoUrls">
            <a *ngFor="let ph of photos(e)" [href]="ph | fichier" target="_blank" rel="noopener"><img [src]="ph | fichier" alt="" loading="lazy" /></a>
          </div>
          <p class="aide-champ" *ngIf="e.preuvePhotoUrls">
            {{ 'Envoyée le' | t }} {{ e.soumisLe | date: 'dd/MM HH:mm' }}
            <ng-container *ngIf="e.latitude !== null && e.latitude !== undefined">
              · {{ 'Position' | t }} : {{ e.latitude | number: '1.4-4' }}, {{ e.longitude | number: '1.4-4' }}
            </ng-container>
            <ng-container *ngIf="e.latitude === null || e.latitude === undefined">· {{ 'Position non fournie' | t }}</ng-container>
          </p>

          <!-- Prestataire : envoyer la preuve -->
          <div class="preuve" *ngIf="ch.monRole === 'PRESTATAIRE' && (e.statut === 'ARGENT_SECURISE' || e.statut === 'CORRECTION_DEMANDEE') && preuveOuverte === e.id">
            <div class="grille-form">
              <div class="champ-groupe">
                <label>{{ 'Photo du travail' | t }}</label>
                <input class="champ-fichier" type="file" accept="image/*" capture="environment" (change)="choisirPhoto($event)" />
                <span class="aide-champ" *ngIf="photoUrl">{{ 'Photo téléversée' | t }}</span>
              </div>
              <div class="champ-groupe">
                <label>{{ 'Position GPS (facultative)' | t }}</label>
                <small class="aide-champ">{{ 'Votre position prouve que la photo est prise sur le chantier.' | t }}</small>
                <button type="button" class="btn-secondaire" (click)="positionGps()">{{ 'Utiliser ma position' | t }}</button>
                <span class="aide-champ" *ngIf="latitude !== null">{{ latitude | number: '1.4-4' }}, {{ longitude | number: '1.4-4' }}</span>
              </div>
            </div>
            <div class="actions actions--fin">
              <button type="button" class="btn-secondaire" (click)="preuveOuverte = null">{{ 'Annuler' | t }}</button>
              <button type="button" class="btn-success" [disabled]="!photoUrl || envoi" (click)="envoyerPreuve(e)">{{ 'Envoyer la preuve' | t }}</button>
            </div>
          </div>
          <div class="actions actions--fin" *ngIf="ch.monRole === 'PRESTATAIRE' && (e.statut === 'ARGENT_SECURISE' || e.statut === 'CORRECTION_DEMANDEE') && preuveOuverte !== e.id">
            <button type="button" class="btn-warning" (click)="ouvrirPreuve(e)">{{ 'Envoyer une preuve' | t }}</button>
          </div>

          <!-- Client : valider ou demander une correction -->
          <div class="preuve" *ngIf="ch.monRole === 'CLIENT' && e.statut === 'PREUVE_ENVOYEE' && rejetOuvert === e.id">
            <div class="champ-groupe">
              <label [for]="'motif-' + e.id">{{ 'Ce qui doit être corrigé' | t }}</label>
              <textarea [id]="'motif-' + e.id" [(ngModel)]="motif"></textarea>
            </div>
            <div class="actions actions--fin">
              <button type="button" class="btn-secondaire" (click)="rejetOuvert = null">{{ 'Annuler' | t }}</button>
              <button type="button" class="btn-danger" [disabled]="!motif.trim()" (click)="rejeter(e)">{{ 'Demander une correction' | t }}</button>
            </div>
          </div>
          <div class="actions actions--fin" *ngIf="ch.monRole === 'CLIENT' && e.statut === 'PREUVE_ENVOYEE' && rejetOuvert !== e.id">
            <button type="button" class="btn-danger" (click)="rejetOuvert = e.id">{{ 'Demander une correction' | t }}</button>
            <button type="button" class="btn-success" (click)="valider(e)">{{ 'Valider cette étape' | t }}</button>
          </div>
          <div class="actions actions--fin" *ngIf="ch.monRole !== 'INGENIEUR_SUIVI' && e.statut !== 'A_VENIR' && e.statut !== 'ANNULEE'">
            <button type="button" class="btn-secondaire" (click)="signaler(e)">{{ 'Signaler un problème' | t }}</button>
          </div>
        </article>
      </section>

      <p class="aide-champ" *ngIf="ch.monRole === 'PRESTATAIRE'">{{ 'Une étape ne peut être prouvée qu’une fois son argent déposé : attendez le message « Argent déposé ».' | t }}</p>

      <gj-reclamations *ngIf="ch.monRole !== 'INGENIEUR_SUIVI'" [chantierId]="ch.id" [etapes]="ch.etapes" [monRole]="ch.monRole"></gj-reclamations>
    </ng-container>
  `,
  styles: [`.etape { border: 1px solid var(--gj-border); border-radius: 14px; padding: 14px; margin-bottom: 12px; }
    .avancement { display: flex; align-items: center; gap: 10px; margin: 4px 0 12px; }
    .avancement__barre { flex: 1; height: 10px; background: var(--gj-border); border-radius: 6px; overflow: hidden; }
    .avancement__barre span { display: block; height: 100%; background: var(--gj-green); }
    .garde { display: flex; gap: 6px; align-items: center; }
    .vignettes { display: flex; gap: 8px; flex-wrap: wrap; margin: 8px 0; }
    .vignettes img { width: 110px; height: 82px; object-fit: cover; border-radius: 8px; border: 1px solid var(--gj-border); }
    .etape__entete { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .etape__titre { flex: 1; min-width: 0; display: flex; flex-direction: column; }`]
})
export class ChantierDetailComponent implements OnInit {
  @ViewChild(ReclamationsComponent) rec?: ReclamationsComponent;
  c: any = null;
  preuveOuverte: string | null = null;
  rejetOuvert: string | null = null;
  photoUrl = '';
  latitude: number | null = null;
  longitude: number | null = null;
  motif = '';
  envoi = false;

  constructor(private route: ActivatedRoute, private parcours: ParcoursService, private toast: ToastService) {}

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.parcours.chantier(id).subscribe(r => (this.c = r));
  }

  /** Ouvre le formulaire de reclamation sur une etape (PA-7). */
  signaler(e: any): void {
    this.rec?.ouvrirPour(e);
    setTimeout(() => document.getElementById('motif-rec')?.focus());
  }

  retour(): void {
    history.back();
  }

  photos(e: any): string[] {
    return String(e.preuvePhotoUrls ?? '').split(',').map(x => x.trim()).filter(x => x);
  }

  /** L'avance (etape 0) est affichee a part ; les cartes ne montrent que les etapes de travaux. */
  etapesTravaux(ch: any): any[] {
    return (ch.etapes ?? []).filter((e: any) => !e.avance);
  }

  avanceDe(ch: any): any {
    return (ch.etapes ?? []).find((e: any) => e.avance) ?? null;
  }

  avanceDeposee(ch: any): boolean {
    return !!this.avanceDe(ch)?.argentSecurise;
  }

  /** Montant du prochain depot : avance + etape 1 au debut, puis l'etape suivante. */
  prochainDepot(ch: any): number {
    const aDeposer = (ch.etapes ?? []).filter((e: any) => !e.argentSecurise && e.statut !== 'ANNULEE');
    if (!aDeposer.length) {
      return 0;
    }
    const n = aDeposer[0].avance && aDeposer.length > 1 ? 2 : 1;
    return aDeposer.slice(0, n).reduce((s: number, e: any) => s + (e.aDeposerFcfa ?? e.montantFcfa), 0);
  }

  ouvrirPreuve(e: any): void {
    this.preuveOuverte = e.id;
    this.photoUrl = '';
    this.latitude = null;
    this.longitude = null;
  }

  choisirPhoto(ev: Event): void {
    const fichier = (ev.target as HTMLInputElement).files?.[0];
    if (!fichier) {
      return;
    }
    this.parcours.televerserPhoto(fichier).subscribe({
      next: r => (this.photoUrl = r.url),
      error: () => this.toast.erreur('La photo n’a pas pu être envoyée.')
    });
  }

  positionGps(): void {
    navigator.geolocation?.getCurrentPosition(
      p => {
        this.latitude = p.coords.latitude;
        this.longitude = p.coords.longitude;
      },
      () => this.toast.info('Position non disponible : la preuve partira sans position.')
    );
  }

  envoyerPreuve(e: any): void {
    this.envoi = true;
    this.parcours.preuveEtape(e.id, this.photoUrl, this.latitude ?? undefined, this.longitude ?? undefined).subscribe({
      next: () => {
        this.envoi = false;
        this.preuveOuverte = null;
        this.toast.succes('Preuve envoyée. Le client va la vérifier.');
        this.charger();
      },
      error: () => (this.envoi = false)
    });
  }

  valider(e: any): void {
    this.parcours.validerEtape(e.id).subscribe(() => {
      this.toast.succes('Étape validée : le paiement est versé au prestataire.');
      this.charger();
    });
  }

  rejeter(e: any): void {
    this.parcours.rejeterEtape(e.id, this.motif.trim()).subscribe(() => {
      this.toast.info('Correction demandée au prestataire.');
      this.motif = '';
      this.rejetOuvert = null;
      this.charger();
    });
  }

  simulerDepot(tout: boolean): void {
    this.parcours.chantierSimulerDepot(this.c.id, tout).subscribe(() => {
      this.toast.succes('Dépôt simulé : le prestataire est prévenu.');
      this.charger();
    });
  }
}
