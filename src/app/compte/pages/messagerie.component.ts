import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { environment } from '../../../environments/environment';

/**
 * Messagerie (MS-01, R-03) : chaque conversation est rattachée à un projet. « Écrire » depuis un
 * projet, un devis ou un chantier ouvre la conversation de CE projet avec CETTE personne (créée si
 * besoin). En-tête : projet, nom et rôle de l'interlocuteur ; bulles à gauche et à droite.
 * Les échanges restent sur la plateforme : ils servent de preuve en cas de réclamation.
 */
@Component({
  selector: 'gj-messagerie',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Messagerie' | t }}</h2>
        <p>{{ 'Une conversation par projet, avec chaque personne.' | t }}</p>
      </div>
    </div>

    <div class="msg" [class.msg--ouverte]="!!courante">
      <aside class="msg__liste">
        <div class="msg__entete"><gj-icone nom="message" [taille]="16"></gj-icone>{{ 'Conversations' | t }}</div>
        <p class="vide" *ngIf="!conversations.length">{{ 'Aucune conversation. Elles s’ouvrent depuis un projet, un devis ou un chantier.' | t }}</p>
        <button type="button" *ngFor="let c of conversations" class="msg__conv" [class.actif]="c.id === courante?.id" (click)="ouvrir(c)">
          <span class="msg__avatar">{{ initiales(autre(c)?.nom) }}</span>
          <span class="msg__conv-texte">
            <strong>{{ autre(c)?.nom || ('Utilisateur' | t) }}</strong>
            <small>{{ autre(c)?.profileType | libelle }}<ng-container *ngIf="c.projetTitre"> · {{ c.projetTitre }}</ng-container></small>
          </span>
        </button>
      </aside>

      <section class="msg__zone">
        <div class="msg__vide etat-vide" *ngIf="!courante">
          <div class="etat-vide__icone"><gj-icone nom="message" [taille]="24"></gj-icone></div>
          <h3>{{ 'Choisissez une conversation' | t }}</h3>
        </div>

        <ng-container *ngIf="courante as c">
          <header class="msg__tete">
            <button type="button" class="bouton-action bouton-action--discret msg__retour" (click)="courante = null" [attr.aria-label]="'Retour' | t">←</button>
            <span class="msg__avatar">{{ initiales(autre(c)?.nom) }}</span>
            <div>
              <strong>{{ autre(c)?.nom }}</strong>
              <span class="badge badge-info">{{ autre(c)?.profileType | libelle }}</span>
              <div class="aide-champ" *ngIf="c.projetTitre"><gj-icone nom="briefcase" [taille]="13"></gj-icone> {{ 'Projet' | t }} : {{ c.projetTitre }}</div>
              <div class="aide-champ" *ngIf="!c.projetTitre">{{ 'Conversation sans projet' | t }}</div>
            </div>
          </header>
          <div class="msg__fil">
            <p class="vide msg__debut" *ngIf="!messages.length">{{ 'Écrivez le premier message.' | t }}</p>
            <div *ngFor="let m of messages" class="msg__bulle" [class.moi]="m.expediteur?.id === moi">
              <small class="msg__auteur" *ngIf="m.expediteur?.id !== moi">{{ m.expediteurNom }}</small>
              <span class="msg__texte">{{ m.contenu }}</span>
              <small>{{ m.createdAt | date: 'dd/MM HH:mm' }}</small>
            </div>
          </div>
          <form (ngSubmit)="envoyer()" class="msg__saisie">
            <textarea [(ngModel)]="texte" name="texte" rows="2" [placeholder]="'Votre message' | t"></textarea>
            <button type="submit" [disabled]="!texte.trim() || envoi"><gj-icone nom="send" [taille]="16"></gj-icone>{{ 'Envoyer' | t }}</button>
          </form>
        </ng-container>
      </section>
    </div>
  `,
  styles: [`
    .msg { display: grid; grid-template-columns: 280px 1fr; gap: 16px; min-height: 60vh; }
    .msg__liste, .msg__zone { background: var(--gj-surface); border: 1px solid var(--gj-border); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
    .msg__entete { display: flex; gap: 8px; align-items: center; padding: 12px 14px; font-weight: 700; border-bottom: 1px solid var(--gj-border); }
    .msg__conv { display: flex; gap: 10px; align-items: center; width: 100%; margin: 0; padding: 10px 14px; text-align: left; border: none;
      border-bottom: 1px solid var(--gj-border); border-radius: 0; background: transparent; color: var(--gj-text); box-shadow: none; }
    .msg__conv.actif { background: #eef2f8; }
    .msg__conv-texte { display: flex; flex-direction: column; min-width: 0; }
    .msg__conv-texte small { color: var(--gj-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .msg__avatar { width: 36px; height: 36px; border-radius: 50%; background: var(--gj-gold); color: #fff; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 14px; }
    .msg__fil { flex: 1; display: flex; flex-direction: column; gap: 8px; padding: 14px; overflow-y: auto; max-height: 55vh; background: var(--gj-bg); }
    /* A6 : contraste lisible dans les deux sens */
    .msg__bulle { align-self: flex-start; max-width: 78%; padding: 8px 12px; border-radius: 14px 14px 14px 4px;
      background: #ffffff; color: var(--gj-text); border: 1px solid var(--gj-border); }
    .msg__bulle.moi { align-self: flex-end; border-radius: 14px 14px 4px 14px; background: var(--gj-blue); color: #ffffff; border-color: var(--gj-blue); }
    .msg__bulle small { display: block; font-size: 11px; opacity: .8; margin-top: 2px; }
    .msg__texte { white-space: pre-wrap; word-break: break-word; }
    .msg__saisie { display: flex; gap: 8px; align-items: stretch; padding: 10px; margin: 0; width: 100%; max-width: none; box-sizing: border-box;
      border: 0; border-top: 1px solid var(--gj-border); border-radius: 0; box-shadow: none; background: #fff; }
    .msg__saisie button { margin: 0; align-self: flex-end; }
    .msg__saisie textarea { flex: 1; resize: vertical; }
    .msg__vide { margin: auto; }
    .msg__tete { display: flex; gap: 10px; align-items: flex-start; padding: 10px 14px; border-bottom: 1px solid var(--gj-border); }
    .msg__tete .badge { margin-left: 6px; }
    .msg__retour { display: none; }
    .msg__auteur { display: block; font-weight: 600; margin-bottom: 2px; }
    @media (max-width: 760px) {
      .msg { grid-template-columns: 1fr; }
      .msg__retour { display: inline-flex; }
      .msg--ouverte .msg__liste { display: none; }
      .msg:not(.msg--ouverte) .msg__zone { display: none; }
    }
  `]
})
export class MessagerieComponent implements OnInit {
  conversations: any[] = [];
  messages: any[] = [];
  courante: any = null;
  texte = '';
  envoi = false;
  moi = this.auth.getUserId();
  private api_ = environment.apiBaseUrl;

  constructor(private api: ApiService, private auth: AuthService, private route: ActivatedRoute, private http: HttpClient) {}

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const destinataire = params.get('a');
    const projet = params.get('projet');
    const conversation = params.get('conversation');
    this.charger(() => {
      if (conversation) {
        const c = this.conversations.find(x => x.id === conversation);
        if (c) {
          this.ouvrir(c);
        }
      } else if (destinataire) {
        // R-03 : la conversation de ce projet avec cette personne (creee si besoin, sans message).
        this.http.post<any>(`${this.api_}/messagerie/conversations`, { destinataireId: destinataire, projetId: projet || undefined })
          .subscribe(c => this.charger(() => this.ouvrir(this.conversations.find(x => x.id === c.id) ?? c)));
      }
    });
  }

  private charger(ensuite?: () => void): void {
    this.api.conversations().subscribe(res => {
      this.conversations = res;
      ensuite?.();
    });
  }

  /** A7 : initiales du correspondant (« Aboubacar BTP » -> « AB »). */
  initiales(nom?: string | null): string {
    const mots = String(nom ?? '').trim().split(/\s+/).filter(m => m);
    return mots.length ? mots.slice(0, 2).map(m => m[0].toUpperCase()).join('') : '?';
  }

  autre(c: any): any {
    return (c?.participants ?? []).find((p: any) => p.id !== this.moi) ?? null;
  }

  ouvrir(c: any): void {
    this.courante = c;
    this.api.messages(c.id).subscribe(res => (this.messages = res));
  }

  envoyer(): void {
    const contenu = this.texte.trim();
    if (!this.courante || !contenu) {
      return;
    }
    this.envoi = true;
    this.api.repondre(this.courante.id, contenu).subscribe({
      next: () => {
        this.envoi = false;
        this.texte = '';
        this.ouvrir(this.courante);
      },
      error: () => (this.envoi = false)
    });
  }
}
