import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationGj } from '../../shared/models/user.model';

/** Notifications (egalement envoyees par SMS) : jalons, paiements, litiges, candidatures... */
@Component({
  selector: 'gj-notifications',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Notifications' | t }}</h2>
        <p>{{ 'Les dernières activités de vos projets et de votre compte.' | t }}</p>
      </div>
    </div>

    <div class="squelette" *ngIf="!charge"></div>

    <div class="etat-vide" *ngIf="charge && !notifications.length">
      <div class="etat-vide__icone"><gj-icone nom="bell" [taille]="24"></gj-icone></div>
      <h3>{{ 'Aucun élément' | t }}</h3>
      <p>{{ 'Vous êtes à jour.' | t }}</p>
    </div>

    <ul class="liste-notifs" *ngIf="notifications.length">
      <li *ngFor="let n of notifications" [class.non-lue]="!n.lu" class="notif" [class.notif--lien]="!!n.lien"
          (click)="ouvrir(n)" (keydown.enter)="ouvrir(n)" [attr.tabindex]="n.lien ? 0 : null" [attr.role]="n.lien ? 'link' : null">
        <span class="notif__icone"><gj-icone nom="bell" [taille]="18"></gj-icone></span>
        <div class="notif__corps">
          <strong>{{ n.titre }}</strong>
          <span>{{ n.contenu }}</span>
        </div>
        <time class="notif__date">{{ n.createdAt | date: 'dd/MM/yyyy HH:mm' }}</time>
        <gj-icone *ngIf="n.lien" nom="chevron-right" [taille]="16" class="notif__fleche"></gj-icone>
      </li>
    </ul>
  `
})
export class NotificationsComponent implements OnInit {
  notifications: NotificationGj[] = [];
  charge = false;

  constructor(private api: ApiService, private auth: AuthService, private router: Router) {}

  /** Ouvre l'ecran indique par la notification, traduit selon le profil (RG-35). */
  ouvrir(n: NotificationGj): void {
    const cible = this.traduire(n.lien);
    if (cible) {
      this.router.navigateByUrl(cible);
    }
  }

  private traduire(lien?: string | null): string | null {
    if (!lien) {
      return null;
    }
    if (lien.startsWith('/admin') || lien.startsWith('/compte')) {
      return lien;
    }
    const base = this.auth.accueil();
    const profil = this.auth.getProfileType();
    const [, type, id] = lien.split('/');
    switch (type) {
      case 'notifications': return '/compte/notifications';
      case 'messagerie': return id ? `/compte/messagerie?conversation=${id}` : '/compte/messagerie';
      case 'chantiers': return id ? `${base}/chantiers/${id}` : `${base}/chantiers`;
      case 'reclamations': return `${base}/chantiers`;
      case 'projets': return profil === 'CLIENT_PARTICULIER' && id ? `/client/projets/${id}` : `${base}/projets`;
      case 'devis': return profil === 'CLIENT_PARTICULIER' ? '/client/devis-historique' : `${base}/devis`;
      case 'suivis': return `${base}/suivis`;
      case 'propositions': return profil === 'CLIENT_PARTICULIER' ? '/client/propositions' : base;
      case 'catalogue': return '/fournisseur';
      case 'appels-offres': return base;
      default: return base;
    }
  }

  ngOnInit(): void {
    this.api.notifications().subscribe(res => {
      this.notifications = res;
      this.charge = true;
      if (res.some(n => !n.lu)) {
        this.api.marquerNotificationsLues().subscribe(() => this.auth.rafraichirCompte().subscribe());
      }
    });
  }
}
