import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { KycHistorique, PROFILS } from '../../shared/models/admin.model';

/**
 * Verifications : la file "A verifier" (decision) et l'historique complet (en attente, validees,
 * refusees, decisions directes), avec le membre de l'equipe qui a decide et quand.
 */
@Component({
  selector: 'gj-admin-kyc',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Vérifications' | t }}</h2>
        <p>{{ 'Documents envoyés par les utilisateurs, décisions de l\\'équipe et qui les a prises.' | t }}</p>
      </div>
    </div>

    <div class="onglets onglets--modernes" role="tablist">
      <button type="button" role="tab" [class.actif]="onglet === 'file'" (click)="changerOnglet('file')">
        {{ 'À vérifier' | t }}<span class="side__pastille" style="margin-left: 6px" *ngIf="kyc.length">{{ kyc.length }}</span>
      </button>
      <button type="button" role="tab" [class.actif]="onglet === 'historique'" (click)="changerOnglet('historique')">{{ 'Historique' | t }}</button>
    </div>

    <ng-container *ngIf="onglet === 'historique'">
      <div class="tuiles tuiles--modernes" *ngIf="h">
        <a class="tuile tuile--lien" *ngFor="let s of statuts" (click)="filtrerStatut(s)" [class.tuile--accent]="statut === s">
          <span class="tuile__libelle">{{ s | libelle }}</span>
          <strong>{{ h.parStatut[s] || 0 }}</strong>
        </a>
      </div>

      <form class="filtres-bar" (ngSubmit)="naviguer(0)">
        <div class="champ-groupe champ-grow">
          <label for="q-k">{{ 'Recherche' | t }}</label>
          <div class="champ-recherche"><gj-icone nom="search" [taille]="16"></gj-icone>
            <input id="q-k" name="q" [(ngModel)]="q" [placeholder]="'Nom, numéro, document ou membre de l\\'équipe' | t" /></div>
        </div>
        <div class="champ-groupe">
          <label for="p-k">{{ 'Profil' | t }}</label>
          <select id="p-k" name="profil" [(ngModel)]="profil" (change)="naviguer(0)">
            <option value="">{{ 'Tous' | t }}</option>
            <option *ngFor="let p of profils" [value]="p">{{ p | libelle }}</option>
          </select>
        </div>
        <div class="champ-groupe">
          <label for="s-k">{{ 'Statut' | t }}</label>
          <select id="s-k" name="statut" [(ngModel)]="statut" (change)="naviguer(0)">
            <option value="">{{ 'Tous' | t }}</option>
            <option *ngFor="let s of statuts" [value]="s">{{ s | libelle }}</option>
          </select>
        </div>
        <div class="champ-groupe" *ngIf="h?.parMembre?.length">
          <label for="m-k">{{ 'Décidé par' | t }}</label>
          <select id="m-k" name="traitePar" [(ngModel)]="traitePar" (change)="naviguer(0)">
            <option value="">{{ 'Toute l\\'équipe' | t }}</option>
            <option *ngFor="let m of h!.parMembre" [value]="m.membre.id">{{ m.membre.nom }}</option>
          </select>
        </div>
        <button type="submit"><gj-icone nom="filter" [taille]="16"></gj-icone>{{ 'Rechercher' | t }}</button>
      </form>

      <div class="etat-vide" *ngIf="h && !h.page.elements.length"><h3>{{ 'Aucune vérification ne correspond.' | t }}</h3></div>
      <div class="tableau-carte" *ngIf="h?.page?.elements?.length">
        <table class="tableau-moderne">
          <thead><tr>
            <th>{{ 'Utilisateur' | t }}</th><th>{{ 'Document' | t }}</th><th>{{ 'Niveau demandé' | t }}</th>
            <th>{{ 'Statut' | t }}</th><th>{{ 'Décidé par' | t }}</th><th>{{ 'Dates' | t }}</th>
          </tr></thead>
          <tbody>
            <tr *ngFor="let k of h!.page.elements">
              <td><a class="lien-titre" [routerLink]="['/admin/utilisateurs', k.utilisateur.id]">{{ k.utilisateur.nom }}</a>
                <div class="sous-texte">{{ k.profileType | libelle }} · {{ k.utilisateur.phone }}</div></td>
              <td>{{ k.typeDocument }}
                <div *ngIf="k.documentUrl"><a [href]="k.documentUrl | fichier" target="_blank" rel="noopener" class="sous-texte">{{ 'voir le document' | t }}</a></div></td>
              <td class="sous-texte">{{ k.niveauVise | libelle }}</td>
              <td><span [class]="k.statut | badge">{{ k.statut | libelle }}</span>
                <div class="sous-texte" *ngIf="k.commentaire">{{ k.commentaire }}</div></td>
              <td>
                <ng-container *ngIf="k.traitePar; else enAttente">
                  <a [routerLink]="['/admin/utilisateurs', k.traitePar.id]"><strong>{{ k.traitePar.nom }}</strong></a>
                  <div class="sous-texte">{{ k.traiteParRole | libelle }}</div>
                </ng-container>
                <ng-template #enAttente><span class="sous-texte">{{ 'Pas encore décidé' | t }}</span></ng-template>
              </td>
              <td class="sous-texte">{{ 'envoyé' | t }} {{ k.soumisLe | date: 'dd/MM/yyyy HH:mm' }}
                <span *ngIf="k.traiteLe"><br />{{ 'décidé' | t }} {{ k.traiteLe | date: 'dd/MM/yyyy HH:mm' }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <gj-pagination *ngIf="h" [page]="page" [taille]="taille" [total]="h.page.total" (changer)="naviguer($event)"></gj-pagination>

      <section class="carte" *ngIf="h?.parMembre?.length" style="margin-top: 16px">
        <h3><gj-icone nom="shield"></gj-icone>{{ 'Décisions par membre de l\\'équipe' | t }}</h3>
        <table class="tableau-moderne">
          <thead><tr><th>{{ 'Membre' | t }}</th><th>{{ 'Rôle' | t }}</th><th class="nombre">{{ 'Validés' | t }}</th>
            <th class="nombre">{{ 'Refusés' | t }}</th><th class="nombre">{{ 'Décisions directes' | t }}</th></tr></thead>
          <tbody>
            <tr *ngFor="let m of h!.parMembre">
              <td><a href="" (click)="$event.preventDefault(); traitePar = m.membre.id; naviguer(0)">{{ m.membre.nom }}</a></td>
              <td><span [class]="m.role | badge">{{ m.role | libelle }}</span></td>
              <td class="nombre">{{ m.approuves }}</td><td class="nombre">{{ m.refuses }}</td><td class="nombre">{{ m.decisionsDirectes }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </ng-container>

    <ng-container *ngIf="onglet === 'file'">

    <div class="info" *ngIf="!admin.peut('KYC_DECIDER')">
      <gj-icone nom="info" [taille]="16"></gj-icone>{{ 'Votre rôle permet de consulter la file, pas de décider.' | t }}
    </div>

    <div class="squelette" *ngIf="!charge"></div>

    <div class="etat-vide" *ngIf="charge && !kyc.length">
      <div class="etat-vide__icone"><gj-icone nom="check" [taille]="24"></gj-icone></div>
      <h3>{{ 'Aucun document en attente.' | t }}</h3>
    </div>

    <article class="carte kyc-carte" *ngFor="let s of kyc">
      <div class="carte-section__entete">
        <div class="personne">
          <span class="personne__avatar"><gj-icone nom="user"></gj-icone></span>
          <div>
            <strong>{{ s.user | nom }}</strong>
            <div class="sous-texte">{{ s.user?.profileType | libelle }} · {{ 'niveau actuel' | t }} {{ s.user?.kycLevel | libelle }}</div>
            <div class="sous-texte"><gj-icone nom="clock" [taille]="12"></gj-icone>{{ 'envoyé le' | t }} {{ s.createdAt | date: 'dd/MM/yyyy HH:mm' }}</div>
          </div>
        </div>
        <span class="badge badge-warning">{{ s.niveauVise | libelle }}</span>
      </div>

      <div class="chips">
        <span class="chip"><gj-icone nom="file"></gj-icone>{{ s.typeDocument }}</span>
        <a class="bouton-action bouton-action--lien" [href]="s.documentUrl | fichier" target="_blank" rel="noopener">
          <gj-icone nom="external" [taille]="14"></gj-icone>{{ 'voir le document' | t }}
        </a>
      </div>

      <p class="info" *ngIf="admin.peut('KYC_DECIDER') && s.user?.id === moi">{{ 'Ce sont vos propres documents : un autre membre de l’équipe doit décider.' | t }}</p>
      <div class="decision" *ngIf="admin.peut('KYC_DECIDER') && s.user?.id !== moi">
        <div class="champ-groupe champ-grow">
          <label [for]="'motif-' + s.id">{{ 'Motif en cas de refus' | t }}</label>
          <input [id]="'motif-' + s.id" [(ngModel)]="commentaires[s.id]" [placeholder]="'Motif en cas de refus' | t" />
        </div>
        <div class="actions">
          <button type="button" class="btn-danger" (click)="rejeter(s.id)"><gj-icone nom="x" [taille]="16"></gj-icone>{{ 'Refuser' | t }}</button>
          <button type="button" class="btn-success" (click)="approuver(s.id)"><gj-icone nom="check" [taille]="16"></gj-icone>{{ 'Approuver' | t }}</button>
        </div>
      </div>
    </article>
    </ng-container>
  `
})
export class KycAdminComponent implements OnInit {
  /** A1 : personne ne decide de ses propres documents. */
  moi = localStorage.getItem('gj_user_id') ?? '';
  kyc: any[] = [];
  charge = false;
  commentaires: Record<string, string> = {};
  onglet: 'file' | 'historique' = 'file';
  statuts = ['EN_ATTENTE', 'APPROUVE', 'REJETE', 'DECISION_EQUIPE'];
  profils = PROFILS;
  h: KycHistorique | null = null;
  q = '';
  profil = '';
  statut = '';
  traitePar = '';
  page = 0;
  taille = 20;

  constructor(public admin: AdminService, private toast: ToastService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.charger();
    this.route.queryParamMap.subscribe(p => {
      this.onglet = p.get('onglet') === 'historique' ? 'historique' : 'file';
      this.q = p.get('q') ?? '';
      this.profil = p.get('profil') ?? '';
      this.statut = p.get('statut') ?? '';
      this.traitePar = p.get('traitePar') ?? '';
      this.page = Number(p.get('page') ?? 0);
      if (this.onglet === 'historique') {
        this.chargerHistorique();
      }
    });
  }

  charger(): void {
    this.admin.kycEnAttente().subscribe(r => {
      this.kyc = r;
      this.charge = true;
    });
  }

  chargerHistorique(): void {
    this.admin.historiqueKyc({ q: this.q, profil: this.profil, statut: this.statut, traitePar: this.traitePar, page: this.page, taille: this.taille })
      .subscribe(h => (this.h = h));
  }

  changerOnglet(o: 'file' | 'historique'): void {
    this.onglet = o;
    this.naviguer(0);
  }

  filtrerStatut(s: string): void {
    this.statut = this.statut === s ? '' : s;
    this.naviguer(0);
  }

  naviguer(page: number): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: this.onglet === 'file' ? {} : {
      onglet: 'historique', q: this.q || null, profil: this.profil || null, statut: this.statut || null,
      traitePar: this.traitePar || null, page: page || null } });
  }

  approuver(id: string): void {
    this.admin.approuverKyc(id).subscribe(() => {
      this.toast.succes('Document validé : niveau accordé.');
      this.charger();
    });
  }

  rejeter(id: string): void {
    if (!(this.commentaires[id] ?? '').trim()) {
      this.toast.erreur('Indiquez le motif du refus : il est envoyé à la personne.');
      return;
    }
    this.admin.rejeterKyc(id, this.commentaires[id]).subscribe(() => {
      this.toast.info('Document refusé.');
      this.charger();
    });
  }
}
