import { Component, HostListener, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { I18nService, Langue } from './core/services/i18n.service';
import { ToastService } from './core/services/toast.service';
import { ApiService } from './core/services/api.service';
import { ParcoursService } from './core/services/parcours.service';
import { LienMenu, MenuService, SectionMenu } from './core/services/menu.service';

/**
 * Coquille applicative : menu lateral avec tous les liens importants du profil (et de
 * l'administration pour l'equipe), barre du haut, bascule francais / haoussa, messages flash.
 * Sur telephone, le menu s'ouvre par le bouton "Menu" et se referme a chaque navigation.
 */
@Component({
  selector: 'gj-root',
  template: `
    <ng-container *ngIf="authService.estConnecte(); else publique">
      <div class="app" [class.app--menu-ouvert]="menuOuvert">
        <aside class="side" aria-label="Menu principal">
          <a class="side__marque" [routerLink]="authService.accueil()">
            <img src="assets/logo-symbole-fond-fonce.svg" alt="" class="side__logo" />
            <span>
              <strong>Gida <span class="side__jari">Jari</span></strong>
              <small>{{ 'Construire en confiance' | t }}</small>
            </span>
          </a>

          <a class="side__moi" routerLink="/compte">
            <img *ngIf="authService.compte?.photoUrl as ph" class="side__avatar side__avatar--photo" [src]="ph | fichier" alt="" />
            <span *ngIf="!authService.compte?.photoUrl" class="side__avatar">{{ initiales() }}</span>
            <span class="side__moi-texte">
              <strong>{{ authService.compte?.nom || ('Mon compte' | t) }}</strong>
              <small>{{ authService.getProfileType() | libelle }}</small>
            </span>
            <gj-icone *ngIf="identiteVerifiee()" nom="shield" [taille]="16" class="side__verifie" [attr.title]="'Identité vérifiée' | t"></gj-icone>
          </a>

          <nav class="side__nav">
            <div class="side__section" *ngFor="let s of sections">
              <p class="side__titre">{{ s.titre | t }}</p>
              <a *ngFor="let l of s.liens" class="side__lien"
                 [routerLink]="l.lien" [queryParams]="l.query || null"
                 routerLinkActive="actif" [routerLinkActiveOptions]="l.options">
                <gj-icone [nom]="l.icone" [taille]="18"></gj-icone>
                <span>{{ l.libelle | t }}</span>
                <span class="side__pastille" *ngIf="pastille(l) as n">{{ n > 99 ? '99+' : n }}</span>
              </a>
            </div>
          </nav>

          <div class="side__pied">
            <div class="side__langues" role="group" [attr.aria-label]="'Langue' | t">
              <button type="button" [class.actif]="i18n.langue === 'fr'" (click)="langue('fr')">Français</button>
              <button type="button" [class.actif]="i18n.langue === 'ha'" (click)="langue('ha')">Hausa</button>
            </div>
            <button type="button" class="side__sortie" (click)="deconnecter()">
              <gj-icone nom="logout" [taille]="18"></gj-icone>{{ 'Déconnexion' | t }}
            </button>
          </div>
        </aside>
        <div class="app__voile" (click)="menuOuvert = false"></div>

        <div class="app__principal">
          <header class="barre">
            <button type="button" class="barre__menu" (click)="menuOuvert = !menuOuvert" [attr.aria-expanded]="menuOuvert">
              <gj-icone nom="menu" [taille]="20"></gj-icone><span>{{ 'Menu' | t }}</span>
            </button>
            <a class="barre__marque" [routerLink]="authService.accueil()">Gida Jari</a>
            <div class="barre__actions">
              <span class="barre__demo" *ngIf="demo">{{ 'Démonstration : aucun argent réel' | t }}</span>
              <a class="barre__icone" routerLink="/compte/messagerie" [attr.aria-label]="'Messagerie' | t">
                <gj-icone nom="message" [taille]="20"></gj-icone>
                <span class="barre__pastille" *ngIf="authService.compte?.messagesNonLus">{{ authService.compte?.messagesNonLus }}</span>
              </a>
              <a class="barre__icone" routerLink="/compte/notifications" [attr.aria-label]="'Notifications' | t">
                <gj-icone nom="bell" [taille]="20"></gj-icone>
                <span class="barre__pastille" *ngIf="authService.compte?.notificationsNonLues">{{ authService.compte?.notificationsNonLues }}</span>
              </a>
            </div>
          </header>
          <main class="contenu" [class.contenu--large]="router.url.startsWith('/admin')">
            <!-- DC-07 : nouvelle version des conditions generales a accepter -->
            <div class="alerte bandeau-cg" *ngIf="authService.compte?.cgAAccepter && !router.url.startsWith('/compte/conditions')">
              {{ 'Lisez et acceptez les conditions générales' | t }} ({{ 'version' | t }} {{ authService.compte?.cgVersionCourante }}) :
              {{ 'elles sont nécessaires pour signer un contrat.' | t }}
              <a routerLink="/compte/conditions" [queryParams]="{ retour: router.url }">{{ 'Les lire' | t }}</a>
            </div>
            <router-outlet></router-outlet>
          </main>
        </div>
      </div>
    </ng-container>

    <ng-template #publique>
      <main class="contenu contenu--publique">
        <div class="publique__langues">
          <button type="button" [class.actif]="i18n.langue === 'fr'" (click)="langue('fr')">FR</button>
          <button type="button" [class.actif]="i18n.langue === 'ha'" (click)="langue('ha')">HA</button>
        </div>
        <router-outlet></router-outlet>
      </main>
    </ng-template>

    <div class="toasts">
      <div *ngFor="let t of toast.toasts" class="toast toast--{{ t.type }}" (click)="toast.fermer(t.id)">{{ t.texte }}</div>
    </div>
  `
})
export class AppComponent implements OnInit {
  sections: SectionMenu[] = [];
  menuOuvert = false;
  demo = false;

  constructor(
    public authService: AuthService,
    public i18n: I18nService,
    public toast: ToastService,
    private api: ApiService,
    private menu: MenuService,
    private parcours: ParcoursService,
    public router: Router
  ) {}

  ngOnInit(): void {
    document.documentElement.lang = this.i18n.langue;
    this.sections = this.menu.sections();
    this.parcours.configuration().subscribe({ next: c => (this.demo = !!c?.modeDemonstration), error: () => undefined });
    // A chaque navigation : menu referme sur telephone, compte (pastilles, niveau) rafraichi.
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.menuOuvert = false;
      this.sections = this.menu.sections();
      if (this.authService.estConnecte()) {
        this.authService.rafraichirCompte().subscribe({
          next: () => (this.sections = this.menu.sections()),
          error: () => undefined
        });
      }
    });
  }

  @HostListener('document:keydown.escape')
  fermerMenu(): void {
    this.menuOuvert = false;
  }

  pastille(l: LienMenu): number {
    const c = this.authService.compte;
    if (!c || !l.pastille) {
      return 0;
    }
    return (l.pastille === 'notifications' ? c.notificationsNonLues : c.messagesNonLus) ?? 0;
  }

  initiales(): string {
    const nom = this.authService.compte?.nom ?? '';
    const mots = nom.replace(/[()]/g, '').split(/\s+/).filter(Boolean);
    return ((mots[0]?.[0] ?? 'G') + (mots[1]?.[0] ?? '')).toUpperCase();
  }

  identiteVerifiee(): boolean {
    return !!this.authService.compte?.badges?.includes('IDENTITE_VERIFIEE');
  }

  langue(l: Langue): void {
    this.i18n.changer(l);
    if (this.authService.estConnecte()) {
      this.api.changerLangue(l).subscribe({ error: () => undefined });
    }
  }

  deconnecter(): void {
    this.authService.deconnecter();
    this.router.navigate(['/auth/login']);
  }
}
