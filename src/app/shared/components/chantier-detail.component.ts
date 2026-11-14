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
        {{ ch.bandeau || ('Mode démonstration : les paiements sont simulés.' | t) }}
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

      <div class="kpi-grille">
        <div class="kpi"><span class="kpi__icone"><gj-icone nom="wallet"></gj-icone></span>
          <div><div class="kpi__valeur">{{ ch.montantTotalFcfa | fcfa }}</div><div class="kpi__libelle">{{ 'Total' | t }}</div></div></div>
        <div class="kpi kpi--or"><span class="kpi__icone"><gj-icone nom="lock"></gj-icone></span>
          <div><div class="kpi__valeur">{{ ch.montantDeposeFcfa | fcfa }}</div><div class="kpi__libelle">{{ 'Sécurisé' | t }}</div></div></div>
        <div class="kpi kpi--vert"><span class="kpi__icone"><gj-icone nom="check"></gj-icone></span>
          <div><div class="kpi__valeur">{{ ch.montantVerseFcfa | fcfa }}</div><div class="kpi__libelle">{{ 'Versé' | t }}</div></div></div>
      </div>

      <section class="carte-section" *ngIf="ch.monRole === 'CLIENT' && ch.simulationPossible && ch.montantADeposerFcfa > 0">
        <p>{{ 'Montant à déposer dans le séquestre' | t }} : <strong>{{ ch.montantADeposerFcfa | fcfa }}</strong></p>
        <button type="button" (click)="simulerDepot()">{{ 'Simuler le dépôt (démonstration)' | t }}</button>
      </section>

      <section class="carte-section">
        <div class="carte-section__entete"><h3>{{ 'Étapes' | t }}</h3></div>

        <article class="etape" *ngFor="let e of ch.etapes">
          <header class="etape__entete">
            <span class="jalon-num">{{ e.numero }}</span>
            <div class="etape__titre">
              <strong>{{ e.libelle }}</strong>
              <span class="aide-champ">{{ e.montantFcfa | fcfa }}<ng-container *ngIf="e.dureeJours"> · {{ e.dureeJours }} {{ 'jours' | t }}</ng-container></span>
            </div>
            <span [class]="e.statut | badge">{{ e.statut | libelle }}</span>
          </header>

          <p class="alerte" *ngIf="e.statut === 'CORRECTION_DEMANDEE' && e.commentaireClient">
            {{ 'Correction demandée' | t }} : {{ e.commentaireClient }}
          </p>

          <p class="aide-champ" *ngIf="e.preuvePhotoUrls">
            <a [href]="premierePhoto(e) | fichier" target="_blank" rel="noopener">{{ 'Voir la preuve' | t }}</a>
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
            <button type="button" class="btn-success" (click)="valider(e)">{{ 'Valider et payer' | t }}</button>
          </div>
          <div class="actions actions--fin" *ngIf="ch.monRole !== 'INGENIEUR_SUIVI' && e.statut !== 'A_VENIR' && e.statut !== 'ANNULEE'">
            <button type="button" class="btn-secondaire" (click)="signaler(e)">{{ 'Signaler un problème' | t }}</button>
          </div>
        </article>
      </section>

      <gj-reclamations *ngIf="ch.monRole !== 'INGENIEUR_SUIVI'" [chantierId]="ch.id" [etapes]="ch.etapes" [monRole]="ch.monRole"></gj-reclamations>
    </ng-container>
  `,
  styles: [`.etape { border: 1px solid var(--gj-border); border-radius: 14px; padding: 14px; margin-bottom: 12px; }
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

  premierePhoto(e: any): string {
    return String(e.preuvePhotoUrls).split(',')[0].trim();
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

  simulerDepot(): void {
    this.parcours.chantierSimulerDepot(this.c.id, true).subscribe(() => {
      this.toast.succes('Dépôt simulé.');
      this.charger();
    });
  }
}
